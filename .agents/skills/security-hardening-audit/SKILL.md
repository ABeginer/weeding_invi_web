---
name: security-hardening-audit
description: >-
  Checklist và quy trình rà soát, vá bảo mật cho Next.js App Router + Cloudflare Workers + Supabase + R2 + PayOS + Resend trên wedding_invi_web. Dùng khi viết API mới, sửa luồng thanh toán/trial/upload/check-in, hoặc thực hiện security audit.
---

# Security Hardening & Audit Runbook (`wedding_invi_web`)

Áp dụng checklist này mỗi khi thêm/sửa API route, luồng thanh toán, tải tệp R2, cổng công khai hoặc khi rà soát bảo mật định kỳ.

---

## 1. Auth, Trial & Paywall Gates
- **Supabase Lazy `PostgrestBuilder`**: `client.from(...).update(...)` chỉ gửi HTTP request khi có `await` (hoặc `.then()`). **Tuyệt đối cấm** dùng `void client.from(...).update(...)` không `await`.
- **Giới hạn 1 lần dùng thử Standard / tài khoản**: Kiểm tra đồng thời `users.standard_trial_used_at` và bảng `weddings` (`trial_plan = 'pro'`), không bỏ qua khi `hasPaidPlan`, chặn kích hoạt trial trên thiệp phụ (`parent_wedding_id`).
- **Đồng bộ cổng kiểm tra trên mọi endpoint công khai** (`/w/[slug]`, `/m/[slug]`, `/api/invite/[slug]`, `/api/public/wedding/[slug]`, `POST /api/rsvp` cả 2 nhánh `slug` & `weddingSlug`, `POST /api/wishes`):
  1. `isWeddingSuspendedRow` → `403`/`404`
  2. Thiệp phụ chưa thanh toán (`parent_wedding_id && plan === "free"`) → `403` (hoặc khóa mềm)
  3. `getWeddingTrialState(wedding).isLocked` → `403`
  4. `hiddenSections.includes("rsvp")` → `403` (trên `rsvp` & `wishes`)
  5. Gói `free` không phải trial đang hoạt động → chặn link chung.
- **DTO công khai & Cache**: `/api/public/wedding/[slug]` phải trả `Cache-Control: private, no-store` và chỉ trả DTO công khai (loại `id`, `parentWeddingId`, `publicViewCount`, `trialPlan`, `trialExpiresAt`).

## 2. Anti-Bot, Rate-Limit & Worker OOM (128 MB RAM)
- **Thứ tự xử lý chuẩn**: `rateLimit(...)` → kiểm tra `Content-Length` / `readBody(req, maxBytes)` → `verifyTurnstileToken(req, token, { expectedAction })` → truy vấn DB.
- **Cô lập namespace Rate-Limit**: Không nhét tham số chưa kiểm tra (`slug`) vào tên namespace của `rateLimit` (tránh bot gửi hàng nghìn slug rác đẩy sạch bucket của endpoint khác). Trên production ưu tiên `cf-connecting-ip`.
- **Turnstile `expectedAction` binding**: Mỗi nhóm form công khai dùng `action` riêng (`guest-photo`, `verify-pin`, `rsvp-wish`); `verifyTurnstileToken` phải fail-closed khi `data.action !== options.expectedAction`.
- **Khử trùng lặp lượt xem**: Mọi bộ đếm lượt xem giới hạn (`trackPublicWeddingView`, `trackGuestView`) phải đi qua `shouldCountViewForVisitor(scope, targetId, ip)` để 1 IP không thể khóa phá thiệp trong 1 giây.
- **Khóa sai PIN theo IP**: Lưu bộ đếm sai PIN theo `(weddingId, IP)` — **cấm** khóa toàn bộ thiệp trong `weddings.content` (tránh bot phá cổng lễ tân ngày cưới).
- **Chống Email Bombing & CPU DoS**:
  - Thông báo email RSVP phải có cooldown theo `(weddingId, guest)` và trần theo giờ/thiệp; lọc `[\r\n\t]` khỏi mọi chuỗi đưa vào `subject`.
  - `/api/og/invite` bắt buộc xác thực chữ ký HMAC (`verifyOgInviteParams`) sinh từ server.
  - Đặt trần cứng số dòng trên DB (`wishes`: 500, `guests`/`gifts`: 5.000).

## 3. Multi-Tenant Media, R2 & JSONB
- **Chuẩn hóa URL `/media/`**: Dùng `new URL(rawUrl, "https://inviwedd.invalid")` + `decodeURIComponent(pathname)`, chặn `..`, `\`, non-`https:`, và đảm bảo mọi `/media/` chỉ thuộc `weddings/${wedding.id}/` (hoặc `parent_wedding_id`).
- **Ảnh chờ duyệt / bị ẩn**: Không trả trực tiếp URL `/media/...` khi upload khách đang `pending`; `/media/[...key]` kiểm tra `suspended`, `hidden`, `pending` cho nhánh `album` và dùng `max-age=300` (không cache `immutable` 1 năm cho ảnh album khách).
- **Dọn rác R2 & Retention an toàn**: Luôn `await safeDeleteUnreferencedStorageKeys(...)` khi đổi nhạc/xóa thiệp; quét cả `weddings/{id}/story/` và `weddings/{id}/music/`; trong `retention.ts` phải snapshot `photos` theo trang (`500` dòng/lần), xóa `weddings` trong DB **trước** rồi mới xóa R2 của các thiệp đã xóa thành công.
- **Bảo toàn trường server trong `weddings.content`**: Mọi endpoint ghi đè `content` phải bảo toàn `suspended`, `photoModeration`, `trialReminder1dSentAt`, `trialExpiredEmailSentAt`.

## 4. Thanh toán, XSS, Redirect & Export
- **Webhook Bank/PayOS**: Bắt buộc `amount > 0` và `expectedAmount > 0`; ghi `bank_transactions` nguyên tử (bắt lỗi trùng `23505`) **trước** khi claim đơn; kiểm tra `error` khi update `weddings.plan` và xóa `trial_plan: null, trial_expires_at: null` (kể cả ở các route Ops thủ công).
- **Lọc URL & `postMessage`**:
  - `mapDirectionsUrl` chỉ nhận `https:` thuộc allowlist domain bản đồ (`sanitizeDirectionsUrl`).
  - `MarkdownContent`, `story[].imageUrl`, `preWeddingVideoUrl` chặn `javascript:`, `data:`, `vbscript:`.
  - Mọi `window.addEventListener("message", ...)` kiểm tra `event.origin === window.location.origin`; mọi `postMessage` dùng `window.location.origin` thay `"*"`.
- **CSV & Cookie**:
  - Xuất CSV mở bằng Excel phải thêm `'` trước ô bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r`.
  - Đọc cookie luôn bọc `decodeURIComponent` trong `try/catch`, không dùng `new RegExp` động từ `slug`.
  - Gắn `Cache-Control: private, no-store` và `Referrer-Policy: no-referrer` cho `/led/:slug*` và `/share/:slug*`.

## 5. Cổng Kiểm Chứng Bắt Buộc
```powershell
npx tsc --noEmit
npx eslint --max-warnings=0 <các-file-đã-sửa>
npm test
npm audit --omit=dev
```
