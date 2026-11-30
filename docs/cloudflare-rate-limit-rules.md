# Khuyến nghị Cloudflare WAF / Edge Rate Limiting Rules

Vì `lib/server/rate-limit.ts` chạy theo từng Worker isolate (in-memory `Map`), để chống spam phân tán bền vững trên toàn cầu ở tầng biên Cloudflare, cấu hình các **Cloudflare Rate Limiting Rules** sau trong Dashboard (*Security → WAF → Rate limiting rules*):

| Tên Rule | Đường dẫn (`http.request.uri.path`) | Phương thức | Ngưỡng khuyến nghị | Thời gian chặn / Mitigate |
| :--- | :--- | :--- | :--- | :--- |
| **Order Creation Spam Protection** | starts with `/api/orders` | `POST` | `10 requests / 1 minute` per IP | `Block` (60s) |
| **Public Write Endpoints (RSVP / Wishes / Photos / PIN)** | equals `/api/rsvp`, `/api/wishes`, `/api/share/verify-pin` or matches `^/api/public/wedding/.+/photos$` | `POST` | `20 requests / 1 minute` per IP | `Managed Challenge` / `Block` (60s) |
| **Invite View Counter Burst Protection** | matches `^/api/invite/.+/view$` | `POST` | `30 requests / 1 minute` per IP | `Block` (60s) |
| **Dynamic OG Image Render Shield** | equals `/api/og/invite` | `GET` | `60 requests / 1 minute` per IP | `Block` (30s) |
| **Check Slug Enumeration Guard** | equals `/api/weddings/check-slug` | `GET` | `30 requests / 1 minute` per IP | `Block` (60s) |

## Ghi chú Cloudflare Cache & Cron

1. **OG Image Edge Cache:** `/api/og/invite` đã trả `Cache-Control: public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400` — đảm bảo Cache Rule trên Cloudflare tôn trọng header origin để giảm tải CPU render PNG.
2. **Cron Retention Tự động:** Cấu hình biến môi trường `CRON_SECRET` và gọi `POST /api/cron/retention` hằng ngày (`0 3 * * *` UTC+7 / `0 20 * * *` UTC) kèm header `Authorization: Bearer <CRON_SECRET>`.
