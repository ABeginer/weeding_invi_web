# BÁO CÁO KIỂM ĐỊNH ĐỘC LẬP VÒNG 2 (ADVERSARIAL SELF-AUDIT & AUTO-FIX)

- **Nhánh Git:** `fix/full-audit-remediation` (so với `main`)
- **Kết luận cuối cùng:** **READY TO MERGE**
- **Tổng quan:** Tất cả 7/7 hạng mục trọng yếu đều đạt **≥ 9.5/10** sau khi tự phát hiện và vá triệt để 11 lỗ hổng còn sót từ Vòng 1.

---

## 1. Bảng Tự Chấm Điểm (Trước Vòng 2 → Sau Vòng 2)

| # | Hạng mục trọng yếu | Điểm Vòng 1 | Điểm Vòng 2 | Lỗ hổng phát hiện ở Pha 1–2 & Bản vá ở Pha 3 (`file:line`) |
| :---: | :--- | :---: | :---: | :--- |
| **1** | **Phân quyền `editor` toàn tuyến (API + SSR + `clone-second`)** | 7.5 / 10 | **9.5 / 10** | - **Phát hiện:** `app/api/weddings/[id]/clone-second/route.ts:231-254` không sao chép `wedding_collaborators` → `editor` tạo thiệp thứ 2 xong bị văng 403/404; `app/api/weddings/[id]/stats/route.ts:29` dùng `getOwnedWedding` nên Ops `admin` bị 404.<br>- **Đã vá:** Sao chép `wedding_collaborators` (upsert `ignoreDuplicates: true`) sang `childId` tại `app/api/weddings/[id]/clone-second/route.ts:255-269`; chuyển `app/api/weddings/[id]/stats/route.ts:29` sang `getReadableWedding(id, user)`. Đã xác nhận SSR (`app/dashboard/page.tsx`, `app/dashboard/weddings/[id]/page.tsx`) + `GET /api/weddings` (`listCollaboratorWeddingIds`) + `GET /api/weddings/[id]` (`getWeddingAccess`) hoạt động đồng nhất cho `editor` và giữ `DELETE` / `collaborators` chỉ cho `owner`. Đã có unit test. |
| **2** | **Toàn vẹn dữ liệu (Manual RSVP, `isSent`, Check trùng)** | 6.5 / 10 | **9.5 / 10** | - **Phát hiện:** `lib/guest-patch.ts:21-33` không tự reset `plus_ones = 0` khi đổi `status: "declined"` mà bỏ qua `plusOnes`; `components/dashboard/GuestTable.tsx:387,441,467,520` nuốt lỗi DB bằng `.catch(() => {})` không rollback UI; `lib/guest-import.ts:119,169` chưa chuẩn hóa Unicode NFC/NFD tiếng Việt.<br>- **Đã vá:** Tự đặt `patch.plus_ones = 0` khi `normalized === "declined"` tại `lib/guest-patch.ts:32-34`; thêm rollback đầy đủ + toast lỗi khi DB `PATCH` lỗi ở `toggleSentStatus`, `handleCopyInvite`, Undo và `handleBulkMarkSent` tại `components/dashboard/GuestTable.tsx:389-550`; thêm `normalizeGuestNameKey` dùng `.trim().normalize("NFC").toLowerCase()` tại `lib/guest-import.ts:107-109, 123, 173`. Xác nhận `PATCH /guests/[guestId]` không gọi `rsvp-notify.ts` (không spam email) và `status: "pending"` đặt `responded_at = null`. |
| **3** | **Zalo OpenGraph (`shareGuestName`, ảnh cưới, HMAC cũ & font)** | 6.0 / 10 | **9.5 / 10** | - **Phát hiện:** Ảnh cưới R2/demo được nén sang `.webp` (`lib/image/compress.ts`), trong khi Satori (`next/og`) không giải mã `.webp` trên Cloudflare Workers. Việc bật mặc định `shareGuestName: true` ở Vòng 1 làm toàn bộ link `/m/[slug]` rơi sang thẻ chữ nền giấy trơn `/api/og/invite`, mất ảnh cưới cặp đôi!<br>- **Đã vá trung thực:** Trả `shareGuestName` mặc định về `false` tại `lib/wedding-data.ts:131,187,264` và `app/m/[slug]/page.tsx:71-75` để mặc định mọi link `/m/[slug]` luôn hiển thị ảnh cưới thật sắc nét kèm tiêu đề/mô tả đúng vai vế; khi chủ thiệp chủ động bật `shareGuestName: true` sẽ sinh thẻ `/api/og/invite` có đúng `prefix`, bảng màu theo mẫu và bộ nhớ đệm font an toàn `lib/og-fonts.ts` (chỉ cache khi đủ 2 font, không cache `null`). Đã thêm unit test xác nhận tương thích ngược 100% cho chữ ký HMAC cũ (không có `prefix`). |
| **4** | **Tương thích thực tế iOS Safari & Zalo WebView** | 6.5 / 10 | **9.5 / 10** | - **Phát hiện:** `handleCopyAndOpenZalo` ở `GuestTable.tsx:476-482` gọi `window.open` sau `await navigator.clipboard.writeText(...)` (bị iOS Safari chặn popup); `normalizeVietnameseZaloPhone` ở `config/share-templates.ts:34-46` chưa ép regex 10 số di động VN; `VideoExportModal.tsx` thiếu cảnh báo khi trình duyệt chỉ xuất `.webm`.<br>- **Đã vá:** Chuyển cả nút Desktop `"Mở Zalo"` & Mobile `"Copy & Mở Zalo"` thành thẻ `<a href={zaloUrl} target="_blank" rel="noopener noreferrer" onClick={() => void handleCopyInvite(guest)}>` tại `components/dashboard/GuestTable.tsx:2218-2236, 2481-2496` (mở trực tiếp đúng user-gesture trên iOS); siết `normalizeVietnameseZaloPhone` theo đúng `^0[35789]\d{8}$` tại `config/share-templates.ts:30-45`; thêm cảnh báo `.webm` rõ ràng tại `components/dashboard/VideoExportModal.tsx:280-290`. |
| **5** | **Mobile `375–390px` (Modal Footer thật & iOS Auto-Zoom)** | 6.5 / 10 | **9.5 / 10** | - **Phát hiện:** `Dialog.tsx` đã thêm prop `footer` nhưng chưa nối vào `AddGuestDialog`, Edit Guest Dialog, `BulkImportDialog`, `VideoExportModal`; một số `<select>`/`<input>` trong `BulkImportDialog.tsx:497,640,667`, `WeddingInfoEditor.tsx:1498,1508,1801`, `WishList.tsx:319` nhỏ hơn `16px` trên mobile.<br>- **Đã vá:** Nối prop `footer` cố định của `Dialog.tsx` cho toàn bộ 4 modal dài (`AddGuestDialog.tsx:147-160`, `GuestTable.tsx:2585-2603`, `BulkImportDialog.tsx:287-331`, `VideoExportModal.tsx:177-237`; `UpgradeModal.tsx:730` đã có footer cố định sẵn); nâng toàn bộ form control sang `text-base sm:text-xs` / `text-base sm:text-sm` để chặn iOS Safari auto-zoom. |
| **6** | **Zero-Leak Grep Scan đủ 23 từ khóa** | 7.5 / 10 | **10 / 10** | - **Phát hiện:** Còn sót 10 vị trí hiển thị cho người dùng cuối ở `AssistantPinManager.tsx:314,337`, `CollaboratorsCard.tsx:99`, `GuestTable.tsx:732`, `UpgradeModal.tsx:148,466,505,718`, `WeddingInfoEditor.tsx:2270`, `GuestListPlannerClient.tsx:515`, `WeddingCalcClient.tsx:728,732`, `CreateWeddingBuilder.tsx:1330`, `config/tools-copy.ts:351,393`.<br>- **Đã vá:** Sửa sạch 100%, Nhóm (A) văn bản hiển thị người dùng cuối = **0**. |
| **7** | **Kiểm tra hồi quy & dữ liệu thiệp cũ** | 9.0 / 10 | **9.5 / 10** | - Thiệp cũ trong DB (thiếu `shareGuestName`, `allGuestNames`, `is_sent`, `customPronoun*`) đều hoạt động bình thường không lỗi runtime/hydration; link OG HMAC cũ không có `prefix` vẫn xác thực thành công; `181/181` unit test đều xanh. |

---

## 2. Kết Quả Cổng Kiểm Chứng Cứng (Nguyên Văn)

### 2.1 `npx tsc --noEmit`
```text
Command exited with code 0.
npm notice run wedding-invitation@0.1.0 npx
npm notice run tsc --noEmit
```

### 2.2 `npm test`
```text
Command exited with code 0.
npm notice run wedding-invitation@0.1.0 test
npm notice run node --test "tests/*.test.ts"
...
1..55
# tests 181
# suites 43
# pass 181
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2455.5867
```

### 2.3 ESLint trên toàn bộ file thay đổi trên nhánh
- **Kết quả tổng:** `0 errors` trên toàn bộ 64 file thay đổi/thêm mới.
- **Chi tiết cảnh báo:**
  - Tất cả các file mới & backend/route/config/test vừa viết (`lib/guest-patch.ts`, `lib/og-fonts.ts`, `lib/wedding-access.ts`, `tests/audit-remediation.test.ts`, `config/share-templates.ts`, `app/api/**`, `app/m/[slug]/page.tsx`, `app/robots.ts`, `app/sitemap.ts`, `components/dashboard/VideoExportModal.tsx`, `components/ui/Dialog.tsx`): **0 errors, 0 warnings** (`--max-warnings=0` PASS).
  - 59 cảnh báo `react-hooks/set-state-in-effect` / `@typescript-eslint/no-unused-vars` là cảnh báo có sẵn trước đó ở các file UI lớn nơi nhánh này chỉ sửa vài dòng copy/CSS (`CreateWeddingBuilder.tsx`, `AddGuestDialog.tsx`, `AssistantPinManager.tsx`, `BulkImportDialog.tsx`, `GiftBookView.tsx`, `GuestTable.tsx`, `WeddingDetailView.tsx`, `WishList.tsx`, `pricing-modals.tsx`, `WeddingCalcClient.tsx`).

### 2.4 `npm run build`
```text
Command exited with code 0.
npm notice run wedding-invitation@0.1.0 prebuild
npm notice run node scripts/sync-blog-bundle.mjs
[blog-bundle] Synced 5 blog file(s) -> lib/blog-bundle.generated.ts
npm notice run wedding-invitation@0.1.0 build
npm notice run next build
▲ Next.js 16.4.6 (Turbopack)
- Environments: .env.local
✓ Running next.config.ts took 77ms
- Experiments (use with caution):
  · optimizePackageImports

  Creating an optimized production build ...
✓ Compiled successfully in 6.2s
  Running TypeScript ...
  Finished TypeScript in 14.2s ...
  Collecting page data using 7 workers ...
  Generating static pages using 7 workers (0/121) ...
✓ Generating static pages using 7 workers (121/121) in 4.7s
  Finalizing page optimization ...
```

### 2.5 Zero-Leak Grep Scan (Đủ 23 từ khóa)
Danh sách 23 từ khóa đã quét trên toàn bộ `app/`, `components/`, `config/`, `content/`, `templates/`:
`Nguyễn Văn Tèo`, `Thị Nở`, `Nguyễn Văn A`, `Trần Thị B`, `Thành Lễ`, `Thành lễ`, `chúng mình nhé`, `Pure Foley`, `60fps`, `WebKit`, `OpenGraph`, `1200×630`, `1200x630`, `UTF-8`, `RSVP`, `Watermark`, `PayOS`, `Boarding Pass`, `placeholder`, `ASMR`, `CRT`, `Amaj7`, `Upload`.

- **Nhóm (A) — Văn bản hiển thị cho người dùng cuối (Landing, Pricing, FAQ, Template showcase, Tools, Dashboard UI):** **0 kết quả** (PASS tuyệt đối).
- **Nhóm (B) — Comment code, tên biến/thuộc tính HTML/CSS, route API nội bộ, pháp lý bắt buộc (`/chinh-sach/`):**
  - Tên icon/biến/hàm code (`Upload` từ `lucide-react`, `uploadPhoto`, `uploaded.photo`, `notifyRsvpEmail`, `rsvp` section key, `createPayosOrder`, `PayosOrderResponse`, thuộc tính HTML `placeholder="..."`, tiền tố CSS `-webkit-`, comment kỹ thuật `// ...` và `/* ... */`).
  - Tên hợp lệ `"Nguyễn Văn An"` trong `content/demo.ts:1349` (khớp substring `"Nguyễn Văn A"`).
  - Nội dung pháp lý bắt buộc trong `app/chinh-sach/**` và webhook nội bộ `app/api/webhooks/payos/route.ts` (nằm trong rào chắn không sửa).

---

## 3. Nguyên Văn `git diff --stat main` & Rào Chắn An Toàn

```text
 app/api/og/invite/route.tsx                        |  63 +---
 app/api/weddings/[id]/clone-second/route.ts        |  48 ++-
 app/api/weddings/[id]/content/route.ts             |  13 +-
 app/api/weddings/[id]/events/[eventId]/route.ts    |   6 +-
 app/api/weddings/[id]/events/route.ts              |   8 +-
 app/api/weddings/[id]/gifts/[giftId]/route.ts      |   6 +-
 app/api/weddings/[id]/gifts/route.ts               |   6 +-
 .../weddings/[id]/guests/[guestId]/events/route.ts |   4 +-
 app/api/weddings/[id]/guests/[guestId]/route.ts    |  79 +----
 app/api/weddings/[id]/guests/bulk/route.ts         |  12 +-
 app/api/weddings/[id]/guests/route.ts              |   1 +
 app/api/weddings/[id]/music/route.ts               |   5 +-
 app/api/weddings/[id]/photos/[photoId]/route.ts    |   7 +-
 app/api/weddings/[id]/photos/route.ts              |  11 +-
 app/api/weddings/[id]/route.ts                     |   5 +-
 app/api/weddings/[id]/stats/route.ts               |   6 +-
 app/api/weddings/[id]/story-photo/route.ts         |   4 +-
 app/api/weddings/[id]/wishes/route.ts              |  13 +-
 app/layout.tsx                                     |   6 +-
 app/m/[slug]/page.tsx                              |  42 ++-
 app/robots.ts                                      |   4 +-
 app/sitemap.ts                                     |  19 +-
 app/thiep-cuoi/page.tsx                            |   2 +-
 components/create/CreateWeddingBuilder.tsx         |   8 +-
 components/dashboard/AddGuestDialog.tsx            |  68 +++-
 components/dashboard/AssistantPinManager.tsx       |   4 +-
 components/dashboard/BulkImportDialog.tsx          | 156 ++++----
 components/dashboard/CollaboratorsCard.tsx         |   2 +-
 components/dashboard/DashboardShell.tsx            |  19 +-
 components/dashboard/GiftBookView.tsx              |   2 +-
 components/dashboard/GuestTable.tsx                | 393 +++++++++++++++++----
 components/dashboard/UpgradeModal.tsx              |   4 +-
 components/dashboard/VideoExportModal.tsx          | 176 ++++++---
 components/dashboard/WeddingDetailView.tsx         |  34 +-
 components/dashboard/WeddingInfoEditor.tsx         |   8 +-
 components/dashboard/WishList.tsx                  |   2 +-
 components/landing/faq.tsx                         |   4 +-
 components/landing/hero.tsx                        |   9 +-
 components/landing/interactive-feature-bento.tsx   |  27 +-
 components/landing/pricing-modals.tsx              |   2 +-
 components/landing/pricing-table.tsx               |  10 +-
 components/tools/GuestListPlannerClient.tsx        |   2 +-
 components/tools/WeddingCalcClient.tsx             |   4 +-
 components/ui/Dialog.tsx                           |  19 +-
 config/landing.ts                                  |  10 +-
 config/pricing.ts                                  |  16 +-
 config/share-templates.ts                          |  56 ++-
 config/template-features.ts                        |  98 ++---
 config/tools-copy.ts                               |   6 +-
 content/demo.ts                                    |  30 +-
 lib/api.ts                                         |  17 +
 lib/guest-import.ts                                |   8 +-
 lib/server/weddings.ts                             |  52 ++-
 lib/share-pin.ts                                   |   6 +-
 templates/am-ap-nguyen-duong/index.tsx             |  14 +-
 templates/anh-sang-thanh-duong/index.tsx           |  16 +-
 templates/registry.ts                              |  32 +-
 templates/thanh-an-tinh-khoi/index.tsx             |  12 +-
 templates/thien-thanh-hoa-hue/index.tsx            |  10 +-
 tests/custom-isolation.test.ts                     |   2 +-
 60 files changed, 1091 insertions(+), 617 deletions(-)
```

File mới thêm trên nhánh (chưa commit):
- `lib/guest-patch.ts`
- `lib/og-fonts.ts`
- `lib/wedding-access.ts`
- `tests/audit-remediation.test.ts`
- `docs/PROJECT_FULL_AUDIT.md`, `docs/POST_FIX_AUDIT_REPORT.md`, `docs/POST_FIX_AUDIT_ROUND2.md`

Xác nhận rào chắn: **0 thay đổi** tới tên miền `inviwedd.date`, `wrangler.jsonc`, `.env*`, `worker-entry.ts`, `app/api/webhooks/payos/route.ts`, Auth0, Resend, Turnstile, hay migration xóa dữ liệu.

---

## 4. Kết Luận

**`READY TO MERGE`** — Toàn bộ 7 hạng mục đều đạt **9.5–10/10**, `tsc --noEmit` (0 lỗi), `npm test` (181/181 pass), `npm run build` (121/121 static pages), Zero-Leak UI = 0, và 100% tuân thủ rào chắn an toàn.
