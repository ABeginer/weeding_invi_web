"use client";

import * as React from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { useInvitationExperience } from "@/components/invitation/InvitationExperienceProvider";
import { useGiftBoxInteraction } from "@/hooks/useGiftBoxInteraction";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { playCoverSfx, playInteractionSfx } from "@/lib/sfx";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
  resolveEventIso,
} from "@/lib/utils";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import {
  getEventDirectionsUrl,
  getNearestUpcomingEvent,
  getVisibleEventsForGuest,
} from "@/lib/events";
import type {
  TemplateData,
  TemplatePhotoItem,
  WeddingEvent,
  WeddingPlan,
} from "@/lib/wedding-types";
import { TemplateRsvpSection } from "../shared/TemplateRsvpSection";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import { padCountdownUnit, useWeddingCountdown } from "../shared/useCountdown";
import type { WeddingTemplateProps } from "../types";

/* ============================================================
   BẢNG MÀU & FONT: MÙA THƯƠNG
   - Concept: Rural Textile & Keepsake Collage (Scrapbook Đồng Quê Đa Chất Liệu)
   - Vải linen kem: #F2EAE0 (phủ bg-linen-paper.webp opacity 0.36)
   - Giấy thư ấm: #F8F3EB | Giấy QR tương phản sạch: #FAF8F4 (0 #FFFFFF/#000000)
   - Nâu đất chỉ khâu: #8E6E53 | Xanh lá úa: #7F876B | Vàng lúa: #D6B472
   - Đỏ gạch phai: #B36A5E | Hồng đất: #C89B90 | Mực sẫm: #3A2E25 | Phụ: #6B5A4C
   ============================================================ */

const BG_BASE = "#F2EAE0";
const EARTH_BROWN = "#8E6E53";
const SAGE_LEAF = "#7F876B";
const WHEAT_GOLD = "#D6B472";
const ACCENT_BRICK = "#B36A5E";
const TEXT_PRIMARY = "#3A2E25";
const TEXT_SECONDARY = "#6B5A4C";
const BORDER_STITCH = "rgba(142, 110, 83, 0.42)";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const CHARM_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const COVER_FINISH_MS = 1450;
const ASSET_BASE = "/templates/mua-thuong";
const PAPER_CONTACT_SHADOW =
  "0 1px 2px rgba(45, 35, 25, 0.12), 0 8px 18px -6px rgba(45, 35, 25, 0.16)";
const NEWSPRINT_SLIP_CLIP =
  "polygon(1% 4%, 14% 0%, 31% 3%, 49% 1%, 68% 3%, 86% 0%, 99% 3%, 98% 48%, 100% 96%, 84% 99%, 65% 96%, 47% 100%, 28% 97%, 12% 99%, 0% 95%, 2% 48%)";

const DEFAULT_DRESS_COLORS = [
  "#F2EAE0",
  "#D6B472",
  "#C89B90",
  "#7F876B",
  "#8E6E53",
];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2020",
    title: "Buổi chiều đầu thu",
    content:
      "Quán cà phê nhỏ nép bên giàn hoa giấy rực nắng, lần đầu gặp mà ngỡ đã quen tự bao giờ.",
  },
  {
    year: "2022",
    title: "Con đường rợp nắng",
    content:
      "Những buổi tan làm chở nhau qua con phố nhỏ đầy lá me bay và tiếng cười giòn tan.",
  },
  {
    year: "2024",
    title: "Chuyến đi miền đồi",
    content:
      "Bó hoa dại hái vội ven triền cỏ và vài tấm ảnh chụp chung trở thành kỷ vật cất mãi trong túi vải.",
  },
  {
    year: "2027",
    title: "Về chung một nhà",
    content:
      "Hai bàn tay nắm chặt bước vào lễ đường ấm áp, rất mong được đón bạn đến sẻ chia niềm vui.",
  },
];

// Viền cắt răng cưa thợ may (pinking-shear edge) cho mảnh vải Dress Code
const PINKING_SHEAR_CLIP =
  "polygon(0% 8%, 8% 0%, 16% 8%, 24% 0%, 32% 8%, 40% 0%, 48% 8%, 56% 0%, 64% 8%, 72% 0%, 80% 8%, 88% 0%, 96% 8%, 100% 16%, 92% 24%, 100% 32%, 92% 40%, 100% 48%, 92% 56%, 100% 64%, 92% 72%, 100% 80%, 92% 88%, 100% 96%, 92% 100%, 84% 92%, 76% 100%, 68% 92%, 60% 100%, 52% 92%, 44% 100%, 36% 92%, 28% 100%, 20% 92%, 12% 100%, 4% 92%, 0% 84%, 8% 76%, 0% 68%, 8% 60%, 0% 52%, 8% 44%, 0% 36%, 8% 28%, 0% 20%)";

function getDressColors(data: TemplateData): string[] {
  const valid = data.dressCode?.filter((color) =>
    /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim()),
  );
  return valid && valid.length > 0 ? valid.slice(0, 5) : DEFAULT_DRESS_COLORS;
}

function getDemoAlbumFallback(url: string): TemplatePhotoItem[] {
  const isLocal = url.startsWith("/");
  const fallbackPool = [
    "/photos/1.webp",
    "/photos/2.webp",
    "/photos/3.webp",
    "/photos/4.webp",
  ];
  const uniqueUrls = isLocal
    ? Array.from(new Set([url, ...fallbackPool]))
    : [url, ...fallbackPool];

  return uniqueUrls.slice(0, 4).map((photoUrl, idx) => ({
    id: `harvest-photo-${idx}`,
    url: photoUrl,
    alt: `Ảnh cưới ${idx + 1}`,
    caption: null,
    position: idx,
    sortOrder: idx,
  }));
}

function extractHcmYmd(isoStr: string): { year: number; month: number; day: number } | null {
  try {
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return null;
    const hcm = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
    return {
      year: hcm.getUTCFullYear(),
      month: hcm.getUTCMonth(),
      day: hcm.getUTCDate(),
    };
  } catch {
    return null;
  }
}

function formatGoogleCalendarTime(isoStr: string): string {
  try {
    const start = new Date(isoStr);
    if (Number.isNaN(start.getTime())) return "20270320T030000Z/20270320T070000Z";
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    return `${fmt(start)}/${fmt(end)}`;
  } catch {
    return "20270320T030000Z/20270320T070000Z";
  }
}

/* ============================================================
   SCROLL-REVEAL 1/3 MÀN HÌNH (ZERO getBoundingClientRect AT 60FPS)
   ============================================================ */

const HarvestScrollContext = React.createContext<{
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}>({
  scrollRootRef: { current: null },
  contained: false,
});

function findNearestScrollParent(el: HTMLElement | null): HTMLElement | null {
  let cur: HTMLElement | null = el?.parentElement ?? null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      cur.scrollHeight > cur.clientHeight + 2
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function HarvestReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(HarvestScrollContext);
  const elRef = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState<boolean>(reduce);

  React.useEffect(() => {
    if (reduce || visible) return;
    const target = elRef.current;
    if (!target) return;

    const scrollParent = findNearestScrollParent(target);
    const ioRoot = scrollParent ?? (contained ? scrollRootRef.current : null);

    let rafFallbackId = 0;
    let lastFallbackCheck = 0;
    let observer: IntersectionObserver | null = null;

    const reveal = () => {
      setVisible(true);
      if (observer) observer.disconnect();
    };

    const checkPositionFallback = () => {
      const now = performance.now();
      if (now - lastFallbackCheck < 160) return;
      lastFallbackCheck = now;

      const rootEl = ioRoot;
      const viewH = rootEl ? rootEl.clientHeight : window.innerHeight;
      const rect = target.getBoundingClientRect();
      const topRel = rootEl
        ? rect.top - rootEl.getBoundingClientRect().top
        : rect.top;
      const nearBottom = rootEl
        ? rootEl.scrollTop + rootEl.clientHeight >= rootEl.scrollHeight - 72
        : window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 72;

      if (topRel <= viewH * 0.72 || nearBottom) {
        reveal();
      }
    };

    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
          }
        },
        {
          root: ioRoot,
          rootMargin: "0px 0px -33% 0px",
          threshold: 0.01,
        },
      );
      observer.observe(target);
    } else {
      rafFallbackId = requestAnimationFrame(reveal);
    }

    const scrollTarget: HTMLElement | Window = ioRoot ?? window;
    scrollTarget.addEventListener("scroll", checkPositionFallback, { passive: true });
    const safetyCheck = setTimeout(checkPositionFallback, 240);

    return () => {
      if (rafFallbackId) cancelAnimationFrame(rafFallbackId);
      clearTimeout(safetyCheck);
      if (observer) observer.disconnect();
      scrollTarget.removeEventListener("scroll", checkPositionFallback);
    };
  }, [contained, reduce, scrollRootRef, visible]);

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={elRef}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0)" : "translate3d(0, 18px, 0)",
        transition: `opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
        willChange: visible ? undefined : "transform, opacity",
      }}
    >
      {children}
    </div>
  );
}

/* ============================================================
   CHI TIẾT ĐỒNG QUÊ & DÂY GAI SVG (0 KB ẢNH THỪA, 60FPS)
   ============================================================ */

function HempTwineLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 16"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none h-4 w-full", className)}
      preserveAspectRatio="none"
    >
      <path
        d="M 0 6 Q 180 15 360 6"
        stroke={EARTH_BROWN}
        strokeWidth="1.6"
        strokeDasharray="4 2"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function RuralPinSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-3.5 w-3.5 shrink-0"
      style={{ color: ACCENT_BRICK }}
    >
      <path d="M12 21s6-5.4 6-10.2a6 6 0 1 0-12 0C6 15.6 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.2" />
    </svg>
  );
}

/** SVG tự vẽ vòng trái tim + nhánh lúa màu đỏ gạch #B36A5E quanh ngày cưới */
function CalendarWheatHeartSvg({
  drawn,
  reducedMotion,
}: {
  drawn: boolean;
  reducedMotion: boolean;
}) {
  return (
    <svg
      viewBox="0 0 60 60"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)]"
    >
      {/* Vòng trái tim vẽ tay quanh số ngày (để hở ruột cho số sắc nét) */}
      <path
        d="M 30 50 C 16 42, 7 32, 8 20 C 8 11, 17 7, 25 12 C 28 14, 30 17, 30 19 C 30 17, 32 14, 35 12 C 43 7, 52 11, 52 20 C 53 32, 44 42, 30 50 Z"
        stroke={ACCENT_BRICK}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDasharray: 165,
          strokeDashoffset: drawn ? 0 : 165,
          transition: reducedMotion
            ? "none"
            : "stroke-dashoffset 0.78s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      {/* Nhánh lúa nhỏ ở góc phải vòng tim */}
      <path
        d="M 46 13 C 50 9, 53 7, 55 5 M 48 11 L 52 12 M 50 9 L 51 5"
        stroke={WHEAT_GOLD}
        strokeWidth="1.6"
        strokeLinecap="round"
        style={{
          opacity: drawn ? 1 : 0,
          transition: reducedMotion ? "none" : "opacity 0.35s ease 0.45s",
        }}
      />
    </svg>
  );
}

/* ============================================================
   ĐÈN BÁO CHẠM TIẾT CHẾ & AN TOÀN SSR (HarvestTapBeacon)
   ============================================================ */

function useHarvestInViewGate<T extends HTMLElement>(
  active: boolean,
): [React.RefObject<T | null>, boolean] {
  const ref = React.useRef<T | null>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      let mounted = true;
      queueMicrotask(() => {
        if (mounted) setInView(true);
      });
      return () => {
        mounted = false;
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active]);

  return [ref, active && inView];
}

function KraftTwinePullTabSvg({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <circle cx="8" cy="5.5" r="3" stroke={EARTH_BROWN} strokeWidth="1.25" strokeDasharray="2 1" />
      <path
        d="M8 8.5 L8 13.5 M5.5 11.2 L8 14 L10.5 11.2"
        stroke={ACCENT_BRICK}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HarvestTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [ref, inView] = useHarvestInViewGate<HTMLSpanElement>(active && !reduce);

  if (!active) return null;

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-tap-beacon="true"
      className={cn("pointer-events-none inline-flex items-center gap-1.5 select-none", className)}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        {!reduce && inView && (
          <m.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: ACCENT_BRICK }}
            initial={{ scale: 1, opacity: 0.72 }}
            animate={{ scale: [1, 2.45, 2.45], opacity: [0.72, 0, 0] }}
            transition={{
              duration: 1.9,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full ring-2 ring-[#F8F3EB]/95"
          style={{ backgroundColor: ACCENT_BRICK }}
        />
      </span>
      {label && (
        <span
          className="text-xs font-medium leading-none"
          style={{ fontFamily: BODY_FONT, color: ACCENT_BRICK }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   PHẦN 04: CHUYỆN CHÚNG MÌNH — DÂY PHƠI ẢNH KẸP GỖ & KÉO GIẤY XÉ
   ============================================================ */

function HarvestClotheslineStory({
  milestones,
  albumPhotos,
  fallbackPhotoUrl,
  reducedMotion,
  sfxMuted,
}: {
  milestones: StoryMilestone[];
  albumPhotos: TemplatePhotoItem[];
  fallbackPhotoUrl: string;
  reducedMotion: boolean;
  sfxMuted: boolean;
}) {
  const [openIndices, setOpenIndices] = React.useState<Set<number>>(() => new Set());
  const [hasInteractedAny, setHasInteractedAny] = React.useState(false);
  const [firstStoryRef, firstStoryInView] = useHarvestInViewGate<HTMLDivElement>(
    !hasInteractedAny && !reducedMotion,
  );

  const toggleMilestone = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasInteractedAny(true);
    setOpenIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <div className="relative flex w-full flex-col gap-12 pt-1">
      {milestones.map((item, idx) => {
        const isOpen = openIndices.has(idx);
        const isRight = idx % 2 === 1;
        const photoUrl = albumPhotos[idx]?.url || fallbackPhotoUrl;
        const code = String(idx + 1).padStart(2, "0");

        return (
          <HarvestReveal key={`${item.year}-${idx}`} delay={idx * 0.04} className="w-full">
            <div ref={idx === 0 ? firstStoryRef : undefined} className="relative flex flex-col">
              {/* Sợi dây gai chạy ngang phía trên */}
              <HempTwineLine className="max-w-[360px]" />

              {/* Ảnh treo kẹp gỗ mini lệch trái/phải có vải gingham lót nền */}
              <div
                className={cn(
                  "relative z-10 -mt-1.5 w-[68%] max-w-[232px] pb-3",
                  isRight ? "ml-auto mr-1 sm:mr-3" : "mr-auto ml-1 sm:ml-3",
                )}
              >
                {idx % 2 === 0 && (
                  <img
                    src={`${ASSET_BASE}/fabric-gingham-patch.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute -inset-2.5 h-[calc(100%+10px)] w-[calc(100%+16px)] rotate-3 object-cover opacity-82"
                  />
                )}

                <div
                  className="relative bg-[#F8F3EB] p-2 pb-3 transition-transform duration-300"
                  style={{
                    boxShadow: PAPER_CONTACT_SHADOW,
                    transform: `rotate(${isRight ? "2.2deg" : "-2.2deg"}) ${
                      isOpen ? "scale3d(1.02, 1.02, 1)" : "scale3d(1, 1, 1)"
                    }`,
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute -top-7 left-1/2 z-30 h-10 w-auto -translate-x-1/2 object-contain"
                  />
                  {idx % 2 === 1 && (
                    <img
                      src={`${ASSET_BASE}/washi-tape-gingham.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute -bottom-2 right-3 z-20 h-4 w-14 -rotate-6 object-contain opacity-92"
                    />
                  )}
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EBE2D6]">
                    <img
                      src={photoUrl}
                      alt={item.title || `Kỷ niệm ${code}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                </div>
              </div>

              {/* Cụm giấy báo + tờ thư liền khối (KHÔNG tách hộp lơ lửng bên dưới) */}
              <button
                type="button"
                onClick={() => toggleMilestone(idx)}
                aria-expanded={isOpen}
                data-story-note={idx}
                className={cn(
                  "group relative z-20 -mt-5 w-[90%] max-w-[346px] cursor-pointer touch-manipulation border border-dashed bg-[#F8F3EB] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]",
                  isRight ? "mr-auto" : "ml-auto",
                )}
                style={{
                  borderColor: BORDER_STITCH,
                  boxShadow: PAPER_CONTACT_SHADOW,
                  transform: `rotate(${isRight ? "-0.8deg" : "0.8deg"})`,
                }}
              >
                {/* Băng keo gingham kẹp mối nối ảnh với tờ thư */}
                <img
                  src={`${ASSET_BASE}/washi-tape-gingham.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "pointer-events-none absolute -top-2.5 z-30 h-4 w-16 object-contain opacity-92",
                    isRight ? "right-4 rotate-3" : "left-4 -rotate-3",
                  )}
                />

                {/* Phần đầu phủ vân giấy báo cắt mép sạch (object-cover, 0 object-fill) */}
                <div className="relative overflow-hidden bg-[#F1E8D9] px-4 py-3.5">
                  <img
                    src={`${ASSET_BASE}/torn-newsprint-scrap.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-28"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className="block text-[11px] font-bold tracking-[0.16em]"
                        style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                      >
                        {code}
                        {item.year ? ` · ${item.year}` : ""}
                      </span>
                      <h3
                        className="mt-0.5 text-lg sm:text-xl font-normal italic leading-snug"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        {item.title}
                      </h3>
                    </div>

                    {idx === 0 && !hasInteractedAny && !isOpen ? (
                      <m.span
                        className="inline-flex shrink-0 items-center gap-1"
                        animate={firstStoryInView ? { y: [0, 2.5, 0] } : { y: 0 }}
                        transition={{ duration: 1.7, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }}
                      >
                        <KraftTwinePullTabSvg />
                        <span
                          className="text-xs font-medium leading-none"
                          style={{ fontFamily: BODY_FONT, color: ACCENT_BRICK }}
                        >
                          Chạm kéo mở
                        </span>
                      </m.span>
                    ) : (
                      <span
                        className="shrink-0 text-xs font-medium"
                        style={{ fontFamily: BODY_FONT, color: TEXT_SECONDARY }}
                      >
                        {isOpen ? "Gấp lại ↑" : "Kéo mở ↓"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ruột thư trượt mở liền khối bên trong cùng khung giấy */}
                <div
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                  style={{
                    transitionDuration: reducedMotion ? "0.01ms" : "340ms",
                  }}
                >
                  <div className="overflow-hidden">
                    <div
                      className="border-t border-dashed bg-[#F8F3EB] px-4 py-3.5"
                      style={{ borderColor: BORDER_STITCH }}
                    >
                      {idx % 2 === 0 ? (
                        <img
                          src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none float-right ml-2 mb-1 h-10 w-auto rotate-6 object-contain opacity-85"
                        />
                      ) : (
                        <img
                          src={`${ASSET_BASE}/pressed-wheat-lavender.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none float-right ml-2 mb-1 h-11 w-auto rotate-6 object-contain opacity-85"
                        />
                      )}
                      <p
                        className="text-sm leading-[1.72]"
                        style={{ fontFamily: TITLE_FONT, fontSize: "16px", color: TEXT_PRIMARY }}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </HarvestReveal>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: MÙA THƯƠNG
   ============================================================ */

export function MuaThuongTemplate({
  data,
  mode = "preview",
  contained = false,
  isOpened: parentIsOpened = false,
  onOpenedChange,
  externalMusicControl = false,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  guestName,
  initialStatus = "pending",
  initialPlusOnes = 0,
  initialDiet = null,
  initialSongRequest = null,
  initialRideNeeded = false,
}: WeddingTemplateProps) {
  const reduce = Boolean(useReducedMotion());
  const invitationExp = useInvitationExperience();
  const sfxMuted = false;

  const [initialOpened] = React.useState<boolean>(() => {
    if (typeof window === "undefined") return Boolean(parentIsOpened);
    try {
      const sp = new URLSearchParams(window.location.search);
      return sp.get("opened") === "1" || Boolean(parentIsOpened);
    } catch {
      return Boolean(parentIsOpened);
    }
  });

  const [coverGone, setCoverGone] = React.useState<boolean>(initialOpened);
  const [isOpening, setIsOpening] = React.useState<boolean>(false);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const laceTopRef = React.useRef<HTMLDivElement | null>(null);
  const laceBottomRef = React.useRef<HTMLDivElement | null>(null);
  const coverEyebrowRef = React.useRef<HTMLParagraphElement | null>(null);
  const coverCtaRef = React.useRef<HTMLButtonElement | null>(null);
  const mtGinghamRef = React.useRef<HTMLImageElement | null>(null);
  const mtWashiRef = React.useRef<HTMLImageElement | null>(null);
  const mtStampRef = React.useRef<HTMLImageElement | null>(null);
  const mtWheatRef = React.useRef<HTMLImageElement | null>(null);
  const mtCenterPhotoRef = React.useRef<HTMLDivElement | null>(null);
  const mtNewsprintRef = React.useRef<HTMLDivElement | null>(null);
  const heroZoomRef = React.useRef<HTMLDivElement | null>(null);
  const heroSwingWrapRef = React.useRef<HTMLDivElement | null>(null);

  const coverOpeningRef = React.useRef(false);
  const coverStartedAtRef = React.useRef<number | null>(null);
  const coverTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const parentOpenedRef = React.useRef(parentIsOpened);
  const onOpenedChangeRef = React.useRef(onOpenedChange);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  const scrollContextValue = React.useMemo(
    () => ({ scrollRootRef: rootRef, contained }),
    [contained],
  );

  React.useEffect(() => {
    if (coverOpeningRef.current) {
      parentOpenedRef.current = parentIsOpened;
      return;
    }
    const wasOpened = parentOpenedRef.current;
    parentOpenedRef.current = parentIsOpened;

    let active = true;
    queueMicrotask(() => {
      if (!active || coverOpeningRef.current) return;
      if (parentIsOpened && !coverGone && !isOpening) {
        setCoverGone(true);
      } else if (parentIsOpened === false && wasOpened === true) {
        setCoverGone(false);
        setIsOpening(false);
      }
    });
    return () => {
      active = false;
    };
  }, [parentIsOpened, coverGone, isOpening]);

  const finishCoverOpening = React.useCallback(() => {
    if (!coverOpeningRef.current) return;
    coverOpeningRef.current = false;
    coverStartedAtRef.current = null;
    if (coverTimerRef.current) {
      clearTimeout(coverTimerRef.current);
      coverTimerRef.current = null;
    }
    setIsOpening(false);
    setCoverGone(true);
    try {
      onOpenedChangeRef.current?.(true);
    } catch { }
  }, []);

  React.useEffect(() => {
    if (!isOpening || coverGone) return;
    if (reduce) {
      const t = setTimeout(finishCoverOpening, 180);
      return () => clearTimeout(t);
    }

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startAt = coverStartedAtRef.current;
    let rafId = 0;

    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const frame = (now: number) => {
      const elapsed = now - startAt;
      const p = clamp01(elapsed / COVER_FINISH_MS);

      // Pha 1 (0-520ms): Nhấn nút mở & vén êm 2 dải ren cotton trên-dưới
      const ctaT = easeOut(clamp01(elapsed / 260));
      const laceT = easeInOut(clamp01(elapsed / 980));

      // Pha 2 (220-1120ms): Giữ rõ lớp vải/ren/tem đến ~75% hành trình trước khi crossfade êm sang Hero
      const slideT = easeOut(clamp01((elapsed - 220) / 760));
      const keepFadeT = easeOut(clamp01((elapsed - 880) / 360));
      const centerZoomT = easeOut(clamp01((elapsed - 160) / 680));
      const centerFadeT = easeOut(clamp01((elapsed - 920) / 340));

      // Pha 3 (820-1450ms): Bàn giao Hero & kẹp gỗ đung đưa con lắc tắt dần quanh top center
      const heroInT = easeOut(clamp01((elapsed - 820) / 420));
      const swingS = clamp01((elapsed - 820) / 630);
      const bgFadeT = easeOut(clamp01((elapsed - 940) / 510));

      if (coverCtaRef.current) {
        const press = elapsed < 80 ? 1 - 0.05 * clamp01(elapsed / 80) : 0.95;
        coverCtaRef.current.style.transform = `translate3d(0, ${(12 * ctaT).toFixed(2)}px, 0) scale3d(${press.toFixed(4)}, ${press.toFixed(4)}, 1)`;
        coverCtaRef.current.style.opacity = String((1 - ctaT).toFixed(3));
      }
      if (coverEyebrowRef.current) {
        coverEyebrowRef.current.style.opacity = String((1 - ctaT).toFixed(3));
      }

      if (laceTopRef.current) {
        laceTopRef.current.style.transform = `translate3d(${(-48 * laceT).toFixed(2)}%, ${(-95 * laceT).toFixed(2)}%, 0)`;
        laceTopRef.current.style.opacity = String((1 - keepFadeT).toFixed(3));
      }
      if (laceBottomRef.current) {
        laceBottomRef.current.style.transform = `translate3d(${(48 * laceT).toFixed(2)}%, ${(95 * laceT).toFixed(2)}%, 0)`;
        laceBottomRef.current.style.opacity = String((1 - keepFadeT).toFixed(3));
      }

      if (mtWashiRef.current) {
        mtWashiRef.current.style.transform = `translate3d(-50%, ${(-42 * slideT).toFixed(2)}px, 0) rotate(${(1 - 12 * slideT).toFixed(2)}deg)`;
        mtWashiRef.current.style.opacity = String((0.92 * (1 - keepFadeT)).toFixed(3));
      }
      if (mtStampRef.current) {
        mtStampRef.current.style.transform = `translate3d(${(52 * slideT).toFixed(2)}px, ${(-34 * slideT).toFixed(2)}px, 0) rotate(${(12 + 12 * slideT).toFixed(2)}deg)`;
        mtStampRef.current.style.opacity = String((1 - keepFadeT).toFixed(3));
      }
      if (mtWheatRef.current) {
        mtWheatRef.current.style.transform = `translate3d(${(-56 * slideT).toFixed(2)}px, ${(30 * slideT).toFixed(2)}px, 0) rotate(${(-12 - 14 * slideT).toFixed(2)}deg)`;
        mtWheatRef.current.style.opacity = String((1 - keepFadeT).toFixed(3));
      }
      if (mtGinghamRef.current) {
        const gSc = 1.08 + 0.04 * slideT;
        mtGinghamRef.current.style.transform = `translate3d(${(38 * slideT).toFixed(2)}px, ${(12 * slideT).toFixed(2)}px, 0) rotate(${(2.5 + 6 * slideT).toFixed(2)}deg) scale3d(${gSc.toFixed(4)}, ${gSc.toFixed(4)}, 1)`;
        mtGinghamRef.current.style.opacity = String((0.92 * (1 - keepFadeT)).toFixed(3));
      }
      if (mtNewsprintRef.current) {
        const nSc = 1 - 0.04 * slideT;
        mtNewsprintRef.current.style.transform = `translate3d(0, ${(36 * slideT).toFixed(2)}px, 0) scale3d(${nSc.toFixed(4)}, ${nSc.toFixed(4)}, 1)`;
        mtNewsprintRef.current.style.opacity = String((1 - keepFadeT).toFixed(3));
      }
      if (mtCenterPhotoRef.current) {
        const cRot = -2 * (1 - centerZoomT);
        const cSc = 1 + 0.06 * centerZoomT;
        const cY = -12 * centerZoomT;
        mtCenterPhotoRef.current.style.transform = `translate3d(0, ${cY.toFixed(2)}px, 0) rotate(${cRot.toFixed(2)}deg) scale3d(${cSc.toFixed(4)}, ${cSc.toFixed(4)}, 1)`;
        mtCenterPhotoRef.current.style.opacity = String((1 - centerFadeT).toFixed(3));
      }

      if (coverBackdropRef.current) {
        coverBackdropRef.current.style.opacity = String((1 - bgFadeT).toFixed(3));
      }

      if (heroZoomRef.current) {
        const hSc = 1.03 - 0.03 * heroInT;
        heroZoomRef.current.style.opacity = String(heroInT.toFixed(3));
        heroZoomRef.current.style.transform = `scale3d(${hSc.toFixed(4)}, ${hSc.toFixed(4)}, 1)`;
      }
      if (heroSwingWrapRef.current) {
        const pendulum =
          elapsed < 760
            ? -4.5
            : -4.5 * (1 - swingS) * Math.cos(Math.PI * 2.5 * swingS);
        heroSwingWrapRef.current.style.transform = `rotate(${pendulum.toFixed(2)}deg)`;
      }

      if (p < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        finishCoverOpening();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [coverGone, finishCoverOpening, isOpening, reduce]);

  React.useEffect(() => {
    return () => {
      if (coverTimerRef.current) {
        clearTimeout(coverTimerRef.current);
        coverTimerRef.current = null;
      }
    };
  }, []);

  const handleOpenCover = () => {
    if (coverOpeningRef.current || isOpening || coverGone) return;
    coverOpeningRef.current = true;

    playCoverSfx("harvest-linen-cover", { muted: sfxMuted });

    try {
      invitationExp?.triggerInvitationOpened();
    } catch { }

    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch { }

    setIsOpening(true);
    const backupMs = reduce ? 160 : COVER_FINISH_MS + 70;
    if (coverTimerRef.current) clearTimeout(coverTimerRef.current);
    coverTimerRef.current = setTimeout(() => {
      finishCoverOpening();
    }, backupMs);
  };

  // Phần 01: Kéo hé tấm thiệp lời mời kẹp sau ảnh treo kẹp gỗ
  const [heroPeekOpen, setHeroPeekOpen] = React.useState(false);
  const [hasPeekedHeroOnce, setHasPeekedHeroOnce] = React.useState(false);
  const [heroSwingHintRef, heroSwingInView] = useHarvestInViewGate<HTMLDivElement>(
    coverGone && !hasPeekedHeroOnce && !heroPeekOpen && !reduce,
  );
  const handleToggleHeroPeek = () => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasPeekedHeroOnce(true);
    setHeroPeekOpen((prev) => !prev);
  };

  // Phần 05: Chọn mảnh vải thợ may cắt răng cưa
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const [hasTappedDress, setHasTappedDress] = React.useState(false);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasTappedDress(true);
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

  // Phần 07: Túi quà Kraft dây gai & dấu sáp đỏ gạch 3 trạng thái
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "harvest-pouch-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 720,
    reducedMotionDelayMs: 150,
  });

  const [giftOpeningMid, setGiftOpeningMid] = React.useState(false);
  const giftMidTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const imgOpening = new Image();
    imgOpening.src = `${ASSET_BASE}/gift-pouch-opening.webp`;
    const imgOpened = new Image();
    imgOpened.src = `${ASSET_BASE}/gift-pouch-opened.webp`;
    return () => {
      if (giftMidTimerRef.current) {
        clearTimeout(giftMidTimerRef.current);
        giftMidTimerRef.current = null;
      }
    };
  }, []);

  const [hasTappedGift, setHasTappedGift] = React.useState(false);
  const handleGiftOpenClick = React.useCallback(() => {
    if (isGiftOpening || giftModalOpen) return;
    setHasTappedGift(true);
    setGiftOpeningMid(true);
    if (giftMidTimerRef.current) clearTimeout(giftMidTimerRef.current);
    giftMidTimerRef.current = setTimeout(
      () => {
        setGiftOpeningMid(false);
        giftMidTimerRef.current = null;
      },
      reduce ? 50 : 270,
    );
    triggerGiftInteraction();
  }, [giftModalOpen, isGiftOpening, reduce, triggerGiftInteraction]);

  const giftImageSrc =
    giftOpeningMid || giftStage === "glow" || giftStage === "hover"
      ? `${ASSET_BASE}/gift-pouch-opening.webp`
      : giftStage === "open" || giftStage === "active"
        ? `${ASSET_BASE}/gift-pouch-opened.webp`
        : `${ASSET_BASE}/gift-pouch-closed.webp`;

  // Sự kiện, lịch & đếm ngược
  const visibleEvents = React.useMemo(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Trung tâm tiệc cưới",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr = targetEvent?.startsAt || data.date || "2027-03-20T10:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  const countdownRaw = useWeddingCountdown(eventDateStr);
  const countdown = countdownRaw ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const eventMonths = React.useMemo(() => {
    const primary = extractHcmYmd(eventDateStr) ?? { year: 2027, month: 2, day: 20 };
    const monthKeys = new Map<string, { year: number; month: number }>();
    monthKeys.set(`${primary.year}-${primary.month}`, {
      year: primary.year,
      month: primary.month,
    });
    visibleEvents.forEach((evt) => {
      const ymd = extractHcmYmd(evt.startsAt || data.date || "");
      if (ymd) {
        monthKeys.set(`${ymd.year}-${ymd.month}`, {
          year: ymd.year,
          month: ymd.month,
        });
      }
    });
    return Array.from(monthKeys.values()).sort((a, b) =>
      a.year !== b.year ? a.year - b.year : a.month - b.month,
    );
  }, [eventDateStr, visibleEvents, data.date]);

  const [monthPageIdx, setMonthPageIdx] = React.useState(0);
  const safeMonthIdx = Math.min(monthPageIdx, Math.max(0, eventMonths.length - 1));
  const viewingYm = React.useMemo(
    () => eventMonths[safeMonthIdx] ?? { year: 2027, month: 2 },
    [eventMonths, safeMonthIdx],
  );

  const calendarGrid = React.useMemo(() => {
    const { year, month } = viewingYm;
    const primary = extractHcmYmd(eventDateStr);
    const eventsByDay = new Map<number, WeddingEvent[]>();

    visibleEvents.forEach((evt) => {
      const evtYmd = extractHcmYmd(evt.startsAt || data.date || "");
      if (evtYmd && evtYmd.year === year && evtYmd.month === month) {
        const list = eventsByDay.get(evtYmd.day) ?? [];
        list.push(evt);
        eventsByDay.set(evtYmd.day, list);
      }
    });

    const firstDayIndex = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: Array<{
      day: number | null;
      events: WeddingEvent[];
      isPrimary: boolean;
    }> = [];

    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: null, events: [], isPrimary: false });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dayEvents = eventsByDay.get(d) ?? [];
      const isPrimary = Boolean(
        primary && primary.year === year && primary.month === month && primary.day === d,
      );
      cells.push({ day: d, events: dayEvents, isPrimary });
    }
    return {
      monthLabel: `THÁNG ${String(month + 1).padStart(2, "0")}`,
      yearLabel: String(year),
      cells,
    };
  }, [viewingYm, visibleEvents, data.date, eventDateStr]);

  const [wheatHeartDrawn, setWheatHeartDrawn] = React.useState(false);
  const [activeCalDay, setActiveCalDay] = React.useState<number | null>(null);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);
  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

  const openAlbumLightbox = React.useCallback((idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  }, []);

  // Dữ liệu cặp đôi & gia đình
  const plan: WeddingPlan = data.plan ?? "pro";
  const isFree = plan === "free";
  const hiddenSections = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const orderOf = React.useCallback(
    (key: string) => {
      const list = data.sectionOrder?.length ? data.sectionOrder : CANONICAL_SECTION_ORDER;
      const idx = list.indexOf(key);
      return idx >= 0 ? idx : 99;
    },
    [data.sectionOrder],
  );

  const hostFirst = data.hostFirst === "bride" ? "bride" : "groom";
  const groomName = data.couple?.groomName || "Hoàng Lâm";
  const brideName = data.couple?.brideName || "Ngọc Diệp";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const coupleDisplayName = `${groomName} & ${brideName}`;
  const coverEyebrow = "Thiệp mời tham dự lễ cưới";

  const heroPhotoUrl = data.photos?.heroUrl || "/photos/1.webp";
  const galleryPhotos = data.photos?.gallery;
  const albumPhotos = React.useMemo(
    () =>
      galleryPhotos?.length
        ? galleryPhotos
        : getDemoAlbumFallback(heroPhotoUrl),
    [galleryPhotos, heroPhotoUrl],
  );
  const storyMilestones = React.useMemo(
    () => (data.story?.length ? data.story : DEFAULT_STORY_MILESTONES),
    [data.story],
  );
  const showLoveStoryFlag =
    (data as TemplateData & { showLoveStory?: boolean }).showLoveStory !== false;
  const showStory =
    !isFree &&
    !hiddenSections.has("story") &&
    !hiddenSections.has("loveStory") &&
    showLoveStoryFlag;

  const dressColors = React.useMemo(() => getDressColors(data), [data]);
  const effectiveWeddingSlug =
    weddingSlug ?? (mode === "demo" || mode === "preview" ? "demo-mua-thuong" : undefined);

  const dateDot = `${String(dateParts.day).padStart(2, "0")}.${String(dateParts.month).padStart(2, "0")}.${dateParts.year}`;
  const googleCalHref = React.useMemo(() => {
    const title = encodeURIComponent(`Lễ Cưới ${groomName} & ${brideName}`);
    const dates = encodeURIComponent(formatGoogleCalendarTime(eventDateStr));
    const location = encodeURIComponent(
      targetEvent?.venueAddress || targetEvent?.venueName || "TP. Hồ Chí Minh",
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&location=${location}`;
  }, [groomName, brideName, eventDateStr, targetEvent]);

  return (
    <div
      ref={rootRef}
      data-template-id="mua-thuong"
      className={cn(
        "relative w-full antialiased selection:bg-[#C89B90]/35 selection:text-[#3A2E25]",
        contained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-clip"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen overflow-x-clip",
      )}
      style={{
        backgroundColor: BG_BASE,
        color: TEXT_PRIMARY,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Nền vải linen thô kem yến mạch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-linen-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.36,
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu Đồng Quê Êm Dịu"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA HỘP KỶ VẬT VẢI LINEN & REN MÓC (COLLAGE 7 ASSET 60FPS)
          ============================================================ */}
      {!coverGone && (
        <div
          key="harvest-linen-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-6 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Backdrop vải linen */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: BG_BASE,
              backgroundImage: `url(${ASSET_BASE}/bg-linen-paper.webp)`,
              backgroundSize: "420px auto",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          />

          {/* 2 cánh ren cotton + dải vải linen trên & dưới trượt mở hoàn toàn */}
          <div
            ref={laceTopRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20"
            style={{ willChange: "transform, opacity" }}
          >
            <img
              src={`${ASSET_BASE}/cotton-lace-trim.webp`}
              alt=""
              loading="eager"
              decoding="async"
              className="h-9 w-full rotate-180 object-cover opacity-90 sm:h-11"
            />
          </div>
          <div
            ref={laceBottomRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
            style={{ willChange: "transform, opacity" }}
          >
            <img
              src={`${ASSET_BASE}/cotton-lace-trim.webp`}
              alt=""
              loading="eager"
              decoding="async"
              className="h-9 w-full object-cover opacity-90 sm:h-11"
            />
          </div>

          {/* Khối collage bìa trung tâm tản đa tầng theo Z-depth */}
          <div
            className="relative z-10 flex w-full max-w-[332px] flex-col items-center text-center"
            style={{
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.18s ease" : undefined,
            }}
          >
            <p
              ref={coverEyebrowRef}
              className="mb-3 text-[11px] uppercase tracking-[0.2em]"
              style={{ color: TEXT_SECONDARY, willChange: "opacity" }}
            >
              {coverEyebrow}
            </p>

            {/* Collage mảnh vải caro + ảnh cưới + băng keo + tem + bó lúa hoa oải hương */}
            <div className="relative mx-auto flex w-[min(74vw,246px)] items-center justify-center py-2">
              <img
                ref={mtGinghamRef}
                src={`${ASSET_BASE}/fabric-gingham-patch.webp`}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full scale-[1.08] rotate-[2.5deg] object-cover opacity-92 drop-shadow-[0_10px_20px_rgba(58,46,37,0.12)]"
                style={{ willChange: "transform, opacity" }}
              />

              <div
                ref={mtCenterPhotoRef}
                className="relative w-full bg-[#F8F3EB] p-2 shadow-[0_12px_26px_rgba(58,46,37,0.16)]"
                style={{ transform: "rotate(-2deg)", willChange: "transform, opacity" }}
              >
                <img
                  ref={mtWashiRef}
                  src={`${ASSET_BASE}/washi-tape-gingham.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-1 object-contain opacity-92"
                  style={{ willChange: "transform, opacity" }}
                />
                <img
                  ref={mtStampRef}
                  src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -right-4 -top-4 z-30 h-14 w-auto rotate-12 object-contain drop-shadow-xs"
                  style={{ willChange: "transform, opacity" }}
                />
                <img
                  ref={mtWheatRef}
                  src={`${ASSET_BASE}/pressed-wheat-lavender.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -bottom-5 -left-6 z-30 h-20 w-auto -rotate-12 object-contain drop-shadow-xs"
                  style={{ willChange: "transform, opacity" }}
                />

                <div className="aspect-[4/4.6] w-full overflow-hidden bg-[#E5DBCE]">
                  <img
                    src={heroPhotoUrl}
                    alt={`${groomName} & ${brideName}`}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_20%] saturate-[0.9] contrast-[0.98]"
                  />
                </div>
              </div>
            </div>

            {/* Dải giấy xé in tên cặp đôi Charm & ngày cưới (0 object-fill) */}
            <div ref={mtNewsprintRef} className="w-full" style={{ willChange: "transform, opacity" }}>
              <div
                className="relative mx-auto mt-4 w-full max-w-[300px] px-5 py-2.5"
                style={{ filter: "drop-shadow(0 4px 10px rgba(45,35,25,0.12))" }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden bg-[#F6EFE3]"
                  style={{
                    clipPath: NEWSPRINT_SLIP_CLIP,
                    WebkitClipPath: NEWSPRINT_SLIP_CLIP,
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/torn-newsprint-scrap.webp`}
                    alt=""
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover opacity-32"
                  />
                </span>
                <h2
                  className="relative z-10 font-normal leading-[1.15]"
                  style={{
                    fontFamily: CHARM_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                    fontSize: "clamp(1.5rem, 6.4vw, 1.95rem)",
                  }}
                >
                  {groomName} <span style={{ color: ACCENT_BRICK }}>&amp;</span> {brideName}
                </h2>
              </div>

              <p
                className="mt-2 text-xs font-bold tracking-[0.2em]"
                style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
              >
                {dateDot}
              </p>
            </div>

            {/* Nút nhãn vải khâu chỉ viền nét đứt */}
            <button
              ref={coverCtaRef}
              type="button"
              data-cover-open="true"
              onClick={handleOpenCover}
              disabled={isOpening}
              className="relative z-20 mt-4 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-2.5 border border-dashed bg-[#F8F3EB] px-6 py-2 shadow-[0_6px_14px_rgba(58,46,37,0.1)] transition-transform hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
              style={{ borderColor: EARTH_BROWN, color: TEXT_PRIMARY, willChange: "transform, opacity" }}
            >
              <HarvestTapBeacon active={!isOpening} />
              <span className="text-xs font-medium tracking-[0.08em]">Mở hộp kỷ vật</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          10 PHẦN COLLAGE ĐA CHẤT LIỆU (CANONICAL_SECTION_ORDER)
          ============================================================ */}
      <HarvestScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-20 overflow-x-clip px-5 pb-16 sm:gap-24 sm:px-7 sm:pb-20",
            contained ? "pt-12 sm:pt-14" : "pt-10 sm:pt-12",
          )}
        >
          {/* PHẦN 01 — HERO (order: -1): ẢNH TREO KẸP GỖ & KÉO HÉ THIỆP LỜI MỜI */}
          <section
            style={{ order: -1 }}
            className={cn(
              "flex flex-col items-center text-center",
              !coverGone && !isOpening && "opacity-0 pointer-events-none",
            )}
          >
            <div
              ref={heroZoomRef}
              className="flex w-full flex-col items-center"
              style={{
                opacity: coverGone || (reduce && isOpening) ? 1 : 0,
                transform:
                  coverGone || (reduce && isOpening)
                    ? "scale3d(1, 1, 1)"
                    : "scale3d(1.03, 1.03, 1)",
                transition: reduce
                  ? "opacity 0.16s ease, transform 0.16s ease"
                  : undefined,
                willChange: coverGone ? undefined : "transform, opacity",
              }}
            >
              <p
                className="mb-4 text-[11px] uppercase tracking-[0.2em]"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              {/* Sợi dây gai chạy ngang phía trên */}
              <div className="relative mx-auto w-full max-w-[348px] pt-2 pb-4">
                <HempTwineLine />

                {/* Cụm ảnh treo kẹp gỗ + tấm thiệp lời mời kẹp phía sau (đung đưa con lắc tắt dần khi vừa mở hộp) */}
                <div
                  ref={heroSwingHintRef}
                  className="relative mx-auto mt-1 w-[84%] max-w-[292px]"
                >
                <m.div
                  ref={heroSwingWrapRef}
                  className="relative w-full"
                  style={{
                    transformOrigin: "top center",
                    willChange: coverGone && !heroSwingInView ? undefined : "transform",
                  }}
                  animate={heroSwingInView ? { rotate: [0, -2.5, 2.2, 0] } : { rotate: 0 }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    repeatDelay: 2.2,
                    ease: "easeInOut",
                  }}
                >
                  {/* Tấm thiệp lời mời kẹp phía sau — trượt hé sang phải khi chạm kẹp gỗ */}
                  <div
                    data-hero-peek-card="true"
                    className="flex aspect-[4/5] w-full flex-col items-center justify-center border border-dashed bg-[#F8F3EB] px-5 py-7 text-center shadow-[0_8px_20px_rgba(58,46,37,0.08)]"
                    style={{
                      borderColor: EARTH_BROWN,
                      transform: heroPeekOpen
                        ? "translate3d(12px, 8px, 0) rotate(2deg)"
                        : "translate3d(4px, 4px, 0) rotate(1deg)",
                      transition: reduce
                        ? "none"
                        : "transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                      alt=""
                      aria-hidden="true"
                      className="mb-3 h-12 w-auto object-contain opacity-85"
                    />
                    <span
                      className="text-xs font-bold tracking-[0.18em]"
                      style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                    >
                      {dateDot}
                    </span>
                    <p
                      className="mt-3 text-base italic leading-[1.72]"
                      style={{ fontFamily: TITLE_FONT, color: TEXT_PRIMARY }}
                    >
                      &ldquo;
                      {data.quote ||
                        "Giữa hương lúa chín và nắng sớm hiên nhà, hai đứa hẹn nhau viết tiếp những ngày an yên bên gia đình."}
                      &rdquo;
                    </p>
                    <span
                      className="mt-4 text-lg"
                      style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                    >
                      — {coupleDisplayName} —
                    </span>
                  </div>

                  {/* Tấm ảnh cưới treo kẹp gỗ đặt phía trước — nghiêng đung đưa sang trái khi chạm */}
                  <button
                    type="button"
                    onClick={handleToggleHeroPeek}
                    aria-pressed={heroPeekOpen}
                    data-hero-clothespin-btn="true"
                    className="group absolute inset-0 z-20 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                    style={{
                      transformOrigin: "top center",
                      transform: heroPeekOpen
                        ? "translate3d(-16px, 6px, 0) rotate(-14deg) scale3d(0.9, 0.9, 1)"
                        : "translate3d(0px, 0px, 0) rotate(-1.2deg) scale3d(1, 1, 1)",
                      opacity: heroPeekOpen ? 0.22 : 1,
                      transition: reduce
                        ? "opacity 0.05s"
                        : "transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease",
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/fabric-gingham-patch.webp`}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 h-[calc(100%+12px)] w-[calc(100%+16px)] rotate-[2.2deg] object-cover opacity-85"
                    />
                    <div className="relative h-full w-full bg-[#F8F3EB] p-2.5 pb-4 shadow-[0_12px_26px_rgba(58,46,37,0.14)]">
                      {/* Kẹp gỗ mini treo lên dây ở đỉnh giữa */}
                      <img
                        src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                        alt="Kẹp gỗ giữ ảnh cưới"
                        className="pointer-events-none absolute -top-8 left-1/2 z-30 h-11 w-auto -translate-x-1/2 object-contain"
                      />
                      <div className="aspect-[4/5] w-full overflow-hidden bg-[#E5DBCE]">
                        <img
                          src={heroPhotoUrl}
                          alt={`${groomFullName} & ${brideFullName}`}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                        />
                      </div>
                    </div>
                  </button>
                </m.div>
                </div>

                {/* Nút chạm kẹp gỗ hé thiệp lời mời kèm mấu chỉ gai */}
                <div className="relative z-30 mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={handleToggleHeroPeek}
                    className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-2 border border-dashed bg-[#F8F3EB] px-4 py-1 text-xs transition-colors hover:bg-[#E5DBCE]/50"
                    style={{
                      borderColor: EARTH_BROWN,
                      color: TEXT_PRIMARY,
                      boxShadow: PAPER_CONTACT_SHADOW,
                    }}
                  >
                    {!hasPeekedHeroOnce && !heroPeekOpen && <KraftTwinePullTabSvg />}
                    <span>
                      {heroPeekOpen ? "Khép lại ảnh cưới" : "Chạm kẹp gỗ xem lời nhắn"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Tên đầy đủ cặp đôi trên dải giấy xé (0 object-fill) */}
              <div
                className="relative mt-4 w-full max-w-[338px] px-6 py-3"
                style={{ filter: "drop-shadow(0 4px 10px rgba(45,35,25,0.12))" }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden bg-[#F6EFE3]"
                  style={{
                    clipPath: NEWSPRINT_SLIP_CLIP,
                    WebkitClipPath: NEWSPRINT_SLIP_CLIP,
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/torn-newsprint-scrap.webp`}
                    alt=""
                    className="h-full w-full object-cover opacity-32"
                  />
                </span>
                <h1
                  className="relative z-10 font-normal leading-[1.15]"
                  style={{
                    fontFamily: CHARM_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                    fontSize: "clamp(1.85rem, 7.6vw, 2.55rem)",
                  }}
                >
                  <span className="block">{groomFullName}</span>
                  <span
                    className="my-0.5 block text-2xl"
                    style={{ color: ACCENT_BRICK }}
                  >
                    &amp;
                  </span>
                  <span className="block">{brideFullName}</span>
                </h1>
              </div>

              <p
                className="mt-3 text-sm font-bold tracking-[0.2em]"
                style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
              >
                {dateDot}
              </p>
            </div>
          </section>

          {coverGone && (
            <>
              {/* PHẦN 02: GIA ĐÌNH (2 chất liệu lệch nhịp — Bưu thiếp viền ren & Thư khâu chỉ lót vải gingham, 0 vỡ tên) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="mb-8 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div className="flex w-full max-w-[404px] flex-col gap-8">
                        {(hostFirst === "groom"
                          ? (["groom", "bride"] as const)
                          : (["bride", "groom"] as const)
                        ).map((side, idx) => {
                          const isGroom = side === "groom";
                          const parentsText = isGroom
                            ? data.couple?.groomParents
                            : data.couple?.brideParents;
                          const lines = (
                            parentsText ||
                            (isGroom
                              ? "Ông Lê Văn Thành & Bà Phạm Thị Hương"
                              : "Ông Đỗ Minh Đức & Bà Trần Thu Thủy")
                          )
                            .split(/\n|&/)
                            .map((s) => s.trim())
                            .filter(Boolean);

                          if (idx === 0) {
                            return (
                              <div
                                key={side}
                                className="relative mr-auto w-[92%] border border-dashed bg-[#F8F3EB] px-5 pt-6 pb-8 text-center"
                                style={{
                                  borderColor: BORDER_STITCH,
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: "rotate(-0.8deg)",
                                }}
                              >
                                <img
                                  src={`${ASSET_BASE}/bg-linen-paper.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22"
                                />
                                <img
                                  src={`${ASSET_BASE}/washi-tape-gingham.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-4.5 w-16 -translate-x-1/2 rotate-1 object-contain opacity-92"
                                />
                                <img
                                  src={`${ASSET_BASE}/cotton-lace-trim.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-6 w-full object-cover opacity-88"
                                />

                                <div className="relative z-10">
                                  <p
                                    className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                                    style={{ color: SAGE_LEAF }}
                                  >
                                    {isGroom ? "Nhà Trai" : "Nhà Gái"}
                                  </p>
                                  <div className="mt-2.5 space-y-0.5 text-sm font-medium leading-relaxed">
                                    {lines.map((line, lIdx) => (
                                      <p key={lIdx} style={{ color: TEXT_PRIMARY }}>
                                        {line}
                                      </p>
                                    ))}
                                  </div>
                                  <div
                                    className="mx-auto mt-3.5 w-24 border-t pt-2.5"
                                    style={{ borderColor: BORDER_STITCH }}
                                  />
                                  <p
                                    className="text-[11px] uppercase tracking-[0.16em]"
                                    style={{ color: EARTH_BROWN }}
                                  >
                                    {isGroom ? "Trưởng Nam" : "Ái Nữ"}
                                  </p>
                                  <p
                                    className="mt-1 whitespace-nowrap font-normal"
                                    style={{
                                      fontFamily: CHARM_FONT,
                                      fontSynthesis: "none",
                                      color: TEXT_PRIMARY,
                                      fontSize: "clamp(1.38rem, 5.6vw, 1.7rem)",
                                    }}
                                  >
                                    {isGroom ? groomFullName : brideFullName}
                                  </p>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={side}
                              className="relative ml-auto w-[92%]"
                            >
                              <img
                                src={`${ASSET_BASE}/fabric-gingham-patch.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                className="pointer-events-none absolute -inset-2 h-[calc(100%+10px)] w-[calc(100%+12px)] -rotate-2 object-cover opacity-75"
                              />
                              <div
                                className="relative border border-dashed bg-[#F8F3EB] px-5 py-6 text-center"
                                style={{
                                  borderColor: BORDER_STITCH,
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: "rotate(0.9deg)",
                                }}
                              >
                                <img
                                  src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-3.5 right-3 z-20 h-13 w-auto rotate-12 object-contain opacity-92 drop-shadow-xs"
                                />
                                <p
                                  className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                                  style={{ color: SAGE_LEAF }}
                                >
                                  {isGroom ? "Nhà Trai" : "Nhà Gái"}
                                </p>
                                <div className="mt-2.5 space-y-0.5 text-sm font-medium leading-relaxed">
                                  {lines.map((line, lIdx) => (
                                    <p key={lIdx} style={{ color: TEXT_PRIMARY }}>
                                      {line}
                                    </p>
                                  ))}
                                </div>
                                <div
                                  className="mx-auto mt-3.5 w-24 border-t border-dashed pt-2.5"
                                  style={{ borderColor: BORDER_STITCH }}
                                />
                                <p
                                  className="text-[11px] uppercase tracking-[0.16em]"
                                  style={{ color: EARTH_BROWN }}
                                >
                                  {isGroom ? "Trưởng Nam" : "Ái Nữ"}
                                </p>
                                <p
                                  className="mt-1 whitespace-nowrap font-normal"
                                  style={{
                                    fontFamily: CHARM_FONT,
                                    fontSynthesis: "none",
                                    color: TEXT_PRIMARY,
                                    fontSize: "clamp(1.38rem, 5.6vw, 1.7rem)",
                                  }}
                                >
                                  {isGroom ? groomFullName : brideFullName}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 03: THỜI GIAN & ĐỊA ĐIỂM (Bưu thiếp đồng quê nằm ngang 2 cột chuẩn tỉ lệ, 0 object-fill) */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="mb-6 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      {/* Tờ lịch giấy xé ngày cưới (không gãy dòng năm) */}
                      <div
                        className="relative mb-8 min-w-[168px] bg-[#F8F3EB] px-5 pt-5 pb-4 text-center"
                        style={{
                          boxShadow: PAPER_CONTACT_SHADOW,
                          transform: "rotate(-1.5deg)",
                        }}
                      >
                        <img
                          src={`${ASSET_BASE}/washi-tape-gingham.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-4 w-14 -translate-x-1/2 rotate-2 object-contain"
                        />
                        <span
                          className="block text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                        >
                          THÁNG {String(dateParts.month).padStart(2, "0")}
                        </span>
                        <span
                          className="my-0.5 block text-4xl font-normal leading-none"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: TEXT_PRIMARY,
                          }}
                        >
                          {dateParts.day}
                        </span>
                        <span
                          className="mt-1 block whitespace-nowrap text-[11px] font-bold tracking-[0.12em]"
                          style={{ fontFamily: MONO_FONT, color: TEXT_PRIMARY }}
                        >
                          {String(dateParts.day).padStart(2, "0")} · {String(dateParts.month).padStart(2, "0")} · {dateParts.year}
                        </span>
                        <span
                          className="mt-0.5 block text-[10.5px]"
                          style={{ fontFamily: BODY_FONT, color: TEXT_SECONDARY }}
                        >
                          {dateParts.weekday}
                        </span>
                      </div>

                      <div className="flex w-full flex-col gap-7">
                        {visibleEvents.map((evt, idx) => {
                          const evtIso = resolveEventIso(evt.startsAt, data.date);
                          const evtParts = formatWeddingDateParts(evtIso);
                          const evtLunar = formatLunarDateClean(evtIso);
                          const evtDateDot = `${String(evtParts.day).padStart(2, "0")}.${String(evtParts.month).padStart(2, "0")}.${evtParts.year}`;
                          const directionsHref = getEventDirectionsUrl(evt);

                          return (
                            <div
                              key={evt.id || idx}
                              className="relative mx-auto w-full max-w-[404px] border border-dashed bg-[#F8F3EB] p-2 text-left"
                              style={{
                                borderColor: BORDER_STITCH,
                                boxShadow: PAPER_CONTACT_SHADOW,
                                transform: `rotate(${idx % 2 === 0 ? "0.6deg" : "-0.6deg"})`,
                              }}
                            >
                              {/* Viền chỉ khâu kép bên trong bưu thiếp */}
                              <div
                                className="relative flex w-full items-stretch gap-3 border border-dashed p-3.5 sm:p-4"
                                style={{ borderColor: "rgba(142, 110, 83, 0.25)" }}
                              >
                                <img
                                  src={`${ASSET_BASE}/bg-linen-paper.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                                />

                                {/* Cột trái bưu thiếp: thông tin lễ & địa điểm */}
                                <div className="relative z-10 min-w-0 flex-1 pr-1">
                                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span
                                      className="text-xs font-bold tracking-[0.14em]"
                                      style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                                    >
                                      {evtParts.time || "10:00"}
                                    </span>
                                    <span
                                      className="whitespace-nowrap text-[11px]"
                                      style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                                    >
                                      {evtParts.weekday} · {evtDateDot}
                                    </span>
                                  </div>

                                  <h3
                                    className="mt-1.5 text-xl font-normal italic leading-snug"
                                    style={{
                                      fontFamily: TITLE_FONT,
                                      fontSynthesis: "none",
                                      color: TEXT_PRIMARY,
                                    }}
                                  >
                                    {evt.title || "Lễ Thành Hôn"}
                                  </h3>

                                  {evtLunar && (
                                    <p
                                      className="mt-0.5 text-xs italic"
                                      style={{ color: TEXT_SECONDARY }}
                                    >
                                      ({evtLunar})
                                    </p>
                                  )}

                                  <p
                                    className="mt-2 text-sm font-semibold"
                                    style={{ color: TEXT_PRIMARY }}
                                  >
                                    {evt.venueName}
                                  </p>
                                  {evt.venueAddress && (
                                    <p
                                      className="mt-0.5 text-xs sm:text-sm leading-relaxed"
                                      style={{ color: TEXT_SECONDARY }}
                                    >
                                      {evt.venueAddress}
                                    </p>
                                  )}
                                </div>

                                {/* Cột phải bưu thiếp: con dấu bưu cục SVG, tem thật & nút bản đồ */}
                                <div
                                  className="relative z-10 flex w-[104px] shrink-0 flex-col items-center justify-between border-l border-dashed pl-2.5 text-center sm:w-[114px]"
                                  style={{ borderColor: BORDER_STITCH }}
                                >
                                  <div className="relative flex w-full justify-end pt-0.5">
                                    <svg
                                      viewBox="0 0 54 54"
                                      aria-hidden="true"
                                      className="pointer-events-none absolute -left-2 top-3 h-11 w-11 -rotate-12 opacity-65"
                                    >
                                      <circle
                                        cx="27"
                                        cy="27"
                                        r="23"
                                        fill="none"
                                        stroke={ACCENT_BRICK}
                                        strokeWidth="1.2"
                                        strokeDasharray="3 2"
                                      />
                                      <text
                                        x="27"
                                        y="25"
                                        textAnchor="middle"
                                        fill={ACCENT_BRICK}
                                        fontSize="6"
                                        fontFamily="monospace"
                                        letterSpacing="1"
                                      >
                                        BƯU CỤC
                                      </text>
                                      <text
                                        x="27"
                                        y="34"
                                        textAnchor="middle"
                                        fill={ACCENT_BRICK}
                                        fontSize="6.5"
                                        fontFamily="monospace"
                                        fontWeight="bold"
                                      >
                                        {String(evtParts.day).padStart(2, "0")}.{String(evtParts.month).padStart(2, "0")}
                                      </text>
                                    </svg>
                                    <img
                                      src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="h-14 w-auto rotate-3 object-contain opacity-92 drop-shadow-xs"
                                    />
                                  </div>

                                  {directionsHref && (
                                  <a
                                    href={directionsHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1 border border-dashed bg-[#F2EAE0] px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-[#E5DBCE]"
                                    style={{ borderColor: EARTH_BROWN, color: TEXT_PRIMARY }}
                                  >
                                    <RuralPinSvg />
                                    <span>Chỉ đường</span>
                                  </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 04: CHUYỆN CHÚNG MÌNH (Dây phơi ảnh kẹp gỗ & kéo giấy báo xé) */}
              {showStory && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="mb-6 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>

                      <HarvestClotheslineStory
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        reducedMotion={reduce}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 05: TRANG PHỤC THAM DỰ (Mảnh vải swatch cắt răng cưa thợ may, 0 mã hex) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="relative flex flex-col items-center px-3 py-4">
                      <h2
                        className="mb-2 text-2xl sm:text-[28px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Trang Phục Tham Dự
                      </h2>

                      {!hasTappedDress ? (
                        <p
                          className="mb-5 text-xs italic"
                          style={{ color: ACCENT_BRICK }}
                        >
                          Chạm mảnh vải chọn gam màu
                        </p>
                      ) : (
                        <div className="mb-4" />
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          const rot = [-3, 1.8, -1.5, 2.4, -2][idx % 5];
                          return (
                            <button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Mảnh vải trang phục ${idx + 1}`}
                              className="group relative cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                              style={{
                                transform: isSelected
                                  ? "translate3d(0, -8px, 0) rotate(0deg) scale3d(1.12, 1.12, 1)"
                                  : `rotate(${rot}deg) scale3d(1, 1, 1)`,
                                transition: "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                              }}
                            >
                              <span
                                className="inline-flex"
                                style={{
                                  filter: isSelected
                                    ? "drop-shadow(0 8px 14px rgba(58, 46, 37, 0.24))"
                                    : "drop-shadow(0 3px 6px rgba(58, 46, 37, 0.16))",
                                }}
                              >
                                <span
                                  className="block h-12 w-12 sm:h-13 sm:w-13"
                                  style={{
                                    backgroundColor: hex,
                                    backgroundImage:
                                      "repeating-linear-gradient(45deg, rgba(58,46,37,0.03) 0px, rgba(58,46,37,0.03) 2px, transparent 2px, transparent 4px)",
                                    clipPath: PINKING_SHEAR_CLIP,
                                    WebkitClipPath: PINKING_SHEAR_CLIP,
                                  }}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <img
                        src={`${ASSET_BASE}/cotton-lace-trim.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none mt-6 h-5 w-44 object-cover opacity-75"
                      />
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 06: LỊCH CƯỚI & ĐẾM NGƯỢC (Tờ lịch treo dây gai 2 kẹp gỗ + dải báo đếm ngược) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex w-full flex-col items-center">
                      <h2
                        className="mb-5 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Lịch Ngày Vui
                      </h2>

                      {/* Sợi dây gai treo lịch */}
                      <HempTwineLine className="max-w-[366px]" />

                      <div
                        className="relative -mt-1.5 w-full max-w-[366px] border border-dashed bg-[#F8F3EB] px-5 pt-7 pb-6"
                        style={{
                          borderColor: BORDER_STITCH,
                          boxShadow: PAPER_CONTACT_SHADOW,
                        }}
                      >
                        {/* 2 kẹp gỗ treo lịch ở 2 góc trên */}
                        <img
                          src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -top-6 left-7 z-20 h-9 w-auto -rotate-6 object-contain"
                        />
                        <img
                          src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -top-6 right-7 z-20 h-9 w-auto rotate-6 object-contain"
                        />

                        <div
                          className="mb-4 flex items-center justify-between border-b pb-3"
                          style={{ borderColor: BORDER_STITCH }}
                        >
                          {eventMonths.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setMonthPageIdx((prev) =>
                                  prev > 0 ? prev - 1 : eventMonths.length - 1,
                                )
                              }
                              aria-label="Tháng trước"
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#E5DBCE]"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                          ) : (
                            <span className="w-8" />
                          )}

                          <span
                            className="text-xs font-bold tracking-[0.2em]"
                            style={{ fontFamily: MONO_FONT, color: TEXT_PRIMARY }}
                          >
                            {calendarGrid.monthLabel} · {calendarGrid.yearLabel}
                          </span>

                          {eventMonths.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setMonthPageIdx((prev) => (prev + 1) % eventMonths.length)
                              }
                              aria-label="Tháng sau"
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#E5DBCE]"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          ) : (
                            <span className="w-8" />
                          )}
                        </div>

                        <div
                          className="mb-2 grid grid-cols-7 gap-1 text-[11px] font-medium"
                          style={{ color: TEXT_SECONDARY }}
                        >
                          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                            <div key={d} className="py-1">
                              {d}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-7 gap-y-2 text-sm">
                          {calendarGrid.cells.map((cell, idx) => {
                            if (cell.day === null) {
                              return <div key={`empty-${idx}`} className="h-10" />;
                            }
                            const hasEvent = cell.events.length > 0;
                            const isPrimary = cell.isPrimary;
                            const isActive = activeCalDay === cell.day;

                            if (hasEvent || isPrimary) {
                              return (
                                <div
                                  key={`day-${cell.day}`}
                                  className="relative flex h-10 items-center justify-center"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playInteractionSfx("vintage-stamp", { muted: sfxMuted });
                                      if (isPrimary) setWheatHeartDrawn(true);
                                      setActiveCalDay((prev) =>
                                        prev === cell.day ? null : cell.day,
                                      );
                                    }}
                                    aria-label={`Đóng dấu bông lúa ngày cưới ${cell.day}`}
                                    className="relative flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-full font-bold transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                                    style={{
                                      color: TEXT_PRIMARY,
                                      backgroundColor:
                                        isPrimary && !wheatHeartDrawn
                                          ? "rgba(200, 155, 144, 0.25)"
                                          : isActive
                                            ? "rgba(214, 180, 114, 0.25)"
                                            : "transparent",
                                      border:
                                        isPrimary && !wheatHeartDrawn
                                          ? `1.5px dashed ${ACCENT_BRICK}`
                                          : !isPrimary && hasEvent
                                            ? `1.5px solid ${SAGE_LEAF}`
                                            : undefined,
                                    }}
                                  >
                                    {cell.day}
                                    {isPrimary && (
                                      <CalendarWheatHeartSvg
                                        drawn={wheatHeartDrawn}
                                        reducedMotion={reduce}
                                      />
                                    )}
                                    {isPrimary && !wheatHeartDrawn && (
                                      <m.span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                        style={{ borderColor: ACCENT_BRICK }}
                                        animate={reduce ? undefined : { opacity: [0.3, 0.88, 0.3], scale: [1, 1.08, 1] }}
                                        transition={reduce ? undefined : { duration: 2.0, repeat: Infinity, ease: "easeInOut" }}
                                      />
                                    )}
                                  </button>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={`day-${cell.day}`}
                                className="flex h-10 items-center justify-center"
                                style={{ color: TEXT_PRIMARY }}
                              >
                                {cell.day}
                              </div>
                            );
                          })}
                        </div>

                        <div
                          className="mt-4 border-t border-dashed pt-3.5 text-center"
                          style={{ borderColor: BORDER_STITCH }}
                        >
                          <p
                            className="text-xs italic"
                            style={{
                              color: wheatHeartDrawn ? ACCENT_BRICK : TEXT_SECONDARY,
                            }}
                          >
                            {wheatHeartDrawn
                              ? "Đã lưu dấu trái tim bông lúa cho ngày vui"
                              : "Chạm ngày cưới để đóng dấu bông lúa"}
                          </p>
                          {(activeCalDay !== null || visibleEvents.length > 0) && (
                            <div className="mt-2 space-y-1 text-xs" style={{ color: TEXT_PRIMARY }}>
                              {(activeCalDay !== null
                                ? calendarGrid.cells.find((c) => c.day === activeCalDay)?.events ??
                                  visibleEvents
                                : visibleEvents
                              ).map((evt, idx) => {
                                const evtIso = resolveEventIso(evt.startsAt, data.date);
                                const evtParts = formatWeddingDateParts(evtIso);
                                return (
                                  <p key={evt.id || idx}>
                                    <span className="font-semibold">{evt.title}</span> ·{" "}
                                    {evtParts.time} · {evt.venueName}
                                  </p>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Dải băng giấy báo xé ngang đếm ngược (0 object-fill, mực nâu trầm) */}
                      {countdown.finished ? (
                        <p
                          className="mt-7 text-2xl"
                          style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                        >
                          Chúng mình đã về chung một nhà
                        </p>
                      ) : (
                        <div
                          className="relative mt-7 w-full max-w-[366px] px-4 py-3.5"
                          style={{
                            filter: "drop-shadow(0 6px 14px rgba(45,35,25,0.14))",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-hidden bg-[#EFE6D6]"
                            style={{
                              clipPath: NEWSPRINT_SLIP_CLIP,
                              WebkitClipPath: NEWSPRINT_SLIP_CLIP,
                            }}
                          >
                            <img
                              src={`${ASSET_BASE}/torn-newsprint-scrap.webp`}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover opacity-32"
                            />
                          </span>
                          <div className="relative z-10 grid grid-cols-4 gap-2 text-center">
                            {[
                              { val: String(countdown.days), lbl: "NGÀY" },
                              { val: padCountdownUnit(countdown.hours), lbl: "GIỜ" },
                              { val: padCountdownUnit(countdown.minutes), lbl: "PHÚT" },
                              { val: padCountdownUnit(countdown.seconds), lbl: "GIÂY" },
                            ].map((unit) => (
                              <div key={unit.lbl} className="flex flex-col items-center">
                                <span
                                  className="text-2xl sm:text-[28px] font-normal leading-none tabular-nums"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: TEXT_PRIMARY,
                                  }}
                                >
                                  {unit.val}
                                </span>
                                <span
                                  className="mt-1 text-[10px] font-semibold tracking-[0.14em]"
                                  style={{ fontFamily: BODY_FONT, color: ACCENT_BRICK }}
                                >
                                  {unit.lbl}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <a
                        href={googleCalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 inline-flex min-h-[44px] items-center gap-2 border border-dashed bg-[#F8F3EB] px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#E5DBCE]"
                        style={{
                          borderColor: EARTH_BROWN,
                          color: TEXT_PRIMARY,
                          boxShadow: PAPER_CONTACT_SHADOW,
                        }}
                      >
                        <Calendar className="h-3.5 w-3.5" style={{ color: ACCENT_BRICK }} />
                        <span>Lưu Vào Lịch</span>
                      </a>
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 07: QUÀ MỪNG (Túi quà Kraft buộc dây gai & dấu sáp đỏ gạch 3 trạng thái) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="mb-4 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Túi Quà Mừng Cưới
                      </h2>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        onMouseEnter={() => !isGiftOpening && setGiftStage("glow")}
                        onMouseLeave={() =>
                          !isGiftOpening &&
                          giftStage !== "open" &&
                          setGiftStage("normal")
                        }
                        disabled={isGiftOpening}
                        aria-label="Mở túi quà mừng cưới"
                        className="relative my-2 flex h-48 w-48 cursor-pointer touch-manipulation items-center justify-center transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Túi quà giấy Kraft buộc dây gai"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                        {giftStage === "normal" && !giftModalOpen && !hasTappedGift && (
                          <m.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-4 rounded-full border border-dashed"
                            style={{ borderColor: EARTH_BROWN }}
                            animate={reduce ? undefined : { opacity: [0.25, 0.72, 0.25], scale: [0.98, 1.03, 0.98] }}
                            transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-3 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center border border-dashed bg-[#F8F3EB] px-6 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#E5DBCE] disabled:opacity-75"
                        style={{ borderColor: EARTH_BROWN, color: TEXT_PRIMARY }}
                      >
                        <span>{hasTappedGift ? "Mở Túi Quà Mừng" : "Chạm Mở Túi Quà"}</span>
                      </button>
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 08: XÁC NHẬN THAM DỰ (RSVP giấy hồi đáp khâu chỉ + tem đồng quê) */}
              {!hiddenSections.has("rsvp") && (
                <section style={{ order: orderOf("rsvp") }} className="relative pt-4">
                  <div className="relative">
                    <img
                      src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute -top-4 right-3 z-20 h-14 w-auto rotate-12 object-contain drop-shadow-xs"
                    />
                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="minimal"
                      contained={contained}
                      inviteSlug={inviteSlug}
                      weddingSlug={weddingSlug}
                      invitationMode={invitationMode}
                      guestName={guestName}
                      initialStatus={initialStatus}
                      initialPlusOnes={initialPlusOnes}
                      initialDiet={initialDiet}
                      initialSongRequest={initialSongRequest}
                      initialRideNeeded={initialRideNeeded}
                      onRsvpSuccess={() => setRsvpSubmittedGlow(true)}
                      customTheme={{
                        isDark: false,
                        wrap: "bg-transparent text-[#3A2E25]",
                        eyebrow: "text-[#7F876B]",
                        heading:
                          "font-normal italic tracking-wide text-[#3A2E25] [font-synthesis:none]",
                        subtext: "text-[#6B5A4C]",
                        card: "bg-[#F8F3EB] border border-dashed border-[#8E6E53]/50 text-[#3A2E25] shadow-[0_8px_22px_rgba(58,46,37,0.07)]",
                        input:
                          "rounded-none border-0 border-b border-[#8E6E53]/45 bg-transparent px-0 text-[#3A2E25] placeholder:text-[#6B5A4C]/65 focus:border-[#B36A5E] focus:ring-0",
                        primaryBtn:
                          "bg-[#B36A5E] border-[#B36A5E] text-[#F8F3EB] hover:bg-[#9C594E] font-medium",
                        outlineBtn:
                          "border-[#8E6E53]/50 bg-[#F2EAE0] text-[#3A2E25] hover:bg-[#E5DBCE]",
                        alert: "border-[#8E6E53]/40 bg-[#F8F3EB] text-[#3A2E25]",
                        badge: "border-[#8E6E53]/40 bg-[#F8F3EB] text-[#B36A5E]",
                        optionBg: "#F8F3EB",
                        optionColor: "#3A2E25",
                      }}
                    />
                  </div>
                </section>
              )}

              {/* PHẦN 09: ALBUM ẢNH CƯỚI (Dây phơi ảnh đồng quê 2 hàng dây gai & kẹp gỗ) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-center text-center"
                >
                  <HarvestReveal className="w-full">
                    <div className="flex w-full flex-col items-center">
                      <h2
                        className="mb-2 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Album Ảnh Cưới
                      </h2>

                      {!hasOpenedAlbum ? (
                        <p
                          data-album-hint="true"
                          className="mb-5 text-xs italic"
                          style={{ color: ACCENT_BRICK }}
                        >
                          Chạm từng ảnh để phóng lớn
                        </p>
                      ) : (
                        <div className="mb-4" />
                      )}

                      <div className="flex w-full flex-col gap-9">
                        {/* Dây phơi ảnh thứ 1: ảnh lớn treo bên trái + ảnh nhỏ so le bên phải */}
                        <div className="relative flex w-full flex-col">
                          <HempTwineLine />
                          <div className="-mt-1.5 flex w-full items-start gap-3 sm:gap-4">
                            <div className="relative w-[58%] pt-1">
                              <img
                                src={`${ASSET_BASE}/fabric-gingham-patch.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                className="pointer-events-none absolute -inset-1.5 h-[calc(100%+6px)] w-[calc(100%+10px)] rotate-2 object-cover opacity-80"
                              />
                              <button
                                type="button"
                                onClick={() => openAlbumLightbox(0)}
                                aria-label="Phóng to ảnh cưới 1"
                                className="group relative w-full cursor-pointer bg-[#F8F3EB] p-2 pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                                style={{
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: "rotate(-2.2deg)",
                                }}
                              >
                                <img
                                  src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-6 left-1/2 z-20 h-9 w-auto -translate-x-1/2 object-contain"
                                />
                                <div className="aspect-[4/5] w-full overflow-hidden bg-[#E5DBCE]">
                                  <img
                                    src={albumPhotos[0].url}
                                    alt="Ảnh cưới 01"
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                                  />
                                </div>
                              </button>
                            </div>

                            {albumPhotos[1] && (
                              <button
                                type="button"
                                onClick={() => openAlbumLightbox(1)}
                                aria-label="Phóng to ảnh cưới 2"
                                className="group relative mt-5 w-[42%] cursor-pointer bg-[#F8F3EB] p-1.5 pb-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]"
                                style={{
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: "rotate(2.4deg)",
                                }}
                              >
                                <img
                                  src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-6 left-1/2 z-20 h-8 w-auto -translate-x-1/2 object-contain"
                                />
                                <div className="aspect-[3/4] w-full overflow-hidden bg-[#E5DBCE]">
                                  <img
                                    src={albumPhotos[1].url}
                                    alt="Ảnh cưới 02"
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]"
                                  />
                                </div>
                                <span
                                  className="mt-1.5 block text-center text-[11px]"
                                  style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                                >
                                  02
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Dây phơi ảnh thứ 2 cho các tấm còn lại */}
                        {albumPhotos.length > 2 && (
                          <div className="relative flex w-full flex-col">
                            <HempTwineLine />
                            <div className="-mt-1.5 grid grid-cols-2 items-start gap-4 sm:gap-5">
                              {albumPhotos.slice(2).map((photo, idx, restList) => {
                                const gIdx = idx + 2;
                                const isEven = idx % 2 === 0;
                                const isLastOdd =
                                  restList.length % 2 === 1 && idx === restList.length - 1;
                                return (
                                  <button
                                    key={photo.id || gIdx}
                                    type="button"
                                    onClick={() => openAlbumLightbox(gIdx)}
                                    aria-label={`Phóng to ảnh cưới ${gIdx + 1}`}
                                    className={cn(
                                      "group relative cursor-pointer bg-[#F8F3EB] p-2 pb-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B36A5E]",
                                      !isEven && "mt-4",
                                      isLastOdd && "col-span-2 mx-auto w-[66%] mt-1",
                                    )}
                                    style={{
                                      boxShadow: PAPER_CONTACT_SHADOW,
                                      transform: `rotate(${isEven ? "-2deg" : "2.1deg"})`,
                                    }}
                                  >
                                    <img
                                      src={`${ASSET_BASE}/mini-wooden-clothespin.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="pointer-events-none absolute -top-6 left-1/2 z-20 h-9 w-auto -translate-x-1/2 object-contain"
                                    />
                                    <div
                                      className={cn(
                                        "w-full overflow-hidden bg-[#E5DBCE]",
                                        isEven ? "aspect-square" : "aspect-[3/4]",
                                      )}
                                    >
                                      <img
                                        src={photo.url}
                                        alt={`Ảnh cưới ${String(gIdx + 1).padStart(2, "0")}`}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]"
                                      />
                                    </div>
                                    <span
                                      className="mt-1.5 block text-center text-xs"
                                      style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                                    >
                                      {String(gIdx + 1).padStart(2, "0")}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </HarvestReveal>
                </section>
              )}

              {/* PHẦN 10: ALBUM QR (Nền #FAF8F4 sạch tương phản cao, viền ren cotton & tem) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{ order: orderOf("albumQr") }}
                    className="relative flex flex-col items-center"
                  >
                    <div className="relative mt-2 w-full max-w-[420px] bg-[#FAF8F4] pb-6 pt-3 shadow-[0_8px_22px_rgba(58,46,37,0.08)]">
                      <img
                        src={`${ASSET_BASE}/rural-postage-stamp.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute -top-4 right-3 z-20 h-13 w-auto rotate-12 object-contain opacity-90"
                      />
                      <GuestAlbumQr
                        slug={effectiveWeddingSlug}
                        accentColor={ACCENT_BRICK}
                        textColor={TEXT_PRIMARY}
                        mutedColor={TEXT_SECONDARY}
                      />
                      <img
                        src={`${ASSET_BASE}/cotton-lace-trim.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-6 w-full object-cover opacity-85"
                      />
                    </div>
                  </section>
                )}

              {/* FOOTER (order: 999) — Bó lúa oải hương & chữ ký Charm */}
              <footer
                style={{ order: 999, borderColor: BORDER_STITCH }}
                className="flex flex-col items-center border-t border-dashed pt-8 pb-6 text-center"
              >
                <img
                  src={`${ASSET_BASE}/pressed-wheat-lavender.webp`}
                  alt="Bó lúa chín và hoa oải hương"
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "mb-3 h-24 w-auto object-contain transition-transform duration-700",
                    rsvpSubmittedGlow && "scale-110",
                  )}
                />

                <h3
                  className="mb-2 text-2xl font-normal italic"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                  }}
                >
                  Chân Thành Cảm Ơn
                </h3>

                <p
                  className="max-w-[356px] text-sm leading-[1.72]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {data.ui?.thankYouBody ||
                    "Cảm ơn bạn đã đến chung vui và góp thêm một kỷ niệm ấm áp vào ngày đặc biệt của hai gia đình."}
                </p>

                <p
                  className="mt-4 text-2xl"
                  style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                >
                  {coupleDisplayName}
                </p>
              </footer>
            </>
          )}
        </main>
      </HarvestScrollContext.Provider>

      {/* MODALS */}
      <GiftModal
        open={giftModalOpen}
        onClose={handleCloseGiftModal}
        gift={data.gift}
        plan={plan}
        coupleName={coupleDisplayName}
        guestName={guestName ?? null}
        tone="scrapbook"
        wishAnchorId="rsvp"
      />

      <TemplateLightboxModal
        photos={albumPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(idx) => setLightboxIndex(idx)}
      />
    </div>
  );
}

export default MuaThuongTemplate;
