# Đăng nhập /admin bằng Gmail (Cloudflare Access)

Mã nguồn đã sẵn sàng: Worker chỉ cho vào khu quản trị khi Cloudflare Access xác nhận đúng Gmail trong `ADMIN_EMAILS` (`wrangler.jsonc`, hiện là `quocduy240@gmail.com,duyweb5@gmail.com`). Mã ADMIN_TOKEN vẫn dùng được làm dự phòng.

## Bật trên Cloudflare (làm một lần, khoảng 10 phút)
1. Dashboard Cloudflare → **Zero Trust**. Lần đầu sẽ được hỏi tên đội (team name) và gói: chọn **Free**. Ghi lại tên miền đội dạng `ten-doi.cloudflareaccess.com` (xem ở Settings → Custom pages / Team domain).
2. **Zero Trust → Settings → Authentication → Login methods**: thêm **Google** (dễ nhất) hoặc giữ **One-time PIN** (mã gửi về Gmail, không cần cài gì thêm).
3. **Zero Trust → Access controls → Applications → Create new application → Self-hosted and private**.
   - Public hostname 1: `bo3dinhduong.duyvo.win`, path `admin`
   - Public hostname 2: `bo3dinhduong.duyvo.win`, path `api/admin`
   - Policy: **Allow**, rule **Emails** = `quocduy240@gmail.com` và `duyweb5@gmail.com`
   - Login methods: Google và/hoặc One-time PIN. Session duration: 24 giờ (tuỳ).
   - Lưu lại.
4. Mở ứng dụng vừa tạo → tab **Overview/Basic information** → sao chép **Application Audience (AUD) Tag**.
5. **Workers & Pages → bo3dinhduong → Settings → Variables and Secrets**, thêm 2 mục kiểu **Secret**:
   - `ACCESS_TEAM_DOMAIN` = `ten-doi.cloudflareaccess.com` (không có https://)
   - `ACCESS_AUD` = mã AUD ở bước 4
6. Vào https://bo3dinhduong.duyvo.win/admin → Cloudflare hỏi Gmail → đăng nhập bằng `quocduy240@gmail.com` hoặc `duyweb5@gmail.com` → vào thẳng trang quản trị. Nút Thoát sẽ đăng xuất phiên Gmail.

Thêm người quản trị: thêm email vào policy (bước 3) **và** vào `ADMIN_EMAILS` (cách nhau dấu phẩy).
