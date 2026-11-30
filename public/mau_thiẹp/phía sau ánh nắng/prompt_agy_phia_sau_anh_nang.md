# Task: Xây dựng mẫu thiệp cưới gói Standard — "Phía Sau Ánh Nắng" (`phia-sau-anh-nang`)

* **Tên mẫu / Slug:** `Phía Sau Ánh Nắng` (`phia-sau-anh-nang`)
* **Phụ đề / Phong cách:** `K-Minimalist Cinematic Editorial · Ảnh Phim Analog 35mm`
* **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
* **Danh mục / Bộ lọc:** `minimal` (Tối giản) | Màu lọc: `neutral` | `tone: "bright"` | `accentSwatch: "#A99A87"`
* **Thông điệp chủ đạo:** *"Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này."*
* **Thư mục asset nguồn (sau khi giải nén từ `phia-sau-anh-nang-assets.zip`):** Copy toàn bộ 7 file `.webp` trong `phía sau ánh nắng/assets/` vào `public/templates/phia-sau-anh-nang/` (toàn bộ ảnh cưới Cover, Hero, Love Story và Album lấy 100% từ ảnh cô dâu chú rể tự tải lên trong Dashboard, **không** gắn ảnh người mẫu cứng trong gói asset):
  1. `bg-ivory-paper.webp` — nền giấy mỹ thuật Ivory White `#F6F5F0` (`720×1280`)
  2. `calla-lily-sprig.webp` — nhành hoa calla lily trắng vẽ botanical nét mảnh
  3. `white-tulip-olive.webp` — cành hoa tulip trắng & lá olive mảnh
  4. `torn-paper-matte.webp` — mảnh giấy matte xám ấm xé mép trang trí Love Story
  5. `gift-box-closed.webp` — hộp quà giấy ivory nơ vải be đóng kín (`400×400`, không dấu sáp, căn tâm chuẩn)
  6. `gift-box-opening.webp` — hộp quà nắp hé mở (`400×400`, căn tâm chuẩn)
  7. `gift-box-opened.webp` — hộp quà mở hoàn toàn lộ giấy lụa kem (`400×400`, căn tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn kỹ thuật & UX**:
   * Mobile-first `390px` (tối ưu Zalo in-app browser trên iOS Safari & Android Chrome).
   * Ảnh bìa full-screen dùng `object-cover` kèm hỗ trợ `object-position` tùy chỉnh để không bao giờ crop mất mặt giữa desktop và mobile; lazy-load toàn bộ ảnh Album bên dưới.
   * Animation chạy **thuần GPU (`transform`, `opacity`, `clip-path`)**, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`**, **KHÔNG** dùng parallax mạnh, zoom liên tục, chữ nhấp nháy hay animation chạy đồng loạt.
   * Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   * **KHÔNG** dùng phong bì, ruy-băng hay dấu sáp ở bìa thiệp; **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`), sticker hoạt hình hay hoa văn truyền thống.
   * Văn phong **100% tiếng Việt thanh tao, điện ảnh, tự nhiên** — tuyệt đối tránh từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không dùng nhãn tiếng Anh thừa, không đặt chữ đè lên khuôn mặt ảnh cưới.
   * Toàn bộ nội dung cá nhân (tên cặp đôi, ảnh Cover, ảnh Hero, ngày cưới, gia đình, đa lễ, Love Story, Dress Code, Album ảnh, QR, Hộp quà, RSVP) phải lấy **100% dữ liệu động** từ props.

## Bước 2: Bảng màu, Chất liệu Analog & Typography
* **Bảng màu chính thức (trung tính hơi lạnh nhưng vẫn ấm ánh nắng):**
  * Ivory White (Nền chính): `#F6F5F0` (phủ nhẹ `bg-ivory-paper.webp` opacity `0.22`)
  * Warm Grey (Nền phụ / thẻ nhấn nhẹ): `#D8D5CD` (dùng tint `#ECEAE4` cho thẻ tinh tế)
  * Charcoal (Chữ chính): `#292927`
  * Soft Black (Lớp phủ ảnh bìa): `#1D1D1B`
  * Dusty Sage (Màu phụ thực vật): `#92998A`
  * Muted Brown (Điểm nhấn đường kẻ & caption): `#A99A87`
* **Chất liệu CSS nhẹ (không cần thêm file ảnh):**
  * *Film grain 35mm tĩnh nhẹ:* SVG noise siêu mịn (`opacity: 0.045`, `pointer-events-none`, không nhấp nháy) + màu ảnh hơi matte (`contrast-[0.98] saturate-[0.92]`).
  * *Đường kẻ tạp chí:* `1px solid rgba(169, 154, 135, 0.45)`.
  * *Ảnh in photobook matte:* viền trắng mỏng `#FFFFFF` (`4–6px`), không bo góc lớn (`rounded-none` hoặc `rounded-[2px]`).
* **Typography (`subsets: ['latin', 'vietnamese']`):**
  * **Serif — `Cormorant Garamond`** (`400`, `500`, `italic`, hoặc `Playfair Display`):
    * Tên cô dâu & chú rể: `40–50px` trên mobile, tracking thoáng, không quá đậm, có thể dùng `italic` cho 1 trong 2 tên, trình bày 3 dòng (`ANH / & / MINH`) hoặc 1 dòng thoáng.
    * Tiêu đề section: `27–32px`, dùng `italic` ở một vài tiêu đề tạo chất tạp chí, **không** viết in hoa toàn bộ cho mọi section.
  * **Sans — `Be Vietnam Pro`** (`300`, `400`, `500`): Nội dung chính `13–15px`, `leading-[1.7]`, màu `#292927` / `#5C5B57`; **không** dùng font viết tay cho nội dung chính.
* **3 hiệu ứng Typography (chạy 1 lần duy nhất khi vào viewport, `once: true`):**
  1. *Fade-up:* `translate3d(0, 10px, 0) → 0` + `opacity: 0 → 1`.
  2. *Mask reveal:* hé lộ tiêu đề bằng `clip-path: inset(0 0 100% 0) → inset(0 0 0% 0)`.
  3. *Stagger reveal:* tên cô dâu và chú rể hiện lần lượt cách nhau `100ms`.

## Bước 3: Bìa Full-Screen Cinematic Cover & Chuyển Cảnh 4 Giai Đoạn (`0ms → 1300ms`)
* **Bố cục bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  * Ảnh cưới `9:16` lấy trực tiếp từ ảnh bìa/ảnh Hero do cô dâu chú rể tải lên (`object-cover`, có hỗ trợ `object-position`; khi chưa tải ảnh thì hiển thị nền giấy mỹ thuật `#F6F5F0` + `bg-ivory-paper.webp` thanh lịch với typography tạp chí màu `#292927`), phủ gradient tối cực mỏng (`from-[#1D1D1B]/35 via-[#1D1D1B]/12 to-[#1D1D1B]/45`) khi có ảnh để chữ nổi bật mà **không** dùng hộp nền hay khung chữ phía sau typography.
  * Phía trên cùng: `"THIỆP MỜI THAM DỰ LỄ CƯỚI"` (`11px`, tracking rộng).
  * Chính giữa thoáng: Tên cô dâu / `&` / Tên chú rể (`40–50px`, màu trắng ngà `#F6F5F0` trên nền ảnh hoặc `#292927` khi chưa có ảnh).
  * Phía dưới: ngày cưới `20.03.2027`.
  * Cuối màn hình: nút chạm tinh tế `"Chạm để bước vào câu chuyện của chúng mình"`.
* **Trình tự chuyển cảnh điện ảnh 4 giai đoạn (đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Giai đoạn 1 – Khung hình tĩnh (`0–300ms` lúc mới mở trang):** Ảnh bìa hiển thị toàn màn hình với lớp phủ tối nhẹ & film grain tĩnh siêu nhẹ; tên cô dâu chú rể fade-in êm ái.
  2. **Giai đoạn 2 – Tương tác chạm (`300–550ms` sau khi chạm):** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`, có fallback an toàn nếu audio bị chặn); phát SFX **tiếng lên cò & màn trập máy ảnh film nhẹ** (`lib/sfx.ts`); dòng chữ mở thiệp thu nhỏ nhẹ `scale(0.96)`, ảnh nền tiến nhẹ camera + một quầng sáng nắng nhẹ (radial gradient thuần opacity, không blur nặng) lan êm từ trung tâm.
  3. **Giai đoạn 3 – Chuyển cảnh (`550–1000ms`):** Ảnh full-screen phóng nhẹ `scale(1 → 1.05)`, lớp phủ chuyển dần sang trắng ngà `#F6F5F0` rồi lớp bìa tan dần bằng `opacity: 1 → 0`, để lộ phần Hero phía sau.
  4. **Giai đoạn 4 – Hoàn tất (`1000–1300ms`):** Unmount hẳn bìa (`return null`), mở khóa cuộn, Hero hiển thị trọn vẹn, tên cặp đôi hiện lên bằng `translateY` nhẹ, nhạc nền **piano felt** (+ ambient gió/lá nhẹ nếu có) bắt đầu fade-in; có nút bật/tắt nhạc riêng, mặc định không phát trước tương tác.

## Bước 4: Cấu trúc Đúng Thứ Tự 10 Section Chuẩn (Mobile-first 390px)
Khai báo `PHOTO_OVERRIDES` cho `phia-sau-anh-nang`: `{ hero: true, couple: false, gallery: true }`.

1. **Section 01 – Hero:**
   * Dòng chữ nhỏ `"Thiệp mời tham dự lễ cưới"`, ảnh cưới tỷ lệ `4:5` lấy trực tiếp từ dữ liệu ảnh của cô dâu chú rể (khi chưa tải ảnh thì hiện khối editorial typography thoáng trên nền giấy `#ECEAE4`), tên cô dâu & chú rể (`stagger 100ms`), ngày cưới `20.03.2027` kèm 1 đường kẻ mảnh `#A99A87` bên dưới.
2. **Section 02 – Gia đình hai bên:**
   * Đặt `calla-lily-sprig.webp` (`w-[54px]`) căn giữa ở đầu section (không che chữ).
   * **Nhà Trai phía trên, Nhà Gái phía dưới** (1 cột thoáng trên 390px), tự tách tên cha mẹ theo `&`, thanh lịch không khung viền truyền thống.
3. **Section 03 – Thời gian và Địa điểm (Đa lễ):**
   * Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hiển thị đầy đủ 1..N nghi lễ theo thứ tự thời gian (Lễ Vu Quy, Lễ Thành Hôn, Tiệc cưới...), **không hardcode `events[0]`**.
   * Mỗi sự kiện trình bày như một trang thông tin tạp chí nhỏ với đường kẻ mảnh, tên nghi lễ, ngày giờ, địa chỉ và nút **`Xem bản đồ`** (Google Maps) riêng biệt.
4. **Section 04 – Chuyện Chúng Mình (`loveStory` – Độc quyền gói Standard):**
   * Tôn trọng công tắc `showLoveStory` và dữ liệu tách biệt hoàn toàn với lịch trình tiệc.
   * Đầu section điểm `white-tulip-olive.webp` (`w-[56px]`); chia 3 chương (`01 – Ngày chúng mình gặp nhau`, `02 – Những chuyến đi cùng nhau`, `03 – Lời hẹn của hai đứa` hoặc dữ liệu khách nhập) theo **bố cục photobook bất đối xứng**:
     * Chương `01`: ảnh lớn bên trái + nội dung bên phải.
     * Chương `02`: ảnh lớn bên phải + nội dung bên trái.
     * Chương `03`: ảnh tràn chiều rộng (`w-full aspect-[4/3]`) + caption phía dưới.
   * Số chương serif lớn `01`, `02`, `03` đặt sát mép trái nhưng **tuyệt đối không che ảnh**, điểm nhẹ `torn-paper-matte.webp` làm nền mảnh cho mốc thời gian; ảnh hiện dần theo từng lớp (`opacity: 0 → 1`) khi cuộn kèm âm thanh lật giấy rất nhẹ nếu bật tiếng.
5. **Section 05 – Dress Code:**
   * Hiển thị các chấm màu hình tròn lấy động từ dữ liệu cô dâu chú rể (mặc định gợi ý bảng trung tính trắng sữa/be/olive/nâu nhạt/đen mềm khi trống), **tuyệt đối không in mã màu hay tên màu** trên giao diện.
6. **Section 06 – Lịch tháng và Đếm ngược:**
   * Lịch tháng tối giản kiểu **lịch bàn thiết kế Hàn Quốc** (chỉ dùng đường kẻ ngang mảnh `#D8D5CD`, thứ và ngày căn ngay ngắn). Đánh dấu **tất cả ngày có lễ**, nhấn mạnh hơn ngày lễ chính; chạm vào ngày có lễ sẽ highlight/xem nhanh thông tin sự kiện tương ứng.
   * Dưới lịch là đồng hồ đếm ngược (`Ngày · Giờ · Phút · Giây`) chuyển số mượt, an toàn hydration, không phát sáng, không `backdrop-blur`.
7. **Section 07 – Hộp Quà (3 trạng thái – Cửa hàng thiết kế Hàn Quốc):**
   * Đặt chính giữa `gift-box-closed.webp` (`w-44 h-44`, preload sẵn cả 3 trạng thái `gift-box-closed.webp`, `gift-box-opening.webp`, `gift-box-opened.webp` cố định kích thước để không giật tâm).
   * Dùng `useGiftBoxInteraction`: chạm vào chuyển mượt `closed → opening → opened` kèm SFX riêng rồi delay `~700ms` mở `GiftModal` qua `createPortal` (hiển thị thông tin mừng cưới/tài khoản, có nút đóng rõ ràng).
8. **Section 08 – Xác nhận tham dự (RSVP):**
   * Tiêu đề duy nhất: **`"Xác nhận tham dự"`** (không mô tả dài).
   * Form gạch chân mảnh tối giản gồm: Tên khách mời, Số người tham dự, Có tham dự hay không, Lời nhắn gửi cô dâu chú rể. Nút gửi chuyển trạng thái nhẹ kèm thông báo xác nhận thành công.
9. **Section 09 – Album ảnh (Photobook Editorial):**
   * 1 ảnh lớn tỷ lệ `4:5` phía trên + grid 3 cột bên dưới (hỗ trợ ảnh viền trắng mỏng, caption ngày tháng nhỏ nếu có, xếp nhịp ngang/dọc tinh tế, lazy-load toàn bộ ảnh, không họa tiết che mặt).
   * Chạm ảnh mở Lightbox toàn màn hình qua `createPortal`, hiệu ứng fade, vuốt trái/phải mượt, có nút đóng rõ ràng.
10. **Section 10 – Album QR & Kết thiệp:**
    * Mã QR đặt chính giữa trên nền trắng sạch, có thể đặt 1 khung ảnh nhỏ tinh tế phía trên QR kèm caption tiếng Việt ngắn hướng dẫn khách quét mã gửi ảnh ngày cưới.
    * Đưa `footer` ra ngoài flex container có `order`: lời cảm ơn ngắn cùng thông điệp *"Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này."*

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `phia-sau-anh-nang` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/phia-sau-anh-nang` (dùng bộ ảnh preview/demo chung của hệ thống nếu có).
2. Chụp chính bìa full-screen điện ảnh ở viewport `360×590` (`deviceScaleFactor: 2`, đủ tên cặp đôi + ngày cưới + ảnh preview, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/phia-sau-anh-nang/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế trên khung `390px` (với fixture 2 lễ + 3 chương Love Story): xác nhận chuyển cảnh cover 4 pha 60fps không kẹt, không `backdrop-blur`, không chồng nhạc, đủ 2 lễ + 2 nút Google Maps, lịch đánh dấu đủ ngày lễ, hộp quà 3 trạng thái không giật tâm, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.