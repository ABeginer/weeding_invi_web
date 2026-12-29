"use client";

import * as React from "react";
import { Film, Maximize2, MessageCircle, Sparkles, X } from "lucide-react";
import {
  LED_BACKDROPS_COPY,
  type LedBackdropItem,
} from "@/config/led-backdrops";
import { SITE_CONFIG, ZALO_SUPPORT_URL } from "@/config/site";

interface LedBackdropCatalogProps {
  items: LedBackdropItem[];
}

function getPlaceholderGradient(tone: LedBackdropItem["accentTone"]): string {
  switch (tone) {
    case "burgundy":
      return "from-[#3B181D] via-[#5A2229] to-[#231013]";
    case "sage":
      return "from-[#1F2E26] via-[#344A3D] to-[#15201A]";
    case "navy":
      return "from-[#192338] via-[#2B3A55] to-[#121926]";
    case "champagne":
    default:
      return "from-[#2E251B] via-[#4A3B2A] to-[#1E1812]";
  }
}

export function LedBackdropCatalog({ items }: LedBackdropCatalogProps) {
  const [activeItem, setActiveItem] = React.useState<LedBackdropItem | null>(
    null,
  );
  const [failedPosterIds, setFailedPosterIds] = React.useState<Set<string>>(
    () => new Set(),
  );

  React.useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem]);

  return (
    <div className="pt-10 pb-24 sm:py-12">
      {/* Meta strip */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D9] pb-5">
        <p className="text-sm text-[#6B655E]">
          Đang hiển thị{" "}
          <span className="font-semibold text-[#1F1D1A]">{items.length}</span>{" "}
          mẫu video backdrop sân khấu
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D9] bg-white px-3 py-1 font-medium text-[#1F1D1A]">
            <Film className="h-3.5 w-3.5 text-[#7A1C24]" aria-hidden="true" />
            Tỷ lệ 16:9 chuẩn màn hình LED
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D9] bg-white px-3 py-1 font-medium text-[#1F1D1A]">
            <Sparkles
              className="h-3.5 w-3.5 text-[#B89B72]"
              aria-hidden="true"
            />
            Hỗ trợ đổi tên theo yêu cầu
          </span>
        </div>
      </div>

      {/* 2-column widescreen backdrop card grid (matching Mẫu thiệp style) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
        {items.map((item) => {
          const hasVideo = item.videoSrc.trim().length > 0;
          const hasPoster =
            item.posterImage.trim().length > 0 &&
            !failedPosterIds.has(item.id);

          return (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E2D9] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89B72] hover:shadow-md"
            >
              {/* 16:9 Video Stage Preview */}
              <div
                className={`relative aspect-video w-full overflow-hidden bg-gradient-to-br ${getPlaceholderGradient(item.accentTone)}`}
              >
                {hasVideo ? (
                  <>
                    <video
                      src={item.videoSrc}
                      poster={hasPoster ? item.posterImage : undefined}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <button
                      type="button"
                      onClick={() => setActiveItem(item)}
                      aria-label={`Phóng to xem ${item.name}`}
                      className="absolute inset-0 flex cursor-pointer items-end justify-end bg-transparent p-3 transition-colors hover:bg-[#1F1D1A]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B89B72]"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/45 bg-[#1F1D1A]/55 text-white shadow-md transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#1F1D1A]/75">
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>
                  </>
                ) : hasPoster ? (
                  <>
                    <img
                      src={item.posterImage}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedPosterIds((prev) => {
                          const next = new Set(prev);
                          next.add(item.id);
                          return next;
                        })
                      }
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F1D1A]/65 via-transparent to-transparent" />
                  </>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center text-[#FAF8F5]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3 rounded-xl border border-[#D4B990]/25"
                    />
                    <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D4B990]/45 bg-white/10 text-[#F2DEC0]">
                      <Film className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="font-serif text-lg font-medium tracking-wide text-[#FAF8F5] sm:text-xl">
                      {LED_BACKDROPS_COPY.pendingVideoLabel}
                    </p>
                    <p className="mt-1 text-xs text-[#E8E2D9]/80">
                      {LED_BACKDROPS_COPY.pendingVideoHint}
                    </p>
                  </div>
                )}

                {/* Spec chips overlay */}
                <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-white/25 bg-[#1F1D1A]/60 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF8F5]">
                    {item.aspectRatio}
                  </span>
                  <span className="rounded-full border border-[#D4B990]/40 bg-[#1F1D1A]/60 px-2.5 py-0.5 text-[11px] font-medium text-[#F2DEC0]">
                    {item.resolution}
                  </span>
                </div>
              </div>

              {/* Card details */}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#7A1C24] uppercase">
                      {item.subtitle}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-medium text-[#1F1D1A]">
                      {item.name}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-medium text-[#6B655E]">
                    {item.durationLabel}
                  </span>
                </div>

                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#6B655E]">
                  {item.description}
                </p>

                {item.styleTags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {item.styleTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#57524C]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Zalo Contact CTA */}
      <section className="mt-12 rounded-3xl border border-[#E8E2D9] bg-white px-6 py-10 text-center shadow-xs sm:px-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C24] uppercase">
          TƯ VẤN &amp; TÙY CHỈNH
        </p>
        <h2 className="mx-auto mt-3 max-w-3xl text-balance font-serif text-2xl font-normal leading-snug text-[#1F1D1A] sm:text-3xl">
          {LED_BACKDROPS_COPY.ctaTitle}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#6B655E] sm:text-base">
          {LED_BACKDROPS_COPY.ctaDescription}
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={ZALO_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Nhắn qua Zalo (${SITE_CONFIG.contactPhone})`}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#0068FF] px-7 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0057D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068FF] focus-visible:ring-offset-2 sm:w-auto"
          >
            <MessageCircle className="h-4.5 w-4.5" aria-hidden="true" />
            <span>{LED_BACKDROPS_COPY.ctaZaloLabel}</span>
          </a>
        </div>
      </section>

      {/* Fullscreen Video Preview Modal */}
      {activeItem && activeItem.videoSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem thử ${activeItem.name}`}
          onClick={() => setActiveItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E8E2D9]/25 bg-[#141210] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-5">
              <div>
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#D4B990] uppercase">
                  {activeItem.subtitle}
                </p>
                <h3 className="font-serif text-lg font-medium text-[#FAF8F5]">
                  {activeItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Đóng xem thử"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B990]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              <video
                src={activeItem.videoSrc}
                poster={activeItem.posterImage || undefined}
                controls
                autoPlay
                loop
                playsInline
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 px-4 py-3.5 sm:flex-row sm:px-5">
              <p className="text-center text-xs text-[#E8E2D9]/85 sm:text-left">
                {LED_BACKDROPS_COPY.ctaTitle}
              </p>
              <a
                href={ZALO_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0068FF] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0057D6]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{LED_BACKDROPS_COPY.ctaZaloLabel}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
