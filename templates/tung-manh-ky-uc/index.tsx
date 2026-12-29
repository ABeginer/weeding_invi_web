"use client";

import * as React from "react";
import { Calendar, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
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
   BẢNG MÀU & FONT: TỪNG MẢNH KÝ ỨC
   - Concept: Pure Analog Handmade Scrapbook & Vintage Memory Book
   - Nền giấy Kozo: #F5EFE4 (phủ bg-cream-notebook.webp opacity 0.3)
   - Giấy note / Polaroid: #FAF6EE | Kraft: #D5C1A5 | Be nhạt: #E7DEC8
   - Mực chính: #3E332B | Mực phụ: #6E5D50
   - Điểm nhấn thủ công: Đỏ gạch #B86B5E | Đất nung #CFA296 | Olive #8D977C | Vàng bơ #E5C77B
   ============================================================ */

const BG_BASE = "#F5EFE4";
const KRAFT_TONE = "#D5C1A5";
const BEIGE_LIGHT = "#E7DEC8";
const TEXT_PRIMARY = "#3E332B";
const TEXT_SECONDARY = "#6E5D50";
const ACCENT_BRICK = "#B86B5E";
const ACCENT_OLIVE = "#8D977C";
const BORDER_HAIRLINE = "rgba(138, 117, 98, 0.34)";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const CHARM_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const HAND_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const EASE_JOURNAL = [0.22, 1, 0.36, 1] as const;
const COVER_FINISH_MS = 1450;
const ASSET_BASE = "/templates/tung-manh-ky-uc";
const PAPER_CONTACT_SHADOW =
  "0 1px 2px rgba(45, 35, 25, 0.12), 0 8px 18px -6px rgba(45, 35, 25, 0.16)";
const TORN_SLIP_CLIP =
  "polygon(0% 3%, 12% 0%, 28% 2%, 46% 0%, 64% 3%, 82% 1%, 99% 2%, 100% 34%, 98% 66%, 100% 97%, 85% 99%, 66% 97%, 48% 100%, 29% 98%, 11% 99%, 1% 96%, 0% 52%)";
const STITCH_TILE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='46' viewBox='0 0 18 46'%3E%3Ccircle cx='9' cy='10' r='1.35' fill='%23594635' opacity='0.55'/%3E%3Ccircle cx='9' cy='34' r='1.35' fill='%23594635' opacity='0.55'/%3E%3Cpath d='M5 10 L13 22 M13 10 L5 22' stroke='%237A624B' stroke-width='1.45' stroke-linecap='round' opacity='0.78'/%3E%3Cpath d='M9 24 L9 34' stroke='%238A7562' stroke-width='1.35' stroke-linecap='round' opacity='0.72'/%3E%3C/svg%3E\")";

const DEFAULT_DRESS_COLORS = [
  "#FAF6EE",
  "#E7DEC8",
  "#CFA296",
  "#8D977C",
  "#B86B5E",
];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2020",
    title: "Lần đầu gặp gỡ",
    content:
      "Chiều mưa đầu mùa trước tiệm sách cũ, chiếc ô chung nhỏ xíu trở thành mở đầu cho bao buổi trò chuyện không dứt.",
  },
  {
    year: "2022",
    title: "Buổi hẹn đầu tiên",
    content:
      "Ly cacao ấm và mẩu giấy note viết vội dưới đáy tách vẫn được cả hai ép phẳng giữ lại đến tận hôm nay.",
  },
  {
    year: "2024",
    title: "Những chuyến đi",
    content:
      "Chuyến xe sớm lên đồi thông, vài tấm ảnh chụp vội và tiếng cười vang suốt cung đường gió nhẹ.",
  },
  {
    year: "2027",
    title: "Lời hẹn chung đôi",
    content:
      "Cuốn sổ kỷ niệm chính thức mở sang trang ngày cưới, rất mong có bạn cùng chung vui bên hai gia đình.",
  },
];

const SWATCH_TORN_CLIPS = [
  "polygon(3% 2%, 97% 0%, 95% 42%, 99% 96%, 68% 98%, 34% 94%, 2% 99%, 4% 48%)",
  "polygon(1% 4%, 96% 1%, 99% 52%, 95% 98%, 52% 95%, 18% 99%, 0% 94%, 3% 42%)",
  "polygon(2% 1%, 99% 3%, 96% 56%, 98% 97%, 64% 99%, 28% 95%, 1% 98%, 4% 44%)",
  "polygon(4% 0%, 95% 2%, 98% 46%, 94% 98%, 56% 96%, 12% 99%, 2% 95%, 1% 52%)",
  "polygon(2% 3%, 98% 1%, 95% 58%, 99% 96%, 62% 99%, 24% 94%, 1% 97%, 3% 38%)",
] as const;

function getDressColors(data: TemplateData): string[] {
  const valid = data.dressCode?.filter((color) =>
    /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim()),
  );
  return valid && valid.length > 0 ? valid.slice(0, 5) : DEFAULT_DRESS_COLORS;
}

function splitParents(text?: string | null): string[] {
  if (!text) return [];
  return text
    .split(/&|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const HCM_YMD_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function extractHcmYmd(
  dateInput: string,
): { year: number; month: number; day: number } | null {
  const iso = resolveEventIso(dateInput);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = HCM_YMD_FORMATTER.formatToParts(d);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value) - 1;
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return { year, month, day };
}

function formatGCalUtc(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function buildGoogleCalendarDates(eventDateStr: string): string {
  const iso = resolveEventIso(eventDateStr);
  const parsed = new Date(iso);
  const startMs = Number.isNaN(parsed.getTime())
    ? Date.parse("2027-03-20T03:00:00Z")
    : parsed.getTime();
  const endMs = startMs + 3 * 60 * 60 * 1000;
  return `${formatGCalUtc(startMs)}/${formatGCalUtc(endMs)}`;
}

/* ============================================================
   CONTEXT CUỘN & MEMORY REVEAL (1/3 VIEWPORT)
   ============================================================ */

const MemoryScrollContext = React.createContext<{
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}>({
  scrollRootRef: { current: null },
  contained: false,
});

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let current = el?.parentElement ?? null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      current.scrollHeight > current.clientHeight + 2
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

function MemoryReveal({
  children,
  className,
  delay = 0,
  distance = 10,
  duration = 0.68,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(MemoryScrollContext);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    if (reduce || isVisible) return;
    const el = containerRef.current;
    if (!el) return;

    const detectedParent = findScrollParent(el);
    const fallbackRoot =
      contained &&
        scrollRootRef.current &&
        scrollRootRef.current.scrollHeight > scrollRootRef.current.clientHeight + 2
        ? scrollRootRef.current
        : null;
    const rootEl = detectedParent ?? fallbackRoot;

    const revealIfInOneThirdZone = () => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = rootEl ? rootEl.clientHeight : window.innerHeight;
      const rootTop = rootEl ? rootEl.getBoundingClientRect().top : 0;
      const triggerY = rootTop + viewportHeight * (2 / 3);

      if (rect.top <= triggerY) {
        setIsVisible(true);
        return true;
      }

      const scroller =
        rootEl ??
        (document.scrollingElement as HTMLElement | null) ??
        document.documentElement;
      const maxScroll = Math.max(
        0,
        scroller.scrollHeight - (rootEl ? rootEl.clientHeight : window.innerHeight),
      );
      const curScroll = rootEl ? rootEl.scrollTop : window.scrollY;
      const atBottom = maxScroll > 16 && maxScroll - curScroll <= 24;
      if (atBottom && rect.top < rootTop + viewportHeight - 8) {
        setIsVisible(true);
        return true;
      }
      return false;
    };

    const rafId = requestAnimationFrame(() => {
      revealIfInOneThirdZone();
    });

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              setIsVisible(true);
            }
          },
          {
            root: rootEl,
            rootMargin: "0px 0px -33% 0px",
            threshold: 0,
          },
        )
        : null;

    io?.observe(el);

    const scrollTarget: EventTarget = rootEl ?? window;
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    const onScrollOrResize = () => {
      if (throttleTimer !== null) return;
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        revealIfInOneThirdZone();
      }, 160);
    };

    scrollTarget.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      if (throttleTimer !== null) {
        clearTimeout(throttleTimer);
      }
      io?.disconnect();
      scrollTarget.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [contained, isVisible, reduce, scrollRootRef]);

  const shown = reduce || isVisible;

  return (
    <div ref={containerRef} className={className}>
      <m.div
        initial={reduce ? false : { opacity: 0, y: distance }}
        animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: distance }}
        transition={
          reduce ? { duration: 0.01 } : { duration, delay, ease: EASE_JOURNAL }
        }
        style={shown ? undefined : { willChange: "transform, opacity" }}
      >
        {children}
      </m.div>
    </div>
  );
}

/* ============================================================
   ĐÈN BÁO CHẠM TIẾT CHẾ & AN TOÀN SSR (MemoryTapBeacon)
   ============================================================ */

function useMemoryInViewGate<T extends HTMLElement>(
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

function HandDrawnCurvedArrowSvg({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="14"
      viewBox="0 0 18 14"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M2 11 C4.5 4.5, 10.5 3.5, 15.5 6.5 M12.2 3.2 L16 6.7 L11.5 8.8"
        stroke={ACCENT_BRICK}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MemoryTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [ref, inView] = useMemoryInViewGate<HTMLSpanElement>(active && !reduce);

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
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: [1, 2.45, 2.45], opacity: [0.7, 0, 0] }}
            transition={{
              duration: 1.9,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full ring-2 ring-[#FAF6EE]/95"
          style={{ backgroundColor: ACCENT_BRICK }}
        />
      </span>
      {label && (
        <span
          className="text-[13px] leading-none"
          style={{ fontFamily: HAND_FONT, color: ACCENT_BRICK }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   CHI TIẾT THỦ CÔNG SVG: GÁY CHỈ, GÓC DÁN ẢNH CỔ, DẤU SÓNG & NÉT VẼ TAY
   ============================================================ */

function HandStitchedSpine() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-6 sm:w-7"
    >
      {/* Nếp gập gáy sổ tạo chiều sâu giấy dày */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(62,51,43,0.11) 0%, rgba(250,246,238,0.28) 6px, rgba(62,51,43,0.06) 11px, transparent 22px)",
        }}
      />
      {/* Đường khâu chỉ gai thủ công lặp đều theo bước 46px */}
      <div
        className="absolute inset-y-4 left-1 w-[18px] opacity-80"
        style={{
          backgroundImage: STITCH_TILE_URI,
          backgroundSize: "18px 46px",
          backgroundRepeat: "repeat-y",
          backgroundPosition: "center top",
        }}
      />
    </div>
  );
}

function VintagePhotoCorners({ size = 18 }: { size?: number }) {
  const cornerPaths = "M0,0 L16,0 L0,16 Z";
  return (
    <>
      {[
        "left-[-3px] top-[-3px] rotate-0",
        "right-[-3px] top-[-3px] rotate-90",
        "right-[-3px] bottom-[-3px] rotate-180",
        "left-[-3px] bottom-[-3px] -rotate-90",
      ].map((pos, idx) => (
        <svg
          key={idx}
          width={size}
          height={size}
          viewBox="0 0 18 18"
          aria-hidden="true"
          className={cn("pointer-events-none absolute z-30 drop-shadow-[0_1px_2px_rgba(62,51,43,0.22)]", pos)}
        >
          <path d={cornerPaths} fill="#C6AE8E" stroke="#8A7562" strokeWidth="0.6" />
        </svg>
      ))}
    </>
  );
}

function PostalDateStamp({ dateDot }: { dateDot: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none inline-flex items-center gap-2 -rotate-6 select-none opacity-80"
    >
      <div
        className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-dashed text-center"
        style={{ borderColor: ACCENT_BRICK, color: ACCENT_BRICK }}
      >
        <span className="text-[7px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO_FONT }}>
          KỶ NIỆM
        </span>
        <span className="mt-0.5 text-[7.5px] font-bold tracking-tight" style={{ fontFamily: MONO_FONT }}>
          {dateDot}
        </span>
      </div>
      <svg width="26" height="14" viewBox="0 0 26 14" fill="none">
        <path
          d="M1 3 Q 7 1, 13 3 T 25 3 M1 7 Q 7 5, 13 7 T 25 7 M1 11 Q 7 9, 13 11 T 25 11"
          stroke={ACCENT_BRICK}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function PencilHeartMark({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const pathLength = 128;
  return (
    <svg
      viewBox="0 0 44 44"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)]"
    >
      <path
        d="M22 36 C11 29, 5 22, 5.5 14 C6 8.5, 10.5 5.5, 15.5 6 C19 6.3, 21.2 8.8, 22 11.2 C22.8 8.8, 25 6.3, 28.5 6 C33.5 5.5, 38 8.5, 38.5 14 C39 22, 33 29, 22 36 Z"
        fill="none"
        stroke={ACCENT_BRICK}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLength}
        strokeDashoffset={active || reducedMotion ? 0 : pathLength}
        style={{
          transition: reducedMotion
            ? "none"
            : "stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.08s",
        }}
      />
    </svg>
  );
}

function DoodleDressIcon() {
  return (
    <svg
      width="32"
      height="24"
      viewBox="0 0 36 26"
      fill="none"
      aria-hidden="true"
      className="opacity-75"
    >
      <path
        d="M12 6 C14 9, 22 9, 24 6 L28 11 L24 14 L23 11 L24 22 L12 22 L13 11 L12 14 L8 11 Z"
        stroke={TEXT_SECONDARY}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NotebookPageTag({ pageNum }: { pageNum: string }) {
  return (
    <span
      className="mb-1.5 inline-block text-xs tracking-[0.12em]"
      style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
    >
      Trang {pageNum}
    </span>
  );
}

/* ============================================================
   TRANG 04: NHẬT KÝ MẨU GIẤY XÉ GẬP MỞ ("CHUYỆN CHÚNG MÌNH")
   ============================================================ */

function ScrapbookMemoryStory({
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
  const [firstStoryRef, firstStoryInView] = useMemoryInViewGate<HTMLDivElement>(
    !hasInteractedAny && !reducedMotion,
  );

  const visibleMilestones = milestones.slice(0, 4);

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

  if (visibleMilestones.length === 0) return null;

  return (
    <div className="relative flex w-full flex-col gap-10">
      {visibleMilestones.map((item, idx) => {
        const isRight = idx % 2 === 1;
        const isOpen = openIndices.has(idx);
        const code = String(idx + 1).padStart(2, "0");
        const photoUrl =
          item.imageUrl?.trim() ||
          (albumPhotos.length > 0
            ? albumPhotos[idx % albumPhotos.length].url
            : fallbackPhotoUrl);
        const tapeAsset =
          idx % 2 === 0 ? `${ASSET_BASE}/washi-tape-olive.webp` : `${ASSET_BASE}/washi-tape-terracotta.webp`;

        return (
          <div key={idx} ref={idx === 0 ? firstStoryRef : undefined} className="relative flex flex-col">
            {/* Nét mực bút chì nối zic-zac giữa các mốc */}
            {idx > 0 && (
              <svg
                aria-hidden="true"
                width="74"
                height="28"
                viewBox="0 0 74 28"
                fill="none"
                className="mx-auto -mt-5 mb-2 opacity-50"
              >
                <path
                  d={
                    isRight
                      ? "M14 2 C24 14, 46 12, 60 25"
                      : "M60 2 C46 14, 24 12, 14 25"
                  }
                  stroke={TEXT_SECONDARY}
                  strokeWidth="1.25"
                  strokeDasharray="3 4"
                  strokeLinecap="round"
                />
              </svg>
            )}

            {/* Bố cục Collage 2 lớp đè góc bất đối xứng */}
            <div className="relative flex flex-col">
              {/* Ảnh Polaroid lệch trái/phải có Washi neo đúng điểm tiếp xúc */}
              <div
                className={cn(
                  "relative z-10 w-[64%] max-w-[220px] bg-[#FAF6EE] p-2 pb-4 transition-transform duration-300",
                  isRight ? "ml-auto mr-1" : "mr-auto ml-1",
                  isOpen && "scale-[1.02]",
                )}
                style={{
                  boxShadow: PAPER_CONTACT_SHADOW,
                  transform: isRight
                    ? `rotate(${isOpen ? "0.8deg" : "2.4deg"})`
                    : `rotate(${isOpen ? "-0.8deg" : "-2.4deg"})`,
                }}
              >
                <img
                  src={tapeAsset}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "pointer-events-none absolute -top-2.5 z-20 h-5 w-16 object-contain opacity-92",
                    isRight ? "-left-3 -rotate-12" : "-right-3 rotate-12",
                  )}
                />
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#E7DEC8]">
                  <img
                    src={photoUrl}
                    alt={item.title || `Kỷ niệm ${code}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_20%] saturate-[0.9] contrast-[0.98]"
                  />
                </div>
              </div>

              {/* Mẩu giấy xé đè chéo góc dưới đối diện (object-cover nền + TORN_SLIP_CLIP, 0 object-fill) */}
              <button
                type="button"
                onClick={() => toggleMilestone(idx)}
                aria-expanded={isOpen}
                data-story-note={idx}
                className={cn(
                  "group relative z-20 -mt-6 w-[88%] max-w-[330px] cursor-pointer touch-manipulation px-5 py-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]",
                  isRight ? "mr-auto" : "ml-auto",
                )}
                style={{
                  transform: `rotate(${isRight ? "-1.1deg" : "1.1deg"})`,
                  filter: "drop-shadow(0 6px 14px rgba(45,35,25,0.14))",
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF6EE]"
                  style={{
                    clipPath: TORN_SLIP_CLIP,
                    WebkitClipPath: TORN_SLIP_CLIP,
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/torn-letter-paper.webp`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover opacity-[0.26]"
                  />
                </span>
                {idx % 2 === 0 && (
                  <img
                    src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute -top-3.5 right-4 z-30 h-7 w-auto rotate-6 object-contain"
                  />
                )}

                <div className="relative z-10 px-0.5 py-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold tracking-[0.14em]"
                      style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                    >
                      {code}
                      {item.year ? ` · ${item.year}` : ""}
                    </span>
                    {idx === 0 && !hasInteractedAny && !isOpen ? (
                      <m.span
                        className="inline-flex items-center gap-1"
                        animate={firstStoryInView ? { rotate: [0, -2.5, 0] } : { rotate: 0 }}
                        transition={{ duration: 1.7, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" }}
                      >
                        <HandDrawnCurvedArrowSvg />
                        <span
                          className="text-[13px] leading-none"
                          style={{ fontFamily: HAND_FONT, color: ACCENT_BRICK }}
                        >
                          Chạm mở mẩu giấy
                        </span>
                      </m.span>
                    ) : (
                      <span
                        className="text-xs"
                        style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                      >
                        {isOpen ? "Gấp lại ↑" : "Mở đọc ↓"}
                      </span>
                    )}
                  </div>

                  <h3
                    className="mt-1 text-lg sm:text-xl font-normal italic leading-snug"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {item.title}
                  </h3>

                  <div
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                      isOpen ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                    style={reducedMotion ? { transitionDuration: "0.01ms" } : undefined}
                  >
                    <div className="overflow-hidden">
                      <p
                        className="border-t border-dashed pt-2 text-[13.5px] leading-[1.72]"
                        style={{ borderColor: BORDER_HAIRLINE, color: TEXT_PRIMARY }}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: TỪNG MẢNH KÝ ỨC
   ============================================================ */

export function TungManhKyUcTemplate({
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
  const journalCoverRef = React.useRef<HTMLDivElement | null>(null);
  const journalFrontRef = React.useRef<HTMLDivElement | null>(null);
  const journalInnerFlapRef = React.useRef<HTMLDivElement | null>(null);
  const insidePageRef = React.useRef<HTMLDivElement | null>(null);
  const insideSpineShadowRef = React.useRef<HTMLDivElement | null>(null);
  const frontLightOverlayRef = React.useRef<HTMLDivElement | null>(null);
  const bookShadowRef = React.useRef<HTMLDivElement | null>(null);
  const coverFlowerRef = React.useRef<HTMLImageElement | null>(null);
  const coverStampRef = React.useRef<HTMLDivElement | null>(null);
  const coverEyebrowRef = React.useRef<HTMLParagraphElement | null>(null);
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

    const frame = (now: number) => {
      const elapsed = now - startAt;
      const p = clamp01(elapsed / COVER_FINISH_MS);

      // Pha 1 (0-260ms): Nhấn nút mở, nâng cuốn sổ khỏi bàn & tách parallax góc hoa/ngày
      const p1 = easeOut(clamp01(elapsed / 260));
      const ctaT = easeOut(clamp01(elapsed / 220));
      // Pha 2 (220-720ms): Mặt bìa trước quay bản lề trái 0deg -> -90deg
      const p2 = easeInCubic(clamp01((elapsed - 220) / 500));
      // Pha 3 (720-1180ms): Mặt trong bìa Kraft mở tiếp +90deg -> +15deg, trang Kozo zoom vào
      const p3 = easeOut(clamp01((elapsed - 720) / 460));
      // Pha 4 (980-1450ms): Backdrop tan êm & Hero Trang 01 hạ cánh vào khung
      const p4 = easeOut(clamp01((elapsed - 980) / 470));

      if (coverCtaRef.current) {
        const press = elapsed < 80 ? 1 - 0.05 * clamp01(elapsed / 80) : 0.95;
        const dropY = 14 * ctaT;
        coverCtaRef.current.style.transform = `translate3d(0, ${dropY.toFixed(2)}px, 0) scale3d(${press.toFixed(4)}, ${press.toFixed(4)}, 1)`;
        coverCtaRef.current.style.opacity = String((1 - ctaT).toFixed(3));
      }
      if (coverEyebrowRef.current) {
        coverEyebrowRef.current.style.opacity = String((1 - ctaT).toFixed(3));
      }

      if (journalCoverRef.current) {
        const liftY = -6 * p1;
        const liftSc = 1 + 0.045 * p1;
        journalCoverRef.current.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale3d(${liftSc.toFixed(4)}, ${liftSc.toFixed(4)}, 1)`;
      }

      if (bookShadowRef.current) {
        const shScale = 1 + 0.07 * p1;
        const shOp = p1 < 1 ? 0.22 + 0.26 * p1 : Math.max(0, 0.48 * (1 - p3));
        bookShadowRef.current.style.transform = `scale3d(${shScale.toFixed(4)}, ${shScale.toFixed(4)}, 1)`;
        bookShadowRef.current.style.opacity = String(shOp.toFixed(3));
      }

      if (coverFlowerRef.current) {
        const px = 4 * p1;
        const py = -3 * p1;
        coverFlowerRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(12deg)`;
      }
      if (coverStampRef.current) {
        const sx = 3 * p1;
        const sy = -2 * p1;
        coverStampRef.current.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(2deg)`;
      }

      // Pha A (WebKit safe <= 90deg): Mặt bìa trước 0deg -> -90deg quanh left center
      if (journalFrontRef.current) {
        if (elapsed >= 720) {
          journalFrontRef.current.style.opacity = "0";
          journalFrontRef.current.style.visibility = "hidden";
        } else {
          const rotY = -90 * p2;
          journalFrontRef.current.style.visibility = "visible";
          journalFrontRef.current.style.opacity = "1";
          journalFrontRef.current.style.transform = `perspective(1400px) rotateY(${rotY.toFixed(2)}deg)`;
        }
      }
      if (frontLightOverlayRef.current) {
        frontLightOverlayRef.current.style.opacity = String((0.34 * p2).toFixed(3));
      }

      // Trang lót Kozo bên trong cuốn sổ lộ ra từ 220ms
      if (insidePageRef.current) {
        const pageVis = elapsed >= 220 ? easeOut(clamp01((elapsed - 220) / 140)) : 0;
        const pageSc = 0.96 + 0.04 * p3 + 0.03 * p4;
        const pageOp = pageVis * (1 - p4);
        insidePageRef.current.style.opacity = String(pageOp.toFixed(3));
        insidePageRef.current.style.transform = `scale3d(${pageSc.toFixed(4)}, ${pageSc.toFixed(4)}, 1)`;
      }
      if (insideSpineShadowRef.current) {
        const spOp = 0.9 - 0.65 * p3;
        insideSpineShadowRef.current.style.opacity = String(spOp.toFixed(3));
      }

      // Pha B (WebKit safe +90deg -> +15deg quanh right center bên trái gáy)
      if (journalInnerFlapRef.current) {
        if (elapsed < 720) {
          journalInnerFlapRef.current.style.opacity = "0";
          journalInnerFlapRef.current.style.visibility = "hidden";
        } else {
          const flapDeg = 90 - 75 * p3;
          const flapFade = 1 - easeOut(clamp01((elapsed - 1020) / 260));
          journalInnerFlapRef.current.style.visibility = "visible";
          journalInnerFlapRef.current.style.opacity = String(flapFade.toFixed(3));
          journalInnerFlapRef.current.style.transform = `perspective(1400px) rotateY(${flapDeg.toFixed(2)}deg)`;
        }
      }

      if (coverBackdropRef.current) {
        coverBackdropRef.current.style.opacity = String((1 - p4).toFixed(3));
      }

      if (heroZoomRef.current) {
        const hOpacity = easeOut(clamp01((elapsed - 960) / 480));
        const hScale = 1.03 - 0.03 * p4;
        const hY = 12 * (1 - p4);
        heroZoomRef.current.style.opacity = String(hOpacity.toFixed(3));
        heroZoomRef.current.style.transform = `translate3d(0, ${hY.toFixed(2)}px, 0) scale3d(${hScale.toFixed(4)}, ${hScale.toFixed(4)}, 1)`;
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

    playCoverSfx("memory-journal-unfold", { muted: sfxMuted });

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

  // Trang 01: Nhấc ảnh Hero xem lời nhắn giấu dưới trang sổ
  const [heroLifted, setHeroLifted] = React.useState(false);
  const [hasLiftedHeroOnce, setHasLiftedHeroOnce] = React.useState(false);
  const [heroHintRef, heroHintInView] = useMemoryInViewGate<HTMLDivElement>(
    coverGone && !hasLiftedHeroOnce && !heroLifted && !reduce,
  );
  const handleToggleHeroLift = () => {
    playInteractionSfx("polaroid-flip", { muted: sfxMuted });
    setHasLiftedHeroOnce(true);
    setHeroLifted((prev) => !prev);
  };

  // Trang 05: Chọn mảnh màu trang phục xé tay
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const [hasTappedDress, setHasTappedDress] = React.useState(false);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasTappedDress(true);
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

  // Trang 07: Phong bì quà dấu sáp trái tim 3 trạng thái
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "memory-envelope-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 700,
    reducedMotionDelayMs: 150,
  });

  const [giftOpeningMid, setGiftOpeningMid] = React.useState(false);
  const giftMidTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const imgOpening = new Image();
    imgOpening.src = `${ASSET_BASE}/gift-envelope-opening.webp`;
    const imgOpened = new Image();
    imgOpened.src = `${ASSET_BASE}/gift-envelope-opened.webp`;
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
      reduce ? 50 : 260,
    );
    triggerGiftInteraction();
  }, [giftModalOpen, isGiftOpening, reduce, triggerGiftInteraction]);

  const giftImageSrc =
    giftOpeningMid || giftStage === "glow" || giftStage === "hover"
      ? `${ASSET_BASE}/gift-envelope-opening.webp`
      : giftStage === "open" || giftStage === "active"
        ? `${ASSET_BASE}/gift-envelope-opened.webp`
        : `${ASSET_BASE}/gift-envelope-closed.webp`;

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
    for (let i = 1; i <= totalDays; i++) {
      const evts = eventsByDay.get(i) ?? [];
      const isPrimary =
        Boolean(primary && primary.year === year && primary.month === month && primary.day === i);
      cells.push({ day: i, events: evts, isPrimary });
    }

    return {
      monthText: String(month + 1).padStart(2, "0"),
      yearText: String(year),
      cells,
    };
  }, [viewingYm, eventDateStr, visibleEvents, data.date]);

  const [heartCalKey, setHeartCalKey] = React.useState<string | null>(null);
  const handleHeartCalendarDay = (day: number, events: WeddingEvent[]) => {
    if (events.length === 0) return;
    playInteractionSfx("paper-settle", { muted: sfxMuted });
    setHeartCalKey(`${viewingYm.year}-${viewingYm.month}-${day}`);
  };

  const primaryDayKey = (() => {
    const p = extractHcmYmd(eventDateStr);
    return p ? `${p.year}-${p.month}-${p.day}` : "2027-2-20";
  })();
  const activeCalKey = heartCalKey ?? primaryDayKey;
  const activeDayEvents = React.useMemo(() => {
    const [, , dayStr] = activeCalKey.split("-");
    const dayNum = Number(dayStr);
    const match = calendarGrid.cells.find((c) => c.day === dayNum)?.events;
    return match && match.length > 0 ? match : visibleEvents.slice(0, 1);
  }, [activeCalKey, calendarGrid.cells, visibleEvents]);

  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);

  const openAlbumLightbox = React.useCallback((idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  }, []);

  const groomName = data.couple?.groomName || "Minh Triết";
  const brideName = data.couple?.brideName || "Bảo Trâm";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const coupleDisplayName = `${groomName} & ${brideName}`;
  const coverEyebrow = data.ui?.eyebrow || "Thiệp mời tham dự lễ cưới";
  const heroPhotoUrl = data.photos?.heroUrl || "/photos/1.webp";

  const plan: WeddingPlan = (data.plan as WeddingPlan) || "free";
  const isFree = plan === "free";
  const galleryLimit = plan === "free" ? 5 : plan === "pro" ? 30 : 50;
  const albumPhotos: TemplatePhotoItem[] = (data.photos?.gallery || []).slice(0, galleryLimit);

  const dressColors = getDressColors(data);
  const groomParentsList = splitParents(data.couple?.groomParents);
  const brideParentsList = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const hiddenSections = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const sectionOrder = React.useMemo(
    () => (data.sectionOrder?.length ? data.sectionOrder : CANONICAL_SECTION_ORDER),
    [data.sectionOrder],
  );
  const orderOf = React.useCallback(
    (key: string) => {
      const idx = sectionOrder.indexOf(key);
      return idx === -1 ? 99 : idx;
    },
    [sectionOrder],
  );

  const showLoveStoryFlag =
    (data as TemplateData & { showLoveStory?: boolean }).showLoveStory !== false;
  const isStoryVisible =
    !isFree &&
    !hiddenSections.has("story") &&
    !hiddenSections.has("loveStory") &&
    showLoveStoryFlag;

  const storyMilestones: StoryMilestone[] = React.useMemo(() => {
    const raw = data.story?.filter(
      (item) => item.title?.trim() || item.content?.trim(),
    );
    return raw && raw.length > 0 ? raw : DEFAULT_STORY_MILESTONES;
  }, [data.story]);

  const effectiveWeddingSlug = weddingSlug || data.weddingSlug;
  const dateDot = `${dateParts.day || "20"}.${dateParts.month || "03"}.${dateParts.year || "2027"}`;

  return (
    <div
      ref={rootRef}
      data-template-id="tung-manh-ky-uc"
      className={cn(
        "relative w-full antialiased selection:bg-[#CFA296]/30 selection:text-[#3E332B]",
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
      {/* Lớp vân giấy sổ tay Kozo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-cream-notebook.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.3,
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu Ngày Chung Đôi"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA CUỐN SỔ KRAFT BUỘC DÂY GAI (LẬT BẢN LỀ TRÁI 60FPS)
          ============================================================ */}
      {!coverGone && (
        <div
          key="memory-journal-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-5 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Nền bàn sổ tay kem cũ */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: BG_BASE,
              backgroundImage: `url(${ASSET_BASE}/bg-cream-notebook.webp)`,
              backgroundSize: "420px auto",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          />

          <p
            ref={coverEyebrowRef}
            className="relative z-10 mb-2.5 text-[11px] uppercase tracking-[0.2em]"
            style={{ color: TEXT_SECONDARY, transition: reduce ? "opacity 0.18s ease" : undefined }}
          >
            {coverEyebrow}
          </p>

          {/* Cuốn sổ tay Kraft 2 lớp bản lề trái (0 -> -90deg Front | +90 -> +15deg Inner Flap) */}
          <div
            ref={journalCoverRef}
            className="relative z-10 w-[min(78vw,44dvh)] max-w-[300px]"
            style={{
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.18s ease" : undefined,
              willChange: "transform, opacity",
            }}
          >
            {/* Bóng đổ cuốn sổ khi nhấc khỏi mặt bàn */}
            <div
              ref={bookShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-md bg-[#3E332B]/25 opacity-20 blur-[1px]"
              style={{ willChange: "transform, opacity" }}
            />

            <div className="relative aspect-[548/760] w-full">
              {/* Trang lót Kozo thật bên trong cuốn sổ (chỉ hiện khi mở) */}
              <div
                ref={insidePageRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-[6px] left-[16px] flex flex-col items-center justify-center rounded-r-sm bg-[#FAF6EE] px-5 text-center opacity-0 shadow-inner"
                style={{ willChange: "transform, opacity" }}
              >
                <div
                  className="absolute inset-y-3 left-2 border-l border-dashed"
                  style={{ borderColor: "rgba(138, 117, 98, 0.45)" }}
                />
                <div
                  ref={insideSpineShadowRef}
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(62, 51, 43, 0.24) 0%, transparent 32%)",
                  }}
                />
                <span
                  className="relative z-10 text-xs uppercase tracking-[0.2em]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  Trang 01
                </span>
                <span
                  className="relative z-10 mt-2 text-lg italic"
                  style={{ fontFamily: TITLE_FONT, fontSynthesis: "none", color: TEXT_PRIMARY }}
                >
                  {coupleDisplayName}
                </span>
              </div>

              {/* Pha B: Mặt trong bìa Kraft vân giấy thật lật qua gáy trái (+90deg -> +15deg) */}
              <div
                ref={journalInnerFlapRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute inset-y-[3px] right-full w-[94%] overflow-hidden rounded-l-md border border-[#9A8062]/45 opacity-0 shadow-[-10px_14px_26px_rgba(45,35,25,0.22)]"
                style={{
                  backgroundColor: "#CBB392",
                  backgroundImage: `url(${ASSET_BASE}/bg-cream-notebook.webp)`,
                  backgroundSize: "320px auto",
                  backgroundBlendMode: "multiply",
                  transformOrigin: "right center",
                  WebkitTransformOrigin: "right center",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  willChange: "transform, opacity",
                }}
              >
                {/* Mảnh giấy lót bên trong bìa + đường khâu chỉ gai ngược */}
                <div
                  className="absolute inset-y-4 right-2 w-[16px] opacity-55"
                  style={{
                    backgroundImage: STITCH_TILE_URI,
                    backgroundSize: "16px 46px",
                    backgroundRepeat: "repeat-y",
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(270deg, rgba(62, 51, 43, 0.34) 0%, rgba(250, 246, 238, 0.1) 26%, transparent 58%)",
                  }}
                />
              </div>

              {/* Pha A: Mặt trước cuốn sổ tay Kraft khâu chỉ 3D (0deg -> -90deg) */}
              <div
                ref={journalFrontRef}
                className="relative h-full w-full overflow-hidden rounded-r-xl rounded-l-[3px] border border-[#9A8062]/55"
                style={{
                  backgroundColor: "#CEB797",
                  boxShadow: "0 2px 4px rgba(45,35,25,0.16), 0 16px 32px -8px rgba(45,35,25,0.26)",
                  transformOrigin: "left center",
                  WebkitTransformOrigin: "left center",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "perspective(1400px) rotateY(0deg)",
                  willChange: "transform, opacity",
                }}
              >
                {/* Lớp vân giấy sợi Kraft & phủ sáng tự nhiên */}
                <img
                  src={`${ASSET_BASE}/bg-cream-notebook.webp`}
                  alt="Bìa cuốn sổ tay kỷ niệm"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-multiply"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 65% 25%, rgba(255,248,236,0.28) 0%, rgba(164,137,102,0.18) 100%)",
                  }}
                />

                {/* Gáy sổ nổi 3D bên trái + 4 mũi chỉ khâu chữ X SVG */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-7"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(62,51,43,0.34) 0%, rgba(250,246,238,0.2) 8px, rgba(62,51,43,0.14) 14px, transparent 26px)",
                  }}
                >
                  <div
                    className="h-full w-5 ml-0.5 opacity-90"
                    style={{
                      backgroundImage: STITCH_TILE_URI,
                      backgroundSize: "18px 46px",
                      backgroundRepeat: "repeat-y",
                      backgroundPosition: "center 18px",
                      filter: "drop-shadow(0 1px 1px rgba(45,35,25,0.35))",
                    }}
                  />
                </div>

                {/* Đường viền dập chìm trên bìa Kraft */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-3 left-6 right-3 rounded-r-lg border border-[#7A624B]/22"
                />

                {/* Nhành hoa ép khô lấp ló góc trên phải mặt sổ */}
                <img
                  ref={coverFlowerRef}
                  src={`${ASSET_BASE}/pressed-wildflower-leaf.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute right-2 top-3 z-10 h-16 w-auto rotate-12 object-contain opacity-92"
                  style={{ willChange: "transform" }}
                />

                {/* Khung Polaroid nghiêng dán trực tiếp trên sổ bằng Washi olive */}
                <div className="relative z-20 flex h-full w-full flex-col items-center justify-between pl-9 pr-5 pt-7 pb-5 text-center">
                  <div
                    className="relative w-[70%] bg-[#FAF6EE] p-1.5 pb-4"
                    style={{
                      transform: "rotate(-2.5deg)",
                      boxShadow: PAPER_CONTACT_SHADOW,
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/washi-tape-olive.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-4.5 w-16 -translate-x-1/2 rotate-2 object-contain opacity-92"
                    />
                    <div className="aspect-[4/4.3] w-full overflow-hidden bg-[#E7DEC8]">
                      <img
                        src={heroPhotoUrl}
                        alt={`${groomName} & ${brideName}`}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_20%] saturate-[0.9] contrast-[0.98]"
                      />
                    </div>
                    <span
                      className="mt-1 block text-[10.5px]"
                      style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                    >
                      Tụi mình sắp cưới rồi!
                    </span>
                  </div>

                  {/* Tên cặp đôi in chìm trên bìa sổ */}
                  <div className="w-full px-1">
                    <h2
                      className="font-normal leading-[1.12] tracking-wide"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: TEXT_PRIMARY,
                        fontSize: "clamp(1.22rem, 5.2vw, 1.65rem)",
                      }}
                    >
                      {groomName}{" "}
                      <span className="italic" style={{ color: ACCENT_BRICK }}>
                        &amp;
                      </span>{" "}
                      {brideName}
                    </h2>
                  </div>

                  {/* Mẩu giấy xé nhỏ ghi ngày cưới dán washi đất nung (0 object-fill) */}
                  <div
                    ref={coverStampRef}
                    className="relative px-4 py-1.5"
                    style={{
                      transform: "rotate(2deg)",
                      filter: "drop-shadow(0 3px 6px rgba(45,35,25,0.16))",
                      willChange: "transform",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF6EE]"
                      style={{
                        clipPath: TORN_SLIP_CLIP,
                        WebkitClipPath: TORN_SLIP_CLIP,
                      }}
                    >
                      <img
                        src={`${ASSET_BASE}/torn-letter-paper.webp`}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover opacity-30"
                      />
                    </span>
                    <img
                      src={`${ASSET_BASE}/washi-tape-terracotta.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none absolute -right-2.5 -top-1.5 z-20 h-3.5 w-10 rotate-12 object-contain opacity-92"
                    />
                    <span
                      className="relative z-10 text-[11px] font-bold tracking-[0.16em]"
                      style={{ fontFamily: MONO_FONT, color: TEXT_PRIMARY }}
                    >
                      {dateDot}
                    </span>
                  </div>
                </div>

                {/* Lớp ánh sáng/bóng đổ động khi dựng bìa tới 90deg */}
                <div
                  ref={frontLightOverlayRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 opacity-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(62, 51, 43, 0.35) 0%, rgba(250, 246, 238, 0.14) 65%, rgba(62, 51, 43, 0.48) 100%)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Nút nhãn giấy xé mở cuốn sổ (0 object-fill) */}
          <button
            ref={coverCtaRef}
            type="button"
            data-cover-open="true"
            onClick={handleOpenCover}
            disabled={isOpening}
            className="relative z-20 mt-3.5 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-2.5 px-5 py-2 transition-transform hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
            style={{
              opacity: isOpening && reduce ? 0 : 1,
              filter: "drop-shadow(0 5px 10px rgba(45, 35, 25, 0.16))",
              transition: reduce ? "opacity 0.18s ease" : undefined,
              willChange: "transform, opacity",
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF6EE]"
              style={{
                clipPath: TORN_SLIP_CLIP,
                WebkitClipPath: TORN_SLIP_CLIP,
              }}
            >
              <img
                src={`${ASSET_BASE}/torn-letter-paper.webp`}
                alt=""
                className="h-full w-full object-cover opacity-30"
              />
            </span>
            <span className="relative z-10 inline-flex items-center gap-2">
              <MemoryTapBeacon active={!isOpening} />
              <span
                className="text-xs font-medium tracking-[0.08em]"
                style={{ color: TEXT_PRIMARY }}
              >
                Mở cuốn sổ kỷ niệm
              </span>
            </span>
          </button>
        </div>
      )}

      {/* ============================================================
          10 TRANG SỔ THỦ CÔNG (CANONICAL_SECTION_ORDER + HAND-STITCHED SPINE)
          ============================================================ */}
      <MemoryScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-20 overflow-x-clip pl-9 pr-5 pb-16 sm:gap-24 sm:pl-12 sm:pr-7 sm:pb-20",
            contained ? "pt-12 sm:pt-14" : "pt-10 sm:pt-12",
          )}
        >
          <HandStitchedSpine />

          {/* TRANG 01 — HERO (order: -1): NHẤC ẢNH BẤT ĐỐI XỨNG KIỂU SỔ GHI CHÉP */}
          <section
            style={{ order: -1 }}
            className={cn(
              "flex flex-col items-start text-left",
              !coverGone && !isOpening && "opacity-0 pointer-events-none",
            )}
          >
            <div
              ref={heroZoomRef}
              className="flex w-full flex-col items-start"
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
              <NotebookPageTag pageNum="01" />

              <p
                className="mb-5 text-[11px] uppercase tracking-[0.2em]"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              {/* Cụm Tương Tác Nhấc Ảnh: lệch trái nhẹ đè lên trang thư viết tay bên dưới */}
              <div className="relative w-full max-w-[366px] pb-3">
                {/* Lớp lời nhắn viết tay nằm lệch phải dưới ảnh (ẩn chữ khi chưa nhấc để không ló mép) */}
                <div
                  data-hero-secret-layer="true"
                  className="ml-auto flex aspect-[4/4.8] w-[90%] flex-col items-center justify-center border border-dashed bg-[#FAF6EE] px-5 py-7 text-center"
                  style={{
                    borderColor: BORDER_HAIRLINE,
                    boxShadow: PAPER_CONTACT_SHADOW,
                  }}
                >
                  <div
                    className={cn(
                      "flex flex-col items-center transition-opacity duration-300",
                      heroLifted ? "opacity-100" : "opacity-0",
                    )}
                  >
                    <PostalDateStamp dateDot={dateDot} />

                    <p
                      className="mt-5 text-2xl leading-snug"
                      style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                    >
                      Tụi mình sắp cưới rồi!
                    </p>

                    <p
                      className="mt-3 text-sm italic leading-[1.72]"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: TEXT_PRIMARY,
                      }}
                    >
                      &ldquo;
                      {data.quote ||
                        "Từ những mẩu giấy ghi vội đến tấm ảnh dán chung trang sổ, tụi mình hẹn bạn đến chứng kiến chương mới dịu dàng nhất."}
                      &rdquo;
                    </p>

                    <span
                      className="mt-4 text-xs"
                      style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                    >
                      — {coupleDisplayName} —
                    </span>
                  </div>
                </div>

                {/* Tấm ảnh Hero đặt đè lệch trái, nhấc xoay khi chạm */}
                <m.div
                  ref={heroHintRef}
                  className="pointer-events-none absolute left-0 top-0 z-20 w-[90%]"
                  style={{ aspectRatio: "4 / 4.8" }}
                  animate={heroHintInView ? { rotate: [0, -1.8, 0] } : { rotate: 0 }}
                  transition={{ duration: 1.7, repeat: Infinity, repeatDelay: 2.0, ease: "easeInOut" }}
                >
                  <button
                    type="button"
                    onClick={handleToggleHeroLift}
                    aria-pressed={heroLifted}
                    data-hero-lift-btn="true"
                    className="group pointer-events-auto relative h-full w-full cursor-pointer touch-manipulation bg-[#FAF6EE] p-2.5 pb-6 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
                    style={{
                      boxShadow: PAPER_CONTACT_SHADOW,
                      transformOrigin: "top left",
                      transform: heroLifted
                        ? "translate3d(-8px, -14px, 0) rotate(-9deg) scale3d(0.84, 0.84, 1)"
                        : "translate3d(0px, 0px, 0px) rotate(-1.6deg) scale3d(1, 1, 1)",
                      opacity: heroLifted ? 0.22 : 1,
                      transition: reduce
                        ? "opacity 0.05s"
                        : "transform 0.56s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease",
                    }}
                  >
                    <VintagePhotoCorners size={16} />
                    <img
                      src={`${ASSET_BASE}/washi-tape-olive.webp`}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2.5 left-5 z-30 h-5 w-16 -rotate-6 object-contain opacity-92"
                    />
                    <img
                      src={`${ASSET_BASE}/washi-tape-terracotta.webp`}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2 right-5 z-30 h-5 w-16 rotate-6 object-contain opacity-92"
                    />

                    <div className="aspect-[4/4.8] w-full overflow-hidden bg-[#E7DEC8]">
                      <img
                        src={heroPhotoUrl}
                        alt={`${groomFullName} & ${brideFullName}`}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                      />
                    </div>
                  </button>
                </m.div>

                {/* Nút chạm rõ ràng lệch trái kèm mũi tên nét mực cong */}
                <div className="relative z-30 mt-3 flex justify-start">
                  <button
                    type="button"
                    onClick={handleToggleHeroLift}
                    className="inline-flex min-h-[36px] cursor-pointer touch-manipulation items-center gap-2 rounded-full border bg-[#FAF6EE] px-4 py-1 text-xs transition-colors hover:bg-[#E7DEC8]/60"
                    style={{
                      borderColor: KRAFT_TONE,
                      color: TEXT_PRIMARY,
                      boxShadow: PAPER_CONTACT_SHADOW,
                    }}
                  >
                    {!hasLiftedHeroOnce && !heroLifted && <HandDrawnCurvedArrowSvg />}
                    <span style={{ fontFamily: HAND_FONT, fontSize: "14px" }}>
                      {heroLifted ? "Đặt ảnh về chỗ cũ" : "Chạm nhấc ảnh đọc thư"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Tên cặp đôi đặt lệch trái + dấu bưu điện neo phải (1 dòng gọn không gãy tên) */}
              <div className="mt-5 flex w-full items-end justify-between gap-2">
                <h1
                  className="min-w-0 font-normal leading-[1.16] tracking-wide"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                    fontSize: "clamp(1.42rem, 5.8vw, 2.15rem)",
                  }}
                >
                  <span className="block whitespace-nowrap">{groomFullName}</span>
                  <span className="block whitespace-nowrap">
                    <span
                      className="mr-1.5 inline-block text-xl sm:text-2xl italic"
                      style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                    >
                      &amp;
                    </span>
                    {brideFullName}
                  </span>
                </h1>

                <div className="shrink-0 pb-0.5 text-right">
                  <PostalDateStamp dateDot={dateDot} />
                </div>
              </div>
            </div>
          </section>

          {coverGone && (
            <>
              {/* TRANG 02: GIA ĐÌNH HAI BÊN (Trang sổ đôi 2 cột chia chỉ mảnh + hoa ép khô) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="relative flex flex-col items-start text-left"
                >
                  <MemoryReveal className="w-full">
                    <div className="relative flex w-full flex-col items-start">
                      <NotebookPageTag pageNum="02" />

                      <h2
                        className="mb-6 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div
                        className="relative w-full bg-[#FAF6EE] px-4 py-6 sm:px-6 sm:py-7"
                        style={{
                          boxShadow: PAPER_CONTACT_SHADOW,
                          transform: "rotate(-0.5deg)",
                        }}
                      >
                        <img
                          src={`${ASSET_BASE}/washi-tape-olive.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rotate-1 object-contain opacity-92"
                        />
                        <img
                          src={`${ASSET_BASE}/pressed-wildflower-leaf.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute -bottom-5 -right-3 z-20 h-16 w-auto rotate-12 object-contain opacity-85"
                        />

                        <div className="grid grid-cols-2 gap-3 sm:gap-6">
                          {(isBrideFirst
                            ? [
                              {
                                key: "bride",
                                sideLabel: "Nhà Gái",
                                parents: brideParentsList,
                                fallbackParent: "Ông Bà Nhà Gái",
                                roleLabel: data.couple?.brideTitle || "Cô dâu",
                                personName: brideFullName,
                              },
                              {
                                key: "groom",
                                sideLabel: "Nhà Trai",
                                parents: groomParentsList,
                                fallbackParent: "Ông Bà Nhà Trai",
                                roleLabel: data.couple?.groomTitle || "Chú rể",
                                personName: groomFullName,
                              },
                            ]
                            : [
                              {
                                key: "groom",
                                sideLabel: "Nhà Trai",
                                parents: groomParentsList,
                                fallbackParent: "Ông Bà Nhà Trai",
                                roleLabel: data.couple?.groomTitle || "Chú rể",
                                personName: groomFullName,
                              },
                              {
                                key: "bride",
                                sideLabel: "Nhà Gái",
                                parents: brideParentsList,
                                fallbackParent: "Ông Bà Nhà Gái",
                                roleLabel: data.couple?.brideTitle || "Cô dâu",
                                personName: brideFullName,
                              },
                            ]
                          ).map((side, idx) => (
                            <div
                              key={side.key}
                              className={cn(
                                "flex flex-col items-start text-left",
                                idx === 0 && "border-r border-dashed pr-3 sm:pr-5",
                                idx === 1 && "pl-1 sm:pl-2",
                              )}
                              style={idx === 0 ? { borderColor: BORDER_HAIRLINE } : undefined}
                            >
                              <span
                                className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em]"
                                style={{ color: ACCENT_OLIVE }}
                              >
                                {side.sideLabel}
                              </span>

                              <div
                                className="flex flex-col gap-0.5 text-xs sm:text-sm leading-[1.68]"
                                style={{ color: TEXT_PRIMARY }}
                              >
                                {side.parents.length > 0 ? (
                                  side.parents.map((p, pIdx) => <span key={pIdx}>{p}</span>)
                                ) : (
                                  <span>{side.fallbackParent}</span>
                                )}
                              </div>

                              <div
                                className="my-2.5 h-px w-8"
                                style={{ backgroundColor: BORDER_HAIRLINE }}
                              />

                              <span
                                className="text-[10px] uppercase tracking-[0.16em]"
                                style={{ color: TEXT_SECONDARY }}
                              >
                                {side.roleLabel}
                              </span>
                              <span
                                className="mt-0.5 whitespace-nowrap font-normal"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  fontSynthesis: "none",
                                  color: TEXT_PRIMARY,
                                  fontSize: "clamp(1rem, 4.1vw, 1.32rem)",
                                }}
                              >
                                {side.personName}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 03: THỜI GIAN & ĐỊA ĐIỂM (Phiếu sổ kẻ dòng ngang + ô đóng khung giờ bên trái) */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-start text-left"
                >
                  <MemoryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <NotebookPageTag pageNum="03" />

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

                      <div className="flex w-full flex-col gap-7">
                        {visibleEvents.map((evt, idx) => {
                          const evtStr =
                            evt.startsAt ||
                            data.date ||
                            "2027-03-20T10:00:00+07:00";
                          const evtParts = formatWeddingDateParts(evtStr);
                          const cleanLunar = evt.lunarDate
                            ? formatLunarDateClean(evt.lunarDate)
                            : "";
                          const directionsUrl = getEventDirectionsUrl(evt);

                          return (
                            <div
                              key={evt.id || `event-${idx}`}
                              className="relative flex w-full items-stretch gap-3.5 bg-[#FAF6EE] px-4 py-5 text-left sm:px-5"
                              style={{
                                boxShadow: PAPER_CONTACT_SHADOW,
                                backgroundImage:
                                  "repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(138,117,98,0.14) 27px, rgba(138,117,98,0.14) 28px)",
                                transform: `rotate(${idx % 2 === 0 ? "-0.6deg" : "0.7deg"})`,
                              }}
                            >
                              {idx % 2 === 0 ? (
                                <img
                                  src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-4 right-5 z-20 h-9 w-auto rotate-6 object-contain"
                                />
                              ) : (
                                <img
                                  src={`${ASSET_BASE}/washi-tape-terracotta.webp`}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute -top-2.5 left-6 z-20 h-5 w-16 -rotate-3 object-contain opacity-92"
                                />
                              )}

                              {/* Ô đóng khung mực đỏ gạch ghi giờ & ngày bên trái */}
                              <div
                                className="flex w-[78px] shrink-0 flex-col items-center justify-center border border-dashed bg-[#F5EFE4]/85 px-1.5 py-2 text-center"
                                style={{ borderColor: ACCENT_BRICK }}
                              >
                                <span
                                  className="text-base font-bold tracking-wider"
                                  style={{ fontFamily: MONO_FONT, color: ACCENT_BRICK }}
                                >
                                  {evtParts.time || "10:00"}
                                </span>
                                <span
                                  className="my-1.5 h-px w-8"
                                  style={{ backgroundColor: BORDER_HAIRLINE }}
                                />
                                <span
                                  className="text-[11px] font-bold tracking-wider"
                                  style={{ fontFamily: MONO_FONT, color: TEXT_PRIMARY }}
                                >
                                  {evtParts.day}.{evtParts.month}
                                </span>
                                <span
                                  className="mt-0.5 text-[10px]"
                                  style={{ fontFamily: HAND_FONT, color: TEXT_SECONDARY }}
                                >
                                  {evtParts.weekday}
                                </span>
                              </div>

                              {/* Cột phải: Tiêu đề lễ, địa điểm & chỉ đường */}
                              <div className="min-w-0 flex-1">
                                <h3
                                  className="text-xl font-normal italic leading-snug"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: TEXT_PRIMARY,
                                  }}
                                >
                                  {evt.title || (idx === 0 ? "Lễ Thành Hôn" : `Tiệc Mừng ${idx + 1}`)}
                                </h3>

                                {cleanLunar && (
                                  <p className="mt-0.5 text-xs italic" style={{ color: TEXT_SECONDARY }}>
                                    ({cleanLunar})
                                  </p>
                                )}

                                {evt.venueName && (
                                  <p className="mt-2 text-sm font-medium" style={{ color: TEXT_PRIMARY }}>
                                    {evt.venueName}
                                  </p>
                                )}
                                {evt.venueAddress && (
                                  <p
                                    className="mt-0.5 text-xs sm:text-sm leading-[1.6]"
                                    style={{ color: TEXT_SECONDARY }}
                                  >
                                    {evt.venueAddress}
                                  </p>
                                )}

                                <div className="mt-3">
                                  {directionsUrl && (
                                  <a
                                    href={directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-dashed bg-[#F5EFE4] px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors hover:bg-[#E7DEC8]"
                                    style={{ borderColor: KRAFT_TONE, color: TEXT_PRIMARY }}
                                  >
                                    <MapPin
                                      className="h-3.5 w-3.5"
                                      style={{ color: ACCENT_BRICK }}
                                      aria-hidden="true"
                                    />
                                    <span>Xem bản đồ</span>
                                  </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 04: CHUYỆN CHÚNG MÌNH (Standard+ — Collage 2 lớp so le trái/phải) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-start text-left"
                >
                  <MemoryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <NotebookPageTag pageNum="04" />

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

                      <ScrapbookMemoryStory
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        reducedMotion={reduce}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 05: TRANG PHỤC THAM DỰ (Mẩu giấy màu xé tay, KHÔNG mã hex) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <MemoryReveal className="w-full">
                    <div className="relative flex flex-col items-center px-3 py-4">
                      <NotebookPageTag pageNum="05" />

                      <div className="mb-2 flex items-center gap-2">
                        <DoodleDressIcon />
                        <h2
                          className="text-2xl sm:text-[28px] font-normal italic tracking-wide"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: TEXT_PRIMARY,
                          }}
                        >
                          Trang Phục Tham Dự
                        </h2>
                      </div>

                      {!hasTappedDress && (
                        <p
                          className="mb-5 inline-flex items-center gap-1.5 text-[13px]"
                          style={{ fontFamily: HAND_FONT, color: ACCENT_BRICK }}
                        >
                          <HandDrawnCurvedArrowSvg />
                          <span>Chạm mẩu giấy chọn gam màu</span>
                        </p>
                      )}
                      {hasTappedDress && <div className="mb-4" />}

                      <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          const rot = [-3, 1.5, -1.5, 2.5, -2][idx % 5];
                          return (
                            <button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Mảnh màu trang phục ${idx + 1}`}
                              className="group relative cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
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
                                    ? "drop-shadow(0 8px 14px rgba(62, 51, 43, 0.22))"
                                    : "drop-shadow(0 2px 6px rgba(62, 51, 43, 0.14))",
                                }}
                              >
                                <span
                                  className="block h-11 w-11 sm:h-12 sm:w-12"
                                  style={{
                                    backgroundColor: hex,
                                    clipPath: SWATCH_TORN_CLIPS[idx % SWATCH_TORN_CLIPS.length],
                                    WebkitClipPath: SWATCH_TORN_CLIPS[idx % SWATCH_TORN_CLIPS.length],
                                  }}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 06: LỊCH CƯỚI & ĐẾM NGƯỢC (Tờ lịch kẹp ghim chồng giấy Kraft + 4 con tem thủ công) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-start text-left"
                >
                  <MemoryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <NotebookPageTag pageNum="06" />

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

                      {/* Tờ lịch giấy kem xếp chồng lệch nhẹ lên tờ lót Kraft */}
                      <div className="relative mx-auto w-full max-w-[368px]">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[#E7DEC8]"
                          style={{
                            boxShadow: PAPER_CONTACT_SHADOW,
                            transform: "translate3d(6px, 6px, 0) rotate(1.6deg)",
                          }}
                        />

                        <div
                          className="relative w-full bg-[#FAF6EE] px-4 pt-6 pb-5 text-center"
                          style={{
                            boxShadow: PAPER_CONTACT_SHADOW,
                            transform: "rotate(-0.9deg)",
                          }}
                        >
                          <img
                            src={`${ASSET_BASE}/washi-tape-terracotta.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 -rotate-1 object-contain opacity-92"
                          />
                          <img
                            src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="pointer-events-none absolute -top-4 right-5 z-20 h-8 w-auto rotate-12 object-contain"
                          />

                          <div className="mb-4 flex items-center justify-center gap-3">
                            {eventMonths.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setMonthPageIdx((i) => Math.max(0, i - 1))}
                                disabled={safeMonthIdx === 0}
                                aria-label="Tháng trước"
                                className="flex h-7 w-7 items-center justify-center rounded-full border disabled:opacity-35"
                                style={{ borderColor: BORDER_HAIRLINE }}
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <p
                              className="text-xs font-bold uppercase tracking-[0.2em]"
                              style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                            >
                              Tháng {calendarGrid.monthText} · {calendarGrid.yearText}
                            </p>
                            {eventMonths.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setMonthPageIdx((i) =>
                                    Math.min(eventMonths.length - 1, i + 1),
                                  )
                                }
                                disabled={safeMonthIdx >= eventMonths.length - 1}
                                aria-label="Tháng sau"
                                className="flex h-7 w-7 items-center justify-center rounded-full border disabled:opacity-35"
                                style={{ borderColor: BORDER_HAIRLINE }}
                              >
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div
                            className="grid grid-cols-7 gap-1 border-t pt-3 text-[10px] uppercase tracking-wider"
                            style={{ borderColor: BORDER_HAIRLINE, color: TEXT_SECONDARY }}
                          >
                            <span>T2</span>
                            <span>T3</span>
                            <span>T4</span>
                            <span>T5</span>
                            <span>T6</span>
                            <span>T7</span>
                            <span>CN</span>
                          </div>

                          <div className="mt-2 grid grid-cols-7 gap-1 text-xs sm:text-sm">
                            {calendarGrid.cells.map((cell, idx) => {
                              const hasEvent = cell.day !== null && cell.events.length > 0;
                              const dayKey = `${viewingYm.year}-${viewingYm.month}-${cell.day}`;
                              const isHearted = heartCalKey === dayKey;

                              return (
                                <div key={idx} className="flex h-11 items-center justify-center">
                                  {cell.day !== null &&
                                    (hasEvent ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          cell.day !== null &&
                                          handleHeartCalendarDay(cell.day, cell.events)
                                        }
                                        aria-pressed={isHearted}
                                        aria-label={`Vẽ trái tim lưu ngày cưới ${cell.day}`}
                                        className="relative flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
                                        style={{
                                          backgroundColor: isHearted
                                            ? "#FAF6EE"
                                            : cell.isPrimary
                                              ? BEIGE_LIGHT
                                              : "transparent",
                                          borderWidth: isHearted ? "0px" : "1px",
                                          borderStyle: "dashed",
                                          borderColor: ACCENT_BRICK,
                                          color: TEXT_PRIMARY,
                                        }}
                                      >
                                        <PencilHeartMark
                                          active={isHearted}
                                          reducedMotion={reduce}
                                        />
                                        <span className="relative z-10 font-semibold">
                                          {cell.day}
                                        </span>
                                        {!heartCalKey && cell.isPrimary && (
                                          <m.span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                            style={{ borderColor: ACCENT_BRICK }}
                                            animate={reduce ? undefined : { opacity: [0.35, 0.9, 0.35] }}
                                            transition={reduce ? undefined : { duration: 2.0, repeat: Infinity, ease: "easeInOut" }}
                                          />
                                        )}
                                      </button>
                                    ) : (
                                      <span style={{ color: TEXT_PRIMARY }}>{cell.day}</span>
                                    ))}
                                </div>
                              );
                            })}
                          </div>

                          <div
                            className="mt-3 flex flex-col items-center gap-1 border-t pt-3"
                            style={{ borderColor: BORDER_HAIRLINE }}
                          >
                            <span
                              className="text-xs"
                              style={{
                                fontFamily: HAND_FONT,
                                color: heartCalKey ? ACCENT_BRICK : TEXT_SECONDARY,
                              }}
                            >
                              {heartCalKey
                                ? "Đã vẽ trái tim giữ kỷ niệm ngày chung đôi"
                                : "Chạm vào ngày cưới để tự vẽ trái tim kỷ niệm"}
                            </span>

                            {activeDayEvents.map((evt, eIdx) => {
                              const ep = formatWeddingDateParts(evt.startsAt || eventDateStr);
                              return (
                                <p
                                  key={evt.id || eIdx}
                                  className="text-xs"
                                  style={{ color: TEXT_SECONDARY }}
                                >
                                  <span className="font-medium" style={{ color: TEXT_PRIMARY }}>
                                    {evt.title || "Lễ Thành Hôn"}
                                  </span>{" "}
                                  · {ep.time} · {evt.venueName}
                                </p>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* 4 con tem / ô ghi chú đếm ngược thủ công (khác hoàn toàn thanh K-Minimalist) */}
                      {countdown.finished ? (
                        <p
                          className="mx-auto mt-7 text-2xl"
                          style={{ fontFamily: CHARM_FONT, fontSynthesis: "none", color: ACCENT_BRICK }}
                        >
                          Hành trình mới đã bắt đầu
                        </p>
                      ) : (
                        <div className="mx-auto mt-7 grid w-full max-w-[348px] grid-cols-4 gap-2.5">
                          {[
                            { label: "Ngày", val: padCountdownUnit(countdown.days), rot: "-1.5deg" },
                            { label: "Giờ", val: padCountdownUnit(countdown.hours), rot: "1.2deg" },
                            { label: "Phút", val: padCountdownUnit(countdown.minutes), rot: "-1deg" },
                            { label: "Giây", val: padCountdownUnit(countdown.seconds), rot: "1.5deg" },
                          ].map((item, idx) => (
                            <div
                              key={idx}
                              className="flex flex-col items-center justify-center border border-dashed bg-[#FAF6EE] px-1 py-2.5 text-center"
                              style={{
                                borderColor: "rgba(184, 107, 94, 0.45)",
                                boxShadow: PAPER_CONTACT_SHADOW,
                                transform: `rotate(${item.rot})`,
                              }}
                            >
                              <span
                                className="text-xl sm:text-2xl font-normal leading-none"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  fontSynthesis: "none",
                                  color: TEXT_PRIMARY,
                                }}
                              >
                                {item.val}
                              </span>
                              <span
                                className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
                                style={{ fontFamily: BODY_FONT, color: ACCENT_BRICK }}
                              >
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <a
                        href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                          `Lễ Cưới ${groomName} & ${brideName}`,
                        )}&dates=${buildGoogleCalendarDates(eventDateStr)}&details=${encodeURIComponent(
                          `Trân trọng kính mời tham dự lễ cưới của ${groomName} & ${brideName}`,
                        )}&location=${encodeURIComponent(targetEvent?.venueAddress || "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mx-auto mt-6 inline-flex min-h-[40px] items-center gap-2 border border-dashed bg-[#FAF6EE] px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#E7DEC8]"
                        style={{
                          borderColor: KRAFT_TONE,
                          color: TEXT_PRIMARY,
                          boxShadow: PAPER_CONTACT_SHADOW,
                        }}
                      >
                        <Calendar
                          className="h-3.5 w-3.5"
                          style={{ color: ACCENT_BRICK }}
                          aria-hidden="true"
                        />
                        <span>Lưu Vào Lịch</span>
                      </a>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 07: PHONG BÌ QUÀ HANDMADE (3 trạng thái, cố định tâm, 0 giật) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <MemoryReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <NotebookPageTag pageNum="07" />

                      <h2
                        className="mb-4 text-2xl sm:text-[30px] font-normal italic tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Phong Bì Mừng Cưới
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
                        aria-label="Mở phong bì mừng cưới"
                        className="relative my-2 flex h-48 w-48 cursor-pointer touch-manipulation items-center justify-center transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Phong bì quà handmade"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                        {giftStage === "normal" && !giftModalOpen && !hasTappedGift && (
                          <m.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-4 rounded-full border border-dashed"
                            style={{ borderColor: KRAFT_TONE }}
                            animate={reduce ? undefined : { opacity: [0.25, 0.72, 0.25], scale: [0.98, 1.03, 0.98] }}
                            transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-3 inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center border border-dashed bg-[#FAF6EE] px-6 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#E7DEC8] disabled:opacity-75"
                        style={{ borderColor: KRAFT_TONE, color: TEXT_PRIMARY }}
                      >
                        <span>
                          {hasTappedGift ? "Mở Phong Bì Mừng Cưới" : "Chạm Mở Phong Bì Mừng Cưới"}
                        </span>
                      </button>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 08: XÁC NHẬN THAM DỰ (RSVP — Mẩu giấy ghim đồng) */}
              {!hiddenSections.has("rsvp") && (
                <section style={{ order: orderOf("rsvp") }} className="relative pt-4">
                  <div className="mb-2 text-center">
                    <NotebookPageTag pageNum="08" />
                  </div>
                  <div className="relative">
                    <img
                      src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute -top-5 left-1/2 z-20 h-10 w-auto -translate-x-1/2 rotate-3 object-contain"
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
                        wrap: "bg-transparent text-[#3E332B]",
                        eyebrow: "text-[#8D977C]",
                        heading:
                          "font-normal italic tracking-wide text-[#3E332B] [font-synthesis:none]",
                        subtext: "text-[#6E5D50]",
                        card: "bg-[#FAF6EE] border border-dashed border-[#D5C1A5] text-[#3E332B] shadow-[0_8px_22px_rgba(62,51,43,0.07)]",
                        input:
                          "rounded-none border-0 border-b border-[#D5C1A5] bg-transparent px-0 text-[#3E332B] placeholder:text-[#6E5D50]/65 focus:border-[#B86B5E] focus:ring-0",
                        primaryBtn:
                          "bg-[#B86B5E] border-[#B86B5E] text-[#FAF6EE] hover:bg-[#9E594D] font-medium",
                        outlineBtn:
                          "border-[#D5C1A5] bg-[#F5EFE4] text-[#3E332B] hover:bg-[#E7DEC8]",
                        alert: "border-[#D5C1A5] bg-[#FAF6EE] text-[#3E332B]",
                        badge: "border-[#D5C1A5] bg-[#FAF6EE] text-[#B86B5E]",
                        optionBg: "#FAF6EE",
                        optionColor: "#3E332B",
                      }}
                    />
                  </div>
                </section>
              )}

              {/* TRANG 09: ALBUM ẢNH CƯỚI (Collage 2 cột so le bất đối xứng) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-start text-left"
                >
                  <MemoryReveal className="w-full">
                    <div className="flex w-full flex-col items-start">
                      <NotebookPageTag pageNum="09" />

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
                          style={{ fontFamily: HAND_FONT, color: ACCENT_BRICK }}
                        >
                          Chạm ảnh xem lớn
                        </p>
                      ) : (
                        <div className="mb-5" />
                      )}

                      <div className="flex w-full flex-col gap-8">
                        {/* Cụm ảnh đầu trang: ảnh nghiêng trái + nhãn viết tay đè góc dưới phải */}
                        <div className="relative w-full">
                          <button
                            type="button"
                            onClick={() => openAlbumLightbox(0)}
                            aria-label="Phóng to ảnh cưới 1"
                            className="group relative mr-auto block w-[86%] max-w-[330px] cursor-pointer bg-[#FAF6EE] p-2.5 pb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]"
                            style={{
                              boxShadow: PAPER_CONTACT_SHADOW,
                              transform: "rotate(-1.6deg)",
                            }}
                          >
                            <VintagePhotoCorners size={16} />
                            <img
                              src={`${ASSET_BASE}/washi-tape-terracotta.webp`}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="pointer-events-none absolute -top-2.5 right-6 z-20 h-5 w-16 rotate-6 object-contain opacity-92"
                            />
                            <div className="aspect-[4/4.6] w-full overflow-hidden bg-[#E7DEC8]">
                              <img
                                src={albumPhotos[0].url}
                                alt="Ảnh cưới 01"
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            </div>
                          </button>

                          {/* Mẩu giấy chú thích đè góc dưới phải nối bằng băng keo olive */}
                          <div
                            className="relative z-20 -mt-5 ml-auto w-[74%] max-w-[250px] px-4 py-2.5 text-right"
                            style={{
                              transform: "rotate(1.4deg)",
                              filter: "drop-shadow(0 5px 12px rgba(45,35,25,0.14))",
                            }}
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAF6EE]"
                              style={{
                                clipPath: TORN_SLIP_CLIP,
                                WebkitClipPath: TORN_SLIP_CLIP,
                              }}
                            >
                              <img
                                src={`${ASSET_BASE}/torn-letter-paper.webp`}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover opacity-28"
                              />
                            </span>
                            <img
                              src={`${ASSET_BASE}/washi-tape-olive.webp`}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="pointer-events-none absolute -left-2 -top-2 z-20 h-4 w-12 -rotate-12 object-contain opacity-92"
                            />
                            <span
                              className="relative z-10 block text-sm"
                              style={{ fontFamily: HAND_FONT, color: TEXT_PRIMARY }}
                            >
                              Khoảnh khắc đầu tiên — {dateDot}
                            </span>
                          </div>
                        </div>

                        {/* Các ảnh tiếp theo xếp 2 cột lệch tầng (so le trên-dưới) */}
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
                                    "group relative cursor-pointer bg-[#FAF6EE] p-2 pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B86B5E]",
                                    !isEven && "mt-7",
                                  )}
                                  style={{
                                    boxShadow: PAPER_CONTACT_SHADOW,
                                    transform: `rotate(${isEven ? "-1.8deg" : "2.1deg"})`,
                                  }}
                                >
                                  {isEven && idx === 0 && (
                                    <img
                                      src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="pointer-events-none absolute -top-3.5 left-1/2 z-20 h-7 w-auto -translate-x-1/2 object-contain"
                                    />
                                  )}
                                  {!isEven && idx === 1 && (
                                    <img
                                      src={`${ASSET_BASE}/washi-tape-olive.webp`}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="pointer-events-none absolute -top-2 right-2 z-20 h-4 w-12 rotate-6 object-contain opacity-90"
                                    />
                                  )}
                                  <div
                                    className={cn(
                                      "w-full overflow-hidden bg-[#E7DEC8]",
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
                                    className="mt-1.5 block text-center text-xs"
                                    style={{ fontFamily: MONO_FONT, color: TEXT_SECONDARY }}
                                  >
                                    {String(gIdx + 1).padStart(2, "0")}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </MemoryReveal>
                </section>
              )}

              {/* TRANG 10: ALBUM QR (Nền trắng sạch tương phản cao kẹp ghim đồng) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{ order: orderOf("albumQr") }}
                    className="relative flex flex-col items-center"
                  >
                    <NotebookPageTag pageNum="10" />
                    <div
                      className="relative mt-2 w-full max-w-[420px] bg-white pt-4 shadow-[0_8px_22px_rgba(62,51,43,0.08)]"
                      style={{ transform: "rotate(0.6deg)" }}
                    >
                      <img
                        src={`${ASSET_BASE}/brass-pushpin-clip.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute -top-4 left-1/2 z-20 h-9 w-auto -translate-x-1/2 object-contain"
                      />
                      <GuestAlbumQr
                        slug={effectiveWeddingSlug}
                        accentColor={ACCENT_BRICK}
                        textColor={TEXT_PRIMARY}
                        mutedColor={TEXT_SECONDARY}
                      />
                    </div>
                  </section>
                )}

              {/* FOOTER (order: 999) — Hoa ép khô & lời kết mộc mạc */}
              <footer
                style={{ order: 999, borderColor: BORDER_HAIRLINE }}
                className="flex flex-col items-center border-t border-dashed pt-8 pb-6 text-center"
              >
                <img
                  src={`${ASSET_BASE}/pressed-wildflower-leaf.webp`}
                  alt="Nhành hoa ép khô kỷ niệm"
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
                  className="max-w-[350px] text-sm leading-[1.7]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {data.ui?.thankYouBody ||
                    "Cảm ơn bạn đã ghé thăm trang sổ nhỏ và chúc phúc cho ngày chung đôi của tụi mình."}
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
      </MemoryScrollContext.Provider>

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

export default TungManhKyUcTemplate;
