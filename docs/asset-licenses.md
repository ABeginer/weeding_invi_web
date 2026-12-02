# Asset License & Copyright Inventory (`public/`)

> Tài liệu kiểm kê nguồn gốc, dung lượng và trạng thái bản quyền cho toàn bộ tài nguyên tĩnh trước khi triển khai quảng cáo trả phí (Meta Ads / TikTok Ads / Google Ads) trên Inviwedd.

---

## 1. Tổng quan kiểm kê thực tế

| Thư mục | Số tệp | Thư mục con / Nhóm | Tổng dung lượng | Định dạng | Trạng thái bản quyền |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `public/templates/` | 551 | 51 thư mục mẫu | 16.46 MB | 546 `.webp`, 4 `.svg`, 1 `.md` | `Verified` (tài nguyên họa tiết / khung bìa nội bộ của nền tảng) |
| `public/demo/` | 335 | 46 bộ ảnh demo | 23.26 MB | 335 `.webp` | `Studio-Demo-Replace-Before-Ads` |
| `public/media/` | 13 | 12 `.mp3` + 1 `.wav` | 44.80 MB | `.mp3`, `.wav` | `Public/Bundled-Replace-With-Licensed` (kiểm tra license thương mại từng track) |
| `public/sfx/` | 12 | 12 tệp hiệu ứng mở bìa/quà | 0.19 MB | 12 `.mp3` | `Verified` (hiệu ứng âm thanh ngắn tự tạo / Foley tương tác) |
| `public/images/` | 3 | 3 tệp hệ thống | 0.04 MB | 2 `.png`, 1 `.webp` | `Verified` (`gift-qr.png`, `og-cover.png`, `olive-wax-seal.webp`) |

---

## 2. Chi tiết & Hành động trước khi chạy Ads (`Paid Media Checklist`)

### A. Ảnh Demo Cặp Đôi (`public/demo/*`) — `Studio-Demo-Replace-Before-Ads`
- **Hiện trạng:** 335 ảnh `.webp` chia thành 46 thư mục mẫu (ví dụ `public/demo/anh-dao-phan-tuyet/01_hero.webp`, `02_groom.webp`, `03_bride.webp`, `04_album_1.webp`…), phục vụ hiển thị demo trên Landing, Catalog và trang tạo thiệp.
- **Rủi ro khi chạy Ads:** Ảnh sưu tầm/mô phỏng khuôn mặt mẫu trên các màn demo nếu đưa trực tiếp vào video/creative chạy quảng cáo trả phí có thể phát sinh khiếu nại hình ảnh cá nhân hoặc gỡ tài khoản quảng cáo.
- **Hành động bắt buộc trước Paid Ads:**
  1. Thay thế ảnh cặp đôi trên các mẫu flagship (`Basic`, `Standard`, `Pro` nổi bật trên Coverflow) bằng ảnh có **Model Release** hoặc hợp đồng hợp tác **Wedding Studio tại Việt Nam** (ghi rõ quyền dùng demo & quảng cáo).
  2. Lưu trữ biên nhận/giấy phép sử dụng hình ảnh theo từng thư mục `public/demo/<id>/` trong kho lưu trữ nội bộ.

### B. Nhạc Nền Mặc Định (`public/media/*.mp3`) — `Public/Bundled-Replace-With-Licensed`
- **Danh sách tệp nhạc nền đang tham chiếu bởi `templates/registry.ts` (đã xác minh qua `node scripts/check-music.mjs`):**
  - `/media/audio-1.mp3`, `/media/audio-2.mp3`, `/media/audio-3.mp3`, `/media/audio-4.mp3`
  - `/media/co-dien.mp3`, `/media/moonlight.mp3`, `/media/prio2.mp3`, `/media/priority1.mp3`
  - `/media/san-vuon.mp3`, `/media/truyen-thuyet-nguoi-va-rong.mp3`, `/media/wedding.mp3`, `/media/well-be-okay.mp3`
  - Hiệu ứng mẫu cũ: `/media/open-card.wav`
- **Rủi ro khi chạy Ads:** Các nền tảng mạng xã hội (TikTok, Facebook Reels, YouTube) quét Content ID tự động theo fingerprint âm thanh; nếu track không có giấy phép thương mại (hoặc giấy phép CC0/Royalty-Free có chứng từ) thì video quảng cáo quay màn hình thiệp có thể bị tắt tiếng hoặc đánh dấu bản quyền.
- **Hành động bắt buộc trước Paid Ads:**
  1. Gắn kèm file license PDF / URL cấp phép (ví dụ Pixabay License / Artlist / Epidemic Sound / Archive CC0 hoặc track đặt riêng) cho từng tệp `.mp3` trong bảng nội bộ.
  2. Không sử dụng nhạc có lời thương mại chưa cấp phép trong bất kỳ video quảng cáo hoặc demo công khai nào; ưu tiên khách tự tải MP3 riêng ở gói Standard / Pro cho mục đích riêng tư.

### C. Họa tiết, Khung & Hiệu ứng (`public/templates/`, `public/sfx/`, `public/images/`) — `Verified`
- Toàn bộ 546 `.webp` và 4 `.svg` trong `public/templates/` là asset đồ họa tối ưu cho nền tảng (khung bìa, tem, họa tiết hoa văn, thumbnail `cover-sm.webp`).
- 12 tệp SFX trong `public/sfx/` (`gift-box.mp3`, `gift-briefcase.mp3`, `gift-envelope.mp3`, `gift-pouch.mp3`, `gift-tin-vhs.mp3`, `open-crystal.mp3`, `open-envelope.mp3`, `open-mahjong.mp3`, `open-royal.mp3`, `open-silk.mp3`, `open-ticket-tear.mp3`, `open-vhs-shutter.mp3`) là âm thanh tương tác UI ngắn.
- Tiếp tục kiểm tra tối ưu dung lượng `.webp` định kỳ bằng `node scripts/audit-webp.mjs` và tính toàn vẹn đường dẫn nhạc bằng `node scripts/check-music.mjs`.
