# Đăng nhập /admin bằng xác thực Google (Gmail)

Hệ thống hỗ trợ đăng nhập `/admin` trực tiếp bằng **Google OAuth 2.0 (Sign in with Google)** và chỉ cho phép đúng 2 tài khoản Gmail trong `ADMIN_EMAILS` (`wrangler.jsonc`):

- `quocduy240@gmail.com`
- `duyweb5@gmail.com`

*(Mã `ADMIN_TOKEN` và Cloudflare Access vẫn được giữ làm phương án dự phòng.)*

## Cách bật đăng nhập Google trực tiếp (làm 1 lần, khoảng 5 phút)

1. Mở **Google Cloud Console**: https://console.cloud.google.com/apis/credentials
2. Nếu chưa tạo màn hình đồng ý (OAuth consent screen):
   - Vào **APIs & Services → OAuth consent screen → External** (hoặc Audience).
   - Điền tên ứng dụng (ví dụ: `Bộ 3 Dinh Dưỡng Admin`) và email liên hệ.
   - Ở mục **Test users** (nếu để chế độ Testing), thêm cả `quocduy240@gmail.com` và `duyweb5@gmail.com` (hoặc bấm **Publish App**).
3. Tạo OAuth Client ID:
   - Vào **APIs & Services → Credentials → + Create Credentials → OAuth client ID**.
   - Application type: **Web application**.
   - **Authorized redirect URIs**: thêm URL callback của trang chính:
     - `https://bo3dinhduong.duyvo.win/auth/callback`
     - *(Nếu muốn thử ngay trên bản xem trước AI Studio, thêm thêm URL `/auth/callback` của bản preview).*
   - Bấm **Create**, sao chép **Client ID** và **Client Secret**.
4. Thêm 2 biến bí mật (Secret) trên Cloudflare Workers:
   - Vào **Cloudflare Dashboard → Workers & Pages → bo3dinhduong → Settings → Variables and Secrets**.
   - Thêm 2 mục kiểu **Secret**:
     - `GOOGLE_CLIENT_ID` = Client ID vừa tạo
     - `GOOGLE_CLIENT_SECRET` = Client Secret vừa tạo
5. Mở https://bo3dinhduong.duyvo.win/admin → bấm **Đăng nhập bằng Google (Gmail)** → chọn `quocduy240@gmail.com` hoặc `duyweb5@gmail.com`.

## Bảo mật áp dụng
- Dùng chuẩn **OAuth 2.0 Authorization Code + PKCE (S256)** và `state` dùng một lần gắn với cookie trình duyệt (`HttpOnly`, `Secure`, `SameSite=None`).
- Máy chủ tự gọi trực tiếp Google OIDC `userinfo`, bắt buộc `email_verified = true` và khớp chính xác danh sách `ADMIN_EMAILS`.
- Phiên quản trị lưu phía máy chủ trong Cloudflare KV (`7 ngày`), trình duyệt chỉ giữ cookie `HttpOnly` (không lưu token trên `localStorage`), kiểm tra chặt header `Origin` cho mọi thao tác thay đổi dữ liệu và đăng xuất.
