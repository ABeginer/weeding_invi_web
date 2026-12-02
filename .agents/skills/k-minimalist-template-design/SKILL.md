---
name: k-minimalist-template-design
description: >-
  Hệ chuẩn thiết kế và kỹ thuật xây dựng / nâng cấp mẫu thiệp cưới phong cách
  K-Minimalist Hàn Quốc và Scrapbook trên wedding_invi_web. Dùng khi thiết kế mới,
  viết prompt hoặc nghiệm thu thẩm mỹ các mẫu Standard/Pro theo hướng K-Minimalist,
  Editorial, Photobook, Botanical Stationery hoặc Analog Scrapbook.
---

# Chuẩn Thiết Kế & Kỹ Thuật Thiệp K-Minimalist / Scrapbook

## 1. 4 Trụ Cột Bản Sắc (Chống Trùng Khuôn)
Mỗi mẫu Standard (`plan: "pro"`) phải thuộc 1 bản sắc thị giác & cơ chế tương tác riêng biệt:
1. **Editorial / Vellum Salon** (vd: `tinh-khoi-ban-mai`): Giấy can mờ, lụa ngọc trai, bố cục tạp chí, mục lục triển lãm.
2. **Cinematic Photobook** (vd: `phia-sau-anh-nang`): Ảnh tràn khung `68dvh`, timeline dọc, khung ảnh `16:10` mở rèm lời tựa.
3. **Botanical Stationery** (vd: `mot-ngay-trong-treo`): Phong bì nơ lụa, bưu thiếp lật 3D có tem & dấu bưu điện, 4-Cut Photobooth, ruy-băng V-notch.
4. **Scrapbook / Paper Craft**:
   - *Museum Archive* (`the-archive-of-us`): Bìa hồ sơ Kraft, dấu mộc burgundy, font monospace, xé cuống vé, quạt màu Pantone.
   - *Analog Love Diary* (`nhung-ngay-minh-co-nhau`): Polaroid nghiêng, băng keo Washi hồng phấn/beige, kẹp giấy đồng, hoa cúc ép khô, chữ viết tay.
- **Không trùng khuôn ruột giữa các mẫu K-Minimalist:** Phải tạo khác biệt trên cả 4 trục: **(a) Nhiệt độ nền giấy** (trắng phấn lạnh `#F7F7F5` vs kem ấm vs xanh sương), **(b) Kiến trúc Story** (rèm giấy can mờ vs khung 16:10 hé màn vs bưu thiếp lật 3D vs hồ sơ kỷ vật), **(c) Hình thái Lịch & Đếm ngược** (khung viền kép + 1 dòng ngang biên tập vs dải nền tối trọn khổ `bg-[#2A2623]` vs bloc xé có dấu mộc), và **(d) Đệm đỉnh Hero (`pt-14 sm:pt-16`)** để dòng eyebrow đầu trang hiển thị trọn vẹn, không bị cắt nửa chữ ở mép trên `390×844`.

## 2. Triết Lý Baekbaek & Chống Đóng Hộp Web-Card
- Duy trì **~65% khoảng trắng** (`gap-16 sm:gap-20` hoặc `gap-20 sm:gap-24` trên `<main>`).
- **Cấm** nhốt Gia đình, Thời gian, Dress Code, Lịch, 4 ô Đếm ngược và Hộp quà vào chuỗi hộp `border` chữ nhật xếp dọc giống form web. Đặt vật thể trực tiếp lên nền giấy, phân cấp bằng đường kẻ mảnh `1px hairline` và tỷ lệ chữ (`Cormorant Garamond` + `Be Vietnam Pro`).
- **Tương tác thật (Closed → Open / Reveal):** Cấm hiệu ứng "có cũng như không" (nội dung lộ sẵn 100%, bấm chỉ nhích vài px). Mọi tương tác phải có trạng thái đóng → mở rõ rệt.
- Không tô nút quá nặng tay (tránh nền đen đặc `#262522` trên nền giấy pastel/cotton dịu); ưu tiên nút viền mảnh hoặc thẻ giấy.

## 3. Gợi Ý Tương Tác Bản Địa (Thay Chấm Tròn Rập Khuôn) & An Toàn SSR
- **An toàn Hydration & 0% CPU ngoài màn hình:** Khởi tạo `const [inView, setInView] = React.useState(false)` (CẤM check `typeof IntersectionObserver` trong `useState` gây **React Hydration Error `#418`**). Chỉ chạy nhịp animation khi `IntersectionObserver` báo `inView === true`, luôn kiểm tra `useReducedMotion()`, và **tắt vĩnh viễn ngay sau lần chạm đầu tiên** tại khối đó.
- **Cấm chấm tròn `TapBeacon` rập khuôn trong ruột thiệp:** Không dùng chung chấm tròn `8px` nhấp nháy cho *Story, Dresscode, Calendar, Gift*. Phải thiết kế **gợi ý theo đúng chất liệu từng mẫu**:
  - *Vellum / Editorial:* vòng hairline đồng tâm hoặc góc giấy can cong dog-ear (`"Chạm mở giấy can ↗"`).
  - *Photobook:* ngoặc ngắm máy phim (`⌜ Xem lời tựa ⌟`) + nhịp hé màn.
  - *Stationery:* mép thiệp nghiêng nhẹ 3D `rotateY` + góc cong (`"Chạm lật mặt sau đọc thư tay"`).
  - *Museum Archive:* đường răng cưa kèm kéo `Scissors` nhích nhẹ ở cuống vé đầu, nhãn thao tác riêng từng kỷ vật.
  - *Scrapbook:* mũi tên mực/bút chì vẽ tay (`CurvedArrowSvg`), mấu chỉ gai kéo mở, kẹp gỗ đung đưa nhẹ (`rotate: [0, -2.5, 2.2, 0]`).
  - *Lịch ngày cưới:* vòng nét đứt hoặc hairline mảnh ôm ô ngày cưới kèm dòng nhắc động đúng ngày (`"Chạm ngày 20 để đóng dấu..."`).
- **Mỗi khối đa mục chỉ gắn 1 điểm mời chạm động:** Với danh sách lặp (Story, Dresscode), chỉ bật nhịp mời chạm động ở **mốc đầu tiên (`idx === 0 && !hasInteracted`)**; các mốc sau giữ nhãn tĩnh siêu gọn (`"Mở đọc ↓"`, `"Kéo mở ↓"`).
- **Nhắc chạm 3–5 chữ tiếng Việt chỉ thẳng kết quả & Album một lần:** Dùng động từ rõ ràng cho khách phổ thông (`"Chạm lật sau tấm ảnh"`, `"Chạm kéo thư ra"`, `"Chạm ảnh xem lớn"`). Với lưới Album ảnh, chỉ giữ 1 gợi ý mở Lightbox và ẩn vĩnh viễn sau lần bấm mở đầu tiên (`hasOpenedAlbum`).

## 4. Bẫy Kỹ Thuật CSS / iOS WebKit Bắt Buộc Tránh
1. **Thẻ lật 3D (`rotateY(180deg)`) có góc nghiêng trên WebKit:** Cấm đặt `transform: rotate(...)` trên cùng phần tử giữ `perspective` (làm hỏng `backface-visibility` và lật ngược chữ mặt sau). Bắt buộc lồng `perspective` bên trong lớp nghiêng và dùng cross-opacity chuyển mặt tại `90°`.
2. **`clip-path` cắt mất `box-shadow`:** Khi làm dải ruy-băng V-notch hoặc mẩu băng keo Washi màu sáng (như `#F8F7F2`) trên nền kem, bọc thẻ cha dùng `filter: drop-shadow(...)` để bóng bám theo đúng hình cắt.
3. **Chống chạm chữ với nút nổi trên ảnh (`390px`):** Hàng overlay đáy ảnh có tiêu đề trái + nút pill phải bắt buộc dùng `flex items-end justify-between gap-3`, `min-w-0 flex-1 truncate` cho tiêu đề và `shrink-0` cho nút.
4. **Dấu sáp/mộc trên ô ngày cưới lịch tháng:** Khi đã đóng dấu, giữ nền ô sáng dịu (`#EFEBE2`) + chữ đậm và đặt ảnh dấu sáp lệch góc (`-right-3 -top-3 h-6 w-6`) để tuyệt đối không che số ngày.
5. **Chống ló viền trong ngăn kéo / phong bì đóng:** Khi hộp thư/ngăn kéo ở trạng thái đóng (`maxHeight` thu gọn + `overflow-hidden`), phải tính chặt `maxHeight` + khoảng đệm tiêu đề (vd `mb-6`, không để ảnh/chữ bên trong sát mép dưới) để tuyệt đối **không ló 3–4px cạnh ảnh hoặc chóp chữ** bên ngoài miệng phong bì.
6. **Đồng bộ tông màu nắp SVG động với ảnh `envelope-closed.webp`:** Khi dựng nắp tam giác SVG mở 3D đè lên thân ảnh raster đã quét nền giấy kem, phải lấy đúng mã màu ấm của ảnh nền (vd `rgba(245, 243, 236, 0.94)` thay vì trắng lạnh/xanh xám) và **chụp lại `cover.webp` + `cover-sm.webp`** ngay sau khi chỉnh. Khi thêm state tắt gợi ý mới (`hasOpenedGift`, `hasOpenedAlbum`), đặt state trước handler và tránh bọc `useCallback` thừa gây lỗi `react-hooks/preserve-manual-memoization` ở React Compiler.

## 5. Chuẩn Thiết Kế Analog Scrapbook (Chống "Chắp Vá" & Lệch Chất Liệu)
1. **Phá khung 1 cột web căn giữa:** Mỗi mẫu Scrapbook phải có ngôn ngữ dàn trang riêng ở *Gia đình, Địa điểm, Chuyện chúng mình, Lịch/Đếm ngược, Album* (vd: sổ đôi 2 cột, vé đục lỗ có cuống vé dọc, bưu thiếp ngang 2 cột có tem + dấu mộc, xấp Polaroid chuyển tấm, dây phơi ảnh kẹp gỗ) thay vì lặp cùng 1 chuỗi card chữ nhật căn giữa rồi dán sticker PNG lên 4 góc.
2. **Cấm `object-fill` trên phôi giấy/vé/bưu thiếp:** Khi chiều cao nội dung biến thiên, dựng khung vé/bưu thiếp/giấy xé bằng CSS border + `clip-path` / khuyết bán nguyệt kết hợp vân giấy `object-cover opacity-[0.20–0.32]` và bóng tiếp xúc 2 lớp (`0 1px 2px rgba(45,35,25,0.12), 0 8px 18px -6px rgba(45,35,25,0.16)`); chỉ neo băng keo/kẹp gỗ/ghim đúng tại mối nối giữa 2 lớp giấy.
3. **Gáy sổ & lỗ còng lặp đều theo bước cố định:** Cấm dùng `flex justify-between` chia 20 lỗ cho trang dài ~4500px; bắt buộc dùng SVG data-URI `background-repeat: repeat-y` với bước cố định (`36px–46px`) để mật độ lỗ còng/mũi chỉ đều sắc nét ở mọi vị trí cuộn.
4. **Chiều sâu vật lý & đồng bộ Modal:** Mặt trong bìa 3D khi lật (Pha B) bắt buộc phủ vân giấy thật (`backgroundBlendMode: "multiply"` + bóng gập gáy), cấm hình chữ nhật màu phẳng. Các mẫu Scrapbook dùng `<GiftModal tone="scrapbook" />` để giữ tông giấy kem `#F7F1E5` liền mạch. Lớp chữ của thiệp bí mật đặt sau ảnh xếp lệch phải ẩn (`opacity-0`) khi chưa mở để không ló ký tự thừa ở mép ảnh.
5. **An toàn Typography, Crop ảnh & Cân lưới tiếng Việt:**
   - Ảnh cưới/chân dung trong khung crop dùng `object-cover object-[50%_20%]` (hoặc `object-top`) để không cắt đỉnh đầu.
   - Nhãn tiếng Việt có dấu phức tạp (`NGÀY`, `GIỜ`, `PHÚT`, `GIÂY`) dùng font đủ glyph (`Be Vietnam Pro`), tránh `Courier Prime` (bị rơi fallback ở chữ `Ờ`).
   - Không bó hẹp container tên cô dâu chú rể (`w-28`) gây gãy họ tên sang 2 dòng; với lưới Album 2 cột có số ảnh lẻ, căn giữa tấm cuối (`col-span-2 mx-auto`).
