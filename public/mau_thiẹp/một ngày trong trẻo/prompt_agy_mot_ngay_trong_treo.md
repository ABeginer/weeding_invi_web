# Task: Xây dựng mẫu thiệp cưới gói Standard — "Một Ngày Trong Trẻo" (`mot-ngay-trong-treo`)

- **Tên mẫu / Slug:** `Một Ngày Trong Trẻo` (`mot-ngay-trong-treo`)
- **Phụ đề / Phong cách:** `K-Minimalist Editorial · Ảnh Phim Hàn Quốc`
- **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
- **Danh mục / Bộ lọc:** `minimal` (Tối giản) | Màu lọc: `neutral` | `tone: "bright"` | `accentSwatch: "#C9B99F"`
- **Thông điệp chủ đạo:** *"Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau."*
- **Thư mục asset nguồn (sau khi giải nén từ `mot-ngay-trong-treo-assets.zip`):** Copy toàn bộ 10 file `.webp` trong `một ngày trong trẻo/assets/` vào `public/templates/mot-ngay-trong-treo/`:
  1. `bg-cotton-paper.webp` — nền giấy cotton trắng kem vân sợi mảnh (`720×1280`)
  2. `envelope-closed.webp` — phong bì giấy cotton trắng kem đóng nắp tam giác
  3. `silk-ribbon-bow.webp` — dải nơ ruy-băng lụa champagne xé mép
  4. `olive-wax-seal.webp` — dấu sáp champagne nhạt dập nổi nhành lá olive
  5. `lily-of-the-valley-sprig.webp` — cành hoa linh lan vẽ màu nước nét mảnh
  6. `white-tulip-olive.webp` — hoa tulip trắng & nhánh lá olive mảnh
  7. `torn-paper-scrap.webp` — mảnh giấy cotton trắng sữa xé mép trang trí tạp chí
  8. `gift-box-closed.webp` — hộp quà giấy cotton trạng thái đóng (`400×400`, căn tâm chuẩn)
  9. `gift-box-opening.webp` — hộp quà trạng thái hé mở (`400×400`, căn tâm chuẩn)
  10. `gift-box-opened.webp` — hộp quà trạng thái mở hoàn toàn (`400×400`, căn tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn dự án**:
   - Mobile-first `390px` (tối ưu Zalo in-app browser trên iOS & Android).
   - Toàn bộ animation chạy **thuần GPU (`transform` + `opacity`)**, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`** đè lên hiệu ứng chuyển động hoặc đồng hồ đếm ngược để tránh nhấp nháy/giật trên iOS Safari.
   - Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   - Tuyệt đối **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`), pháo hoa, tuyết rơi, bong bóng bay, chữ nhấp nháy hay animation lặp vô hạn gây rối mắt.
   - Văn phong **100% tiếng Việt thanh tao, nhẹ nhàng, gần gũi** — tuyệt đối tránh từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không dùng nhãn tiếng Anh thừa (`THE WEDDING DAY`, `SAVE THE DATE`, `Forever & Always`...), không lặp tiêu đề bằng eyebrow.
   - Toàn bộ thông tin cá nhân (tên cặp đôi, ngày cưới, ảnh cưới, gia đình, đa lễ, Chuyện Chúng Mình, màu Dress Code, tài khoản mừng cưới, RSVP, Album ảnh & QR) phải lấy **100% dữ liệu động** từ props để khách tự chỉnh trong Dashboard mà không cần sửa code.

## Bước 2: Hệ màu, Chất liệu & Typography (100% tiếng Việt)
- **Bảng màu chính thức:**
  - Nền chính (Trắng kem): `#F8F7F2` (phủ `bg-cotton-paper.webp` opacity `0.24` dạng `pointer-events-none`, cực mịn không gây nhiễu)
  - Giấy phụ / Thẻ lễ (Trắng sữa): `#EFEBE2`
  - Ruy-băng & Đường kẻ mảnh (Champagne): `#C9B99F`
  - Điểm nhấn thực vật (Xanh olive nhạt): `#929782`
  - Chữ phụ (Nâu mực): `#514B43`
  - Chữ chính (Đen mềm): `#262522`
- **Chất liệu CSS nhẹ (không cần thêm file ảnh):**
  - *Film grain nhẹ kiểu ảnh phim Hàn 2000s:* phủ overlay SVG noise cực mịn (`opacity: 0.04`, `pointer-events-none`) + filter nhẹ `saturate-[0.92] contrast-[0.98]` lên ảnh cưới.
  - *Khung ảnh in photobooth:* viền trắng `#FFFFFF` dày `6–8px` kèm bóng giấy siêu nhẹ `shadow-[0_2px_12px_rgba(38,37,34,0.06)]`.
  - *Đường kẻ mảnh champagne:* `1px solid rgba(201, 185, 159, 0.55)`.
- **Typography (`subsets: ['latin', 'vietnamese']`):**
  - **Serif — `Cormorant Garamond`** (`400`, `500`, `italic`): Tên cô dâu & chú rể (`38–46px` trên mobile, căn giữa, khoảng cách thoáng), tiêu đề các section (`26–30px`, không quá đậm, một vài tiêu đề dùng `italic` nhẹ kiểu tạp chí), số chương Love Story (`01`, `02`, `03` cỡ lớn `32–36px`).
  - **Sans — `Be Vietnam Pro`** (`300`, `400`, `500`): Toàn bộ nội dung đọc, địa chỉ, lịch trình, form RSVP (tối thiểu `14px`, `leading-[1.65]`). **Không** dùng font viết tay cho nội dung dài.
  - **Định dạng ngày cưới:** `20 / 03 / 2027` (`tracking-[0.22em]`).

## Bước 3: Hiệu ứng Mở Thiệp 5 Giai Đoạn (`1.0s – 1.4s`, thuần GPU)
- **Bố cục màn bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  - Nền kem `#F8F7F2` phủ vân giấy cotton nhẹ + lớp giấy can mờ giả lập (`bg-[#F8F7F2]/92`, không `backdrop-blur`) đặt phía trên ảnh Hero.
  - Phía trên cùng: dòng chữ nhỏ `"Thiệp mời tham dự lễ cưới"`.
  - Chính giữa màn hình: phong bì `envelope-closed.webp` (`w-[84%] max-w-[320px]`), vắt ngang dải nơ `silk-ribbon-bow.webp` và chính giữa là nút chạm con dấu `olive-wax-seal.webp` (`w-14 h-14`, vùng chạm tối thiểu `56×56px`).
  - Bên dưới phong bì: tên cô dâu & chú rể, ngày cưới (`20 / 03 / 2027`) và lời nhắc nhỏ `"Chạm để mở thiệp"`.
- **Trình tự 5 giai đoạn khi chạm mở (đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Giai đoạn 1 (`0ms → 220ms`):** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`) để mở khóa audio trên iOS; phát SFX **chạm sáp nhẹ** (`lib/sfx.ts`); dấu sáp `olive-wax-seal.webp` hơi lõm xuống `scale(0.92)` rồi bật nhẹ `scale(1.04)`.
  2. **Giai đoạn 2 (`180ms → 520ms`):** Phát SFX **lụa kéo nhẹ**; `silk-ribbon-bow.webp` giãn bung nhẹ (`scaleX(1.14) translate3d(0, 6px, 0)`) và tan `opacity: 1 → 0` cùng dấu sáp.
  3. **Giai đoạn 3 (`420ms → 880ms`):** Phát SFX **giấy sột soạt mở phong bì**; phong bì trượt nhẹ lên/mở nắp (`translate3d(0, -18px, 0) scale(1.03)`) trong khi lớp giấy can bên ngoài bắt đầu mờ dần (`opacity: 1 → 0`).
  4. **Giai đoạn 4 (`680ms → 1150ms`):** Ảnh cưới Hero xuất hiện mượt phía sau lớp giấy (`scale(1.04 → 1)`, `opacity: 0.75 → 1`).
  5. **Giai đoạn 5 (`1050ms → 1350ms`):** Toàn bộ lớp phong bì unmount hẳn (`return null`), mở khóa cuộn, nội dung thiệp fade nhẹ hiện ra, nhạc nền piano nhẹ nhàng fade-in (mặc định không tự phát trước khi khách chạm; có nút bật/tắt nhạc gọn ở góc màn hình).

## Bước 4: Cấu trúc Đúng Thứ Tự 10 Section Chuẩn (Mobile-first 390px)
Khai báo `PHOTO_OVERRIDES` cho `mot-ngay-trong-treo`: `{ hero: true, couple: false, gallery: true }` và đảm bảo họa tiết tuyệt đối không che chữ, không che mặt ảnh cưới và không che số trên lịch.

1. **Section 01 – Ảnh bìa / Hero:**
   - Nhãn trên cùng: `"Thiệp mời tham dự lễ cưới"`.
   - Ảnh cưới lớn tỷ lệ `3:4` bọc viền trắng kiểu ảnh in photobooth + lớp film grain nhẹ; không thêm đoạn giới thiệu dài.
   - Bên dưới ảnh: Tên cô dâu & chú rể (`Cormorant Garamond` `38–46px`, xuất hiện bằng `opacity` + `translateY` nhẹ) và ngày cưới dạng `20 / 03 / 2027`.
2. **Section 02 – Gia đình hai bên:**
   - Đặt `lily-of-the-valley-sprig.webp` (`w-[62px]`) căn giữa ở đầu section (chuyển động hiện nhẹ `translateY(10px) → 0`, `once: true`).
   - Trình bày 1 cột thoáng trên mobile: **Nhà Trai ở phía trên, Nhà Gái ở phía dưới** (tự tách tên cha mẹ theo `&`, không khung viền cầu kỳ, không hardcode danh xưng).
3. **Section 03 – Thời gian và Địa điểm (Đa lễ):**
   - Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hiển thị đầy đủ 1..N sự kiện (Lễ Vu Quy, Lễ Thành Hôn, Tiệc cưới...), **tuyệt đối không hardcode `events[0]`**.
   - Mỗi sự kiện là 1 tấm thiệp nhỏ nền trắng sữa `#EFEBE2` viền mảnh `1px solid #C9B99F/60`, hiển thị tên lễ, thời gian, ngày, địa chỉ và nút **`Xem bản đồ`** (Google Maps) riêng biệt.
4. **Section 04 – Chuyện Chúng Mình (`loveStory` – Độc quyền gói Standard):**
   - Tôn trọng công tắc `showLoveStory` trong Dashboard và dữ liệu tách biệt hoàn toàn với lịch trình tiệc (`schedule`).
   - Đầu section điểm `white-tulip-olive.webp` (`w-[58px]`) và đường kẻ mảnh champagne.
   - Thiết kế kiểu trang tạp chí ảnh gồm các chương (mặc định 3 chương: `01 – Ngày đầu gặp gỡ`, `02 – Những ngày bên nhau`, `03 – Lời hẹn trăm năm`, ưu tiên dữ liệu khách nhập): số chương serif lớn `01`, `02`, `03`, ảnh tỷ lệ `4:5` viền trắng in giấy xếp xen kẽ trái/phải, lót nhẹ `torn-paper-scrap.webp` (`opacity: 0.75`) phía sau mốc thời gian/tiêu đề ngắn; từng chương hiện dần khi cuộn (`fade + translateY`, `once: true`), không dùng timeline nhiều icon.
5. **Section 05 – Trang phục (Dress Code):**
   - Hiển thị 4–5 chấm màu tròn kích thước `32–36px` lấy động theo lựa chọn của cô dâu chú rể (**không** in mã hex, **không** hardcode tên màu bên dưới).
   - Kèm 1 dòng ngắn: *"Rất mong bạn lựa chọn trang phục với những gam màu nhẹ nhàng."*
6. **Section 06 – Lịch tháng và Đếm ngược:**
   - Lịch tháng tối giản đầy đủ thứ và ngày (hỗ trợ chuyển tháng nếu các lễ trải qua 2 tháng). Tự động khoanh tròn **tất cả ngày có lễ** trong `visibleEvents`, trong đó ngày lễ chính được nhấn mạnh hơn bằng vòng tròn nền mềm hoặc nét đậm `#262522`.
   - Bên dưới là đồng hồ đếm ngược (`Ngày · Giờ · Phút · Giây`) an toàn hydration, đổi số mượt không nhấp nháy, không `backdrop-blur`, không phóng to liên tục.
7. **Section 07 – Hộp Quà (3 trạng thái):**
   - Đặt chính giữa `gift-box-closed.webp` (`w-44 h-44`, preload cả 3 file `gift-box-closed.webp`, `gift-box-opening.webp`, `gift-box-opened.webp` với kích thước cố định để chuyển trạng thái không giật).
   - Dùng `useGiftBoxInteraction`: khi chạm, phát SFX **mở hộp quà riêng** → chuyển `opening` → `opened` → delay `~700ms` rồi mở `GiftModal` qua `createPortal` (hiển thị thông tin mừng cưới/tài khoản, có nút đóng rõ ràng).
8. **Section 08 – Xác nhận tham dự (RSVP):**
   - Tiêu đề duy nhất: **`"Xác nhận tham dự"`** (không đoạn mô tả dài bên dưới).
   - Dùng trực tiếp `TemplateRsvpSection` (hoặc style đồng bộ tối giản gạch chân mảnh, không bọc viền trắng dày thừa) gồm: Tên khách mời, Số người tham dự, Tham dự / Không tham dự, Lời nhắn (không bắt buộc). Nút gửi có phản hồi chạm rõ ràng và hiện `olive-wax-seal.webp` khi gửi thành công.
9. **Section 09 – Album ảnh:**
   - 1 ảnh nổi bật tỷ lệ `4:5` phía trên + lưới ảnh 3 cột đồng đều bên dưới (ưu tiên cảm giác ảnh in trên giấy, không khung dày).
   - Chạm mở Lightbox toàn màn hình qua `createPortal`, hỗ trợ vuốt trái/phải mượt và có nút đóng rõ ràng.
10. **Section 10 – Album QR & Kết thiệp:**
    - Mã QR đặt chính giữa kích thước lớn dễ quét, khoảng trắng rộng xung quanh, kèm 1 dòng hướng dẫn ngắn tiếng Việt (nhờ khách quét mã gửi ảnh chụp ngày cưới).
    - Đưa `footer` ra ngoài flex container có `order`: kết thiệp bằng `olive-wax-seal.webp` (`w-11`), dòng thông điệp *"Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau."* và lời cảm ơn ngắn gọn.

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `mot-ngay-trong-treo` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/mot-ngay-trong-treo`.
2. Chụp chính màn bìa phong bì thật ở viewport `360×590` (`deviceScaleFactor: 2`, có đầy đủ tên cặp đôi minh họa + ngày cưới + phong bì ruy-băng dấu sáp, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/mot-ngay-trong-treo/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế ở khung `390px` (với fixture 2 lễ + 3 chương Love Story): xác nhận mở phong bì 5 pha mượt 60fps không kẹt, không chồng nhạc, hiển thị đủ 2 lễ + 2 nút Google Maps, lịch khoanh đủ ngày lễ, hộp quà 3 trạng thái không giật tâm, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.
