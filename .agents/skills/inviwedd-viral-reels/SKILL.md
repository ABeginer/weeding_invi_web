---
name: inviwedd-viral-reels
description: >-
  Quy trình dựng Facebook Reels ngắn chuẩn viral (16–24s, 1080×1920, 30fps) cho nền tảng thiệp cưới online InviWedd bằng studio độc lập video-studio/ (Remotion + Playwright + FFmpeg), hỗ trợ Mode 1 (TemplateShowcaseViral — showcase mẫu thiệp kèm nhạc nền) và Mode 2 (PainPointStoryViral — câu chuyện nỗi đau kèm giọng đọc 0đ tái sử dụng từ pipeline v7).
---

# InviWedd Viral Reels Studio (`video-studio/`)

Skill này chuẩn hóa toàn bộ quy trình sản xuất video dọc `9:16` ngắn (`16–24s`) sẵn sàng đăng Facebook Reels / TikTok Ads bằng studio độc lập `video-studio/` (hoàn toàn tách biệt với `package.json`, `tsconfig.json` và `eslint.config.mjs` của Next.js).

---

## 1. Kiến trúc thư mục `video-studio/`

```text
video-studio/
├── package.json                                 # Dependencies Remotion độc lập (KHÔNG cài vào root Next.js)
├── tsconfig.json                                # TypeScript strict riêng
├── remotion.config.ts                           # PNG frame input, h264, crf 17, yuv420p, concurrency 2
├── public/
│   ├── bgm/                                     # Nhạc nền (.mp3/.wav/.m4a)
│   ├── sfx/                                     # Chỉ đặt SFX thật (.wav/.mp3); KHÔNG tự tổng hợp SFX bằng FFmpeg
│   ├── clips/<slug-or-project>/                 # Micro-clips đồng bộ từ tmp/ cho staticFile() (gitignored)
│   └── vo/<project>.mp3                         # Giọng đọc đã mastering -14 LUFS (gitignored)
├── scripts/
│   ├── capture-micro-clips.mjs                  # Playwright quay micro-clips 30fps CFR (hỗ trợ --hi-res 3x & --mode pain-point/unopened-tracker/clone-second)
│   ├── v7-voice-bridge.py                       # Cầu nối tái sử dụng tts_providers.py (0đ) + Faster-Whisper + --style/--min-f0-iqr/--max-attempts (KHÔNG silenceremove, KHÔNG solo loudnorm)
│   ├── prepare-voiceover.mjs                    # Wrapper Node.js (hỗ trợ --vo & --timestamps để bỏ qua gọi lại TTS)
│   ├── render-viral.mjs                         # Render Mode 1 (TemplateShowcaseViral) + 3 ảnh check Safe Zone
│   └── render-pain-point.mjs                    # Render Mode 2 (PainPointStoryViral) + 2-pass loudnorm bước mix cuối + --checks-only + fade-through-cream
├── src/
│   ├── fonts.ts                                 # Google Fonts Be Vietnam Pro & Playfair Display (subset vietnamese)
│   ├── components/
│   │   ├── SafeZoneOverlay.tsx                  # Vùng an toàn 1080×1920 (REELS_SAFE_ZONE: top>=240, bottom>=420, left>=80, right>=180 -> 820×1260)
│   │   ├── HighlightBox.tsx                     # Khung nhấn có animation + labelPosition tách pill nhãn ra vùng trống
│   │   ├── BuriedInviteChat.tsx                 # Cảnh minh họa tin mời bị trôi (không nhái logo Zalo)
│   │   └── ConfusedGuestCard.tsx                # Cảnh minh họa khách rối thông tin 2 nhà
│   └── compositions/
│       ├── TestSafeZone3s.tsx                   # Composition kiểm thử hạ tầng 3s
│       ├── TemplateShowcaseViral.tsx            # Mode 1: Showcase mẫu thiệp (18–21s)
│       └── PainPointStoryViral.tsx              # Mode 2: Câu chuyện nỗi đau + VO + Audio Ducking + FloatingToastOverlay (18–24s)
├── tmp/                                         # Thư mục tạm cục bộ trên Windows (gitignored)
└── out/                                         # Ảnh kiểm tra (out/check/, out/check-mode2/) & bản xuất (--out/--out-dir); bản chốt đăng có thể xuất ra output/final/
```

---

## 2. Quy chuẩn Viral & Kỹ thuật Bắt buộc trên Windows

1. **Xác minh tính năng & đồng bộ Mock Data (chống bịa & lệch số):**
   - Trước khi viết kịch bản hoặc dựng mock UI, bắt buộc kiểm tra codebase thực tế — **cấm** bịa tính năng không tồn tại (vd: gửi tự động qua API Zalo).
   - Dữ liệu mock trong Playwright phải đủ số lượng bản ghi khớp 100% nhãn bộ lọc (vd: `38` chưa xem + `112` đã xem = `150` khách để UI hiển thị thật `Hiển thị 38 khách`, tránh `Chưa xem 38` nhưng bên dưới lại ghi `Hiển thị 5 khách`).
2. **Cấu trúc HPC (Hook – Progression – Quick CTA) trong `16–24s`:**
   - **Hook (`0.0s – 2.5s`):** Chuyển động ngay từ frame 0, cấm nền trắng chữ trơn. Ở Mode 1, Text Hook kính mờ nâu ấm (`rgba(62, 39, 30, 0.85)`, `blur(8px)`) hiện `0.0s → 1.8s` rồi fade-out nhanh `0.2s` trước khi bìa mở lộ tên cặp đôi. Ở Mode 2 (`sharp-frame0` hoặc `counter-blur`), **tách badge `"Số liệu minh họa"` cách pill Hook `>= 24px`** (`disclaimerTopPx` vs `hookCardTopPx`), thêm dòng ngữ cảnh tắt tiếng (`hookSubLabel`), `scale` nảy nhẹ vào con số chính (`hookBounceNumber`), `textWrap: "balance"` tránh từ mồ côi, bật phụ đề từ `0.0s` (`hideSubtitlesBeforeFrame: 0`), fade-out dứt điểm chữ Hook sớm `6–8 frames` (`hookExitFadeFrames: 8`) trước chuyển cảnh, và giữ **Hook Guard** (không hiện tên/logo InviWedd trước giây thứ `10`).
   - **Progression:** Mode 1 cắt nhịp `2.0–3.5s`/cảnh bằng `@remotion/transitions`, zoom nhẹ `1.0 → 1.08`. Mode 2 dùng `transitionMode: "fade-through-cream"` (`Sequence` tuần tự không chồng lấn, `3f` fade-out + `3f` fade-in trên nền `#FAF7F2`, `transitionFrames: 0`) để **triệt tiêu bóng mờ chữ (ghosting)** giữa các cảnh nhiều UI; zoom cận sắc nét trên clip `--hi-res` (`1620×2880`).
   - **HighlightBox & Toast trong Safe Zone:** Dùng `HighlightBox.labelPosition: { x, y }` đặt pill nhãn vào khoảng trống trắng đã kiểm chứng (không che chip số liệu như `Tất cả 150`, `Chưa gửi 0` hoặc badge `Chưa xem · Chờ phản hồi`). Khi web có toast xác nhận ở sát đáy (vùng chết Meta `bottom < 420px`), render `FloatingToastOverlay` bên trong Safe Zone (`bottomPx: 562`, ngay trên phụ đề `subtitleBottomPx: 444`) kèm `maskBottomHeightPx` che thanh đáy/toast gốc web để không bị trùng 2 toast.
   - **Quick CTA (`2.0–3.6s` cuối):** Gọn sạch (tên mẫu / giải pháp + `inviwedd.date`), có pulse/sheen nhẹ vào pill domain.
3. **Safe Zone Facebook Reels (`1080×1920`):** Mọi chữ, phụ đề cố định ở vùng đáy an toàn (`subtitleBottomPx: 444`, không nhảy lên giữa màn hình), toast, nhãn và CTA bắt buộc nằm trong **`REELS_SAFE_ZONE` (`820×1260`: `top >= 240px`, `bottom >= 420px`, `left >= 80px`, `right >= 180px`)**.
4. **Playwright 30fps CFR chuẩn animation:**
   - Mặc định kiểm tra `http://localhost:3000/mau/<slug>` (KHÔNG tự ý quay production trừ khi truyền `--prod`).
   - Viewport `540×960` @ `--force-device-scale-factor=2` (`1080×1920`) hoặc `--hi-res` `@3x` (`1620×2880`), `isMobile: true`, `hasTouch: true`, `scroll-behavior: auto !important`, `mouse.move(0, 0)` trước mỗi thao tác.
   - Đồng bộ `page.clock` + CDP `Animation.setPlaybackRate(0)` (chuẩn hóa `currentTime < -600 -> 0` cho WAAPI mới tạo của `motion/react`) và hủy auto-scroll của `TemplateDemoViewer` bằng `page.mouse.wheel(0, 8)` thật (`isTrusted=true`).
5. **Tối ưu Windows & Âm thanh:**
   - Các script `render-viral.mjs` và `render-pain-point.mjs` tự động trỏ `TEMP`/`TMP` về `video-studio/tmp` để tránh lỗi `Permission denied` ở `%LOCALAPPDATA%\Temp`, dùng `--concurrency=2` và `Config.setVideoImageFormat("png")` để xuất đúng `pix_fmt: yuv420p` + `-movflags +faststart`.
   - Mode 1 hỗ trợ `bgmStartSec` để bắt đầu nhạc ngay đoạn vào nhịp. Mode 2 **ưu tiên nhạc nền không lời** (vd: `inviwedd-original-piano-v7.wav`) để lời hát không cạnh tranh với voiceover, và áp dụng Audio Ducking sâu trong Remotion (`0.08` khi có lời thoại theo `speechSegments`, `0.20` khi nghỉ/CTA, ramp `0.3s`, fade-out `1.4s` cuối).

---

## 3. Tái sử dụng Cầu nối Voiceover 0đ (Pipeline v7)

- [v7-voice-bridge.py](../../../video-studio/scripts/v7-voice-bridge.py) nhập trực tiếp `get_zero_cost_providers` và `load_env_files` từ `.agents/skills/inviwedd-auto-reels/scripts/tts_providers.py`:
  1. Ưu tiên **Gemini 2.5 TTS** (`gemini-2.5-flash-preview-tts`, override qua `GEMINI_TTS_MODEL`) — chạy Single-Pass 1 lần.
  2. Dự phòng **VietVoice-TTS** (ONNX local) với `--strict` (KHÔNG ElevenLabs, KHÔNG fallback Edge-TTS).
- **Giữ trọn hơi thở & nhấn nhá (cấm làm đơ giọng):**
  - **KHÔNG dùng `silenceremove`**, chỉ cắt dead-air thừa ở 2 đầu theo Faster-Whisper word bounds để giữ nguyên khoảng nghỉ tự nhiên giữa câu.
  - **KHÔNG chạy `loudnorm` lên track voice lẻ** — chỉ EQ làm ấm/cắt chói (`4800Hz: -1.5dB`, `7200Hz: -1.2dB`) + nén nhẹ (`acompressor ... makeup=1.4`). Bước **2-pass `loudnorm=I=-14:TP=-1.5:LRA=9`** chỉ chạy ở **bước mix cuối (VO + BGM)** trong `render-pain-point.mjs`.
  - Hỗ trợ kiểm soát biểu cảm cho Gemini 2.5 TTS qua `--style`, `--min-f0-iqr` (mục tiêu `>= 68 Hz`, tránh take phẳng `~52 Hz`), và `--max-attempts`.
- Chạy **Faster-Whisper (`small`)** để xuất `video-studio/tmp/<project>/voice-timestamps.json` và `video-studio/public/vo/<project>.mp3`.
- **Chuẩn hóa phụ đề tiếng Việt (regex Unicode):** Faster-Whisper có thể nhận sai từ vay mượn/tên miền (vd: `"mở gia lô,"` → `"mở Zalo,"`, `"invi .date."` → `"inviwedd.date"`). Vì `\b` của JavaScript hỏng với ký tự tiếng Việt có dấu (`ô`, `ê`…), bắt buộc dùng Unicode lookaround `(?<![\p{L}\p{N}])...(?![\p{L}\p{N}])` với cờ `/giu`.
- Khi chỉ chỉnh hình ảnh mà không muốn gọi lại TTS API, truyền `--vo` và `--timestamps` cho `prepare-voiceover.mjs` hoặc `render-pain-point.mjs` (không tự ý ghi đè file TTS gốc khi chỉ kiểm tra phát âm; báo trung thực nếu âm cuối tên miền nghe lướt).

---

## 4. Lệnh chạy chuẩn cho cả 2 Mode

*(Đảm bảo `npm run dev` đang chạy tại `http://localhost:3000` và đã có file nhạc trong `video-studio/public/bgm/`.)*

### Mode 1 — `TemplateShowcaseViral` (18–21s, Showcase mẫu thiệp)
```powershell
cd video-studio
npm run capture:viral
node scripts/render-viral.mjs --slug nhat-ky-mua-yeu --name "Nhật Ký Mùa Yêu" --bgm nhat-ky-mua-yeu-acoustic.mp3 --bgm-start 18 --out nhat-ky-mua-yeu-viral-v2.mp4
```

### Mode 2 — `PainPointStoryViral` (18–24s, Nỗi đau + Giọng đọc 0đ + Zoom cận Dashboard)
```powershell
cd video-studio
npm run vo:pain-point
npm run capture:pain-point
npm run render:pain-point
```
*(Kiểm tra bố cục trước khi render full Mode 2: thêm `--checks-only` để xuất nhanh bộ ảnh check Safe Zone; thêm `--out <ten.mp4>` hoặc `--out-dir <path>` khi xuất bản thử/v2 riêng mà không ghi đè bản chốt trong `output/final/`.)*
*(Bỏ qua gọi lại TTS khi chỉ sửa hình: `node scripts/render-pain-point.mjs --project theo-doi-mo-thiep --hook A --out theo-doi-mo-thiep-viral-v2.mp4 --checks-only` rồi chạy bỏ `--checks-only` sau khi duyệt ảnh.)*

---

## 5. Checklist Nghiệm thu Bắt buộc

1. **TypeScript cô lập & không đụng Next.js:** Chạy `npx tsc --noEmit` ở bên trong `video-studio/` (và cả root Next.js nếu sửa file cấu hình gốc) → `0` lỗi; kiểm tra `git status --short` để chắc chắn không sửa ngoài `video-studio/` khi chỉ chỉnh video.
2. **Duyệt trực quan `--checks-only` trước khi render full:** Với Mode 1 xem 3 ảnh (`0.5s`, `50%`, `end-1s`) trong `video-studio/out/check/`. Với Mode 2 mở xem trực tiếp đủ các mốc **Hook, từng điểm chuyển cảnh (0 ghosting), HighlightBox (không che chip/badge), Floating Toast (trên vạch `bottom: 420px`, không trùng 2 toast), và CTA cuối** trong `video-studio/out/check-mode2/` với `SafeZoneOverlay debug={true}` (`820×1260`).
3. **Thông số Video (`ffprobe`):** Đúng `1080×1920`, `30 fps` (`30/1`), `codec_name: h264`, `pix_fmt: yuv420p`, `aac 44100 Hz` stereo `~192 kbps`, `-movflags +faststart`, thời lượng `18–21s` (Mode 1) hoặc `18–24s` (Mode 2).
4. **Âm lượng (`ffmpeg -af volumedetect`):** `mean_volume` ổn định trong khoảng `-20 dB` đến `-10 dB` (`-18 dB` đến `-10 dB` với Mode 2 có voiceover), `max_volume <= 0.0 dB`.
