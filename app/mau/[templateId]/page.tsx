import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplateDemoViewer } from "@/components/demo/template-demo-viewer";
import { SITE_NAME } from "@/config/site";
import { getDemoTemplateData } from "@/content/demo";
import { getTemplateMeta, TEMPLATE_REGISTRY } from "@/templates/registry";

export const dynamic = "force-static";

export function generateStaticParams() {
  return TEMPLATE_REGISTRY.filter((t) => !t.isPlaceholder && !t.isPrivate).map((t) => ({
    templateId: t.id,
  }));
}

type PageProps = {
  params: Promise<{ templateId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { templateId } = await params;
  const tpl = getTemplateMeta(templateId);

  if (!tpl || tpl.isPrivate) {
    return {
      title: "Không tìm thấy mẫu",
      robots: { index: false, follow: false },
    };
  }

  const pageTitle = `Mẫu thiệp cưới ${tpl.name}`;
  const ogImage = tpl.previewImage || "/images/og-cover.png";
  const ogImageType = ogImage.endsWith(".webp")
    ? "image/webp"
    : ogImage.endsWith(".jpg") || ogImage.endsWith(".jpeg")
      ? "image/jpeg"
      : "image/png";

  return {
    title: pageTitle,
    description: tpl.description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${pageTitle} | ${SITE_NAME}`,
      description: tpl.description,
      type: "website",
      locale: "vi_VN",
      siteName: SITE_NAME,
      images: [
        {
          url: ogImage,
          alt: pageTitle,
          type: ogImageType,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} | ${SITE_NAME}`,
      description: tpl.description,
      images: [ogImage],
    },
  };
}

export default async function TemplateDemoPage({ params }: PageProps) {
  const { templateId } = await params;
  const tpl = getTemplateMeta(templateId);

  if (!tpl || tpl.isPrivate) {
    notFound();
  }

  const demoData = getDemoTemplateData(tpl.id);

  // Trang hoàn toàn tĩnh (CDN Edge); query ?embed=1&opened=1&externalAudio=1 và Auth0 được đọc phía client.
  return (
    <React.Suspense fallback={null}>
      <TemplateDemoViewer
        template={tpl}
        demoData={demoData}
        isAuthenticated={false}
        userEmail={null}
      />
    </React.Suspense>
  );
}
