import type { Metadata } from "next";
import { JsonLd } from "@/components/tools/JsonLd";
import { LandingPageClient } from "@/components/landing/landing-page-client";
import { FAQ_ITEMS, LandingFaq } from "@/components/landing/faq";
import { LandingFooter } from "@/components/landing/footer";
import { HowItWorks } from "@/components/landing/how-it-works";
import { ToolsPreviewSection } from "@/components/landing/tools-preview";
import { LANDING_COPY } from "@/config/landing";
import { PRICING_TIERS, TOTAL_TEMPLATE_COUNT } from "@/config/pricing";
import {
  resolveAppBaseUrl,
  SITE_CONFIG,
  SITE_NAME,
  SUPPORT_EMAIL,
  toAbsoluteSiteUrl,
  ZALO_SUPPORT_URL,
} from "@/config/site";
import { LEGAL_INFO } from "@/lib/legal-config";

// Trang chủ là static; trạng thái đăng nhập được đọc phía client (/auth/profile)
// để không phải render lại toàn trang theo session.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: {
    absolute: LANDING_COPY.seo.title,
  },
  description: LANDING_COPY.seo.description,
  alternates: {
    canonical: "/",
    languages: {
      "vi-VN": "/",
    },
  },
  openGraph: {
    title: LANDING_COPY.seo.title,
    description: LANDING_COPY.seo.description,
    type: "website",
    locale: "vi_VN",
    siteName: SITE_NAME,
    url: "/",
    images: [
      {
        url: toAbsoluteSiteUrl("/images/og-cover.png"),
        width: 1200,
        height: 630,
        alt: LANDING_COPY.seo.ogAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: LANDING_COPY.seo.title,
    description: LANDING_COPY.seo.description,
    images: [toAbsoluteSiteUrl("/images/og-cover.png")],
  },
};

export default function HomePage() {
  const siteUrl = resolveAppBaseUrl();
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const sameAs = [
    ZALO_SUPPORT_URL,
    ...(SITE_CONFIG.contactFacebook.trim()
      ? [SITE_CONFIG.contactFacebook.trim()]
      : []),
  ];

  const structuredDataGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: SITE_NAME,
        url: siteUrl,
        logo: toAbsoluteSiteUrl("/icon.png"),
        description: LANDING_COPY.seo.description,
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
        knowsAbout: [
          "Thiệp cưới online",
          "Thiệp cưới điện tử",
          "Xác nhận tham dự RSVP",
          "Mừng cưới VietQR",
          "Check-in QR tiệc cưới",
          "Màn hình LED sảnh tiệc",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          telephone: "+84902955594",
          email: SUPPORT_EMAIL,
          contactType: "customer service",
          availableLanguage: "Vietnamese",
        },
        sameAs,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        alternateName: "inviwedd.date",
        url: siteUrl,
        inLanguage: "vi-VN",
        publisher: {
          "@id": organizationId,
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${siteUrl}/#webapp`,
        name: SITE_NAME,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "All",
        browserRequirements: "Trình duyệt web hiện đại (Safari, Chrome, Edge, Firefox)",
        inLanguage: "vi-VN",
        url: siteUrl,
        screenshot: toAbsoluteSiteUrl("/images/og-cover.png"),
        description: LANDING_COPY.seo.description,
        featureList: [
          `${TOTAL_TEMPLATE_COUNT}+ mẫu thiệp cưới online chuẩn lễ nghĩa Việt Nam`,
          "Cá nhân hóa tên và xưng hô từng khách gửi qua Zalo",
          "Tặng sẵn 2 thiệp riêng cho Nhà Trai và Nhà Gái (Gói Standard)",
          "Xác nhận tham dự (RSVP) thời gian thực & xuất Excel tiếng Việt",
          "Mừng cưới VietQR, nhạc nền MP3 riêng & Album ảnh QR cho khách",
          "Vé mời số bàn, check-in QR & trình chiếu ảnh trực tiếp lên màn hình LED (Gói Pro)",
        ],
        publisher: {
          "@id": organizationId,
        },
        offers: PRICING_TIERS.filter((tier) => !tier.hidden).map((tier) => ({
          "@type": "Offer",
          name: tier.name,
          description: tier.tagline,
          price: tier.id === "free" ? "0" : tier.id === "pro" ? "159000" : "399000",
          priceCurrency: "VND",
          availability: "https://schema.org/InStock",
          url: `${siteUrl}/bang-gia`,
        })),
      },
      {
        "@type": "HowTo",
        name: "Cách tạo thiệp cưới online trên Inviwedd trong 3 bước",
        description:
          "Tạo thiệp cưới điện tử cá nhân hóa tên từng khách gửi qua Zalo và theo dõi xác nhận tham dự trực tuyến.",
        inLanguage: "vi-VN",
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: "Chọn mẫu thiệp cưới",
            text: "Lựa chọn thiết kế yêu thích trong bộ sưu tập hoặc tự do tinh chỉnh bằng công cụ thiết kế chuyên nghiệp.",
            url: toAbsoluteSiteUrl("/thiep-cuoi"),
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Nhập danh sách khách",
            text: "Tải danh sách khách mời qua Excel hoặc thêm nhanh từng người; hệ thống tự động gán đúng xưng hô lễ phép.",
            url: toAbsoluteSiteUrl("/tao-thiep"),
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Gửi link riêng qua Zalo",
            text: "Sao chép lời mời đã soạn sẵn kèm link riêng cho từng khách và theo dõi phản hồi tham dự theo thời gian thực.",
            url: toAbsoluteSiteUrl("/cong-cu/tao-loi-moi-zalo"),
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/templates/nhat-ky-mua-yeu/cover-sm.webp?v=2"
        fetchPriority="high"
        media="(max-width: 1023px)"
      />
      <JsonLd data={structuredDataGraph} />
      <LandingPageClient
        toolsSection={<ToolsPreviewSection />}
        howItWorksSection={<HowItWorks />}
        faqSection={<LandingFaq />}
        footerSection={<LandingFooter />}
      />
    </>
  );
}
