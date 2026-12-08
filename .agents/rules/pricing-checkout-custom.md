# Quy chuẩn Pricing, Checkout, Cô lập Mẫu Độc quyền & UI Bảng giá

Các quy chuẩn bổ sung cho `AGENTS.md` áp dụng cho luồng Pricing, Thanh toán PayOS, Thiết kế riêng và Unit Test trên `wedding_invi_web`.

## 1. Ngôn ngữ & Trình bày Bảng giá / Banner Dịch vụ (Tiếng Việt là chính)
- Mọi tiêu đề, mô tả, nút CTA trên Landing Page, Bảng giá và Banner dịch vụ bắt buộc lấy **tiếng Việt tự nhiên làm chính**; thuật ngữ tiếng Anh (ví dụ: *Semi-Custom*, *Bespoke*) chỉ để phụ trong ngoặc đơn nếu cần thiết, cấm dùng làm tiêu đề chính.
- **UI Bảng giá 3 cột (Desktop & Mobile):**
  - Tránh rớt 1 chữ đơn (*orphan word*) ở tagline các cột gói cước.
  - Đặt giá gốc gạch ngang ở hàng nhỏ phía trên, giữ giá chính và `/ lần` ngang hàng (`whitespace-nowrap`) để khối giá chắc chắn và thẳng hàng.
  - Tạo điểm nhấn thị giác cho gói **Standard** (`lg:-translate-y-2` + bóng đổ sắc đỏ đô nhẹ) nổi bật hơn thẻ Pro nền đen.
- **Bảng so sánh chi tiết:**
  - Ô `"Không có"` / `"Không hỗ trợ"` ở cột Standard bắt buộc dùng màu xám nhạt (`text-[#9A938B] font-normal`), cấm tô đỏ đô giống các tính năng có hỗ trợ.
  - Phủ nền kem hồng siêu mờ (`bg-[#FDF6F6]`) dọc suốt cột `STANDARD (159K)` để dễ dò hàng.
  - Giữ thông số lượt xem, lưu trữ và quyền lợi đồng bộ 100% giữa `config/pricing.ts`, `components/landing/pricing-table.tsx` và `components/landing/faq.tsx`.

## 2. Gói Standard 159k (2 Thiệp), Watermark Free & Order Bump (+149k)
- **Standard (`pro`) 159.000đ = Tặng sẵn 2 thiệp riêng (Nhà Trai & Nhà Gái):** `POST /api/weddings/[id]/clone-second` tạo thiệp con trực tiếp ở `plan: "pro"` (`SECOND_WEDDING_ADDON_PRICE = 0`), không thu phụ phí 39k; tự nâng thiệp phụ cũ đang ở `free` lên `pro`.
- **Watermark gói Miễn phí (`FreeWatermarkBadge`):** Ưu tiên Pure Server Component (`0 KB` JS), đặt `pointer-events-none` trên wrapper ngoài, **cấm `backdrop-blur`** (dùng nền đặc + `transform: translateZ(0)`), chỉ hiển thị trên `/w/[slug]` & `/m/[slug]` khi `plan === "free" && trialState.mode !== "trial_active"`.
- **Order Bump `+149.000đ` Hỗ trợ làm hộ:**
  - Luôn tính tổng `amount_vnd` hoàn toàn ở server (`lib/server/payments.ts` -> `calculateOrderTotalAmount`); tái sử dụng đơn `pending` phải khớp đồng thời `(wedding_id, plan, amount_vnd)`.
  - Mọi query đọc/ghi cột mới (`include_concierge`, `concierge_fee_vnd`) phải có fallback bắt mã lỗi Postgres `42703` / `PGRST204` phòng trường hợp DB chưa kịp chạy migration.
  - Tại mọi Checkout Modal (`PaymentTransferModal`, `UpgradeModal`), bắt buộc dùng `orderRequestSeqRef` tăng tuần tự để loại bỏ response cũ đến trễ (chống hiện mã VietQR sai số tiền khi khách tick/bỏ tick Order Bump hoặc đổi gói nhanh).

## 3. Cô lập Mẫu Độc quyền (`isPrivate`) & Bảo vệ `content.customTheme`
- **Mẫu thiết kế độc quyền (`isPrivate: true`):** Cấm để lọt ra bất kỳ danh sách công khai hoặc API tạo/đổi mẫu nào. Phải lọc `!tpl.isPrivate` đồng bộ tại: `templates/registry.ts` (`filterPublicTemplates`, `HERO_PREVIEW_TEMPLATES`, `getTemplateCollection`, `SELECTABLE_DASHBOARD_TEMPLATES`), `app/mau/[templateId]/page.tsx`, `app/sitemap.ts`, `components/dashboard/WeddingInfoEditor.tsx`, `POST /api/weddings`, và `PATCH /api/weddings/[id]/content` (chỉ giữ nếu `keepingAssignedTemplate`).
- **Tùy chỉnh theo mẫu có sẵn (`weddings.content.customTheme`):**
  - Cấm sửa file template dùng chung cho 1 cặp đôi; chỉ lưu ghi đè trong JSONB `content.customTheme`.
  - `customTheme` là trường do admin/server quản lý: trong `PATCH /api/weddings/[id]/content` bắt buộc `delete mergedContent.customTheme` và khôi phục `previousContent.customTheme` (giống `photoModeration` / `suspended`) để chặn user tự ghi đè hoặc IDOR chéo `/media/weddings/...`.
  - Mọi trường trong `customTheme` phải qua `normalizeCustomTheme` (`lib/custom-theme.ts`): chỉ nhận hex `#RGB`/`#RRGGBB` và URL `https://` hoặc `/media/` / `/templates/`, chặn tuyệt đối `data:image/svg+xml`, `javascript:` và path traversal `..`.

## 4. Pure Helpers & Unit Test (`node --test`)
- Mọi module pure logic được import trực tiếp bởi `tests/*.test.ts` (chạy bằng `node --test` trên Node 22) phải tách không phụ thuộc alias `@/` và dùng rõ đuôi `.ts` cho relative import (`allowImportingTsExtensions: true` trong `tsconfig.json`).
