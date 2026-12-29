---
name: card-factory
description: >-
  Quy trình chuẩn end-to-end sản xuất mẫu thiệp cưới thiết kế riêng (bespoke /
  illustrated) từ bộ asset và mô tả thiết kế của Gemini Browser cho wedding_invi_web:
  gồm pipeline xử lý & nén WebP siêu nhẹ 1 lệnh, quy chuẩn kỹ thuật chống lỗi iPhone
  WebKit (khóa Hero tĩnh, mount main sau mở bìa, nghỉ 0.5s trước auto-scroll, tái sử
  dụng bộ hiệu ứng chữ Editorial Motion mà vẫn giữ thiết kế độc bản), và bộ kiểm thử
  tự động + visual test trên 4 cấu hình iPhone WebKit thực tế.
---

# Card Factory — Quy Trình Làm Mẫu Thiệp Độc Bản Ăn Ngay Không Lỗi

Dùng skill này mỗi khi nhận **bộ asset (`.zip` / thư mục ảnh)** + **mô tả thiết kế từ Gemini Browser** để xây dựng một mẫu thiệp cưới mới trên `wedding_invi_web` (mục tiêu: **~1.5–2 giờ / mẫu**, đạt chuẩn Production ngay từ vòng 1, 0 lỗi vặt trên iPhone Safari & Messenger).

> **Nguyên tắc sáng tạo vs kỹ thuật:**
> - **KHÔNG tái sử dụng khung/bố cục đóng sẵn** giữa các mẫu — mỗi mẫu mới phải giữ trọn bản sắc thị giác, bố cục và cơ chế mở bìa độc đáo theo đúng brief thiết kế từ Gemini Browser.
> - **CHỈ tái sử dụng lớp kỹ thuật & motion nền đã kiểm chứng** (`ChateauEditorialMotion` — nét mực thư pháp, hiện từng từ, nhịp tầng 1-observer; `lockedHeroHeight`; `{coverGone && <main>}`; nhịp nghỉ `0.5s` trước auto-scroll) để đảm bảo mượt và không lặp lại lỗi vặt.

---

## Phase 0 — Tiếp nhận & Kiểm tra Asset đầu vào (5 phút)

Trước khi code 1 dòng JSX nào, kiểm tra gói asset từ Gemini Browser đủ 4 tiêu chí:
1. **Đủ tệp theo brief** (nền giấy/nhung, bìa/cơ chế mở, khung ảnh, họa tiết góc/rìa, hộp quà đóng/mở, vòng hoa lịch).
2. **Độ sạch nền & watermark:** Ghi chú những ảnh cần tách nền trắng (phân biệt ảnh lụa/ruy-băng chỉ xóa nền ngoài `border-only` vs ảnh có lỗ kín bên trong) và những ảnh nền bị dính dấu sao Gemini ở góc dưới-phải.
3. **Tỷ lệ khung & lề thừa:** Đánh dấu các khung ảnh/rèm bị thừa lề trong suốt để bật `--trim` ngay ở Phase 1 (tránh phải hack CSS `w-[120%] -ml-[10%]` về sau).
4. **Chốt 3 quyết định sản phẩm với người dùng** (nếu brief chưa nêu rõ):
   - Tên hiển thị tiếng Việt & `id` kebab-case (ví dụ `chateau-jardin-ivory` — `"Vườn Thệ Ước"`).
   - Gói cước (`free` / `pro` Standard), `PHOTO_OVERRIDES` (`hero: true/false`, `couple: true/false`, `gallery: true`).
   - Âm thanh mở bìa: im lặng (`isSilentCoverTemplate`) hay Pure Foley SFX.

---

## Phase 1 — Pipeline Xử Lý Asset "1 Lần Ăn Ngay" (10 phút)

Chạy script đóng gói sẵn ngay trong skill **TRƯỚC khi viết code React**:

```powershell
node ".agents\skills\card-factory\scripts\prepare-assets.mjs" `
  --input "<thư_mục_asset_gốc>" `
  --output "public\templates\<template-id>" `
  --trim "family-frame.webp,curtain-left.webp,curtain-right.webp" `
  --measure-frames "family-frame.webp,album-frame-1.webp,closing-plaque.webp"
```

### Quy chuẩn đầu ra bắt buộc của Phase 1
- **100% file là `.webp` đã resize đúng 2× Retina** (không bao giờ giữ ảnh 1500–2048px):
  - Full-width / Hero / Background (`430px` CSS): tối đa **`760–800px`**.
  - Nửa chiều rộng / Medium (`200–280px` CSS): tối đa **`480–560px`**.
  - Họa tiết góc / rìa (`120–160px` CSS): tối đa **`360–380px`**.
  - Sprite động (chim, bướm, lá rơi): tối đa **`260px`**.
- **Tổng dung lượng cả thư mục `public/templates/<id>/` phải `< 1.5 MB`** (riêng nhóm ảnh Hero mở trang `< 250 KB`) để tải tức thì trên Mobile 4G.
- **Tọa độ lòng khung `%`** (`top`, `left`, `width`, `height`) lấy đúng từ output của `--measure-frames`, cấm đoán mò bằng mắt.
- **Xóa sạch** mọi ảnh thừa / ảnh bản nháp trước khi chuyển sang Phase 2. Nếu có asset phải tách nền phức tạp (như sprite nhiều lớp), kiểm chứng bằng ảnh composite trên nền màu đậm/kem bằng `read_file` trước khi dùng.

---

## Phase 2 — Dựng Template Độc Bản & Khóa Chặt Luật Kỹ Thuật iPhone WebKit (45 phút)

### 2.1. Tái sử dụng bộ hiệu ứng chữ Editorial Motion (bắt buộc cho cảm giác sang trọng)
Import (hoặc chuyển sang `templates/shared/` nếu cần) từ `templates/chateau-jardin-ivory/ChateauEditorialMotion.tsx`:
- `ChateauScriptReveal`: chữ viết tay thư pháp lướt nét mực trái → phải với biên âm **`inset(-16% -12% -16% -10%)`** (không bao giờ cắt nét nghiêng hay dấu tiếng Việt).
- `ChateauWordReveal`: đoạn văn (Lời Ngỏ, Chuyện Chúng Mình, Lời Cảm Ơn) hiện nhẹ **từng từ** (tách theo khoảng trắng, không tách từng ký tự).
- `ChateauLineExpand` + `ChateauSoftFade` + `ChateauCascade` (**1 `IntersectionObserver` duy nhất mỗi khối**, không lồng 2 lớp Reveal).

### 2.2. 8 Quy tắc sống còn cho iPhone Safari & Messenger (MUST-DO)
1. **Khóa tĩnh chiều cao `#hero` 1 lần khi mount (`lockedHeroHeight`):**
   - Đo `window.innerHeight` (hoặc `parentElement.clientHeight` khi `contained`) 1 lần trong `useEffect`, kẹp trong `[600, 840]` và gắn `style={{ height: `${lockedHeroHeight}px` }}`.
   - **CẤM** để `#hero` phụ thuộc `100svh` / `100dvh` động sau khi mount (gây nhảy ảnh nền/lâu đài đè chữ khi thanh địa chỉ Messenger/Safari ẩn-hiện).
   - Bật biến `isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730` để thu gọn nhẹ `padding-top` và cỡ chữ trên iPhone Safari/Messenger đang mở thanh công cụ (`664–680px`).
2. **Mount thân thiệp sau khi mở bìa (`{coverGone && <main>}`):**
   - **CẤM** dùng `<main className="hidden">` vì iOS WebKit sẽ làm kẹt `IntersectionObserver` (`opacity: 0`) cho các khối cuối trang.
   - Preload 2–3 asset của section đầu tiên (`#family`) bằng `new Image()` ngay khi `coverOpening === true`, gắn `loading="eager"` và `rootMargin="0px 0px 120px 0px"` cho khối đầu tiên dưới Hero để hiện ra `0ms` không chờ cuộn quá 60%.
3. **Nhịp nghỉ chính xác `0.5s` trước khi Auto-Scroll:**
   - Ngay trong `onClick` mở bìa: phát `inviwedd:open-envelope` (để unlock Audio đồng bộ trên iOS) rồi gọi ngay `experienceRef.current?.stopAutoScroll(false)` (và chặn lại trong `80ms` + khi `parentIsOpened` đổi trong lúc hold).
   - Sau khi hiệu ứng mở bìa hoàn tất (`openMs`), chuyển `coverStage = "opened"`, **giữ yên `scrollY = 0` đúng `500ms`**, rồi mới phát `window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"))`.
4. **Âm thanh mở bìa sạch (không phát đúp / tắt hẳn nếu cần):**
   - Nếu mẫu tắt âm mở bìa: thêm `<template-id>` vào `isSilentCoverTemplate` trong `templates/TemplatePreviewRenderer.tsx`.
   - Nếu dùng Pure Foley: gọi `playCoverSfx(...)` trước `inviwedd:open-envelope`.
5. **Typography tiếng Việt chuẩn:**
   - Tên cô dâu chú rể ở tiêu đề lớn: **3 hàng dọc** (Chú rể / `&` / Cô dâu).
   - Font viết tay đơn-weight (`Great Vibes`, `Picturama Founder`...): luôn `font-normal`, `fontSynthesis: "none"`, `leading-[1.25]+`, không gắn `font-bold`/`font-semibold`.
   - Mọi khung có chữ bên trong (`#family`, `#gift`, `#closing`) phải chừa biên đủ rộng cho **tên dài 4 chữ** (`Nguyễn Thị Như Quỳnh`) và gắn `whitespace-nowrap` cho tiêu đề ngắn 2–3 chữ nằm trong khung nhỏ (như `"Quà Mừng"`).
6. **Chống icon `[?]` ảnh lỗi của iOS Safari (kể cả lỗi 404 từ SSR trước hydration):**
   - Mọi `<img>` đọc từ ảnh khách tải lên (`#story` `imageUrl`, `#album` `gallery`, `storyBgUrl`...) bắt buộc bọc helper `SafeImg` vừa bắt `onError` vừa kiểm tra `el.complete && el.naturalWidth === 0` trong `useEffect([src])` khi mount (lưu `onBroken` qua `ref` để tránh lặp effect), tự chuyển về tranh minh họa hoặc khung nền dự phòng.
   - Nếu mẫu có `PHOTO_OVERRIDES.hero === false`, ưu tiên `galleryPhotos[0]?.url || data.photos.heroUrl`.
   - Ẩn hoàn toàn nút `"Chỉ đường Google Maps"` khi `getEventDirectionsUrl(event)` trả về rỗng.
7. **Chuẩn cấu trúc `CANONICAL_SECTION_ORDER` & tinh gọn mặt thiệp:**
   - Đủ 10 phần chuẩn (`Hero order: -1`, `family`, `map`, `story`, `dresscode` + timeline hỗ trợ tối đa 6 mốc, `calendar`, `gift`, `rsvp`, `album`, `albumQr` độc lập ngoài `<footer>`, `closing` gắn **`id="closing"`** trên `<footer>` với `order: 999`).
   - Duy nhất **1 `id="rsvp"`** (bọc ngoài bằng `<section data-section="rsvp">`, không đặt trùng `id="rsvp"`).
   - Không đưa tên mẫu / `meta.subtitle` / tiếng Anh thừa lên mặt thiệp. Ngày âm bắt buộc qua `formatLunarDateClean(...)`.
   - Mọi `repeat: Infinity` phải kiểm tra `useReducedMotion()`.
8. **Checklist đăng ký đủ 6 file hệ thống:**
   1. `templates/types.ts` (`BaseTemplateId`)
   2. `templates/registry.ts` (metadata, `plan`, `extraFeatureIds`)
   3. `templates/TemplatePreviewRenderer.tsx` (dynamic import + switch + `isSilentCoverTemplate` nếu im lặng)
   4. `config/template-sections.ts` (`TEMPLATE_OVERRIDES` + `PHOTO_OVERRIDES` khớp 100%)
   5. `config/template-features.ts` (mô tả `"Riêng mẫu này"` khớp 1-1 cơ chế thật)
   6. `content/demo.ts` (`STANDARD_PHOTO_SETS` + `NEW_TEMPLATE_DEMO_COUPLES`)

---

## Phase 3 — Kiểm Thử Tự Động & Visual Test Trên 4 Cấu Hình iPhone WebKit (20 phút)

### 3.1. Cổng kiểm tra tĩnh (bắt buộc 0 lỗi, 0 cảnh báo)
```powershell
npx eslint "templates/<template-id>/*.tsx" --max-warnings=0; echo "ESLINT_EXIT=$LASTEXITCODE"; npx tsc --noEmit; echo "TSC_EXIT=$LASTEXITCODE"
```

### 3.2. Chạy 1 lệnh kiểm thử toàn diện trên Playwright WebKit (MUST-DO PROTOCOL)
*(Đảm bảo dev server đang chạy ở `http://localhost:3000`, tuyệt đối không chỉ xem trên giả lập Chrome DevTools vì 90% khách dùng iPhone.)*

```powershell
node ".agents\skills\card-factory\scripts\verify-template-webkit.mjs" `
  --id "<template-id>" `
  --open-ms 2500 `
  --out "<artifact_dir>\scratch\qa_<template-id>"
```

Script này tự động kiểm chứng toàn bộ **6 nhóm tiêu chí**:
1. **4 cấu hình iPhone & Preview thực tế:**
   - `PhoneFrame (?embed=1, 375×760)`: `deltaHeroHandoff === 0px`.
   - `iPhone Safari (390×664 → resize 760)`: `coverCutOffPx === 0px`, nút mở nằm gọn trong viewport, `heroShiftOnUrlBarResize === 0px`.
   - `iPhone Messenger (390×680 → resize 790)`: `heroShiftOnUrlBarResize === 0px`.
   - `iPhone 16 Pro Max (430×830 → resize 910)`: `coverCutOffPx === 0px`, `heroShiftOnUrlBarResize === 0px`.
2. **Nhịp nghỉ `0.5s` trước Auto-Scroll:** đo `scrollY === 0` tại `openMs + 50ms` và `openMs + 380ms`, và `scrollY > 0` sau `openMs + 950ms`.
3. **Audit đủ 10 section (0 kẹt ẩn, 0 cắt chữ):** `stuckH2 === []`, `clippedFrames === []`, `overflow === 0px`, `rsvpCount === 1`, `albumQrInsideFooter === false`, `brokenImgs === []`, `consoleErrors === []`, `failedReqs === []`.
4. **Kiểm thử tương tác thực:** Chạm hộp quà → mở `GiftModal`; chạm ảnh album → mở Lightbox; kiểm tra nút đóng.
5. **Tự động xuất ảnh bìa catalog sạch:** Tạo mới `public/templates/<id>/cover.webp` (`600px`) và `cover-sm.webp` (`360px`) với toàn bộ Navbar / thanh CTA / nút `Tự cuộn` / dev badge đã ẩn sạch.
6. **Cổng Visual Test bắt buộc (Human-like Inspection):**
   - Dùng `read_file` mở xem trực tiếp các ảnh vừa chụp: `safari_664_closed.png`, `safari_664_opened.png`, `promax_830_opened.png`, `sec_family.png`, `sec_dresscode.png`, `sec_album.png`, `sec_closing.png`, và `public/templates/<id>/cover.webp`.
   - Xác nhận bằng mắt: 0 cắt dấu tiếng Việt, 0 họa tiết đè chữ, 0 icon `[?]`, 0 viền halo trắng, 0 UI thừa trong `cover.webp`.

### 3.3. Stress-test dữ liệu thật & edge-case qua `/qa/<id>` (BẮT BUỘC cuối mỗi lần tạo thiệp)
```powershell
node ".agents\skills\card-factory\scripts\verify-template-stress.mjs" `
  --id "<template-id>" `
  --out "<artifact_dir>\scratch\stress_<template-id>"
```
Script này tự động kiểm tra **8 cổng chức năng & chống vỡ layout thực tế** trên Playwright WebKit (`390×844`):
1. **Tên dài 4 chữ + `hostFirst: "bride"`:** kiểm tra `"Nhà Gái"` đứng trước `"Nhà Trai"`, không rớt/cắt chữ (`overflow === 0`).
2. **Sự kiện không có link Google Maps:** `mapBtnCount === 0` (tự ẩn nút chỉ đường).
3. **Ảnh `#story` lỗi 404 từ SSR:** `brokenImgs === []` (helper `SafeImg` bắt cả pre-hydration error, **0 icon `[?]`**).
4. **Album 10 ảnh thật:** kiểm tra hiển thị (với mẫu grid 8 ảnh: `albumImgs === 8`, `albumPlus === "+2"`), mở `Lightbox` và đóng bằng `Escape` (`lightboxOpened === true`, `lightboxClosed === true`).
5. **`GiftModal` VietQR:** mở & đóng thành công (`giftModalOpened === true` sau `1600ms`).
6. **Cấu trúc chuẩn:** `hasClosingId === true`, `albumQrInsideFooter === false`, `rsvpCount === 1`, `stuckH2 === []`, `order` khớp `0..8` + `closing: 999`.
7. **Tích hợp hệ thống:** `/thiep-cuoi` có thẻ mẫu + `cover.webp`, `/tao-thiep?template=<id>` tải sạch `overflow === 0`, `pageErrors === []`.
8. **Báo cáo rõ trạng thái Production:** mở kiểm tra trực quan các ảnh `stress_family.png`, `stress_map.png`, `stress_story.png`, `stress_album.png` qua `read_file`; nói rõ với người dùng mẫu **đang verified ở local** hay **đã kiểm tra trực tiếp sau khi deploy lên `https://inviwedd.date`**.
