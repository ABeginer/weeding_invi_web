"use client";

import * as React from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  RotateCcw,
} from "lucide-react";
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
   BẢNG MÀU & FONT CHÍNH THỨC: MỘT NGÀY TRONG TRẺO (Botanical Letterpress)
   - Nền chính giấy bông xanh sương rất nhạt: #F4F6F1 phủ bg-cotton-paper.webp (0.22)
   - Giấy phụ / Dải lụa: #E9EDE3
   - Champagne dịu: #BFC6B2
   - Olive dập nổi: #6F7A65 | Mực phụ: #596252 | Mực rêu đậm: #3A4035
   ============================================================ */

const BG_BASE = "#F4F6F1";
const BG_MILK = "#E9EDE3";
const ACCENT_CHAMPAGNE = "#BFC6B2";
const ACCENT_OLIVE = "#6F7A65";
const TEXT_SECONDARY = "#596252";
const TEXT_PRIMARY = "#3A4035";
const BORDER_HAIRLINE = "rgba(111, 122, 101, 0.28)";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const EASE_STATIONERY = [0.22, 1, 0.36, 1] as const;
const COVER_FINISH_MS = 1380;
const ASSET_BASE = "/templates/mot-ngay-trong-treo";

const DEFAULT_DRESS_COLORS = [
  "#F4F6F1",
  "#E9EDE3",
  "#C9B99F",
  "#87927D",
  "#3A4035",
];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2022",
    title: "Ngày đầu gặp gỡ",
    content:
      "Buổi sáng nhẹ gió dưới tán cây xanh, nụ cười đầu tiên khiến cả ngày bỗng dưng trong trẻo lạ thường.",
  },
  {
    year: "2024",
    title: "Những ngày bên nhau",
    content:
      "Tích góp từng bức ảnh photobooth nhỏ, từng tấm bưu thiếp viết vội nhưng chứa trọn vẹn chân thành.",
  },
  {
    year: "2027",
    title: "Lời hẹn trăm năm",
    content:
      "Cùng nhau mở trang thư mới dưới ánh nắng dịu, hân hạnh mời bạn đến chung vui trong ngày đáng nhớ.",
  },
];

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
  const parsedMs = Date.parse(eventDateStr);
  if (!Number.isNaN(parsedMs)) {
    const startUtc = formatGCalUtc(parsedMs);
    const endUtc = formatGCalUtc(parsedMs + 4 * 3600 * 1000);
    return `${startUtc}/${endUtc}`;
  }
  const dateDigits = eventDateStr.replace(/-|:|\./g, "").slice(0, 8);
  const fallbackDay = /^\d{8}$/.test(dateDigits) ? dateDigits : "20270320";
  return `${fallbackDay}T030000Z/${fallbackDay}T070000Z`;
}

/* ============================================================
   SCROLL REVEAL 1/3 MÀN HÌNH (CHỐNG LỒNG 2 LỚP REVEAL)
   ============================================================ */

interface ClearDayScrollContextValue {
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}

const ClearDayScrollContext = React.createContext<ClearDayScrollContextValue>({
  scrollRootRef: { current: null },
  contained: false,
});

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = el?.parentElement ?? null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = (el?.ownerDocument.defaultView ?? window).getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function ClearDayReveal({
  children,
  className,
  delay = 0,
  distance = 12,
  duration = 0.72,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(ClearDayScrollContext);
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
          reduce ? { duration: 0.01 } : { duration, delay, ease: EASE_STATIONERY }
        }
        style={shown ? undefined : { willChange: "transform, opacity" }}
      >
        {children}
      </m.div>
    </div>
  );
}

/* ============================================================
   ĐÈN BÁO CHẠM TINH TẾ (ClearDayTapBeacon)
   - Gợn sóng olive dịu nhẹ chuẩn K-Minimalist, 0% CPU ngoài màn hình,
     tự tắt ngay sau khi khách tương tác.
   ============================================================ */

function useClearDayInViewGate<T extends HTMLElement>(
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

function ClearDayTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [ref, inView] = useClearDayInViewGate<HTMLSpanElement>(active && !reduce);

  if (!active) return null;

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none inline-flex items-center gap-2 select-none", className)}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        {!reduce && inView && (
          <m.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: ACCENT_OLIVE }}
            initial={{ scale: 1, opacity: 0.68 }}
            animate={{ scale: [1, 2.5, 2.5], opacity: [0.68, 0, 0] }}
            transition={{
              duration: 1.9,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full ring-2 ring-[#F8F7F2]/90"
          style={{ backgroundColor: ACCENT_OLIVE }}
        />
      </span>
      {label && (
        <span
          className="text-[11px] italic tracking-[0.06em]"
          style={{ fontFamily: TITLE_FONT, color: ACCENT_OLIVE }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   BƯU THIẾP THƯ TAY 2 MẶT LẬT 3D ("CHUYỆN CHÚNG MÌNH" — STANDARD)
   - Tuân thủ WebKit §2.6: đủ prefix -webkit-, z-10 + translateZ(1px) mặt trước,
     pointer-events-none trên mặt đang khuất để không chặn nút chạm.
   ============================================================ */

function StationeryPostcardDeck({
  milestones,
  albumPhotos,
  fallbackPhotoUrl,
  coupleShortName,
  stampDateText,
  reducedMotion,
  sfxMuted,
}: {
  milestones: StoryMilestone[];
  albumPhotos: TemplatePhotoItem[];
  fallbackPhotoUrl: string;
  coupleShortName: string;
  stampDateText: string;
  reducedMotion: boolean;
  sfxMuted: boolean;
}) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [hasFlippedOnce, setHasFlippedOnce] = React.useState(false);
  const [isSwapping, setIsSwapping] = React.useState(false);
  const swapTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);

  const total = milestones.length;
  const safeActive = total > 0 ? Math.min(activeIdx, total - 1) : 0;
  const [deckHintRef, deckInView] = useClearDayInViewGate<HTMLDivElement>(
    !hasFlippedOnce && !isFlipped && !reducedMotion,
  );

  React.useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    };
  }, []);

  const switchCard = React.useCallback(
    (nextIdx: number) => {
      if (isSwapping || total <= 1) return;
      playInteractionSfx("card-flip", { muted: sfxMuted });

      const resolved = (nextIdx + total) % total;
      if (reducedMotion) {
        setIsFlipped(false);
        setActiveIdx(resolved);
        return;
      }

      setIsSwapping(true);
      setIsFlipped(false);
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      swapTimerRef.current = setTimeout(() => {
        setActiveIdx(resolved);
        setIsSwapping(false);
        swapTimerRef.current = null;
      }, 210);
    },
    [isSwapping, reducedMotion, sfxMuted, total],
  );

  const handleToggleFlip = React.useCallback(() => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasFlippedOnce(true);
    setIsFlipped((prev) => !prev);
  }, [sfxMuted]);

  if (total === 0) return null;

  const current = milestones[safeActive];
  const chapterCode = String(safeActive + 1).padStart(2, "0");
  const photoUrl =
    current.imageUrl?.trim() ||
    (albumPhotos.length > 0
      ? albumPhotos[safeActive % albumPhotos.length].url
      : fallbackPhotoUrl);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Khung perspective cho bưu thiếp 2 mặt tỷ lệ ngang gọn chuẩn Postcard */}
      <div
        ref={deckHintRef}
        className="relative w-full max-w-[388px]"
        style={{
          perspective: "1200px",
          WebkitPerspective: "1200px",
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          touchStartRef.current = null;
          const t = e.changedTouches[0];
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            e.stopPropagation();
            switchCard(dx < 0 ? safeActive + 1 : safeActive - 1);
          }
        }}
      >
        <div
          className="w-full transition-[transform,opacity] duration-200 ease-out"
          style={{
            transform: isSwapping
              ? "translate3d(-16px, 0px, 0px) scale3d(0.97, 0.97, 1)"
              : "translate3d(0px, 0px, 0px) scale3d(1, 1, 1)",
            opacity: isSwapping ? 0.28 : 1,
            transformStyle: "preserve-3d",
            WebkitTransformStyle: "preserve-3d",
          }}
        >
          <m.div
            style={{
              transformStyle: "preserve-3d",
              WebkitTransformStyle: "preserve-3d",
            }}
            animate={deckInView ? { rotateY: [0, -7, 0] } : { rotateY: 0 }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              repeatDelay: 2.2,
              ease: "easeInOut",
            }}
          >
          <div
            className="relative w-full"
            style={{
              transformStyle: "preserve-3d",
              WebkitTransformStyle: "preserve-3d",
              transitionProperty: "transform",
              transitionDuration: reducedMotion ? "0.01ms" : "0.62s",
              transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* MẶT TRƯỚC: Ảnh Postcard 5:4 + Băng giấy xé torn-paper-scrap */}
            <div
              className={cn(
                "relative w-full rounded-[2px] bg-white p-3.5 sm:p-4 shadow-[0_14px_34px_rgba(38,37,34,0.07)]",
                isFlipped ? "pointer-events-none" : "pointer-events-auto",
              )}
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(0deg) translateZ(2px)",
                zIndex: isFlipped ? 0 : 10,
                opacity: isFlipped ? 0 : 1,
                transition: reducedMotion ? "opacity 0.01ms" : "opacity 0.09s ease 0.24s",
              }}
            >
              <div
                className="aspect-[5/4] w-full"
                style={{ backgroundColor: BG_MILK }}
              >
                <img
                  src={photoUrl}
                  alt={current.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                />
              </div>

              {/* Mảnh giấy xé cotton lót tiêu đề chương */}
              <div className="relative mt-2.5 px-4 py-2.5 text-left">
                <img
                  src={`${ASSET_BASE}/torn-paper-scrap.webp`}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-85"
                />
                <div className="relative z-10 flex items-baseline justify-between gap-2">
                  <span
                    className="text-2xl sm:text-3xl leading-none font-normal italic"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: ACCENT_OLIVE,
                    }}
                  >
                    {chapterCode}
                  </span>
                  {current.year && (
                    <span
                      className="text-xs tracking-[0.2em]"
                      style={{ color: TEXT_SECONDARY }}
                    >
                      {current.year}
                    </span>
                  )}
                </div>
                <h3
                  className="relative z-10 mt-1 text-xl font-normal leading-snug"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                  }}
                >
                  {current.title}
                </h3>
              </div>

              <div className="mt-2.5 flex items-center justify-between px-1">
                <span
                  className="text-[11px] tracking-[0.16em]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {chapterCode} / {String(total).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={handleToggleFlip}
                  data-postcard-flip="front"
                  className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border bg-[#E9EDE3] px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-[#DDE3D5]"
                  style={{
                    borderColor: BORDER_HAIRLINE,
                    color: TEXT_PRIMARY,
                  }}
                >
                  <RotateCcw className="h-3 w-3" style={{ color: ACCENT_OLIVE }} aria-hidden="true" />
                  <span>Chạm lật mặt sau đọc thư tay</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              {!hasFlippedOnce && !isFlipped && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 h-5 w-5"
                  style={{
                    background:
                      "linear-gradient(135deg, transparent 48%, rgba(111, 122, 101, 0.22) 50%, #DDE3D5 100%)",
                  }}
                />
              )}
            </div>

            {/* MẶT SAU CHUẨN POSTCARD: Tem thư linh lan + Dấu đóng bưu điện + Thư tay cân bố cục */}
            <div
              className={cn(
                "absolute inset-0 flex flex-col justify-between rounded-[2px] p-5 text-left shadow-[0_14px_34px_rgba(38,37,34,0.08)]",
                isFlipped ? "pointer-events-auto" : "pointer-events-none",
              )}
              style={{
                backgroundColor: BG_BASE,
                backgroundImage:
                  "repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(201, 185, 159, 0.2) 27px, rgba(201, 185, 159, 0.2) 28px)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg) translateZ(2px)",
                zIndex: isFlipped ? 10 : 0,
                opacity: isFlipped ? 1 : 0,
                transition: reducedMotion ? "opacity 0.01ms" : "opacity 0.09s ease 0.24s",
              }}
            >
              {/* Đầu bưu thiếp: Tiêu đề chương bên trái + Tem thư linh lan & dấu bưu điện bên phải */}
              <div
                className="flex items-start justify-between gap-3 border-b pb-3"
                style={{ borderColor: BORDER_HAIRLINE }}
              >
                <div className="pt-0.5">
                  <span
                    className="block text-[11px] uppercase tracking-[0.18em]"
                    style={{ color: ACCENT_OLIVE }}
                  >
                    Chương {chapterCode}
                    {current.year ? ` · ${current.year}` : ""}
                  </span>
                  <h3
                    className="mt-1 text-xl sm:text-2xl font-normal italic leading-snug"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {current.title}
                  </h3>
                </div>

                {/* Khung tem thư hoa linh lan + dấu bưu điện ngày cưới */}
                <div className="relative flex shrink-0 items-center pt-0.5 pr-1">
                  {/* Dấu bưu điện hình tròn đè mép trái tem */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative -mr-4 z-10 flex h-11 w-11 -rotate-12 flex-col items-center justify-center rounded-full border border-dashed text-[8px] font-medium tracking-tighter"
                    style={{
                      borderColor: ACCENT_OLIVE,
                      color: ACCENT_OLIVE,
                      backgroundColor: "rgba(248, 247, 242, 0.86)",
                    }}
                  >
                    <span className="leading-none">KỶ NIỆM</span>
                    <span className="mt-0.5 leading-none font-semibold">
                      {stampDateText}
                    </span>
                  </div>

                  {/* Con tem thư */}
                  <div
                    className="relative flex h-14 w-11 items-center justify-center border border-dashed bg-white p-1 shadow-2xs"
                    style={{ borderColor: ACCENT_CHAMPAGNE }}
                  >
                    <img
                      src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Thân thư tay cân đều ở giữa tấm bưu thiếp */}
              <div className="my-auto flex flex-col justify-center py-3">
                <p
                  className="text-sm sm:text-[15px] leading-[1.9]"
                  style={{ color: TEXT_PRIMARY }}
                >
                  &ldquo;{current.content}&rdquo;
                </p>
                <p
                  className="mt-2.5 text-xs italic"
                  style={{ color: ACCENT_OLIVE }}
                >
                  Gửi trọn thương mến đến ngày chung đôi.
                </p>
              </div>

              {/* Chân bưu thiếp: Dấu sáp olive + chữ ký + nút lật về mặt ảnh */}
              <div
                className="flex items-center justify-between gap-2 border-t pt-3"
                style={{ borderColor: BORDER_HAIRLINE }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={`${ASSET_BASE}/olive-wax-seal.webp`}
                    alt=""
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 object-contain opacity-95"
                  />
                  <span
                    className="whitespace-nowrap text-sm sm:text-base italic"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_SECONDARY,
                    }}
                  >
                    {coupleShortName}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleToggleFlip}
                  data-postcard-flip="back"
                  className="inline-flex min-h-[36px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border bg-white px-3.5 py-1 text-xs font-medium transition-colors hover:bg-[#EFEBE2]"
                  style={{
                    borderColor: ACCENT_OLIVE,
                    color: TEXT_PRIMARY,
                  }}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Quay lại mặt ảnh</span>
                </button>
              </div>
            </div>
          </div>
          </m.div>
        </div>
      </div>

      {/* Thanh chọn bưu thiếp 01 · 02 · 03 */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        {milestones.map((_, idx) => {
          const active = idx === safeActive;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => idx !== safeActive && switchCard(idx)}
              aria-label={`Chọn bưu thiếp ${idx + 1}`}
              className="h-8 min-w-[34px] cursor-pointer touch-manipulation rounded-full border px-2.5 text-xs tracking-[0.12em] transition-colors"
              style={{
                borderColor: active ? ACCENT_OLIVE : BORDER_HAIRLINE,
                backgroundColor: active ? ACCENT_OLIVE : "transparent",
                color: active ? BG_BASE : TEXT_SECONDARY,
              }}
            >
              {String(idx + 1).padStart(2, "0")}
            </button>
          );
        })}

        {safeActive < total - 1 ? (
          <button
            type="button"
            onClick={() => switchCard(safeActive + 1)}
            className="inline-flex h-8 cursor-pointer touch-manipulation items-center gap-1 rounded-full border bg-white px-3.5 text-xs font-medium transition-colors hover:bg-[#EFEBE2]"
            style={{
              borderColor: ACCENT_CHAMPAGNE,
              color: TEXT_PRIMARY,
            }}
          >
            <span>Bưu thiếp kế tiếp</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => switchCard(0)}
            className="inline-flex h-8 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border bg-white px-3.5 text-xs font-medium transition-colors hover:bg-[#EFEBE2]"
            style={{
              borderColor: ACCENT_OLIVE,
              color: TEXT_PRIMARY,
            }}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Xem lại từ đầu</span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   DẢI ẢNH 4-CUT KOREAN PHOTOBOOTH FILMSTRIP + LƯỚI 2 CỘT MỞ RỘNG (ALBUM STANDARD)
   ============================================================ */

function KoreanPhotoboothStrip({
  photos,
  dateCaption,
  coupleShortName,
  onSelectPhoto,
}: {
  photos: TemplatePhotoItem[];
  dateCaption: string;
  coupleShortName: string;
  onSelectPhoto: (globalIndex: number) => void;
}) {
  if (photos.length === 0) return null;

  const stripPhotos = photos.slice(0, 4);
  const extraPhotos = photos.slice(4);

  return (
    <div className="flex w-full flex-col items-center">
      {/* Dải phim 4-Cut thật: tỷ lệ hẹp thanh thoát, khung trắng + chữ ký chân dải */}
      <div
        data-photobooth-strip="true"
        className="w-full max-w-[268px] sm:max-w-[282px] rounded-[2px] bg-white px-3 pt-3 pb-4 shadow-[0_14px_34px_rgba(58,64,53,0.08)]"
      >
        <div className="flex flex-col gap-2">
          {stripPhotos.map((photo, idx) => (
            <button
              key={photo.id || idx}
              type="button"
              onClick={() => onSelectPhoto(idx)}
              aria-label={`Xem ảnh cưới khung ${idx + 1}`}
              className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7A65]"
              style={{ backgroundColor: BG_MILK }}
            >
              <img
                src={photo.url}
                alt={`Ảnh cưới ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98] transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span
                className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/88 px-2 py-0.5 text-[10px] tracking-[0.14em]"
                style={{ color: TEXT_SECONDARY }}
              >
                {String(idx + 1).padStart(2, "0")}
              </span>
            </button>
          ))}
        </div>

        {/* Chân dải phim 4-Cut in chữ ký cặp đôi & ngày kỷ niệm */}
        <div
          className="mt-3.5 flex items-center justify-between gap-2 border-t pt-2.5 px-0.5"
          style={{ borderColor: BORDER_HAIRLINE }}
        >
          <span
            className="text-xs italic truncate"
            style={{
              fontFamily: TITLE_FONT,
              fontSynthesis: "none",
              color: TEXT_PRIMARY,
            }}
          >
            {coupleShortName}
          </span>
          <span
            className="shrink-0 text-[11px] tracking-[0.2em]"
            style={{
              fontFamily: TITLE_FONT,
              fontSynthesis: "none",
              color: ACCENT_OLIVE,
            }}
          >
            {dateCaption}
          </span>
        </div>
      </div>

      {/* Các ảnh còn lại (> 4 ảnh) hiển thị dạng lưới 2 cột tối giản */}
      {extraPhotos.length > 0 && (
        <div
          data-photobooth-extra-grid="true"
          className="mt-7 grid w-full grid-cols-2 gap-3.5"
        >
          {extraPhotos.map((photo, idx) => {
            const globalIdx = idx + 4;
            return (
              <button
                key={photo.id || globalIdx}
                type="button"
                onClick={() => onSelectPhoto(globalIdx)}
                aria-label={`Xem ảnh cưới ${globalIdx + 1}`}
                className="group flex w-full cursor-pointer flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7A65]"
              >
                <div
                  className="aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-white p-1.5 shadow-[0_8px_20px_rgba(58,64,53,0.06)]"
                >
                  <div
                    className="h-full w-full overflow-hidden"
                    style={{ backgroundColor: BG_MILK }}
                  >
                    <img
                      src={photo.url}
                      alt={`Ảnh cưới ${globalIdx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98] transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                </div>
                <span
                  className="mt-1.5 px-0.5 text-[10px] tracking-[0.18em]"
                  style={{ color: ACCENT_OLIVE }}
                >
                  {String(globalIdx + 1).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: MỘT NGÀY TRONG TRẺO
   ============================================================ */

export function MotNgayTrongTreoTemplate({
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
  const backdropCoverRef = React.useRef<HTMLDivElement | null>(null);
  const envelopeBodyRef = React.useRef<HTMLDivElement | null>(null);
  const flapFrontRef = React.useRef<HTMLDivElement | null>(null);
  const flapBackRef = React.useRef<HTMLDivElement | null>(null);
  const risingCardRef = React.useRef<HTMLDivElement | null>(null);
  const bowRef = React.useRef<HTMLDivElement | null>(null);
  const sealButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const coverTopEyebrowRef = React.useRef<HTMLParagraphElement | null>(null);
  const coverFooterTextRef = React.useRef<HTMLDivElement | null>(null);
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
    setCoverGone(true);
    setIsOpening(false);
    onOpenedChangeRef.current?.(true);
    if (!contained && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    try {
      window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
    } catch { }
  }, [contained]);

  // Nghi thức bóc phong bì cotton 3 bước (1260ms, 2 pha đơn mặt chuẩn iOS WebKit)
  React.useEffect(() => {
    if (coverGone || !isOpening) {
      coverStartedAtRef.current = null;
      return;
    }
    if (reduce) return;

    const totalMs = COVER_FINISH_MS;
    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const tStart = coverStartedAtRef.current;
    let rafId = 0;

    const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const drawFrame = (nowMs: number) => {
      const elapsed = nowMs - tStart;
      const p = clamp01(elapsed / totalMs);

      // Bước 1 (0–340ms): Nhấn dấu sáp olive -> nhấc tan + Bung dải nơ lụa champagne
      if (sealButtonRef.current) {
        const dip = Math.sin(clamp01(elapsed / 110) * Math.PI);
        const liftT = easeOutCubic(clamp01((elapsed - 90) / 220));
        const scale = 1 - 0.08 * dip + 0.14 * liftT;
        const opacity = 1 - easeOutCubic(clamp01((elapsed - 160) / 160));
        sealButtonRef.current.style.transform = `translate3d(-50%, calc(-50% - ${(8 * liftT).toFixed(1)}px), 0) rotate3d(0,0,1,${(10 * liftT).toFixed(1)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
        sealButtonRef.current.style.opacity = String(opacity.toFixed(3));
      }

      if (bowRef.current) {
        const bowT = easeOutCubic(clamp01((elapsed - 150) / 310));
        const bowScaleX = 1 + 0.18 * bowT;
        const bowDropY = 14 * bowT;
        const bowOp = 1 - bowT;
        bowRef.current.style.transform = `translate3d(0px, ${bowDropY.toFixed(1)}px, 0px) scale3d(${bowScaleX.toFixed(4)}, ${(1 - 0.06 * bowT).toFixed(4)}, 1)`;
        bowRef.current.style.opacity = String(bowOp.toFixed(3));
      }

      if (coverTopEyebrowRef.current) {
        const topOp = 1 - easeOutCubic(clamp01(elapsed / 220));
        coverTopEyebrowRef.current.style.opacity = String(topOp.toFixed(3));
      }

      if (coverFooterTextRef.current) {
        const txtOp = 1 - easeOutCubic(clamp01((elapsed - 120) / 260));
        coverFooterTextRef.current.style.opacity = String(txtOp.toFixed(3));
      }

      // Bước 2 (260–720ms): Lật nắp phong bì 2 pha đơn mặt (0->+90deg rồi -90->0deg)
      const flapFrontT = easeInOutCubic(clamp01((elapsed - 260) / 220));
      const flapBackT = easeOutCubic(clamp01((elapsed - 480) / 240));
      if (flapFrontRef.current) {
        const degFront = 90 * flapFrontT;
        flapFrontRef.current.style.transform = `perspective(900px) rotateX(${degFront.toFixed(2)}deg)`;
        flapFrontRef.current.style.opacity = elapsed >= 480 ? "0" : "1";
      }
      if (flapBackRef.current) {
        const degBack = -90 + 90 * flapBackT;
        flapBackRef.current.style.transform = `perspective(900px) rotateX(${degBack.toFixed(2)}deg)`;
        flapBackRef.current.style.opacity = elapsed >= 475 ? "1" : "0";
      }

      // Bước 3 (460–1380ms): Thẻ ảnh Photobooth trồi từ khe V-pocket và phóng mượt lên khớp khung Hero
      const pullT = easeInOutCubic(clamp01((elapsed - 460) / 620));
      if (risingCardRef.current) {
        const cardY = 22 - 64 * pullT;
        const cardScale = 0.84 + 0.24 * pullT;
        const cardFadeOut = 1 - easeOutCubic(clamp01((elapsed - 1040) / 260));
        const cardOp = clamp01((elapsed - 440) / 140) * cardFadeOut;
        risingCardRef.current.style.transform = `translate3d(0px, ${cardY.toFixed(2)}%, 0px) scale3d(${cardScale.toFixed(4)}, ${cardScale.toFixed(4)}, 1)`;
        risingCardRef.current.style.opacity = String(cardOp.toFixed(3));
      }

      const envDropT = easeInOutCubic(clamp01((elapsed - 820) / 480));
      if (envelopeBodyRef.current) {
        envelopeBodyRef.current.style.transform = `translate3d(0px, ${(48 * envDropT).toFixed(1)}%, 0px) scale3d(${(1 + 0.04 * envDropT).toFixed(4)}, ${(1 + 0.04 * envDropT).toFixed(4)}, 1)`;
        envelopeBodyRef.current.style.opacity = String((1 - envDropT).toFixed(3));
      }

      if (backdropCoverRef.current) {
        const bgFade = 1 - easeOutCubic(clamp01((elapsed - 960) / 420));
        backdropCoverRef.current.style.opacity = String(bgFade.toFixed(3));
      }

      if (heroZoomRef.current) {
        const heroT = easeOutCubic(clamp01((elapsed - 920) / 460));
        const heroScale = 1.03 - 0.03 * heroT;
        heroZoomRef.current.style.opacity = String(heroT.toFixed(3));
        heroZoomRef.current.style.transform = `scale3d(${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}, 1)`;
      }

      if (p < 1) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        finishCoverOpening();
      }
    };

    rafId = requestAnimationFrame(drawFrame);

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

    playCoverSfx("clear-day-stationery", { muted: sfxMuted });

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

  // Trạng thái Hộp Quà 3 bước
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "clear-day-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 700,
    reducedMotionDelayMs: 150,
  });

  const [giftOpeningMid, setGiftOpeningMid] = React.useState(false);
  const [hasOpenedGift, setHasOpenedGift] = React.useState(false);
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

  const handleGiftOpenClick = React.useCallback(() => {
    if (isGiftOpening || giftModalOpen) return;
    setHasOpenedGift(true);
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
      ? `${ASSET_BASE}/gift-box-opening.webp`
      : giftStage === "open" || giftStage === "active"
        ? `${ASSET_BASE}/gift-box-opened.webp`
        : `${ASSET_BASE}/gift-box-closed.webp`;

  // Nhún sáng dấu sáp olive footer khi gửi RSVP thành công
  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

  // Chấm/dải lụa màu Dresscode (KHÔNG in mã màu / tên màu)
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const [hasTappedDress, setHasTappedDress] = React.useState(false);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasTappedDress(true);
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

  // Dữ liệu sự kiện, lịch nhiều tháng & đếm ngược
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

  // Danh sách các tháng (year-month) có lễ để chuyển tháng linh hoạt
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

  // Đóng dấu sáp olive lưu ngày cưới trên lịch (ban đầu chưa đóng — khách tự chạm đóng dấu!)
  const [stampedCalKey, setStampedCalKey] = React.useState<string | null>(null);
  const [stampJustPressed, setStampJustPressed] = React.useState(false);
  const stampPulseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (stampPulseTimerRef.current) clearTimeout(stampPulseTimerRef.current);
    };
  }, []);

  const primaryDayKey = (() => {
    const p = extractHcmYmd(eventDateStr);
    return p ? `${p.year}-${p.month}-${p.day}` : "2027-2-20";
  })();
  const activeStampDayKey = stampedCalKey ?? primaryDayKey;

  const handleStampCalendarDay = (day: number, events: WeddingEvent[]) => {
    if (events.length === 0) return;
    playInteractionSfx("vintage-stamp", { muted: sfxMuted });
    setStampedCalKey(`${viewingYm.year}-${viewingYm.month}-${day}`);
    if (!reduce) {
      setStampJustPressed(true);
      if (stampPulseTimerRef.current) clearTimeout(stampPulseTimerRef.current);
      stampPulseTimerRef.current = setTimeout(() => {
        setStampJustPressed(false);
        stampPulseTimerRef.current = null;
      }, 360);
    }
  };

  const stampedEvents = React.useMemo(() => {
    const [, , dayStr] = activeStampDayKey.split("-");
    const dayNum = Number(dayStr);
    const match = calendarGrid.cells.find((c) => c.day === dayNum)?.events;
    return match && match.length > 0 ? match : visibleEvents.slice(0, 1);
  }, [activeStampDayKey, calendarGrid.cells, visibleEvents]);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);

  const openAlbumLightbox = (idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  };

  const groomName = data.couple?.groomName || "Gia Bảo";
  const brideName = data.couple?.brideName || "Minh Thư";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const coupleDisplayName = `${groomName} & ${brideName}`;
  const coverEyebrow = data.ui?.eyebrow || "Thiệp mời tham dự lễ cưới";
  const heroPhotoUrl = data.photos?.heroUrl || "/photos/2.webp";

  const plan: WeddingPlan = (data.plan as WeddingPlan) || "free";
  const isFree = plan === "free";
  const galleryLimit = plan === "free" ? 5 : plan === "pro" ? 30 : 50;
  const rawAlbum: TemplatePhotoItem[] = data.photos?.gallery || [];
  const albumPhotos = rawAlbum.slice(0, galleryLimit);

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
  const stampDateDot = `${dateParts.day || "20"}.${dateParts.month || "03"}.${dateParts.year || "2027"}`;
  const stampDateSpaced = `${dateParts.day || "20"} · ${dateParts.month || "03"} · ${dateParts.year || "2027"}`;

  return (
    <div
      ref={rootRef}
      data-template-id="mot-ngay-trong-treo"
      className={cn(
        "relative w-full antialiased selection:bg-[#BFC6B2]/30 selection:text-[#3A4035]",
        contained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen overflow-x-hidden",
      )}
      style={{
        backgroundColor: BG_BASE,
        color: TEXT_PRIMARY,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Lớp vân giấy cotton trắng kem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-cotton-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.24,
        }}
      />

      {/* Film grain tĩnh siêu mịn kiểu ảnh phim Hàn 2000s */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu ban trưa"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          R3 — BÌA PHONG BÌ COTTON THẬT: THÁO NƠ, MỞ NẮP 2 PHA & KÉO THẺ PHOTOBOOTH
          ============================================================ */}
      {!coverGone && (
        <div
          key="clear-day-stationery-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-6 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Nền bàn thư tay giấy cotton + nhánh linh lan & vệt nắng nghiêng dịu (0 backdrop-blur) */}
          <div
            ref={backdropCoverRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            style={{
              backgroundColor: BG_BASE,
              backgroundImage: `url(${ASSET_BASE}/bg-cotton-paper.webp)`,
              backgroundSize: "420px auto",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          >
            {/* Vệt nắng sáng ban mai chiếu nghiêng qua mặt bàn */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(128deg, rgba(255,255,255,0.48) 0%, rgba(201,185,159,0.08) 46%, rgba(38,37,34,0.04) 100%)",
              }}
            />
            {/* Nhành linh lan đặt nhẹ ở góc bàn thư tay */}
            <img
              src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
              alt=""
              loading="eager"
              decoding="async"
              className="pointer-events-none absolute -left-5 top-8 h-36 w-auto -rotate-12 object-contain opacity-30"
            />
            <img
              src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
              alt=""
              loading="eager"
              decoding="async"
              className="pointer-events-none absolute -right-4 bottom-8 h-32 w-auto rotate-[164deg] object-contain opacity-25"
            />
          </div>

          {/* Nội dung màn bìa */}
          <div className="relative z-10 flex w-full max-w-[340px] flex-col items-center text-center">
            <p
              ref={coverTopEyebrowRef}
              className="mb-6 text-[11px] uppercase tracking-[0.18em] font-medium"
              style={{
                color: TEXT_SECONDARY,
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "opacity",
              }}
            >
              {coverEyebrow}
            </p>

            {/* Cụm Phong bì cotton + Tấm thư Photobooth trồi lên từ bên trong */}
            <div className="relative w-[88%] max-w-[320px] aspect-[4/3] flex items-center justify-center">
              {/* Thân phong bì cotton + 2 pha nắp lật đơn mặt + Tấm thư Photobooth bên trong */}
              <div
                ref={envelopeBodyRef}
                className="relative h-full w-full"
                style={{
                  transform: "translate3d(0px, 0px, 0px)",
                  opacity: isOpening && reduce ? 0 : 1,
                  transition: reduce ? "opacity 0.16s ease" : undefined,
                  willChange: "transform, opacity",
                }}
              >
                {/* Nắp lót sau (z-10: mở lên phía trên: -90deg -> 0deg, origin-bottom ở bottom-full) */}
                <div
                  ref={flapBackRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-full z-10 h-[56%] overflow-hidden"
                  style={{
                    transformOrigin: "bottom center",
                    WebkitTransformOrigin: "bottom center",
                    transform: "perspective(900px) rotateX(-90deg)",
                    opacity: 0,
                    willChange: "transform, opacity",
                  }}
                >
                  <svg
                    viewBox="0 0 320 135"
                    preserveAspectRatio="none"
                    className="h-full w-full drop-shadow-xs"
                  >
                    <polygon
                      points="0,135 320,135 160,6"
                      fill="#E9EDE3"
                      stroke="rgba(111, 122, 101, 0.42)"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>

                {/* Khoang lót bên trong miệng phong bì khi nắp mở (z-10) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    clipPath: "polygon(0 0, 100% 0, 50% 56%)",
                    WebkitClipPath: "polygon(0 0, 100% 0, 50% 56%)",
                    backgroundColor: "#E1E7D9",
                  }}
                />

                {/* Tấm thẻ Photobooth trồi lên từ lòng phong bì (z-20: nằm giữa lót sau z-10 & túi trước z-30) */}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center">
                  <div
                    ref={risingCardRef}
                    aria-hidden="true"
                    className="w-[74%] border-[5px] border-white bg-white shadow-[0_8px_24px_rgba(58,64,53,0.14)]"
                    style={{
                      transform: "translate3d(0px, 22%, 0px) scale3d(0.86, 0.86, 1)",
                      opacity: 0,
                      willChange: "transform, opacity",
                    }}
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-[#E9EDE3]">
                      <img
                        src={heroPhotoUrl}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                      />
                    </div>
                  </div>
                </div>

                {/* Ảnh phong bì cotton gốc: đóng nguyên vẹn lúc đầu, cắt miệng chữ V khi mở để thẻ trồi lên thật */}
                {!isOpening ? (
                  <img
                    src={`${ASSET_BASE}/envelope-closed.webp`}
                    alt="Phong bì thư mời cưới"
                    loading="eager"
                    decoding="async"
                    className="relative z-20 h-full w-full object-contain drop-shadow-[0_12px_26px_rgba(38,37,34,0.1)]"
                  />
                ) : (
                  <img
                    src={`${ASSET_BASE}/envelope-closed.webp`}
                    alt="Phong bì thư mời cưới"
                    loading="eager"
                    decoding="async"
                    className="relative z-30 h-full w-full object-contain drop-shadow-[0_12px_26px_rgba(38,37,34,0.1)]"
                    style={{
                      clipPath: "polygon(0 2%, 50% 55%, 100% 2%, 100% 100%, 0 100%)",
                      WebkitClipPath: "polygon(0 2%, 50% 55%, 100% 2%, 100% 100%, 0 100%)",
                    }}
                  />
                )}

                {/* Nắp trước đơn mặt phủ đồng bộ lúc khép (z-30, 0deg -> +90deg) */}
                <div
                  ref={flapFrontRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[56%] overflow-hidden"
                  style={{
                    transformOrigin: "top center",
                    WebkitTransformOrigin: "top center",
                    transform: "perspective(900px) rotateX(0deg)",
                    opacity: 1,
                    willChange: "transform, opacity",
                  }}
                >
                  <svg
                    viewBox="0 0 320 135"
                    preserveAspectRatio="none"
                    className="h-full w-full"
                  >
                    <polygon
                      points="4,2 316,2 160,126"
                      fill="rgba(245, 243, 236, 0.94)"
                      stroke="rgba(186, 178, 160, 0.36)"
                      strokeWidth="1"
                    />
                  </svg>
                </div>

                {/* Dải nơ ruy-băng lụa champagne */}
                <div
                  ref={bowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-[30%] z-30 flex justify-center"
                  style={{
                    transform: "translate3d(0px, 0px, 0px) scale3d(1, 1, 1)",
                    opacity: isOpening && reduce ? 0 : 1,
                    willChange: "transform, opacity",
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/silk-ribbon-bow.webp`}
                    alt=""
                    loading="eager"
                    decoding="async"
                    className="h-auto w-[72%] object-contain drop-shadow-sm"
                  />
                </div>

                {/* Con dấu sáp nhành lá olive — nút chạm chính */}
                <button
                  ref={sealButtonRef}
                  type="button"
                  data-cover-open="true"
                  onClick={handleOpenCover}
                  disabled={isOpening}
                  aria-label="Chạm dấu sáp để mở thiệp cưới"
                  className="group absolute left-1/2 top-[49%] z-40 flex h-16 w-16 min-h-[56px] min-w-[56px] cursor-pointer touch-manipulation select-none items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9B99F]"
                  style={{
                    transform: "translate3d(-50%, -50%, 0) scale3d(1, 1, 1)",
                    opacity: isOpening && reduce ? 0 : 1,
                    willChange: "transform, opacity",
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/olive-wax-seal.webp`}
                    alt="Dấu sáp nhành olive mở thiệp"
                    loading="eager"
                    decoding="async"
                    className="h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(38,37,34,0.18)] transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                  />
                  {!isOpening && (
                    <span className="pointer-events-none absolute -right-0.5 -top-0.5">
                      <ClearDayTapBeacon active={!isOpening} />
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Tên cặp đôi + ngày cưới + gợi ý chạm dưới phong bì */}
            <div
              ref={coverFooterTextRef}
              className="mt-7 flex flex-col items-center"
              style={{
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "opacity",
              }}
            >
              <h2
                className="flex flex-col items-center px-2 leading-[1.25] font-normal tracking-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSynthesis: "none",
                  color: TEXT_PRIMARY,
                  fontSize: "clamp(2.25rem, 9.6vw, 2.9rem)",
                }}
              >
                <span className="block">{groomName}</span>
                <span
                  className="my-0.5 block text-[0.58em] leading-none font-normal opacity-85"
                  style={{ color: ACCENT_CHAMPAGNE }}
                >
                  &amp;
                </span>
                <span className="block">{brideName}</span>
              </h2>

              <p
                className="mt-2 text-sm tracking-[0.22em]"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: ACCENT_OLIVE,
                }}
              >
                {dateParts.day || "20"} / {dateParts.month || "03"} /{" "}
                {dateParts.year || "2027"}
              </p>

              {guestName && guestName.trim().length > 0 && (
                <div
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border bg-white/90 px-4 py-1 text-xs"
                  style={{ borderColor: BORDER_HAIRLINE, color: TEXT_SECONDARY }}
                >
                  <span>Thân gửi:</span>
                  <span className="font-medium" style={{ color: TEXT_PRIMARY }}>
                    {guestName}
                  </span>
                </div>
              )}

              <p
                className="mt-4 text-xs tracking-[0.14em]"
                style={{ color: TEXT_SECONDARY }}
              >
                Chạm dấu sáp để mở thiệp
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          R4 — THÂN THIỆP 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER + FOOTER
          ============================================================ */}
      <ClearDayScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-16 px-5 pb-16 sm:gap-20 sm:px-7 sm:pb-20",
            contained ? "pt-14 sm:pt-14" : "pt-10 sm:pt-12",
          )}
        >
          {/* 1. HERO (order: -1) — Ảnh Photobooth 3:4 tinh tế đặt trên nền giấy cotton */}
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
                    : "scale3d(1.04, 1.04, 1)",
                transition: reduce
                  ? "opacity 0.16s ease, transform 0.16s ease"
                  : undefined,
                willChange: coverGone ? undefined : "transform, opacity",
              }}
            >
              <p
                className="mb-6 text-[11px] uppercase tracking-[0.2em] font-medium"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              {/* Khung ảnh in Photobooth viền chân giấy cotton + nhành tulip trắng góc dưới */}
              <div className="relative w-full max-w-[356px]">
                <img
                  src={`${ASSET_BASE}/white-tulip-olive.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -left-6 -bottom-4 z-20 h-24 w-auto -rotate-6 object-contain opacity-90"
                />
                <div className="relative z-10 rounded-[2px] bg-white p-3 pb-5 sm:p-3.5 sm:pb-6 shadow-[0_16px_38px_rgba(38,37,34,0.08)]">
                  <div
                    className="aspect-[3/4] w-full overflow-hidden"
                    style={{ backgroundColor: BG_MILK }}
                  >
                    <img
                      src={heroPhotoUrl}
                      alt={`${groomFullName} & ${brideFullName}`}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%] saturate-[0.92] contrast-[0.98]"
                    />
                  </div>

                  <div className="mt-3.5 flex items-center justify-end gap-2 px-1">
                    <span
                      className="text-xs tracking-[0.22em]"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: ACCENT_OLIVE,
                      }}
                    >
                      {dateParts.year || "2027"}.{dateParts.month || "03"}.
                      {dateParts.day || "20"}
                    </span>
                    <img
                      src={`${ASSET_BASE}/olive-wax-seal.webp`}
                      alt=""
                      aria-hidden="true"
                      className="h-6 w-6 object-contain opacity-90"
                    />
                  </div>
                </div>
              </div>

              <h1
                className="mt-8 px-2 text-[40px] sm:text-[48px] leading-[1.25] font-normal tracking-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSynthesis: "none",
                  color: TEXT_PRIMARY,
                }}
              >
                <span className="block">{groomFullName}</span>
                <span
                  className="my-0.5 block text-[0.58em] leading-none font-normal opacity-85"
                  style={{ color: ACCENT_CHAMPAGNE }}
                >
                  &amp;
                </span>
                <span className="block">{brideFullName}</span>
              </h1>

              <p
                className="mt-3 text-sm sm:text-base tracking-[0.22em]"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: ACCENT_OLIVE,
                }}
              >
                {dateParts.day || "20"} / {dateParts.month || "03"} /{" "}
                {dateParts.year || "2027"}
              </p>

              {data.quote && (
                <p
                  className="mt-4 max-w-[376px] text-sm italic leading-[1.65]"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_SECONDARY,
                  }}
                >
                  &ldquo;{data.quote}&rdquo;
                </p>
              )}

              <div
                className="mt-6 h-[1px] w-14"
                style={{ backgroundColor: ACCENT_CHAMPAGNE }}
                aria-hidden="true"
              />
            </div>
          </section>

          {coverGone && (
            <>
              {/* 2. GIA ĐÌNH HAI BÊN (family) — 1 cột thoáng trên mobile, hoa linh lan */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <img
                        src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="mb-3 h-20 w-[62px] object-contain opacity-95"
                      />

                      <h2
                        className="text-[26px] sm:text-[30px] font-normal italic tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div className="grid w-full max-w-[460px] grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 relative">
                        <div
                          aria-hidden="true"
                          className="hidden sm:block absolute left-1/2 top-4 bottom-4 w-px -translate-x-1/2"
                          style={{ backgroundColor: BORDER_HAIRLINE }}
                        />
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
                        ).map((side, sideIdx) => (
                          <div
                            key={side.key}
                            className={cn(
                              "flex flex-col items-center py-3 px-2 text-center",
                              sideIdx === 1 && "border-t pt-6 sm:border-t-0 sm:pt-3",
                            )}
                            style={{ borderColor: BORDER_HAIRLINE }}
                          >
                            <span
                              className="text-[11px] uppercase tracking-[0.2em] font-medium mb-2"
                              style={{ color: ACCENT_OLIVE }}
                            >
                              {side.sideLabel}
                            </span>

                            <div
                              className="flex flex-col gap-1 text-sm leading-[1.65]"
                              style={{ color: TEXT_PRIMARY }}
                            >
                              {side.parents.length > 0 ? (
                                side.parents.map((p, idx) => (
                                  <span key={idx}>{p}</span>
                                ))
                              ) : (
                                <span>{side.fallbackParent}</span>
                              )}
                            </div>

                            <span
                              className="mt-3 text-[11px] uppercase tracking-[0.16em]"
                              style={{ color: TEXT_SECONDARY }}
                            >
                              {side.roleLabel}
                            </span>
                            <span
                              className="mt-0.5 text-xl sm:text-2xl font-normal"
                              style={{
                                fontFamily: TITLE_FONT,
                                fontSynthesis: "none",
                                color: TEXT_PRIMARY,
                              }}
                            >
                              {side.personName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 3. THỜI GIAN & ĐỊA ĐIỂM (map) — Thẻ vòm Letterpress mềm với nhành linh lan ở đỉnh vòm */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[26px] sm:text-[30px] font-normal tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      <div className="flex w-full max-w-[390px] flex-col gap-8">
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
                              className="relative w-full pt-7"
                            >
                              {/* Nhành hoa linh lan nhỏ đặt trang nhã tại đỉnh vòm */}
                              <img
                                src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                className="pointer-events-none absolute left-1/2 top-0 z-20 h-14 w-auto -translate-x-1/2 -rotate-6 object-contain opacity-95 drop-shadow-xs"
                              />

                              <div
                                data-letterpress-arch={idx}
                                className="relative w-full rounded-t-[160px] rounded-b-sm border bg-[#F9FAF7] px-6 pt-12 pb-8 text-center"
                                style={{
                                  borderColor: BORDER_HAIRLINE,
                                  boxShadow:
                                    "0 12px 28px rgba(58, 64, 53, 0.05), inset 0 0 0 4px #F4F6F1",
                                }}
                              >
                                <h3
                                  className="text-2xl font-normal italic mb-2"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: TEXT_PRIMARY,
                                  }}
                                >
                                  {evt.title ||
                                    (idx === 0
                                      ? "Lễ Thành Hôn"
                                      : `Tiệc Mừng ${idx + 1}`)}
                                </h3>

                                <div
                                  className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] mb-1.5"
                                  style={{ color: ACCENT_OLIVE }}
                                >
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>
                                    {evtParts.time || "10:00"} · {evtParts.weekday} ·{" "}
                                    {evtParts.day} / {evtParts.month} / {evtParts.year}
                                  </span>
                                </div>

                                {cleanLunar && (
                                  <p
                                    className="text-xs italic mb-3"
                                    style={{ color: TEXT_SECONDARY }}
                                  >
                                    ({cleanLunar})
                                  </p>
                                )}

                                {evt.venueName && (
                                  <p
                                    className="text-sm font-medium mt-1"
                                    style={{ color: TEXT_PRIMARY }}
                                  >
                                    {evt.venueName}
                                  </p>
                                )}
                                {evt.venueAddress && (
                                  <p
                                    className="mt-1 text-sm leading-[1.6]"
                                    style={{ color: TEXT_SECONDARY }}
                                  >
                                    {evt.venueAddress}
                                  </p>
                                )}

                                <div className="mt-5 flex justify-center">
                                  {directionsUrl && (
                                  <a
                                    href={directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border bg-white px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#F4F6F1]"
                                    style={{
                                      borderColor: ACCENT_CHAMPAGNE,
                                      color: TEXT_PRIMARY,
                                    }}
                                  >
                                    <MapPin
                                      className="h-3.5 w-3.5"
                                      style={{ color: ACCENT_OLIVE }}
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
                  </ClearDayReveal>
                </section>
              )}

              {/* 4. CHUYỆN CHÚNG MÌNH (story — Bưu thiếp 2 mặt lật 3D, độc quyền Standard) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <img
                        src={`${ASSET_BASE}/white-tulip-olive.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="mb-2 h-20 w-[58px] object-contain opacity-95"
                      />

                      <div
                        className="mb-4 h-[1px] w-16"
                        style={{ backgroundColor: ACCENT_CHAMPAGNE }}
                      />

                      <h2
                        className="text-[26px] sm:text-[30px] font-normal italic tracking-wide mb-6 text-center"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>

                      <StationeryPostcardDeck
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        coupleShortName={coupleDisplayName}
                        stampDateText={stampDateDot}
                        reducedMotion={reduce}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 5. TRANG PHỤC (dresscode — 5 dải ruy-băng lụa gợn V-notch trên giấy cotton, KHÔNG in mã hex) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center py-4 px-4">
                      <h2
                        className="text-[26px] sm:text-[30px] font-normal italic tracking-wide mb-2"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Trang Phục Tham Dự
                      </h2>

                      {!hasTappedDress && (
                        <p
                          className="mb-6 inline-block border-b pb-0.5 text-[11px] italic tracking-[0.06em]"
                          style={{
                            fontFamily: TITLE_FONT,
                            borderColor: BORDER_HAIRLINE,
                            color: ACCENT_OLIVE,
                          }}
                        >
                          Chạm chọn dải màu gợi ý
                        </p>
                      )}
                      {hasTappedDress && <div className="mb-4" />}

                      <div className="flex flex-wrap items-start justify-center gap-4 sm:gap-5">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          return (
                            <button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Dải ruy-băng màu trang phục ${idx + 1}`}
                              className="group relative flex flex-col items-center cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9B99F]"
                              style={{
                                transform: isSelected
                                  ? "translate3d(0, -6px, 0) scale3d(1.08, 1.08, 1)"
                                  : "translate3d(0, 0, 0) scale3d(1, 1, 1)",
                                transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
                              }}
                            >
                              <span
                                className="inline-flex"
                                style={{
                                  filter: isSelected
                                    ? "drop-shadow(0 6px 12px rgba(38, 37, 34, 0.2))"
                                    : "drop-shadow(0 2px 5px rgba(38, 37, 34, 0.14))",
                                }}
                              >
                                <span
                                  className="block h-12 w-7 sm:h-14 sm:w-8"
                                  style={{
                                    backgroundColor: hex,
                                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
                                    WebkitClipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
                                  }}
                                />
                              </span>
                              <span
                                className={cn(
                                  "mt-2 h-1.5 w-1.5 rounded-full transition-opacity",
                                  isSelected ? "opacity-100" : "opacity-0",
                                )}
                                style={{ backgroundColor: ACCENT_OLIVE }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      <p
                        className="mt-5 max-w-[340px] text-sm leading-[1.72]"
                        style={{ color: TEXT_SECONDARY }}
                      >
                        Rất mong bạn lựa chọn trang phục với những gam màu nhẹ nhàng.
                      </p>
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 6. LỊCH THÁNG & ĐẾM NGƯỢC (calendar — Thoáng trên nền cotton + Đóng dấu sáp olive) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center px-2 py-2">
                      <h2
                        className="text-[26px] sm:text-[30px] font-normal italic tracking-wide mb-4"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Lịch Ngày Vui
                      </h2>

                      <div className="mb-4 flex items-center justify-center gap-3">
                        {eventMonths.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMonthPageIdx((i) => Math.max(0, i - 1))
                            }
                            disabled={safeMonthIdx === 0}
                            aria-label="Tháng trước"
                            className="flex h-7 w-7 items-center justify-center rounded-full border disabled:opacity-35"
                            style={{ borderColor: BORDER_HAIRLINE }}
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <p
                          className="text-sm uppercase tracking-[0.22em]"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: TEXT_SECONDARY,
                          }}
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

                      {/* Lịch tháng tối giản */}
                      <div
                        className="w-full max-w-[360px] border-y py-4"
                        style={{ borderColor: BORDER_HAIRLINE }}
                      >
                        <div
                          className="grid grid-cols-7 gap-1 text-[10px] uppercase tracking-wider mb-2"
                          style={{ color: TEXT_SECONDARY }}
                        >
                          <span>T2</span>
                          <span>T3</span>
                          <span>T4</span>
                          <span>T5</span>
                          <span>T6</span>
                          <span>T7</span>
                          <span>CN</span>
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-xs sm:text-sm">
                          {calendarGrid.cells.map((cell, idx) => {
                            const hasEvent = cell.day !== null && cell.events.length > 0;
                            const dayKey = `${viewingYm.year}-${viewingYm.month}-${cell.day}`;
                            const isStamped = stampedCalKey === dayKey;

                            return (
                              <div
                                key={idx}
                                className="flex h-11 items-center justify-center"
                              >
                                {cell.day !== null &&
                                  (hasEvent ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        cell.day !== null &&
                                        handleStampCalendarDay(cell.day, cell.events)
                                      }
                                      aria-pressed={isStamped}
                                      aria-label={`Đóng dấu sáp ngày cưới ${cell.day}`}
                                      className="relative flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9B99F]"
                                      style={{
                                        backgroundColor: isStamped
                                          ? BG_MILK
                                          : cell.isPrimary
                                            ? BG_BASE
                                            : "transparent",
                                        borderWidth: isStamped ? "1.5px" : "1px",
                                        borderStyle: isStamped ? "solid" : "dashed",
                                        borderColor: ACCENT_OLIVE,
                                        color: TEXT_PRIMARY,
                                      }}
                                    >
                                      <span className="relative z-10 font-semibold">
                                        {cell.day}
                                      </span>

                                      {!stampedCalKey && cell.isPrimary && (
                                        <m.span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                          style={{ borderColor: ACCENT_OLIVE }}
                                          animate={reduce ? undefined : { opacity: [0.3, 0.85, 0.3], scale: [1, 1.1, 1] }}
                                          transition={reduce ? undefined : { duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
                                        />
                                      )}

                                      {isStamped && (
                                        <>
                                          <span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -inset-1 rounded-full border transition-all duration-300"
                                            style={{
                                              borderColor: ACCENT_CHAMPAGNE,
                                              opacity: stampJustPressed ? 0.9 : 0.35,
                                              transform: stampJustPressed
                                                ? "scale3d(1.32, 1.32, 1)"
                                                : "scale3d(1, 1, 1)",
                                            }}
                                          />
                                          <img
                                            src={`${ASSET_BASE}/olive-wax-seal.webp`}
                                            alt=""
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -right-3 -top-3 z-20 h-6 w-6 object-contain drop-shadow-md transition-transform duration-300 ease-out"
                                            style={{
                                              transform: stampJustPressed
                                                ? "scale3d(1.55, 1.55, 1) rotate(-14deg)"
                                                : "scale3d(1, 1, 1) rotate(-6deg)",
                                            }}
                                          />
                                        </>
                                      )}
                                    </button>
                                  ) : (
                                    <span style={{ color: TEXT_PRIMARY }}>
                                      {cell.day}
                                    </span>
                                  ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Nhắc chạm tự đóng dấu sáp olive + Tóm tắt lễ trong ngày gọn cân không rớt chữ lẻ */}
                      <div
                        data-calendar-summary="true"
                        className="mt-3 mb-6 flex flex-col items-center gap-1.5"
                      >
                        <span
                          className="text-[11px] tracking-[0.06em]"
                          style={{ color: ACCENT_OLIVE }}
                        >
                          {stampedCalKey
                            ? "Đã đóng dấu sáp olive lưu kỷ niệm ngày chung đôi"
                            : "Chạm vào ngày cưới để tự tay đóng dấu sáp olive"}
                        </span>
                        {stampedEvents.map((evt, eIdx) => {
                          const ep = formatWeddingDateParts(evt.startsAt || eventDateStr);
                          return (
                            <div
                              key={evt.id || eIdx}
                              data-calendar-event-line="true"
                              className="flex flex-col items-center text-xs leading-relaxed"
                              style={{ color: TEXT_SECONDARY }}
                            >
                              <span
                                className="font-medium [text-wrap:balance]"
                                style={{ color: TEXT_PRIMARY }}
                              >
                                {evt.title || "Lễ Thành Hôn"} · {ep.time}
                              </span>
                              {evt.venueName && (
                                <span
                                  className="text-[11px] [text-wrap:balance]"
                                  style={{ color: TEXT_SECONDARY }}
                                >
                                  {evt.venueName}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Bộ đếm ngược 4 vòng tròn viền hairline tối giản (68px–74px) dùng Be Vietnam Pro đủ glyph GIỜ */}
                      <div
                        data-circle-countdown="true"
                        className="mb-6 flex w-full max-w-[360px] items-center justify-center gap-2.5 sm:gap-4"
                      >
                        {[
                          { label: "NGÀY", val: padCountdownUnit(countdown.days) },
                          { label: "GIỜ", val: padCountdownUnit(countdown.hours) },
                          { label: "PHÚT", val: padCountdownUnit(countdown.minutes) },
                          { label: "GIÂY", val: padCountdownUnit(countdown.seconds) },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex h-[68px] w-[68px] sm:h-[74px] sm:w-[74px] shrink-0 flex-col items-center justify-center rounded-full border bg-[#F9FAF7]/75"
                            style={{ borderColor: "rgba(111, 122, 101, 0.36)" }}
                          >
                            <span
                              className="text-[22px] sm:text-[26px] leading-none font-normal tabular-nums"
                              style={{
                                fontFamily: TITLE_FONT,
                                fontSynthesis: "none",
                                color: TEXT_PRIMARY,
                              }}
                            >
                              {item.val}
                            </span>
                            <span
                              className="mt-1 text-[9px] font-medium uppercase tracking-[0.14em]"
                              style={{ fontFamily: BODY_FONT, color: ACCENT_OLIVE }}
                            >
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>

                      <a
                        href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                          `Lễ Cưới ${groomName} & ${brideName}`,
                        )}&dates=${buildGoogleCalendarDates(eventDateStr)}&details=${encodeURIComponent(
                          `Trân trọng kính mời tham dự lễ cưới của ${groomName} & ${brideName}`,
                        )}&location=${encodeURIComponent(targetEvent?.venueAddress || "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border bg-white px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#F8F7F2]"
                        style={{
                          borderColor: ACCENT_CHAMPAGNE,
                          color: TEXT_PRIMARY,
                        }}
                      >
                        <Calendar
                          className="h-3.5 w-3.5"
                          style={{ color: ACCENT_OLIVE }}
                          aria-hidden="true"
                        />
                        <span>Lưu Vào Lịch</span>
                      </a>
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 7. HỘP QUÀ MỪNG CƯỚI (gift — 3 trạng thái, đặt thoáng trực tiếp trên nền cotton) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center px-4 py-4">
                      <h2
                        className="text-[26px] sm:text-[30px] font-normal italic tracking-wide mb-4"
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
                        className="relative my-2 flex h-44 w-44 cursor-pointer touch-manipulation items-center justify-center transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9B99F]"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-4 rounded-full"
                          style={{
                            background:
                              "radial-gradient(circle, rgba(239,235,226,0.9) 0%, rgba(248,247,242,0) 72%)",
                          }}
                        />
                        <img
                          src={giftImageSrc}
                          alt="Hộp quà mừng cưới"
                          loading="lazy"
                          decoding="async"
                          className="relative z-10 h-full w-full object-contain"
                        />
                        {giftStage === "normal" && !giftModalOpen && !hasOpenedGift && (
                          <m.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-4 rounded-full border border-dashed"
                            style={{ borderColor: ACCENT_CHAMPAGNE }}
                            animate={reduce ? undefined : { opacity: [0.25, 0.72, 0.25], scale: [0.98, 1.04, 0.98] }}
                            transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-4 inline-flex min-h-[40px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border bg-white/90 px-6 py-2.5 text-xs font-medium tracking-wide transition-colors hover:bg-[#E9EDE3] disabled:opacity-75"
                        style={{
                          borderColor: ACCENT_CHAMPAGNE,
                          color: TEXT_PRIMARY,
                        }}
                      >
                        <span>Mở Hộp Quà Mừng</span>
                      </button>
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 8. XÁC NHẬN THAM DỰ (rsvp) */}
              {!hiddenSections.has("rsvp") && (
                <section
                  style={{ order: orderOf("rsvp") }}
                  className="py-1"
                >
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
                      wrap: "bg-transparent text-[#3A4035]",
                      eyebrow: "text-[#6F7A65]",
                      heading:
                        "font-display font-normal italic tracking-wide text-[#3A4035] [font-synthesis:none]",
                      subtext: "text-[#596252]",
                      card: "bg-[#E9EDE3]/85 text-[#3A4035] shadow-[0_12px_30px_rgba(58,64,53,0.05)]",
                      input:
                        "rounded-none border-0 border-b border-[#BFC6B2] bg-transparent px-0 text-[#3A4035] placeholder:text-[#596252]/65 focus:border-[#3A4035] focus:ring-0",
                      primaryBtn:
                        "bg-[#3A4035] border-[#3A4035] text-[#F4F6F1] hover:bg-[#4B5245] font-medium",
                      outlineBtn:
                        "border-[#BFC6B2] bg-white text-[#3A4035] hover:bg-[#F4F6F1]",
                      alert: "border-[#BFC6B2] bg-white text-[#3A4035]",
                      badge: "border-[#BFC6B2]/60 bg-white text-[#6F7A65]",
                      optionBg: "#FFFFFF",
                      optionColor: "#3A4035",
                    }}
                  />
                </section>
              )}

              {/* 9. ALBUM ẢNH CƯỚI (album — Dải ảnh 4-Cut Korean Photobooth Strip) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-center text-center"
                >
                  <ClearDayReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[26px] sm:text-[30px] font-normal tracking-wide mb-2"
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
                          className="mb-5 text-[11px] italic tracking-[0.06em]"
                          style={{ color: ACCENT_OLIVE }}
                        >
                          Chạm từng khung ảnh để phóng lớn
                        </p>
                      ) : (
                        <div className="mb-4" />
                      )}

                      <KoreanPhotoboothStrip
                        photos={albumPhotos}
                        dateCaption={stampDateSpaced}
                        coupleShortName={coupleDisplayName}
                        onSelectPhoto={openAlbumLightbox}
                      />
                    </div>
                  </ClearDayReveal>
                </section>
              )}

              {/* 10. ALBUM QR CHO KHÁCH (albumQr — Gated Standard+) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{
                      order: orderOf("albumQr"),
                      backgroundColor: "rgba(233, 237, 227, 0.68)",
                    }}
                    className="rounded-[2px] py-2"
                  >
                    <GuestAlbumQr
                      slug={effectiveWeddingSlug}
                      accentColor={ACCENT_OLIVE}
                      textColor={TEXT_PRIMARY}
                      mutedColor={TEXT_SECONDARY}
                    />
                  </section>
                )}

              {/* FOOTER (order: 999) — Con dấu sáp olive + lời cảm ơn */}
              <footer
                style={{ order: 999, borderColor: BORDER_HAIRLINE }}
                className="flex flex-col items-center border-t pt-8 pb-6 text-center"
              >
                <div
                  className={cn(
                    "mb-4 rounded-full p-1 transition-all duration-700",
                    rsvpSubmittedGlow &&
                    "scale-110 shadow-[0_0_24px_rgba(201,185,159,0.65)] ring-4 ring-[#C9B99F]/40",
                    rsvpSubmittedGlow && !reduce && "animate-pulse",
                  )}
                >
                  <img
                    src={`${ASSET_BASE}/olive-wax-seal.webp`}
                    alt="Dấu sáp nhành olive"
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 object-contain"
                  />
                </div>

                <h3
                  className="text-xl sm:text-2xl font-normal italic mb-2"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                  }}
                >
                  Chân Thành Cảm Ơn
                </h3>

                <p
                  className="max-w-[360px] text-sm leading-[1.65]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {data.ui?.thankYouBody ||
                    "Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau."}
                </p>
              </footer>
            </>
          )}
        </main>
      </ClearDayScrollContext.Provider>

      {/* MODALS */}
      <GiftModal
        open={giftModalOpen}
        onClose={handleCloseGiftModal}
        gift={data.gift}
        plan={plan}
        coupleName={coupleDisplayName}
        guestName={guestName ?? null}
        tone="minimal"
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

export default MotNgayTrongTreoTemplate;
