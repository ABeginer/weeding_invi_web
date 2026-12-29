# BÁO CÁO KIỂM ĐỊNH HẬU SỬA LỖI (POST-FIX AUDIT REPORT)

- **Nhánh Git:** `fix/full-audit-remediation` (tách từ `main` tại `2822134`)
- **Tài liệu nguồn đối chiếu:** `docs/PROJECT_FULL_AUDIT.md`
- **Phạm vi thực hiện:** Nhóm 1 (Critical Bugs & Permissions) · Nhóm 2 (Zalo OpenGraph & SEO Crawlers) · Nhóm 3 (Etiquette, Demo Data & Tech Jargon) · Nhóm 4 (Mobile 375–390px Responsive) · Nhóm 5 (Unit Tests, Build & Zero-Leak Gate)

---

## 1. Bảng Tổng Hợp Kết Quả (PASS / FAIL)

| ID | Hạng mục | Trạng thái | File đã sửa / thêm mới | Trước → Sau |
| :--- | :--- | :---: | :--- | :--- |
| **1.1** | Quyền Đồng quản lý (`editor`) & Ops Staff | **PASS** | `lib/wedding-access.ts`, `lib/server/weddings.ts`, 15 route trong `app/api/weddings/[id]/**` | **Trước:** Hàng loạt route ghi dùng `.eq("owner_id", user.id)` khiến `editor` bị 404/403 dù đã được mời; `content/route.ts` có block trùng `trialReminder1dSentAt`.<br>**Sau:** Chuẩn hóa qua `getEditableWedding` / `getReadableWedding` + `resolveWeddingAccessLevel` cho phép `owner`, `editor` đã xác minh email, và Ops `admin` đã xác minh email; giữ `viewer` chỉ đọc và giữ `DELETE /api/weddings/[id]` + `collaborators` chỉ dành cho `owner`. |
| **1.2** | Lời mời Zalo chuẩn vai vế & nút Copy + Mở Zalo 1 chạm | **PASS** | `config/share-templates.ts`, `components/dashboard/GuestTable.tsx`, `components/dashboard/AddGuestDialog.tsx`, `components/dashboard/BulkImportDialog.tsx`, `lib/api.ts` | **Trước:** `buildInviteShareMessage` hardcode `"Thân mời ... cùng vợ chồng mình"` bất kể vai vế; `GuestTable` không hiển thị SĐT và chưa có nút mở Zalo trực tiếp; UI thiếu input tùy chỉnh đại từ xưng hô.<br>**Sau:** Nối `buildInviteShareMessage` qua `buildSalutation()` cho đủ 4 `RelationshipGroup` + đại từ tùy chỉnh; thêm `normalizeVietnameseZaloPhone` & `buildZaloDirectUrl` (`https://zalo.me/0xxxxxxxxx`); hiển thị SĐT và nút 1 chạm **"Mở Zalo" / "Copy & Mở Zalo"** trên cả Desktop & Mobile; thêm phần tùy chỉnh đại từ trong `AddGuestDialog` và Edit Guest Dialog. |
| **1.3** | Đồng bộ trạng thái `isSent`, check trùng toàn bộ trang & khóa cột Số bàn theo gói | **PASS** | `app/api/weddings/[id]/guests/route.ts`, `app/api/weddings/[id]/guests/bulk/route.ts`, `components/dashboard/GuestTable.tsx`, `components/dashboard/BulkImportDialog.tsx`, `lib/api.ts` | **Trước:** Hoàn tác `Copy lời mời` và `Đánh dấu đã gửi hàng loạt` chỉ sửa `localStorage`, reload là mất; `BulkImportDialog` chỉ check trùng trên 50 khách của trang hiện tại và cho nhập `Số bàn` ở gói Free/Standard dù server bỏ qua.<br>**Sau:** Nút Hoàn tác và Bulk Mark Sent đồng bộ lên DB qua `PATCH /api/weddings/[id]/guests/[guestId]` & `PATCH /api/weddings/[id]/guests/bulk`; `GET /guests` trả thêm `allGuestNames` để check trùng toàn bộ danh sách; `BulkImportDialog` khóa rõ cột `Số bàn (Chỉ ở gói Pro)` khi `plan !== "vip"`. |
| **1.4** | Cập nhật thủ công trạng thái RSVP & số người đi cùng | **PASS** | `lib/guest-patch.ts`, `app/api/weddings/[id]/guests/[guestId]/route.ts`, `components/dashboard/GuestTable.tsx`, `lib/api.ts` | **Trước:** Khách lớn tuổi gọi điện báo đi/bận nhưng chủ thiệp không thể tự sửa `status` hay `plusOnes` trong Dashboard.<br>**Sau:** `parseManualGuestPatch` chấp nhận `status` (`pending | accepted | declined`, tự map alias `attending → accepted`, cập nhật `responded_at`) và `plusOnes` (`0..20`); bổ sung UI chọn trạng thái & số người đi cùng ngay trong hộp thoại Sửa khách mời. |
| **1.5** | Clone thiệp thứ 2 giữ nguyên `owner_id`, nhân bản `events` & nút nổi bật | **PASS** | `app/api/weddings/[id]/clone-second/route.ts`, `components/dashboard/WeddingDetailView.tsx` | **Trước:** `clone-second` chỉ nhân bản bảng `weddings` & `photos` mà bỏ quên `events`, có nguy cơ gán nhầm `owner_id` nếu `editor` bấm; nút tạo thiệp thứ 2 bị giấu sâu trong dropdown `"Thao tác khác"`.<br>**Sau:** Giữ `owner_id: parent.owner_id`, nhân bản toàn bộ `events` từ thiệp gốc sang thiệp thứ 2, và hiển thị banner nổi bật **"Tặng kèm miễn phí thiệp thứ 2 cho Nhà Trai / Nhà Gái"** trên workspace của gói Standard/Pro. |
| **1.6** | Khớp trần Sổ mừng, ưu tiên `?date=` ở Builder & hỗ trợ lưu Video trong Zalo/iOS | **PASS** | `components/dashboard/GiftBookView.tsx`, `components/create/CreateWeddingBuilder.tsx`, `components/dashboard/VideoExportModal.tsx` | **Trước:** `GiftBookView` cho nhập tới 100 tỷ trong khi DB chặn 1 tỷ; `CreateWeddingBuilder` để `localStorage` ghi đè `?date=YYYY-MM-DD`; `VideoExportModal` chỉ dùng `<a download>` bị chặn trong Zalo/iOS WebView.<br>**Sau:** Đồng bộ `MAX_GIFT_AMOUNT = 1_000_000_000`; ưu tiên `parsedInitialDateIso` từ URL; bổ sung `navigator.share({ files })` + hướng dẫn lưu video cho Zalo/iOS dựa trên `isInAppBrowserOrIos()`. |
| **2.1** | Mặc định hiện tên khách trên ảnh chia sẻ Zalo & xưng hô/bảng màu theo mẫu | **PASS** | `lib/wedding-data.ts`, `app/m/[slug]/page.tsx`, `lib/share-pin.ts` | **Trước:** `shareGuestName` mặc định `false` nên link `/m/[slug]` không hiện ảnh OG cá nhân hóa; `style` hardcode `"olive"` và tiền tố hardcode `"Trân trọng kính mời"`.<br>**Sau:** `shareGuestName` mặc định `true` (vẫn tôn trọng khi chủ thiệp tắt rõ `false`); dùng `buildSalutation()` sinh đúng tiền tố cho title/description/OG card; tự suy luận `ogStyle` (`olive | sage | blush | burgundy`) theo chủ đề mẫu thiệp và ký HMAC kèm `prefix`. |
| **2.2** | Sửa lỗi cache font lỗi vĩnh viễn & nới ngưỡng rate-limit cho Zalo crawler | **PASS** | `lib/og-fonts.ts`, `app/api/og/invite/route.tsx` | **Trước:** `cachedFontsPromise` lưu cứng `{ serif: null, sans: null }` khi fetch Google Fonts timeout 1 lần; giới hạn 60 req/phút/IP dễ làm crawler Zalo (chung dải IP) nhận `429`.<br>**Sau:** `createOgFontLoader` chỉ cache khi cả 2 font tải thành công, tự retry ở request kế tiếp nếu gặp lỗi tạm thời; nhận diện `isSocialPreviewCrawler` (Zalo, Facebook, Telegram, WhatsApp...) để áp ngưỡng riêng `600 req/phút`. |
| **2.3** | Sửa `robots.ts` & dọn `sitemap.ts` | **PASS** | `app/robots.ts`, `app/sitemap.ts`, `tests/custom-isolation.test.ts` | **Trước:** `robots.ts` chặn `/api/` và `/media/` khiến crawler có nguy cơ bị chặn lấy ảnh OG/ảnh cưới; `sitemap.ts` chứa `/mau-thiep` (307 redirect) và toàn bộ `/mau/[templateId]` (`noindex`).<br>**Sau:** `robots.ts` thêm `allow: ["/api/og/", "/media/"]` và gỡ `/media/` khỏi `disallow`; `sitemap.ts` loại bỏ `/mau-thiep` và `/mau/[templateId]`. |
| **3.1** | Sửa lỗi xưng hô cứng trên Landing Bento & gắn nhãn dữ liệu minh họa | **PASS** | `components/landing/interactive-feature-bento.tsx` | **Trước:** Khung preview Zalo ghép `"Chú Bảy ... cùng chúng mình nhé!"` và `"kính mời bạn"`; nhiều nhãn tiếng Anh kỹ thuật (`OpenGraph 1200×630`, `RSVP`, `Gallery & QR`, `WEDDING BOARDING PASS`).<br>**Sau:** Dùng trực tiếp `salutation.zaloMessage` và `salutation.invitePrefix`; gắn nhãn `"Dữ liệu minh họa"` cho thẻ thống kê/thẻ bàn tiệc; Việt hóa toàn bộ nhãn kỹ thuật. |
| **3.2** | Sửa tên phụ huynh thiếu trang trọng, lỗi chính tả Công Giáo & lệch năm ở Demo | **PASS** | `content/demo.ts`, `templates/am-ap-nguyen-duong/index.tsx`, `templates/anh-sang-thanh-duong/index.tsx`, `templates/thanh-an-tinh-khoi/index.tsx`, `templates/thien-thanh-hoa-hue/index.tsx` | **Trước:** Mẫu `sen-ngoc-tram-nam` dùng `"Nguyễn Văn Tèo / Nguyễn Thị Nở / Đỗ Văn Tý / Nguyễn Thị Mùi"` và lệch năm `2036` vs `2031`; fallback `"Nguyễn Văn A / Trần Thị B"`; 4 mẫu Công Giáo và `content/demo.ts` viết sai `"Thành Lễ"` thay vì `"Thánh Lễ"`.<br>**Sau:** Đổi sang họ tên tiếng Việt trang trọng, đồng bộ ngày `2027-07-15`, sửa 100% `"Thành Lễ"` → `"Thánh Lễ"`. |
| **3.3** | Dọn thuật ngữ kỹ thuật & gỡ nhãn `"Sắp có"` sai trên tính năng Excel | **PASS** | `config/template-features.ts`, `templates/registry.ts`, `config/landing.ts`, `config/pricing.ts`, `config/tools-copy.ts`, `components/landing/{faq,hero,pricing-table,pricing-modals}.tsx`, `app/layout.tsx`, `app/thiep-cuoi/page.tsx` | **Trước:** Nhiều mô tả chứa `Pure Foley`, `60fps`, `WebKit`, `Hero`, `#895E5A`, `16–17px`, `48px`, `Amaj7`, `ASMR`, `CRT`, `Split-Flap`, `UTF-8`, `Watermark`, `Upload`, `PayOS`, `placeholder`, `390px`, `MP4/WebM`, `.ZIP`; tính năng Xuất Excel bị gắn nhầm `comingSoon: true`.<br>**Sau:** Gỡ `comingSoon: true` khỏi Xuất Excel; viết lại toàn bộ sang tiếng Việt gần gũi, dễ hiểu cho cô dâu chú rể. |
| **4.1–4.5** | Tối ưu Responsive Mobile `375–390px` (Dashboard, Modal, Table, Dropdown, iOS Zoom) | **PASS** | `components/dashboard/DashboardShell.tsx`, `components/ui/Dialog.tsx`, `components/dashboard/BulkImportDialog.tsx`, `components/dashboard/WeddingDetailView.tsx`, `components/dashboard/GuestTable.tsx` | **Trước:** Header Dashboard chật ở 375px; bảng preview 6 cột ở `BulkImportDialog` tràn ngang; dropdown `"Thao tác khác"` lệch phải bị cắt; `<select>` `text-xs` gây iOS Safari auto-zoom; modal dài mất header/footer khi cuộn.<br>**Sau:** Gọn header mobile 1 hàng; bọc `overflow-x-auto` (`min-w-[560px]`) cho bảng import; căn dropdown `left-0 sm:left-auto sm:right-0 max-w-[calc(100vw-2rem)]`; đổi `<select>` sang `text-base sm:text-xs`; chuyển `Dialog` sang cấu trúc `flex-col` giữ header cố định + body cuộn riêng + hỗ trợ `footer` cố định. |

---

## 2. Kết Quả Kiểm Chứng Tự Động (Thực Tế)

### 2.1 TypeScript Check (`npx tsc --noEmit`)
- **Kết quả:** **PASS** (Exit code `0`, 0 errors) — chạy sau mỗi Nhóm 1, 2, 3, 4 và sau lần dọn lint cuối cùng.

### 2.2 Unit Tests (`npm test`)
- **Kết quả:** **PASS** (Exit code `0`)
- **Chi tiết:** `tests 179 · suites 43 · pass 179 · fail 0 · cancelled 0 · skipped 0`
- **Test mới bổ sung (`tests/audit-remediation.test.ts`):**
  - `buildInviteShareMessage` across all 4 `RelationshipGroup`s + custom pronouns & `buildZaloDirectUrl` VN phone normalization
  - `resolveWeddingAccessLevel` & `canWriteWedding` (`owner`, verified `editor`, verified Ops `admin`, chặn `viewer`, unverified email, người lạ)
  - `parseManualGuestPatch` (`pending | accepted | declined | attending`, `plusOnes` `0..20`, chặn giá trị sai và chặn xếp bàn ở gói không phải Pro)
  - `createOgFontLoader` (không cache `null` khi lỗi mạng, retry thành công và cache lại), `isSocialPreviewCrawler`, `signOgInviteParams` / `verifyOgInviteParams` kèm `prefix`
  - `robots.ts` cho phép `/api/og/` & `/media/` và `sitemap.ts` loại bỏ `/mau-thiep` & `/mau/`

### 2.3 ESLint (`npm run lint` & targeted `--max-warnings=0`)
- **Toàn repo (`npm run lint`):** **PASS** (Exit code `0`, `0 errors`, 682 cảnh báo pre-existing trên các file cũ ngoài phạm vi).
- **Kiểm tra nghiêm ngặt trên các module mới / chỉnh sửa (`npx eslint ... --max-warnings=0`):** **PASS** (Exit code `0`, `0 errors`, `0 warnings`).

### 2.4 Production Build (`npm run build`)
- **Kết quả:** **PASS** (Exit code `0`)
- **Log thực tế:**
  - `[blog-bundle] Synced 5 blog file(s) -> lib/blog-bundle.generated.ts`
  - `✓ Compiled successfully in 18.0s`
  - `Finished TypeScript in 2.3min`
  - `✓ Generating static pages using 7 workers (121/121) in 7.0s`

### 2.5 Zero-Leak Grep Scan (`app/`, `components/`, `config/`, `content/`, `templates/`)
- **Từ khóa quét:** `Nguyễn Văn Tèo|Thị Nở|Thành Lễ|Thành lễ|chúng mình nhé|Pure Foley|OpenGraph 1200`
- **Kết quả:** **0 xuất hiện trên UI/nội dung hiển thị** (chỉ còn 1 comment kỹ thuật nội bộ `// Bắt buộc gọi Pure Foley...` tại `templates/nhat-ky-mua-yeu/index.tsx:2003`).

---

## 3. Kiểm Tra Rào Chắn Phạm Vi (Out-of-Scope Guardrails)

Đối chiếu qua `git status --short` và `git diff --stat`:
- [x] **KHÔNG** thay đổi tên miền `inviwedd.date`
- [x] **KHÔNG** chạm `wrangler.jsonc`, `.env*`, `worker-entry.ts`
- [x] **KHÔNG** chạm `app/api/webhooks/payos/route.ts`, cấu hình Auth0, Resend, Turnstile
- [x] **KHÔNG** chạy migration xóa cột/xóa dữ liệu
- [x] **KHÔNG** thêm tính năng ngoài phạm vi (Partner Portal / R2 Static Archive)

---

## 4. Checklist Kiểm Thử Nhanh Trên Staging (5 Phút)

1. **Phân quyền Đồng quản lý (`editor`) — 1 phút:**
   - Dùng tài khoản `editor` (đã xác minh email) mở một thiệp được chia sẻ → sửa nội dung thiệp, thêm/sửa 1 khách mời, thêm 1 buổi lễ → xác nhận lưu thành công (HTTP 200) và không báo lỗi 404/403.
   - Kiểm tra nút xóa thiệp vẫn chỉ khả dụng cho `owner`.
2. **Lời mời Zalo & Nút Mở Zalo — 1 phút:**
   - Thêm khách mời thuộc nhóm `Cô / Chú` (`elder`) có SĐT `09xx...` → bấm **Copy lời mời** → dán thử kiểm tra lời mời mở đầu bằng `Kính gửi...` (không còn `"cùng vợ chồng mình"`).
   - Bấm **Mở Zalo** → xác nhận mở `https://zalo.me/09xx...` và tự đánh dấu `Đã gửi`; bấm **Hoàn tác** rồi F5 → xác nhận vẫn là `Chưa gửi`.
   - Mở hộp thoại **Sửa khách mời** → đổi trạng thái sang `Sẽ tham dự`, `+2` người đi cùng → lưu và F5 kiểm tra KPI cập nhật đúng.
3. **Chia sẻ link `/m/[slug]` lên Zalo — 1 phút:**
   - Dán 1 link thiệp cá nhân `/m/[slug]` vào hộp chat Zalo (Cloud của tôi) → xác nhận hiện thẻ xem trước có ảnh bìa 1200×630 kèm đúng tên khách & tiền tố xưng hô, font tiếng Việt sắc nét.
4. **Thiệp thứ 2 (Nhà Trai / Nhà Gái) — 1 phút:**
   - Trên 1 thiệp gói Standard/Pro chưa có thiệp thứ 2 → xác nhận banner **"Tặng kèm miễn phí thiệp thứ 2..."** hiển thị rõ → bấm tạo → xác nhận thiệp mới có đủ danh sách `events` như thiệp gốc.
5. **Kiểm tra Mobile `375px` (iPhone SE / Chrome DevTools) — 1 phút:**
   - Mở `/dashboard`, `/dashboard/weddings/[id]` → kiểm tra header không tràn/bọc chữ, dropdown `"Thao tác khác"` không bị cắt mép màn hình, mở **Dán thông minh** bước 2 cuộn ngang bảng mượt mà, và bấm vào `<select>` trong **Sửa khách mời** không bị phóng to màn hình trên iOS Safari.
