# Task: Xây dựng mẫu thiệp cưới gói Standard — "THE ARCHIVE OF US" (`the-archive-of-us`)

- **Tên mẫu / Slug:** `The Archive of Us` (`the-archive-of-us`)
- **Theme / Phong cách:** `Archive Scrapbook · Korean Editorial × Museum Archive × Analog Photography`
- **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
- **Danh mục / Bộ lọc:** `minimal` / `editorial` | Màu lọc: `neutral` | `tone: "bright"` | `accentSwatch: "#895E5A"`
- **Thông điệp chủ đạo:** *"Chúng mình đã cùng nhau lưu giữ rất nhiều khoảnh khắc. Và hôm nay, muốn mời bạn trở thành một phần trong kỷ niệm đẹp nhất tiếp theo."*
- **Định vị khác biệt bắt buộc:** Không tái sử dụng bố cục Polaroid/washi tape/giấy note của *Analog Scrapbook* (*Những Ngày Mình Có Nhau*). Đây là **triển lãm lưu trữ nghệ thuật đương đại kiểu Hàn Quốc (Museum Editorial)** — sáng, tinh tế, tỷ lệ tham khảo **65% khoảng trắng & nền giấy · 25% nội dung & ảnh · 10% vật thể lưu trữ**; mỗi section chỉ dùng **1 vật thể chủ đạo**, không nhồi tất cả asset vào cùng 1 màn hình.
- **Thư mục asset nguồn (sau khi giải nén từ `the-archive-of-us-assets.zip`):** Copy toàn bộ 10 file `.webp` trong `the archive of us/assets/` vào `public/templates/the-archive-of-us/` (100% ảnh cưới lấy từ ảnh cô dâu chú rể tự tải lên trong Dashboard; tất cả asset đều trống chữ để tái sử dụng cho mọi cặp đôi):
  1. `bg-archive-ivory.webp` — nền giấy lưu trữ Archive Ivory `#F2EFE7` (`720×1280`)
  2. `archive-folder-tab.webp` — bìa hồ sơ lưu trữ màu Kraft Beige có tab nhô ở cạnh trên (trống chữ)
  3. `archive-envelope.webp` — phong bì lưu trữ nắp ngang tối giản (trống chữ)
  4. `archive-folded-letter.webp` — tờ thư giấy mỹ thuật gấp đôi có nếp gấp nhẹ (trống chữ)
  5. `archive-ticket-blank.webp` — phôi vé triển lãm/tàu tối giản có hàng lỗ xé viền phải (trống chữ)
  6. `archive-label-tag.webp` — nhãn phân loại hồ sơ có lỗ tròn bên trái (trống chữ)
  7. `archive-postage-stamp.webp` — con tem triển lãm nhánh olive răng cưa tối giản (không chữ)
  8. `memory-box-closed.webp` — hộp lưu trữ Memory Box đóng kín buộc dây cotton + thẻ kraft (`400×400`, căn tâm chuẩn)
  9. `memory-box-opening.webp` — hộp lưu trữ dây bung, nắp hé mở lộ giấy lụa (`400×400`, căn tâm chuẩn)
  10. `memory-box-opened.webp` — hộp lưu trữ mở hoàn toàn lộ giấy lụa & thiệp cảm ơn trống (`400×400`, căn tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn kỹ thuật & UX Mobile-first (`390px`, Zalo iOS/Android)**:
   - Toàn bộ animation chạy **thuần GPU (`transform`, `opacity`, `clip-path`)** với `transform-origin` phù hợp, mục tiêu 60fps, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`**, **KHÔNG** dùng blur/filter animation, parallax mạnh hay animation chạy liên tục.
   - Tương tác thân thiện 1 tay: vùng chạm đủ lớn (`>= 44px`), không bắt buộc hover hay kéo thả, nội dung vẫn đọc đầy đủ khi tắt animation.
   - Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   - Tuyệt đối **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`), không dùng quá nhiều tem/dấu mộc đỏ nặng nề, không để vật thể trang trí che chữ, che số lịch hay che mặt ảnh cưới.
   - Văn phong **100% tiếng Việt thanh nhã, hiện đại** — tránh từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không lạm dụng tiếng Anh (mã hồ sơ như `ARCHIVE No. 001` chỉ đóng vai trò trang trí cực nhỏ).
   - Toàn bộ thông tin cá nhân (tên cặp đôi, ảnh bìa/Hero/Love Story/Album, ngày cưới, gia đình, đa lễ, Dress Code, Hộp quà, RSVP, QR) phải lấy **100% dữ liệu động** từ props.

## Bước 2: Bảng màu, Component Lưu Trữ & 4 Nhóm Typography
- **Bảng màu chính thức (Museum Archive sáng tinh tế):**
  - Archive Ivory (Nền chính): `#F2EFE7` (phủ nhẹ `bg-archive-ivory.webp` opacity `0.24`)
  - Paper White (Card & giấy): `#FAF9F5`
  - Kraft Beige (Giấy lưu trữ): `#CBBBA5`
  - Olive Grey (Điểm nhấn): `#929487`
  - Dusty Brown (Chú thích): `#887765`
  - Ink Black (Chữ chính): `#292925`
  - Faded Burgundy (Dấu mộc nhẹ): `#895E5A`
  - Transparent Grey (Giấy can giả lập — không `backdrop-blur`): `rgba(217, 215, 207, 0.72)`
- **Component tái sử dụng bằng HTML/CSS/SVG (tách rời khỏi dữ liệu động):**
  - `ArchiveStampSvg`: dấu mộc tròn/chữ nhật màu `#895E5A` (opacity `0.78`) nhận ngày cưới động ở giữa.
  - `ContactSheetStrip`: dải film 35mm / contact sheet với lỗ perforation và số khung `01A · 02A · 03A`, nhận mảng ảnh Album của cặp đôi.
  - `VellumOverlaySheet`: tờ giấy can mờ bán trong suốt (`bg-[#FAF9F5]/82 border border-[#D9D7CF]`, không `backdrop-blur`) dịch nhẹ sang bên khi chạm.
- **4 nhóm Typography (`subsets: ['latin', 'vietnamese']`):**
  - **Serif chủ đạo — `Cormorant Garamond`** (`400`, `500`, `italic`): Tên cô dâu chú rể, tiêu đề section (một vài tiêu đề dùng `italic`), mốc thời gian & ngày cưới lớn.
  - **Sans-serif — `Be Vietnam Pro`** (`300`, `400`, `500`): Toàn bộ thông tin thực tế (gia đình, địa chỉ, lịch trình, RSVP).
  - **Monospace — `IBM Plex Mono`** (`400`, `500`, hỗ trợ tiếng Việt tốt hoặc dùng cho số/mã): Ngày tháng, mã hồ sơ (`No. 001`), số thứ tự kỷ vật, chú thích ảnh — **KHÔNG** dùng cho tên cặp đôi hay toàn bộ nội dung.
  - **Handwriting — `Dancing Script`** (`400`, `500`): Chỉ dùng cho 1–2 dòng ghi chú ngắn cá nhân tạo tương phản editorial.

## Bước 3: Bìa Hộp Lưu Trữ & Hiệu Ứng Archive Unfolding 4 Pha (`0ms → 1100ms`)
- **Bố cục bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  - Nền toàn màn hình màu `#F2EFE7` (`bg-archive-ivory.webp`).
  - Chính giữa là bìa hồ sơ `archive-folder-tab.webp` có phần tab nhô ở cạnh trên (ghi mã trang trí nhỏ `ARCHIVE No. 001` bằng monospace); trên mặt hồ sơ bố trí gọn gàng: 1 khung ảnh film nhỏ của cặp đôi, **Tên cô dâu & chú rể** bằng Serif nổi bật nhất, đường kẻ kỹ thuật mảnh, 1 `ArchiveStampSvg` ngày tháng màu `#895E5A` và nhãn giấy `archive-label-tag.webp` ghi ngày cưới.
  - Góc dưới màn hình: dòng `"Thiệp mời tham dự lễ cưới"` + chỉ dẫn chạm gọn `"Chạm mở hồ sơ"`.
- **Trình tự 4 pha mở hồ sơ (KHÔNG lật sách 3D nặng; đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Pha 1 – Hồ sơ xuất hiện (`0–250ms` lúc tải trang):** Nền giấy hiện ra, folder fade-in kèm `translate3d(0, 12px, 0) → 0` và bóng đổ nhẹ như nằm trên mặt bàn, nhãn ngày tháng & ảnh film xuất hiện nối tiếp.
  2. **Pha 2 – Chạm mở hồ sơ (`250–450ms`):** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`); phát SFX **tiếng giấy chạm & đóng dấu cao su nhẹ** (`lib/sfx.ts`); folder nâng nhẹ `translate3d(0, -4px, 0) scale(1.015)`, dấu mộc `#895E5A` đóng nhanh (`scale(1.22 → 1)`).
  3. **Pha 3 – Mở nắp hồ sơ (`450–750ms`):** Phát SFX **tiếng kéo phong bì & lật giấy can**; phần nắp/bìa hồ sơ trượt mở êm bằng `transform`, để lộ lớp giấy can bán trong suốt và ảnh cưới Hero thấp thoáng phía dưới.
  4. **Pha 4 – Hé lộ trang đầu tiên (`750–1100ms`):** Lớp giấy can dịch nhẹ sang một bên (`translate3d(100%, 0, 0)` + `opacity: 0`), ảnh cưới thu êm `scale(1.04 → 1)`, unmount hẳn bìa (`return null`), mở khóa cuộn, tên cặp đôi hiện lên mượt và nhạc nền **piano tối giản / guitar acoustic nhẹ** fade-in (có nút bật/tắt riêng, mặc định không phát trước tương tác).

## Bước 4: Cấu trúc Đúng Thứ Tự 10 Section Chuẩn & 5 Micro-interactions
Khai báo `PHOTO_OVERRIDES` cho `the-archive-of-us`: `{ hero: true, couple: false, gallery: true }`.

1. **Section 01 – Hero (Hồ Sơ Đầu Tiên):**
   - Eyebrow `"Thiệp mời tham dự lễ cưới"`, ảnh cưới lớn `4:5` đặt trong khung ảnh matte `#FAF9F5` (không nhiều sticker), tên cô dâu chú rể bằng Serif bên dưới, ngày cưới kèm 1 `ArchiveStampSvg` nhỏ màu `#895E5A`.
2. **Section 02 – Gia đình hai bên (Trang trọng):**
   - Chia 2 khu vực **Nhà Trai** (họ tên cha mẹ, tên chú rể) và **Nhà Gái** (họ tên cha mẹ, tên cô dâu), mỗi nhà đặt trong 1 khung giấy `#FAF9F5` thanh lịch với đường kẻ mảnh `#CBBBA5` và mã phân loại nhỏ (`01 / NHÀ TRAI`, `02 / NHÀ GÁI`), tự tách tên cha mẹ theo `&`. **KHÔNG** dùng vé, tem hay sticker ở đây.
3. **Section 03 – Thời gian & Địa điểm (Đa lễ kiểu Vé Triển Lãm):**
   - Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hỗ trợ đầy đủ 1..N nghi lễ (`LỄ VU QUY`, `LỄ THÀNH HÔN`, `TIỆC CƯỚI`...), **không hardcode `events[0]`**.
   - Mỗi sự kiện trình bày trên `archive-ticket-blank.webp` (hoặc card vé có đường cắt perforation + số thứ tự monospace `No. 01`, `No. 02`), đầy đủ ngày giờ, địa điểm, địa chỉ và nút **`Xem bản đồ`** (Google Maps) riêng biệt.
4. **Section 04 – Chuyện Chúng Mình (`loveStory` – Độc quyền Standard: Hồ Sơ Kỷ Vật):**
   - Tôn trọng công tắc `showLoveStory` và dữ liệu tách biệt hoàn toàn với lịch trình tiệc.
   - Trình bày như **4 hồ sơ kỷ vật** (`HỒ SƠ 001 – Lần đầu gặp nhau`, `HỒ SƠ 002 – Ngày bắt đầu`, `HỒ SƠ 003 – Những chuyến đi`, `HỒ SƠ 004 – Lời hẹn`, ưu tiên dữ liệu khách nhập): mỗi hồ sơ có 1 vật thể chủ đạo riêng (`archive-folded-letter.webp`, `archive-envelope.webp`, `archive-postage-stamp.webp`, `archive-label-tag.webp`) với bố cục đa dạng nhưng đồng nhất hệ thống.
   - *Tương tác 01 & 02 (Mở phong bì & Khám phá hồ sơ):* Chạm vào phong bì / tab hồ sơ → lớp giấy can dịch nhẹ sang bên, hé lộ rõ hơn phần ghi chú viết tay (nội dung vẫn luôn đọc được dễ dàng mà không bắt buộc phải chạm).
5. **Section 05 – Dress Code (Bảng Lưu Trữ Màu Sắc):**
   - Đặt các chấm màu tròn lấy động từ dữ liệu cô dâu chú rể (gợi ý mặc định: ivory, beige, brown, sage, dusty pink khi trống) trên 1 dải giấy nhỏ gọn, **tuyệt đối không hardcode tên màu hay mã màu**, không dùng tên màu tiếng Anh trên mặt thiệp.
6. **Section 06 – Lịch Tháng & Đếm Ngược:**
   - Lịch tháng như tờ lịch lưu trữ ghim gọn gàng (tháng & năm Serif lớn, thứ/ngày thẳng hàng), khoanh tròn **tất cả ngày có lễ**, riêng ngày cưới chính nhấn bằng `ArchiveStampSvg` hoặc vòng tròn mảnh `#895E5A` (**không** che số ngày).
   - *Tương tác 03 (Dấu mộc ngày cưới):* Chạm vào ngày có lễ trên lịch → vòng tròn mực nhấn nhẹ kèm tiếng đóng dấu êm và làm nổi thông tin sự kiện tương ứng.
   - Bên dưới là đồng hồ đếm ngược (`Ngày · Giờ · Phút · Giây`) chữ số editorial lớn, an toàn hydration, đổi số mượt không nhấp nháy, không `backdrop-blur`.
7. **Section 07 – Hộp Quà (Memory Box 3 trạng thái):**
   - Đặt chính giữa `memory-box-closed.webp` (`w-44 h-44`, preload cả 3 file `memory-box-closed.webp`, `memory-box-opening.webp`, `memory-box-opened.webp` cố định kích thước để chuyển trạng thái không giật tâm).
   - *Tương tác 04 (Mở Memory Box):* Dùng `useGiftBoxInteraction` → chạm vào phát SFX **mở hộp giấy & dây cotton** → `closed → opening → opened` → delay `~700ms` mở `GiftModal` qua `createPortal` (thông tin chuyển khoản dễ đọc, có nút sao chép STK & nút đóng rõ ràng).
8. **Section 08 – Xác nhận tham dự (RSVP):**
   - Tiêu đề duy nhất: **`"Xác nhận tham dự"`** (không đoạn mô tả dài).
   - Thiết kế như **tấm phiếu xác nhận nhỏ** với các input đường kẻ mảnh (`Họ và tên`, `Số lượng người tham dự`, `Tham dự / Không tham dự`, `Lời nhắn gửi cô dâu chú rể`). Nút gửi kiểu nhãn giấy `archive-label-tag.webp` có hiệu ứng đóng dấu nhẹ khi bấm và hiện lời cảm ơn sau khi gửi thành công.
9. **Section 09 – Album ảnh (Kho Ảnh Film & Contact Sheet):**
   - Bố cục editorial không đồng đều: 1 ảnh lớn `4:5` + 2 ảnh nhỏ đặt cạnh nhau + **1 dải `ContactSheetStrip` (35mm film strip có lỗ perforation)** + 1 ảnh ngang toàn chiều rộng + chú thích ngày tháng monospace (lazy-load toàn bộ ảnh, không che khuôn mặt).
   - *Tương tác 05 (Contact Sheet & Album Lightbox):* Chạm vào bất kỳ ảnh nào (kể cả ô nhỏ trong Contact Sheet) → mở Lightbox toàn màn hình qua `createPortal`, chuyển ảnh mượt bằng fade & vuốt trái/phải, có nút đóng rõ ràng.
10. **Section 10 – Album QR & Trang Lưu Trữ Cuối:**
    - Mã QR đặt giữa tấm giấy trắng `#FAF9F5` viền mảnh, phía trên có 1 khung ảnh photobooth nhỏ gọn, kèm câu hướng dẫn *"Hãy cùng chúng mình lưu giữ những khoảnh khắc trong ngày đặc biệt này."* và nút mở/sao chép link album nếu có.
    - Đưa `footer` ra ngoài flex container có `order`: lời kết *"Cảm ơn bạn đã trở thành một phần trong câu chuyện của chúng mình."* kèm 1 `ArchiveStampSvg` nhỏ tinh tế.

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `the-archive-of-us` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/the-archive-of-us`.
2. Chụp chính bìa hồ sơ lưu trữ ở viewport `360×590` (`deviceScaleFactor: 2`, đủ tên cặp đôi + ngày cưới + bìa hồ sơ & ảnh demo hệ thống, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/the-archive-of-us/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế ở khung `390px` (với fixture 2 lễ + 4 hồ sơ Love Story): xác nhận Archive Unfolding 4 pha mượt 60fps không kẹt, không `backdrop-blur`, không chồng nhạc, đủ 2 vé sự kiện + 2 nút Maps, lịch đánh dấu đủ ngày lễ, Memory Box 3 trạng thái không giật tâm, Contact Sheet mở Lightbox mượt, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.
