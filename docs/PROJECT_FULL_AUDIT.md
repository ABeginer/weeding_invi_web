# BÁO CÁO RÀ SOÁT TOÀN DIỆN MÃ NGUỒN — INVIWEDD (`inviwedd.date`)

> **Loại báo cáo:** Full Codebase & Product Audit (Read-Only)  
> **Phạm vi:** Toàn bộ mã nguồn dự án `wedding_invi_web` (Next.js App Router + Cloudflare Workers + Supabase + Cloudflare R2 + Auth0 + PayOS + Resend)  
> **Nguyên tắc:** Mọi nhận định đều đối chiếu trực tiếp từ mã nguồn thực tế, kèm đường dẫn file, hàm, route và cấu trúc bảng CSDL tương ứng.

---

## MỤC LỤC
1. [Phân khu 1: Kiến trúc hệ thống, Tech Stack & Tên miền / URL](#phân-khu-1-kiến-trúc-hệ-thống-tech-stack--tên-miền--url)
2. [Phân khu 2: Landing Page, Copywriting & SEO / OpenGraph](#phân-khu-2-landing-page-copywriting--seo--opengraph)
3. [Phân khu 3: Rà soát sâu luồng `/dashboard` & UX quản trị](#phân-khu-3-rà-soát-sâu-luồng-dashboard--ux-quản-trị)
4. [Phân khu 4: Trải nghiệm khách mời (Guest View) & Zalo WebView](#phân-khu-4-trải-nghiệm-khách-mời-guest-view--zalo-webview)
5. [Phân khu 5: Logic gói cước, Lưu trữ, 5 Công cụ miễn phí & B2B2C](#phân-khu-5-logic-gói-cước-lưu-trữ-5-công-cụ-miễn-phí--b2b2c)
6. [Phân khu 6: Tổng hợp điểm nghẽn & Bảng đánh giá khả thi tái cấu trúc (8 hạng mục ưu tiên)](#phân-khu-6-tổng-hợp-điểm-nghẽn--bảng-đánh-giá-khả-thi-tái-cấu-trúc)

---

## PHÂN KHU 1: KIẾN TRÚC HỆ THỐNG, TECH STACK & TÊN MIỀN / URL

### 1.1 Tech Stack & Hạ tầng thực tế

| Lớp kiến trúc | Công nghệ & Phiên bản thực tế | File cấu hình / Triển khai trọng yếu |
|---|---|---|
| **Framework & Runtime** | Next.js `^16.4.6` (App Router), React `^19.3.1`, TypeScript `^5.7.3` (`strict: true`) | `package.json:30-33,47`, `tsconfig.json:7-42`, `next.config.ts` |
| **Edge Deployment** | Cloudflare Workers via `@opennextjs/cloudflare: ^1.20.16`, `wrangler: ^4.160.1` (`nodejs_compat`, `2026-11-12`). Prod worker: `wedding-invitation`; Staging: `wedding-invitation-staging`. Middleware Next.js 16 dùng **`proxy.ts`** (không dùng `middleware.ts`). | `wrangler.jsonc:1-57`, `open-next.config.ts:1-9`, `proxy.ts:1-91`, `worker-entry.ts:1-36` |
| **Styling & UI** | Tailwind CSS `^4.0.9` + `@tailwindcss/postcss`, `motion: ^14.14.0` (`LazyMotion` + `domAnimation`), `lucide-react: ^0.475.0`, `clsx`, `tailwind-merge`. Không dùng Radix/Shadcn package — UI primitives tự xây tại `components/ui/*`. | `package.json:23,28-29,34,38,46`, `components/theme/MotionProvider.tsx:21` |
| **Database** | Supabase PostgreSQL (`@supabase/supabase-js: ^2.119.0`). Singleton `db()` dùng `SUPABASE_SECRET_KEY` (service role). **Zero-Trust RLS**: 100% bảng đều bật RLS và `revoke all ... from anon, authenticated`; mọi truy vấn đi qua Next.js Server/API. Gồm **16 bảng** (`users`, `designer_templates`, `designer_template_versions`, `designer_assets`, `ops_members`, `audit_logs`, `weddings`, `events`, `guests`, `guest_events`, `wishes`, `photos`, `gifts`, `orders`, `bank_transactions`, `wedding_collaborators`) + 4 triggers/RPCs. | `lib/server/supabase.ts:53-67`, `supabase/staging_init.sql` (606 dòng) + 26 file migration |
| **Authentication** | Auth0 (`@auth0/nextjs-auth0: ^4.33.0`, singleton `getAuth0()`). Custom claim `AUTH0_EMAIL_CLAIM = "https://thiepcuoi/email"`. Tự động chuyển `connection=email` (OTP 6 số) khi mở trong Zalo/FB/TikTok WebView để né lỗi Google `403 disallowed_useragent`, kèm Android Chrome Intent. | `lib/auth0.ts:5-17`, `proxy.ts:43-78`, `lib/auth-url.ts:48-88`, `config/site.ts:1` |
| **File Storage & Media** | Cloudflare R2 binding `PHOTOS` (`thiep-cuoi-photos` / `thiep-cuoi-photos-staging`). Kiểm tra magic bytes JPEG/PNG/WebP, hỗ trợ streaming `206 Partial Content`, Edge cache purge khi xóa. Proxy công khai tại `/media/[...key]`. | `wrangler.jsonc:28-33`, `lib/server/storage.ts:1-266`, `app/media/[...key]/route.ts` |
| **Thanh toán** | **PayOS** gọi trực tiếp REST API `https://api-merchant.payos.vn/v2/payment-requests` + ký/xác thực HMAC-SHA256 bằng Web Crypto API (`crypto.subtle`). Có thêm fallback **Bank Webhook** thủ công (`BANK_WEBHOOK_SECRET`). | `lib/server/payos.ts:3,78-100`, `lib/server/payments.ts`, `lib/server/order-creation.ts`, `app/api/webhooks/payos/route.ts`, `app/api/webhooks/bank/route.ts` |
| **Email & Anti-Bot** | **Resend** gọi trực tiếp HTTP API bằng `fetch` (`RESEND_API_KEY`) tại 3 nơi: thông báo RSVP (`lib/server/rsvp-notify.ts`), nhắc hết hạn dùng thử (`lib/server/trial-reminders.ts`), báo đơn Concierge (`app/api/webhooks/payos/route.ts`). Chống spam bằng Cloudflare Turnstile (`lib/server/turnstile.ts`), honeypot `website_url`, và in-memory rate limit (`lib/server/rate-limit.ts`). | `lib/server/rsvp-notify.ts:70-166`, `lib/server/trial-reminders.ts:98-227`, `lib/server/turnstile.ts` |
| **Cron Jobs** | Cloudflare Workers Cron `"0 3 * * *"` (03:00 UTC hằng ngày) tại `worker-entry.ts:20-36` gọi `purgeExpiredFreeWeddings` & `sendTrialExpirationReminders`. Có thêm endpoint `POST /api/cron/retention` (bảo vệ bằng `Bearer CRON_SECRET`) chạy cho cả 3 gói `free`/`pro`/`vip`. | `wrangler.jsonc:6-11`, `worker-entry.ts:20-36`, `app/api/cron/retention/route.ts` |
| **Validation, Export & Video** | `zod: ^4.6.7`, `jose: ^6.2.17`, `qrcode: ^1.5.4`, `jsqr: ^1.4.0`, `fflate: ^0.8.2`. Nén ảnh client WebP (`lib/image/compress.ts`), xuất video 9:16 client bằng Canvas + `MediaRecorder` (`lib/video/invitation-video-exporter.ts`), Boarding Pass PNG (`lib/export-boarding-pass.ts`), Standee QR A5/A6 (`lib/export-table-qr-poster.ts`), Album ZIP (`lib/export-photo-wall-zip.ts`), CSV (`lib/export-guests-csv.ts`), OG PNG động (`app/api/og/invite/route.tsx`). Ngoài ra có skill marketing nội bộ `.agents/skills/inviwedd-auto-reels/` (Playwright + TTS + Faster-Whisper + FFmpeg). | `lib/video/*`, `lib/image/compress.ts`, `lib/export-*.ts`, `.agents/skills/inviwedd-auto-reels/` |

### 1.2 Cây thư mục chính & Danh mục toàn bộ Routes

```text
wedding_invi_web/
├── app/                # Next.js App Router (pages, API routes, /media proxy, robots, sitemap)
├── components/         # UI phân theo domain (album, blog, create, dashboard, demo, invitation, landing, led, ops, pricing, share, templates, tools, ui, wedding)
├── config/             # site.ts, plans.ts, pricing.ts, landing.ts, share-templates.ts, template-features.ts, template-sections.ts, tools-copy.ts
├── content/            # demo.ts (dữ liệu mẫu 60 thiệp) & blog/*.mdx (5 bài viết)
├── hooks/              # Custom React hooks
├── lib/                # Core utilities, server/ (27 modules), image/compress.ts, video/, exporters
├── public/             # templates/ (648 .webp, 19.06MB), photos/, images/, sfx/, demo/, fonts/, blog/covers/
├── supabase/           # staging_init.sql + 26 migration SQL files
├── templates/          # 60 mẫu trong TEMPLATE_REGISTRY + shared/ + LiveTemplateRenderer + TemplatePreviewRenderer
├── tests/              # Unit & integration tests (node --test)
├── .agents/skills/     # 5 agent skills nội bộ (inviwedd-auto-reels, k-minimalist-template-design, ...)
├── proxy.ts            # Next.js 16 middleware (domain redirect, Auth0, route guards)
├── worker-entry.ts     # Cloudflare Worker entry (OpenNext fetch + scheduled cron)
└── wrangler.jsonc      # Cloudflare Workers, R2 & Cron config
```

#### Toàn bộ Page Routes
- **Public & SEO:** `/`, `/thiep-cuoi`, `/mau-thiep` (redirect `/thiep-cuoi`), `/mau/[templateId]` (`301` `/mau/basic-1` → `/mau/vuon-o-liu`), `/tao-thiep`, `/tao-thiep/preview`, `/tao-thiep/luu`, `/blog`, `/blog/[slug]`, `/cong-cu`, `/cong-cu/bang-tinh-dam-cuoi` (`301` từ `/cong-cu/du-tru-chi-phi`), `/cong-cu/doi-am-lich`, `/cong-cu/tao-loi-moi-zalo`, `/cong-cu/tao-danh-sach-khach-moi`, `/cong-cu/quiz-dam-cuoi-co-dau-chu-re`, `/chinh-sach/{bao-mat,dieu-khoan-su-dung,thanh-toan,cung-cap-dich-vu,doi-tra-hoan-tien}`, `/robots.txt`, `/sitemap.xml`.
- **Guest & Live Event (noindex, không có route gốc `/[slug]`):**
  - `/w/[slug]` — Link thiệp công khai chung.
  - `/m/[slug]` — Link thiệp cá nhân hóa từng khách (`guests.slug`).
  - `/m/[slug]/tra-cuu-ban` — Tra cứu số bàn & thẻ check-in QR.
  - `/a/[slug]` (và redirect `/photo-wall/[slug]`) — Cổng Album QR khách gửi ảnh.
  - `/led/[slug]` — Màn hình LED trình chiếu ảnh sân khấu (`?key=<ledToken>`).
  - `/share/[slug]` — Cổng Trợ lý/Gia đình (Check-in QR, duyệt ảnh, xem bàn; bảo vệ bằng PIN 4 số).
  - `/qa/[slug]` — QA Runner (trả `notFound()` khi `NODE_ENV === "production"`).
- **Auth, Dashboard & Ops:**
  - `/auth/*` (xử lý qua `proxy.ts:43-62`), `/dashboard`, `/dashboard/new`, `/dashboard/weddings/[id]`, `/dashboard/so-mung`.
  - `/ops`, `/ops/orders`, `/ops/transactions`, `/ops/weddings`, `/ops/weddings/[id]`, `/ops/users`, `/ops/users/[id]`, `/ops/roles`, `/ops/audit`.

#### Toàn bộ 57 `/api/**` & `/media/**` Route Handlers
- **Public / Guest / Media (9):** `GET /media/[...key]`, `GET /api/og/invite`, `GET /api/public/wedding/[slug]`, `POST /api/public/wedding/[slug]/photos`, `GET /api/invite/[slug]`, `POST /api/invite/[slug]/view`, `POST /api/rsvp`, `GET,POST /api/wishes`, `GET /api/weddings/check-slug`.
- **Share Portal (5):** `POST /api/share/verify-pin`, `GET /api/share/guests`, `POST /api/share/check-in`, `POST /api/share/moderate-photo`, `POST /api/share/set-mode`.
- **Dashboard & User (20):** `POST /api/me`, `PATCH /api/me/theme`, `GET,POST /api/weddings`, `GET,PATCH,DELETE /api/weddings/[id]`, `PATCH /api/weddings/[id]/content`, `POST /api/weddings/[id]/clone-second`, `GET,POST,DELETE /api/weddings/[id]/collaborators`, `GET,POST,PATCH /api/weddings/[id]/events`, `PATCH,DELETE /api/weddings/[id]/events/[eventId]`, `GET,POST /api/weddings/[id]/guests`, `POST,PATCH,DELETE /api/weddings/[id]/guests/bulk`, `PATCH,DELETE /api/weddings/[id]/guests/[guestId]`, `POST /api/weddings/[id]/guests/[guestId]/events`, `GET,POST,PATCH /api/weddings/[id]/photos`, `DELETE /api/weddings/[id]/photos/[photoId]`, `POST /api/weddings/[id]/story-photo`, `POST /api/weddings/[id]/music`, `GET,POST /api/weddings/[id]/gifts`, `PATCH,DELETE /api/weddings/[id]/gifts/[giftId]`, `GET,POST,PATCH,DELETE /api/weddings/[id]/wishes`, `GET /api/weddings/[id]/stats`.
- **Orders, Webhooks & Cron (6):** `POST /api/orders`, `POST /api/orders/payos`, `GET /api/orders/[id]`, `POST /api/webhooks/payos`, `POST /api/webhooks/bank`, `POST /api/cron/retention`.
- **Ops Admin (17):** `/api/ops/{me,stats,audit,roles,users,users/[id],weddings,weddings/[id],weddings/[id]/plan,weddings/[id]/suspend,orders,orders/[id]/confirm,orders/[id]/cancel,bank-transactions,bank-transactions/[id]/match,retention/run}`.

### 1.3 Cấu hình Tên miền & Hệ thống URL / Slug

#### A. Các vị trí đang hardcode `inviwedd.date` / tên miền
Mặc dù có helper trung tâm `resolveAppBaseUrl()` tại `config/site.ts:3-16` (đọc `NEXT_PUBLIC_APP_URL` → `APP_BASE_URL` → `SITE_URL` → `NEXT_PUBLIC_SITE_URL` → fallback `"https://inviwedd.date"`), hiện vẫn còn **19 file runtime** hardcode trực tiếp domain:
- **Core & Redirect:** `proxy.ts:14,26` (`workers.dev` → `https://inviwedd.date`), `config/site.ts:13,41,76`, `wrangler.jsonc:38-39`, `app/page.tsx:92`.
- **Email & OG & Export:** `app/api/og/invite/route.tsx:292`, `app/api/webhooks/payos/route.ts:63`, `lib/server/rsvp-notify.ts:114,125`, `lib/server/trial-reminders.ts:47,124`, `lib/export-table-qr-poster.ts:186,286`, `lib/wedding-quiz-builder.ts:415`, `components/dashboard/VideoExportModal.tsx:89`.
- **UI & Templates & Legal:** `components/invitation/FreeWatermarkBadge.tsx:15`, `components/create/CreateWeddingBuilder.tsx:1356` (`inviwedd.date/w/`), `components/landing/interactive-feature-bento.tsx:302,444-445,508`, `templates/mac-lam-kim-tuyen/index.tsx:1193`, `lib/legal-config.ts:28`, `app/chinh-sach/{bao-mat,cung-cap-dich-vu,dieu-khoan-su-dung}/page.tsx`, `.env.example:62` (`hotro@inviwedd.com`).
- **Ngoài runtime:** 5 file `.github/workflows/seo-*.yml`, `.agents/skills/inviwedd-auto-reels/*`, 8 file `tests/*.test.ts`.

#### B. Checklist đổi sang tên miền mới (`.vn`/`.com`) hoặc tách domain riêng cho link gửi khách
1. **Đổi domain chính:** Cập nhật Cloudflare Custom Domain + 301 Redirect từ `inviwedd.date` (trừ `POST /api/webhooks/*`); cập nhật Cloudflare Secrets (`APP_BASE_URL`, `SITE_URL`, `NEXT_PUBLIC_SITE_URL`, `RESEND_FROM_EMAIL`, `NEXT_PUBLIC_SUPPORT_EMAIL`); cập nhật **Auth0** (Allowed Callback/Logout/Web Origins), **PayOS** (Webhook URL), **Resend** (SPF/DKIM/DMARC), **Cloudflare Turnstile** (Allowed Hostnames); và refactor 19 file runtime trên dùng `resolveAppBaseUrl()`.
2. **Tách domain riêng cho khách mời (VD: `inviwedd.vn` cho web/dashboard, `thiep.vn` cho link khách):** Bổ sung `NEXT_PUBLIC_INVITE_BASE_URL` / `resolveInviteBaseUrl()` trong `config/site.ts`, trỏ cả 2 domain vào cùng Worker `wedding-invitation`, bổ sung host-routing guard trong `proxy.ts` (trên domain thiệp chỉ cho phép `/w/*`, `/m/*`, `/a/*`, `/led/*`, `/share/*`, `/media/*`, `/api/{rsvp,wishes,invite,public,share,og}/*`; chuyển `/dashboard`, `/ops`, `/tao-thiep` về domain chính để khớp cookie Auth0), và thay các chỗ copy link/QR sang `resolveInviteBaseUrl()`.

#### C. Cơ chế sinh URL Link chung & Link cá nhân
- **Link chung (`/w/[slug]`):** **ĐÃ HỖ TRỢ CUSTOM COUPLE SLUG** trong `weddings.slug` (`check (slug ~ '^[a-z0-9-]{3,40}$')`, `supabase/staging_init.sql:148`). `suggestWeddingSlug(groom, bride)` (`lib/wedding-slug.ts:46-66`) tự gợi ý dạng `minh-quan-khanh-van`, check trùng realtime qua `GET /api/weddings/check-slug`, cho phép đổi slug sau khi tạo tại `PATCH /api/weddings/[id]` (`route.ts:137-145`). **Tuy nhiên**, hiện vẫn gắn tiền tố `/w/`, chưa có route gốc `/minhquan-khanhvan` (không có `app/[slug]/page.tsx`).
- **Link cá nhân (`/m/[slug]`):** **ÉP CỨNG HASH HEX 12 KÝ TỰ NGẪU NHIÊN** tại `guests.slug` (`default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) check (slug ~ '^[a-f0-9]{12}$')`, `supabase/staging_init.sql:220`). Cả `POST /api/weddings/[id]/guests` và `bulk` đều không cho truyền slug tùy chỉnh.

---

## PHÂN KHU 2: LANDING PAGE, COPYWRITING & SEO / OPENGRAPH

### 2.1 Quét thuật ngữ kỹ thuật (Tech Jargon) gây khó hiểu cho cô dâu phổ thông

| Khu vực | File & Dòng | Thuật ngữ kỹ thuật xuất hiện nguyên văn |
|---|---|---|
| **Trang chủ & Meta** | `app/layout.tsx:55`, `config/landing.ts:7,22,29,96,100,145,164`, `components/landing/hero.tsx:218` | `RSVP`, `check-in`, `Dashboard`, `Standard`, `Điện thoại (390px)`, `placeholder` (*"đang ở trạng thái placeholder"*) |
| **Bento Tiện ích & Công cụ** | `components/landing/interactive-feature-bento.tsx:83,175,243,318,334,384`, `config/tools-copy.ts:69` (hiển thị tại `tools-preview.tsx:79`), `navbar.tsx:297,309` | `RSVP`, `Gallery & QR`, `Zalo Link`, `Boarding Pass & VietQR`, `WEDDING BOARDING PASS`, **`OpenGraph 1200×630`**, **`xuất Excel UTF-8`**, `OTP 6 số` |
| **Bảng giá & Thanh toán** | `config/pricing.ts:121-122,163,166-167,184-185,217`, `pricing-table.tsx:33,166,277,335,360,406,439,547,562`, `pricing-modals.tsx:431-432,746`, `faq.tsx:23,38,53` | `MP4/WebM`, `Watermark`, `CSV mở bằng Excel (UTF-8)`, `QR Check-in`, `Preview Zalo`, `Upload`, `.ZIP`, `concept`, `dresscode`, `font`, `monogram`, raw `w.slug` trong `<select>`, `payOS` / `PayOS` |
| **Bộ mẫu thiệp & Preview** | `config/template-features.ts` (rất dày đặc!), `templates/registry.ts:315,718,795,821,872-1205`, `template-grid-browser.tsx:44-45` | **`Pure Foley`** (16 lần), **`60fps`** (14 lần), **`WebKit`** (`2 pha WebKit`, `3D WebKit` — 3 lần tại dòng 205, 345, 433), **`Web Audio`** (169), **`Hero`** (5 lần), **`#895E5A`**, **`Contact Sheet 35mm`**, **`16–17px` / `48px`**, `Amaj7`, `ASMR`, `VHS`, `CRT`, `Split-Flap`, `Pure Minimalism`, `K-Minimalist`, `Scrapbook`. Ngoài ra `config/template-features.ts:28` vẫn gắn sai `comingSoon: true` cho *"Xuất danh sách khách ra Excel"* (mâu thuẫn với `config/pricing.ts:184` & `faq.tsx:38`). |

### 2.2 Quét dữ liệu mẫu / Demo text & Lỗi xưng hô nghiêm trọng
1. **Lỗi xưng hô "Chú Bảy ... chúng mình nhé!" ngay trên trang chủ (`components/landing/interactive-feature-bento.tsx:439-440`):**
   - State mặc định là `ROLE_CHIPS[0]` (`"Cô / Chú"`, `"Chú Bảy"`). Card 5 bỏ qua `salutation.zaloMessage` mà nối chuỗi cứng: `` `${salutation.invitePrefix} ${salutation.guestLabel} đến chung vui cùng chúng mình nhé!` `` → hiển thị ngay trên màn hình: **`"Trân trọng kính mời Chú Bảy cùng Gia đình đến chung vui cùng chúng mình nhé!"`** — tự xưng *"chúng mình nhé!"* với bậc chú bác, phá vỡ thông điệp *"chuẩn lễ nghĩa"*.
   - Đồng thời dòng `505` của card preview Zalo vẫn hardcode `"Trân trọng kính mời bạn xem thiệp..."` kể cả khi đang chọn `"Chú Bảy"` / `"Bác Ba"`.
2. **Số liệu giả lập chưa gắn nhãn minh họa (`interactive-feature-bento.tsx:29-34,101-160,341-365`):**
   - `RSVP_STATS = { accepted: 48, pending: 12, declined: 4 }`, `42 khẩu phần` mặn, `06 khẩu phần` chay, `BÀN 08`, link demo `inviwedd.date/m/7a8f12c9e104` / `w/minh-quan-khanh-van`, cặp đôi `Minh Quân & Khánh Vân`, địa điểm `Gem Center, Quận 1`.
3. **Dữ liệu placeholder thiếu chỉn chu trong `content/demo.ts`:**
   - Mẫu `sen-ngoc-tram-nam` (`content/demo.ts:468-471`): tên phụ huynh là **`"Ông Nguyễn Văn Tèo / Bà Nguyễn Thị Nở"`** và `"Ông Đỗ Văn Tý / Bà Nguyễn Thị Mùi"`; ngày cưới `2036-11-25` lệch với sự kiện `2031-07-15` (`content/demo.ts:44,55`).
   - Fallback cho ~30+ mẫu mới (`content/demo.ts:1507-1508`): `"Ông Nguyễn Văn A & Bà Trần Thị B"` / `"Ông Lê Văn C & Bà Phạm Thị D"`.
   - Lỗi chính tả công giáo (`content/demo.ts:68,1404,1437,1470`): viết `"Thành Lễ"` thay vì `"Thánh Lễ"`.

### 2.3 Social Proof / Đánh giá thật / Case Study
- **Hiện trạng: 0% (HOÀN TOÀN CHƯA CÓ).** Kiểm tra `app/page.tsx` và `components/landing/landing-page-client.tsx:138-156` xác nhận trang chủ chỉ gồm 8 khối (`HeroSection`, `TemplateShowcase`, `InteractiveFeatureBento`, `ToolsPreviewSection`, `HowItWorks`, `PricingTable`, `LandingFaq`, `LandingFooter`). Không có bất kỳ component testimonial, đánh giá khách hàng, ảnh tiệc thực tế hay case study nào.

### 2.4 Cơ chế OpenGraph & Rủi ro khi dán link lên Zalo
- **Link cá nhân (`/m/[slug]` — `app/m/[slug]/page.tsx`):**
  - Tính năng OG cá nhân hóa bị khóa sau cờ `content.shareGuestName` (`L56-58`) — **MẶC ĐỊNH LÀ `false`** (`lib/wedding-data.ts:131`). Nếu cặp đôi không chủ động bật trong Dashboard, link `/m/[slug]` chỉ hiện ảnh chung.
  - Khi bật `shareGuestName`: `generateMetadata` gọi `signOgInviteParams` ký HMAC tạo ảnh PNG `1200×630` tại `app/api/og/invite/route.tsx` (Satori `ImageResponse`, **chỉ có chữ nền giấy, không có ảnh cưới cặp đôi**, hardcode `style: "olive"` dù API hỗ trợ 4 màu, và **không dùng `buildSalutation()`** mà hardcode `"Trân trọng kính mời"`).
  - Khi tắt `shareGuestName` (mặc định) và trên **Link chung (`/w/[slug]` — `app/w/[slug]/page.tsx`)**: lấy `og` photo → `heroUrl` → `coverImage` (đều là `.webp`).
- **5 Rủi ro thực tế với Zalo Crawler & SEO:**
  1. **Ảnh WebP & sai tỷ lệ khung hình:** Upload R2 ép đuôi `.webp` (`lib/server/storage.ts:59`). Một số bản Zalo mobile/desktop cũ xử lý kém `og:image` dạng `image/webp`; đồng thời khi không có ảnh `og` riêng, fallback lấy `heroUrl`/`coverImage` dạng **dọc** trong khi metadata khai báo `1200×630` → Zalo cắt cụt ảnh.
  2. **Lỗi cache vĩnh viễn font `null` ở `/api/og/invite/route.tsx:19-57`:** Tải Google Fonts TTF lúc runtime (timeout 2500ms); nếu lần đầu timeout/lỗi mạng, `cachedFontsPromise` lưu vĩnh viễn `{ serif: null, sans: null }` cho cả vòng đời Worker isolate → **vỡ toàn bộ dấu tiếng Việt trên ảnh OG**.
  3. **Chặn 429 chính Zalo Crawler (`app/api/og/invite/route.tsx:60`):** `rateLimit(request, "og-invite", 60, 60_000)` giới hạn 60 req/phút/IP. Nếu cô dâu dán >60 link `/m/[slug]` lên Zalo trong 1 phút, shared egress IP của Zalo sẽ bị trả `429` và Zalo cache thẻ preview lỗi.
  4. **`robots.ts` chặn `/api/` và `/media/` (`app/robots.ts:26,32,33,39`):** Các preview crawler tôn trọng `robots.txt` sẽ bị chặn lấy ảnh OG.
  5. **Mâu thuẫn Sitemap vs Noindex:** `app/sitemap.ts:96-103` nộp toàn bộ `/mau/[templateId]` dù `app/mau/[templateId]/page.tsx:43` đặt `noindex`, và nộp `/mau-thiep` dù trang này redirect 307 sang `/thiep-cuoi`.

---

## PHÂN KHU 3: RÀ SOÁT SÂU LUỒNG `/dashboard` & UX QUẢN TRỊ

### 3.1 Luồng End-to-End (Login → Tạo thiệp → 2 thiệp Nhà Trai/Gái → Ảnh/Nhạc → Publish)
1. **Tạo thiệp Guest-first (`/tao-thiep`):** `CreateWeddingBuilder` (`components/create/CreateWeddingBuilder.tsx`) 4 tab (`info`, `event`, `photos`, `style`), lưu nháp `localStorage` (`lib/wedding-draft.ts`) + ảnh IndexedDB (`lib/draft-photos-idb.ts`). Khi lưu sẽ đi qua `/tao-thiep/luu` (`SaveDraftPageClient.tsx`) → Auth0 login (có hỗ trợ Email OTP / Chrome Intent cho Zalo WebView) → tự động tạo wedding + event + upload ảnh → chuyển tới `/dashboard/weddings/[id]`.
2. **Quản trị chi tiết (`/dashboard/weddings/[id]`):** `WeddingDetailView.tsx` gồm **8 tab** (`info`, `events`, `photos`, `guests`, `wishes`, `stats`, và 2 tab gói Pro/VIP: `moderation`, `assistant`), auto-save sau `900ms`, không có nút Publish riêng (lưu là live ngay trên `/w/[slug]`).
3. **Tách 2 thiệp Nhà Trai / Nhà Gái (`POST /api/weddings/[id]/clone-second`):** Tự đảo `hostFirst` (`groom` ↔ `bride`), gắn slug `-nha-gai`/`-nha-trai`, cấp miễn phí gói `pro` (Standard) và clone ảnh. **Điểm ma sát:** Nút tạo thiệp 2 bị **giấu sâu trong dropdown `"Thao tác khác"`** (`WeddingDetailView.tsx:816-846`), và API **không clone bảng `events`** buộc người dùng nhập lại lễ cưới từ đầu.

### 3.2 Luồng Khách mời, Tự động xưng hô & Gửi Zalo
- **Nhập khách hàng loạt (`BulkImportDialog.tsx`, `lib/spreadsheet-import.ts`, `app/api/weddings/[id]/guests/bulk/route.ts`):**
  - Hỗ trợ tối đa **500 khách/lần** (trần cứng 5.000/thiệp), parse trực tiếp `.xlsx` (qua `fflate`), `.csv`/`.tsv`/`.txt` (tự strip UTF-8 BOM).
  - **3 lỗi/ma sát kỹ thuật:**
    1. `bulk/route.ts:105` **im lặng bỏ qua `tableNumber`** nếu gói không phải `vip`, trong khi UI bước 2 vẫn hiện và cho gõ cột Số bàn.
    2. `GuestTable.tsx:2497` chỉ truyền 50 khách của **trang hiện tại** vào `existingGuestNames` → bỏ sót trùng lặp với khách ở trang 2+.
    3. Chỉ parse 3 cột (`name`, `relationshipGroup`, `tableNumber`), chưa nhập được `side`, `phone`, `diet`, `note`.
- **Engine tự động đổi xưng hô (`lib/salutation-engine.ts`):**
  - Hỗ trợ 4 nhóm `RelationshipGroup` (`elder`, `family`, `close_friend`, `peer_formal`) + tự đoán tiền tố `chú/cô/bác/ông/bà/anh/chị`.
  - **Chưa hỗ trợ tách Chủ lễ (`Bố mẹ chủ lễ` vs `Cặp đôi tự mời`)** và **chưa hỗ trợ vùng miền (`Bắc / Trung / Nam`)** (đang trộn cứng `"Tụi mình"` kiểu Nam với `"Bác ... ạ"` kiểu Bắc).
  - Dù DB & Engine có `customPronounHost`/`customPronounGuest`, **UI Dashboard hoàn toàn không có ô nhập 2 trường này** (trường chết).
- **Lỗi nghiêm trọng ở nút Copy lời mời Zalo (`GuestTable.tsx:395-398`, `BulkImportDialog.tsx:266-270`):**
  - Tooltip quảng cáo `"Bấm để copy sẵn lời mời đúng vai vế + link Zalo"` (`GuestTable.tsx:2104, 2358`), nhưng thực tế **KHÔNG gọi `buildSalutation()`** mà gọi mẫu cố định `buildInviteShareMessage()` (`config/share-templates.ts:1-10`): *"Thân mời [Tên] đến chung vui cùng vợ chồng mình..."* → gửi cho Bác/Chú/Sếp bị sai vai vế nghiêm trọng.
  - **Số thao tác gửi Zalo:** 1 click copy + đánh dấu "Đã gửi" trên Dashboard, sau đó phải tự chuyển app Zalo → tìm khách → dán → gửi (~5–6 bước/khách). Dù `AddGuestDialog` có trường SĐT (`phone`), `GuestTable` **không hiển thị SĐT và không có nút mở thẳng `https://zalo.me/{phone}`**.
  - **Bug mất trạng thái "Đã gửi":** `handleBulkMarkSent` (`GuestTable.tsx:477-493`) và nút `"Hoàn tác"` (`440-448`) chỉ cập nhật `localStorage`, không gọi API lưu lên Supabase.

### 3.3 RSVP, Xếp bàn, Boarding Pass, QR Check-in, LED Album QR & Sổ mừng cưới
- **RSVP thủ công (Gap nghiệp vụ lớn):** Cặp đôi **KHÔNG THỂ tự cập nhật `status` (xác nhận hộ / báo bận hộ) hay `plusOnes`** cho khách lớn tuổi báo miệng qua điện thoại/Zalo — cả `PATCH /api/weddings/[id]/guests/[guestId]` (`route.ts:17-78`) lẫn `Edit Guest Dialog` (`GuestTable.tsx:2510-2603`) đều thiếu 2 trường này.
- **Xếp bàn & Check-in PIN 4 số:** Gói `vip` (Pro) có xếp bàn inline/hàng loạt, xem theo bàn (cảnh báo cứng >10 ghế/bàn), Boarding Pass PNG (`lib/export-boarding-pass.ts`, 750×1120px, có fallback modal lưu ảnh cho Zalo/iOS), Cổng Trợ lý `/share/[slug]` khóa bằng PIN 4 số (Turnstile + khóa 15 phút sau 5 lần sai theo `(weddingId, IP)` + cookie gắn hash PIN), quét QR bằng `jsQR` và bật nhãn **`LÊN CỖ`** khi bàn đạt ≥80% (`FamilySharePortal.tsx:379-437`).
- **Album QR & LED:** Đầy đủ `/a/[slug]` (30 ảnh Standard / 300 ảnh Pro), duyệt ảnh `PhotoModerator`, tải `.ZIP`, in standee QR A5/A6, và màn hình LED `/led/[slug]` có cache offline `localStorage`.
- **Sổ mừng cưới (`/dashboard/so-mung`):** Đã có `GiftBookView.tsx` + bảng `public.gifts` (ghi tên, số tiền, tiền mặt/chuyển khoản, xuất CSV UTF-8 BOM, nút 1-click đánh dấu `Đã cảm ơn` `thanked_at`). **Thiếu:** trạng thái **`Đã trả lễ`** (khi mình đi đám cưới lại sau này), nút copy nhanh lời cảm ơn gửi Zalo, và có bug lệch trần số tiền (`GiftBookView.tsx:52` cho 100 tỷ nhưng DB `migration_v12_gifts.sql:8` chặn ở 1 tỷ).

### 3.4 Kiểm tra Mobile Responsive của `/dashboard` (`375–390px`)
- **Điểm tốt:** Sticky preview bar dưới đáy (`WeddingDetailView.tsx:1329-1373`) giữ đúng `scrollY`, thẻ dọc mobile cho `GuestTable` & `GiftBookView`, kéo-thả thứ tự block bằng Pointer Events (`WeddingInfoEditor.tsx:262-303`).
- **5 lỗi/ma sát cần xử lý trên màn hình `375–390px`:**
  1. `BulkImportDialog.tsx:534-672`: Bảng preview 6 cột **thiếu `overflow-x-auto`** → tràn ngang/vỡ cột trên mobile.
  2. `WeddingDetailView.tsx:780`: Dropdown `"Thao tác khác"` dùng `absolute right-0 w-64`; khi nút rớt xuống dòng 2 bên trái sẽ bị tràn khỏi mép trái màn hình.
  3. `GuestTable.tsx:2536`: `<select>` Vai vế trong Edit Dialog dùng `text-xs` (12px) → gây iOS Safari auto-zoom khi chạm.
  4. `DashboardShell.tsx:59-116`: 5 phần tử dồn trên 1 hàng header dễ chật/cắt chữ ở `375px`.
  5. `Dialog.tsx:75`: Nút `Lưu`/`Hủy` ở chân modal dài không `sticky bottom-0`; lưới KPI 2 cột (`GuestTable.tsx:1142`) chật chữ ở card Thực đơn.

---

## PHÂN KHU 4: TRẢI NGHIỆM KHÁCH MỜI (GUEST VIEW) & ZALO WEBVIEW

### 4.1 Kiến trúc hiển thị & Bộ 60 mẫu thiệp
- **Số lượng mẫu (`templates/registry.ts`):** **60 mẫu** = **33 mẫu `free`** (Miễn phí) + **27 mẫu `pro`** (mở khóa từ Standard 159K) + **0 mẫu khóa riêng `vip`**.
- **Hiệu ứng & Âm thanh:** Hỗ trợ mở quạt 60fps `<canvas>`, phong bì 3D 2 pha chống Z-fighting WebKit, FLIP zoom, collage washi tape, và **Web Audio Procedural Foley Engine** (`lib/sfx-foley.ts`, 0 KB tải ngoài). Nhạc nền tuân thủ nguyên tắc 1 nguồn phát (`InvitationExperienceProvider.tsx:758-771`), phát đồng bộ trong user-gesture mở bìa kèm cơ chế `armOneTimeUnlockListener()` vượt chặn autoplay iOS/Zalo và tự tạm dừng khi ẩn app (`visibilitychange` / `pagehide`).
- **Font:** Root layout chỉ preload 2 font (`Be_Vietnam_Pro`, `Cormorant_Garamond`); 14 Google Fonts trang trí đặt `preload: false` trong `lib/template-fonts.ts` và chỉ nạp khi vào thiệp qua `TemplateFontScope`.

### 4.2 Zalo In-App Browser (WebView), Thiết bị yếu & Người lớn tuổi
- **Tối ưu ảnh & WebView đã có:** 648 ảnh `.webp` tĩnh trong `public/templates/` (tổng `19.06 MB`, trung bình ~30 KB/ảnh, cache 1 năm `immutable`), 700/998 thẻ `<img>` dùng `loading="lazy"`, nén ảnh upload client-side sang WebP (`lib/image/compress.ts`, hỗ trợ HEIC/HEIF). `lib/user-agent.ts` nhận diện Zalo/FB/TikTok WebView để bật fallback nhấn-giữ lưu ảnh cho Boarding Pass & VietQR và fallback `execCommand("copy")` cho STK.
- **Khoảng trống lớn cho người lớn tuổi / máy cấu hình thấp:**
  - **KHÔNG CÓ** nút bật/tắt **"Chế độ chữ lớn / Tương phản cao (Senior Mode)"** hay **"Tắt hiệu ứng nặng"** cho khách mời (hiện chỉ tôn trọng `useReducedMotion()` ở cấp hệ điều hành và có đúng 1 mẫu tĩnh thiết kế chữ lớn `hy-sac-son-vang`).

### 4.3 Logic VietQR Mừng cưới (`GiftModal.tsx` & `VietQRGiftBox.tsx`)
- **Cố định toàn cục — chưa có cờ ẩn/hiện theo nhóm khách:** Toàn bộ thiệp chỉ bật/tắt chung block quà mừng qua `content.hiddenSections` (`"gift"`). Bảng `guests` và `InviteResponse` **chưa có cờ `hideGift` / `showGift`** để ẩn tinh tế hộp mừng với bề trên, sếp hoặc khách đặc biệt.
- **Chỉ hỗ trợ 2 tài khoản cố định (`groom` / `bride`):** Schema `WeddingGiftInfo` (`lib/wedding-types.ts:25-35`) và `GiftModal.tsx:119-134` hardcode nhãn `"Nhà trai · Chú rể"` và `"Nhà gái · Cô dâu"` (thậm chí chưa đọc `groomAccountLabel`/`brideAccountLabel`), giới hạn `photos.gift = 2`. **Chưa tách được QR riêng cho Bố mẹ hai bên.**

### 4.4 Xuất Video 9:16 & Thiệp Ảnh Tĩnh HD (PNG/JPG) gửi Zalo
- **Video 9:16 (ĐÃ CÓ cho user gói Standard+):** `lib/video/invitation-video-exporter.ts:167` + `components/dashboard/VideoExportModal.tsx` dựng video **720×1280, 30fps, 16.5 giây** chạy 100% client-side (Canvas 2D + `MediaRecorder`, ưu tiên `.mp4` fallback `.webm`, ghép nhạc nền Web Audio + QR mở thiệp). **Hạn chế:** Chỉ có 1 layout editorial cố định (không theo giao diện từng mẫu thiệp) và dùng `<a download>` trực tiếp chưa có fallback cho Zalo/iOS WebView.
- **Thiệp Ảnh Tĩnh HD (PNG/JPG) để gửi thẳng khung chat Zalo: CHƯA CÓ.** Toàn bộ codebase không dùng `html-to-image`/`html2canvas`. Hiện chỉ có Boarding Pass check-in PNG (VIP), bảng QR để bàn A5/A6 (VIP), và ảnh OG text-only HMAC (`/api/og/invite`) — **chưa có** công cụ xuất 1 ảnh thiệp mời HD (ảnh cưới + ngày giờ + địa điểm + QR) sẵn sàng thả vào khung chat Zalo cho người lớn tuổi không quen bấm link.

---

## PHÂN KHU 5: LOGIC GÓI CƯỚC, LƯU TRỮ, 5 CÔNG CỤ MIỄN PHÍ & B2B2C

### 5.1 Phân quyền gói, Dùng thử 5 ngày & Add-on Làm hộ (+149K)
- **Mapping gói (`config/plans.ts`, `config/pricing.ts`, `lib/server/payments.ts`):**
  - `free` (**Miễn phí** · `0đ`): 1 thiệp, 20 khách (25 lifetime trigger), 5 ảnh gallery, 0 ảnh album/QR, 33 mẫu free, watermark, 30 lượt xem/link `/m/[slug]`.
  - `pro` (**Standard** · `159.000đ`, tặng kèm thiệp thứ 2 `0đ`): Không giới hạn khách, 50 ảnh gallery, 30 ảnh album QR, 2 ảnh QR mừng cưới, toàn bộ 60 mẫu, nhạc MP3 riêng, xóa watermark, xuất video 9:16, Sổ mừng cưới.
  - `vip` (**Pro** · `399.000đ`, `VIP_SALES_ENABLED = true`, nâng từ Standard bù `240.000đ`): 100 gallery, 300 ảnh album, Live Photo Wall, màn hình LED, Boarding Pass, Xếp bàn & QR Check-in (PIN 4 số), in Standee QR A5/A6, tải Album `.ZIP`.
- **Dùng thử Standard 5 ngày (`lib/server/trial.ts`):** Kích hoạt 1 lần/tài khoản (`users.standard_trial_used_at`) khi chọn mẫu `pro`; giới hạn 10 khách (12 lifetime) và 50 lượt xem công khai `/w/[slug]`. Hết hạn chỉ khóa mềm bằng `TrialSoftLockScreen` (không xóa dữ liệu) và giới hạn link `/m/[slug]` ở 10 lượt/link.
- **Add-on Làm hộ trọn gói (`+149.000đ`):** Tích hợp trực tiếp dạng **Order Bump** (`<ConciergeOrderBumpCard />`) bên trong cả 2 modal thanh toán VietQR/PayOS (`pricing-modals.tsx:440-447`, `UpgradeModal.tsx:493-498`), tính tiền server-side (`orders.include_concierge`, `orders.concierge_fee_vnd`), webhook ghi `audit_logs` + gửi email về `SUPPORT_EMAIL`. Tuy nhiên trên `/ops/orders` mới chỉ hiện badge `"Kèm Làm hộ (+149k)"`, chưa có quy trình quản lý trạng thái xử lý hay màn hình sửa hộ.
- **Dịch vụ thiết kế riêng:** Chỉ là banner dẫn ra Zalo (`pricing-table.tsx:536-597`, `699K–990K` tùy chỉnh / báo giá độc quyền).

### 5.2 Cơ chế Lưu trữ & Hết hạn — Đường nâng cấp lên Lưu trữ trọn đời
- **Cơ chế hiện tại:** Bảng `weddings` **không có cột `expires_at`**; `lib/server/retention.ts` tính hạn từ `weddings.created_at` theo `RETENTION_DAYS_BY_PLAN` (`free`: 180 ngày, `pro`: 760 ngày, `vip`: 1125 ngày). Không có middleware/page check chặn xem khi quá hạn — chỉ xóa cứng DB trước rồi xóa R2 khi cron chạy.
- **Phát hiện lệch Cron:** `worker-entry.ts:23` (chạy hằng ngày lúc 03:00 UTC) **chỉ gọi `purgeExpiredFreeWeddings()`**, bỏ qua `pro` và `vip` (endpoint `POST /api/cron/retention` mới chạy đủ 3 gói).
- **Cần sửa gì để chuyển sang Lưu trữ trọn đời / Chế độ tĩnh tiết kiệm chi phí:**
  1. Thêm cột `retention_mode ('standard' | 'lifetime' | 'archived')`, `expires_at`, `archived_at`, `archive_r2_key` trên `weddings`.
  2. Sửa `retention.ts` & `worker-entry.ts`: bỏ qua mọi thiệp `lifetime`/`archived`; với thiệp hết hạn thường, thay vì xóa cứng, kết xuất toàn bộ dữ liệu đọc (`wedding + events + photos + wishes`) thành 1 file JSON tĩnh trên R2 (`archives/{slug}.json`), đặt `retention_mode = 'archived'`, dọn bảng phụ nặng (`guests`, `guest_events`, `gifts`).
  3. Tại `/w/[slug]` và `/m/[slug]`: khi `retention_mode === 'archived'`, phục vụ thẳng từ R2 + Edge Cache `max-age=31536000, immutable` (0 query Supabase) ở chế độ chỉ đọc (`readOnlyArchive={true}`) và khóa các API ghi (`/api/rsvp`, `/api/wishes`, upload ảnh).

### 5.3 Rà soát 5 Công cụ miễn phí (`app/cong-cu/**`)

| Công cụ | Lưu trữ dữ liệu hiện tại | Chuyển 1 chạm vào `/tao-thiep` / `/dashboard`? |
|---|---|---|
| 1. **Bảng tính đám cưới** (`WeddingCalcClient.tsx`) | `localStorage` (`inviwedd_wedding_calc_v1`) | **Không** (CTA tĩnh `/tao-thiep`) |
| 2. **Đổi âm lịch** (`LunarConverterClient.tsx`) | React state (in-memory) | **Có 1 trường duy nhất:** `/tao-thiep?date=YYYY-MM-DD` (lưu ý: bị `localStorage` draft cũ ghi đè tại `CreateWeddingBuilder.tsx:403-406`) |
| 3. **Tạo lời mời Zalo** (`zalo-invite-generator.tsx`) | React state (in-memory) | **Không** (không truyền tên cặp đôi/ngày/địa điểm) |
| 4. **Lập danh sách khách mời** (`GuestListPlannerClient.tsx`) | `localStorage` (`inviwedd_guest_list_planner_v1`) | **Không** (chỉ copy TSV thủ công để tự dán vào Dashboard) |
| 5. **Quiz minigame cặp đôi** (`WeddingQuizBuilderClient.tsx`) | `localStorage` (`inviwedd_wedding_quiz_v1`) | **Không** (thiệp cũng chưa có module nhúng Quiz) |

### 5.4 Mức độ sẵn sàng Auth / Role cho Admin Concierge & Partner Portal
- **Hiện có:** Auth0 RS256 + hợp nhất danh tính theo email xác minh (`lib/server/auth.ts`), bảng `ops_members` (app hiện thu hẹp còn mỗi role `"admin"` tại `lib/ops-roles.ts:4`), `audit_logs`, bảng `wedding_collaborators` (`editor`/`viewer`), và mầm referral cơ bản (`ReferralTracker.tsx` → cookie `inviwedd_ref` 30 ngày → `orders.referral_code`).
- **Lỗ hổng kỹ thuật chặn Concierge/Collaborator:** `PATCH /api/weddings/[id]/content/route.ts:19,244` gọi `getOwnedWedding(id, user.id)` không truyền `user.email` và khóa `.eq("owner_id", user.id)` → **collaborator vai trò `editor` hiện không lưu được nội dung thiệp**.
- **Đánh giá sẵn sàng:**
  - **Admin Concierge (~30%):** Đã có checkout +149K & `/ops/orders` badge, nhưng thiếu quyền staff sửa thiệp hộ khách (chưa sửa `content/route.ts`, chưa có role `concierge` hay `/ops/weddings/[id]/edit`) và thiếu bảng theo dõi tiến độ làm hộ (`concierge_status`, `assigned_to`, `revision_count`).
  - **Partner Portal (~15%):** Mới có `orders.referral_code`. Thiếu hoàn toàn bảng `partners`, `partner_commissions`, `payouts`, trang `/partner`, quota tạo nhiều thiệp cho Studio, và cơ chế **bàn giao quyền sở hữu (`owner_id` transfer / claim link)** từ Studio sang khách hàng.

---

## PHÂN KHU 6: TỔNG HỢP ĐIỂM NGHẼN & BẢNG ĐÁNH GIÁ KHẢ THI TÁI CẤU TRÚC

| # | Hạng mục ưu tiên | Các file & bảng DB chính cần sửa / thêm | Độ phức tạp | Rủi ro ảnh hưởng dữ liệu cũ |
|---|---|---|---|---|
| **1** | **Đổi domain sạch / tách domain gửi thiệp + chuyển hash URL sang slug tên cặp đôi** | • `config/site.ts` (thêm `resolveInviteBaseUrl`), `proxy.ts` (host-routing & 301 redirect), `wrangler.jsonc`, 19 file hardcode `inviwedd.date` (mục 1.3A).<br>• Thêm `app/[slug]/page.tsx` (hoặc rewrite `/[slug]` → `/w/[slug]` kèm danh sách `FORBIDDEN_WEDDING_SLUGS` mở rộng).<br>• Nếu bỏ hash 12 ký tự cho `/m/[slug]`: sửa constraint `guests.slug` trong SQL + `app/api/weddings/[id]/guests/**` (nên giữ hỗ trợ backward-compatible hash cũ). | **Trung bình – Cao** | **Trung bình – Cao:** Cần 301 redirect toàn bộ link `/w/*`, `/m/*` từ `inviwedd.date` cũ; cập nhật đồng bộ Auth0, PayOS Webhook, Resend, Turnstile để không đứt đăng nhập & thanh toán. |
| **2** | **Làm sạch 100% Tech Jargon + sửa lỗi xưng hô demo + thêm Social Proof trên trang chủ** | • `config/landing.ts`, `config/pricing.ts`, `config/tools-copy.ts`, `config/template-features.ts` (xóa `Pure Foley`, `60fps`, `WebKit`, `Hero`, `#895E5A`, bỏ cờ `comingSoon` sai ở dòng 28), `templates/registry.ts`, `components/landing/{hero,faq,pricing-table,pricing-modals,interactive-feature-bento}.tsx`.<br>• Sửa `interactive-feature-bento.tsx:439-440,505` dùng `salutation.zaloMessage`; làm sạch `content/demo.ts` (xóa `"Nguyễn Văn Tèo / Thị Nở"`, `"Nguyễn Văn A"`, sửa `"Thành Lễ"` → `"Thánh Lễ"`).<br>• Thêm `components/landing/social-proof.tsx` gắn vào `app/page.tsx` & `landing-page-client.tsx`. | **Thấp** | **Rất thấp (Gần như 0):** Chỉ sửa copy tĩnh, dữ liệu demo và UI trang chủ; không đụng DB schema hay logic vận hành. |
| **3** | **Chuyển gói trả phí sang Lưu trữ trọn đời + đẩy gói "Làm hộ Trọn gói A-Z" lên bảng giá chính** | • SQL migration thêm `retention_mode`, `expires_at`, `archived_at`, `archive_r2_key` trên `weddings`.<br>• `lib/server/retention.ts`, `lib/server/storage-cleanup.ts`, `worker-entry.ts` (bỏ qua thiệp `lifetime`, thêm pha đóng băng tĩnh R2 `archived`).<br>• `app/w/[slug]/page.tsx`, `app/m/[slug]/page.tsx`, `/api/{rsvp,wishes,public/*/photos}` (chế độ đọc từ R2 snapshot).<br>• `config/pricing.ts`, `components/landing/pricing-table.tsx`, `pricing-modals.tsx`, `lib/server/payments.ts` (đưa gói Làm hộ A-Z thành card/option chính trên bảng giá). | **Trung bình** | **Thấp – Trung bình:** Cần script backfill `retention_mode = 'lifetime'` (hoặc `expires_at` đúng hạn) cho toàn bộ thiệp `pro`/`vip` đã thanh toán trước đây để cron không xóa nhầm. |
| **4** | **Nâng cấp Ma trận xưng hô 3 chiều (Chủ lễ × Vai vế × Bắc/Trung/Nam)** | • `lib/salutation-engine.ts` (mở rộng input `hostType: 'parents' | 'couple'`, `region: 'north' | 'central' | 'south'`, bộ quy tắc đầy đủ).<br>• `lib/wedding-types.ts` (lưu default `hostType`/`region` ở `weddings.content`).<br>• **Sửa bug hiện hữu:** nối `buildSalutation()` vào `GuestTable.tsx:395-398`, `BulkImportDialog.tsx:266-270`, `app/m/[slug]/page.tsx` (`generateMetadata`), `app/api/og/invite/route.tsx`.<br>• Mở UI chọn/override xưng hô trong `AddGuestDialog.tsx`, `GuestTable.tsx` (Edit Dialog), `WeddingInfoEditor.tsx`, và đồng bộ `zalo-invite-generator.tsx`. | **Trung bình** | **Thấp:** Giá trị mặc định (`couple` + trung tính/theo `hostFirst`) tương thích ngược 100% với khách mời và link `/m/[slug]` cũ. |
| **5** | **Thêm "Hộp Mừng Tế Nhị" (Bật/Tắt VietQR theo nhóm khách & tách QR Bố Mẹ vs. Cặp đôi)** | • SQL migration thêm `hide_gift boolean default false` trên `guests` (hoặc cấu hình `giftVisibilityByGroup` trong `weddings.content`).<br>• `lib/wedding-types.ts` & `config/plans.ts`: mở rộng `WeddingGiftInfo` hỗ trợ mảng `accounts[]` (Chú rể / Cô dâu / Bố mẹ nhà trai / Bố mẹ nhà gái) và tăng `photos.gift` từ `2` lên `4`.<br>• `components/invitation/{GiftModal,InvitePageClient}.tsx`, `components/wedding/VietQRGiftBox.tsx`, `components/dashboard/{WeddingInfoEditor,AddGuestDialog,GuestTable}.tsx`, `app/api/invite/[slug]/route.ts`. | **Trung bình** | **Thấp:** Giữ fallback đọc `groom*`/`bride*` cũ khi `accounts[]` chưa có; `hide_gift` mặc định `false` nên không làm ẩn QR của các thiệp đang chạy. |
| **6** | **Thêm "Gói Mời Kép Zalo" (xuất sẵn Thiệp Ảnh Tĩnh HD PNG/JPG kèm link)** | • Tạo module mới `lib/export-static-invitation-card.ts` (Canvas 2D Retina `1080×1920` hoặc `1080×1350`, kế thừa pattern từ `lib/export-boarding-pass.ts` + `lib/export-table-qr-poster.ts`: vẽ ảnh cưới cặp đôi, tên, ngày âm-dương, địa điểm, lời mời cá nhân hóa & QR mở thiệp, có fallback modal nhấn-giữ cho Zalo/iOS).<br>• Tích hợp nút tải ảnh tĩnh vào `GuestTable.tsx` (từng khách + chung) & `WeddingDetailView.tsx`.<br>• Đồng thời fix 3 lỗi OG Zalo ở `app/api/og/invite/route.tsx` (font cache null, rate-limit 60/min, fallback JPEG/PNG thay WebP). | **Trung bình** | **Rất thấp:** Tính năng cộng thêm hoàn toàn ở client/export, không thay đổi dữ liệu cũ trong DB. |
| **7** | **Nâng cấp RSVP thành "Dự báo Mâm Tiệc Lai" + tab "Sổ Mừng Cưới & Trả Lễ"** | • **Dự báo mâm tiệc lai:** Mở `PATCH /api/weddings/[id]/guests/[guestId]` & `GuestTable.tsx` Edit Dialog cho phép chủ thiệp cập nhật thủ công `status`, `plusOnes`, `rsvpSource ('guest' | 'manual')`, `expectedCount`, `tableSize` tùy chỉnh (6/8/10/12 ghế) + fix `isSent` bulk/undo sync DB.<br>• **Sổ Mừng & Trả Lễ:** Migration thêm cột `reciprocated_at`, `reciprocated_amount_vnd`, `reciprocated_note` trên `public.gifts`, sửa lệch trần `1_000_000_000` vs `100_000_000_000`, thêm nút copy lời cảm ơn Zalo & đưa tab Sổ mừng vào ngay `WeddingDetailView.tsx` (bên cạnh `/dashboard/so-mung`). | **Trung bình** | **Thấp:** Các cột mới đều nullable/default, tương thích ngược hoàn toàn với bảng `guests` & `gifts` hiện tại. |
| **8** | **Xây dựng Partner Portal / cơ chế mã giới thiệu cho Studio cưới & Wedding Planner** | • SQL migration: tạo bảng `partners`, `partner_commissions`, `partner_payouts`, thêm `created_by_partner_id` / `claim_token` trên `weddings`.<br>• Sửa lỗ hổng `PATCH /api/weddings/[id]/content/route.ts` (hỗ trợ collaborator/staff) và mở rộng `lib/server/ops.ts` (thêm role `concierge` + luồng fulfilment đơn `+149K`).<br>• Tạo nhóm route `/partner/**` + `/api/partner/**` (dashboard doanh thu/hoa hồng, link `?ref=`, tạo thiệp hộ khách với quota riêng & cơ chế chuyển giao `owner_id` sang khách hàng).<br>• Hook `app/api/webhooks/payos/route.ts` tự động ghi nhận hoa hồng atomic khi đơn có `referral_code` chuyển `paid`. | **Cao** | **Trung bình:** Cần tách rạch ròi quyền hạn giữa User / Partner / Ops Admin (RLS + guard ở từng API), chặn self-referral, và đảm bảo luồng transfer `owner_id` không làm vỡ `linkedOwnerIds` hay ảnh R2 đang chia sẻ. |
