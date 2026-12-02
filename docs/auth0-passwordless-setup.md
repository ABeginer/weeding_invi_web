# Hướng dẫn bật Auth0 Passwordless Email (OTP 6 số) cho Zalo / Facebook WebView

Google chặn luồng OAuth bên trong trình duyệt nhúng (In-App WebView) của **Zalo, Facebook, Messenger, TikTok** với lỗi `403 disallowed_useragent`. Khi bật **Auth0 Passwordless Email (chế độ mã 6 số)**, khách hàng trong Zalo/Facebook có thể nhập Email → lấy mã 6 số → đăng nhập thẳng vào Inviwedd ngay tại WebView mà không cần thoát sang Safari/Chrome.

---

## Bước 1 — Chọn Authentication Profile `Identifier First`

1. Mở **Auth0 Dashboard** → **Authentication** → **Authentication Profile**.
2. Chọn **Identifier First** (hệ thống tự động lưu — thấy dòng `All changes are live`).
   > Không bật `Identifier First` sẽ không dùng được Passwordless cùng Universal Login mới.

---

## Bước 2 — Cấu hình Custom Email Provider (Resend / Brevo SMTP)

Auth0 Email Provider mặc định chỉ dùng thử nghiệm (không hỗ trợ tùy chỉnh template và dễ rơi vào Spam / vượt giới hạn gửi).

1. Vào **Branding** → **Email Provider**.
2. Bật công tắc **Use my own email provider** → chọn **SMTP** (hoặc provider bạn dùng).
3. Nếu dùng **Resend** (khuyên dùng, đã verify domain `inviwedd.date` trên Cloudflare DNS):
   - **From:** `Inviwedd <no-reply@inviwedd.date>`
   - **Host:** `smtp.resend.com`
   - **Port:** `465`
   - **Username:** `resend`
   - **Password:** API Key của Resend (`re_...`)
4. Bấm **Save** rồi gửi **Send Test Email** để xác nhận email vào hộp thư đến.

---

## Bước 3 — Bật Passwordless Email (chế độ 6-digit OTP Code)

1. Vào **Authentication** → **Passwordless** → bấm **Email**.
2. Tại tab **Settings**:
   - **From:** `Inviwedd <no-reply@inviwedd.date>` (phải khớp domain đã verify ở Bước 2, tránh để `<root@auth0.com>`).
   - **Subject:** `Mã xác nhận đăng nhập {{ application.name }}`
   - **Body (HTML):** đảm bảo có biến `{{ code }}` (chế độ OTP 6 số, **KHÔNG dùng Magic Link** vì bấm link từ app Mail sẽ mở Safari mất phiên trong Zalo WebView).
   - **Authentication Parameters:** `{ "scope": "openid profile email" }`
   - **OTP Expiry:** `300` seconds (5 phút)
   - **OTP Length:** `6` characters
   - Bấm **Save** ở góc dưới phải trước khi chuyển tab.
3. Chuyển sang tab **Applications**:
   - Bật công tắc cho Application của Inviwedd (`Wedding invitation website` / Web App chính).
4. Chuyển sang tab **Try** → nhập email của bạn → kiểm tra xem có hiện màn hình nhập mã **6 số** và nhận được mail từ `no-reply@inviwedd.date` hay không.

---

## Bước 4 — Bật biến môi trường trên Production / Cloudflare Workers

1. Cập nhật biến môi trường:
   ```env
   NEXT_PUBLIC_AUTH0_EMAIL_OTP_ENABLED=true
   ```
2. Deploy / restart ứng dụng.
3. Kiểm tra logic hoạt động:
   - Trên Chrome / Safari thông thường: `/auth/login?returnTo=...` giữ nguyên giao diện đăng nhập chuẩn (Google + Email).
   - Bên trong Zalo / Facebook / Messenger / TikTok WebView: nút đăng nhập tự động chuyển sang `/auth/login?connection=email&returnTo=...`, mở thẳng màn hình nhập Email + mã OTP 6 số (kèm nút phụ **Mở bằng Chrome (1 chạm)** trên Android hoặc **Sao chép link mở Safari** trên iOS).

---

## Bước 5 — Checklist tự kiểm chứng trên điện thoại thật

- [ ] Gửi link `https://inviwedd.date/tao-thiep` qua tin nhắn Zalo.
- [ ] Bấm mở ngay trong trình duyệt tích hợp của Zalo (cả Android & iPhone).
- [ ] Điền thử tên cô dâu/chú rể, kiểm tra thấy thông báo xanh/vàng thân thiện về **mã xác nhận 6 số qua Email**.
- [ ] Bấm **Lưu & Xuất bản** → Auth0 hiện ô nhập Email (không chuyển sang màn hình Google bị `403 disallowed_useragent`).
- [ ] Nhập Email → mở hộp thư lấy mã 6 số → nhập mã trong Zalo WebView → chuyển hướng thành công vào `/dashboard/weddings/[id]`.
