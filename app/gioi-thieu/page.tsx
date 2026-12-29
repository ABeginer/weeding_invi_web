import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { LandingFooter } from "@/components/landing/footer";
import { LandingNavbar } from "@/components/landing/navbar";
import { JsonLd } from "@/components/tools/JsonLd";
import { FREE_TEMPLATE_COUNT, TOTAL_TEMPLATE_COUNT } from "@/config/pricing";
import {
  resolveAppBaseUrl,
  SITE_CONFIG,
  SITE_LINKS,
  SITE_NAME,
  SUPPORT_EMAIL,
  toAbsoluteSiteUrl,
  ZALO_SUPPORT_URL,
} from "@/config/site";
import { LEGAL_INFO } from "@/lib/legal-config";

const pageDescription =
  "Inviwedd là nền tảng tạo thiệp cưới online và thiệp cưới điện tử chuẩn lễ nghĩa Việt Nam: cá nhân hóa tên từng khách gửi Zalo, RSVP, mừng cưới VietQR và trình chiếu LED.";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Giới thiệu Inviwedd — Nền tảng thiệp cưới online chuẩn lễ nghĩa",
  description: pageDescription,
  alternates: {
    canonical: toAbsoluteSiteUrl(SITE_LINKS.about),
    languages: {
      "vi-VN": toAbsoluteSiteUrl(SITE_LINKS.about),
    },
  },
  openGraph: {
    title: `Giới thiệu ${SITE_NAME} — Nền tảng thiệp cưới online chuẩn lễ nghĩa`,
    description: pageDescription,
    type: "website",
    locale: "vi_VN",
    url: toAbsoluteSiteUrl(SITE_LINKS.about),
    siteName: SITE_NAME,
    images: [
      {
        url: toAbsoluteSiteUrl("/images/og-cover.png"),
        width: 1200,
        height: 630,
        alt: `Giới thiệu ${SITE_NAME}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Giới thiệu ${SITE_NAME} — Nền tảng thiệp cưới online chuẩn lễ nghĩa`,
    description: pageDescription,
    images: [toAbsoluteSiteUrl("/images/og-cover.png")],
  },
};

export default function AboutPage() {
  const siteUrl = resolveAppBaseUrl().replace(/\/+$/, "");
  const pageUrl = toAbsoluteSiteUrl(SITE_LINKS.about);
  const organizationId = `${siteUrl}/#organization`;
  const sameAs = [
    ZALO_SUPPORT_URL,
    ...(SITE_CONFIG.contactFacebook.trim()
      ? [SITE_CONFIG.contactFacebook.trim()]
      : []),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: `Giới thiệu ${SITE_NAME}`,
        description: pageDescription,
        url: pageUrl,
        inLanguage: "vi-VN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": organizationId },
      },
      {
        "@type": "Organization",
        "@id": organizationId,
        name: SITE_NAME,
        url: siteUrl,
        logo: toAbsoluteSiteUrl("/icon.png"),
        description: pageDescription,
        email: SUPPORT_EMAIL,
        areaServed: "VN",
        founder: {
          "@type": "Person",
          name: LEGAL_INFO.ownerName,
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: LEGAL_INFO.address,
          addressCountry: "VN",
        },
        sameAs,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Giới thiệu", item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A]">
      <JsonLd data={jsonLd} />
      <LandingNavbar />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <header className="text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C24] uppercase">
            VỀ {SITE_NAME.toUpperCase()}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#1F1D1A] sm:text-5xl">
            Nền tảng thiệp cưới online{" "}
            <span className="italic text-[#7A1C24]">chuẩn lễ nghĩa Việt Nam</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#6B655E] sm:text-base">
            {pageDescription}
          </p>
        </header>

        {/* Số liệu thực tế của nền tảng */}
        <section
          aria-label="Thông tin tổng quan nền tảng"
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-[#E8E2D9] bg-white p-6 text-center">
            <p className="font-serif text-4xl font-semibold text-[#7A1C24] tabular-nums">
              {TOTAL_TEMPLATE_COUNT}+
            </p>
            <p className="mt-1 text-xs font-medium text-[#6B655E]">
              Mẫu thiệp cưới thiết kế riêng ({FREE_TEMPLATE_COUNT} mẫu miễn phí)
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E2D9] bg-white p-6 text-center">
            <p className="font-serif text-4xl font-semibold text-[#7A1C24] tabular-nums">
              159K
            </p>
            <p className="mt-1 text-xs font-medium text-[#6B655E]">
              Trọn gói Standard tặng 2 thiệp Nhà Trai &amp; Nhà Gái
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E2D9] bg-white p-6 text-center">
            <p className="font-serif text-4xl font-semibold text-[#7A1C24] tabular-nums">
              500
            </p>
            <p className="mt-1 text-xs font-medium text-[#6B655E]">
              Khách nhập nhanh mỗi lần từ Excel / Google Sheets
            </p>
          </div>
        </section>

        <section className="mt-10 space-y-5 rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-normal text-[#1F1D1A]">
            Vì sao chúng tôi xây dựng {SITE_NAME}?
          </h2>
          <p className="text-sm leading-7 text-[#4A453E] sm:text-base">
            Tại Việt Nam, một tấm thiệp cưới không chỉ là thông báo ngày giờ mà còn là lời
            thưa chuyện trang trọng giữa hai gia đình. Nhiều công cụ thiệp điện tử quốc tế
            khó đáp ứng đúng các nghi lễ đặc thù như tách riêng Lễ Vu Quy – Lễ Thành Hôn,
            thứ tự song thân hai họ, ngày âm dương hay cách xưng hô chuẩn vai vế khi gửi
            qua Zalo.
          </p>
          <p className="text-sm leading-7 text-[#4A453E] sm:text-base">
            {SITE_NAME} được xây dựng để giải quyết trọn vẹn bài toán đó: vừa giữ nét thẩm
            mỹ tinh tế và mượt mà trên iPhone/Android (không cần tải app), vừa tích hợp
            công cụ điều phối thực tế từ khâu lập danh sách, thu RSVP, xuất Excel tiếng Việt
            đến check-in mã QR và trình chiếu ảnh khách chụp lên màn hình LED tại sảnh tiệc.
          </p>

          <div className="grid gap-4 pt-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-4">
              <Sparkles className="h-5 w-5 text-[#7A1C24]" aria-hidden="true" />
              <h3 className="mt-2 font-serif text-base font-medium text-[#1F1D1A]">
                Tối ưu trải nghiệm di động
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B655E]">
                Kiểm thử kỹ trên iOS Safari, Chrome iOS và Messenger để khách mở thiệp mượt
                mà ngay trên mạng 4G.
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-4">
              <ShieldCheck className="h-5 w-5 text-[#7A1C24]" aria-hidden="true" />
              <h3 className="mt-2 font-serif text-base font-medium text-[#1F1D1A]">
                Bảo vệ dữ liệu khách mời
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B655E]">
                Link riêng của khách được chặn công cụ tìm kiếm lập chỉ mục; tuân thủ nguyên
                tắc bảo vệ dữ liệu theo Nghị định 13/2023/NĐ-CP.
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-4">
              <HeartHandshake className="h-5 w-5 text-[#7A1C24]" aria-hidden="true" />
              <h3 className="mt-2 font-serif text-base font-medium text-[#1F1D1A]">
                Hỗ trợ trực tiếp qua Zalo
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B655E]">
                Đội ngũ tư vấn và hỗ trợ kỹ thuật trực tiếp {LEGAL_INFO.operatingHours}.
              </p>
            </div>
          </div>
        </section>

        <section
          id="tac-gia"
          className="mt-8 scroll-mt-20 rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8"
        >
          <h2 className="font-serif text-2xl font-normal text-[#1F1D1A]">
            Thông tin vận hành &amp; Liên hệ chính thức
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-[#4A453E]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
              <span>
                <strong>Nền tảng:</strong> {LEGAL_INFO.brandName} — {LEGAL_INFO.serviceType}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
              <span>
                <strong>Chủ sở hữu &amp; phụ trách:</strong> {LEGAL_INFO.ownerName}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
              <span>
                <strong>Địa chỉ:</strong> {LEGAL_INFO.address}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
              <span>
                <strong>Email hỗ trợ:</strong>{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#7A1C24] hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
              <span>
                <strong>Hotline / Zalo:</strong>{" "}
                <a
                  href={ZALO_SUPPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#7A1C24] hover:underline"
                >
                  {LEGAL_INFO.hotline}
                </a>{" "}
                ({LEGAL_INFO.operatingHours})
              </span>
            </li>
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={SITE_LINKS.createWedding}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#7A1C24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5E141B]"
            >
              <span>Tạo thiệp miễn phí</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={SITE_LINKS.pricing}
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-6 text-sm font-medium text-[#1F1D1A] transition-colors hover:border-[#7A1C24]/50 hover:text-[#7A1C24]"
            >
              Xem bảng giá dịch vụ
            </Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
