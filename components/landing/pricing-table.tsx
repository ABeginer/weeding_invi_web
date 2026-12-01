"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { LANDING_COPY } from "@/config/landing";
import { PRICING_ROWS } from "@/config/pricing";
import { SITE_LINKS, ZALO_SUPPORT_URL } from "@/config/site";
import { buildLoginHref } from "@/lib/auth-url";
import { isEmbeddedInAppBrowser } from "@/lib/user-agent";
import type { WeddingPlan } from "@/lib/types";
import { FeatureInfoPopover } from "@/components/pricing/FeatureInfoPopover";
import { ScrollReveal } from "./scroll-reveal";

interface PricingTableProps {
  isAuthenticated: boolean;
  onSelectPaidPlan: (plan: Exclude<WeddingPlan, "free">) => void;
}

const INFO_POPOVER_TEXTS = {
  salutation:
    "Gửi 1 link riêng cho từng khách, thiệp và ảnh xem trước trên Zalo tự hiện đúng vai vế (Chú Bảy, Sếp, Bạn thân...).",
  music:
    "Tự tải lên bài hát kỷ niệm của hai bạn (MP3) để phát ngay khi khách chạm mở phong bì.",
  qrOnlineAlbum:
    "Khách mời quét mã QR trên thiệp để xem và gửi trực tiếp tối đa 30 ảnh kỷ niệm vào Album cưới online (không cần cài app hay đăng nhập). Nâng cấp gói Pro để mở rộng lên 300 ảnh và chiếu trực tiếp lên màn hình LED sân khấu.",
  excel:
    "Tải toàn bộ danh sách xác nhận tham dự & thực đơn mặn/chay ra file Excel chuẩn tiếng Việt chỉ với 1 chạm.",
  secondWedding:
    "Đã mua gói Standard, bạn có thể nhân bản 1 chạm ra thêm 1 thiệp riêng cho Nhà Gái hoặc Nhà Trai (khác giờ tiệc, địa điểm, thứ tự phụ huynh) mà dùng chung toàn bộ ảnh cưới đã tải lên — chỉ thêm 39.000đ thay vì mua mới 159.000đ.",
  boardingPass:
    "Mỗi khách nhận sẵn số bàn trên thiệp mời điện tử; lễ tân chỉ cần dùng điện thoại quét mã là biết ngay khách ngồi bàn nào, khỏi dò sổ giấy.",
  livePhotoWall:
    "Khách đến dự chỉ cần quét mã QR đặt trên bàn tiệc để gửi ảnh kỷ niệm chụp tại sảnh — ảnh sẽ tự động hiện lên màn hình lớn (bạn có thể bật duyệt trước khi chiếu). Kèm file in bảng QR và tải trọn bộ ảnh.",
  familyPin:
    "Gửi link riêng kèm mã 4 số cho phụ dâu/người thân giúp duyệt ảnh và điểm danh khách, không cần đưa tài khoản chính của bạn.",
} as const;

export function PricingTable({
  isAuthenticated,
  onSelectPaidPlan,
}: PricingTableProps) {
  const copy = LANDING_COPY.pricing;
  const [mobileTier, setMobileTier] = React.useState<"free" | "pro" | "vip">("pro");
  const [showCompareMatrix, setShowCompareMatrix] = React.useState(false);

  const handleChoosePaidPlan = (plan: "pro" | "vip") => {
    if (!isAuthenticated) {
      // Auth0 endpoint yêu cầu full-page navigation thay vì RSC router.push để tránh lỗi CORS
      window.location.assign(
        buildLoginHref(`/?pay=${plan}`, {
          inAppBrowser: isEmbeddedInAppBrowser(),
        }),
      );
      return;
    }
    onSelectPaidPlan(plan);
  };

  return (
    <section
      id="bang-gia"
      className="scroll-mt-14 border-b border-[#E8E2D9] bg-[#FAF8F5] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs sm:text-[13px] font-semibold tracking-[0.14em] text-[#7A1C24] uppercase">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#1F1D1A] sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#6B655E]">
            {copy.description}
          </p>
        </ScrollReveal>

        {/* Mobile Quick Tier Switcher (< lg) */}
        <div
          role="tablist"
          aria-label="Chọn gói dịch vụ"
          className="mx-auto mt-8 grid max-w-sm grid-cols-3 rounded-full border border-[#E8E2D9] bg-white p-1 shadow-2xs lg:hidden"
        >
          {(
            [
              { id: "free", label: "Miễn phí" },
              { id: "pro", label: "Standard ★" },
              { id: "vip", label: "Pro" },
            ] as const
          ).map((tier) => {
            const isSelected = mobileTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setMobileTier(tier.id)}
                className={`h-9 cursor-pointer rounded-full px-2 text-xs font-semibold transition-all touch-manipulation ${
                  isSelected
                    ? tier.id === "vip"
                      ? "bg-[#141210] text-[#D8B15B] shadow-2xs"
                      : "bg-[#7A1C24] text-white shadow-2xs"
                    : "text-[#6B655E] hover:text-[#1F1D1A]"
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>

        {/* 3-Tier Grid Layout */}
        <div className="mx-auto mt-8 grid max-w-6xl grid-cols-1 items-stretch gap-6 lg:mt-12 lg:grid-cols-3 lg:gap-8">
          {/* Card 1 — Gói Miễn phí */}
          <article
            className={
              mobileTier === "free" ? "flex h-full flex-col" : "hidden h-full flex-col lg:flex"
            }
          >
            <div className="flex h-full flex-1 flex-col rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8 shadow-xs">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#1F1D1A]">
                  Gói Miễn phí
                </h3>
                <p className="mt-1 text-xs text-[#6B655E] leading-relaxed">
                  Trải nghiệm đầy đủ trước khi quyết định.
                </p>

                {/* Price */}
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-sans text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1D1A] tabular-nums lining-nums">
                    0đ
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6B655E] tracking-wide">
                  Dùng thử đầy đủ tính năng cơ bản
                </p>

                {/* CTA Directly under price */}
                <Link
                  href={SITE_LINKS.createWedding}
                  className="mt-6 flex h-11 w-full items-center justify-center rounded-full border border-[#1F1D1A] bg-transparent text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#1F1D1A] hover:text-[#FAF8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F1D1A]"
                >
                  Dùng miễn phí
                </Link>
              </div>

              {/* Divider */}
              <div className="my-6 border-t border-[#E8E2D9]" />

              {/* Features List */}
              <ul className="flex-1 space-y-3.5 text-xs text-[#1F1D1A]">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>Tối đa 20 khách mời</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <div className="flex items-center gap-1.5">
                    <span>Tự đổi xưng hô &amp; Preview Zalo</span>
                    <FeatureInfoPopover
                      title="Tự đổi xưng hô & Preview Zalo"
                      content={INFO_POPOVER_TEXTS.salutation}
                      variant="light"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>Mẫu thiệp cơ bản</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>5 ảnh cưới</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>Lưu trữ 6 tháng</span>
                </li>
              </ul>
            </div>
          </article>

          {/* Card 2 — Gói Standard (Highlighted Primary) */}
          <article
            className={
              mobileTier === "pro"
                ? "relative flex h-full flex-col"
                : "relative hidden h-full flex-col lg:flex"
            }
          >
            {/* Top Badge */}
            <span className="absolute -top-3.5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[#C8AD7F]/60 bg-[#7A1C24] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#FAF8F5] uppercase shadow-sm whitespace-nowrap">
              PHỔ BIẾN NHẤT
            </span>

            <div className="flex h-full flex-1 flex-col rounded-2xl border-2 border-[#7A1C24] bg-white p-6 sm:p-8 shadow-md relative">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#1F1D1A]">
                  Gói Standard
                </h3>
                <p className="mt-1 text-xs text-[#6B655E] leading-relaxed">
                  Trọn vẹn cho khâu mời cưới &amp; chốt mâm tiệc.
                </p>

                {/* Launch Promo Price */}
                <div className="mt-5 flex flex-wrap items-baseline gap-2">
                  <span className="font-sans text-sm font-normal text-[#6B655E] line-through tabular-nums lining-nums decoration-[#7A1C24]/60">
                    199.000đ
                  </span>
                  <span className="font-sans text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1D1A] tabular-nums lining-nums">
                    159.000đ
                  </span>
                  <span className="font-sans text-sm font-normal text-[#6B655E]">
                    / lần
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#8A6838] tracking-wide">
                  Ưu đãi giai đoạn ra mắt
                </p>

                {/* CTA Directly under price */}
                <button
                  type="button"
                  onClick={() => handleChoosePaidPlan("pro")}
                  className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#7A1C24] text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#5E141B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24] shadow-xs"
                >
                  Chọn gói Standard
                </button>
              </div>

              {/* Divider */}
              <div className="my-6 border-t border-[#E8E2D9]" />

              {/* Features List */}
              <ul className="flex-1 space-y-3.5 text-xs text-[#1F1D1A]">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span className="font-semibold text-[#1F1D1A]">
                    Không giới hạn khách mời
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>Toàn bộ 41+ mẫu thiệp</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <div className="flex items-center gap-1.5">
                    <span>Upload nhạc nền riêng</span>
                    <FeatureInfoPopover
                      title="Upload nhạc nền riêng"
                      content={INFO_POPOVER_TEXTS.music}
                      variant="light"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>50 ảnh album cưới HD &amp; 2 ảnh VietQR</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <div className="flex items-center gap-1.5 font-medium text-[#1F1D1A]">
                    <span>Album QR khách gửi ảnh (tối đa 30 ảnh)</span>
                    <FeatureInfoPopover
                      title="Album QR khách gửi ảnh"
                      content={INFO_POPOVER_TEXTS.qrOnlineAlbum}
                      variant="light"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <div className="flex items-center gap-1.5">
                    <span>Xuất danh sách Excel</span>
                    <FeatureInfoPopover
                      title="Xuất danh sách Excel"
                      content={INFO_POPOVER_TEXTS.excel}
                      variant="light"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <span>Lưu trữ 2 năm</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" />
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center rounded-md border border-[#C8AD7F]/60 bg-[#FAF3E3] px-2 py-0.5 font-semibold text-[#7A1C24]">
                      +39.000đ cho thiệp thứ 2 (tách Nhà Trai / Nhà Gái)
                    </span>
                    <FeatureInfoPopover
                      title="Nhân bản thiệp thứ 2 (+39.000đ)"
                      content={INFO_POPOVER_TEXTS.secondWedding}
                      variant="light"
                    />
                  </div>
                </li>
              </ul>
            </div>
          </article>

          {/* Card 3 — Gói Pro (Editorial Black-Gold Ink) */}
          <article
            className={
              mobileTier === "vip"
                ? "relative flex h-full flex-col"
                : "relative hidden h-full flex-col lg:flex"
            }
          >
            {/* Top Badge */}
            <span className="absolute -top-3.5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[#D8B15B]/70 bg-[#141210] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#D8B15B] uppercase shadow-xs whitespace-nowrap">
              TRẢI NGHIỆM SẢNH TIỆC
            </span>

            <div className="flex h-full flex-1 flex-col rounded-2xl border border-[#D8B15B]/50 bg-[#141210] p-6 sm:p-8 text-[#FAF8F5] relative shadow-lg">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#FAF8F5]">
                  Gói Pro
                </h3>
                <p className="mt-1 text-xs text-[#FAF8F5]/70 leading-relaxed">
                  Tương tác trực tiếp trên màn hình LED tại nhà hàng.
                </p>

                {/* Launch Promo Price */}
                <div className="mt-5 flex flex-wrap items-baseline gap-2">
                  <span className="font-sans text-sm font-normal text-[#FAF8F5]/50 line-through tabular-nums lining-nums decoration-[#B89B72]">
                    499.000đ
                  </span>
                  <span className="font-sans text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF8F5] tabular-nums lining-nums">
                    399.000đ
                  </span>
                  <span className="font-sans text-sm font-normal text-[#FAF8F5]/70">
                    / lần
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#B89B72] tracking-wide">
                  Ưu đãi giai đoạn ra mắt
                </p>

                {/* CTA Directly under price */}
                <button
                  type="button"
                  onClick={() => handleChoosePaidPlan("vip")}
                  className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#D8B15B] text-sm font-semibold text-[#141210] transition-colors hover:bg-[#E5C173] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B15B] shadow-xs"
                >
                  Chọn gói Pro
                </button>
              </div>

              {/* Divider */}
              <div className="my-6 border-t border-[#B89B72]/20" />

              {/* Subheading for Pro additions */}
              <p className="text-[11px] italic text-[#B89B72] pb-1">
                Mọi tính năng gói Standard, cộng thêm:
              </p>

              {/* Features List */}
              <ul className="flex-1 space-y-3.5 text-xs text-[#FAF8F5]">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B72]" />
                  <div className="flex items-center gap-1.5 font-semibold text-[#FAF8F5]">
                    <span>Vé mời số bàn &amp; Check-in bằng mã QR</span>
                    <FeatureInfoPopover
                      title="Vé mời số bàn & Check-in bằng mã QR"
                      content={INFO_POPOVER_TEXTS.boardingPass}
                      variant="dark"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B72]" />
                  <div className="flex items-center gap-1.5 font-semibold text-[#FAF8F5]">
                    <span>Chiếu ảnh khách chụp trực tiếp lên màn hình LED</span>
                    <FeatureInfoPopover
                      title="Chiếu ảnh khách chụp trực tiếp lên màn hình LED"
                      content={INFO_POPOVER_TEXTS.livePhotoWall}
                      variant="dark"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B72]" />
                  <div className="flex items-center gap-1.5 font-semibold text-[#FAF8F5]">
                    <span>Nhờ người nhà hỗ trợ bằng mã PIN 4 số</span>
                    <FeatureInfoPopover
                      title="Nhờ người nhà hỗ trợ bằng mã PIN 4 số"
                      content={INFO_POPOVER_TEXTS.familyPin}
                      variant="dark"
                    />
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B72]" />
                  <span>
                    Xuất file in bảng QR để bàn (A5/A6) &amp; Tải trọn bộ ảnh (.ZIP)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B72]" />
                  <span>
                    100 ảnh album cưới HD &amp; Lưu trữ <strong className="font-semibold text-[#FAF8F5]">3 năm</strong>
                  </span>
                </li>
              </ul>
            </div>
          </article>
        </div>

        {/* Bảng so sánh chi tiết 3 gói (có thể mở rộng) */}
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setShowCompareMatrix((v) => !v)}
            aria-expanded={showCompareMatrix}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E2D9] bg-white px-5 py-2 text-xs font-semibold text-[#1F1D1A] shadow-2xs transition hover:border-[#7A1C24]/40 hover:text-[#7A1C24]"
          >
            <span>
              {showCompareMatrix
                ? "Ẩn bảng so sánh chi tiết"
                : "So sánh chi tiết 3 gói (Miễn phí · Standard · Pro)"}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showCompareMatrix ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
          <p className="mt-2 text-[11px] text-[#6B655E]">
            Mẹo: Bạn có thể chọn mẫu Standard để <strong>dùng thử 5 ngày miễn phí</strong> (tối đa 10 khách mời &amp; 50 lượt xem link chung) trước khi quyết định nâng cấp.
          </p>
        </div>

        {showCompareMatrix && (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E8E2D9] bg-white shadow-2xs">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8E2D9] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-wide text-[#6B655E]">
                  <th className="px-4 py-3">Quyền lợi</th>
                  <th className="px-4 py-3 text-center">Miễn phí</th>
                  <th className="px-4 py-3 text-center text-[#7A1C24]">Standard (159k)</th>
                  <th className="px-4 py-3 text-center">Pro (399k)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D9]/70">
                {PRICING_ROWS.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-4 py-2.5 font-medium text-[#1F1D1A]">{row.feature}</td>
                    <td className="px-4 py-2.5 text-center text-[#6B655E]">
                      {row.values.free.text}
                    </td>
                    <td className="px-4 py-2.5 text-center font-medium text-[#7A1C24]">
                      {row.values.pro.text}
                    </td>
                    <td className="px-4 py-2.5 text-center font-medium text-[#1F1D1A]">
                      {row.values.vip.text}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Note Below Grid */}
        <p className="mt-8 text-center text-xs text-[#6B655E] max-w-2xl mx-auto leading-relaxed">
          Thanh toán một lần duy nhất · Kích hoạt nhanh qua chuyển khoản · Cần tư vấn chọn gói?{" "}
          <a
            href={ZALO_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#7A1C24] hover:underline"
          >
            <span>Nhắn Zalo hỗ trợ ngay</span>
            <span aria-hidden="true">→</span>
          </a>
        </p>
        <div className="mt-3 text-center">
          <a
            href={ZALO_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-4 py-1.5 text-xs text-[#57524C] transition hover:border-[#7A1C24]/35 hover:text-[#7A1C24]"
          >
            <span>Bận rộn? Nhờ Inviwedd làm hộ trọn gói trong 30 phút</span>
            <span className="font-semibold text-[#7A1C24]">· Nhắn Zalo gửi ảnh &amp; thông tin →</span>
          </a>
        </div>
      </div>
    </section>
  );
}
