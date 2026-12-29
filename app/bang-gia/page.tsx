import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { LandingFooter } from "@/components/landing/footer";
import { LandingNavbar } from "@/components/landing/navbar";
import { JsonLd } from "@/components/tools/JsonLd";
import { ToolFaqSection } from "@/components/tools/ToolFaqSection";
import { PRICING_ROWS, PRICING_TIERS, TOTAL_TEMPLATE_COUNT } from "@/config/pricing";
import {
  resolveAppBaseUrl,
  SITE_LINKS,
  SITE_NAME,
  toAbsoluteSiteUrl,
  ZALO_SUPPORT_URL,
} from "@/config/site";

const pageDescription =
  "Bảng giá thiệp cưới online Inviwedd minh bạch, thanh toán một lần: Gói Miễn phí 0đ (20 khách), Gói Standard 159.000đ (tặng 2 thiệp Nhà Trai & Nhà Gái), Gói Pro 399.000đ (LED & check-in QR).";

const PRICING_FAQS = [
  {
    question: "Giá thiệp cưới online Inviwedd tính theo tháng hay thanh toán một lần?",
    answer:
      "Thanh toán một lần duy nhất qua chuyển khoản VietQR tự động (kích hoạt trong 1–3 giây). Không tự động gia hạn, không phí ẩn.",
  },
  {
    question: "Gói Standard 159.000đ có thực sự gồm 2 thiệp riêng cho Nhà Trai và Nhà Gái không?",
    answer:
      "Có. Bạn được tạo 2 thiệp độc lập với giờ tiệc, địa điểm, thứ tự phụ huynh và danh sách khách mời riêng biệt, đồng thời dùng chung toàn bộ ảnh cưới đã tải lên.",
  },
  {
    question: "Tôi có thể dùng thử gói Miễn phí rồi nâng cấp sau mà không mất dữ liệu không?",
    answer:
      "Có. Toàn bộ nội dung thiệp, danh sách khách mời, phản hồi RSVP và các đường link đã gửi qua Zalo đều được giữ nguyên 100% khi nâng cấp lên Standard hoặc Pro.",
  },
  {
    question: "Có hỗ trợ hoàn tiền nếu gặp sự cố kỹ thuật không?",
    answer:
      "Inviwedd áp dụng chính sách hoàn tiền 100% khi phát sinh sự cố kỹ thuật không thể khắc phục thuộc trách nhiệm hệ thống. Xem chi tiết tại trang Chính sách đổi trả & Hoàn tiền.",
  },
] as const;

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Bảng giá thiệp cưới online — Miễn phí, Standard 159K & Pro 399K",
  description: pageDescription,
  alternates: {
    canonical: toAbsoluteSiteUrl(SITE_LINKS.pricing),
    languages: {
      "vi-VN": toAbsoluteSiteUrl(SITE_LINKS.pricing),
    },
  },
  openGraph: {
    title: `Bảng giá thiệp cưới online | ${SITE_NAME}`,
    description: pageDescription,
    type: "website",
    locale: "vi_VN",
    url: toAbsoluteSiteUrl(SITE_LINKS.pricing),
    siteName: SITE_NAME,
    images: [
      {
        url: toAbsoluteSiteUrl("/images/og-cover.png"),
        width: 1200,
        height: 630,
        alt: `Bảng giá thiệp cưới online ${SITE_NAME}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Bảng giá thiệp cưới online | ${SITE_NAME}`,
    description: pageDescription,
    images: [toAbsoluteSiteUrl("/images/og-cover.png")],
  },
};

export default function PricingPage() {
  const siteUrl = resolveAppBaseUrl().replace(/\/+$/, "");
  const pageUrl = toAbsoluteSiteUrl(SITE_LINKS.pricing);
  const tiers = PRICING_TIERS.filter((tier) => !tier.hidden);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `Bảng giá thiệp cưới online ${SITE_NAME}`,
        description: pageDescription,
        url: pageUrl,
        inLanguage: "vi-VN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: {
          "@type": "Product",
          name: `Thiệp cưới online ${SITE_NAME}`,
          description: pageDescription,
          brand: { "@id": `${siteUrl}/#organization` },
          offers: tiers.map((tier) => ({
            "@type": "Offer",
            name: tier.name,
            description: tier.tagline,
            price: tier.id === "free" ? "0" : tier.id === "pro" ? "159000" : "399000",
            priceCurrency: "VND",
            availability: "https://schema.org/InStock",
            url: pageUrl,
          })),
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: PRICING_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Bảng giá", item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A]">
      <JsonLd data={jsonLd} />
      <LandingNavbar />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C24] uppercase">
            CHI PHÍ MINH BẠCH · THANH TOÁN 1 LẦN
          </p>
          <h1 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#1F1D1A] sm:text-5xl">
            Bảng giá thiệp cưới online{" "}
            <span className="italic text-[#7A1C24]">{SITE_NAME}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#6B655E] sm:text-base">
            Bắt đầu miễn phí cho 20 khách mời đầu tiên. Gói Standard 159.000đ tặng sẵn 2
            thiệp riêng cho Nhà Trai &amp; Nhà Gái, mở toàn bộ {TOTAL_TEMPLATE_COUNT} mẫu
            hiện có và không giới hạn khách mời.
          </p>
        </header>

        {/* 3 gói dịch vụ */}
        <section
          aria-label="Các gói dịch vụ"
          className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {tiers.map((tier) => {
            const isStandard = tier.id === "pro";
            const isPro = tier.id === "vip";
            return (
              <article
                key={tier.id}
                className={
                  isPro
                    ? "flex flex-col rounded-2xl border border-[#D8B15B]/60 bg-[#141210] p-6 text-[#FAF8F5] sm:p-8"
                    : isStandard
                      ? "flex flex-col rounded-2xl border-2 border-[#7A1C24] bg-white p-6 shadow-md sm:p-8"
                      : "flex flex-col rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl font-semibold">{tier.name}</h2>
                  {tier.badge && (
                    <span
                      className={
                        isPro
                          ? "rounded-full border border-[#D8B15B]/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#D8B15B] uppercase"
                          : "rounded-full bg-[#7A1C24] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase"
                      }
                    >
                      {tier.badge}
                    </span>
                  )}
                </div>

                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isPro ? "text-[#FAF8F5]/75" : "text-[#6B655E]"
                  }`}
                >
                  {tier.tagline}
                </p>

                <div className="mt-5">
                  {tier.originalPrice && (
                    <p
                      className={`text-xs line-through tabular-nums ${
                        isPro ? "text-[#FAF8F5]/50" : "text-[#6B655E]"
                      }`}
                    >
                      {tier.originalPrice}
                    </p>
                  )}
                  <p className="font-sans text-4xl font-bold tabular-nums">
                    {tier.price}
                    {tier.id !== "free" && (
                      <span
                        className={`ml-1 text-xs font-normal ${
                          isPro ? "text-[#FAF8F5]/65" : "text-[#6B655E]"
                        }`}
                      >
                        / lần
                      </span>
                    )}
                  </p>
                  {tier.promoNote && (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        isPro ? "text-[#D8B15B]" : "text-[#8A6838]"
                      }`}
                    >
                      {tier.promoNote}
                    </p>
                  )}
                </div>

                <Link
                  href={
                    tier.id === "free"
                      ? SITE_LINKS.createWedding
                      : `${SITE_LINKS.createWedding}?plan=${tier.id}`
                  }
                  className={
                    isPro
                      ? "mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#D8B15B] text-sm font-semibold text-[#141210] transition-colors hover:bg-[#E5C173]"
                      : isStandard
                        ? "mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#7A1C24] text-sm font-semibold text-white transition-colors hover:bg-[#5E141B]"
                        : "mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#1F1D1A] text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#1F1D1A] hover:text-white"
                  }
                >
                  <span>{tier.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <ul className="mt-6 space-y-2.5 border-t border-current/10 pt-5 text-xs">
                  {PRICING_ROWS.slice(0, 5).map((row) => (
                    <li key={row.id} className="flex items-start gap-2">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isPro ? "text-[#D8B15B]" : "text-[#7A1C24]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        <strong>{row.feature}:</strong> {row.values[tier.id].text}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>

        {/* Bảng so sánh chi tiết luôn hiển thị trong HTML */}
        <section className="mt-14" aria-labelledby="compare-matrix-heading">
          <h2
            id="compare-matrix-heading"
            className="text-center font-serif text-2xl font-normal text-[#1F1D1A] sm:text-3xl"
          >
            So sánh chi tiết 18 quyền lợi giữa 3 gói
          </h2>
          <p className="mt-2 text-center text-xs text-[#6B655E] sm:text-sm">
            Bạn có thể dùng thử mẫu Standard 5 ngày miễn phí (tối đa 10 khách mời &amp; 50 lượt xem link chung) trước khi nâng cấp.
          </p>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#E8E2D9] bg-white shadow-xs">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E8E2D9] bg-[#FAF8F5] text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                  <th className="px-4 py-3.5">Quyền lợi</th>
                  <th className="px-4 py-3.5 text-center">Miễn phí (0đ)</th>
                  <th className="bg-[#FDF6F6] px-4 py-3.5 text-center text-[#7A1C24]">
                    Standard (159.000đ)
                  </th>
                  <th className="px-4 py-3.5 text-center">Pro (399.000đ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D9]/70">
                {PRICING_ROWS.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-4 py-3 font-medium text-[#1F1D1A]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 text-center text-[#6B655E]">
                      {row.values.free.text}
                    </td>
                    <td className="bg-[#FDF6F6]/70 px-4 py-3 text-center font-medium text-[#7A1C24]">
                      {row.values.pro.text}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-[#1F1D1A]">
                      {row.values.vip.text}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Dịch vụ bổ sung */}
        <section className="mt-10 rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#7A1C24] uppercase">
                DỊCH VỤ LÀM HỘ &amp; THIẾT KẾ RIÊNG
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal text-[#1F1D1A]">
                Hỗ trợ làm hộ trọn gói (+149.000đ) &amp; Thiết kế độc quyền
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B655E]">
                Tùy chỉnh theo mẫu có sẵn (699.000đ – 990.000đ, đã gồm gói Pro + làm hộ)
                hoặc thiết kế độc quyền theo ý tưởng riêng của hai bạn. Xem thêm{" "}
                <Link
                  href={SITE_LINKS.policyRefund}
                  className="font-medium text-[#7A1C24] underline underline-offset-4"
                >
                  Chính sách đổi trả &amp; hoàn tiền
                </Link>
                .
              </p>
            </div>
            <a
              href={ZALO_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#7A1C24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5E141B]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Nhắn Zalo tư vấn</span>
            </a>
          </div>
        </section>

        <div className="mx-auto mt-10 max-w-3xl">
          <ToolFaqSection
            title="Câu hỏi thường gặp về bảng giá"
            items={[...PRICING_FAQS]}
          />
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
