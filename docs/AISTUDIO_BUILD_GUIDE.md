# Cẩm nang build bo3dinhduong.duyvo.win từng bước (AI Studio → GitHub → Cloudflare)

## Luồng làm việc (100% từ AI Studio, chỉ bản thật)

```
AI Studio (sửa code)  ──đẩy 1 chiều──▶  GitHub repo (private)  ──Workers Builds──▶  Worker "bo3"  ──▶  bo3dinhduong.duyvo.win
                                                                  build: test + build
                                                                  deploy: migrate D1 + deploy
```

- **Không cần máy Mac, không cần GitHub Actions, không cần dòng lệnh.** Cloudflare tự build mỗi khi AI Studio đẩy code lên nhánh `main`.
- **Bộ khung là nguồn gốc** (đã chạy được: 25/25 kiểm thử đạt, build thành công, đã chạy thử với D1). AI Studio chỉ *thêm hoặc sửa từng phần*, không viết lại từ đầu.
- **Cổng an toàn nằm trong lệnh build:** `npm run build:cf` = kiểm tra kiểu + chạy test + build. Code AI Studio sai thì build đỏ và **trang đang chạy không bị ảnh hưởng** (Cloudflare giữ bản cũ).
- **Mỗi bước có "Cách kiểm tra".** Chưa đạt thì chưa sang bước sau.

---

## Bước 0. Đã có sẵn

- Cloudflare (13/12/2026): Worker `bo3dinhduong`, D1 `bo3-db` (3307cf22-a86f-45d1-8c13-135a7e7a6c2f), KV (c9f66bad42704b929cb7558258336930), R2 `bo3-r2`. Các ID đã điền trong `wrangler.jsonc`.
- `YT_CHANNEL_ID` = UCcEmchdHUm_ujd-gYwiUgLQ (kênh @quocduy2401).

## Bước 1. Đưa bộ khung vào AI Studio

1. Giải nén `bo3-app.zip` trên máy.
2. aistudio.google.com → **Build** → tạo app mới → dùng chức năng tải tệp/thư mục lên để đưa **toàn bộ** nội dung thư mục `bo3-app` vào (giữ nguyên cấu trúc: `package.json`, `package-lock.json`, `wrangler.jsonc`, `vite.config.ts`, `src/`, `public/`, `migrations/`, `tests/`, `scripts/`, `docs/`).
3. Câu lệnh đầu tiên cho AI Studio (dán nguyên văn):
```
Đây là dự án Cloudflare Workers + React đã chạy được, triển khai qua GitHub → Cloudflare Workers Builds.
KHÔNG viết lại, KHÔNG đổi cấu trúc thư mục, KHÔNG đổi package.json (scripts, phiên bản), wrangler.jsonc,
vite.config.ts, tsconfig*.json, và KHÔNG sửa các file migrations/ đã có. Không thêm index.html, metadata.json
hay file cấu hình riêng của AI Studio ở thư mục gốc nếu không được yêu cầu. Xác nhận đã nhận đủ file và chờ lệnh.
```
   Lưu ý: khung xem trước của AI Studio **không chạy được Worker/D1**, nên xem trước có thể trống hoặc lỗi API. Điều đó bình thường; kiểm tra thật trên tên miền sau khi deploy.

**Cách kiểm tra:** cây thư mục trong AI Studio có `wrangler.jsonc` và `migrations/0001_init.sql`, `0002_seed.sql`, `0003_updates.sql` ở đúng chỗ.

## Bước 2. Đẩy từ AI Studio lên GitHub

1. Trong AI Studio bấm nút **GitHub** → đăng nhập → tạo repo **private** tên `bo3dinhduong` → đẩy (push) lên nhánh `main`.
2. Mở repo trên github.com, kiểm tra ở thư mục gốc có `package.json` và `wrangler.jsonc` (không bị lồng trong thư mục con). Nếu bị lồng, ghi lại tên thư mục con để điền ô **Root directory** ở Bước 3.

**Cách kiểm tra:** repo có đủ file, **không** có `.dev.vars` (file bí mật, đã nằm trong `.gitignore`).

## Bước 3. Nối Cloudflare với repo (Workers Builds)

Cloudflare Dashboard → **Workers & Pages** → Worker `bo3dinhduong` → **Settings** → **Build** → **Connect** → chọn GitHub, cài Cloudflare GitHub App cho repo `bo3dinhduong`, rồi điền:

| Ô | Giá trị |
|---|---|
| Git repository | `bo3dinhduong`, nhánh production `main` |
| Build command | `npm run build:cf` |
| Deploy command | `npm run deploy:cf` |
| Root directory | để trống (hoặc tên thư mục con ở Bước 2) |
| Non-production branch builds | **tắt** (chỉ chạy bản thật) |
| API token | **Create new token** rồi thêm quyền **D1 Edit** (xem dưới) |

**Vì sao cần thêm quyền D1:** token mặc định của Workers Builds có quyền Workers Scripts, KV, R2, Workers Routes nhưng **không có D1**. Lệnh deploy cần D1 để tạo bảng và dữ liệu mẫu (`wrangler d1 migrations apply bo3-db --remote`). Cách làm: ở ô API token chọn tạo token mới; hoặc My Profile → API Tokens → sửa token "Workers Builds" vừa tạo → Add permission: Account / **D1** / **Edit** → Save.

`npm run deploy:cf` làm 2 việc theo thứ tự: chạy các migration D1 chưa chạy (tự bỏ qua migration đã chạy), rồi `wrangler deploy` (đọc cấu hình đã build, gắn tên miền `bo3dinhduong.duyvo.win` theo `custom_domain` trong `wrangler.jsonc`, Cloudflare tự cấp HTTPS).

**Cách kiểm tra:** sau khi Connect, Cloudflare tự chạy build lần đầu. Tab **Deployments / Builds** hiện bản build xanh. Bấm vào xem log: có dòng `Migrations ... applied` và `Deployed bo3dinhduong`.

## Bước 4. Thêm mã bí mật cho Worker (trên Dashboard)

Worker `bo3dinhduong` → **Settings** → **Variables and Secrets** → **Add** → chọn kiểu **Secret**:

| Tên | Giá trị |
|---|---|
| `ADMIN_TOKEN` | chuỗi ngẫu nhiên ≥ 32 ký tự (ví dụ tạo bằng trình quản lý mật khẩu). Dùng để đăng nhập `/admin/hang-cho`. |
| `GEMINI_API_KEY` | key miễn phí tại aistudio.google.com → Get API key |
| `NCBI_API_KEY` | tuỳ chọn, tăng hạn mức PubMed |

- Chỉ thêm kiểu **Secret**. Các biến thường (Text) đã khai báo trong `wrangler.jsonc`; nếu thêm biến Text trên Dashboard, lần deploy sau sẽ bị ghi đè. Secret thì được giữ nguyên qua các lần deploy.
- Không dán các mã này vào AI Studio, GitHub hay file nào trong repo.
- Ô "Build variables and secrets" trong mục Build là cho lúc build, **không** phải cho Worker. Không cần điền gì ở đó.

**Cách kiểm tra:** danh sách hiện 2 secret, giá trị bị ẩn.

## Bước 5. Kiểm tra bản thật

Trên điện thoại:
1. `https://bo3dinhduong.duyvo.win/api/health` trả `{"ok":true,...,"checks":{"d1":"ok","kv":"ok"}}` (D1 trống hoặc lỗi sẽ báo `"ok":false` kèm mã 503).
2. Trang chủ có ảnh thật và nút vàng "Được tư vấn" phía dưới; mở 1 bài thấy "Đọc nhãn thật", video phát tại chỗ; tìm "tao xoan" ra bài tảo.
3. Chia sẻ link một bài vào Zalo hoặc Facebook: hiện đúng tiêu đề, mô tả, ảnh.
4. `/admin/hang-cho` nhập `ADMIN_TOKEN` → vào được trang duyệt.
5. Google Search Console: thêm tài sản, gửi `https://bo3dinhduong.duyvo.win/sitemap.xml`.

Ảnh: trang tự lấy ảnh từ `public/img` khi R2 chưa có, nên **không bắt buộc** tải ảnh lên R2. Muốn dùng R2 (đổi ảnh không cần deploy lại): R2 → `bo3-r2` → Upload, giữ đường dẫn `img/<tên file>`.

## Mỗi lần sửa về sau

AI Studio sửa code → đẩy lên GitHub `main` → Cloudflare tự test, build, migrate, deploy (khoảng 2–4 phút). Build đỏ: bản cũ vẫn chạy; mở log build, chép đoạn lỗi vào AI Studio với câu: "Sửa lỗi build sau, giữ nguyên kiến trúc và các file cấu hình".
Thay đổi cơ sở dữ liệu: luôn yêu cầu AI Studio **tạo file migration mới** đánh số tiếp (`migrations/0004_ten.sql`), không sửa file cũ.

## Bước 6. Thêm bài mới (không cần AI Studio)

Gửi bài bằng API quản trị (dùng Postman, hoặc trang quản trị ở Bước 7):
```
PUT https://bo3dinhduong.duyvo.win/api/articles
Authorization: Bearer <ADMIN_TOKEN>
{ "title": "...", "excerpt": "...", "topic": "tao", "isPillar": false, "contentHtml": "<h2 id=\"...\">...</h2>...",
  "healthSensitive": false, "status": "published" }
```
- `healthSensitive: true` cho bài thuộc chủ đề "vấn đề sức khoẻ": hệ thống tự ẩn khối tư vấn và chỉ hiện video phù hợp.
- Video lồng giữa bài: `<figure class="vid" data-yt="ID11KYTU" data-start="835" data-title="..."><figcaption>...</figcaption></figure>`.

## Bước 7. Dùng AI Studio để thêm tính năng

Trong app AI Studio của dự án, mỗi lần **dán khối "Bối cảnh chung" + câu lệnh của mục đó**. Xong thì đẩy lên GitHub; Cloudflare tự test và deploy. Mỗi lần chỉ làm **một** tính năng để dễ tìm lỗi nếu build đỏ.

### Bối cảnh chung (dán đầu mọi câu lệnh)
```
Bạn là kỹ sư fullstack. Dự án: chuyên trang kiến thức tiếng Việt bo3dinhduong.duyvo.win.
Công nghệ cố định: Cloudflare Workers + Hono 4, D1, KV, R2, Analytics Engine; React 19 + react-router 7 + Tailwind 4; TypeScript strict; zod; vitest.
Triển khai: AI Studio → GitHub → Cloudflare Workers Builds (build: npm run build:cf, deploy: npm run deploy:cf). Không sửa package.json scripts, wrangler.jsonc, vite.config.ts, tsconfig*.json, migrations cũ; thay đổi DB = file migrations/000N_*.sql mới.
Kiến trúc: modular monolith, clean architecture theo docs/ARCHITECTURE.md (domain → application → infrastructure → http; chỉ container.ts nối interface với cài đặt).
Quy tắc bắt buộc:
- Không thêm thư viện mới nếu không thật cần; không đổi công nghệ.
- Không có nút "Mua"; nút hành động duy nhất là ConsultButton ("Được tư vấn tại Thực Dưỡng Phúc Thọ").
- Khối sản phẩm luôn có: "Thực phẩm bổ sung" + "Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh."
- Không gán công dụng phòng/chữa bệnh cho sản phẩm; nghiên cứu nói về thành phần.
- Mobile-first; mọi đầu vào API kiểm tra bằng zod; SQL tham số hoá; không cookie theo dõi.
- Sửa trực tiếp trong dự án; kèm test vitest cho logic mới; test cũ phải vẫn đạt.
```

### 4.1 Trang quản trị trên điện thoại
Các file liên quan: `src/worker/app.ts`, `src/worker/modules/articles/http/routes.ts`, `src/worker/modules/videos/http/routes.ts`, `src/web/app/router.tsx`, `src/shared/contracts.ts`.
```
Thêm trang /admin (React, lazy load) để soạn và quản lý nội dung trên điện thoại:
- Đăng nhập bằng ADMIN_TOKEN lưu trong sessionStorage (không lưu localStorage), gửi qua header Authorization.
- Danh sách bài (cả nháp), tạo/sửa bài: tiêu đề, slug, tóm tắt, chủ đề, bài trụ cột, nhạy cảm sức khoẻ, nội dung HTML, xem trước.
- Danh sách video: đổi chủ đề, ghim, ẩn, đặt mốc giây; nút "Đồng bộ kênh ngay" gọi POST /api/videos/sync.
- Backend: thêm GET /api/admin/articles (cả nháp) và PATCH /api/admin/videos/:youtubeId, dùng requireAdmin + rateLimit.
- robots.txt và header X-Robots-Tag: noindex cho /admin.
```
**Cách kiểm tra:** đăng nhập /admin bằng điện thoại, sửa một bài: nội dung đổi trên trang công khai trong vòng 5 phút (hoặc ngay lập tức vì cache được xoá).

### 4.2 Trang sản phẩm để nhúng sang cửa hàng
Các file liên quan: `src/worker/modules/embed/http/routes.ts`, `src/web/features/articles/EmbedArticle.tsx`, `src/web/app/router.tsx`.
```
Thêm route /embed/san-pham/:key (key: tao | co-lua-mi | greens) hiển thị thẻ sản phẩm gọn: ảnh thật, 3 điểm nổi bật,
liên kết "Đọc cẩm nang" mở bài trụ cột ở tab mới, khối tuân thủ. Dùng cơ chế postMessage chiều cao như EmbedArticle.
```
Nhúng vào Haravan: `<div data-bo3="san-pham/tao"></div><script src="https://bo3dinhduong.duyvo.win/embed.js" defer></script>`.
**Cách kiểm tra:** dán đoạn trên vào một trang thử trên Haravan, khung tự co giãn, không có thanh cuộn kép.

### 4.3 Cơ chế tự cập nhật có kiểm soát (ĐÃ CÓ SẴN trong bộ khung, chỉ cần bật)
Luồng: Cron 6:00 sáng thứ Hai (giờ VN) → PubMed tìm phân tích gộp, tổng quan hệ thống, thử nghiệm ngẫu nhiên mới (30 ngày) về spirulina, chlorella, cỏ lúa mì, B. coagulans/diệp lục → **code** loại trùng, xếp mức bằng chứng theo loại nghiên cứu và cỡ mẫu → **Gemini free** (dự phòng Workers AI) soạn tóm tắt tiếng Việt + đoạn "Cập nhật mới" dạng JSON → **code** kiểm tra định dạng và lọc từ cấm (gắn cờ ⚠ nếu vi phạm) → **hàng chờ**. Không có gì tự đăng.

Bật lên:
1. Thêm secret `GEMINI_API_KEY` (và tuỳ chọn `NCBI_API_KEY`) trên Dashboard như Bước 4.
2. Không cần làm gì thêm: cron đã khai báo trong `wrangler.jsonc`.
3. Model AI đổi được không cần sửa code: biến `GEMINI_MODEL` (mặc định `gemini-flash-latest`) và `WORKERS_AI_MODEL` trong `wrangler.jsonc`.
4. Workers AI dùng binding `AI` (đã khai báo), trên Cloudflare tự có.

Duyệt trên điện thoại: mở `https://bo3dinhduong.duyvo.win/admin/hang-cho`, nhập mã quản trị (chỉ lưu trong phiên). Mỗi mục có mức bằng chứng, link PubMed, cảnh báo ⚠ (nếu có), 2 ô sửa được. **Duyệt và đăng** = thêm vào Thư viện + chèn khung "Cập nhật mới từ nghiên cứu" vào bài liên quan + đổi ngày cập nhật + xoá cache + ghi nhật ký (một giao dịch D1). Hệ thống từ chối duyệt nếu văn bản sau khi sửa vẫn chứa từ cấm. Nút "Tìm nghiên cứu mới" chạy ngay không cần chờ thứ Hai.

**Cách kiểm tra:** trên trang thật bấm "Tìm nghiên cứu mới": hàng chờ có mục mới, trang công khai chưa đổi; bấm Duyệt: bài liên quan hiện khung "Cập nhật mới", Thư viện tăng 1 tài liệu.

### 4.4 Kiểm tra link hỏng và bài cũ
```
Cron ngày 1 hằng tháng: HEAD tất cả URL trong refs và trong contentHtml; lưu kết quả vào bảng link_checks;
đánh dấu bài có updated_at quá 12 tháng; hiện cảnh báo trong /admin.
```

## Bước 8. Theo dõi sau khi chạy

- Cloudflare → Workers → bo3dinhduong → Logs (đã bật observability): xem lỗi theo `requestId`.
- Analytics Engine: truy vấn SQL số lượt `consult_click` theo bài, `read_depth` 75–100% để biết bài nào thuyết phục nhất.
- Mỗi tháng: cập nhật thư viện, kiểm tra bao bì mới của hãng, cập nhật ảnh thật trên R2 (đổi tên file khi thay ảnh để phá cache).

## Khi gặp lỗi

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Build đỏ ở `tsc` hoặc `vitest` | code AI Studio sai kiểu hoặc làm hỏng test | chép lỗi trong log build vào AI Studio: "Sửa lỗi sau, giữ nguyên kiến trúc" |
| Build đỏ: `npm ci` lỗi / thiếu `package-lock.json` | AI Studio không đẩy hoặc sửa file lock | yêu cầu AI Studio khôi phục `package-lock.json` từ bộ khung |
| Deploy đỏ: `Authentication error` / `not authorized` ở bước `d1 migrations` | token build thiếu quyền D1 Edit | sửa token như Bước 3 rồi bấm Retry build |
| Deploy đỏ: lỗi tên miền / route | tên miền đã gắn cho Worker khác, hoặc token thiếu quyền vùng `duyvo.win` | gỡ tên miền cũ ở Worker kia; hoặc gắn tay ở Worker `bo3dinhduong` → Settings → Domains & Routes |
| Deploy đỏ: `Could not find wrangler.jsonc` | code bị lồng trong thư mục con | điền Root directory ở Bước 3 |
| API trả 500 "Cannot read properties of undefined" | thiếu binding | kiểm tra ID D1/KV/R2 trong `wrangler.jsonc` |
| Video mới không hiện | cron chạy 6 giờ/lần | chờ, hoặc gọi `POST /api/videos/sync` với ADMIN_TOKEN |
| Trang nhúng trống trên Haravan | tên miền cửa hàng chưa nằm trong `EMBED_ALLOWED_ORIGINS` và `public/_headers` | thêm tên miền vào cả hai chỗ |
