# Kiến trúc bo3dinhduong.duyvo.win

## 1. Tổng quan

```
Người đọc (điện thoại trước) ──► Cloudflare edge
   │                                   │
   │   /, /kien-thuc, /video …         ├─► Static Assets (React build, ảnh, _headers bảo mật)
   │   /bai-viet/:slug                 ├─► Worker: HTMLRewriter chèn sẵn tiêu đề, meta, JSON-LD, nội dung (SEO)
   │   /api/*                          ├─► Worker (Hono) ─► module ─► D1 (SQL + FTS5) / KV (cache) / R2 (ảnh)
   │   /media/*                        ├─► Worker ─► Cache API ─► R2
   │   /embed.js, /embed/*             └─► nhúng vào cửa hàng Haravan (frame-ancestors có kiểm soát)
   │
   └─ Nút duy nhất: "Được tư vấn tại Thực Dưỡng Phúc Thọ" (đo bằng Analytics Engine, không cookie)

Cron 6 giờ/lần ─► module videos ─► RSS kênh @quocduy2401 ─► gắn chủ đề bằng code ─► D1 ─► xoá cache
```

Một Worker duy nhất (modular monolith): triển khai một lần, không có độ trễ giữa các dịch vụ, chi phí 0 đồng ở gói miễn phí, nhưng code được chia module rõ như microservice để dễ tách sau này.

## 2. Cấu trúc thư mục

```
src/
  shared/            Hợp đồng dữ liệu (DTO) và tiện ích dùng chung cho cả API lẫn giao diện
  worker/
    index.ts         Điểm vào: fetch + scheduled (cron)
    app.ts           Lắp ráp module, middleware, xử lý lỗi
    container.ts     Composition root: nối interface ↔ cài đặt (D1, RSS…)
    core/            Hạ tầng dùng chung: env, lỗi, bảo mật, xác thực, rate limit, cache
    modules/
      articles/      domain → application → infrastructure → http   (module đầy đủ 4 tầng)
      videos/        domain (gắn chủ đề) → application (đồng bộ) → infrastructure (RSS, D1) → http
      references/    thư viện tài liệu (module đọc đơn giản)
      glossary/      từ điển
      search/        tìm kiếm toàn văn D1 FTS5
      media/         ảnh từ R2 + Cache API
      analytics/     sự kiện → Workers Analytics Engine
      seo/           sitemap, robots, prerender bài viết
      embed/         embed.js cho cửa hàng
      updates/       PubMed → xếp mức bằng chứng (code) → AI soạn tiếng Việt → lọc tuân thủ (code) → hàng chờ duyệt → áp dụng
  web/
    app/             router (tách mã theo trang), Layout (header, thanh dưới, nút tư vấn cố định)
    features/        home, articles, knowledge, library, videos, search: mỗi tính năng một thư mục
    shared/          api client, hooks (useApi, useSeo, useArticleEnhancer…), ui (ConsultButton, LiteYouTube…)
migrations/          SQL D1 đánh số, chạy tự động ở lệnh deploy của Workers Builds
tests/               unit (quy tắc nghiệp vụ) + integration (use case với repository giả)
```

## 3. Quy tắc phụ thuộc (clean architecture)

`http → application → domain`, còn `infrastructure` cài đặt các *port* (interface) mà `application` khai báo.

- `domain/`: hàm thuần, không import Hono, D1, fetch. Ví dụ: `canShowProductBlock`, `tagVideo`.
- `application/`: use case, chỉ biết interface (`ArticleRepository`, `ChannelFeed`). Kiểm thử bằng repository giả trong bộ nhớ.
- `infrastructure/`: D1, RSS, R2. Đổi công nghệ chỉ sửa ở đây + `container.ts`.
- `http/`: kiểm tra đầu vào bằng zod, gọi use case, cache, trả JSON.
- Module không import lẫn nhau, trừ qua interface công khai (ví dụ articles dùng `VideoQuery`).

## 4. Luồng người dùng (userflow)

1. **3 giây đầu:** tiêu đề rõ, ảnh sản phẩm thật, dải lòng tin (USDA Organic, cGMP, nguồn rõ ràng, trích dẫn khoa học).
2. **Hiểu:** 3 thẻ sản phẩm → bài trụ cột; "Vì sao là bộ 3".
3. **Tin:** đọc nhãn thật có đánh số, mức bằng chứng có màu, tài liệu gốc, video Duy Vo dùng sản phẩm thật phát ngay trong bài.
4. **Đi sâu không rời trang:** từ điển chạm-để-xem, "Đọc tiếp", bản đồ kiến thức, tìm kiếm không dấu.
5. **Quyết định:** nút tư vấn luôn trong tầm ngón cái (mobile), khối tư vấn cuối bài kèm nhãn "Thực phẩm bổ sung" và câu khuyến cáo.

## 5. Luồng dữ liệu (dataflow)

- Đọc: giao diện → `/api/*` → KV (trúng cache: trả ngay) → D1 → KV. TTL: bài 5 phút, video 30 phút, thư viện 1 giờ, từ điển 1 ngày.
- Ghi: quản trị `PUT /api/articles` (Bearer token, rate limit) → D1 → trigger cập nhật FTS5 → xoá cache tiền tố `articles:`.
- Đồng bộ: cron → RSS → `tagVideo` → `upsertFromFeed` (không ghi đè chỉnh tay) → xoá cache `videos:` và `articles:one:`.

## 5b. Cập nhật động có kiểm soát

| Thay đổi | Ai làm | Cách |
|---|---|---|
| Video mới trên kênh | code | cron → RSS → gắn chủ đề → tự hiện trong bài liên quan |
| Nghiên cứu mới | code + AI + người | cron tuần → PubMed → mức bằng chứng (code) → Gemini/Workers AI (JSON) → lọc từ cấm (code) → hàng chờ → Duyệt |
| Bài mới/sửa | người | PUT /api/articles → FTS5, "Đọc tiếp", sitemap, cache tự cập nhật |
| Kiểm soát | | mọi nội dung AI qua hàng chờ; duyệt lại kiểm tra tuân thủ; audit_log; mỗi nguồn bật/tắt bằng secret/biến |

## 6. Bảo mật

CSP chặt (chỉ script cùng nguồn, iframe chỉ youtube-nocookie), HSTS preload, X-Frame-Options DENY (trừ /embed/* chỉ cho cửa hàng), Permissions-Policy, token quản trị ≥ 32 ký tự so sánh thời gian hằng định, rate limit theo IP qua KV, zod cho mọi đầu vào, câu lệnh SQL tham số hoá, không cookie theo dõi, secret chỉ qua `wrangler secret`.

## 7. Hiệu năng

Trang chủ tải ngay, các trang khác tách chunk; ảnh lazy + `fetchpriority` cho hero; video chỉ tải iframe khi bấm; tài nguyên có hash cache 1 năm; bài viết render sẵn HTML ở edge; service worker cho đọc lại khi mất mạng; phân trang keyset.

## 8. Tận dụng Cloudflare

| Dịch vụ | Dùng cho |
|---|---|
| Workers + Static Assets | API, giao diện, SSR một phần bằng HTMLRewriter |
| D1 | bài viết, video, tài liệu, từ điển; FTS5 tìm kiếm |
| KV | cache đọc, đếm rate limit |
| R2 | ảnh sản phẩm thật, tài liệu |
| Cache API | ảnh /media ở edge |
| Cron Triggers | 6 giờ/lần đồng bộ YouTube; 6:00 thứ Hai tìm nghiên cứu PubMed vào hàng chờ duyệt |
| Analytics Engine | đo lượt đọc, độ sâu đọc, lượt bấm tư vấn, phát video |
| Custom Domain, HTTPS, chống DDoS | mặc định |
| Workers AI | dự phòng cho Gemini khi soạn tóm tắt tiếng Việt |

## 9. Thêm một tính năng mới

1. Tạo `src/worker/modules/<ten>/` (domain/application/infrastructure/http, hoặc 1 file `routes.ts` nếu chỉ đọc).
2. Thêm DTO vào `src/shared/contracts.ts`.
3. Thêm 1 dòng `.route("/<ten>", ...)` trong `app.ts`; nếu cần binding, thêm vào `core/env.ts` và `wrangler.jsonc`.
4. Nếu có bảng mới: `migrations/000N_<ten>.sql`.
5. Giao diện: `src/web/features/<ten>/` + 1 dòng route trong `app/router.tsx`.
6. Viết test cho domain/use case; `npm run typecheck && npm test`.
