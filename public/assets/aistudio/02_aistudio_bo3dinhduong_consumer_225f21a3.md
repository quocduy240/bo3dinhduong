# Hướng dẫn AI Studio (Phía Consumer): Tích hợp dịch vụ Mermaid vào `bo3dinhduong.duyvo.win`

Nạp file `.md` này vào **Google AI Studio** của dự án **`bo3dinhduong.duyvo.win`** (*Chăm sóc sức khoẻ chủ động — Bộ 3 dinh dưỡng xanh*). File này đi cặp với `01_aistudio_mermaid_live_editor_provider.md` (nạp cho dự án `Mermaid-Live_Editor`) và dùng chung **Hợp đồng Giao tiếp (Shared Contract v1)**.

## 1. Hợp đồng Giao tiếp Chung (Shared Contract v1 — Khớp 100% với `mermaidliveeditor`)

| Thông số hợp đồng | Giá trị chuẩn |
| :--- | :--- |
| Worker Provider trên cùng tài khoản Cloudflare | `mermaidliveeditor` |
| Named Entrypoint (RPC Class) | `MermaidService` |
| Binding trong `wrangler.toml` của `bo3` | `MERMAID_SVC` |
| Mã phân vùng dự án (`projectKey`) | `'bo3dinhduong'` |
| Route ảnh Same-Origin trên `bo3` | `GET /diagrams/:slug.png` và `GET /diagrams/:slug.svg` |
| Route danh sách sơ đồ cho Admin `bo3` | `GET /api/admin/diagrams` |
| Link sửa nhanh sơ đồ trên Editor | `https://mermaid.duyvo.win/s/<slug>` |

### Interface TypeScript phía Consumer (`src/types/mermaidRpc.ts`)

```ts
export interface RpcDiagramSummary {
  slug: string;
  title: string;
  projectKey: string;
  diagramType?: string;
  rough: boolean;
  version: number;
  hasPng: boolean;
  hasSvg: boolean;
  updatedAt: number;
}

export interface RpcDiagramImageResult {
  found: boolean;
  bytes?: ArrayBuffer;
  contentType?: string;
  etag?: string;
}

export interface MermaidServiceRpc {
  listDiagrams(projectKey?: string): Promise<RpcDiagramSummary[]>;
  getDiagramImage(slug: string, format: 'png' | 'svg'): Promise<RpcDiagramImageResult>;
  generateDiagram(
    request: {
      sourceText: string;
      kind?: string;
      direction?: string;
      language?: string;
      detail?: string;
    },
    callerId?: string
  ): Promise<{ code: string }>;
  repairDiagram(code: string, error: string, callerId?: string): Promise<{ code: string }>;
}
```

## 2. Tại sao kiến trúc Same-Origin Proxy qua RPC tối ưu nhất cho `bo3dinhduong.duyvo.win`

* **Giữ nguyên 100% độ cứng bảo mật của `bo3`:** Trang `bo3dinhduong.duyvo.win` hiện đang có header `Content-Security-Policy` cực chặt (`img-src 'self' data: https://i.ytimg.com; connect-src 'self'`) và `Cross-Origin-Opener-Policy: same-origin`. Khi phục vụ ảnh sơ đồ ngay tại `https://bo3dinhduong.duyvo.win/diagrams/<slug>.png` thông qua Service Binding RPC (`env.MERMAID_SVC`), trình duyệt coi đó là ảnh `'self'` — **không cần mở thêm domain ngoài vào CSP, không cần mở Popup chéo origin, không tốn thêm vòng DNS/TLS**.
* **Tối ưu Edge SSR & SEO:** Bài viết của `bo3` được Edge SSR trong `<main class="ssr-article prose-bo3">`. Khi nhúng `<figure>` với `<img src="/diagrams/<slug>.png">`, Googlebot và người dùng nhận ngay HTML hoàn chỉnh cùng ảnh sắc nét (`loading="lazy"`, `decoding="async"`), không phải tải thư viện `mermaid.js` nặng hàng trăm KB ở phía khách truy cập.
* **Cập nhật 1 chỗ, đổi toàn trang:** Sửa sơ đồ trên `https://mermaid.duyvo.win/s/<slug>` và bấm Cập nhật → `ETag` đổi phiên bản → trang `bo3` tự hiển thị ảnh mới sau tối đa 5 phút.

## 3. Prompt Giao việc cho Google AI Studio (Dự án `bo3dinhduong.duyvo.win`)

```markdown
Bạn là Senior Full-Stack Engineer chuyên về Cloudflare Workers (Edge SSR, D1, KV, Workers RPC) và React + Vite + TypeScript.
Hãy tích hợp dịch vụ đồ họa `mermaidliveeditor` vào dự án `bo3dinhduong.duyvo.win` theo đúng **Shared Contract v1** dưới đây.

### NGUYÊN TẮC BẮT BUỘC
1. KHÔNG cài thư viện `mermaid` vào bundle frontend của `bo3dinhduong.duyvo.win` (giữ LCP/INP xanh và dung lượng JS tối thiểu).
2. Giữ nguyên toàn bộ chính sách bảo mật hiện tại (`CSP`, `COOP: same-origin`, `X-Frame-Options: DENY`, `Referrer-Policy`). Không nới lỏng CSP trừ khi dùng phương án fallback không có Service Binding.
3. Thiết kế cơ chế **Graceful Degradation**: nếu chạy local dev mà chưa bật Worker `mermaidliveeditor` (tức `env.MERMAID_SVC` bị `undefined`), route `/diagrams/*` trả `503` gọn gàng (hoặc fallback proxy `https://mermaid.duyvo.win/i/<slug>.<ext>`), tuyệt đối không làm crash trang chủ hay bài viết SSR.
4. Giữ đồng bộ thẩm mỹ màu xanh dưỡng sinh `#16452a`, font Be Vietnam Pro và bố cục `.prose-bo3`.

---

### BƯỚC 1: Cấu hình Service Binding trong `wrangler.toml` (hoặc `wrangler.jsonc`) & Env Types
Thêm khai báo Service Binding vào cấu hình Wrangler của `bo3dinhduong`:
```toml
[[services]]
binding = "MERMAID_SVC"
service = "mermaidliveeditor"
entrypoint = "MermaidService"
```
(Nếu dùng `run_worker_first` trong `[assets]`, nhớ bổ sung `"/diagrams/*"` vào danh sách `run_worker_first` để Worker xử lý trước Static Assets.)

Tạo file `src/types/mermaidRpc.ts` chứa các interface `RpcDiagramSummary`, `RpcDiagramImageResult`, `MermaidServiceRpc` đúng như **Shared Contract v1**, và thêm `MERMAID_SVC?: MermaidServiceRpc` vào interface `Env` của Worker.

---

### BƯỚC 2: Tạo Route Same-Origin Image Proxy (`GET /diagrams/:file`) trên Worker của `bo3`
- Nhận đường dẫn `/diagrams/:file` khớp regex `^([a-z0-9-]+)\.(png|svg)$` (sai định dạng trả `400`).
- Nếu `env.MERMAID_SVC` tồn tại: gọi `const img = await env.MERMAID_SVC.getDiagramImage(slug, format)`.
  - Nếu `!img.found || !img.bytes` → trả `404` JSON `{ error: 'Diagram image not found' }`.
  - Kiểm tra `If-None-Match` khớp `img.etag` → trả `304 Not Modified`.
  - Trả `new Response(img.bytes, { status: 200, headers })` với:
    - `Content-Type`: `img.contentType`
    - `Cache-Control`: `public, max-age=300, stale-while-revalidate=86400`
    - `ETag`: `img.etag`
    - `X-Content-Type-Options`: `nosniff`
    - Riêng với `svg`: gắn thêm `Content-Security-Policy: sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:` để chống XSS.
- Nếu `env.MERMAID_SVC` không tồn tại (chỉ xảy ra khi dev 1 Worker độc lập): trả `503` hoặc fetch fallback từ `https://mermaid.duyvo.win/i/${slug}.${format}`.

---

### BƯỚC 3: Route Admin lấy danh sách sơ đồ của riêng `bo3` (`GET /api/admin/diagrams`)
- Nếu `bo3` có trang quản trị `/admin`: thêm route `GET /api/admin/diagrams` (bảo vệ bằng middleware auth sẵn có của `bo3`).
- Gọi `const diagrams = await env.MERMAID_SVC.listDiagrams('bo3dinhduong')` và trả về `{ diagrams }` kèm sẵn `embedUrl: "/diagrams/" + d.slug + ".png"` và `editUrl: "https://mermaid.duyvo.win/s/" + d.slug`.
- Tuyệt đối không lộ bất kỳ token nào của `mermaidliveeditor` xuống frontend.

---

### BƯỚC 4: Component `<Bo3DiagramFigure />` & Shortcode `[diagram ...]` cho cả SSR và React
1. Tạo component `src/components/Bo3DiagramFigure.tsx`:
   - Props: `{ slug: string; caption?: string; alt?: string; format?: 'png' | 'svg'; editable?: boolean }`.
   - Render `<figure className="my-8 rounded-2xl border border-[#16452a]/15 bg-white p-4 shadow-xs">`:
     - `<img src={`/diagrams/${slug}.${format}`} alt={alt || caption || slug} loading="lazy" decoding="async" className="mx-auto h-auto w-full max-w-4xl rounded-lg" />`
     - `<figcaption>` hiển thị chú thích gọn gàng bằng font Be Vietnam Pro; nếu `editable` (chế độ Admin), hiện thêm link nhỏ `Sửa sơ đồ` mở `https://mermaid.duyvo.win/s/${slug}` ở tab mới (`rel="noopener noreferrer"`).
     - Xử lý `onError`: hiển thị khung trạng thái nhẹ nhàng `"Sơ đồ đang được cập nhật"` thay vì icon ảnh vỡ xấu xí.
2. Hỗ trợ cú pháp Shortcode trong trình render bài viết (cả **Edge SSR HTML** lẫn **React client**):
   - Cú pháp: `[diagram slug="bo3-lich-uong-ngay" caption="Lịch dùng Bộ 3 dinh dưỡng xanh trong ngày"]`
   - Ở tầng Edge SSR: chuyển trực tiếp shortcode thành HTML `<figure class="bo3-diagram"><img src="/diagrams/bo3-lich-uong-ngay.png" alt="..." loading="lazy" decoding="async" /><figcaption>...</figcaption></figure>` để Googlebot index đầy đủ thẻ `<img>` và `alt`.

---

### BƯỚC 5: Kiểm thử & Xác minh
- Chạy `npm run lint` / `tsc --noEmit` và test build (`npm run build`).
- Kiểm tra `/api/health` của `bo3` vẫn trả `200 OK` và header `CSP` trên `/` vẫn giữ nguyên `img-src 'self' data: https://i.ytimg.com`.
```

## 4. Bộ 5 Slug sơ đồ gợi ý tạo sẵn trên `mermaid.duyvo.win` (chọn `project_key = bo3dinhduong`)

Sau khi deploy cả 2 dự án, bạn chỉ cần mở `https://mermaid.duyvo.win/`, chọn dự án **`bo3dinhduong`**, bật chế độ vẽ tay (`rough: true`) cho phong cách tối giản gần gũi, và lưu 5 sơ đồ cho 5 bài viết lõi:

| Bài viết trên `bo3dinhduong.duyvo.win` | Slug gợi ý | Nội dung sơ đồ nên vẽ |
| :--- | :--- | :--- |
| `/bai-viet/vi-sao-la-bo-3` | `bo3-ban-do-bo-tro` | Sơ đồ bổ trợ 3 chân kiềng: Tảo (đạm/sắt/B12) + Cỏ lúa mì (diệp lục/enzyme) + Organic Greens (39 thực vật/lợi khuẩn). |
| `/bai-viet/huong-dan-dung-bo-3` | `bo3-lich-uong-ngay` | Timeline trong ngày: Sau ăn sáng 90–120p (ly xanh 350 ml + tảo) → Sau ăn trưa 90p (tảo lần 2 + 200 ml nước ấm) + lộ trình làm quen 5 ngày đầu. |
| `/bai-viet/spirulina-chlorella` | `bo3-spirulina-vs-chlorella` | Sơ đồ so sánh 2 nhánh Spirulina vs Chlorella phá vách (tỷ lệ 50/50, vi chất nổi bật, tiêu chuẩn USDA Organic). |
| `/bai-viet/co-lua-mi-non` | `bo3-quy-trinh-co-lua-mi` | Lưu đồ từ cánh đồng non (chưa trổ đòng, không gluten) → sấy lạnh → bột pha ly nước xanh mỗi sáng. |
| `/bai-viet/organic-greens` | `bo3-39-thuc-vat-loi-khuan` | Mindmap phân nhóm 39 loại thực vật, lợi khuẩn *B. coagulans* và mục tiêu 30 loại thực vật/tuần. |

## 5. Thứ tự triển khai chuẩn trên macOS

1. **Triển khai `Mermaid-Live_Editor` trước** (apply migration `0002` + `0003` và `npm run cf:deploy`).
2. **Triển khai `bo3dinhduong.duyvo.win` sau** (để Cloudflare xác nhận binding `MERMAID_SVC` tới `mermaidliveeditor` hợp lệ).
3. Kiểm thử live bằng lệnh:
   ```bash
   curl -I https://bo3dinhduong.duyvo.win/diagrams/bo3-lich-uong-ngay.png
   ```
   Kỳ vọng: `HTTP/2 200`, `content-type: image/png`, có `etag`, và ảnh hiển thị trực tiếp trên bài viết mà **không có bất kỳ cảnh báo CSP nào trong Console trình duyệt**.
