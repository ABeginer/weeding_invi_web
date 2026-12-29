---
name: inviwedd-auto-reels
description: >-
  Quy trình tự động hóa end-to-end sản xuất video dọc 9:16 (Facebook Reels / TikTok / Trang chủ) cho nền tảng thiệp cưới online Inviwedd: hỗ trợ cả luồng Preset (.ass + BGM 12%) và luồng Kinetic Editorial v7 (0đ TTS Gemini 2.5 / VietVoice-TTS, quay UI thật bằng Playwright, BGM numpy sidechain, 2-pass -14 LUFS và xuất .mp4 1080x1920 30fps).
---

# Inviwedd Auto Reels — Quy trình sản xuất video 9:16 tự động

Skill này biến **1 chủ đề ngắn** thành một video dọc hoàn chỉnh `1080×1920`, `30fps`, `.mp4` sẵn sàng đăng Facebook Reels / TikTok cho nền tảng **Inviwedd** (`https://inviwedd.date/`).

---

## 1. Cấu trúc thư mục

```text
.agents/skills/inviwedd-auto-reels/
├── SKILL.md                     # Tài liệu & quy trình chạy
├── assets/
│   └── bgm/                     # Nhạc nền nhẹ nhàng (mặc định tự trộn mức 0.12, fade-out 1.5s cuối)
├── scripts/
│   ├── tts_providers.py         # Plugin TTS (ElevenLabs -> Vbee -> Edge-TTS fallback) + lọc phiên âm
│   ├── generate-voice.py        # Tổng hợp giọng đọc theo từng câu hoàn chỉnh -> voice.mp3 + timings.json
│   ├── transcribe-ass.py        # Căn từng cụm display trong JSON với Faster-Whisper -> subs.ass (BorderStyle=3)
│   ├── record-reel.mjs          # Playwright quay 9:16 (540x960) + con trỏ chạm + chụp cta-endcard.png
│   ├── compose-video.mjs        # FFmpeg chuẩn hóa 1080x1920 30fps, trộn BGM 12%, đốt phụ đề .ass -> final.mp4
│   └── run-pipeline.mjs         # Điều phối 1 lệnh duy nhất từ preset JSON -> final.mp4
├── templates/
│   └── cta-endcard.html         # Thẻ CTA cuối video 1080x1920
└── presets/
    └── zalo-xung-ho.json        # Preset Video #1
```

Mọi file trung gian lưu tại `output/reels/<slug>/` và toàn bộ video/ảnh bìa thành phẩm xuất vào `output/final/` (đã thêm vào `.gitignore`, không ghi vào `public/`).

---

## 2. Quy chuẩn cấu trúc kịch bản `scriptCues` (`display` & `speech`)

Mỗi item trong `scriptCues` là **1 cụm nghĩa hoàn chỉnh dài 4–7 từ**:
- **Tuyệt đối không cắt ngang từ ghép** (như `"phiên | bản"`, `"trang | trọng"`, `"phong | bì"`).
- **Không gộp đuôi câu trước với đầu câu sau** trong cùng 1 item (câu kết thúc bằng `.`, `!`, `?` phải đóng ở cuối item).
- Mỗi item có 2 trường bắt buộc:
  - `display`: Chữ hiển thị lên phụ đề màn hình (giữ nguyên `"Inviwedd"`, `"inviwedd.date"`).
  - `speech`: Chữ đưa vào TTS đọc đã chuẩn hóa phiên âm tiếng Việt (`Inviwedd` → `In-vai-uét`, `inviwedd.date` → `In-vai-uét chấm đết`, hoặc câu CTA đọc `"tại In-vai-uét nhé!"`).

Ví dụ:
```json
"scriptCues": [
  { "display": "Trên Inviwedd có sẵn công cụ", "speech": "Trên In-vai-uét có sẵn công cụ" },
  { "display": "tại inviwedd.date nhé!", "speech": "tại In-vai-uét nhé!" }
]
```

---

## 3. Plugin TTS & Nhạc nền (BGM)

### 3.1. Plugin TTS (`scripts/tts_providers.py`)
Tự động đọc biến môi trường từ `.env` / `.env.local` theo thứ tự ưu tiên:
1. **ElevenLabs** nếu có `ELEVENLABS_API_KEY` (tùy chọn `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID`).
2. **Vbee TTS** nếu có `VBEE_API_KEY` + `VBEE_APP_ID` (tùy chọn `VBEE_VOICE_CODE`).
3. **Edge-TTS fallback** (`vi-VN-HoaiMyNeural`, `+5%`) khi chưa cấu hình API key.

### 3.2. Nhạc nền (`assets/bgm/`)
- Đặt file nhạc `.mp3`/`.wav`/`.m4a` nhẹ nhàng vào `.agents/skills/inviwedd-auto-reels/assets/bgm/` (hoặc khai báo `"bgm"` trong preset).
- `compose-video.mjs` tự lặp/cắt vừa khít thời lượng video, áp dụng `volume=0.12` (12%), fade-out `1.5s` ở cuối và trộn giữ nguyên 100% âm lượng voiceover (`amix=...:normalize=0`). Có thể tắt nhanh bằng `--no-bgm`.

---

## 4. Phụ đề `.ass` hộp nền (`BorderStyle=3`) & Cổng kiểm chứng

- Style `ReelsMain`: font nhúng `Be Vietnam Pro SemiBold` (`assets/fonts/BeVietnamPro-SemiBold.ttf`, truyền `fontsdir` vào FFmpeg `ass=...`), cỡ `52`, chữ `#FAF7F2`, `BorderStyle=3` nền `#1C1917` ~85% (`&H2617191C`), `Outline=14`, `Shadow=0`, đặt ở `MarginV=360` (~`19%` từ đáy khung `1920px`).
- Chạy trọn gói 1 lệnh:
  ```powershell
  node .agents/skills/inviwedd-auto-reels/scripts/run-pipeline.mjs --preset .agents/skills/inviwedd-auto-reels/presets/<slug>.json
  ```
- Sau khi chạy, luôn kiểm tra `subs.ass`, `ffprobe` (`1080×1920`, `30fps`, `h264` + `aac`) và trích xuất các khung hình PNG (gồm cả cụm đầu, giữa và cụm cuối câu) để nghiệm thu trực quan.

---

## 5. Pipeline Kinetic Editorial v7 (0đ TTS, UI Thật & ~33s)

Dành cho video quảng cáo/landing chuẩn Editorial (nền `#FAF7F2`, nhấn `#8B1E24`, `Cormorant Garamond` italic + `Plus Jakarta Sans`, chữ theo **cụm ý** `translateY(10px -> 0)` trong `240ms`, crossfade `<= 150ms`):

1. **Giọng đọc 0đ & Kéo dài khoảng thở không tốn API**:
   - [tts_providers.py](./scripts/tts_providers.py) ưu tiên 0đ: `GeminiTtsProvider` (`gemini-2.5-flash-preview-tts` hoặc `GEMINI_TTS_MODEL`, bỏ `speech_metadata`, đưa chỉ đạo giọng đọc vào đầu `contents[0].parts[0].text`, giải mã PCM 24kHz bằng `wave` + `numpy`/FFmpeg không cần `soundfile`) -> `VietVoiceTtsProvider` (`female/southern/story/neutral`, ONNX local).
   - [generate-voice-v7.py](./scripts/generate-voice-v7.py) (`--strict`): Single-Pass + `faster-whisper` (`small`, căn chuỗi DP toàn cục qua `SequenceMatcher` + tách `"15"` -> `"mười lăm"`) + mastering cắt chói (`4800Hz: -1.5dB`, `7200Hz: -1.2dB`, `acompressor makeup=1.4`). Dùng `--reuse-breath` khi cần chèn thêm khoảng thở BGM lên `32–34s` từ `voice.mp3` sẵn có mà không gọi lại TTS API.
2. **Quay UI thật ([record-ui-v7.mjs](./scripts/record-ui-v7.mjs))**:
   - Khởi chạy Chromium fallback (`headless` -> `channel: "chrome"` -> `"msedge"`), viewport `390×844`, tắt `loading="lazy"`, chờ `img.decode()` và `document.fonts.ready`.
   - **Shot 1 (Mẫu thiệp + RSVP):** Dùng `smoothScrollToElement` (`requestAnimationFrame` + `easeInOutCubic`), chặn `POST /api/rsvp` qua `page.route()` tránh ghi rác DB. *(Lưu ý: route preview/QA có `isReadOnlyPreview=true` nên không chuyển sang summary card như `/w/<slug>` ở `mode="live"`.)*
   - **Shot 2 (`/dashboard`):** Bắt buộc có `storageState` đã đăng nhập (`output/.cache/auth-state.json`) để vượt redirect Auth0 phía server, kết hợp `page.route()` mock `/auth/profile`, `/auth/access-token` và API khách mời/thống kê; luôn lọc locator mobile bằng `>> visible=true` (tránh đụng thẻ desktop ẩn) và đổi `search` khác rỗng rồi xóa sau `>250ms` để kích hoạt nhảy số realtime.
3. **Nhạc nền, Dựng hình & Kiểm định (`-14 LUFS`)**:
   - [generate-bgm-v7.py](./scripts/generate-bgm-v7.py) + [generate-audio-v7.py](./scripts/generate-audio-v7.py): BGM `numpy` sáng tiết tấu từ `cutCard`, fade-in từ `0.0s` (`0.08 -> 0.16`), `sidechaincompress=threshold=0.03:ratio=4:attack=25:release=260:makeup=1` và 2-pass `loudnorm=I=-14:TP=-1.5:LRA=9:linear=true`.
   - [render-stage-and-compose-v7.mjs](./scripts/render-stage-and-compose-v7.mjs): Tự dò & `crop=390:844:0:0` nếu `recordVideo` dư vùng xám ở `deviceScaleFactor: 2`, cắt sạch marker `#00FF00`, render [stage-v7.html](./templates/stage-v7.html) (`window.__seekStageV7`), xuất đồng thời bản Social (`-14 LUFS`), Homepage (`-an`) và ảnh bìa vào `output/final/`.
   - [verify-v7.py](./scripts/verify-v7.py): Xác nhận `1080×1920`, `30fps`, `-14 LUFS`, True Peak `<= -1.0 dBTP`, lệch đồng bộ `<= 0.1s` và xuất 6 ảnh PNG kiểm tra các mốc chính vào `output/`.

---

## 6. Luồng Showcase Từng Mẫu Thiệp Full-Bleed Không Audio (`-an`, Ghép Nhạc Trên Facebook Reels)

Dành cho video quảng cáo/showcase từng mẫu thiệp riêng lẻ (`1080×1920` tràn viền full màn hình `9:16`, `30fps`, `-crf 17 -pix_fmt yuv420p -an`, **không** khung mockup, **không** subtitle, **không** gọi TTS/Whisper/BGM/audio):

1. **Bước khám phá bắt buộc**: Đọc toàn bộ mã nguồn `templates/<slug>/index.tsx` trước khi quay để liệt kê đủ mọi tương tác đặc biệt của riêng mẫu đó (bìa, lật thẻ 3D/sổ kỷ niệm, bóc washi, khoanh bút chì trên lịch, mở hộp mừng cưới/QR, RSVP, lightbox album...). Không mặc định mẫu có sẵn `data-section-key` (luôn hỗ trợ fallback selector như `section:has(h2:has-text("Album"))`) và tránh selector `:text(...)` trùng chuỗi con với `<h2>` gây cuộn ngược khung hình.
2. **Quay UI full màn hình & biểu diễn tương tác ([record-template-reel.mjs](./scripts/record-template-reel.mjs))**:
   - Cài `await page.clock.install()` trước `page.goto()`, bật `isMobile: true, hasTouch: true, reducedMotion: "no-preference"` ở viewport `540×960` (`--force-device-scale-factor=2` → `1080×1920`).
   - **Đồng bộ tuyệt đối cả JS lẫn CSS/WAAPI ở 30fps CFR:** Bật CDP `Animation.enable`, gọi `Animation.setPlaybackRate({ playbackRate: 0 })` khi `page.clock.pauseAt(...)`, và ở mỗi frame chạy `page.clock.fastForward(1000 / 30)` đồng thời cộng `anim.currentTime += 1000 / 30` cho mọi animation đang `running`/`paused` trong `document.getAnimations()` trước khi chụp PNG (tránh CSS/WAAPI chạy nhanh `~7×` theo thời gian chụp ảnh làm mất/cứng animation). Giữ nguyên animation gốc (không tắt `.rsvp-choice-nudge`).
   - Tiêm CSS `scroll-behavior: auto !important;`, gọi `page.mouse.move(0, 0)` trước mỗi chặng cuộn, dùng đường cong `easeInOutSine` với tốc độ tỷ lệ khoảng cách (`400 px/s`, tối thiểu `1100ms`/chặng), pre-decode ảnh (`loading="eager"` + `img.decode()`).
   - Dùng `page.touchscreen.tap()` + chấm chạm iOS chỉ ngay lúc tap rồi xóa sạch trước Outro; giữ `~1.8–2.1s` sau mỗi tương tác và mock `POST /api/rsvp` sạch sẽ qua `page.route()`.
3. **Dựng hình, Ghép nhạc nền & Kiểm tra ([render-template-reel.mjs](./scripts/render-template-reel.mjs), [mux-bgm.mjs](./scripts/mux-bgm.mjs) & [stage-template-reel.html](./templates/stage-template-reel.html))**:
   ```powershell
   node .agents/skills/inviwedd-auto-reels/scripts/record-template-reel.mjs --slug chuyen-bay-tram-nam --name "Chuyến Bay Trăm Năm"
   # Bản không tiếng (-an) -> output/final/<slug>-reel-silent.mp4
   node .agents/skills/inviwedd-auto-reels/scripts/render-template-reel.mjs --slug chuyen-bay-tram-nam --name "Chuyến Bay Trăm Năm"
   # Hoặc ghép kèm nhạc nền dùng chung (-c:v copy, fade-out 1.8s, AAC 192k 44.1kHz) -> output/final/<slug>-reel-final.mp4
   node .agents/skills/inviwedd-auto-reels/scripts/render-template-reel.mjs --slug chuyen-bay-tram-nam --name "Chuyến Bay Trăm Năm" --bgm .agents/skills/inviwedd-auto-reels/assets/bgm/wedding-default.mp3
   # Hoặc ghép nhanh BGM cho video đã render sẵn:
   node .agents/skills/inviwedd-auto-reels/scripts/mux-bgm.mjs --video output/final/chuyen-bay-tram-nam-reel-silent.mp4 --bgm .agents/skills/inviwedd-auto-reels/assets/bgm/wedding-default.mp3 --output output/final/chuyen-bay-tram-nam-reel-final.mp4
   ```
   - Crossfade `250ms` sang Outro tối giản `2.5s` (tên mẫu + `inviwedd.date`, không con trỏ), xuất thành phẩm vào `output/final/`, kiểm tra `ffprobe` (`1080×1920`, `30fps`, `yuv420p`) và xuất PNG kiểm chứng theo `uiMeta.milestones` gồm **ảnh giữa pha chuyển động** (`cover_mid_turn`, `hero_flip_mid`, `pencil_mid_draw`), trước/sau tương tác, chuỗi đếm ngược `+1.0s` và Album vào `output/`.
