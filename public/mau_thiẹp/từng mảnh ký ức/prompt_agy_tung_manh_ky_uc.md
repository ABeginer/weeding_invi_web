# Task: Xây dựng mẫu thiệp cưới gói Standard — "Từng Mảnh Ký Ức" (`tung-manh-ky-uc`)

- **Tên mẫu / Slug:** `Từng Mảnh Ký Ức` (`tung-manh-ky-uc`)
- **Concept / Phong cách:** `Pure Handmade Scrapbook × Memory Journal × Rustic Vintage` (Cuốn Sổ Tay Ngày Mình Cưới)
- **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
- **Danh mục / Bộ lọc:** `vintage` / `minimal` | Màu lọc: `neutral` | `tone: "bright"` | `accentSwatch: "#B86B5E"`
- **Tinh thần thiết kế cốt lõi:** Mộc mạc, thân mật, ấm áp như một cuốn sổ kỷ niệm thật do cô dâu chú rể tự tay cắt dán. **KHÔNG** làm theo hướng tạp chí editorial, catalogue hay hồ sơ lưu trữ; ưu tiên cảm xúc chân thật (hơi nghiêng có chủ đích, các mảnh giấy chồng nhẹ tạo độ sâu, nút bấm tạo hình như nhãn giấy/mẩu note thay vì UI card công nghiệp bo góc đồng loạt).
- **Thư mục asset nguồn (sau khi giải nén từ `tung-manh-ky-uc-assets.zip`):** Copy toàn bộ 10 file `.webp` trong `từng mảnh ký ức/assets/` vào `public/templates/tung-manh-ky-uc/` (100% ảnh cưới lấy từ ảnh cô dâu chú rể tự tải lên trong Dashboard, **không** kèm ảnh người mẫu cứng trong gói asset):
  1. `bg-cream-notebook.webp` — nền giấy sổ tay kozo kem ấm có vân sợi thật (`720×1280`)
  2. `cover-kraft-journal.webp` — bìa sổ tay thủ công bọc giấy kraft buộc dây gai mảnh bên gáy (trống chữ)
  3. `torn-letter-paper.webp` — mẩu giấy viết thư xé mép bằng tay có nếp gấp nhẹ (trống chữ)
  4. `washi-tape-olive.webp` — băng keo washi xanh olive nhạt xé mép
  5. `washi-tape-terracotta.webp` — băng keo washi hồng đất phai xé mép
  6. `pressed-wildflower-leaf.webp` — hoa dại ép khô vàng bơ & lá olive ép phẳng thật
  7. `brass-pushpin-clip.webp` — kẹp giấy đồng cổ nhỏ kiểu thủ công
  8. `gift-envelope-closed.webp` — phong bì quà handmade giấy kraft dán kín dấu sáp tim đỏ gạch (`400×400`, khóa đáy & tâm chuẩn)
  9. `gift-envelope-opening.webp` — phong bì quà nắp mở nhẹ lộ mép thiệp (`400×400`, khóa đáy & tâm chuẩn)
  10. `gift-envelope-opened.webp` — phong bì quà mở nắp hoàn toàn lộ thiệp trắng kem trượt ra (`400×400`, khóa đáy & tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn kỹ thuật & UX Mobile-first (`390px`, Zalo iOS/Android)**:
   - Animation chạy **thuần GPU (`transform`, `opacity`)** đạt 60fps, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`**, hiệu ứng kính mờ, gradient hiện đại, ánh sáng neon hay ánh sáng lấp lánh/kim tuyến.
   - Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   - Tuyệt đối **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`) theo chuẩn UI dự án (dùng trái tim vẽ tay, bông hoa nhỏ, mũi tên, vòng tròn nét bút).
   - Văn phong **100% tiếng Việt thân mật, chân thành, tự nhiên** — tránh từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không thêm nhãn tiếng Anh trang trí thừa.
   - Không để hoa, washi tape hay mẩu giấy che chữ, che số ngày trên lịch hoặc che khuôn mặt ảnh cưới.
   - Toàn bộ thông tin cá nhân (tên cặp đôi, ngày cưới, ảnh bìa/Hero/Love Story/Album, gia đình, đa lễ, Dress Code, RSVP, phong bì quà, QR) phải lấy **100% dữ liệu động** từ props.

## Bước 2: Bảng màu, Chất liệu Thủ Công & 3 Nhóm Typography
- **Bảng màu bàn làm scrapbook (ấm áp, không rực, không gắt):**
  - Kem giấy cũ (Nền sổ chính): `#F5EFE4` (phủ nhẹ `bg-cream-notebook.webp` opacity `0.32`)
  - Trắng ngà (Mẩu giấy note & viền Polaroid): `#FAF6EE`
  - Nâu kraft (Bìa sổ & phong bì): `#D5C1A5`
  - Be nhạt: `#E7DEC8`
  - Nâu mực viết tay (Chữ chính): `#3E332B` (chữ phụ `#6E5D50`)
  - Điểm xuyết nhẹ: Hồng đất `#CFA296`, Xanh olive nhạt `#8D977C`, Vàng bơ `#E5C77B`, Đỏ gạch phai `#B86B5E`.
- **Chi tiết nét vẽ tay SVG siêu nhẹ (tự vẽ bằng code, nét mực `#6E5D50` / `#B86B5E` hơi không đều tự nhiên):**
  - Trái tim vẽ tay, mũi tên nối kỷ niệm, vòng tròn vẽ tay cho ngày cưới, ghim bản đồ nhỏ, nét vẽ chiếc nơ/áo nhỏ ở mục Dress Code.
- **3 nhóm Font (`subsets: ['latin', 'vietnamese']`):**
  - **Chữ viết tay — `Dancing Script`** (`400`, `500`, đầy đủ dấu tiếng Việt): Tên cô dâu chú rể trên bìa & trang đầu, ghi chú ngắn (`"Tụi mình sắp cưới rồi!"`), lời nhắn kỷ niệm — **tuyệt đối không** dùng cho ngày giờ, địa chỉ, thông tin gia đình hay đoạn văn dài.
  - **Serif mềm — `Lora`** (`400`, `500`, `italic`, hoặc `Cormorant Garamond`): Tiêu đề các trang sổ & câu có cảm xúc.
  - **Sans-serif dễ đọc — `Be Vietnam Pro`** (`300`, `400`, `500`): Toàn bộ thông tin ngày giờ, địa điểm, gia đình, RSVP và nội dung dài (`>= 14px`, `leading-[1.65]`).

## Bước 3: Bìa Cuốn Sổ Kỷ Niệm & Hiệu Ứng Lật Trang Sổ (`0ms → 1000ms`)
- **Bố cục bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  - Nền giấy kem `#F5EFE4` phủ `bg-cream-notebook.webp`.
  - Chính giữa là bìa sổ tay `cover-kraft-journal.webp` (dây gai bên gáy trái). Trên mặt bìa sổ bố trí mộc mạc như tự tay dán:
    - Tên cô dâu & chú rể bằng chữ viết tay mềm mại.
    - 1 tấm **ảnh Polaroid nhỏ** của cặp đôi dán lệch góc (`rotate-[-3deg]`) cố định bằng 1 miếng `washi-tape-olive.webp` nhỏ.
    - 1 mẩu giấy nhỏ `torn-letter-paper.webp` ghi ngày cưới, cố định bằng `washi-tape-terracotta.webp` + 1 nét vẽ tay SVG trái tim/bông hoa nhỏ.
  - Phía dưới bìa sổ: nút chạm kiểu nhãn giấy nhỏ `"Mở cuốn sổ kỷ niệm"`.
- **Hiệu ứng mở thiệp (lật 1 trang giấy thật, thuần GPU, đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Khi chạm mở:** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`); phát SFX **tiếng giấy chạm & lật trang giấy nhẹ** (`lib/sfx.ts`).
  2. **Lật bìa (`0ms → 750ms`):** Trang bìa sổ khẽ nâng nhẹ (`translate3d(0, -4px, 0) scale(1.015)`) rồi lật mềm sang trái (`transform-origin: left center; perspective(1200px) rotateY(-32deg) translate3d(-16%, 0, 0)` + `opacity: 1 → 0`) — không dùng hiệu ứng 3D phức tạp hay ánh sáng lấp lánh.
  3. **Hiện trang đầu (`650ms → 1000ms`):** Unmount hẳn lớp bìa (`return null`), mở khóa cuộn, Trang 01 hiện ra như trang sổ viết tay, nhạc nền mộc mạc (acoustic nhẹ) fade-in; có nút bật/tắt nhạc riêng, không tự phát trước tương tác.

## Bước 4: Cấu trúc 10 Trang Sổ Thủ Công (Mỗi trang 1 bố cục riêng, không lặp 1 khung card)
Khai báo `PHOTO_OVERRIDES` cho `tung-manh-ky-uc`: `{ hero: true, couple: false, gallery: true }`.

1. **Trang 01 – Lời mời:**
   - Tên cô dâu & chú rể nổi bật kiểu chữ viết tay, ngày cưới viết tay gọn bên dưới.
   - 1 bức ảnh đôi của cặp đôi dán hơi lệch (`rotate-[1.5deg]`) bằng 2 góc `washi-tape-olive.webp` / `washi-tape-terracotta.webp`.
   - 1 lời mời ngắn gọn chân thành + mẩu ghi chú nhỏ *"Tụi mình sắp cưới rồi!"* (không nhồi nhét chữ).
2. **Trang 02 – Trang gia đình:**
   - Chia 2 phần **Nhà Trai** và **Nhà Gái** trình bày như **2 mẩu giấy ghi chú `torn-letter-paper.webp` dán vào sổ** (tự tách tên cha mẹ theo `&`, không khung biểu mẫu hành chính cứng nhắc).
   - Điểm nhẹ 1 cành hoa ép khô `pressed-wildflower-leaf.webp` ở góc thoáng (không che chữ) và đường kẻ tay SVG mảnh.
3. **Trang 03 – Thời gian và Địa điểm (Đa lễ, ưu tiên dễ đọc):**
   - Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hỗ trợ đầy đủ 1..N nghi lễ/địa điểm, **không hardcode `events[0]`**.
   - Ngày tổ chức nổi bật trên 1 mảnh giấy riêng; mỗi lễ trình bày như tấm thiệp nhỏ dán vào trang sổ, có thời gian, địa chỉ rõ ràng (Sans-serif sắc nét), hình vẽ tay SVG nhỏ (ghim bản đồ) và nút mở **Google Maps** riêng cho từng địa điểm (kiểu nhãn giấy dễ bấm `>= 44px`).
4. **Trang 04 – Chuyện chúng mình (`loveStory` – Độc quyền gói Standard):**
   - Tôn trọng công tắc `showLoveStory` và dữ liệu tách biệt hoàn toàn với lịch trình tiệc.
   - Trình bày như **nhật ký tình yêu thật** (không phải timeline doanh nghiệp): các ảnh kỷ niệm dán theo trình tự thời gian với kích thước và góc xoay hơi ngẫu nhiên (`-2.5deg` đến `+2deg`), mỗi ảnh có dòng ghi chú viết tay bên dưới, xen kẽ mẩu giấy xé `torn-letter-paper.webp` kể lần đầu gặp nhau, buổi hẹn đầu, chuyến đi đáng nhớ, lời cầu hôn; nối nhẹ giữa các kỷ niệm bằng đường nét đứt/mũi tên vẽ tay SVG.
5. **Trang 05 – Dress Code:**
   - Trình bày như 1 mẩu giấy ghi chú dán vào sổ bằng `washi-tape-olive.webp`, tiêu đề đúng tiếng Việt: **`"Màu sắc tụi mình yêu thích"`**.
   - Các chấm màu tròn nhỏ lấy động 100% từ dữ liệu cô dâu chú rể (**không** hardcode tên màu hay mã hex), điểm thêm 1 nét vẽ tay SVG chiếc nơ/áo nhỏ tinh tế.
6. **Trang 06 – Lịch cưới và Đếm ngược:**
   - Lịch tháng thiết kế như **tờ lịch giấy nhỏ** dán vào trang sổ, đánh dấu **tất cả ngày diễn ra nghi lễ** bằng hình trái tim vẽ tay SVG mảnh (không che số ngày).
   - Dưới lịch là đếm ngược (`Ngày · Giờ · Phút · Giây`) tính theo ngày cưới thực tế, an toàn hydration; **nếu đã qua ngày cưới thì hiển thị lời chúc/trạng thái *"Hành trình mới đã bắt đầu"* thay vì hiện số âm**.
7. **Trang 07 – Phong bì quà handmade (3 trạng thái):**
   - Đặt chính giữa `gift-envelope-closed.webp` (`w-48 h-48`, preload cả 3 file `gift-envelope-closed.webp`, `gift-envelope-opening.webp`, `gift-envelope-opened.webp` kích thước cố định — đã khóa đáy và tâm ngang để nắp mở lên không bị giật).
   - Dùng `useGiftBoxInteraction`: chạm vào phát SFX **tiếng giấy mở phong bì nhẹ** → `closed` (dán kín dấu tim đỏ gạch) → `opening` (nắp hé mở) → `opened` (mở nắp lộ thiệp) → delay `~700ms` mở `GiftModal` qua `createPortal` (thông tin chuyển khoản & VietQR, có nút đóng rõ ràng).
8. **Trang 08 – Xác nhận tham dự (RSVP):**
   - Tiêu đề chỉ dùng đúng cụm từ: **`"Xác nhận tham dự"`**.
   - Trình bày như **mẩu giấy hồi đáp được ghim vào sổ** bằng `brass-pushpin-clip.webp` ở mép trên; form gọn dễ thao tác trên 390px (tên khách, số người đi cùng, tham dự/không tham dự, lời nhắn), có đầy đủ trạng thái loading, báo lỗi và gửi thành công rõ ràng; nút gửi tạo hình như nhãn giấy thủ công.
9. **Trang 09 – Album ảnh:**
   - Trình bày ảnh như những tấm ảnh được dán rải rác có trật tự thị giác trong sổ: kết hợp Polaroid nghiêng nhẹ, ảnh in viền trắng và ảnh không viền (lazy-load toàn bộ ảnh, không che mặt).
   - Nhấn vào ảnh mở Lightbox toàn màn hình qua `createPortal`, hỗ trợ chuyển ảnh/vuốt trái phải mượt và nút đóng dễ bấm.
10. **Trang 10 – Album QR (Trang ghi chú cuối sổ):**
    - Thiết kế như trang ghi chú cuối sổ; đặt mã QR trên nền trắng sạch độ tương phản cao (**không** đặt texture/họa tiết đè sau QR làm khó quét), kèm lời nhắn thân mật mời khách quét mã xem & chia sẻ ảnh + đường dẫn album nếu có.
    - Đưa `footer` ra ngoài flex container có `order`: lời cảm ơn mộc mạc khép lại cuốn sổ kỷ niệm kèm 1 nhành hoa ép khô `pressed-wildflower-leaf.webp` nhỏ.

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `tung-manh-ky-uc` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/tung-manh-ky-uc`.
2. Chụp chính bìa cuốn sổ kraft handmade ở viewport `360×590` (`deviceScaleFactor: 2`, đầy đủ tên viết tay + ảnh Polaroid demo hệ thống + ngày cưới, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/tung-manh-ky-uc/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế ở khung `390px` (với fixture 2 lễ + nhiều mốc Love Story): xác nhận lật bìa sổ mượt 60fps không kẹt, không `backdrop-blur`, không chồng nhạc, đủ 2 lễ + 2 nút Google Maps, lịch đánh dấu đủ ngày lễ & xử lý đúng khi qua ngày cưới, phong bì quà 3 trạng thái không giật khung, QR sắc nét dễ quét, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.
