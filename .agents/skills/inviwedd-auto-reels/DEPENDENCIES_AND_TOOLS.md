# Dependencies & Tools Guide — Inviwedd Auto Reels (Dành cho Gemini AI)

Tài liệu này mô tả đầy đủ các **công cụ hệ thống, thư viện Node.js, thư viện Python, API giọng đọc AI (TTS) và tài nguyên cục bộ** đang được sử dụng trong skill `.agents/skills/inviwedd-auto-reels/` để sản xuất video dọc `9:16` (`1080×1920`, `30fps`, `.mp4`) phục vụ quảng cáo Facebook Reels / TikTok / Trang chủ.

---

## 1. Tổng quan kiến trúc 2 pipeline

Hệ thống hiện có 2 luồng dựng video trong `.agents/skills/inviwedd-auto-reels/`:

1. **Pipeline Preset chuẩn (`run-pipeline.mjs`)**:
   - Đọc kịch bản từ file JSON trong `presets/*.json` (`display` + `speech`).
   - Luồng chạy: `generate-voice.py` (TTS) → `transcribe-ass.py` (căn phụ đề `.ass` bằng Faster-Whisper) → `generate-hook-sfx.py` *(tùy chọn)* → `record-reel.mjs` (Playwright quay UI web + con trỏ chạm + endcard) → `compose-video.mjs` (FFmpeg ghép `1080×1920`, trộn BGM `12%`, đốt phụ đề `.ass`).
2. **Pipeline Kinetic Editorial v7 (`*-v7.py` / `*-v7.mjs`)** *(0đ TTS, UI Thật & ~33s)*:
   - Không phụ thuộc nhạc hay TTS trả phí; chữ động theo cụm ý kiểu Editorial (`stage-v7.html`) khớp từng cụm/từ theo timestamp thực tế và quay UI thật từ codebase Next.js bằng Playwright.
   - Luồng chạy: `generate-voice-v7.py` (hoặc `--reuse-breath`) → `record-ui-v7.mjs` → `generate-audio-v7.py` (gọi `generate-bgm-v7.py`) → `render-stage-and-compose-v7.mjs` → `verify-v7.py`.

---

## 2. Công cụ hệ thống (System CLI Dependencies)

| Công cụ | Phiên bản / Nguồn kiểm chứng | Vai trò trong pipeline | Cách script tìm binary |
| :--- | :--- | :--- | :--- |
| **Node.js** | `v22.23.2` | Chạy các script `.mjs`, điều phối pipeline, điều khiển Playwright & spawn FFm                                                                                                                                                                                                                                                                                                            peg | `node` trong `PATH` |
| **Python** | `3.14.7` | Chạy TTS, Faster-Whisper, tổng hợp WAV bằng `numpy`, kiểm định hậu kỳ | `python` trong `PATH` |
| **FFmpeg & FFprobe** | `9.1-full_build-www.gyan.dev` (WinGet `Gyan.FFmpeg`) | Chuyển mã `H.264` / `AAC`, chuẩn hóa `1080×1920` `30fps`, đốt phụ đề `.ass`, trộn âm thanh, đo & chuẩn hóa `2-pass loudnorm` (`-14 LUFS`, Peak `<= -1.0 dBTP`), đo `ebur128`, dò green-screen marker, trích xuất PNG kiểm tra | Biến `FFMPEG_PATH` / `FFPROBE_PATH`, `PATH`, hoặc tự dò trong `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*` |

---

## 3. Thư viện Node.js (`package.json`)

| Package | Phiên bản (`package.json`) | Vai trò |
| :--- | :--- | :--- |
| **`playwright`** | `^1.65.1` | Chạy Chromium headless (bắt buộc fallback `channel: "chrome"` / `"msedge"` nếu thiếu `chrome-headless-shell`): mở web thật ở viewport dọc, tiêm CSS ẩn dev overlay (`nextjs-portal`), quay UI thật với `storageState` + `page.route()` (`record-ui-v7.mjs`), và render frame-by-frame qua `window.__seekStageV7` trong `templates/stage-v7.html` (`render-stage-and-compose-v7.mjs`). Lưu ý: `recordVideo` ở `deviceScaleFactor: 2` trên Windows có thể xuất góc xám nên script tự `crop=390:844:0:0`. |

*Các module tích hợp sẵn của Node.js được dùng:* `node:fs`, `node:path`, `node:child_process`, `node:module`, `node:url`.

---

## 4. Thư viện Python (`pip`)

| Package | Phiên bản đã cài | Vai trò cụ thể |
| :--- | :--- | :--- |
| **`numpy`** | `2.5.4` | Tổng hợp âm thanh 100% không bản quyền ở `44100 Hz`: nhạc nền Felt Piano + Warm Pad + Stereo Reverb (`generate-bgm-v7.py`), bộ SFX `synth_thud` / `synth_whoosh` / `synth_heavy_stamp` / `synth_dry_click` (`generate-audio-v7.py`, `generate-hook-sfx.py`), và giải mã WAV PCM cho `faster-whisper` (`tts_providers.py`). |
| **`faster-whisper`** | `1.2.1` | Mô hình nhận dạng giọng nói (`WhisperModel`, mặc định `small`) trích xuất word-level timestamps tiếng Việt để căn `scriptCues` vào `.ass` (`transcribe-ass.py`) hoặc xuất `timings.json` / `moc-thoi-gian.json` khi dùng Gemini TTS / VietVoice-TTS (`tts_providers.py`, giải mã 16kHz float32 qua `wave` + `numpy`/FFmpeg không phụ thuộc `soundfile`). |
| **`ctranslate2`** | `4.9.1` | Backend suy luận hiệu năng cao đi kèm `faster-whisper`. |
| **`av`** (PyAV) | `19.0.2` | Giải mã luồng âm thanh phụ trợ cho `faster-whisper`. |
| **`edge-tts`** | `7.4.2` | Microsoft Edge Neural TTS (`vi-VN-HoaiMyNeural`) cung cấp fallback cho preset cũ (bị tắt trong luồng `--strict` v7). |
| **`gTTS`** | `2.5.4` | Hỗ trợ tổng hợp giọng Google Translate TTS thử nghiệm nếu cần đối chiếu. |
| **`onnxruntime`** | `1.32.0` | Runtime suy luận ONNX (dùng khi môi trường cài thêm gói tùy chọn `vietvoicetts`). |

*Thư viện chuẩn Python được dùng rộng rãi:* `urllib.request` / `urllib.error` (gọi HTTP REST API trực tiếp không cần cài `requests`), `wave` (đọc/ghi file PCM `.wav`), `asyncio`, `subprocess`, `json`, `difflib`, `unicodedata`, `hashlib`, `base64`.

---

## 5. Các nhà cung cấp Giọng đọc AI (`scripts/tts_providers.py`)

File `tts_providers.py` cài đặt kiến trúc Strategy (`TtsProvider`) tự động nạp biến môi trường từ `.env` và `.env.local` (chỉ điền vào `os.environ` nếu biến chưa tồn tại trong shell):

1. **`GeminiTtsProvider` (`gemini`)** — *Mặc định 0đ cho luồng Single-Pass v7*:
   - Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
   - Model mặc định: `gemini-2.5-flash-preview-tts` (`GEMINI_TTS_MODEL`, hỗ trợ `gemini-2.5-pro-preview-tts`)
   - Giọng mặc định: `Aoede` (`GEMINI_TTS_VOICE`)
   - Chỉ đạo ngữ điệu đặt trực tiếp ở đầu prompt `contents[0].parts[0].text` (`GEMINI_TTS_STYLE`); **không** gửi `speech_metadata` trong `speechConfig` (gây lỗi HTTP 400).
   - Đầu ra PCM `24kHz` 16-bit mono → ghi `.wav` bằng `wave` → giải mã qua `numpy`/FFmpeg và chạy `faster-whisper` (`small`) lấy word timestamps.
   - Biến môi trường: `GEMINI_API_KEY` hoặc `GOOGLE_API_KEY`.

2. **`ElevenLabsTtsProvider` (`elevenlabs`)**:
   - Endpoint: `https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128`
   - Model mặc định: `eleven_multilingual_v2` (`ELEVENLABS_MODEL_ID`)
   - Lấy thẳng `alignment` từng ký tự và gom thành word-level timestamps (`alignment_chars_to_words`).
   - Biến môi trường: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_STABILITY`, `ELEVENLABS_SIMILARITY_BOOST`, `ELEVENLABS_STYLE`, `ELEVENLABS_SPEAKER_BOOST`.

3. **`VietVoiceTtsProvider` (`vietvoice`, tùy chọn local)**:
   - Tự kích hoạt nếu cài gói `vietvoicetts` (chạy trên `onnxruntime`, có cache `.wav` theo SHA-256 tại `output/.cache/vietvoicetts`).
   - Biến môi trường: `VIETVOICE_GENDER`, `VIETVOICE_AREA`, `VIETVOICE_GROUP`, `VIETVOICE_EMOTION`, `VIETVOICE_NFE_STEP`.

4. **`VbeeTtsProvider` (`vbee`)**:
   - API tiếng Việt: `https://vbee.vn/api/v1/tts` (`VBEE_API_KEY`, `VBEE_APP_ID`, `VBEE_VOICE_CODE`, `VBEE_SPEED_RATE`).

5. **`EdgeTtsProvider` (`edge`, fallback)**:
   - Không cần API key, dùng `vi-VN-HoaiMyNeural` (`EDGE_TTS_VOICE`, `EDGE_TTS_RATE`).

---

## 6. Tài nguyên & Template nội bộ (`.agents/skills/inviwedd-auto-reels/`)

- **Font chữ nhúng (`assets/fonts/`)**:
  - `BeVietnamPro-Regular.ttf`, `BeVietnamPro-SemiBold.ttf`, `BeVietnamPro-Bold.ttf`
  - `PlusJakartaSans-Medium.ttf`, `PlusJakartaSans-SemiBold.ttf`, `PlusJakartaSans-Bold.ttf`
  - `CormorantGaramond-SemiBold.ttf`, `CormorantGaramond-Bold.ttf`, `CormorantGaramond-BoldItalic.ttf`
  - `PlayfairDisplay-Bold.ttf`
  - *Cách dùng*: Nhúng base64 `@font-face` trực tiếp vào HTML khi render bằng Playwright, hoặc truyền tham số `fontsdir=...` cho FFmpeg filter `ass=...` để tránh phụ thuộc font hệ thống Windows.
- **Nhạc nền (`assets/bgm/`)**:
  - `gentle-wedding-bgm.mp3` (dùng cho pipeline preset, trộn ở mức `volume=0.12`, fade-out `1.5s`).
  - `inviwedd-original-piano-v7.wav` (nhạc Piano gốc tự tổng hợp bằng `numpy`, sạch Content ID 100%, sáng nhẹ từ `cutCard`).
- **Template HTML dựng cảnh (`templates/`)**:
  - `cta-endcard.html`, `cta-endcard-v4.html`, `cta-endcard-v5.html`
  - `hook-canh-bao-mam-tiec.html`, `hook-v4.html`, `hook-v5.html`
  - `stage-v7.html` (cung cấp hàm `window.__seekStageV7` để Playwright chụp đúng từng frame 30fps).

---

## 7. Checklist cho Gemini AI khi tiếp nhận hoặc tạo video mới

1. **Không dùng nhạc/TTS trả phí hay dính bản quyền**: Luôn dùng `generate-voice-v7.py --strict` (`gemini` -> `vietvoice`), tạo BGM bằng `generate-bgm-v7.py` + SFX bằng `generate-audio-v7.py` (hoặc `--reuse-breath` nếu chỉ giãn khoảng thở BGM).
2. **Quay UI thật đúng kỹ thuật Playwright**: Fallback `channel: "chrome"` / `"msedge"`, xử lý `crop=390:844:0:0` nếu xuất góc xám ở `deviceScaleFactor: 2`, lọc thẻ mobile bằng `>> visible=true` và dùng `storageState` (`output/.cache/auth-state.json`) khi quay `/dashboard`.
3. **Chuẩn hóa âm thanh & kiểm định tự động**: Luôn chạy `verify-v7.py` (hoặc `ffprobe` + xuất 6 ảnh PNG kiểm tra các mốc chính) để xác nhận video đầu ra đạt `1080×1920`, `30fps`, `h264 + aac`, độ lớn tiếng `-14 LUFS`, True Peak `<= -1.0 dBTP`, độ lệch timestamp từ `<= 0.1s`.
4. **Thư mục đầu ra**: Mọi video/audio trung gian và ảnh kiểm tra lưu tại `output/` (`output/reels/<slug>/`), còn toàn bộ video & ảnh bìa thành phẩm ghi vào `output/final/` (đã nằm trong `.gitignore`), **không** ghi vào `public/` nếu không đưa lên web production.
