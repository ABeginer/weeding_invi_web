import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { FloatingZaloButton } from "@/components/landing/floating-zalo";
import { LandingNavbar } from "@/components/landing/navbar";
import { LiveTemplateCollection } from "@/components/templates/live-template-collection";
import type { CollectionTemplate } from "@/components/templates/types";
import { JsonLd } from "@/components/tools/JsonLd";
import { ToolFaqSection } from "@/components/tools/ToolFaqSection";
import { resolveAppBaseUrl, SITE_LINKS, SITE_NAME, toAbsoluteSiteUrl } from "@/config/site";
import {
  filterTemplatesForCategoryPage,
  getTemplateCategoryPage,
  TEMPLATE_CATEGORY_PAGES,
} from "@/config/template-categories";
import { getTemplateCollection } from "@/templates/registry";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATE_CATEGORY_PAGES.map((cat) => ({ category: cat.slug }));
}

type PageProps = {
  params: Promise<{ category: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const meta = getTemplateCategoryPage(category);
  if (!meta) {
    return { title: "Không tìm thấy danh mục" };
  }

  const canonicalUrl = toAbsoluteSiteUrl(`/thiep-cuoi/${meta.slug}`);

  return {
    title: meta.seoTitle,
    description: meta.seoDescription,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        "vi-VN": canonicalUrl,
      },
    },
    openGraph: {
      title: `${meta.seoTitle} | ${SITE_NAME}`,
      description: meta.seoDescription,
      type: "website",
      locale: "vi_VN",
      url: canonicalUrl,
      siteName: SITE_NAME,
      images: [
        {
          url: toAbsoluteSiteUrl("/images/og-cover.png"),
          width: 1200,
          height: 630,
          alt: meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.seoTitle} | ${SITE_NAME}`,
      description: meta.seoDescription,
      images: [toAbsoluteSiteUrl("/images/og-cover.png")],
    },
  };
}

export default async function TemplateCategoryPage({ params }: PageProps) {
  const { category } = await params;
  const meta = getTemplateCategoryPage(category);
  if (!meta) {
    notFound();
  }

  const allTemplates: CollectionTemplate[] = getTemplateCollection().map((template) => ({
    id: template.id,
    name: template.name,
    subtitle: template.subtitle,
    description: template.description,
    plan: template.plan,
    category: template.category,
    color: template.color,
    previewImage: template.previewImage,
    snapshotImage: template.snapshotImage,
    demoUrl: template.demoUrl,
    isPlaceholder: template.isPlaceholder,
    extraFeatureIds: template.extraFeatureIds,
    ritualLabel: template.ritualLabel,
    styleTags: template.styleTags,
  }));

  const categoryTemplates = filterTemplatesForCategoryPage(allTemplates, meta);
  const categoryIds = new Set(categoryTemplates.map((t) => t.id));
  const orderedTemplates = [
    ...categoryTemplates,
    ...allTemplates.filter((t) => !categoryIds.has(t.id)),
  ];
  const siteUrl = resolveAppBaseUrl().replace(/\/+$/, "");
  const canonicalUrl = toAbsoluteSiteUrl(`/thiep-cuoi/${meta.slug}`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: meta.title,
        description: meta.seoDescription,
        url: canonicalUrl,
        inLanguage: "vi-VN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: categoryTemplates.length,
          itemListElement: categoryTemplates.slice(0, 24).map((tpl, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: tpl.name,
            description: tpl.description,
            url: toAbsoluteSiteUrl(tpl.demoUrl || `/mau/${tpl.id}`),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Mẫu thiệp cưới",
            item: toAbsoluteSiteUrl(SITE_LINKS.templates),
          },
          { "@type": "ListItem", position: 3, name: meta.shortLabel, item: canonicalUrl },
        ],
      },
      ...(meta.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: meta.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A]">
      <JsonLd data={jsonLd} />
      <LandingNavbar />

      <header className="border-b border-[#E8E2D9] pt-8 pb-12 sm:pt-10 sm:pb-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-left">
            <Link
              href={SITE_LINKS.templates}
              className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#6B655E] transition-colors hover:text-[#7A1C24]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Tất cả mẫu thiệp cưới</span>
            </Link>
          </div>

          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C24] uppercase">
              {meta.eyebrow}
            </p>
            <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight text-[#1F1D1A] sm:text-5xl">
              {meta.title}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#6B655E] sm:text-base">
              {meta.intro}
            </p>

            <nav
              aria-label="Chuyển danh mục mẫu thiệp"
              className="mt-6 flex flex-wrap items-center justify-center gap-2"
            >
              {TEMPLATE_CATEGORY_PAGES.map((cat) => {
                const isActive = cat.slug === meta.slug;
                return (
                  <Link
                    key={cat.slug}
                    href={`/thiep-cuoi/${cat.slug}`}
                    className={
                      isActive
                        ? "rounded-full border border-[#7A1C24] bg-[#7A1C24] px-3.5 py-1.5 text-xs font-semibold text-white"
                        : "rounded-full border border-[#E8E2D9] bg-white px-3.5 py-1.5 text-xs font-medium text-[#4A453E] transition-colors hover:border-[#7A1C24]/50 hover:text-[#7A1C24]"
                    }
                  >
                    {cat.shortLabel}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <LiveTemplateCollection
          initialTemplates={orderedTemplates}
          variant="grid"
          initialCategory={meta.match.initialCategory}
        />

        <section
          aria-labelledby="category-guide-heading"
          className="mx-auto mt-10 max-w-3xl space-y-4 rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8"
        >
          <h2
            id="category-guide-heading"
            className="font-serif text-2xl font-normal text-[#1F1D1A]"
          >
            {meta.guideHeading}
          </h2>
          {meta.guideParagraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-sm leading-relaxed text-[#4A453E] sm:text-base"
            >
              {paragraph}
            </p>
          ))}
          <div className="pt-2">
            <Link
              href={SITE_LINKS.createWedding}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#7A1C24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#5E141B]"
            >
              <span>Tạo thiệp miễn phí</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {meta.faqs.length > 0 && (
          <div className="mx-auto mt-8 max-w-3xl pb-12">
            <ToolFaqSection
              title="Câu hỏi thường gặp"
              items={[...meta.faqs]}
            />
          </div>
        )}
      </main>

      <FloatingZaloButton />
    </div>
  );
}
