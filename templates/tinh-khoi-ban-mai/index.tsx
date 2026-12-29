"use client";

import * as React from "react";
import { Calendar, Clock, MapPin } from "lucide-react";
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
  WeddingPlan,
} from "@/lib/wedding-types";
import { TemplateRsvpSection } from "../shared/TemplateRsvpSection";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import { padCountdownUnit, useWeddingCountdown } from "../shared/useCountdown";
import type { WeddingTemplateProps } from "../types";

/* ============================================================
   BẢNG MÀU & FONT CHÍNH THỨC: TINH KHÔI BAN MAI (Vellum & French Gallery Salon)
   - Nền chính trắng phấn ngọc trai: #F7F7F5 phủ vân bg-cotton-paper.webp (opacity 0.22)
   - Nền phụ triển lãm: #FCFCFA
   - Đường kẻ mảnh: #DCD9D0 | Chữ chính mực than: #232220 | Chữ phụ: #726F67
   - Nhấn: Champagne #C5B69C & Xanh Sage #6E7B68
   ============================================================ */

const BG_BASE = "#F7F7F5";
const BG_MAT = "#FCFCFA";
const BORDER_HAIRLINE = "#DCD9D0";
const TEXT_PRIMARY = "#232220";
const TEXT_SECONDARY = "#726F67";
const ACCENT_CHAMPAGNE = "#C5B69C";
const ACCENT_SAGE = "#6E7B68";
const ACCENT_PEARL_TAUPE = "#8E877B";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
const COVER_FINISH_MS = 1100;
const ASSET_BASE = "/templates/tinh-khoi-ban-mai";

const DEFAULT_DRESS_COLORS = ["#F7F7F5", "#EAE7DF", "#C5B69C", "#9E9386", "#6E7B68"];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2022",
    title: "Lần đầu gặp gỡ",
    content:
      "Buổi sáng dịu nắng bên khung cửa kính, cuộc trò chuyện tình cờ mở ra những ngày tháng bình yên bên nhau.",
  },
  {
    year: "2024",
    title: "Những mùa đi qua",
    content:
      "Cùng nhau bước qua từng góc phố quen, học cách lắng nghe và trân trọng những điều giản dị nhất.",
  },
  {
    year: "2027",
    title: "Chung một mái nhà",
    content:
      "Nắm tay nhau bước sang chương mới, trân trọng đón chào người thân yêu đến chung vui trong ngày trọng đại.",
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

interface MorningScrollContextValue {
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}

const MorningScrollContext = React.createContext<MorningScrollContextValue>({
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

function MorningReveal({
  children,
  className,
  delay = 0,
  distance = 22,
  duration = 0.85,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(MorningScrollContext);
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
          reduce ? { duration: 0.01 } : { duration, delay, ease: EASE_EDITORIAL }
        }
        className={
          className?.includes("sm:h-full")
            ? "sm:h-full"
            : className?.includes("h-full")
              ? "h-full"
              : undefined
        }
        style={shown ? undefined : { willChange: "transform, opacity" }}
      >
        {children}
      </m.div>
    </div>
  );
}

/* ============================================================
   GỢI Ý CHẠM NHẤP NHÁY TINH TẾ K-MINIMALIST (DawnTapBeacon)
   - IntersectionObserver -> 0% CPU ngoài viewport
   - Tự tắt sau khi tương tác lần đầu, tôn trọng useReducedMotion()
   ============================================================ */

function useDawnInViewGate<T extends HTMLElement>(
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

function DawnTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [hostRef, inView] = useDawnInViewGate<HTMLSpanElement>(active && !reduce);

  if (!active) return null;
  const shouldAnimate = inView && !reduce;

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={cn("pointer-events-none inline-flex items-center gap-1.5 select-none", className)}
    >
      <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
        {shouldAnimate && (
          <m.span
            className="absolute inset-0 rounded-full border"
            style={{ borderColor: ACCENT_SAGE }}
            initial={{ scale: 1, opacity: 0.72 }}
            animate={{ scale: [1, 1.9, 1.9], opacity: [0.72, 0, 0] }}
            transition={{ duration: 1.95, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full border"
          style={{ borderColor: ACCENT_SAGE, backgroundColor: "rgba(110, 123, 104, 0.2)" }}
        />
      </span>
      {label && (
        <span
          className="whitespace-nowrap text-[10px] font-medium tracking-[0.14em] uppercase"
          style={{ color: ACCENT_PEARL_TAUPE }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   VÒNG MỰC KHOANH TRÒN NGÀY CƯỚI (SVG stroke-dashoffset)
   ============================================================ */

function CalendarInkCircle({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const pathLength = 118;
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <path
        d="M21 5.5 C29.8 5.2, 35.5 11.4, 34.8 19.6 C34.1 28.4, 27.6 34.6, 19.4 34.4 C11.2 34.2, 5.2 28.1, 5.6 19.4 C6.0 11.4, 12.6 6.2, 22.8 6.8"
        fill="none"
        stroke={ACCENT_SAGE}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray={pathLength}
        strokeDashoffset={active || reducedMotion ? 0 : pathLength}
        style={{
          transition: reducedMotion
            ? "none"
            : "stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.15s",
        }}
      />
    </svg>
  );
}

/* ============================================================
   RÈM GIẤY CAN MỜ VELLUM ("CHUYỆN CHÚNG MÌNH" — STANDARD)
   - Bố cục tạp chí 1 cột thoáng với lớp giấy can mờ bg-[#F7F7F5]/82
     phủ lên nửa dưới ảnh; chạm mở hé lời tựa dịu dàng (1 TapBeacon ở mốc đầu)
   ============================================================ */

function VellumStoryGallery({
  milestones,
  albumPhotos,
  fallbackPhotoUrl,
  sfxMuted,
}: {
  milestones: StoryMilestone[];
  albumPhotos: TemplatePhotoItem[];
  fallbackPhotoUrl: string;
  sfxMuted: boolean;
}) {
  const reduce = Boolean(useReducedMotion());
  const [revealedMap, setRevealedMap] = React.useState<boolean[]>([]);
  const [hasInteracted, setHasInteracted] = React.useState(false);
  const [firstHintRef, firstInView] = useDawnInViewGate<HTMLDivElement>(
    !hasInteracted && !reduce,
  );

  if (milestones.length === 0) return null;

  const resolveCardPhoto = (item: StoryMilestone, idx: number): string => {
    if (item.imageUrl && item.imageUrl.trim()) return item.imageUrl;
    if (albumPhotos.length > 0) {
      return albumPhotos[idx % albumPhotos.length].url;
    }
    return fallbackPhotoUrl;
  };

  const toggleMilestone = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasInteracted(true);
    setRevealedMap((prev) => {
      const next = [...prev];
      next[idx] = !prev[idx];
      return next;
    });
  };

  return (
    <div className="flex w-full flex-col gap-10">
      {milestones.map((item, idx) => {
        const isOpen = Boolean(revealedMap[idx]);
        const photoUrl = resolveCardPhoto(item, idx);
        const chapterCode = String(idx + 1).padStart(2, "0");
        const showFirstCue = idx === 0 && !hasInteracted && !isOpen;

        return (
          <div key={`${idx}-${item.title}`} ref={idx === 0 ? firstHintRef : undefined} className="w-full">
            <button
              type="button"
              onClick={() => toggleMilestone(idx)}
              data-vellum-story={idx}
              aria-expanded={isOpen}
              aria-label={
                isOpen
                  ? `Khép giấy can chương ${chapterCode}: ${item.title}`
                  : `Chạm mở giấy can chương ${chapterCode}: ${item.title}`
              }
              className="group block w-full cursor-pointer touch-manipulation border p-2.5 sm:p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
              style={{
                borderColor: BORDER_HAIRLINE,
                backgroundColor: BG_MAT,
              }}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE5]">
                <img
                  src={photoUrl}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 group-hover:scale-[1.02]"
                />

                {/* Tấm giấy can mờ (ZERO backdrop-blur) phủ nhẹ lên nửa dưới ảnh khi đóng */}
                <m.div
                  data-vellum-veil={idx}
                  className={cn(
                    "absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end border-t bg-[#F7F7F5]/82 px-4 py-3.5 sm:px-5 sm:py-4 transition-all duration-500 ease-out",
                    isOpen
                      ? "pointer-events-none translate-y-3 opacity-0"
                      : "translate-y-0 opacity-100",
                  )}
                  style={{ borderColor: "rgba(220, 217, 208, 0.9)" }}
                  animate={showFirstCue && firstInView ? { y: [0, -3, 0] } : { y: 0 }}
                  transition={{
                    duration: 2.1,
                    repeat: Infinity,
                    repeatDelay: 1.5,
                    ease: "easeInOut",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] uppercase tracking-[0.2em]"
                      style={{ color: ACCENT_SAGE }}
                    >
                      {chapterCode}
                      {item.year ? ` · ${item.year}` : ""}
                    </span>

                    <span
                      className="text-[10px] uppercase tracking-[0.14em]"
                      style={{ color: showFirstCue ? ACCENT_SAGE : ACCENT_PEARL_TAUPE }}
                    >
                      {showFirstCue ? "Chạm mở giấy can ↗" : "Chạm xem lời tựa ↓"}
                    </span>
                  </div>

                  <h3
                    className="mt-1 text-xl font-normal italic leading-snug"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {item.title}
                  </h3>

                  {/* Góc giấy can gấp nhẹ (dog-ear corner fold) ở góc dưới phải cho ảnh đầu */}
                  {showFirstCue && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 bottom-0 h-5 w-5"
                      style={{
                        background:
                          "linear-gradient(135deg, transparent 48%, rgba(197, 182, 156, 0.34) 50%, #EBE8DF 100%)",
                      }}
                    />
                  )}
                </m.div>
              </div>

              {/* Phần lời tựa dịu dàng mở hé ra bên dưới khung ảnh khi chạm */}
              <div
                className="grid transition-[grid-template-rows,opacity] duration-500 ease-out"
                style={{
                  gridTemplateRows: isOpen ? "1fr" : "0fr",
                  opacity: isOpen ? 1 : 0,
                }}
              >
                <div className="overflow-hidden">
                  <div
                    data-vellum-body={idx}
                    className="border-t px-1 pt-3.5 pb-1 mt-3"
                    style={{ borderColor: BORDER_HAIRLINE }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="text-[11px] uppercase tracking-[0.2em]"
                        style={{ color: ACCENT_SAGE }}
                      >
                        {chapterCode}
                        {item.year ? ` · ${item.year}` : ""}
                      </span>
                      <span
                        className="text-[10px] uppercase tracking-[0.14em]"
                        style={{ color: ACCENT_PEARL_TAUPE }}
                      >
                        Khép lại ↑
                      </span>
                    </div>

                    <h3
                      className="mt-1 text-xl font-normal italic leading-snug"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: TEXT_PRIMARY,
                      }}
                    >
                      {item.title}
                    </h3>

                    <p
                      className="mt-1.5 text-[13px] leading-[1.78]"
                      style={{ color: TEXT_SECONDARY }}
                    >
                      {item.content}
                    </p>
                  </div>
                </div>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: TINH KHÔI BAN MAI
   ============================================================ */

export function TinhKhoiBanMaiTemplate({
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
  const vellumUnderRef = React.useRef<HTMLDivElement | null>(null);
  const leftCurtainRef = React.useRef<HTMLDivElement | null>(null);
  const rightCurtainRef = React.useRef<HTMLDivElement | null>(null);
  const leftRibbonRef = React.useRef<HTMLDivElement | null>(null);
  const rightRibbonRef = React.useRef<HTMLDivElement | null>(null);
  const coverTextTopRef = React.useRef<HTMLDivElement | null>(null);
  const coverTextBottomRef = React.useRef<HTMLDivElement | null>(null);
  const sealButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const heroZoomRef = React.useRef<HTMLDivElement | null>(null);
  const heroSheenRef = React.useRef<HTMLDivElement | null>(null);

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

  // Đồng bộ prop isOpened từ cha mà không cắt ngang pha mở bìa đang chạy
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

  // Chuỗi mở bìa liên tục 1100ms (tách sáp 0-260ms -> rút 2 nửa lụa 140-520ms -> mở giấy can + nắng quét Hero 280-1100ms)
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

      // Pha 1 (0–260ms): Dấu sáp ngọc trai nhún nhẹ rồi nhấc nổi xoay nhẹ và tan dần
      if (sealButtonRef.current) {
        const liftT = easeOutCubic(clamp01((elapsed - 60) / 200));
        const press = Math.sin(clamp01(elapsed / 90) * Math.PI);
        const sealScale = 1 - 0.06 * press + 0.16 * liftT;
        const sealLiftY = -8 * liftT;
        const sealRot = 12 * liftT;
        const sealOpacity = 1 - easeOutCubic(clamp01((elapsed - 120) / 140));
        sealButtonRef.current.style.transform = `translate3d(-50%, calc(-50% + ${sealLiftY.toFixed(2)}px), 0) rotate3d(0, 0, 1, ${sealRot.toFixed(2)}deg) scale3d(${sealScale.toFixed(4)}, ${sealScale.toFixed(4)}, 1)`;
        sealButtonRef.current.style.opacity = String(sealOpacity.toFixed(3));
      }

      // Pha 2 (140–520ms): Dải lụa trái & phải rút trượt mượt sang hai hướng + mờ chữ bìa
      const ribbonT = easeOutCubic(clamp01((elapsed - 140) / 380));
      const ribbonPullPct = 55 * ribbonT;
      const ribbonStretch = 1 + 0.08 * ribbonT;
      const ribbonOpacity = 1 - ribbonT;

      if (leftRibbonRef.current) {
        leftRibbonRef.current.style.transform = `translate3d(${(-ribbonPullPct).toFixed(2)}%, 0px, 0px) scale3d(${ribbonStretch.toFixed(4)}, 1, 1)`;
        leftRibbonRef.current.style.opacity = String(ribbonOpacity.toFixed(3));
      }
      if (rightRibbonRef.current) {
        rightRibbonRef.current.style.transform = `translate3d(${ribbonPullPct.toFixed(2)}%, 0px, 0px) scale3d(${ribbonStretch.toFixed(4)}, 1, 1)`;
        rightRibbonRef.current.style.opacity = String(ribbonOpacity.toFixed(3));
      }

      const textFadeOut = 1 - easeOutCubic(clamp01((elapsed - 110) / 300));
      if (coverTextTopRef.current) {
        coverTextTopRef.current.style.opacity = String(textFadeOut.toFixed(3));
        coverTextTopRef.current.style.transform = `translate3d(0px, ${(-10 * (1 - textFadeOut)).toFixed(2)}px, 0px)`;
      }
      if (coverTextBottomRef.current) {
        coverTextBottomRef.current.style.opacity = String(textFadeOut.toFixed(3));
        coverTextBottomRef.current.style.transform = `translate3d(0px, ${(10 * (1 - textFadeOut)).toFixed(2)}px, 0px)`;
      }

      // Pha 3 (280–1100ms): Hai cánh giấy can tách ±104%, Hero zoom 1.06 -> 1 & vệt nắng quét ngang
      const curtainT = easeInOutCubic(clamp01((elapsed - 280) / 820));
      const slidePct = 104 * curtainT;
      const curtainOpacity = 1 - 0.88 * curtainT;

      if (leftCurtainRef.current) {
        leftCurtainRef.current.style.transform = `translate3d(${(-slidePct).toFixed(2)}%, 0px, 0px)`;
        leftCurtainRef.current.style.opacity = String(curtainOpacity.toFixed(3));
      }
      if (rightCurtainRef.current) {
        rightCurtainRef.current.style.transform = `translate3d(${slidePct.toFixed(2)}%, 0px, 0px)`;
        rightCurtainRef.current.style.opacity = String(curtainOpacity.toFixed(3));
      }
      if (vellumUnderRef.current) {
        const vellumFade = 1 - easeOutCubic(clamp01((elapsed - 160) / 280));
        vellumUnderRef.current.style.opacity = String(vellumFade.toFixed(3));
      }

      if (heroZoomRef.current) {
        const heroFade = easeOutCubic(clamp01((elapsed - 320) / 620));
        const heroScale = 1.06 - 0.06 * curtainT;
        heroZoomRef.current.style.opacity = String(heroFade.toFixed(3));
        heroZoomRef.current.style.transform = `scale3d(${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}, 1)`;
      }

      if (heroSheenRef.current) {
        const sheenT = clamp01((elapsed - 380) / 680);
        const sweepX = -115 + 255 * easeInOutCubic(sheenT);
        const sheenOpacity = sheenT > 0 && sheenT < 1 ? Math.sin(sheenT * Math.PI) * 0.75 : 0;
        heroSheenRef.current.style.transform = `translate3d(${sweepX.toFixed(1)}%, 0px, 0px) rotate(14deg)`;
        heroSheenRef.current.style.opacity = String(sheenOpacity.toFixed(3));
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

    playCoverSfx("dawn-silk-curtain", { muted: sfxMuted });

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

  // Trạng thái Hộp Quà 3 bước (closed -> opening -> opened)
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "dawn-linen-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 700,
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

  const [giftTappedOnce, setGiftTappedOnce] = React.useState(false);

  const handleGiftOpenClick = React.useCallback(() => {
    if (isGiftOpening || giftModalOpen) return;
    setGiftTappedOnce(true);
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

  // Nhún sáng dấu sáp footer khi gửi RSVP thành công
  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

  // Thẻ mẫu vải Dresscode xếp quạt tương tác
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

  // Lịch vẽ vòng mực + đóng dấu sáp ngọc trai khi chạm ngày cưới
  const calendarCardRef = React.useRef<HTMLDivElement | null>(null);
  const [calendarInkDrawn, setCalendarInkDrawn] = React.useState(false);
  const [stampedDays, setStampedDays] = React.useState<number[]>([]);

  React.useEffect(() => {
    if (!coverGone || reduce || calendarInkDrawn) return;
    const el = calendarCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const rootEl = findScrollParent(el);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setCalendarInkDrawn(true);
        }
      },
      {
        root: rootEl,
        rootMargin: "0px 0px -25% 0px",
        threshold: 0,
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [coverGone, reduce, calendarInkDrawn]);

  const handleWeddingDayStamp = (day: number) => {
    playInteractionSfx("vintage-stamp", { muted: sfxMuted });
    setStampedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);

  const openAlbumLightbox = React.useCallback((idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  }, []);

  // Dữ liệu sự kiện, ngày cưới & đếm ngược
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

  const calendarData = React.useMemo(() => {
    const primaryYmd = extractHcmYmd(eventDateStr);
    const year = primaryYmd ? primaryYmd.year : 2027;
    const month = primaryYmd ? primaryYmd.month : 2;
    const parsedFallbackDay = dateParts.day ? parseInt(dateParts.day, 10) : Number.NaN;
    const fallbackDay = Number.isFinite(parsedFallbackDay)
      ? parsedFallbackDay
      : (primaryYmd?.day ?? 20);

    const weddingDaysSet = new Set<number>();
    visibleEvents.forEach((evt) => {
      const evtStr = evt.startsAt || data.date;
      if (!evtStr) return;
      const evtYmd = extractHcmYmd(evtStr);
      if (evtYmd && evtYmd.year === year && evtYmd.month === month) {
        weddingDaysSet.add(evtYmd.day);
      }
    });
    if (weddingDaysSet.size === 0) {
      weddingDaysSet.add(fallbackDay);
    }

    const firstDayIndex = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const days: Array<{ day: number | null; isWedding: boolean }> = [];
    for (let i = 0; i < firstDayIndex; i++) days.push({ day: null, isWedding: false });
    for (let i = 1; i <= totalDays; i++) {
      days.push({ day: i, isWedding: weddingDaysSet.has(i) });
    }

    return {
      monthText: String(month + 1).padStart(2, "0"),
      yearText: String(year),
      days,
    };
  }, [eventDateStr, visibleEvents, data.date, dateParts.day]);

  const groomName = data.couple?.groomName || "Hoàng Minh";
  const brideName = data.couple?.brideName || "Khánh An";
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
  const featuredAlbumPhoto = albumPhotos[0] ?? null;
  const horizontalGalleryPhotos = albumPhotos.slice(1);

  return (
    <div
      ref={rootRef}
      data-template-id="tinh-khoi-ban-mai"
      className={cn(
        "relative w-full antialiased selection:bg-[#C5B69C]/25 selection:text-[#232220]",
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
      {/* Lớp vân giấy cotton mỏng (opacity 0.25) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-cotton-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.25,
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu ban mai"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          R3 — BÌA GIẤY CAN MỜ VELLUM & THÁO DẢI LỤA NGỌC TRAI (3 PHA 60fps, ZERO backdrop-blur)
          ============================================================ */}
      {!coverGone && (
        <div
          key="dawn-silk-curtain-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-6 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Lớp ảnh Hero mờ dưới giấy can tạo chiều sâu vellum thật (không dùng backdrop-blur) */}
          <div
            ref={vellumUnderRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-7 py-14"
            style={{
              backgroundColor: BG_BASE,
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          >
            <div
              className="relative aspect-[3/4] w-full max-w-[330px] overflow-hidden border p-2.5 bg-[#FCFCFA]"
              style={{
                borderColor: BORDER_HAIRLINE,
                opacity: 0.34,
                transform: "scale3d(1.06, 1.06, 1)",
              }}
            >
              <img
                src={heroPhotoUrl}
                alt=""
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%]"
                style={{ filter: "saturate(0.84) contrast(0.94)" }}
              />
            </div>
          </div>

          {/* Cánh rèm giấy can mờ bên trái */}
          <div
            ref={leftCurtainRef}
            data-curtain="left"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 overflow-hidden border-r"
            style={{
              backgroundColor: "rgba(247, 247, 245, 0.86)",
              borderColor: "rgba(197, 182, 156, 0.52)",
              boxShadow: "6px 0 22px rgba(35, 34, 32, 0.05)",
              transform: "translate3d(0px, 0px, 0px)",
              transition: reduce ? "opacity 0.16s ease" : undefined,
              opacity: isOpening && reduce ? 0 : 1,
              willChange: "transform, opacity",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${ASSET_BASE}/bg-cotton-paper.webp)`,
                backgroundSize: "cover",
                backgroundPosition: "left center",
                opacity: 0.28,
              }}
            />
          </div>

          {/* Cánh rèm giấy can mờ bên phải */}
          <div
            ref={rightCurtainRef}
            data-curtain="right"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-1/2 overflow-hidden border-l"
            style={{
              backgroundColor: "rgba(247, 247, 245, 0.86)",
              borderColor: "rgba(197, 182, 156, 0.52)",
              boxShadow: "-6px 0 22px rgba(35, 34, 32, 0.05)",
              transform: "translate3d(0px, 0px, 0px)",
              transition: reduce ? "opacity 0.16s ease" : undefined,
              opacity: isOpening && reduce ? 0 : 1,
              willChange: "transform, opacity",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${ASSET_BASE}/bg-cotton-paper.webp)`,
                backgroundSize: "cover",
                backgroundPosition: "right center",
                opacity: 0.28,
              }}
            />
          </div>

          {/* Cụm trung tâm: Eyebrow + Ngày cưới | Dải lụa tách 2 nửa + Dấu sáp ngọc trai nổi | Tên cặp đôi */}
          <div className="relative z-20 flex w-full max-w-[348px] flex-col items-center text-center">
            <div
              ref={coverTextTopRef}
              className="flex flex-col items-center"
              style={{
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "transform, opacity",
              }}
            >
              <p
                className="text-[11px] uppercase tracking-[0.16em] font-medium"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              <p
                className="mt-2 text-base sm:text-lg tracking-[0.22em] font-normal"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: ACCENT_SAGE,
                }}
              >
                {dateParts.day || "20"} . {dateParts.month || "03"} .{" "}
                {dateParts.year || "2027"}
              </p>
            </div>

            {/* Cụm tháo dải lụa 2 nửa & nút chạm dấu sáp ngọc trai nổi ở tâm */}
            <div className="relative my-5 w-full max-w-[324px] min-h-[84px] flex items-center justify-center">
              {/* Nửa dải lụa trái (chừa tâm ±24px cho dấu sáp nổi) */}
              <div
                ref={leftRibbonRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{
                  clipPath: "inset(0 calc(50% + 24px) 0 0)",
                  WebkitClipPath: "inset(0 calc(50% + 24px) 0 0)",
                  opacity: isOpening && reduce ? 0 : 1,
                  transition: reduce ? "opacity 0.16s ease" : undefined,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/silk-ribbon-seal.webp`}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="mx-auto h-auto w-full object-contain"
                />
              </div>

              {/* Nửa dải lụa phải (chừa tâm ±24px cho dấu sáp nổi) */}
              <div
                ref={rightRibbonRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{
                  clipPath: "inset(0 0 0 calc(50% + 24px))",
                  WebkitClipPath: "inset(0 0 0 calc(50% + 24px))",
                  opacity: isOpening && reduce ? 0 : 1,
                  transition: reduce ? "opacity 0.16s ease" : undefined,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/silk-ribbon-seal.webp`}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="mx-auto h-auto w-full object-contain"
                />
              </div>

              {/* Dấu sáp ngọc trai nổi ở tâm làm nút chạm mở thiệp */}
              <button
                ref={sealButtonRef}
                type="button"
                data-cover-open="true"
                onClick={handleOpenCover}
                disabled={isOpening}
                aria-label="Mở thiệp cưới"
                className="group absolute left-1/2 top-1/2 z-30 flex min-h-[60px] min-w-[60px] items-center justify-center rounded-full cursor-pointer touch-manipulation select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                style={{
                  transform: "translate3d(-50%, -50%, 0) scale3d(1, 1, 1)",
                  opacity: isOpening && reduce ? 0 : 1,
                  transition: reduce ? "opacity 0.16s ease" : undefined,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/pearl-wax-seal.webp`}
                  alt="Dấu sáp ngọc trai mở thiệp"
                  loading="eager"
                  decoding="async"
                  className="h-14 w-14 sm:h-16 sm:w-16 object-contain drop-shadow-[0_6px_16px_rgba(30,29,27,0.18)] transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                />
                <DawnTapBeacon
                  active={!isOpening}
                  className="absolute -bottom-1 right-0 z-10"
                />
              </button>
            </div>

            <div
              ref={coverTextBottomRef}
              className="flex flex-col items-center"
              style={{
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "transform, opacity",
              }}
            >
              <h2
                className="flex flex-col items-center px-2 text-[38px] sm:text-[46px] leading-[1.25] font-normal tracking-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSynthesis: "none",
                  color: TEXT_PRIMARY,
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

              {guestName && guestName.trim().length > 0 && (
                <div
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border bg-white/90 px-4 py-1 text-xs"
                  style={{ borderColor: BORDER_HAIRLINE, color: TEXT_SECONDARY }}
                >
                  <span>Thân gửi:</span>
                  <span className="font-medium" style={{ color: TEXT_PRIMARY }}>
                    {guestName}
                  </span>
                </div>
              )}

              <p
                className="mt-5 text-[10px] uppercase tracking-[0.2em]"
                style={{ color: ACCENT_PEARL_TAUPE }}
              >
                Chạm nhẹ dấu sáp để mở thiệp
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          R4 — THÂN THIỆP 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER + FOOTER
          ============================================================ */}
      <MorningScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-16 px-5 pb-16 sm:gap-20 sm:px-7 sm:pb-20",
            contained ? "pt-14 sm:pt-16" : "pt-16 sm:pt-20",
          )}
        >
          {/* 1. HERO (order: -1) — Trang bìa tạp chí Seoul: khung 3:4 viền mảnh + nhành linh lan góc dưới */}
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
                    : "scale3d(1.06, 1.06, 1)",
                transition: reduce
                  ? "opacity 0.16s ease, transform 0.16s ease"
                  : undefined,
                willChange: coverGone ? undefined : "transform, opacity",
              }}
            >
              <p
                className="text-[11px] uppercase tracking-[0.2em] font-medium"
                style={{ color: TEXT_SECONDARY }}
              >
                {coverEyebrow}
              </p>

              <p
                className="mt-1.5 mb-6 text-sm sm:text-base tracking-[0.22em]"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: ACCENT_SAGE,
                }}
              >
                {dateParts.weekday || "Thứ Bảy"} · {dateParts.day || "20"}.
                {dateParts.month || "03"}.{dateParts.year || "2027"}
              </p>

              {/* Khung chân dung tạp chí 3:4 + cành linh lan đặt lệch góc dưới */}
              <div className="relative w-full max-w-[366px]">
                <div
                  className="relative w-full border p-2.5 sm:p-3 shadow-[0_18px_46px_rgba(30,29,27,0.07)]"
                  style={{
                    borderColor: "#DFD8CD",
                    backgroundColor: BG_MAT,
                  }}
                >
                  <div
                    className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5F2EC]"
                  >
                    <img
                      src={heroPhotoUrl}
                      alt={`${groomFullName} & ${brideFullName}`}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%]"
                    />

                    {/* Vệt nắng ban mai xiên chéo khi mở bìa */}
                    {!coverGone && (
                      <div
                        ref={heroSheenRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-y-8 left-0 w-2/3"
                        style={{
                          background:
                            "linear-gradient(105deg, transparent 0%, rgba(255, 250, 238, 0.56) 48%, transparent 100%)",
                          opacity: 0,
                          transform: "translate3d(-115%, 0px, 0px) rotate(14deg)",
                          willChange: "transform, opacity",
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Cành linh lan đặt lệch góc dưới-trái sạch mặt hoàn toàn */}
                <img
                  src={`${ASSET_BASE}/lily-of-the-valley-sprig.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute -bottom-7 -left-4 z-20 h-24 w-auto object-contain opacity-90 drop-shadow-xs"
                />
              </div>

              <h1
                className="mt-10 flex w-full max-w-[380px] flex-col px-2 text-[38px] sm:text-[46px] leading-[1.25] font-normal tracking-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSynthesis: "none",
                  color: TEXT_PRIMARY,
                }}
              >
                <span className="self-start text-left">{groomFullName}</span>
                <span
                  className="my-0.5 self-center text-[0.58em] leading-none font-normal opacity-85"
                  style={{ color: ACCENT_CHAMPAGNE }}
                >
                  &amp;
                </span>
                <span className="self-end text-right">{brideFullName}</span>
              </h1>

              {data.quote && (
                <p
                  className="mt-5 max-w-[360px] text-[13px] sm:text-sm italic leading-[1.78]"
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
                className="mt-7 h-10 w-[1px]"
                style={{ backgroundColor: ACCENT_CHAMPAGNE }}
                aria-hidden="true"
              />
            </div>
          </section>

          {coverGone && (
            <>
              {/* 2. GIA ĐÌNH (family) — Bố cục 2 cột báo in Hàn Quốc phân tách bởi đường kẻ dọc mảnh ở giữa (KHÔNG hộp) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="relative flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div className="relative flex flex-col items-center">
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-8"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thông Tin Gia Đình
                      </h2>

                      <div className="grid w-full grid-cols-2 items-stretch">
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
                              "flex flex-col items-center justify-between px-3 sm:px-6 py-2 text-center",
                              idx === 0 && "border-r",
                            )}
                            style={{ borderColor: BORDER_HAIRLINE }}
                          >
                            <div className="flex flex-col items-center">
                              <span
                                className="text-[10px] uppercase tracking-[0.22em] font-medium mb-3"
                                style={{ color: ACCENT_SAGE }}
                              >
                                {side.sideLabel}
                              </span>
                              <div
                                className="flex flex-col gap-1 text-xs sm:text-sm leading-[1.78]"
                                style={{ color: TEXT_PRIMARY }}
                              >
                                {side.parents.length > 0 ? (
                                  side.parents.map((p, pIdx) => (
                                    <span key={pIdx}>{p}</span>
                                  ))
                                ) : (
                                  <span>{side.fallbackParent}</span>
                                )}
                              </div>
                            </div>

                            <div className="mt-5 flex flex-col items-center">
                              <div
                                className="mb-2.5 h-[1px] w-6"
                                style={{ backgroundColor: ACCENT_CHAMPAGNE }}
                              />
                              <span
                                className="block text-[10px] uppercase tracking-[0.18em]"
                                style={{ color: TEXT_SECONDARY }}
                              >
                                {side.roleLabel}
                              </span>
                              <span
                                className="mt-0.5 block text-lg sm:text-2xl font-normal"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  fontSynthesis: "none",
                                  color: TEXT_PRIMARY,
                                }}
                              >
                                {side.personName}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 3. THỜI GIAN & ĐỊA ĐIỂM (map) — Mục lục Triển lãm / Kinfolk Index (số chương siêu mờ + hairline toàn khổ) */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-7"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      <div
                        className="w-full border-y"
                        style={{ borderColor: BORDER_HAIRLINE }}
                      >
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
                          const chapterNo = String(idx + 1).padStart(2, "0");

                          return (
                            <div
                              key={evt.id || `event-${idx}`}
                              data-kinfolk-event={idx}
                              className={cn(
                                "grid grid-cols-[106px_1fr] sm:grid-cols-[136px_1fr] items-start gap-4 sm:gap-6 py-6 text-left",
                                idx > 0 && "border-t",
                              )}
                              style={{ borderColor: BORDER_HAIRLINE }}
                            >
                              {/* Cột trái: Số chương serif cực lớn siêu mờ + giờ & ngày */}
                              <div className="flex flex-col items-start">
                                <span
                                  aria-hidden="true"
                                  className="select-none text-[44px] sm:text-[52px] leading-[0.88] font-normal italic opacity-[0.14]"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: TEXT_PRIMARY,
                                  }}
                                >
                                  {chapterNo}
                                </span>

                                <span
                                  className="mt-2.5 text-xl sm:text-2xl leading-none font-normal"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: ACCENT_SAGE,
                                  }}
                                >
                                  {evtParts.time || "10:00"}
                                </span>

                                <span
                                  className="mt-1.5 text-[10px] uppercase tracking-[0.14em]"
                                  style={{ color: TEXT_SECONDARY }}
                                >
                                  {evtParts.weekday} · {evtParts.day}.{evtParts.month}
                                </span>
                              </div>

                              {/* Cột phải: Tên lễ + địa điểm + nút mảnh kiểu tờ chương trình triển lãm */}
                              <div
                                className="border-l pl-4 sm:pl-6"
                                style={{ borderColor: BORDER_HAIRLINE }}
                              >
                                <h3
                                  className="text-xl sm:text-2xl font-normal italic leading-snug"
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
                                  className="mt-1 mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
                                  style={{ color: TEXT_SECONDARY }}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                    {evtParts.day}.{evtParts.month}.{evtParts.year}
                                  </span>
                                  {cleanLunar && (
                                    <span className="italic">({cleanLunar})</span>
                                  )}
                                </div>

                                {evt.venueName && (
                                  <p
                                    className="text-sm font-medium leading-snug"
                                    style={{ color: TEXT_PRIMARY }}
                                  >
                                    {evt.venueName}
                                  </p>
                                )}
                                {evt.venueAddress && (
                                  <p
                                    className="mt-1 text-xs leading-[1.7]"
                                    style={{ color: TEXT_SECONDARY }}
                                  >
                                    {evt.venueAddress}
                                  </p>
                                )}

                                <div className="mt-4">
                                  {directionsUrl && (
                                  <a
                                    href={directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-none border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors hover:bg-white"
                                    style={{
                                      borderColor: BORDER_HAIRLINE,
                                      color: TEXT_PRIMARY,
                                    }}
                                  >
                                    <MapPin
                                      className="h-3 w-3"
                                      style={{ color: ACCENT_SAGE }}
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
                  </MorningReveal>
                </section>
              )}

              {/* 4. CHUYỆN CHÚNG MÌNH (story — Rèm giấy can mờ Vellum trên nền trắng ngọc trai, độc quyền Standard) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="relative flex flex-col items-center"
                >
                  <MorningReveal className="w-full">
                    <div className="relative flex flex-col items-center">
                      <img
                        src={`${ASSET_BASE}/white-tulip-accent.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute -left-2 -top-4 h-20 sm:h-24 w-auto object-contain opacity-85 -rotate-12"
                      />

                      <h2
                        className="relative z-10 text-2xl sm:text-3xl font-normal tracking-wide mb-7 text-center"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>

                      <VellumStoryGallery
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 5. TRANG PHỤC THAM DỰ (dresscode — 5 chấm ngọc trai/lụa mảnh trực tiếp trên Cotton, KHÔNG hộp & KHÔNG in mã hex) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Trang Phục Tham Dự
                      </h2>

                      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          return (
                            <button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Sắc màu trang phục ${idx + 1}`}
                              className="relative flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border p-1 transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                              style={{
                                borderColor: isSelected ? ACCENT_SAGE : ACCENT_CHAMPAGNE,
                                backgroundColor: BG_MAT,
                                transform: isSelected
                                  ? "translate3d(0px, -5px, 0px) scale3d(1.14, 1.14, 1)"
                                  : "scale3d(1, 1, 1)",
                                boxShadow: isSelected
                                  ? "0 8px 18px rgba(110, 123, 104, 0.22)"
                                  : "0 2px 8px rgba(30, 29, 27, 0.06)",
                              }}
                            >
                              <span
                                className="block h-full w-full rounded-full border border-black/10"
                                style={{ backgroundColor: hex }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      {selectedDressIdx === null && (
                        <p
                          className="mt-4 inline-block border-b pb-0.5 text-[11px] italic tracking-[0.06em]"
                          style={{
                            fontFamily: TITLE_FONT,
                            borderColor: BORDER_HAIRLINE,
                            color: ACCENT_PEARL_TAUPE,
                          }}
                        >
                          Chạm thử sắc màu
                        </p>
                      )}
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 6. LỊCH THÁNG & ĐẾM NGƯỢC (calendar — Chỉ 2 đường kẻ ngang mảnh trên Cotton, KHÔNG hộp ngoài & KHÔNG 4 ô hộp) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div
                      ref={calendarCardRef}
                      className="flex flex-col items-center px-2 py-2"
                    >
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-3"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Lịch Ngày Vui
                      </h2>

                      <p
                        className="text-sm uppercase tracking-[0.22em] mb-5"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: ACCENT_SAGE,
                        }}
                      >
                        Tháng {calendarData.monthText} · {calendarData.yearText}
                      </p>

                      {/* Khung Gallery viền kép cực mảnh (double hairline frame cách nhau 4px) */}
                      <div
                        data-gallery-double-frame="true"
                        className="w-full max-w-[368px] border p-1 mb-4"
                        style={{ borderColor: BORDER_HAIRLINE }}
                      >
                        <div
                          className="w-full border px-4 py-5 bg-[#FCFCFA]"
                          style={{ borderColor: BORDER_HAIRLINE }}
                        >
                          <div
                            className="grid grid-cols-7 gap-1 text-[10px] uppercase tracking-wider mb-2.5"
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
                            {calendarData.days.map((cell, idx) => {
                              const isStamped =
                                cell.day !== null && stampedDays.includes(cell.day);
                              return (
                                <div
                                  key={idx}
                                  className="relative flex h-11 items-center justify-center"
                                >
                                  {cell.day !== null &&
                                    (cell.isWedding ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          cell.day !== null &&
                                          handleWeddingDayStamp(cell.day)
                                        }
                                        aria-pressed={isStamped}
                                        aria-label={`Đóng dấu sáp lưu ngày cưới ${cell.day}`}
                                        className="relative flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                                      >
                                        <CalendarInkCircle
                                          active={calendarInkDrawn}
                                          reducedMotion={reduce}
                                        />
                                        {stampedDays.length === 0 && (
                                          <m.span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -inset-1 rounded-full border"
                                            style={{ borderColor: ACCENT_SAGE }}
                                            animate={
                                              reduce
                                                ? undefined
                                                : { scale: [1, 1.18, 1], opacity: [0.55, 0.12, 0.55] }
                                            }
                                            transition={
                                              reduce
                                                ? undefined
                                                : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                                            }
                                          />
                                        )}
                                        <span
                                          className="relative z-10 font-semibold"
                                          style={{ color: ACCENT_SAGE }}
                                        >
                                          {cell.day}
                                        </span>
                                        {isStamped && (
                                          <img
                                            src={`${ASSET_BASE}/pearl-wax-seal.webp`}
                                            alt=""
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -right-1.5 -top-1.5 z-20 h-5 w-5 object-contain drop-shadow-xs transition-transform duration-300 scale-100"
                                          />
                                        )}
                                      </button>
                                    ) : (
                                      <span
                                        className="relative z-10 font-normal"
                                        style={{ color: TEXT_PRIMARY }}
                                      >
                                        {cell.day}
                                      </span>
                                    ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <p
                        className="mb-5 text-[11px] tracking-[0.08em]"
                        style={{ color: stampedDays.length > 0 ? ACCENT_SAGE : TEXT_SECONDARY }}
                      >
                        {stampedDays.length > 0
                          ? "Đã đóng dấu sáp ngọc trai lưu ngày trọng đại"
                          : `Chạm ngày ${Number(dateParts.day) || 20} để đóng dấu sáp ngọc trai`}
                      </p>

                      {/* Bộ đếm ngược 1 dòng biên tập ngang thanh thoát có hairline trên/dưới */}
                      <div
                        data-editorial-countdown="true"
                        className="mb-6 flex w-full max-w-[400px] flex-wrap items-baseline justify-center gap-x-2 gap-y-1.5 border-y py-3.5 px-1"
                        style={{ borderColor: BORDER_HAIRLINE }}
                      >
                        {[
                          { label: "ngày", val: padCountdownUnit(countdown.days) },
                          { label: "giờ", val: padCountdownUnit(countdown.hours) },
                          { label: "phút", val: padCountdownUnit(countdown.minutes) },
                          { label: "giây", val: padCountdownUnit(countdown.seconds) },
                        ].map((item, idx) => (
                          <React.Fragment key={item.label}>
                            {idx > 0 && (
                              <span
                                aria-hidden="true"
                                className="text-xs select-none"
                                style={{ color: ACCENT_CHAMPAGNE }}
                              >
                                ·
                              </span>
                            )}
                            <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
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
                                className="text-[11px] font-normal tracking-[0.06em]"
                                style={{ fontFamily: BODY_FONT, color: TEXT_SECONDARY }}
                              >
                                {item.label}
                              </span>
                            </span>
                          </React.Fragment>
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
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-white"
                        style={{
                          borderColor: ACCENT_CHAMPAGNE,
                          color: TEXT_PRIMARY,
                        }}
                      >
                        <Calendar
                          className="h-3.5 w-3.5"
                          style={{ color: ACCENT_SAGE }}
                          aria-hidden="true"
                        />
                        <span>Lưu Vào Lịch</span>
                      </a>
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 7. HỘP QUÀ MỪNG CƯỚI 3 TRẠNG THÁI (gift — Đặt trực tiếp trên nền Cotton, KHÔNG đóng hộp) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-4"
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
                        className="relative my-1 h-44 w-44 sm:h-48 sm:w-48 cursor-pointer touch-manipulation transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Hộp quà mừng cưới"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain drop-shadow-[0_10px_22px_rgba(30,29,27,0.08)]"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border px-6 py-2.5 text-xs font-medium tracking-wide transition-colors cursor-pointer disabled:opacity-75"
                        style={{
                          backgroundColor: BG_MAT,
                          borderColor: ACCENT_SAGE,
                          color: ACCENT_SAGE,
                        }}
                      >
                        <DawnTapBeacon active={!giftTappedOnce} />
                        <span>Mở Hộp Quà Mừng</span>
                      </button>
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 8. XÁC NHẬN THAM DỰ (rsvp) */}
              {!hiddenSections.has("rsvp") && (
                <section
                  style={{ order: orderOf("rsvp") }}
                  className="w-full"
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
                      wrap: "bg-transparent text-[#232220]",
                      eyebrow: "text-[#6E7B68]",
                      heading:
                        "font-display font-normal tracking-wide text-[#232220] [font-synthesis:none]",
                      subtext: "text-[#726F67]",
                      card: "border border-[#DCD9D0] bg-[#FCFCFA] text-[#232220]",
                      input:
                        "rounded-none border-0 border-b border-[#C5B69C] bg-transparent px-0 text-[#232220] placeholder:text-[#726F67]/70 focus:border-[#6E7B68] focus:ring-0",
                      primaryBtn:
                        "bg-[#6E7B68] border-[#6E7B68] text-[#F7F7F5] hover:bg-[#5D6958] font-medium",
                      outlineBtn:
                        "border-[#C5B69C] bg-[#FCFCFA] text-[#232220] hover:bg-white",
                      alert: "border-[#C5B69C] bg-[#FCFCFA] text-[#232220]",
                      badge: "border-[#DCD9D0] bg-white text-[#6E7B68]",
                      optionBg: "#FFFFFF",
                      optionColor: "#232220",
                    }}
                  />
                </section>
              )}

              {/* 9. ALBUM ẢNH CƯỚI (album — Gallery Tạp Chí Seoul: 1 ảnh dọc lớn + thanh cuộn ngang 4:5 khoảng trắng rộng) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-center text-center"
                >
                  <MorningReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-2xl sm:text-3xl font-normal tracking-wide mb-2"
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
                          className="mb-6 text-[11px] tracking-[0.06em]"
                          style={{ color: TEXT_SECONDARY }}
                        >
                          Chạm ảnh để xem toàn màn hình
                        </p>
                      ) : (
                        <div className="mb-5" />
                      )}

                      {featuredAlbumPhoto && (
                        <button
                          type="button"
                          onClick={() => openAlbumLightbox(0)}
                          aria-label="Xem ảnh cưới nổi bật"
                          className="w-full cursor-pointer overflow-hidden shadow-[0_14px_34px_rgba(30,29,27,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                        >
                          <div className="aspect-[3/4] w-full overflow-hidden bg-[#F5F2EC]">
                            <img
                              src={featuredAlbumPhoto.url}
                              alt="Ảnh cưới nổi bật"
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 hover:scale-[1.03]"
                            />
                          </div>
                        </button>
                      )}

                      {horizontalGalleryPhotos.length > 0 && (
                        <div className="mt-6 w-full">
                          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 -mx-1 px-1">
                            {horizontalGalleryPhotos.map((photo, idx) => {
                              const originalIndex = idx + 1;
                              return (
                                <button
                                  key={photo.id || originalIndex}
                                  type="button"
                                  onClick={() => openAlbumLightbox(originalIndex)}
                                  aria-label={`Xem ảnh cưới ${originalIndex + 1}`}
                                  className="group relative w-[64%] max-w-[230px] shrink-0 snap-center cursor-pointer overflow-hidden bg-[#FCFCFA] p-1.5 text-left shadow-[0_8px_22px_rgba(35,34,32,0.06)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B69C]"
                                >
                                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#EFECE5]">
                                    <img
                                      src={photo.url}
                                      alt=""
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-105"
                                    />
                                  </div>
                                  <span
                                    className="mt-1.5 block text-[10px] tracking-[0.2em]"
                                    style={{ color: ACCENT_PEARL_TAUPE }}
                                  >
                                    {String(originalIndex + 1).padStart(2, "0")}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </MorningReveal>
                </section>
              )}

              {/* 10. ALBUM QR CHO KHÁCH (albumQr — Gated Standard+) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{
                      order: orderOf("albumQr"),
                      borderColor: BORDER_HAIRLINE,
                    }}
                    className="border-t pt-4"
                  >
                    <GuestAlbumQr
                      slug={effectiveWeddingSlug}
                      accentColor={ACCENT_SAGE}
                      textColor={TEXT_PRIMARY}
                      mutedColor={TEXT_SECONDARY}
                    />
                  </section>
                )}

              {/* FOOTER (order: 999) — Con dấu ngọc trai phát sáng khi RSVP thành công */}
              <footer
                style={{ order: 999, borderColor: BORDER_HAIRLINE }}
                className="flex flex-col items-center border-t pt-8 pb-6 text-center"
              >
                <div
                  className={cn(
                    "mb-4 rounded-full p-1 transition-all duration-700",
                    rsvpSubmittedGlow &&
                    "scale-110 shadow-[0_0_24px_rgba(197,182,156,0.65)] ring-4 ring-[#C5B69C]/40",
                    rsvpSubmittedGlow && !reduce && "animate-pulse",
                  )}
                >
                  <img
                    src={`${ASSET_BASE}/pearl-wax-seal.webp`}
                    alt="Dấu sáp ngọc trai"
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-14 object-contain"
                  />
                </div>

                <h3
                  className="text-xl sm:text-2xl font-normal mb-2"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                  }}
                >
                  Chân Thành Cảm Ơn
                </h3>

                <p
                  className="max-w-[360px] text-xs sm:text-sm leading-relaxed"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {data.ui?.thankYouBody ||
                    "Cảm ơn bạn đã dành thời gian chung vui và gửi lời chúc phúc tốt đẹp nhất đến gia đình chúng tôi."}
                </p>
              </footer>
            </>
          )}
        </main>
      </MorningScrollContext.Provider>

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

export default TinhKhoiBanMaiTemplate;
