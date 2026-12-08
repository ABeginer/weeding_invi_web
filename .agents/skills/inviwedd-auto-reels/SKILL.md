---
name: inviwedd-auto-reels
description: Quy trình tự động hóa end-to-end sản xuất video dọc 9:16 (Facebook Reels / TikTok) cho nền tảng thiệp cưới online Inviwedd từ 1 chủ đề đầu vào: viết kịch bản cụm ý display/speech 25-35s, quay thao tác thực tế bằng Playwright, lồng tiếng plugin TTS (ElevenLabs / Vbee / Edge-TTS), trộn nhạc nền BGM 12% fade-out, tạo phụ đề .ass hộp nền đen 55% bằng Faster-Whisper và xuất .mp4 1080x1920 30fps.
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

Mọi file sinh ra lưu tại `output/reels/<slug>/` (đã thêm vào `.gitignore`, không ghi vào `public/`).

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
