# Task: Xây dựng mẫu thiệp cưới gói Standard — "Mùa Thương" (`mua-thuong`)

- **Tên mẫu / Slug:** `Mùa Thương` (`mua-thuong`)
- **Concept / Phong cách:** `Rural Analog Scrapbook × Countryside Keepsake × Rustic Memory Collage`
- **Phân khúc gói:** `pro` (hiển thị trên UI là **`Standard` — 159.000đ**, mở khóa đầy đủ `loveStory` và VietQR trong `GiftModal`)
- **Danh mục / Bộ lọc:** `vintage` / `rustic` | Màu lọc: `earth` / `neutral` | `tone: "warm"` | `accentSwatch: "#B36A5E"`
- **Định vị khác biệt bắt buộc:** KHÔNG K-Minimalist, KHÔNG Magazine/Editorial, KHÔNG Archive/Museum Scrapbook, và KHÔNG lặp lại công thức chỉ có giấy kraft + Polaroid. Đây là **bức collage ký ức đồng quê đa chất liệu** (vải linen thô, vải cotton caro xơ mép, ren cotton móc, bưu thiếp cổ, giấy xé ngả màu, bông lúa chín/oải hương ép khô, kẹp gỗ mini, tem khắc gỗ và túi quà giấy kraft buộc dây gai). Mỗi trang có bản sắc riêng như bưu thiếp, trang album cũ, giấy gói quà hoặc tờ lịch xé.
- **Thư mục asset nguồn (sau khi giải nén từ `mua-thuong-assets.zip`):** Copy toàn bộ 12 file `.webp` trong `mùa thương/assets/` vào `public/templates/mua-thuong/` (100% ảnh cưới lấy từ ảnh cô dâu chú rể tự tải lên trong Dashboard, **không** gắn ảnh người mẫu cứng trong gói asset):
  1. `bg-linen-paper.webp` — nền vải linen thô màu kem yến mạch (`720×1280`)
  2. `fabric-gingham-patch.webp` — mảnh vải cotton caro đỏ gạch – be xơ mép
  3. `cotton-lace-trim.webp` — dải ren cotton móc kem vintage (đã tách trong suốt các lỗ ren)
  4. `vintage-postcard-blank.webp` — phôi bưu thiếp đồng quê cổ trống chữ
  5. `torn-newsprint-scrap.webp` — mảnh giấy ngả màu xé mép thô có nếp gấp
  6. `washi-tape-gingham.webp` — dải băng keo washi caro xanh lá úa & vàng lúa
  7. `pressed-wheat-lavender.webp` — bó bông lúa chín, oải hương khô & lá bạch đàn buộc dây gai
  8. `mini-wooden-clothespin.webp` — kẹp gỗ mini mộc mạc
  9. `rural-postage-stamp.webp` — tem đồng quê màu đỏ gạch phai hình bông lúa & hoa dại (không chữ)
  10. `gift-pouch-closed.webp` — túi quà giấy kraft buộc dây gai, dấu sáp đỏ gạch & bông lúa (`400×400`, khóa tâm chuẩn)
  11. `gift-pouch-opening.webp` — túi quà dây bung, mép túi mở nhẹ lộ mép thiệp (`400×400`, khóa tâm chuẩn)
  12. `gift-pouch-opened.webp` — túi quà mở hoàn toàn lộ thiệp trắng kem & nhánh lúa (`400×400`, khóa tâm chuẩn)

## Bước 1: Đọc tài liệu bắt buộc (KHÔNG BỎ QUA)
1. Đọc toàn bộ `card_exp.md`, `AGENTS.md` (hoặc `AGENT.md`), `config/template-sections.ts`, `lib/wedding-types.ts`, và `lib/sfx.ts`.
2. Tuân thủ **100% quy chuẩn kỹ thuật & UX Mobile-first (`390px`, Zalo iOS/Android)**:
   - Animation chạy **thuần GPU (`transform`, `opacity`)** đạt 60fps, tôn trọng `prefers-reduced-motion`, **KHÔNG dùng `backdrop-blur`**, hiệu ứng kính mờ, gradient hiện đại, ánh sáng neon hay hiệu ứng 3D phức tạp.
   - Chỉ tạo chuyển động cho các thành phần tương tác chính (mở hộp kỷ vật bìa, túi quà 3 trạng thái, Lightbox); hoa ép khô, tem thư, ren và mảnh vải giữ vai trò **collage tĩnh** để mượt và không rối mắt.
   - Không dùng quá nhiều bóng đổ nặng khiến collage trông như card UI nổi công nghiệp; kiểm soát thứ tự `z-index` chặt để vật liệu không bao giờ che chữ, che số ngày trên lịch hay che mặt ảnh cưới.
   - Khóa container khi `!coverGone`, ẩn ruột thiệp đúng chuẩn chống trôi bìa, dùng `createPortal` cho Lightbox và `GiftModal`.
   - Tuyệt đối **KHÔNG** dùng icon ngôi sao/sparkle (`Star`, `Sparkles`, `✨`), không dùng từ bề trên (`"gia tộc"`, `"đại diện gia tộc"`, `"thân sinh:"`, `"sự kiện trọng đại"`), không thêm nhãn tiếng Anh trang trí thừa.
   - Toàn bộ thông tin cá nhân (tên cặp đôi, ngày cưới, ảnh bìa/Hero/Love Story/Album, gia đình, đa lễ, Dress Code, RSVP, túi quà, QR) phải lấy **100% dữ liệu động** từ props.

## Bước 2: Bảng màu Tự Nhiên, Phối Hợp Chất Liệu & Typography
- **Bảng màu vật liệu tự nhiên đã qua thời gian (không dùng trắng tinh `#FFFFFF` hay đen tuyền `#000000`):**
  - Kem ngà (Giấy cũ): `#F2EAE0`
  - Nâu đất (Gỗ & đất): `#8E6E53`
  - Xanh lá úa (Lá khô): `#7F876B`
  - Vàng lúa (Nắng chiều): `#D6B472`
  - Đỏ gạch phai (Vải nhuộm & sáp): `#B36A5E`
  - Hồng đất (Hoa khô): `#C89B90`
  - Xanh lam bạc (Ảnh phim cũ): `#7D8D96`
  - Nâu sẫm (Mực viết tay chính): `#3A2E25` (chữ phụ `#6B5A4C`)
- **Phối hợp chất liệu có vai trò riêng (không phủ 1 texture duy nhất cho toàn bộ thiệp):**
  - Xen kẽ vùng nền vải linen `bg-linen-paper.webp`, vùng giấy kem cũ `#F2EAE0`, đường chỉ khâu giả `border-dashed border-[#8E6E53]/45`, mảnh vải caro `fabric-gingham-patch.webp` lót sau ảnh, dải ren `cotton-lace-trim.webp` viền mép bưu thiếp, và kẹp gỗ `mini-wooden-clothespin.webp` ghim ảnh.
- **Typography (`subsets: ['latin', 'vietnamese']`):**
  - **Script / Handwriting — `Dancing Script`** (`400`, `500`): Tên cô dâu chú rể, lời nhắn và ghi chú ngắn — **không** dùng cho ngày giờ, địa chỉ hay đoạn văn dài.
  - **Serif cổ điển — `Lora`** (`400`, `500`, `italic`, hoặc `Cormorant Garamond`): Tiêu đề các trang & câu chuyện quan trọng.
  - **Sans-serif dễ đọc — `Be Vietnam Pro`** (`300`, `400`, `500`): Thông tin ngày giờ, địa điểm, gia đình, RSVP và nội dung dài (`>= 14px`, `leading-[1.65]`).
  - Có thể điểm nhẹ **Monospace (`IBM Plex Mono`)** cho 1–2 chi tiết nhỏ kiểu ngày in ảnh/mã bưu điện (không biến toàn bộ thiệp thành giao diện máy đánh chữ).

## Bước 3: Bìa Chiếc Hộp Kỷ Vật & Hiệu Ứng Mở Thiệp (`0ms → 1050ms`)
- **Bố cục bìa (`100dvh` / khóa `h-full overflow-hidden` khi `contained`):**
  - Nền vải linen thô `bg-linen-paper.webp` ấm áp, viền nhẹ dải ren `cotton-lace-trim.webp` ở mép trên hoặc dưới.
  - Bố cục collage bất đối xứng nhưng có điểm nhìn rõ ràng: mảnh vải caro `fabric-gingham-patch.webp` lót nhẹ phía sau 1 tấm ảnh đôi dán lệch của cô dâu chú rể (cố định bằng `washi-tape-gingham.webp`), tên cô dâu chú rể viết tay trên mẩu giấy `torn-newsprint-scrap.webp`, ngày cưới trên nhãn nhỏ kèm `rural-postage-stamp.webp` và bó lúa khô `pressed-wheat-lavender.webp` ở góc thoáng.
  - Nút chạm mộc mạc kiểu nhãn buộc dây `"Mở hộp kỷ vật"`.
- **Hiệu ứng mở thiệp (thuần GPU `transform` + `opacity`, đồng bộ 2 chiều prop `isOpened` qua `parentOpenedRef`):**
  1. **Khi chạm mở:** Gọi `triggerInvitationOpened()` đồng bộ trong `onClick` (từ `useInvitationExperience()`); phát SFX **tiếng dây vải tháo & giấy mở nhẹ** (`lib/sfx.ts`).
  2. **Mở hộp kỷ vật (`0ms → 800ms`):** Dải dây/nhãn mở khẽ tách mờ, lớp bìa hộp kỷ vật trượt êm sang bên hoặc nâng nhẹ (`translate3d(0, -14px, 0) scale(1.03)` + `opacity: 1 → 0`), để lộ tấm thiệp mở đầu bên trong.
  3. **Hoàn tất (`800ms → 1050ms`):** Unmount hẳn bìa (`return null`), mở khóa cuộn, Trang 01 hiện ra mượt, nhạc nền đồng quê acoustic nhẹ nhàng fade-in (có nút bật/tắt nhạc riêng, không tự phát trước tương tác).

## Bước 4: Cấu trúc 10 Phần Collage Đa Chất Liệu (Mỗi phần 1 diện mạo riêng)
Khai báo `PHOTO_OVERRIDES` cho `mua-thuong`: `{ hero: true, couple: false, gallery: true }`.

1. **Phần 01 – Trang mở đầu (Mùa Thương Mình):**
   - Tên cô dâu chú rể viết tay trên mảnh giấy `torn-newsprint-scrap.webp`, 1 bức ảnh đôi dán lệch cố định bằng `washi-tape-gingham.webp` (lót nhẹ góc `fabric-gingham-patch.webp`), ngày cưới trên nhãn giấy nhỏ và 1 câu mời ngắn thân mật.
2. **Phần 02 – Trang gia đình (Bưu thiếp & Thư tay):**
   - Chia **Nhà Trai** và **Nhà Gái** trình bày như **2 tấm bưu thiếp/mẩu thư không giống hệt nhau** (một bên dùng `vintage-postcard-blank.webp` viền nhẹ `cotton-lace-trim.webp`, bên kia dùng giấy kem có đường chỉ khâu giả & `rural-postage-stamp.webp`), tự tách tên cha mẹ theo `&`, chữ sắc nét dễ đọc.
3. **Phần 03 – Trang thời gian và địa điểm (Tờ lịch xé & Bưu thiếp đa lễ):**
   - Dùng `getVisibleEventsForGuest` và `visibleEvents.map(...)` hỗ trợ đầy đủ 1..N nghi lễ/địa điểm, **không hardcode `events[0]`**.
   - Ngày tổ chức nổi bật kiểu **tờ lịch giấy xé**; mỗi địa điểm là 1 tấm bưu thiếp rõ ràng (giờ tổ chức & địa chỉ bằng Sans-serif dễ đọc), điểm nét vẽ tay SVG ghim bản đồ nhỏ và nút mở **Google Maps** riêng biệt, dễ bấm.
4. **Phần 04 – Chuyện chúng mình (`loveStory` – Độc quyền gói Standard: Album Kỷ Niệm Collage):**
   - Tôn trọng công tắc `showLoveStory` và dữ liệu tách biệt hoàn toàn với lịch trình tiệc.
   - Bố cục collage ghép nhiều vật liệu (không timeline cứng nhắc): ảnh film, mảnh vải caro, mẩu giấy xé `torn-newsprint-scrap.webp`, `mini-wooden-clothespin.webp`, `pressed-wheat-lavender.webp`, tem đồng quê `rural-postage-stamp.webp` xen kẽ các mốc thời gian và câu chuyện ngắn của cặp đôi.
5. **Phần 05 – Dress Code:**
   - Tấm giấy ghi chú về màu sắc trang phục: hiển thị màu bằng các **chấm màu tròn hoặc mảnh swatch vải nhỏ** lấy động 100% từ lựa chọn của cô dâu chú rể (**không** hardcode tên màu hay mã màu), điểm nhẹ 1 nhánh hoa khô hoặc nét vẽ quần áo nhỏ.
6. **Phần 06 – Lịch cưới và Countdown:**
   - Lịch tháng thiết kế như **trang lịch giấy cũ** (dễ đọc, không họa tiết che số ngày), đánh dấu **tất cả ngày diễn ra nghi lễ** bằng trái tim/hoa vẽ tay nhỏ.
   - Bên dưới là đếm ngược tính theo ngày cưới thực tế, an toàn hydration; **khi đã qua ngày cưới thì chuyển sang trạng thái phù hợp (*"Chúng mình đã về chung một nhà"*) thay vì hiện số âm**.
7. **Phần 07 – Túi quà giấy kraft buộc dây (3 trạng thái):**
   - Đặt chính giữa `gift-pouch-closed.webp` (`w-48 h-48`, preload cả 3 file `gift-pouch-closed.webp`, `gift-pouch-opening.webp`, `gift-pouch-opened.webp` cố định kích thước — đã khóa đồng nhất khung tọa độ `400×400` để túi giấy đứng yên khi dây bung & thiệp mở ra).
   - Dùng `useGiftBoxInteraction`: chạm vào phát SFX **tiếng mở dây gai & túi giấy nhẹ** → `closed` → `opening` → `opened` → delay `~700ms` mở `GiftModal` qua `createPortal` (thông tin chuyển khoản & VietQR, có nút đóng rõ ràng).
8. **Phần 08 – Xác nhận tham dự (RSVP):**
   - Tiêu đề chỉ dùng đúng cụm từ: **`"Xác nhận tham dự"`**.
   - Thiết kế như **tấm giấy hồi đáp** gửi lại (viền chỉ khâu giả mảnh, thao tác nhanh trên 390px): tên khách, số người đi cùng, tham dự / không tham dự, lời nhắn; có trạng thái loading, báo lỗi và gửi thành công rõ ràng.
9. **Phần 09 – Album ảnh:**
   - Trình bày như những tấm ảnh in đặt trên bàn/dán vào album: kết hợp ảnh viền trắng, ảnh film, photobooth và ảnh không viền với nhịp kích thước/góc xoay tự nhiên, kẹp điểm 1 `mini-wooden-clothespin.webp` ở góc thoáng (lazy-load toàn bộ ảnh, không che mặt).
   - Chạm ảnh mở Lightbox toàn màn hình qua `createPortal`, hỗ trợ chuyển ảnh/vuốt trái phải mượt và nút đóng dễ bấm.
10. **Phần 10 – Album QR (Trang cuối cuốn album):**
    - Đặt mã QR trên nền sáng sạch độ tương phản cao (**không** đặt texture/họa tiết đè sau QR làm khó quét), trang trí thoáng xung quanh bằng `rural-postage-stamp.webp` và `pressed-wheat-lavender.webp`, kèm lời mời khách quét mã xem & chia sẻ ảnh + đường dẫn album.
    - Đưa `footer` ra ngoài flex container có `order`: lời cảm ơn mộc mạc khép lại hộp kỷ vật **Mùa Thương**.

## Bước 5: Đăng ký Template, Cover Catalog & Kiểm thử Production
1. Đăng ký `mua-thuong` đầy đủ trong registry template, `config/template-sections.ts`, danh mục gói `Standard` (`pro`), và trang preview `/mau/mua-thuong`.
2. Chụp chính bìa hộp kỷ vật collage ở viewport `360×590` (`deviceScaleFactor: 2`, đủ tên viết tay + ảnh demo hệ thống + vải/ren/hoa khô, **ẩn huy hiệu Next.js Dev Tools**) lưu thành `public/templates/mua-thuong/cover.webp` (< 60KB).
3. Chạy `npx tsc --noEmit` và `npm run build` — đảm bảo **0 lỗi**.
4. Kiểm thử thực tế ở khung `390px` (với fixture 2 lễ + nhiều mốc Love Story): xác nhận mở bìa mượt 60fps không kẹt, không `backdrop-blur`, không chồng nhạc, đủ 2 lễ + 2 nút Google Maps, lịch đánh dấu đủ ngày lễ & không hiện số âm sau ngày cưới, túi quà kraft 3 trạng thái không giật khung, QR sắc nét dễ quét, và báo cáo ngắn gọn các file đã tạo/sửa cùng kết quả build.
