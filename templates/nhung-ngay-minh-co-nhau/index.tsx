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
   BẢNG MÀU & FONT: NHỮNG NGÀY MÌNH CÓ NHAU
   - Concept: Pure Analog Scrapbook · Soft Korean Dakku & Polaroid Diary
   - Paper Ivory: #F4F0E8 (phủ bg-paper-ivory.webp + dot-grid chấm bi mờ)
   - Giấy ấm / Polaroid: #FAF9F5 | Kraft Beige: #D7C8B5
   - Dusty Brown: #A28E7A | Muted Sage: #9BA391
   - Washed Pink: #D9B9B3 / điểm chạm #C28F87 | Soft Charcoal: #35332F
   ============================================================ */

const BG_BASE = "#F4F0E8";
const KRAFT_BEIGE = "#D7C8B5";
const DUSTY_BROWN = "#A28E7A";
const TEXT_PRIMARY = "#35332F";
const TEXT_SECONDARY = "#6B655D";
const ACCENT_PINK_DEEP = "#C28F87";
const ACCENT_SAGE = "#9BA391";
const BORDER_HAIRLINE = "rgba(162, 142, 122, 0.34)";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const HAND_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const COVER_FINISH_MS = 1500;
const ASSET_BASE = "/templates/nhung-ngay-minh-co-nhau";
const PAPER_CONTACT_SHADOW =
  "0 1px 2px rgba(45, 35, 25, 0.12), 0 8px 18px -6px rgba(45, 35, 25, 0.16)";
const BINDER_RING_TILE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='36' viewBox='0 0 28 36'%3E%3Ccircle cx='18' cy='18' r='5' fill='%23E3DACA' stroke='%239C8975' stroke-width='1.1' opacity='0.88'/%3E%3Cpath d='M1 15.5 C7 13, 13.5 14, 17 17.5' fill='none' stroke='%23A89A8B' stroke-width='2.3' stroke-linecap='round' opacity='0.85'/%3E%3Cpath d='M1 16.5 C7 14, 13 15, 16.5 17.8' fill='none' stroke='%23FAF9F5' stroke-width='0.9' stroke-linecap='round' opacity='0.75'/%3E%3C/svg%3E\")";

const DEFAULT_DRESS_COLORS = [
  "#FAF9F5",
  "#E8DDD0",
  "#D9B9B3",
  "#9BA391",
  "#6E6359",
];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2021",
    title: "Trang nhật ký đầu tiên",
    content:
      "Tấm ảnh chụp vội dưới mái hiên nắng chiều trở thành trang mở đầu dịu dàng nhất trong cuốn sổ nhỏ.",
  },
  {
    year: "2023",
    title: "Những buổi dạo phố",
    content:
      "Ly trà ấm cuối tuần và hai mẩu vé phim được kẹp chung một góc vở cho đến tận bây giờ.",
  },
  {
    year: "2025",
    title: "Chuyến đi mùa thu",
    content:
      "Một chiếc máy ảnh phim nhỏ, vài cuộn ảnh trắng đen và rất nhiều tiếng cười dọc sườn đồi gió.",
  },
  {
    year: "2027",
    title: "Trang đẹp nhất",
    content:
      "Cuốn nhật ký bước sang chương mới mang tên gia đình, rất mong được đón bạn đến chung vui trọn vẹn.",
  },
];

const STORY_DIARY_NOTES = [
  "Chiều hôm ấy nắng dịu...",
  "Hai chiếc vé còn nguyên",
  "Gió thu và cuộn phim cũ",
  "Mở tiếp trang hạnh phúc",
] as const;

const WASHI_SERRATED_CLIPS = [
  "polygon(0% 10%, 4% 0%, 96% 2%, 100% 14%, 97% 46%, 100% 88%, 95% 100%, 4% 98%, 0% 86%, 2% 48%)",
  "polygon(2% 0%, 98% 4%, 100% 24%, 97% 58%, 100% 94%, 94% 100%, 2% 96%, 0% 62%, 3% 26%)",
  "polygon(0% 14%, 5% 2%, 95% 0%, 100% 16%, 98% 52%, 100% 90%, 96% 100%, 3% 97%, 0% 78%, 2% 44%)",
  "polygon(3% 2%, 97% 0%, 100% 20%, 97% 54%, 99% 92%, 94% 100%, 4% 98%, 0% 80%, 2% 40%)",
  "polygon(0% 8%, 4% 0%, 96% 3%, 100% 18%, 98% 56%, 100% 88%, 95% 100%, 2% 97%, 0% 74%, 3% 42%)",
] as const;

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
    id: `diary-photo-${idx}`,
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
    if (Number.isNaN(start.getTime())) return "20270418T033000Z/20270418T073000Z";
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    return `${fmt(start)}/${fmt(end)}`;
  } catch {
    return "20270418T033000Z/20270418T073000Z";
  }
}

/* ============================================================
   SCROLL-REVEAL 1/3 MÀN HÌNH (ZERO getBoundingClientRect AT 60FPS)
   ============================================================ */

const DiaryScrollContext = React.createContext<{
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

function DiaryReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(DiaryScrollContext);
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
   CHI TIẾT DAKKU & NHẬT KÝ THỦ CÔNG (SVG/CSS NHẸ 60FPS)
   ============================================================ */

/** Dải lỗ đục & khoen còng sổ tay lặp đều theo bước cố định 36px dọc biên trái */
function LooseLeafBinderHoles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-7"
      style={{
        backgroundImage: BINDER_RING_TILE_URI,
        backgroundSize: "28px 36px",
        backgroundRepeat: "repeat-y",
        backgroundPosition: "left 8px",
      }}
    />
  );
}

/** Nhãn số trang viết tay gọn nhẹ đầu mỗi mục */
function DiaryPageTag({ pageNum }: { pageNum: string }) {
  return (
    <div className="mb-1.5 inline-flex items-center gap-2">
      <span
        className="text-xs tracking-[0.06em]"
        style={{ fontFamily: HAND_FONT, color: DUSTY_BROWN }}
      >
        Trang {pageNum}
      </span>
    </div>
  );
}

/** Nét bút chì vẽ tay trái tim nhỏ & gạch chân dịu dàng (stroke-dashoffset) */
function PencilHeartUnderline({ animateOnView = true }: { animateOnView?: boolean }) {
  const reduce = Boolean(useReducedMotion());
  const [drawn, setDrawn] = React.useState(!animateOnView || reduce);
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  React.useEffect(() => {
    if (!animateOnView || drawn || reduce) return;
    const el = svgRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      let active = true;
      queueMicrotask(() => {
        if (active) setDrawn(true);
      });
      return () => {
        active = false;
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animateOnView, drawn, reduce]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 120 26"
      fill="none"
      aria-hidden="true"
      className="mt-1.5 h-5 w-24"
    >
      <path
        d="M8 18 C 32 14, 48 16, 56 15 C 55 11, 58 7, 61 9 C 63 11, 64 13, 62 15 C 66 13, 68 9, 65 7 C 62 6, 59 10, 60 14 C 74 14, 94 13, 112 17"
        stroke={ACCENT_PINK_DEEP}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDasharray: 145,
          strokeDashoffset: drawn ? 0 : 145,
          transition: reduce ? "none" : "stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </svg>
  );
}

/** Nét vẽ ghim bút chì nhỏ cạnh nút bản đồ */
function PencilPinIcon() {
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
      style={{ color: ACCENT_PINK_DEEP }}
    >
      <path d="M12 21s6-5.4 6-10.2a6 6 0 1 0-12 0C6 15.6 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.2" />
    </svg>
  );
}

/** Nét bút chì vẽ vòng tròn + trái tim nhỏ quanh ngày cưới trên lịch */
function CalendarPencilCircleSvg({ drawn, reducedMotion }: { drawn: boolean; reducedMotion: boolean }) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)]"
    >
      <path
        d="M 27 8 C 40 7, 49 16, 48 29 C 47 42, 37 49, 25 48 C 12 47, 7 37, 8 25 C 9 14, 18 9, 31 10"
        stroke={ACCENT_PINK_DEEP}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDasharray: 155,
          strokeDashoffset: drawn ? 0 : 155,
          transition: reducedMotion
            ? "none"
            : "stroke-dashoffset 0.72s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      <path
        d="M 44 10 C 44 8, 41 7, 40 9 C 39 7, 36 8, 36 10 C 36 12.5, 40 15, 40 15 C 40 15, 44 12.5, 44 10 Z"
        fill={ACCENT_PINK_DEEP}
        style={{
          opacity: drawn ? 1 : 0,
          transform: drawn ? "scale(1)" : "scale(0.5)",
          transformOrigin: "40px 11px",
          transition: reducedMotion
            ? "none"
            : "opacity 0.28s ease 0.48s, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1) 0.48s",
        }}
      />
    </svg>
  );
}

/* ============================================================
   ĐÈN BÁO CHẠM TIẾT CHẾ & AN TOÀN SSR (DiaryTapBeacon)
   ============================================================ */

function useDiaryInViewGate<T extends HTMLElement>(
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

function PencilFlipArrowSvg({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="14"
      viewBox="0 0 16 14"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M3 10.5 C3 5.5, 8 3, 13.5 5.5 M10.5 2.5 L14 5.7 L10 8"
        stroke={ACCENT_PINK_DEEP}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DiaryTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [ref, inView] = useDiaryInViewGate<HTMLSpanElement>(active && !reduce);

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
            style={{ backgroundColor: ACCENT_PINK_DEEP }}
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
          className="relative h-2 w-2 rounded-full ring-2 ring-[#FAF9F5]/95"
          style={{ backgroundColor: ACCENT_PINK_DEEP }}
        />
      </span>
      {label && (
        <span
          className="text-xs leading-none"
          style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   TRANG 04: CHUYỆN CHÚNG MÌNH — XẤP POLAROID CHUYỂN TẤM & TỜ NOTE ĐÈ MÉP
   ============================================================ */

function DiaryStoryTimeline({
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
  const visibleMilestones = milestones.slice(0, 4);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [hasSwitched, setHasSwitched] = React.useState(false);
  const [stackHintRef, stackInView] = useDiaryInViewGate<HTMLDivElement>(
    !hasSwitched && !reducedMotion,
  );

  const total = visibleMilestones.length;
  const safeIdx = total > 0 ? activeIdx % total : 0;
  const current = visibleMilestones[safeIdx];

  const handleNextCard = () => {
    if (total <= 1) return;
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasSwitched(true);
    setActiveIdx((prev) => (prev + 1) % total);
  };

  if (!current) return null;

  const code = String(safeIdx + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");
  const photoUrl =
    current.imageUrl?.trim() || albumPhotos[safeIdx]?.url || fallbackPhotoUrl;
  const marginCaption = STORY_DIARY_NOTES[safeIdx % STORY_DIARY_NOTES.length];
  const tapeAsset =
    safeIdx % 2 === 0
      ? `${ASSET_BASE}/washi-tape-pink.webp`
      : `${ASSET_BASE}/washi-tape-beige.webp`;

  return (
    <div ref={stackHintRef} className="relative flex w-full max-w-[356px] flex-col items-center pt-2">
      {/* Xấp ảnh Polaroid 3 lớp xếp chồng */}
      <div className="relative w-[82%] max-w-[264px]">
        {/* Tờ đáy xấp ảnh */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#EFE9DD] p-2.5 pb-6"
          style={{
            boxShadow: PAPER_CONTACT_SHADOW,
            transform: "translate3d(10px, 6px, 0) rotate(4.2deg)",
          }}
        />
        {/* Tờ giữa xấp ảnh */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#F5F1E7] p-2.5 pb-6"
          style={{
            boxShadow: PAPER_CONTACT_SHADOW,
            transform: "translate3d(-8px, 4px, 0) rotate(-3.4deg)",
          }}
        />

        {/* Tấm Polaroid hiện tại */}
        <m.div
          animate={stackInView ? { x: [0, -6, 0] } : { x: 0 }}
          transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.3, ease: "easeInOut" }}
        >
          <button
            type="button"
            onClick={handleNextCard}
            data-story-note={safeIdx}
            aria-label={`Chuyển sang kỷ niệm tiếp theo (${code}/${totalStr})`}
            className="group relative z-10 w-full cursor-pointer touch-manipulation bg-[#FAF9F5] p-2.5 pb-6 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
            style={{
              boxShadow: PAPER_CONTACT_SHADOW,
              transform: `rotate(${safeIdx % 2 === 0 ? "-1.8deg" : "1.6deg"})`,
              transition: reducedMotion
                ? "none"
                : "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <img
              src={tapeAsset}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-2 object-contain opacity-92"
            />
            <img
              src={`${ASSET_BASE}/paper-clip-vintage.webp`}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute -top-4 right-3 z-20 h-9 w-auto rotate-12 object-contain"
            />

            <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#EBE5D9]">
              <img
                src={photoUrl}
                alt={current.title || `Ngày ${code}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span
                className="absolute left-2 top-2 rounded-xs bg-[#FAF9F5]/92 px-2 py-0.5 text-[11px]"
                style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
              >
                Ngày {code}
                {current.year ? ` · ${current.year}` : ""}
              </span>
            </div>

            <span
              className="mt-2 block text-center text-xs"
              style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
            >
              {marginCaption}
            </span>
          </button>
        </m.div>
      </div>

      {/* Mẩu giấy note dán đè cạnh dưới Polaroid (object-cover nền + WASHI_SERRATED_CLIPS, 0 object-fill) */}
      <div
        className="relative z-20 -mt-5 ml-auto w-[92%] max-w-[330px] px-5 py-4 text-left"
        style={{
          transform: `rotate(${safeIdx % 2 === 0 ? "1.1deg" : "-0.9deg"})`,
          filter: "drop-shadow(0 8px 18px rgba(45, 35, 25, 0.14))",
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF9F5]"
          style={{
            clipPath: WASHI_SERRATED_CLIPS[safeIdx % WASHI_SERRATED_CLIPS.length],
            WebkitClipPath: WASHI_SERRATED_CLIPS[safeIdx % WASHI_SERRATED_CLIPS.length],
          }}
        >
          <img
            src={`${ASSET_BASE}/bg-paper-ivory.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-22"
          />
        </span>

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-bold tracking-[0.14em]"
              style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
            >
              NGÀY {code}
              {current.year ? ` · ${current.year}` : ""}
            </span>
            <span
              className="text-[11px] tracking-[0.14em]"
              style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
            >
              {code}/{totalStr}
            </span>
          </div>

          <h3
            className="mt-1 text-lg sm:text-xl font-normal italic leading-snug"
            style={{
              fontFamily: TITLE_FONT,
              fontSynthesis: "none",
              color: TEXT_PRIMARY,
            }}
          >
            {current.title}
          </h3>

          <p
            className="mt-2 border-t border-dashed pt-2 text-[13.5px] leading-[1.7]"
            style={{ borderColor: BORDER_HAIRLINE, color: TEXT_PRIMARY }}
          >
            {current.content}
          </p>
        </div>
      </div>

      {/* Duy nhất 1 nút lật/chuyển xấp Polaroid bên dưới */}
      {total > 1 && (
        <button
          type="button"
          onClick={handleNextCard}
          data-story-deck-next="true"
          className="mt-5 inline-flex min-h-[40px] cursor-pointer touch-manipulation items-center gap-2 border border-dashed bg-[#FAF9F5] px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#EBE5D9]"
          style={{
            borderColor: DUSTY_BROWN,
            color: TEXT_PRIMARY,
            boxShadow: PAPER_CONTACT_SHADOW,
          }}
        >
          <span style={{ fontFamily: HAND_FONT, fontSize: "14px" }}>
            {hasSwitched
              ? `Lật ảnh tiếp theo (${code}/${totalStr})`
              : `Chạm hoặc vuốt lật ảnh (${code}/${totalStr})`}
          </span>
          <ChevronRight className="h-3.5 w-3.5" style={{ color: ACCENT_PINK_DEEP }} />
        </button>
      )}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: NHỮNG NGÀY MÌNH CÓ NHAU
   ============================================================ */

export function NhungNgayMinhCoNhauTemplate({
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
  const diaryPageRef = React.useRef<HTMLDivElement | null>(null);
  const diaryFoldShadowRef = React.useRef<HTMLDivElement | null>(null);
  const diaryBackFlapRef = React.useRef<HTMLDivElement | null>(null);
  const coverPolaroidRef = React.useRef<HTMLDivElement | null>(null);
  const coverWashiRef = React.useRef<HTMLImageElement | null>(null);
  const coverFlashRef = React.useRef<HTMLDivElement | null>(null);
  const coverClipNoteRef = React.useRef<HTMLDivElement | null>(null);
  const coverDaisyRef = React.useRef<HTMLImageElement | null>(null);
  const coverEyebrowRef = React.useRef<HTMLParagraphElement | null>(null);
  const coverDateRef = React.useRef<HTMLParagraphElement | null>(null);
  const coverCtaRef = React.useRef<HTMLButtonElement | null>(null);
  const heroZoomRef = React.useRef<HTMLDivElement | null>(null);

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
    const easeInCubic = (t: number) => t * t * t;
    const easeOutBack = (t: number) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const u = t - 1;
      return 1 + c3 * u * u * u + c1 * u * u;
    };

    const frame = (now: number) => {
      const elapsed = now - startAt;
      const p = clamp01(elapsed / COVER_FINISH_MS);

      // Pha 1 (0-280ms): Bóc băng keo washi, chớp màn trập film ấm, tách note & hoa cúc
      const p1 = easeOut(clamp01(elapsed / 280));
      const flashT = clamp01(elapsed / 180);
      // Pha 2 (240-620ms): Polaroid bật thẳng 0deg + nổi lên khỏi mặt giấy
      const p2 = easeOutBack(clamp01((elapsed - 240) / 380));
      // Pha 3a (520-920ms): Trang bìa quay qua gáy lỗ còng 0deg -> -90deg
      const p3a = easeInCubic(clamp01((elapsed - 520) / 400));
      // Pha 3b (920-1280ms): Mặt sau tờ giấy tiếp tục lật +90deg -> +14deg bên trái
      const p3b = easeOut(clamp01((elapsed - 920) / 360));
      // Pha 4 (1020-1500ms): Tan backdrop bìa & Hero Polaroid Trang 01 hạ cánh
      const p4 = easeOut(clamp01((elapsed - 1020) / 480));

      if (coverWashiRef.current) {
        const wx = 32 * p1;
        const wy = -22 * p1;
        const wRot = 2 + 22 * p1;
        const wSc = 1 - 0.08 * p1;
        coverWashiRef.current.style.transform = `translate3d(calc(-50% + ${wx.toFixed(2)}px), ${wy.toFixed(2)}px, 0) rotate(${wRot.toFixed(2)}deg) scale3d(${wSc.toFixed(4)}, ${wSc.toFixed(4)}, 1)`;
        coverWashiRef.current.style.opacity = String((0.92 * (1 - p1)).toFixed(3));
      }

      if (coverFlashRef.current) {
        const flashOp = flashT < 0.35 ? (flashT / 0.35) * 0.56 : Math.max(0, (1 - flashT) / 0.65) * 0.56;
        coverFlashRef.current.style.opacity = String(flashOp.toFixed(3));
      }

      if (coverClipNoteRef.current) {
        const cx = 26 * p1;
        const cy = 18 * p1;
        const cRot = 6 + 12 * p1;
        coverClipNoteRef.current.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) rotate(${cRot.toFixed(2)}deg)`;
        coverClipNoteRef.current.style.opacity = String((1 - p1).toFixed(3));
      }

      if (coverDaisyRef.current) {
        const dx = 18 * p1;
        const dy = -14 * p1;
        const dRot = 12 + 10 * p1;
        coverDaisyRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${dRot.toFixed(2)}deg)`;
        coverDaisyRef.current.style.opacity = String((0.9 * (1 - p1)).toFixed(3));
      }

      if (coverEyebrowRef.current) coverEyebrowRef.current.style.opacity = String((1 - p1).toFixed(3));
      if (coverDateRef.current) coverDateRef.current.style.opacity = String((1 - p1).toFixed(3));
      if (coverCtaRef.current) {
        coverCtaRef.current.style.transform = `translate3d(0, ${(12 * p1).toFixed(2)}px, 0) scale3d(${(1 - 0.04 * p1).toFixed(4)}, ${(1 - 0.04 * p1).toFixed(4)}, 1)`;
        coverCtaRef.current.style.opacity = String((1 - p1).toFixed(3));
      }

      if (coverPolaroidRef.current) {
        const angle = -2.4 * (1 - Math.min(1.12, p2));
        const pScale = 1 + 0.07 * p2;
        const py = -10 * p2;
        coverPolaroidRef.current.style.transform = `translate3d(0, ${py.toFixed(2)}px, 0) rotate(${angle.toFixed(2)}deg) scale3d(${pScale.toFixed(4)}, ${pScale.toFixed(4)}, 1)`;
      }

      if (diaryPageRef.current) {
        if (elapsed >= 920) {
          diaryPageRef.current.style.opacity = "0";
          diaryPageRef.current.style.visibility = "hidden";
        } else {
          const rotY = -90 * p3a;
          diaryPageRef.current.style.visibility = "visible";
          diaryPageRef.current.style.opacity = "1";
          diaryPageRef.current.style.transform = `perspective(1500px) rotateY(${rotY.toFixed(2)}deg)`;
        }
      }
      if (diaryFoldShadowRef.current) {
        diaryFoldShadowRef.current.style.opacity = String((0.28 * p3a).toFixed(3));
      }

      if (diaryBackFlapRef.current) {
        if (elapsed < 920) {
          diaryBackFlapRef.current.style.opacity = "0";
          diaryBackFlapRef.current.style.visibility = "hidden";
        } else {
          const backDeg = 90 - 76 * p3b;
          const backFade = 1 - easeOut(clamp01((elapsed - 1100) / 260));
          diaryBackFlapRef.current.style.visibility = "visible";
          diaryBackFlapRef.current.style.opacity = String(backFade.toFixed(3));
          diaryBackFlapRef.current.style.transform = `perspective(1500px) rotateY(${backDeg.toFixed(2)}deg)`;
        }
      }

      if (coverBackdropRef.current) {
        coverBackdropRef.current.style.opacity = String((1 - p4).toFixed(3));
      }

      if (heroZoomRef.current) {
        const hRot = -2 * (1 - p4);
        const hScale = 0.95 + 0.05 * p4;
        heroZoomRef.current.style.opacity = String(p4.toFixed(3));
        heroZoomRef.current.style.transform = `rotate(${hRot.toFixed(2)}deg) scale3d(${hScale.toFixed(4)}, ${hScale.toFixed(4)}, 1)`;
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

    playCoverSfx("diary-polaroid-cover", { muted: sfxMuted });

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

  // Trang 01: Polaroid 2 mặt lật 3D đọc thư tay
  const [heroFlipped, setHeroFlipped] = React.useState(false);
  const [hasFlippedHeroOnce, setHasFlippedHeroOnce] = React.useState(false);
  const [heroFlipRef, heroFlipInView] = useDiaryInViewGate<HTMLDivElement>(
    coverGone && !hasFlippedHeroOnce && !heroFlipped && !reduce,
  );
  const handleToggleHeroFlip = () => {
    playInteractionSfx("polaroid-flip", { muted: sfxMuted });
    setHasFlippedHeroOnce(true);
    setHeroFlipped((prev) => !prev);
  };

  // Trang 05: Chạm dải băng keo Washi trang phục (bóc góc nhấc nhẹ)
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const [hasTappedDress, setHasTappedDress] = React.useState(false);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasTappedDress(true);
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

  // Trang 07: Hộp quà giấy Kraft dây cotton 3 trạng thái
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "diary-cotton-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 720,
    reducedMotionDelayMs: 150,
  });

  const [giftOpeningMid, setGiftOpeningMid] = React.useState(false);
  const giftMidTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const imgOpening = new Image();
    imgOpening.src = `${ASSET_BASE}/gift-box-opening.webp`;
    const imgOpened = new Image();
    imgOpened.src = `${ASSET_BASE}/gift-box-opened.webp`;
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
      ? `${ASSET_BASE}/gift-box-opening.webp`
      : giftStage === "open" || giftStage === "active"
        ? `${ASSET_BASE}/gift-box-opened.webp`
        : `${ASSET_BASE}/gift-box-closed.webp`;

  // Sự kiện, lịch đa tháng & đếm ngược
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
  const eventDateStr = targetEvent?.startsAt || data.date || "2027-04-18T10:30:00+07:00";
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
    const primary = extractHcmYmd(eventDateStr) ?? { year: 2027, month: 3, day: 18 };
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
    () => eventMonths[safeMonthIdx] ?? { year: 2027, month: 3 },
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

  const [pencilCircled, setPencilCircled] = React.useState(false);
  const [activeCalDay, setActiveCalDay] = React.useState<number | null>(null);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);

  const openAlbumLightbox = React.useCallback((idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  }, []);
  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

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
  const groomName = data.couple?.groomName || "Quang Huy";
  const brideName = data.couple?.brideName || "Thảo Nguyên";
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
    weddingSlug ?? (mode === "demo" || mode === "preview" ? "demo-nhung-ngay" : undefined);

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
      data-template-id="nhung-ngay-minh-co-nhau"
      className={cn(
        "relative w-full antialiased selection:bg-[#D9B9B3]/35 selection:text-[#35332F]",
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
      {/* Lớp vân giấy Paper Ivory + chấm bi nhật ký mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-paper-ivory.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.26,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: "radial-gradient(rgba(162, 142, 122, 0.36) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          opacity: 0.22,
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu Nhật Ký Mùa Yêu"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA NHẬT KÝ POLAROID & GÁY SỔ CÒNG (LẬT TRANG 4 PHA 60FPS)
          ============================================================ */}
      {!coverGone && (
        <div
          key="diary-polaroid-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-4 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Backdrop Paper Ivory chấm bi + lỗ còng */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: BG_BASE,
              backgroundImage: `url(${ASSET_BASE}/bg-paper-ivory.webp)`,
              backgroundSize: "420px auto",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(162, 142, 122, 0.36) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
                opacity: 0.22,
              }}
            />
            <LooseLeafBinderHoles />
          </div>

          <div className="relative z-10 w-full max-w-[332px]">
            {/* Pha B: Mặt sau tờ giấy lật qua hàng lỗ còng trái (+90deg -> +14deg) */}
            <div
              ref={diaryBackFlapRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute inset-y-0 right-full z-20 w-full bg-[#F0EBE1] opacity-0 shadow-[-10px_14px_28px_rgba(53,51,47,0.16)]"
              style={{
                transformOrigin: "right center",
                WebkitTransformOrigin: "right center",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                willChange: "transform, opacity",
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(270deg, rgba(53, 51, 47, 0.22) 0%, transparent 34%)",
                }}
              />
            </div>

            {/* Pha A: Cả trang bìa lật êm sang trái quanh gáy trái (0deg -> -90deg) */}
            <div
              ref={diaryPageRef}
              className="relative z-10 flex w-full flex-col items-center text-center"
              style={{
                transformOrigin: "left center",
                WebkitTransformOrigin: "left center",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "perspective(1500px) rotateY(0deg)",
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.18s ease" : undefined,
                willChange: "transform, opacity",
              }}
            >
              <div
                ref={diaryFoldShadowRef}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 z-40 rounded-lg opacity-0"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(53, 51, 47, 0.16) 0%, rgba(250, 249, 245, 0.08) 55%, rgba(53, 51, 47, 0.34) 100%)",
                }}
              />

              <p
                ref={coverEyebrowRef}
                className="mb-3 text-[11px] uppercase tracking-[0.2em]"
                style={{ color: TEXT_SECONDARY, willChange: "opacity" }}
              >
                {coverEyebrow}
              </p>

              {/* Khung ảnh Polaroid lớn nghiêng -2.4deg dán băng keo be + cúc dại góc thoáng */}
              <div className="relative flex w-full justify-center pb-2">
                <img
                  ref={coverDaisyRef}
                  src={`${ASSET_BASE}/pressed-daisy-olive.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -top-4 right-1 z-10 h-20 w-auto rotate-12 object-contain opacity-90"
                  style={{ willChange: "transform, opacity" }}
                />

                <div
                  ref={coverPolaroidRef}
                  className="relative w-[min(74vw,264px)] bg-[#FAF9F5] p-2.5 pb-5 shadow-[0_14px_32px_rgba(53,51,47,0.13)]"
                  style={{
                    transform: "rotate(-2.4deg) scale3d(1, 1, 1)",
                    willChange: "transform",
                  }}
                >
                  <img
                    ref={coverWashiRef}
                    src={`${ASSET_BASE}/washi-tape-beige.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-2 object-contain opacity-92"
                    style={{ willChange: "transform, opacity" }}
                  />

                  <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#EBE5D9]">
                    <img
                      src={heroPhotoUrl}
                      alt={`${groomName} & ${brideName}`}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                    />
                    {/* Chớp sáng ấm màn trập film */}
                    <div
                      ref={coverFlashRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#FAF9F5] opacity-0"
                      style={{ willChange: "opacity" }}
                    />
                  </div>

                  {/* Tên cặp đôi viết ở chân Polaroid (Chú rể / & / Cô dâu mỗi phần 1 hàng) */}
                  <div className="mt-2.5 px-1">
                    <h2
                      className="font-normal leading-[1.12] tracking-wide"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: TEXT_PRIMARY,
                        fontSize: "clamp(1.2rem, 5vw, 1.56rem)",
                      }}
                    >
                      <span className="block">{groomName}</span>
                      <span
                        className="my-0.5 block text-[0.82em] italic"
                        style={{ color: ACCENT_PINK_DEEP }}
                      >
                        &amp;
                      </span>
                      <span className="block">{brideName}</span>
                    </h2>
                  </div>

                  {/* Mẩu note nhỏ thuần Việt ghim kẹp giấy đồng ở góc dưới phải (0 chữ tiếng Anh, 0 object-fill) */}
                  <div
                    ref={coverClipNoteRef}
                    className="pointer-events-none absolute -bottom-3 -right-3 z-30 h-14 w-18 rotate-6"
                    style={{
                      filter: "drop-shadow(0 4px 10px rgba(45,35,25,0.16))",
                      willChange: "transform, opacity",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF9F5]"
                      style={{
                        clipPath: WASHI_SERRATED_CLIPS[1],
                        WebkitClipPath: WASHI_SERRATED_CLIPS[1],
                      }}
                    >
                      <img
                        src={`${ASSET_BASE}/paper-note-scrap.webp`}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover opacity-35"
                      />
                    </span>
                    <img
                      src={`${ASSET_BASE}/paper-clip-vintage.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="absolute -top-3 right-2 z-20 h-8 w-auto rotate-12 object-contain"
                    />
                    <span
                      className="relative z-10 flex h-full w-full items-center justify-center pt-1 text-[10.5px] font-medium"
                      style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                    >
                      Ngày vui
                    </span>
                  </div>
                </div>
              </div>

              {/* Ngày cưới bằng Courier Prime dưới Polaroid */}
              <p
                ref={coverDateRef}
                className="mt-2.5 text-xs font-bold tracking-[0.22em]"
                style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY, willChange: "opacity" }}
              >
                {dateDot}
              </p>

              {/* Nút nhãn giấy xé mở nhật ký */}
              <button
                ref={coverCtaRef}
                type="button"
                data-cover-open="true"
                onClick={handleOpenCover}
                disabled={isOpening}
                className="relative z-20 mt-4 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-2.5 px-5 py-2 transition-transform hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
                style={{
                  filter: "drop-shadow(0 5px 12px rgba(53, 51, 47, 0.1))",
                  willChange: "transform, opacity",
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#FAF9F5]"
                  style={{
                    clipPath: WASHI_SERRATED_CLIPS[0],
                    WebkitClipPath: WASHI_SERRATED_CLIPS[0],
                  }}
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  <DiaryTapBeacon active={!isOpening} />
                  <span
                    className="text-xs font-medium tracking-[0.06em]"
                    style={{ color: TEXT_PRIMARY }}
                  >
                    Mở cuốn nhật ký của chúng mình
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          10 TRANG NHẬT KÝ BẤT ĐỐI XỨNG (CANONICAL_SECTION_ORDER + LỖ CÒNG)
          ============================================================ */}
      <DiaryScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-20 overflow-x-clip pl-9 pr-4 pb-16 sm:gap-24 sm:pl-12 sm:pr-7 sm:pb-20",
            contained ? "pt-12 sm:pt-14" : "pt-10 sm:pt-12",
          )}
        >
          <LooseLeafBinderHoles />

          {/* TRANG 01 — HERO (order: -1): POLAROID 2 MẶT LẬT 3D ĐỌC THƯ TAY */}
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
              <div className="self-start text-left">
                <DiaryPageTag pageNum="01" />
              </div>

              <p
                className="mb-5 self-start text-[11px] uppercase tracking-[0.2em]"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              {/* Polaroid 2 mặt lật 3D chuẩn iOS WebKit (KHÔNG lồng rotate cùng perspective) */}
              <div
                ref={heroFlipRef}
                className="relative mx-auto w-full max-w-[322px]"
                style={{ perspective: "1100px", WebkitPerspective: "1100px" }}
              >
                <m.div
                  style={{
                    transformStyle: "preserve-3d",
                    WebkitTransformStyle: "preserve-3d",
                  }}
                  animate={heroFlipInView ? { rotateY: [0, 8, 0] } : { rotateY: 0 }}
                  transition={{
                    duration: 0.95,
                    repeat: Infinity,
                    repeatDelay: 2.3,
                    ease: "easeInOut",
                  }}
                >
                  <div
                    className="relative aspect-[4/4.8] w-full cursor-pointer"
                    onClick={handleToggleHeroFlip}
                    style={{
                      transformStyle: "preserve-3d",
                      WebkitTransformStyle: "preserve-3d",
                      transform: heroFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                      transition: reduce
                        ? "transform 0.05s"
                        : "transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {/* Mặt trước: Ảnh cưới Polaroid dán băng keo beige & tem ngày kiểu film */}
                    <div
                      className={cn(
                        "absolute inset-0 z-10 flex flex-col bg-[#FAF9F5] p-3 pb-5 transition-opacity duration-150",
                        heroFlipped ? "pointer-events-none opacity-0 delay-150" : "pointer-events-auto opacity-100 delay-150",
                      )}
                      style={{
                        boxShadow: PAPER_CONTACT_SHADOW,
                        transform: "translateZ(1px)",
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                      }}
                    >
                      <img
                        src={`${ASSET_BASE}/washi-tape-beige.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 object-contain opacity-92"
                      />
                      <div className="relative flex-1 overflow-hidden bg-[#EBE5D9]">
                        <img
                          src={heroPhotoUrl}
                          alt={`${groomFullName} & ${brideFullName}`}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                        />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between px-1">
                        <span
                          className="text-xs"
                          style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                        >
                          Ngày chung đôi
                        </span>
                        <span
                          className="text-[11px] font-bold tracking-[0.14em]"
                          style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
                        >
                          {dateDot}
                        </span>
                      </div>
                    </div>

                    {/* Mặt sau: Lời viết tay Mali, quote, trái tim bút chì SVG */}
                    <div
                      className={cn(
                        "absolute inset-0 flex flex-col items-center justify-center border border-dashed bg-[#FAF9F5] px-6 py-8 text-center transition-opacity duration-150",
                        heroFlipped ? "pointer-events-auto opacity-100 delay-150" : "pointer-events-none opacity-0 delay-150",
                      )}
                      style={{
                        borderColor: BORDER_HAIRLINE,
                        boxShadow: PAPER_CONTACT_SHADOW,
                        transform: "rotateY(180deg) translateZ(1px)",
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                      }}
                    >
                      <span
                        className="text-[11px] font-bold tracking-[0.2em]"
                        style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
                      >
                        {dateDot}
                      </span>

                      <p
                        className="mt-4 text-lg"
                        style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                      >
                        Nhắn gửi bạn thương
                      </p>

                      <PencilHeartUnderline animateOnView={false} />

                      <p
                        className="mt-4 text-sm italic leading-[1.78]"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        &ldquo;
                        {data.quote ||
                          "Giữa hàng ngàn khoảnh khắc vội qua, tụi mình chọn giữ từng bức ảnh chụp lấy liền để kể lại câu chuyện chung đôi."}
                        &rdquo;
                      </p>

                      <span
                        className="mt-5 text-sm"
                        style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                      >
                        — {coupleDisplayName} —
                      </span>
                    </div>
                  </div>
                </m.div>
              </div>

              {/* Nút chạm lật sau tấm ảnh */}
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  data-hero-flip-btn="true"
                  aria-pressed={heroFlipped}
                  onClick={handleToggleHeroFlip}
                  className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-2 rounded-full border bg-[#FAF9F5] px-4 py-1.5 text-xs transition-colors hover:bg-[#EBE5D9]/60"
                  style={{
                    borderColor: KRAFT_BEIGE,
                    color: TEXT_PRIMARY,
                    boxShadow: PAPER_CONTACT_SHADOW,
                  }}
                >
                  {!hasFlippedHeroOnce && !heroFlipped && <PencilFlipArrowSvg />}
                  <span style={{ fontFamily: HAND_FONT, fontSize: "13px" }}>
                    {heroFlipped ? "Lật lại mặt ảnh" : "Chạm lật sau tấm ảnh"}
                  </span>
                </button>
              </div>

              <h1
                className="mt-6 font-normal leading-[1.15] tracking-wide"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: TEXT_PRIMARY,
                  fontSize: "clamp(1.9rem, 8.2vw, 2.6rem)",
                }}
              >
                <span className="block">{groomFullName}</span>
                <span
                  className="my-0.5 block text-2xl sm:text-3xl italic"
                  style={{ fontFamily: TITLE_FONT, color: ACCENT_PINK_DEEP }}
                >
                  &amp;
                </span>
                <span className="block">{brideFullName}</span>
              </h1>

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
              {/* TRANG 02: GIA ĐÌNH HAI BÊN (Thẻ giấy ghi chú Dakku dán chồng 2 lớp bất đối xứng) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="relative flex flex-col items-start text-left"
                >
                  <DiaryReveal className="w-full">
                    <div className="relative flex w-full flex-col items-start">
                      <DiaryPageTag pageNum="02" />

                      <h2
                        className="mb-7 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div className="relative flex w-full flex-col gap-8">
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
                              ? "Ông Trần Văn Minh & Bà Lê Thị Ngọc Lan"
                              : "Ông Nguyễn Hoàng Dũng & Bà Phạm Thu Hà")
                          )
                            .split(/\n|&/)
                            .map((s) => s.trim())
                            .filter(Boolean);

                          return (
                            <div
                              key={side}
                              className={cn(
                                "relative w-[92%] max-w-[360px]",
                                idx === 1 ? "ml-auto" : "mr-auto",
                              )}
                            >
                              {/* Lớp giấy lót kẻ caro/hồng phấn phía sau */}
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  backgroundColor: idx === 0 ? "#EFE2DE" : "#E6E8DE",
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: `translate3d(${idx === 0 ? "7px" : "-7px"}, 6px, 0) rotate(${idx === 0 ? "2deg" : "-2deg"
                                    })`,
                                }}
                              />

                              {/* Tờ ghi chú chính bên trên */}
                              <div
                                className="relative bg-[#FAF9F5] px-5 py-5 text-left sm:px-6"
                                style={{
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                  transform: `rotate(${idx === 0 ? "-1deg" : "1.1deg"})`,
                                }}
                              >
                                {idx === 0 ? (
                                  <img
                                    src={`${ASSET_BASE}/washi-tape-pink.webp`}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    decoding="async"
                                    className="pointer-events-none absolute -top-2.5 left-6 z-20 h-5 w-18 -rotate-3 object-contain opacity-92"
                                  />
                                ) : (
                                  <img
                                    src={`${ASSET_BASE}/paper-clip-vintage.webp`}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    decoding="async"
                                    className="pointer-events-none absolute -top-4 right-5 z-20 h-10 w-auto rotate-12 object-contain"
                                  />
                                )}
                                {idx === 1 && (
                                  <img
                                    src={`${ASSET_BASE}/pressed-daisy-olive.webp`}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    decoding="async"
                                    className="pointer-events-none absolute -bottom-4 -left-4 z-20 h-14 w-auto -rotate-12 object-contain opacity-88"
                                  />
                                )}

                                <div className="flex items-center justify-between gap-2">
                                  <p
                                    className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                                    style={{ color: ACCENT_SAGE }}
                                  >
                                    {isGroom ? "Nhà Trai" : "Nhà Gái"}
                                  </p>
                                  <p
                                    className="text-xs"
                                    style={{ fontFamily: HAND_FONT, color: DUSTY_BROWN }}
                                  >
                                    {isGroom ? "Trưởng Nam" : "Ái Nữ"}
                                  </p>
                                </div>

                                <div className="mt-2.5 space-y-0.5 text-sm font-medium leading-relaxed">
                                  {lines.map((line, lIdx) => (
                                    <p key={lIdx} style={{ color: TEXT_PRIMARY }}>
                                      {line}
                                    </p>
                                  ))}
                                </div>

                                <div
                                  className="mt-3 border-t border-dashed pt-2.5"
                                  style={{ borderColor: BORDER_HAIRLINE }}
                                >
                                  <p
                                    className="whitespace-nowrap text-xl sm:text-2xl font-normal italic"
                                    style={{
                                      fontFamily: TITLE_FONT,
                                      fontSynthesis: "none",
                                      color: TEXT_PRIMARY,
                                    }}
                                  >
                                    {isGroom ? groomFullName : brideFullName}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 03: THỜI GIAN & ĐỊA ĐIỂM (Vé giấy CSS đục lỗ chuẩn tỉ lệ + cuống vé phải, 0 object-fill) */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-start text-left"
                >
                  <DiaryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <DiaryPageTag pageNum="03" />

                      <h2
                        className="mb-7 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      <div className="flex w-full flex-col gap-8">
                        {visibleEvents.map((evt, idx) => {
                          const evtIso = resolveEventIso(evt.startsAt, data.date);
                          const evtParts = formatWeddingDateParts(evtIso);
                          const evtLunar = formatLunarDateClean(evtIso);
                          const directionsHref = getEventDirectionsUrl(evt);
                          const tilt = idx % 2 === 0 ? "-0.8deg" : "0.8deg";

                          return (
                            <div
                              key={evt.id || idx}
                              className="relative w-full"
                              style={{ transform: `rotate(${tilt})` }}
                            >
                              {/* Kẹp giấy đồng neo trên mép vé */}
                              <img
                                src={`${ASSET_BASE}/paper-clip-vintage.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                className={cn(
                                  "pointer-events-none absolute -top-5 z-30 h-10 w-auto object-contain",
                                  idx % 2 === 0 ? "right-6 rotate-6" : "left-6 -rotate-6",
                                )}
                              />

                              <div
                                className="relative flex w-full items-stretch border bg-[#FAF9F5]"
                                style={{
                                  borderColor: "rgba(162, 142, 122, 0.28)",
                                  boxShadow: PAPER_CONTACT_SHADOW,
                                }}
                              >
                                {/* Khuyết bán nguyệt 2 bên thân vé sắc nét (không bao giờ méo tỉ lệ) */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -left-2.5 top-1/2 z-20 h-5 w-5 -translate-y-1/2 rounded-full border"
                                  style={{
                                    backgroundColor: BG_BASE,
                                    borderColor: "rgba(162, 142, 122, 0.34)",
                                    clipPath: "inset(0 0 0 46%)",
                                    WebkitClipPath: "inset(0 0 0 46%)",
                                  }}
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -right-2.5 top-1/2 z-20 h-5 w-5 -translate-y-1/2 rounded-full border"
                                  style={{
                                    backgroundColor: BG_BASE,
                                    borderColor: "rgba(162, 142, 122, 0.34)",
                                    clipPath: "inset(0 46% 0 0)",
                                    WebkitClipPath: "inset(0 46% 0 0)",
                                  }}
                                />

                                {/* Vân giấy nhẹ phủ nền vé (object-cover, 0 object-fill) */}
                                <img
                                  src={`${ASSET_BASE}/bg-paper-ivory.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                                />

                                {/* Thân vé bên trái */}
                                <div className="relative z-10 min-w-0 flex-1 py-4 pl-5 pr-3">
                                  <span
                                    className="text-[10px] font-bold uppercase tracking-[0.18em]"
                                    style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
                                  >
                                    VÉ MỜI · {String(idx + 1).padStart(2, "0")}
                                  </span>

                                  <h3
                                    className="mt-1 text-xl font-normal italic leading-snug"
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
                                    className="mt-2.5 text-sm font-semibold"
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

                                  {directionsHref && (
                                  <a
                                    href={directionsHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 border border-dashed bg-[#F4F0E8] px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors hover:bg-[#EBE5D9]"
                                    style={{ borderColor: DUSTY_BROWN, color: TEXT_PRIMARY }}
                                  >
                                    <PencilPinIcon />
                                    <span>Xem bản đồ</span>
                                  </a>
                                  )}
                                </div>

                                {/* Cuống vé bên phải ngăn bằng đường đục lỗ nét đứt */}
                                <div
                                  className="relative z-10 flex w-[78px] shrink-0 flex-col items-center justify-center border-l border-dashed px-2 py-4 text-center sm:w-[86px]"
                                  style={{ borderColor: DUSTY_BROWN }}
                                >
                                  <span
                                    className="text-sm font-bold tracking-[0.1em]"
                                    style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
                                  >
                                    {evtParts.time || "10:30"}
                                  </span>
                                  <span
                                    className="my-2 h-px w-8"
                                    style={{ backgroundColor: BORDER_HAIRLINE }}
                                  />
                                  <span
                                    className="text-xs font-bold tracking-wider"
                                    style={{ fontFamily: MONO_FONT, color: TEXT_PRIMARY }}
                                  >
                                    {String(evtParts.day).padStart(2, "0")}.
                                    {String(evtParts.month).padStart(2, "0")}
                                  </span>
                                  <span
                                    className="mt-0.5 text-[10px]"
                                    style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                                  >
                                    {evtParts.year}
                                  </span>
                                  <span
                                    className="mt-1.5 text-[11px]"
                                    style={{ fontFamily: HAND_FONT, color: DUSTY_BROWN }}
                                  >
                                    {evtParts.weekday}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 04: CHUYỆN CHÚNG MÌNH (Xấp Polaroid tương tác) */}
              {showStory && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-start text-left"
                >
                  <DiaryReveal className="w-full">
                    <div className="flex w-full flex-col items-center">
                      <div className="self-start text-left">
                        <DiaryPageTag pageNum="04" />

                        <h2
                          className="mb-7 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: TEXT_PRIMARY,
                          }}
                        >
                          Chuyện Chúng Mình
                        </h2>
                      </div>

                      <DiaryStoryTimeline
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        reducedMotion={reduce}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 05: TRANG PHỤC THAM DỰ (5 Dải băng keo Washi màu bóc góc, KHÔNG mã hex) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <DiaryReveal className="w-full">
                    <div className="relative flex flex-col items-center px-3 py-4">
                      <DiaryPageTag pageNum="05" />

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
                          className="mb-5 text-xs"
                          style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                        >
                          Chạm dải Washi chọn gam màu
                        </p>
                      ) : (
                        <div className="mb-4" />
                      )}

                      <div className="flex max-w-[330px] flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          const rot = [-3.2, 2.1, -1.8, 2.8, -2.4][idx % 5];
                          return (
                            <m.button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Dải màu trang phục ${idx + 1}`}
                              className="group relative cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
                              animate={
                                idx === 0 && !hasTappedDress && !reduce
                                  ? { y: [0, -3, 0] }
                                  : { y: 0 }
                              }
                              transition={
                                idx === 0 && !hasTappedDress && !reduce
                                  ? { duration: 1.8, repeat: Infinity, repeatDelay: 1.9, ease: "easeInOut" }
                                  : undefined
                              }
                              style={{
                                transform: isSelected
                                  ? "translate3d(0, -8px, 0) rotate(0deg) scale3d(1.08, 1.08, 1)"
                                  : `rotate(${rot}deg) scale3d(1, 1, 1)`,
                                transition: "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                              }}
                            >
                              <span
                                className="inline-flex"
                                style={{
                                  filter: isSelected
                                    ? "drop-shadow(0 8px 14px rgba(53, 51, 47, 0.2))"
                                    : "drop-shadow(0 3px 6px rgba(53, 51, 47, 0.14))",
                                }}
                              >
                                <span
                                  className="block h-9 w-24 sm:w-28 opacity-95"
                                  style={{
                                    backgroundColor: hex,
                                    clipPath:
                                      WASHI_SERRATED_CLIPS[idx % WASHI_SERRATED_CLIPS.length],
                                    WebkitClipPath:
                                      WASHI_SERRATED_CLIPS[idx % WASHI_SERRATED_CLIPS.length],
                                  }}
                                />
                              </span>
                            </m.button>
                          );
                        })}
                      </div>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 06: LỊCH THÁNG Ô LƯỚI DAKKU & 4 STICKER ĐẾM NGƯỢC DÁN NGHIÊNG */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-start text-left"
                >
                  <DiaryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <DiaryPageTag pageNum="06" />

                      <h2
                        className="mb-6 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Lịch Ngày Vui
                      </h2>

                      <div
                        className="relative mx-auto w-full max-w-[366px] bg-[#FAF9F5] px-5 pt-7 pb-6 text-center"
                        style={{
                          boxShadow: PAPER_CONTACT_SHADOW,
                          backgroundImage:
                            "linear-gradient(to right, rgba(162,142,122,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(162,142,122,0.1) 1px, transparent 1px)",
                          backgroundSize: "18px 18px",
                        }}
                      >
                        <img
                          src={`${ASSET_BASE}/washi-tape-beige.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 object-contain opacity-92"
                        />

                        <div
                          className="mb-4 flex items-center justify-between border-b pb-3"
                          style={{ borderColor: BORDER_HAIRLINE }}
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
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#EBE5D9]"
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
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#EBE5D9]"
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
                                      if (isPrimary) setPencilCircled(true);
                                      setActiveCalDay((prev) =>
                                        prev === cell.day ? null : cell.day,
                                      );
                                    }}
                                    aria-label={`Khoanh bút chì ngày cưới ${cell.day}`}
                                    className="relative flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-full font-bold transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
                                    style={{
                                      color: TEXT_PRIMARY,
                                      backgroundColor:
                                        isPrimary && !pencilCircled
                                          ? "rgba(217, 185, 179, 0.25)"
                                          : isActive
                                            ? "rgba(217, 185, 179, 0.32)"
                                            : "transparent",
                                      border:
                                        isPrimary && !pencilCircled
                                          ? `1.5px dashed ${ACCENT_PINK_DEEP}`
                                          : !isPrimary && hasEvent
                                            ? `1.5px solid ${ACCENT_SAGE}`
                                            : undefined,
                                    }}
                                  >
                                    {cell.day}
                                    {isPrimary && (
                                      <CalendarPencilCircleSvg
                                        drawn={pencilCircled}
                                        reducedMotion={reduce}
                                      />
                                    )}
                                    {isPrimary && !pencilCircled && (
                                      <m.span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                        style={{ borderColor: ACCENT_PINK_DEEP }}
                                        animate={reduce ? undefined : { opacity: [0.3, 0.88, 0.3] }}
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
                          className="mt-4 border-t pt-3.5 text-center"
                          style={{ borderColor: BORDER_HAIRLINE }}
                        >
                          <p
                            className="text-xs"
                            style={{
                              fontFamily: HAND_FONT,
                              color: pencilCircled ? ACCENT_PINK_DEEP : TEXT_SECONDARY,
                            }}
                          >
                            {pencilCircled
                              ? "Đã khoanh tròn lưu ngày vui của chúng mình"
                              : "Chạm vào ngày cưới để khoanh tròn bằng bút chì"}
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

                      {/* 4 sticker giấy nhỏ dán nghiêng nhẹ đếm ngược kiểu Dakku */}
                      {countdown.finished ? (
                        <p
                          className="mx-auto mt-7 text-xl italic"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: ACCENT_PINK_DEEP,
                          }}
                        >
                          Hành trình mới đã bắt đầu
                        </p>
                      ) : (
                        <div className="mx-auto mt-7 grid w-full max-w-[344px] grid-cols-4 gap-2.5 text-center">
                          {[
                            { val: String(countdown.days), lbl: "NGÀY", rot: "-2deg", bg: "#FAF9F5" },
                            { val: padCountdownUnit(countdown.hours), lbl: "GIỜ", rot: "1.2deg", bg: "#F6ECE9" },
                            { val: padCountdownUnit(countdown.minutes), lbl: "PHÚT", rot: "-1.2deg", bg: "#EEF0EA" },
                            { val: padCountdownUnit(countdown.seconds), lbl: "GIÂY", rot: "2deg", bg: "#F6EFE4" },
                          ].map((unit) => (
                            <div
                              key={unit.lbl}
                              className="relative flex flex-col items-center px-1.5 py-2.5"
                              style={{
                                backgroundColor: unit.bg,
                                boxShadow: PAPER_CONTACT_SHADOW,
                                transform: `rotate(${unit.rot})`,
                              }}
                            >
                              <span
                                aria-hidden="true"
                                className="absolute -top-1 left-1/2 h-2 w-6 -translate-x-1/2 opacity-65"
                                style={{ backgroundColor: "#E5D5C4" }}
                              />
                              <span
                                className="text-xl sm:text-2xl font-normal tabular-nums leading-none"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  fontSynthesis: "none",
                                  color: TEXT_PRIMARY,
                                }}
                              >
                                {unit.val}
                              </span>
                              <span
                                className="mt-1.5 text-[10px]"
                                style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                              >
                                {unit.lbl}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <a
                        href={googleCalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mx-auto mt-6 inline-flex min-h-[44px] items-center gap-2 border border-dashed bg-[#FAF9F5] px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#EBE5D9]"
                        style={{
                          borderColor: DUSTY_BROWN,
                          color: TEXT_PRIMARY,
                          boxShadow: PAPER_CONTACT_SHADOW,
                        }}
                      >
                        <Calendar className="h-3.5 w-3.5" style={{ color: ACCENT_PINK_DEEP }} />
                        <span>Lưu Vào Lịch</span>
                      </a>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 07: HỘP QUÀ MỪNG CƯỚI (Hộp giấy Kraft dây cotton 3 trạng thái) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <DiaryReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <DiaryPageTag pageNum="07" />

                      <h2
                        className="mb-4 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Hộp Quà Mừng Cưới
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
                        aria-label="Mở hộp quà mừng cưới"
                        className="relative my-2 flex h-44 w-44 cursor-pointer touch-manipulation items-center justify-center transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Hộp quà giấy Kraft dây cotton"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                        {giftStage === "normal" && !giftModalOpen && !hasTappedGift && (
                          <m.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-4 rounded-full border border-dashed"
                            style={{ borderColor: KRAFT_BEIGE }}
                            animate={reduce ? undefined : { opacity: [0.25, 0.72, 0.25], scale: [0.98, 1.03, 0.98] }}
                            transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-3 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center border bg-[#FAF9F5] px-6 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#EBE5D9] disabled:opacity-75"
                        style={{ borderColor: KRAFT_BEIGE, color: TEXT_PRIMARY }}
                      >
                        <span>{hasTappedGift ? "Mở Hộp Quà Mừng" : "Chạm Mở Hộp Quà"}</span>
                      </button>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 08: XÁC NHẬN THAM DỰ (RSVP dán Washi hồng đất) */}
              {!hiddenSections.has("rsvp") && (
                <section style={{ order: orderOf("rsvp") }} className="relative pt-4">
                  <div className="mb-2 text-center">
                    <DiaryPageTag pageNum="08" />
                  </div>
                  <div className="relative">
                    <img
                      src={`${ASSET_BASE}/washi-tape-pink.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-1 object-contain opacity-92"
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
                        wrap: "bg-transparent text-[#35332F]",
                        eyebrow: "text-[#9BA391]",
                        heading:
                          "font-normal italic tracking-wide text-[#35332F] [font-synthesis:none]",
                        subtext: "text-[#6B655D]",
                        card: "bg-[#FAF9F5] border border-[#D7C8B5] text-[#35332F] shadow-[0_8px_22px_rgba(53,51,47,0.06)]",
                        input:
                          "rounded-none border-0 border-b border-[#D7C8B5] bg-transparent px-0 text-[#35332F] placeholder:text-[#6B655D]/65 focus:border-[#C28F87] focus:ring-0",
                        primaryBtn:
                          "bg-[#C28F87] border-[#C28F87] text-[#FAF9F5] hover:bg-[#AE7A72] font-medium",
                        outlineBtn:
                          "border-[#D7C8B5] bg-[#F4F0E8] text-[#35332F] hover:bg-[#EBE5D9]",
                        alert: "border-[#D7C8B5] bg-[#FAF9F5] text-[#35332F]",
                        badge: "border-[#D7C8B5] bg-[#FAF9F5] text-[#C28F87]",
                        optionBg: "#FAF9F5",
                        optionColor: "#35332F",
                      }}
                    />
                  </div>
                </section>
              )}

              {/* TRANG 09: ALBUM ẢNH CƯỚI (Bảng dán Polaroid bất đối xứng kiểu Dakku) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-start text-left"
                >
                  <DiaryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <DiaryPageTag pageNum="09" />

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
                          className="mb-6 text-xs"
                          style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                        >
                          Chạm ảnh để xem lớn
                        </p>
                      ) : (
                        <div className="mb-5" />
                      )}

                      <div className="flex w-full flex-col gap-8">
                        {/* 1 Ảnh chủ đạo lớn dán nghiêng trái bằng washi hồng đất */}
                        <button
                          type="button"
                          onClick={() => openAlbumLightbox(0)}
                          aria-label="Phóng to ảnh cưới 1"
                          className="group relative mr-auto w-[88%] max-w-[332px] cursor-pointer bg-[#FAF9F5] p-2.5 pb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]"
                          style={{
                            boxShadow: PAPER_CONTACT_SHADOW,
                            transform: "rotate(-1.8deg)",
                          }}
                        >
                          <img
                            src={`${ASSET_BASE}/washi-tape-pink.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-2 object-contain opacity-92"
                          />
                          <div className="aspect-[4/4.8] w-full overflow-hidden bg-[#EBE5D9]">
                            <img
                              src={albumPhotos[0].url}
                              alt="Ảnh cưới 01"
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="mt-2.5 flex items-center justify-between px-1">
                            <span
                              className="text-xs"
                              style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                            >
                              Kỷ niệm ngày chung đôi
                            </span>
                            <span
                              className="text-xs"
                              style={{ fontFamily: MONO_FONT, color: ACCENT_PINK_DEEP }}
                            >
                              {dateDot}
                            </span>
                          </div>
                        </button>

                        {/* Các ảnh Polaroid nhỏ so le bất đối xứng */}
                        {albumPhotos.length > 1 && (
                          <div className="grid grid-cols-2 items-start gap-4 sm:gap-5">
                            {albumPhotos.slice(1).map((photo, idx) => {
                              const gIdx = idx + 1;
                              const isEven = idx % 2 === 0;
                              return (
                                <button
                                  key={photo.id || gIdx}
                                  type="button"
                                  onClick={() => openAlbumLightbox(gIdx)}
                                  aria-label={`Phóng to ảnh cưới ${gIdx + 1}`}
                                  className={cn(
                                    "group relative cursor-pointer bg-[#FAF9F5] p-2 pb-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C28F87]",
                                    !isEven && "mt-7",
                                  )}
                                  style={{
                                    boxShadow: PAPER_CONTACT_SHADOW,
                                    transform: `rotate(${isEven ? "2deg" : "-2.4deg"})`,
                                  }}
                                >
                                  {isEven ? (
                                    <img
                                      src={`${ASSET_BASE}/paper-clip-vintage.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="pointer-events-none absolute -top-4 left-3 z-20 h-9 w-auto -rotate-6 object-contain"
                                    />
                                  ) : (
                                    <img
                                      src={`${ASSET_BASE}/washi-tape-beige.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="pointer-events-none absolute -top-2 right-3 z-20 h-4 w-14 rotate-6 object-contain opacity-92"
                                    />
                                  )}
                                  <div
                                    className={cn(
                                      "w-full overflow-hidden bg-[#EBE5D9]",
                                      isEven ? "aspect-[3/4]" : "aspect-[4/4.3]",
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
                                    className="mt-2 block text-center text-xs"
                                    style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                                  >
                                    Tấm {String(gIdx + 1).padStart(2, "0")}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </DiaryReveal>
                </section>
              )}

              {/* TRANG 10: ALBUM QR (Nền trắng sạch tương phản cao ghim kẹp giấy cổ) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{ order: orderOf("albumQr") }}
                    className="relative flex flex-col items-center"
                  >
                    <DiaryPageTag pageNum="10" />
                    <div
                      className="relative mt-2 w-full max-w-[420px] bg-white pt-4 shadow-[0_8px_22px_rgba(53,51,47,0.08)]"
                      style={{ transform: "rotate(0.5deg)" }}
                    >
                      <img
                        src={`${ASSET_BASE}/paper-clip-vintage.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute -top-5 right-7 z-20 h-11 w-auto rotate-6 object-contain"
                      />
                      <GuestAlbumQr
                        slug={effectiveWeddingSlug}
                        accentColor={ACCENT_PINK_DEEP}
                        textColor={TEXT_PRIMARY}
                        mutedColor={TEXT_SECONDARY}
                      />
                    </div>
                  </section>
                )}

              {/* FOOTER (order: 999) — Cúc dại olive & lời kết viết tay Mali */}
              <footer
                style={{ order: 999, borderColor: BORDER_HAIRLINE }}
                className="flex flex-col items-center border-t border-dashed pt-8 pb-6 text-center"
              >
                <img
                  src={`${ASSET_BASE}/pressed-daisy-olive.webp`}
                  alt="Nhành hoa cúc ép khô"
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "mb-3 h-16 w-auto object-contain transition-transform duration-700",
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
                    "Chiếc thiệp giống như cuốn nhật ký nhỏ — cảm ơn bạn đã cùng chúng mình viết tiếp trang đẹp nhất này."}
                </p>

                <p
                  className="mt-4 text-xl"
                  style={{ fontFamily: HAND_FONT, color: ACCENT_PINK_DEEP }}
                >
                  {coupleDisplayName}
                </p>
              </footer>
            </>
          )}
        </main>
      </DiaryScrollContext.Provider>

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

export default NhungNgayMinhCoNhauTemplate;
