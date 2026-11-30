"use client";

import dynamic from "next/dynamic";
import type { CollectionTemplate } from "./types";

const TemplateCarousel = dynamic(
  () => import("./template-carousel").then((m) => m.TemplateCarousel),
  { ssr: true },
);
const TemplateGridBrowser = dynamic(
  () => import("./template-grid-browser").then((m) => m.TemplateGridBrowser),
  { ssr: true },
);

interface LiveTemplateCollectionProps {
  initialTemplates: CollectionTemplate[];
  variant: "carousel" | "grid";
  initialStyle?: string;
  initialCategory?: string;
  initialColor?: string;
}

export function LiveTemplateCollection({
  initialTemplates,
  variant,
  initialStyle,
  initialCategory,
  initialColor,
}: LiveTemplateCollectionProps) {
  if (variant === "grid") {
    return (
      <TemplateGridBrowser
        templates={initialTemplates}
        initialStyle={initialStyle}
        initialCategory={initialCategory}
        initialColor={initialColor}
      />
    );
  }

  return <TemplateCarousel templates={initialTemplates} />;
}
