import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplateDemoViewer } from "@/components/demo/template-demo-viewer";
import { SITE_NAME } from "@/config/site";
import { getDemoTemplateData } from "@/content/demo";
import { getTemplateMeta, TEMPLATE_REGISTRY } from "@/templates/registry";

export const dynamic = "force-static";

export function generateStaticParams() {
  return TEMPLATE_REGISTRY.filter((t) => !t.isPlaceholder).map((t) => ({
    templateId: t.id,
  }));
}

type PageProps = {
  params: Promise<{ templateId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { templateId } = await params;
  const tpl = getTemplateMeta(templateId);

  if (!tpl) {
    return {
      title: `Không tìm thấy mẫu | ${SITE_NAME}`,
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Mẫu ${tpl.name} | ${SITE_NAME}`,
    description: tpl.description,
    robots: { index: false, follow: false },
  };
}

export default async function TemplateDemoPage({ params }: PageProps) {
  const { templateId } = await params;
  const tpl = getTemplateMeta(templateId);

  if (!tpl) {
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
