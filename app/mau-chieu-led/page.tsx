import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FloatingZaloButton } from "@/components/landing/floating-zalo";
import { LandingNavbar } from "@/components/landing/navbar";
import { LedBackdropCatalog } from "@/components/led-backdrops/led-backdrop-catalog";
import { JsonLd } from "@/components/tools/JsonLd";
import { LED_BACKDROPS, LED_BACKDROPS_COPY } from "@/config/led-backdrops";
import { resolveAppBaseUrl, SITE_LINKS, SITE_NAME, toAbsoluteSiteUrl } from "@/config/site";

export const metadata: Metadata = {
  title: "Mẫu chiếu LED đám cưới",
  description:
    "Bộ sưu tập video backdrop chiếu màn hình LED đám cưới chuẩn 16:9 Full HD/4K. Liên hệ Zalo để nhận toàn bộ mẫu chiếu LED và đổi tên cô dâu chú rể theo yêu cầu.",
  alternates: {
    canonical: toAbsoluteSiteUrl(SITE_LINKS.ledBackdrops),
  },
  openGraph: {
    title: `Mẫu chiếu LED đám cưới | ${SITE_NAME}`,
    description:
      "Xem mẫu video backdrop sân khấu cưới 16:9 và liên hệ đổi tên cô dâu chú rể theo yêu cầu.",
    type: "website",
    locale: "vi_VN",
    url: toAbsoluteSiteUrl(SITE_LINKS.ledBackdrops),
  },
};

export const dynamic = "force-static";

export default function LedBackdropsPage() {
  const siteUrl = resolveAppBaseUrl().replace(/\/+$/, "");
  const pageUrl = toAbsoluteSiteUrl(SITE_LINKS.ledBackdrops);
  const videoItems = LED_BACKDROPS.filter((item) => Boolean(item.videoSrc));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Mẫu chiếu LED đám cưới",
        description:
          "Bộ sưu tập video backdrop chiếu màn hình LED đám cưới chuẩn 16:9 Full HD/4K, đổi tên cô dâu chú rể theo yêu cầu.",
        url: pageUrl,
        inLanguage: "vi-VN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: videoItems.length,
          itemListElement: videoItems.map((item, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            item: {
              "@type": "VideoObject",
              name: `${item.name} — ${item.subtitle}`,
              description: item.description,
              thumbnailUrl: item.posterImage
                ? [toAbsoluteSiteUrl(item.posterImage)]
                : [toAbsoluteSiteUrl("/images/og-cover.png")],
              contentUrl: toAbsoluteSiteUrl(item.videoSrc),
              inLanguage: "vi-VN",
            },
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Mẫu chiếu LED", item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A]">
      <JsonLd data={jsonLd} />
      <LandingNavbar />

      {/* Editorial Page Header (same structure as /thiep-cuoi) */}
      <header className="border-b border-[#E8E2D9] pt-8 pb-12 sm:pt-10 sm:pb-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-left">
            <Link
              href={SITE_LINKS.home}
              className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#6B655E] transition-colors hover:text-[#7A1C24]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>

          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C24] uppercase">
              {LED_BACKDROPS_COPY.eyebrow}
            </p>

            <h1 className="mt-4 font-serif text-4xl font-normal tracking-tight text-[#1F1D1A] sm:text-5xl lg:text-6xl">
              {LED_BACKDROPS_COPY.titlePrefix}
              <span className="italic text-[#7A1C24]">
                {LED_BACKDROPS_COPY.titleHighlight}
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#6B655E]">
              {LED_BACKDROPS_COPY.description}
            </p>
          </div>
        </div>
      </header>

      {/* Main Backdrop Catalog */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <LedBackdropCatalog items={LED_BACKDROPS} />
      </main>

      <FloatingZaloButton />
    </div>
  );
}
