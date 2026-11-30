# Xây dựng mẫu thiệp cưới gói Standard — "Tinh Khôi Ban Mai" (tinh-khoi-ban-mai)

## 1. Metadata & Asset
- Slug: `tinh-khoi-ban-mai` | Tên: `Tinh Khôi Ban Mai` | Phụ đề: `K-Minimalist Editorial`
- Danh mục: `minimal` (Tối giản) | Gói: `pro` (hiển thị UI là `Standard`, 159.000đ)
- Màu lọc: `neutral`, `tone: "bright"`, `accentSwatch: "#C9B99B"`
- Thư mục asset: `public/templates/tinh-khoi-ban-mai/` gồm 8 file `.webp`:
  `bg-cotton-paper.webp`, `silk-ribbon-seal.webp`, `lily-of-the-valley-sprig.webp`,
  `white-tulip-accent.webp`, `pearl-wax-seal.webp`, `gift-box-closed.webp`,
  `gift-box-opening.webp`, `gift-box-opened.webp`.

## 2. Bảng màu & Typography (100% tiếng Việt)
- Màu: Nền `#FAF9F6` (phủ nhẹ `bg-cotton-paper.webp` opacity 0.25), thẻ phụ `#FFFFFF` viền `1px solid #E6E1D8`, chữ chính `#1E1D1B`, chữ phụ `#7C766E`, nhấn champagne `#C5B69C` & xanh sage `#6E7B68`.
- Font (`subsets: ['latin', 'vietnamese']`): `Cormorant Garamond` (normal + italic) cho tên & tiêu đề, `Be Vietnam Pro` cho nội dung, `Dancing Script` tiết chế cho 1 dòng nhấn nhỏ. Không dùng icon ngôi sao/sparkle.

## 3. Hiệu ứng mở thiệp (Vellum Curtain chuẩn Hàn Quốc)
- Lớp phủ giấy can mờ (`bg-[#FAF9F6]/85 backdrop-blur-md`) để lộ thấp thoáng ảnh Hero bên dưới, chính giữa là dải ruy-băng lụa & dấu sáp ngọc trai `silk-ribbon-seal.webp`, phía trên là ngày cưới (`2027 · 03 · 20`), phía dưới là tên cặp đôi + *"Chạm để mở thiệp"*.
- Khi chạm: gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`) để phát nhạc & SFX ngay; ruy-băng giãn mờ, giấy can tan dần (`opacity: 1 -> 0`) trong `900ms` rồi unmount hẳn (`return null`), mở cuộn & chạy Auto-Scroll.

## 4. Cấu trúc các section (theo chuẩn card_exp.md)
1. **Hero Editorial**: `THE WEDDING DAY` + ngày cưới, ảnh Hero 3:4 rộng thoáng (`overflow-hidden`, không viền đè mặt), tên Cô Dâu & Chú Rể căn giữa thoáng chữ.
2. **Lời mời & Gia đình**: Điểm 1 cành `lily-of-the-valley-sprig.webp` (~72px) phía trên, văn phong nhẹ nhàng (không dùng "gia tộc", "thân sinh:", "bố mẹ:"), Nhà Trai / Nhà Gái 1 cột chuẩn Mobile, 2 cột Desktop.
3. **Chuyện Chúng Mình (`loveStory` — Độc quyền Standard)**: Tôn trọng công tắc `showLoveStory`, tách biệt hoàn toàn với lịch trình tiệc; bố cục Editorial Lookbook đánh số `01`, `02`, `03` dọc đường kẻ mảnh `1px`, điểm nhẹ `white-tulip-accent.webp`.
4. **Lịch Tháng & Đếm Ngược (`NGÀY CHUNG ĐÔI`)**: Lịch tối giản chỉ 2 đường kẻ ngang mảnh trên/dưới, khoanh tròn đen mực (`#1E1D1B`) vào TẤT CẢ ngày có lễ trong `visibleEvents`, kèm 4 ô đếm ngược mảnh.
5. **Thời gian & Địa điểm (Đa lễ)**: Dùng `getVisibleEventsForGuest` và `.map()` hiển thị đầy đủ 1..N lễ (không hardcode `events[0]`), mỗi thẻ có nút Google Maps riêng; Dress Code chỉ hiển thị chấm tròn màu (không mã hex, không tên màu hardcode).
6. **Album ảnh (`KHOẢNH KHẮC`)**: 1 ảnh nổi bật 4:5 phía trên + lưới vuông 3 cột khít (`grid-cols-3 gap-1.5`) bên dưới, chạm mở Lightbox vuốt mượt.
7. **Hộp Quà (`HỘP QUÀ`)**: Căn giữa 3 trạng thái hộp quà cotton trắng ngà dùng `useGiftBoxInteraction` (delay `700ms` + SFX trước khi mở `GiftModal`).
8. **Xác nhận tham dự (`XÁC NHẬN THAM DỰ`) & Kết thiệp**: Form gạch chân mảnh tối giản, kết thiệp bằng `pearl-wax-seal.webp` + lời cảm ơn.

## 5. QA bắt buộc
Chạy `npx tsc --noEmit`, `npm run build`, kiểm tra `/browser` (Desktop & Mobile 375px với fixture 2 lễ) xác nhận mở giấy can mượt không kẹt, đủ 2 lễ + 2 nút Maps, không chồng nhạc, và chụp `cover.webp` (`360x590 @2x`, không dính badge `N`).