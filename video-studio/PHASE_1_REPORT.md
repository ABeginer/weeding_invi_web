# Báo Cáo Hoàn Thành Giai Đoạn 1 — Khởi Tạo `video-studio/` Độc Lập

> **Mục tiêu:** Dựng hạ tầng studio làm Facebook Reels ngắn (`16–24s`) bằng **Remotion + Playwright + FFmpeg** trên Windows, tách biệt hoàn toàn khỏi dự án Next.js hiện tại, kèm bài kiểm thử render `3s` và kiểm chứng Safe Zone.

---

## 1. Kiểm tra môi trường Windows

| Công cụ | Phiên bản thực tế | Trạng thái |
| :--- | :--- | :--- |
| Node.js | `v22.23.2` | Sẵn sàng |
| npm | `12.0.2` | Sẵn sàng |
| FFmpeg | `9.1-full_build` | Sẵn sàng |
| FFprobe | `9.1-full_build` | Sẵn sàng |
| Playwright | `1.65.1` | Sẵn sàng |

---

## 2. Cô lập hoàn toàn khỏi dự án Next.js

Không cài bất kỳ package nào của Remotion vào `package.json` gốc của Next.js. Các cấu hình ở thư mục gốc chỉ bổ sung quy tắc loại trừ `video-studio/`:

1. **`.gitignore`**:
   - Bổ sung `video-studio/node_modules`, `video-studio/out`, `video-studio/tmp`.
2. **`tsconfig.json`**:
   - Bổ sung `"video-studio"` vào mảng `exclude`.
3. **`eslint.config.mjs`**:
   - Bổ sung `"video-studio/**"` vào mảng `ignores`.

---

## 3. Cấu trúc thư mục & các tệp đã khởi tạo trong `video-studio/`

```text
video-studio/
├── package.json                       # Dependencies độc lập (remotion, @remotion/cli, transitions, media-utils, google-fonts)
├── tsconfig.json                      # TypeScript strict config riêng cho video-studio
├── remotion.config.ts                 # Cấu hình mặc định: PNG frame input, h264, crf 17, yuv420p, concurrency 2
├── public/
│   ├── bgm/                           # Thư mục chứa nhạc nền
│   └── sfx/
│       └── README.md                  # Quy ước chỉ dùng SFX thật (.wav/.mp3), không tổng hợp nhân tạo bằng FFmpeg
├── src/
│   ├── index.ts                       # Entry point gọi registerRoot(RemotionRoot)
│   ├── Root.tsx                       # Khai báo composition TestSafeZone3s (90 frames, 30fps, 1080×1920)
│   ├── fonts.ts                       # Nạp Google Fonts Be Vietnam Pro & Playfair Display (subset vietnamese + latin)
│   ├── components/
│   │   └── SafeZoneOverlay.tsx        # Khung vùng an toàn Facebook Reels (top>=240, bottom>=420, left>=80, right>=180)
│   ├── compositions/
│   │   └── TestSafeZone3s.tsx         # Composition test 3s tiếng Việt có dấu nằm trọn trong Safe Zone
│   └── props/
│       └── debug-safezone.json        # Input props bật debugSafeZone: true cho remotion still
├── tmp/                               # Thư mục tạm cục bộ (bị ignore trong git)
└── out/
    ├── test-3s.mp4                    # Video test 3s đã render & tối ưu +faststart
    └── test-safezone.png              # Ảnh chụp frame 45 có lớp phủ debug Safe Zone
```

### Chi tiết kỹ thuật chính
- **`SafeZoneOverlay.tsx`**:
  - Hệ quy chiếu chuẩn: `1080×1920`, `30fps`.
  - Vùng an toàn bảo thủ cho Facebook Reels: `top: 240px`, `bottom: 420px`, `left: 80px`, `right: 180px` → vùng nội dung an toàn `820×1260`.
  - Prop `debug?: boolean` (mặc định `false`): chỉ vẽ các dải đỏ mờ và khung viền nét đứt khi `debug={true}`.
- **Lưu ý vận hành trên Windows (đã phát hiện & xử lý trong Phase 1):**
  - Remotion trên Windows có thể gặp lỗi `Permission denied` khi ghi `pre-encode.mp4` vào thư mục Temp hệ thống (`%LOCALAPPDATA%\Temp`). Giải pháp: trỏ `$env:TEMP` và `$env:TMP` sang `video-studio/tmp` trước khi chạy `remotion render`.
  - Đặt `Config.setVideoImageFormat("png")` trong `remotion.config.ts` để đầu ra `libx264` đạt chuẩn `pix_fmt: yuv420p` (thay vì `yuvj420p` khi truyền frame `jpeg`).

---

## 4. Kết quả nghiệm thu bắt buộc

### 4.1. Kiểm tra TypeScript
- **`npx tsc --noEmit` tại root Next.js:** Pass (`0` lỗi).
- **`npx tsc --noEmit` tại `video-studio/`:** Pass (`0` lỗi).

### 4.2. Kiểm tra `ffprobe` trên `video-studio/out/test-3s.mp4`
Video được render bằng `--concurrency=2`, `libx264`, `-crf 17`, `-pix_fmt yuv420p`, và tối ưu `-movflags +faststart`:

```json
{
  "streams": [
    {
      "codec_name": "h264",
      "codec_type": "video",
      "width": 1080,
      "height": 1920,
      "pix_fmt": "yuv420p",
      "r_frame_rate": "30/1"
    }
  ],
  "format": {
    "format_name": "mov,mp4,m4a,3gp,3g2,mj2",
    "duration": "3.000000",
    "size": "210653"
  }
}
```

### 4.3. Kiểm tra ảnh Safe Zone (`video-studio/out/test-safezone.png`)
- Tệp tồn tại tại `video-studio/out/test-safezone.png` (`1,216,898` bytes).
- Đã kiểm tra trực quan: dòng chữ tiếng Việt *"Thiệp cưới kiểu mới — Chạm để mở"* hiển thị đầy đủ dấu sắc nét bằng font `Be Vietnam Pro`, kèm `inviwedd.date` bằng `Playfair Display`, nằm gọn trong khung đỏ `SAFE ZONE 820×1260`.

---

## 5. Trạng thái bàn giao
- **Giai đoạn 1:** Hoàn thành 100%, đã đạt toàn bộ tiêu chí nghiệm thu.
- **Bước tiếp theo (chờ duyệt):** Giai đoạn 2 — xây dựng Mode 1 quay micro-clips cho mẫu thiệp *"Những Ngày Mình Có Nhau"*.
