# Task: Xây dựng mẫu thiệp cưới gói Standard — "Những Ngày Mình Có Nhau" (`nhung-ngay-minh-co-nhau`)

- **Tên mẫu / Slug:** `Những Ngày Mình Có Nhau` (`nhung-ngay-minh-co-nhau`)
- **Theme / Phong cách:** `Analog Scrapbook · Nhật Ký Ảnh Phim Thủ Công Hàn Quốc`
- **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
- **Danh mục / Bộ lọc:** `minimal` / `vintage` | Màu lọc: `neutral` | `tone: "bright"` | `accentSwatch: "#D7C8B5"`
- **Tinh thần chủ đạo:** *"Chiếc thiệp giống như cuốn nhật ký ghi lại hành trình yêu nhau của hai đứa, và ngày cưới chính là trang tiếp theo mà chúng mình muốn viết cùng nhau."*
- **Thư mục asset nguồn (sau khi giải nén từ `nhung-ngay-minh-co-nhau-assets.zip`):** Copy toàn bộ 10 file `.webp` trong `những ngày mình có nhau/assets/` vào `public/templates/nhung-ngay-minh-co-nhau/` (100% ảnh cưới Cover, Hero, Love Story và Album lấy từ ảnh cô dâu chú rể tự tải lên trong Dashboard, **không** gắn ảnh người mẫu cứng trong bộ asset):
  1. `bg-paper-ivory.webp` — nền giấy cotton sáng Paper Ivory `#F4F0E8` (`720×1280`)
  2. `washi-tape-beige.webp` — dải băng keo washi màu beige xé mép
  3. `washi-tape-pink.webp` — dải băng keo washi hồng phấn nhạt (`#D9B9B3`) xé mép
  4. `paper-note-scrap.webp` — mẩu giấy note kem kraft xé mép thủ công
  5. `paper-clip-vintage.webp` — kẹp giấy kim loại màu đồng nhám vintage
  6. `pressed-daisy-olive.webp` — hoa cúc trắng nhỏ ép khô kèm lá olive mảnh
  7. `vintage-ticket-blank.webp` — phôi vé giấy vintage trống không chữ có răng cưa hai đầu
  8. `gift-box-closed.webp` — hộp quà giấy kraft buộc dây cotton trạng thái đóng (`400×400`, căn tâm chuẩn)
  9. `gift-box-opening.webp` — hộp quà kraft dây bung nắp hé mở (`400×400`, căn tâm chuẩn)
  10. `gift-box-opened.webp` — hộp quà kraft mở hoàn toàn lộ giấy lụa & thiệp cảm ơn trống (`400×400`, căn tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn kỹ thuật & UX**:
   - Mobile-first `390px` (tối ưu Zalo trên iPhone/Android; mở rộng gọn trên desktop mà không vỡ bố cục).
   - Toàn bộ animation chạy **thuần GPU (`transform`, `opacity`)**, mục tiêu 60fps, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`**, **KHÔNG** dùng parallax mạnh, animation lật trang nặng gây giật hay animation chạy liên tục khi cuộn.
   - Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   - Tuyệt đối **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`), không biến thiệp thành bảng Pinterest lộn xộn, không đặt hoa/sticker/giấy che mặt ảnh cưới hay che chữ/số ngày, không làm mất sự trang trọng ở mục Gia đình & Nghi lễ.
   - Văn phong **100% tiếng Việt tự nhiên, ấm áp, trang nhã** — tránh từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không dùng tiếng Anh trang trí thừa.
   - Toàn bộ nội dung cá nhân (tên cặp đôi, ảnh bìa, ảnh Hero, ảnh Love Story, ảnh Album, ngày cưới, gia đình, đa lễ, Dress Code, Hộp quà, QR, RSVP) phải lấy **100% dữ liệu động** từ props để khách tự chỉnh mà không đụng code.

## Bước 2: Bảng màu, Chất liệu Thủ Công & 3 Nhóm Font Tiếng Việt
- **Bảng màu sáng sạch kiểu Vintage Hàn Quốc (không ngả vàng đậm):**
  - Paper Ivory (Nền giấy chính): `#F4F0E8` (phủ nhẹ `bg-paper-ivory.webp` opacity `0.26`)
  - Warm White (Nền phụ / viền Polaroid): `#FAF9F5`
  - Kraft Beige (Giấy kraft): `#D7C8B5`
  - Dusty Brown (Ghi chú & chi tiết phụ): `#A28E7A`
  - Muted Sage (Nhấn xanh thực vật): `#9BA391`
  - Soft Charcoal (Chữ chính): `#35332F`
  - Washed Pink (Điểm nhấn hồng nhạt): `#D9B9B3`
- **Khung ảnh & họa tiết CSS/SVG linh hoạt (để thay ảnh khách tự động không cần sửa asset):**
  - *Khung Polaroid dọc/ngang:* nền `#FAF9F5`, viền trên/trái/phải `10px`, viền đáy `38px` (để ghi tên/ngày tháng), bóng giấy siêu nhẹ `shadow-[0_4px_16px_rgba(53,51,47,0.08)]`.
  - *Khung ảnh film 35mm:* viền mảnh + dải lỗ film tinh tế hoặc dấu ngày tháng kiểu máy film (`font-mono` mờ).
  - *Nét vẽ tay (trái tim nhỏ, vòng tròn lịch, đường gạch chân bút chì):* dùng SVG nét mảnh `#A28E7A` siêu nhẹ hỗ trợ hiệu ứng `stroke-dashoffset`.
- **3 nhóm Font (`subsets: ['latin', 'vietnamese']`):**
  - **Serif — `Cormorant Garamond`** (`400`, `500`, `italic`, hoặc `Playfair Display` / `Lora`): Tên cô dâu chú rể & tiêu đề các section (một vài tiêu đề dùng `italic` nhẹ).
  - **Sans-serif — `Be Vietnam Pro`** (`300`, `400`, `500`): Toàn bộ thông tin gia đình, ngày giờ, địa điểm, lịch cưới, RSVP (rõ nét, dễ đọc trên mobile).
  - **Handwriting — `Dancing Script`** (`400`, `500`, đầy đủ dấu tiếng Việt): **CHỈ** dùng cho caption ảnh ngắn, ghi chú nhỏ trên giấy note, ngày tháng kỷ niệm; **tuyệt đối không** dùng cho thông tin quan trọng hay đoạn văn dài.
- **Hiệu ứng chữ (mỗi section chỉ dùng 1 hiệu ứng chủ đạo, không chạy đồng loạt):**
  - *Handwritten Reveal* (cho ghi chú ngắn), *Paper Mask Reveal* (cho tiêu đề section), *Fade-up `10px`* (cho nội dung).

## Bước 3: Bìa Scrapbook & Nghi Thức Lật Trang 4 Pha (`0ms → 1200ms`)
- **Bố cục bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  - Nền trang giấy `#F4F0E8` phủ `bg-paper-ivory.webp` toàn màn hình.
  - Phía trên cùng: `"Thiệp mời tham dự lễ cưới"`.
  - Chính giữa: 1 tấm **ảnh Polaroid lớn** hơi nghiêng nhẹ `-2.5deg` (hiển thị ảnh bìa/ảnh Hero của cô dâu chú rể, `object-cover` không crop mất mặt), dán 1 miếng `washi-tape-beige.webp` ở góc trên, kẹp nhẹ `paper-note-scrap.webp` lệch góc dưới/bên (không che ảnh hay chữ), kèm 1 nét vẽ SVG trái tim nhỏ & dấu ngày tháng kiểu máy film. Viền trắng dày dưới ảnh ghi **Tên cô dâu & Tên chú rể**, phía dưới ảnh là **Ngày cưới**.
  - Cuối màn hình: dòng mời chạm `"Mở cuốn nhật ký của chúng mình"`.
- **Trình tự 4 pha mở thiệp (KHÔNG kéo ruy-băng, KHÔNG tháo dấu sáp; đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Pha 1 – Trang giấy xuất hiện (`0–250ms` lúc tải trang):** Nền giấy ivory hiện ra, tấm Polaroid fade-in êm kèm bóng giấy nhẹ, washi tape & giấy note hiện nối tiếp.
  2. **Pha 2 – Chạm vào ảnh / dòng mở (`250–500ms`):** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`); phát SFX **tiếng giấy chạm & màn trập máy ảnh film nhẹ** (`lib/sfx.ts`); tấm Polaroid nghiêng về thẳng `rotate(0deg)` + nâng nhẹ `translate3d(0, -6px, 0) scale(1.02)`, tên ở viền ảnh sáng rõ hơn.
  3. **Pha 3 – Lật trang (`500–850ms`):** Phát SFX **tiếng lật trang giấy mỏng**; toàn bộ trang scrapbook lật êm sang trái bằng CSS 3D thuần GPU (`perspective(1200px) rotateY(-28deg) translate3d(-18%, 0, 0)` + `opacity: 1 → 0`), để lộ trang Hero phía sau.
  4. **Pha 4 – Trang mới (`850–1200ms`):** Unmount hẳn lớp bìa (`return null`), mở khóa cuộn, Hero hiện ra, tên cặp đôi chạy `fade-up`, nhạc nền **piano acoustic / guitar fingerstyle nhẹ** fade-in (có nút bật/tắt nhạc riêng, mặc định không phát trước khi khách tương tác).

## Bước 4: Cấu trúc Đúng Thứ Tự 10 Section Chuẩn & 4 Micro-interactions
Khai báo `PHOTO_OVERRIDES` cho `nhung-ngay-minh-co-nhau`: `{ hero: true, couple: false, gallery: true }`.

1. **Section 01 – Hero (Trang Scrapbook hoàn chỉnh):**
   - Eyebrow `"Thiệp mời tham dự lễ cưới"`, ảnh cưới lớn `4:5` đặt trong khung Polaroid gắn 1 miếng `washi-tape-beige.webp` nhỏ ở góc trên, tên cô dâu chú rể bằng Serif phía dưới, ngày cưới bằng Sans-serif.
   - *Tương tác 01 (Chạm ảnh Polaroid):* Chạm vào ảnh Polaroid → ảnh nghiêng nhẹ & nâng lên khỏi nền giấy, lật hoặc hé lộ 1 dòng ghi chú kỷ niệm nhỏ của cặp đôi ở mặt sau/chân ảnh.
2. **Section 02 – Gia đình hai bên (Trang trọng):**
   - **KHÔNG** dùng sticker hay ảnh Polaroid để giữ sự trang trọng tuyệt đối.
   - Chia 2 khu vực rõ ràng: **Nhà Trai** (họ tên cha mẹ, tên chú rể) ở trên và **Nhà Gái** (họ tên cha mẹ, tên cô dâu) ở dưới (tự tách tên cha mẹ theo `&`), điểm 1 đường kẻ mảnh `#D7C8B5` và 1 chi tiết `pressed-daisy-olive.webp` nhỏ thanh nhã ở đầu mục.
3. **Section 03 – Thời gian và Địa điểm (Đa lễ kiểu Ticket Stub):**
   - Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hỗ trợ đầy đủ 1..N sự kiện (Lễ Vu Quy, Lễ Thành Hôn, Tiệc cưới...), **không hardcode `events[0]`**.
   - Mỗi sự kiện thiết kế như 1 **tấm vé mời nhỏ** (lót tinh tế `vintage-ticket-blank.webp` hoặc card giấy kem có đường xé nét đứt `border-dashed border-[#D7C8B5]`): tên sự kiện, thời gian, địa điểm, địa chỉ đầy đủ và nút **`Xem bản đồ`** (Google Maps) riêng biệt.
4. **Section 04 – Chuyện Chúng Mình (`loveStory` – Độc quyền gói Standard):**
   - Tôn trọng công tắc `showLoveStory` và dữ liệu tách biệt hoàn toàn với lịch trình tiệc.
   - Thiết kế như **cuốn nhật ký tình yêu gồm 4 cột mốc** (mặc định: `01 – Lần đầu gặp nhau`, `02 – Ngày chúng mình bắt đầu`, `03 – Những chuyến đi`, `04 – Lời hẹn`, ưu tiên dữ liệu khách nhập): bố cục bất đối xứng ảnh lệch trái/phải xen kẽ `paper-note-scrap.webp`, `washi-tape-pink.webp` và `paper-clip-vintage.webp`; từng ảnh xuất hiện nhẹ nhàng khi cuộn như vừa được dán vào trang giấy.
   - *Tương tác 02 (Chạm cột mốc Love Story):* Chạm vào từng cột mốc → mẩu giấy note mở rộng/hiện rõ lời kỷ niệm và làm nổi nhẹ bức ảnh tương ứng kèm tiếng chạm giấy êm.
5. **Section 05 – Dress Code (Bảng màu Scrapbook):**
   - Đặt các chấm màu tròn lấy động từ dữ liệu cô dâu chú rể (gợi ý mặc định: trắng/kem/beige/nâu/sage khi trống) lên trên 1 dải giấy nhỏ gọn (không card lớn), **tuyệt đối không hardcode tên màu hay mã hex** trên giao diện.
6. **Section 06 – Lịch tháng và Đếm ngược:**
   - Lịch tháng trình bày như **tờ lịch dán vào scrapbook** (gắn 1 miếng `washi-tape-beige.webp` nhỏ ở đỉnh trên), tiêu đề tháng bằng Serif lớn, các ngày căn đều gọn; đánh dấu **tất cả ngày có lễ**, riêng ngày cưới chính có 1 **vòng tròn nét vẽ tay SVG** nhẹ bao quanh (**không** che số ngày).
   - Bên dưới là đồng hồ đếm ngược (`Ngày · Giờ · Phút · Giây`) chữ số Serif lớn, an toàn hydration, chuyển số mượt không nhấp nháy, không `backdrop-blur`.
7. **Section 07 – Hộp Quà (3 trạng thái – Giấy Kraft & Dây Cotton):**
   - Đặt chính giữa `gift-box-closed.webp` (`w-44 h-44`, preload cả 3 file `gift-box-closed.webp`, `gift-box-opening.webp`, `gift-box-opened.webp` cố định kích thước để chuyển trạng thái không giật tâm).
   - *Tương tác 03 (Hộp quà handmade):* Dùng `useGiftBoxInteraction` → chạm vào phát SFX **tiếng giấy kraft & dây cotton bung** → `closed` → `opening` → `opened` → delay `~700ms` mở `GiftModal` qua `createPortal` (có nút đóng rõ ràng).
8. **Section 08 – Xác nhận tham dự (RSVP):**
   - Tiêu đề duy nhất: **`"Xác nhận tham dự"`** (không đoạn mô tả dài).
   - Form tối giản với đường gạch chân mảnh (`Họ và tên`, `Số lượng người tham dự`, `Có / Không tham dự`, `Lời nhắn gửi cô dâu chú rể`); nút gửi thiết kế kiểu **nhãn giấy / mẩu note nhỏ**, hiện lời cảm ơn ngắn sau khi gửi thành công.
9. **Section 09 – Album ảnh (Photobook Nhật Ký):**
   - Bố cục photobook tự nhiên: ảnh lớn xen kẽ ảnh nhỏ (kết hợp khung Polaroid & khung film 35mm, một vài ảnh có caption chữ viết tay / ngày tháng phía dưới, lazy-load toàn bộ ảnh, **không** dán sticker hay giấy che khuôn mặt).
   - *Tương tác 04 (Album Lightbox):* Chạm ảnh mở Lightbox toàn màn hình qua `createPortal`, hiệu ứng fade nhẹ, vuốt trái/phải mượt, có nút đóng rõ ràng.
10. **Section 10 – Album QR & Trang Cuối Nhật Ký:**
    - Mã QR đặt chính giữa trên tấm giấy trắng `#FAF9F5` khung viền mảnh (có thể gắn 1 kẹp giấy `paper-clip-vintage.webp` nhỏ ở mép trên khung ảnh nhỏ phía trên QR), kèm dòng hướng dẫn tiếng Việt ngắn gọn.
    - Đưa `footer` ra ngoài flex container có `order`: lời cảm ơn ngắn cùng câu kết *"Chiếc thiệp giống như cuốn nhật ký nhỏ — cảm ơn bạn đã cùng chúng mình viết tiếp trang đẹp nhất này."*

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `nhung-ngay-minh-co-nhau` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/nhung-ngay-minh-co-nhau`.
2. Chụp chính bìa trang scrapbook Polaroid ở viewport `360×590` (`deviceScaleFactor: 2`, đầy đủ tên cặp đôi + ngày cưới + ảnh demo hệ thống, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/nhung-ngay-minh-co-nhau/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế ở khung `390px` (với fixture 2 lễ + 4 cột mốc Love Story): xác nhận lật trang scrapbook 4 pha mượt 60fps không kẹt, không `backdrop-blur`, không chồng nhạc, đủ 2 lễ ticket stub + 2 nút Maps, lịch đánh dấu đủ ngày lễ, hộp quà kraft 3 trạng thái không giật tâm, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.
