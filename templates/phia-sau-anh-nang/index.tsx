"use client";

import * as React from "react";
import { Calendar, ChevronRight, MapPin } from "lucide-react";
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
   BẢNG MÀU & FONT CHÍNH THỨC: PHÍA SAU ÁNH NẮNG (Cinematic Korean Photobook)
   - Nền chính cát ấm / Ivory nắng chiều: #F4EFE6 phủ nhẹ bg-ivory-paper.webp (opacity 0.22)
   - Nền phụ Warm Sand: #EAE3D6 / #FBF8F3
   - Dải tương phản phim ảnh (Countdown Band): #2A2623 chữ #F4EFE6
   - Chữ chính Espresso: #2A2623 | Chữ phụ: #6B645D
   - Điểm nhấn: Dusty Sage #8B9382 & Muted Brown #A4927D
   - Đường kẻ tạp chí: rgba(164, 146, 125, 0.36)
   ============================================================ */

const BG_BASE = "#F4EFE6";
const BG_WARM = "#EAE3D6";
const BG_CARD = "#FBF8F3";
const BG_CONTRAST = "#2A2623";
const BORDER_RULE = "rgba(164, 146, 125, 0.36)";
const BORDER_TABLE = "#D8D0C4";
const TEXT_PRIMARY = "#2A2623";
const TEXT_SECONDARY = "#6B645D";
const ACCENT_SAGE = "#8B9382";
const ACCENT_BROWN = "#A4927D";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const EASE_CINEMATIC = [0.22, 1, 0.36, 1] as const;
const COVER_FINISH_MS = 1150;
const ASSET_BASE = "/templates/phia-sau-anh-nang";

const DEFAULT_DRESS_COLORS = ["#F4EFE6", "#D8D0C4", "#8B9382", "#A4927D"];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2021",
    title: "Ngày chúng mình gặp nhau",
    content:
      "Chiều nắng nhạt qua khung cửa kính quán cà phê nhỏ, câu chuyện đầu tiên kéo dài tới tận khi phố lên đèn.",
  },
  {
    year: "2024",
    title: "Những chuyến đi cùng nhau",
    content:
      "Từ những cung đường đầy gió đến góc phố quen ngày mưa, chỉ cần đi cạnh nhau thì nơi đâu cũng thành nhà.",
  },
  {
    year: "2027",
    title: "Lời hẹn của hai đứa",
    content:
      "Trân trọng đón chờ sự hiện diện của người thân và bạn bè trong ngày nắng đẹp nhất của chúng mình.",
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

interface SunlitScrollContextValue {
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}

const SunlitScrollContext = React.createContext<SunlitScrollContextValue>({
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

function SunlitReveal({
  children,
  className,
  delay = 0,
  distance = 16,
  duration = 0.78,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(SunlitScrollContext);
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
          reduce ? { duration: 0.01 } : { duration, delay, ease: EASE_CINEMATIC }
        }
        style={shown ? undefined : { willChange: "transform, opacity" }}
      >
        {children}
      </m.div>
    </div>
  );
}

/* ============================================================
   GỢI Ý CHẠM NHẤP NHÁY SUNLIT (SunlitTapBeacon)
   - IntersectionObserver -> 0% CPU ngoài viewport
   - Tự tắt sau lần chạm đầu tiên, tôn trọng useReducedMotion()
   ============================================================ */

function useSunlitInViewGate<T extends HTMLElement>(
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

function SunlitTapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [hostRef, inView] = useSunlitInViewGate<HTMLSpanElement>(active && !reduce);

  if (!active) return null;
  const shouldAnimate = inView && !reduce;

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={cn("pointer-events-none inline-flex items-center gap-1.5 select-none", className)}
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
        {shouldAnimate && (
          <m.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: ACCENT_BROWN }}
            initial={{ scale: 1, opacity: 0.72 }}
            animate={{ scale: [1, 2.5, 2.5], opacity: [0.72, 0, 0] }}
            transition={{ duration: 1.85, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full"
          style={{ backgroundColor: ACCENT_BROWN }}
        />
      </span>
      {label && (
        <span
          className="whitespace-nowrap text-[10px] font-medium tracking-[0.14em] uppercase"
          style={{ color: ACCENT_BROWN }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   CUỘN ẢNH ĐIỆN ẢNH (Cinematic Lookbook Cards)
   - Ban đầu ảnh sạch trọn vẹn 16:10
   - Chạm ảnh -> rèm lời tựa trượt lên từ chân ảnh hé lộ câu chuyện
   ============================================================ */

function CinematicLookbookStory({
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
  const [firstCardRef, firstInView] = useSunlitInViewGate<HTMLButtonElement>(
    !hasInteracted && !reduce,
  );

  if (milestones.length === 0) return null;

  const getPhoto = (idx: number, item: StoryMilestone) =>
    item.imageUrl?.trim() ||
    (albumPhotos.length > 0
      ? albumPhotos[idx % albumPhotos.length].url
      : fallbackPhotoUrl);

  const toggleReveal = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setHasInteracted(true);
    setRevealedMap((prev) => {
      const next = [...prev];
      next[idx] = !prev[idx];
      return next;
    });
  };

  return (
    <div className="flex w-full flex-col gap-8">
      {milestones.map((item, idx) => {
        const isOpen = Boolean(revealedMap[idx]);
        const photoUrl = getPhoto(idx, item);
        const chapterCode = String(idx + 1).padStart(2, "0");
        const showViewfinderCue = idx === 0 && !hasInteracted && !isOpen;

        return (
          <button
            key={`${idx}-${item.title}`}
            ref={idx === 0 ? firstCardRef : undefined}
            type="button"
            onClick={() => toggleReveal(idx)}
            data-cinematic-card={idx}
            aria-expanded={isOpen}
            aria-label={
              isOpen
                ? `Ẩn lời tựa chương ${chapterCode}`
                : `Chạm xem lời tựa chương ${chapterCode}: ${item.title}`
            }
            className="group relative w-full cursor-pointer touch-manipulation overflow-hidden bg-[#EAE3D6] text-left shadow-[0_12px_30px_rgba(42,38,35,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A4927D]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src={photoUrl}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.92] transition-transform duration-700 group-hover:scale-[1.02]"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(29, 26, 23, 0.58) 100%)",
                }}
              />

              <div
                className={cn(
                  "absolute inset-x-3.5 bottom-3 z-10 flex items-end justify-between gap-3 transition-opacity duration-300",
                  isOpen ? "opacity-0" : "opacity-100",
                )}
              >
                <div className="min-w-0 flex-1 text-left">
                  <span className="block text-[10px] tracking-[0.2em] text-[#EAE2D3]">
                    {chapterCode}
                    {item.year ? ` · ${item.year}` : ""}
                  </span>
                  <span
                    className="block truncate text-lg sm:text-xl font-normal italic leading-snug text-[#F4EFE6]"
                    style={{ fontFamily: TITLE_FONT, fontSynthesis: "none" }}
                  >
                    {item.title}
                  </span>
                </div>

                {showViewfinderCue ? (
                  <span className="relative inline-flex shrink-0 items-center px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F4EFE6] bg-[#2A2623]/75">
                    <span className="pointer-events-none absolute top-0 left-0 h-1.5 w-1.5 border-t border-l border-[#EAE2D3]" />
                    <span className="pointer-events-none absolute top-0 right-0 h-1.5 w-1.5 border-t border-r border-[#EAE2D3]" />
                    <span className="pointer-events-none absolute bottom-0 left-0 h-1.5 w-1.5 border-b border-l border-[#EAE2D3]" />
                    <span className="pointer-events-none absolute bottom-0 right-0 h-1.5 w-1.5 border-b border-r border-[#EAE2D3]" />
                    <span>Xem lời tựa</span>
                  </span>
                ) : (
                  <span className="shrink-0 pb-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F4EFE6]/85">
                    Lời tựa ↓
                  </span>
                )}
              </div>

              <m.div
                data-cinematic-curtain={idx}
                className="absolute inset-x-0 bottom-0 z-20 flex flex-col justify-between bg-[#F4EFE6]/96 px-5 py-4"
                animate={
                  isOpen
                    ? { y: "0%" }
                    : showViewfinderCue && firstInView && !reduce
                      ? { y: ["102%", "90%", "102%"] }
                      : { y: "102%" }
                }
                transition={
                  isOpen || !(showViewfinderCue && firstInView && !reduce)
                    ? { duration: reduce ? 0.01 : 0.45, ease: EASE_CINEMATIC }
                    : { duration: 1.8, repeat: Infinity, repeatDelay: 2.0, ease: "easeInOut" }
                }
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3
                    className="text-xl sm:text-2xl font-normal italic"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {item.title}
                  </h3>
                  <span
                    className="text-[10px] uppercase tracking-[0.18em]"
                    style={{ color: ACCENT_BROWN }}
                  >
                    {chapterCode}
                    {item.year ? ` · ${item.year}` : ""}
                  </span>
                </div>

                <p
                  className="mt-2 text-[13px] leading-[1.72]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {item.content}
                </p>

                <span
                  className="mt-2.5 text-[10px] tracking-[0.14em] uppercase"
                  style={{ color: ACCENT_SAGE }}
                >
                  Chạm lại để ngắm trọn ảnh ↓
                </span>
              </m.div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: PHÍA SAU ÁNH NẮNG
   ============================================================ */

export function PhiaSauAnhNangTemplate({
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
  const coverPhotoFrameRef = React.useRef<HTMLDivElement | null>(null);
  const sunlitVeilRef = React.useRef<HTMLDivElement | null>(null);
  const coverSlatsRef = React.useRef<HTMLDivElement | null>(null);
  const leftTornRef = React.useRef<HTMLDivElement | null>(null);
  const rightTornRef = React.useRef<HTMLDivElement | null>(null);
  const coverCtaRef = React.useRef<HTMLDivElement | null>(null);
  const coverBottomTextRef = React.useRef<HTMLDivElement | null>(null);
  const heroZoomRef = React.useRef<HTMLDivElement | null>(null);
  const heroSunbeamRef = React.useRef<HTMLDivElement | null>(null);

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

  // Vũ đạo mở bìa 1150ms (ZERO lặp ảnh): xé răng cưa giấy matte -> quét mành nắng & lụa sáng vàng ấm vào Hero Photobook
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

      // Pha 1 (0–280ms): Nút CTA + chữ bìa mờ êm
      const textFade = 1 - easeOutCubic(clamp01(elapsed / 250));
      if (coverCtaRef.current) {
        const ctaScale = 1 - 0.04 * (1 - textFade);
        coverCtaRef.current.style.opacity = String(textFade.toFixed(3));
        coverCtaRef.current.style.transform = `scale3d(${ctaScale.toFixed(4)}, ${ctaScale.toFixed(4)}, 1)`;
      }
      if (coverBottomTextRef.current) {
        coverBottomTextRef.current.style.opacity = String(textFade.toFixed(3));
      }

      // Pha 2 (0–400ms): Hai nửa dải giấy xé răng cưa tách sang hai bên kèm độ nghiêng hữu cơ
      const tearT = easeOutCubic(clamp01(elapsed / 380));
      const tearX = 62 * tearT;
      const tearTilt = 4.6 * tearT;
      const tearOpacity = 1 - easeOutCubic(clamp01((elapsed - 200) / 210));
      if (leftTornRef.current) {
        leftTornRef.current.style.transform = `translate3d(${(-tearX).toFixed(2)}%, ${(10 * tearT).toFixed(1)}px, 0px) rotate(${(-tearTilt).toFixed(2)}deg)`;
        leftTornRef.current.style.opacity = String(tearOpacity.toFixed(3));
      }
      if (rightTornRef.current) {
        rightTornRef.current.style.transform = `translate3d(${tearX.toFixed(2)}%, ${(10 * tearT).toFixed(1)}px, 0px) rotate(${tearTilt.toFixed(2)}deg)`;
        rightTornRef.current.style.opacity = String(tearOpacity.toFixed(3));
      }

      // Pha 3 (240–1150ms): Bìa ảnh thu nhẹ & tan qua lớp màng ánh nắng vàng ấm để bàn giao vào Hero Full-Bleed Photobook (không lặp 2 ảnh)
      const unveilT = easeInOutCubic(clamp01((elapsed - 240) / 680));
      if (coverPhotoFrameRef.current) {
        const photoScale = 1.0 - 0.08 * unveilT;
        const photoOp = 1 - easeOutCubic(clamp01((elapsed - 320) / 480));
        coverPhotoFrameRef.current.style.transform = `scale3d(${photoScale.toFixed(4)}, ${photoScale.toFixed(4)}, 1)`;
        coverPhotoFrameRef.current.style.opacity = String(photoOp.toFixed(3));
      }

      if (coverSlatsRef.current) {
        const slatsT = easeOutCubic(clamp01((elapsed - 220) / 560));
        const slatScaleY = 1 - 0.85 * slatsT;
        coverSlatsRef.current.style.transform = `scale3d(1, ${slatScaleY.toFixed(4)}, 1)`;
        coverSlatsRef.current.style.opacity = String((1 - slatsT).toFixed(3));
      }

      if (sunlitVeilRef.current) {
        const flashCurve = Math.sin(clamp01((elapsed - 240) / 760) * Math.PI);
        sunlitVeilRef.current.style.opacity = String((0.88 * flashCurve).toFixed(3));
      }

      if (coverBackdropRef.current) {
        const bgFade = 1 - easeOutCubic(clamp01((elapsed - 640) / 480));
        coverBackdropRef.current.style.opacity = String(bgFade.toFixed(3));
      }

      if (heroZoomRef.current) {
        const heroFade = easeOutCubic(clamp01((elapsed - 420) / 580));
        const heroScale = 1.04 - 0.04 * heroFade;
        heroZoomRef.current.style.opacity = String(heroFade.toFixed(3));
        heroZoomRef.current.style.transform = `scale3d(${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}, 1)`;
      }

      if (heroSunbeamRef.current) {
        const rayT = clamp01((elapsed - 460) / 680);
        const sweepX = -115 + 255 * easeInOutCubic(rayT);
        const rayOpacity = rayT > 0 && rayT < 1 ? Math.sin(rayT * Math.PI) * 0.78 : 0;
        heroSunbeamRef.current.style.transform = `translate3d(${sweepX.toFixed(1)}%, 0px, 0px) rotate(14deg)`;
        heroSunbeamRef.current.style.opacity = String(rayOpacity.toFixed(3));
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

    playCoverSfx("sunlit-torn-matte", { muted: sfxMuted });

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
    sfxType: "sunlit-linen-gift",
    muted: sfxMuted,
    delayMs: reduce ? 150 : 700,
    reducedMotionDelayMs: 150,
  });

  const [giftOpeningMid, setGiftOpeningMid] = React.useState(false);
  const [giftTappedOnce, setGiftTappedOnce] = React.useState(false);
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

  // Nhún sáng nhánh hoa footer khi gửi RSVP thành công
  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

  // Dải thẻ mẫu màu Dresscode (tương tác nhô nhẹ, KHÔNG in mã màu/tên màu)
  const [selectedDressIdx, setSelectedDressIdx] = React.useState<number | null>(null);
  const handleSwatchTap = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    setSelectedDressIdx((prev) => (prev === idx ? null : idx));
  };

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

    const eventsByDay = new Map<number, WeddingEvent[]>();
    visibleEvents.forEach((evt) => {
      const evtStr = evt.startsAt || data.date;
      if (!evtStr) return;
      const evtYmd = extractHcmYmd(evtStr);
      if (evtYmd && evtYmd.year === year && evtYmd.month === month) {
        const list = eventsByDay.get(evtYmd.day) ?? [];
        list.push(evt);
        eventsByDay.set(evtYmd.day, list);
      }
    });
    if (eventsByDay.size === 0 && visibleEvents[0]) {
      eventsByDay.set(fallbackDay, [visibleEvents[0]]);
    }

    const firstDayIndex = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const days: Array<{ day: number | null; events: WeddingEvent[] }> = [];
    for (let i = 0; i < firstDayIndex; i++) days.push({ day: null, events: [] });
    for (let i = 1; i <= totalDays; i++) {
      days.push({ day: i, events: eventsByDay.get(i) ?? [] });
    }

    const primaryDay = primaryYmd?.day ?? fallbackDay;
    return {
      monthText: String(month + 1).padStart(2, "0"),
      yearText: String(year),
      primaryDay,
      days,
    };
  }, [eventDateStr, visibleEvents, data.date, dateParts.day]);

  const [selectedCalDay, setSelectedCalDay] = React.useState<number | null>(null);
  const hasInkCircled = selectedCalDay !== null;
  const activeCalendarDay = selectedCalDay ?? calendarData.primaryDay;
  const activeCalendarEvents = React.useMemo(() => {
    const cell = calendarData.days.find((d) => d.day === activeCalendarDay);
    return cell?.events.length ? cell.events : visibleEvents.slice(0, 1);
  }, [activeCalendarDay, calendarData.days, visibleEvents]);

  const handleCalendarDayTap = (day: number) => {
    playInteractionSfx("paper-settle", { muted: sfxMuted });
    setSelectedCalDay(day);
  };

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [hasOpenedAlbum, setHasOpenedAlbum] = React.useState(false);

  const openAlbumLightbox = React.useCallback((idx: number) => {
    setHasOpenedAlbum(true);
    setLightboxIndex(idx);
  }, []);

  const groomName = data.couple?.groomName || "Minh Quân";
  const brideName = data.couple?.brideName || "Thảo Vy";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const coupleDisplayName = `${groomName} & ${brideName}`;
  const coverEyebrow = data.ui?.eyebrow || "Thiệp mời tham dự lễ cưới";
  const hasHeroPhoto = Boolean(data.photos?.heroUrl?.trim());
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
  const lookbookPairPhotos = albumPhotos.slice(1);

  return (
    <div
      ref={rootRef}
      data-template-id="phia-sau-anh-nang"
      className={cn(
        "relative w-full antialiased selection:bg-[#A99A87]/25 selection:text-[#292927]",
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
      {/* Lớp nền giấy mỹ thuật Ivory White phủ nhẹ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-ivory-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.22,
        }}
      />

      {/* Film grain tĩnh siêu mịn CSS */}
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
          title={data.music.title || "Giai điệu nắng chiều"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          R3 — BÌA MỞ MÀNH NẮNG & XÉ GIẤY MATTE (60fps, ZERO backdrop-blur, ZERO lặp ảnh)
          ============================================================ */}
      {!coverGone && (
        <div
          key="sunlit-torn-matte-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col justify-end overflow-hidden select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Nền ivory bàn giao cuối pha mở */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: BG_BASE,
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          />

          {/* Toàn ảnh bìa full-cover + vệt bóng cửa chớp nắng xiên gobo */}
          <div
            ref={coverPhotoFrameRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            style={{
              transform: "scale3d(1, 1, 1)",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "transform, opacity",
            }}
          >
            {hasHeroPhoto ? (
              <img
                src={heroPhotoUrl}
                alt=""
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  backgroundColor: BG_BASE,
                  backgroundImage: `url(${ASSET_BASE}/bg-ivory-paper.webp)`,
                  backgroundSize: "cover",
                }}
              />
            )}

            {/* Lớp gradient đáy bảo đảm chữ rõ nét hoàn toàn + KHÔNG đè lên mặt ở phần trên ảnh */}
            <div
              className="absolute inset-0"
              style={{
                background: hasHeroPhoto
                  ? "linear-gradient(180deg, rgba(29,29,27,0.08) 0%, rgba(29,29,27,0.04) 44%, rgba(29,29,27,0.72) 100%)"
                  : "none",
              }}
            />

            {/* Vệt sáng & bóng cửa chớp nắng xiên gobo chiều tà (thuần GPU CSS, không backdrop-blur) */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(124deg, rgba(255,244,218,0.18) 0%, transparent 18%, rgba(28,26,23,0.16) 29%, transparent 42%, rgba(255,244,218,0.14) 56%, transparent 72%, rgba(28,26,23,0.15) 86%, transparent 100%)",
              }}
            />
          </div>

          {/* 5 dải sáng mành nắng mềm (gradient rộng không sắc cạnh) mở dần khi rách giấy */}
          <div
            ref={coverSlatsRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-15 flex flex-col justify-around py-6"
            style={{
              transform: "scale3d(1, 1, 1)",
              opacity: 1,
              transformOrigin: "center top",
              willChange: "transform, opacity",
            }}
          >
            {Array.from({ length: 4 }).map((_, sIdx) => (
              <div
                key={sIdx}
                className="h-12 w-full -rotate-6"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(255, 245, 224, 0.09) 50%, transparent 100%)",
                }}
              />
            ))}
          </div>

          {/* Lớp màng ánh nắng vàng ấm bừng sáng bàn giao mượt sang Hero Photobook */}
          <div
            ref={sunlitVeilRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                "linear-gradient(135deg, rgba(250, 244, 232, 0.92) 0%, rgba(246, 245, 240, 0.96) 55%, rgba(236, 234, 228, 0.95) 100%)",
              opacity: 0,
              willChange: "opacity",
            }}
          />

          {/* Phần chân bìa (sạch mặt hoàn toàn): Eyebrow + Ngày + Tên cặp đôi + Dải giấy xé hữu cơ */}
          <div className="relative z-30 flex flex-col items-center px-4 pb-9 sm:pb-12 text-center">
            <div
              ref={coverBottomTextRef}
              className="flex flex-col items-center"
              style={{
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "opacity",
              }}
            >
              <p
                className="mb-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-medium drop-shadow-xs"
                style={{ color: hasHeroPhoto ? "rgba(246,245,240,0.92)" : TEXT_SECONDARY }}
              >
                {coverEyebrow} · {dateParts.day || "20"}.{dateParts.month || "03"}.
                {dateParts.year || "2027"}
              </p>

              <h2
                className="mb-4 flex flex-col items-center px-2 text-[38px] sm:text-[46px] leading-[1.25] font-normal tracking-normal drop-shadow-sm"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSynthesis: "none",
                  color: hasHeroPhoto ? "#F6F5F0" : TEXT_PRIMARY,
                }}
              >
                <span className="block">{groomName}</span>
                <span
                  className="my-0.5 block text-[0.58em] leading-none font-normal opacity-90"
                  style={{ color: hasHeroPhoto ? "#EAE2D3" : ACCENT_BROWN }}
                >
                  &amp;
                </span>
                <span className="block">{brideName}</span>
              </h2>

              {guestName && guestName.trim().length > 0 && (
                <p
                  className="mb-3.5 text-xs tracking-[0.12em] drop-shadow-xs"
                  style={{
                    color: hasHeroPhoto ? "rgba(246,245,240,0.92)" : TEXT_SECONDARY,
                  }}
                >
                  Thân gửi: {guestName}
                </p>
              )}
            </div>

            {/* Dải giấy xé torn-paper-matte nguyên dải khi đóng, tách 2 nửa răng cưa khi mở */}
            <div className="relative flex w-full max-w-[330px] items-center justify-center py-2">
              {!isOpening ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
                  <img
                    src={`${ASSET_BASE}/torn-paper-matte.webp`}
                    alt=""
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-fill drop-shadow-md"
                  />
                </div>
              ) : (
                <>
                  <div
                    ref={leftTornRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      clipPath: "polygon(0 0, 52% 0, 48% 22%, 53% 45%, 47% 70%, 52% 100%, 0 100%)",
                      WebkitClipPath: "polygon(0 0, 52% 0, 48% 22%, 53% 45%, 47% 70%, 52% 100%, 0 100%)",
                      opacity: reduce ? 0 : 1,
                      transition: reduce ? "opacity 0.16s ease" : undefined,
                      willChange: "transform, opacity",
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/torn-paper-matte.webp`}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-fill drop-shadow-md"
                    />
                  </div>

                  <div
                    ref={rightTornRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      clipPath: "polygon(52% 0, 100% 0, 100% 100%, 52% 100%, 47% 70%, 53% 45%, 48% 22%)",
                      WebkitClipPath: "polygon(52% 0, 100% 0, 100% 100%, 52% 100%, 47% 70%, 53% 45%, 48% 22%)",
                      opacity: reduce ? 0 : 1,
                      transition: reduce ? "opacity 0.16s ease" : undefined,
                      willChange: "transform, opacity",
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/torn-paper-matte.webp`}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-fill drop-shadow-md"
                    />
                  </div>
                </>
              )}

              <div
                ref={coverCtaRef}
                className="relative z-20 flex w-full justify-center px-6 py-2.5"
                style={{ willChange: "transform, opacity" }}
              >
                <button
                  type="button"
                  data-cover-open="true"
                  onClick={handleOpenCover}
                  disabled={isOpening}
                  className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-[2px] px-4 py-1.5 text-xs font-medium tracking-[0.16em] uppercase transition-transform duration-200 hover:scale-[1.02] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A99A87]"
                  style={{ color: TEXT_PRIMARY }}
                >
                  <SunlitTapBeacon active={!isOpening} />
                  <span>Chạm để mở thiệp</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          R4 — THÂN THIỆP 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER + FOOTER
          ============================================================ */}
      <SunlitScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-16 px-5 pb-16 sm:gap-20 sm:px-7 sm:pb-20",
            "pt-0",
          )}
        >
          {/* 1. HERO (order: -1) — Full-Bleed Sách Ảnh Điện Ảnh (khác biệt hoàn toàn khung viền) */}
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
              {/* Ảnh tràn viền ngang Full-Bleed 68–80dvh + dải chuyển sắc chân ảnh cực dịu */}
              <div className="relative -mx-5 sm:-mx-7 w-[calc(100%+2.5rem)] sm:w-[calc(100%+3.5rem)] overflow-hidden">
                {hasHeroPhoto ? (
                  <div className="relative h-[68dvh] min-h-[420px] max-h-[600px] w-full overflow-hidden">
                    <img
                      src={heroPhotoUrl}
                      alt={`${groomFullName} & ${brideFullName}`}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.92]"
                    />

                    {/* Vệt nắng xiên ấm */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(125deg, rgba(255,244,218,0.16) 0%, transparent 45%, rgba(42,38,35,0.05) 100%)",
                      }}
                    />

                    {/* Chuyển sắc cát ấm ở chân ảnh hòa tan mượt xuống nền #F4EFE6 */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(244,239,230,0) 0%, rgba(244,239,230,0.82) 72%, #F4EFE6 100%)",
                      }}
                    />

                    {/* Tia nắng quét chéo khi mở bìa */}
                    {!coverGone && (
                      <div
                        ref={heroSunbeamRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-y-8 left-0 w-2/3"
                        style={{
                          background:
                            "linear-gradient(108deg, transparent 0%, rgba(255, 248, 232, 0.62) 50%, transparent 100%)",
                          opacity: 0,
                          transform: "translate3d(-115%, 0px, 0px) rotate(14deg)",
                          willChange: "transform, opacity",
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div
                    className="flex h-[56dvh] min-h-[360px] w-full flex-col items-center justify-center px-6"
                    style={{ backgroundColor: BG_WARM }}
                  />
                )}
              </div>

              <div className="relative -mt-8 z-10 flex w-full flex-col items-center">
                <p
                  className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-medium"
                  style={{ color: ACCENT_BROWN }}
                >
                  {coverEyebrow} · {dateParts.day || "20"}.{dateParts.month || "03"}.
                  {dateParts.year || "2027"}
                </p>

                <h1
                  className="mt-4 flex flex-col items-center px-2 text-[40px] sm:text-[48px] leading-[1.25] font-normal tracking-normal"
                  style={{
                    fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                    fontSynthesis: "none",
                    color: TEXT_PRIMARY,
                  }}
                >
                  <span>{groomFullName}</span>
                  <span
                    className="my-0.5 text-[0.58em] leading-none font-normal opacity-85"
                    style={{ color: ACCENT_SAGE }}
                  >
                    &amp;
                  </span>
                  <span>{brideFullName}</span>
                </h1>

                {data.quote && (
                  <p
                    className="mt-5 max-w-[380px] text-[13px] sm:text-sm italic leading-[1.78]"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: TEXT_SECONDARY,
                    }}
                  >
                    &ldquo;{data.quote}&rdquo;
                  </p>
                )}

                <img
                  src={`${ASSET_BASE}/calla-lily-sprig.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="mt-6 h-16 w-auto object-contain opacity-85"
                />
              </div>
            </div>
          </section>

          {coverGone && (
            <>
              {/* 2. GIA ĐÌNH HAI BÊN (family) — Căn giữa thanh thoát như trang lời đề từ sách ảnh (KHÔNG đóng hộp) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-8"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div className="flex w-full max-w-[420px] flex-col gap-7 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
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
                            className="flex flex-1 flex-col items-center text-center"
                          >
                            {idx === 1 && (
                              <span
                                aria-hidden="true"
                                className="mb-6 h-[1px] w-12 sm:hidden"
                                style={{ backgroundColor: BORDER_RULE }}
                              />
                            )}
                            <span
                              className="block text-[10px] uppercase tracking-[0.22em] font-medium mb-2.5"
                              style={{ color: ACCENT_SAGE }}
                            >
                              {side.sideLabel}
                            </span>
                            <div
                              className="flex flex-col gap-0.5 text-[13px] sm:text-sm leading-[1.78]"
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

                            <div className="mt-3.5 flex flex-col items-center">
                              <span
                                className="block text-[10px] uppercase tracking-[0.16em]"
                                style={{ color: ACCENT_BROWN }}
                              >
                                {side.roleLabel}
                              </span>
                              <span
                                className="mt-0.5 block text-xl font-normal"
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
                  </SunlitReveal>
                </section>
              )}

              {/* 3. THỜI GIAN & ĐỊA ĐIỂM (map) — Ảnh cắt ngang điện ảnh 21:9 + Dòng thời gian nắng ấm */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      {/* Khung ảnh cắt ngang tỷ lệ điện ảnh 21:9 làm dải chuyển cảnh */}
                      <div
                        data-cinematic-banner="true"
                        className="mb-8 w-full overflow-hidden shadow-[0_10px_26px_rgba(42,38,35,0.08)]"
                        style={{ backgroundColor: BG_WARM }}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden">
                          <img
                            src={albumPhotos[0]?.url || heroPhotoUrl}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_18%] contrast-[0.98] saturate-[0.9]"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(120deg, rgba(255,244,218,0.14) 0%, transparent 55%, rgba(42,38,35,0.16) 100%)",
                            }}
                          />
                        </div>
                      </div>

                      <div
                        className="relative flex w-full max-w-[440px] flex-col gap-8 border-l pl-5 sm:pl-7 text-left"
                        style={{ borderColor: BORDER_RULE }}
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

                          return (
                            <div key={evt.id || `event-${idx}`} className="relative">
                              {/* Điểm chấm trục thời gian */}
                              <span
                                aria-hidden="true"
                                className="absolute -left-[25px] sm:-left-[33px] top-2.5 h-2 w-2 rounded-full"
                                style={{ backgroundColor: ACCENT_SAGE }}
                              />

                              <div className="flex items-baseline justify-between gap-2 mb-1">
                                <span
                                  className="text-3xl leading-none font-normal"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: ACCENT_SAGE,
                                  }}
                                >
                                  {evtParts.time || "10:00"}
                                </span>
                                <span
                                  className="text-[11px] uppercase tracking-[0.16em]"
                                  style={{ color: ACCENT_BROWN }}
                                >
                                  {evtParts.weekday} · {evtParts.day}.{evtParts.month}.{evtParts.year}
                                </span>
                              </div>

                              <h3
                                className="text-2xl font-normal italic mb-1"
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

                              {cleanLunar && (
                                <p className="mb-2 text-xs italic" style={{ color: TEXT_SECONDARY }}>
                                  ({cleanLunar})
                                </p>
                              )}

                              {evt.venueName && (
                                <p className="text-sm font-medium" style={{ color: TEXT_PRIMARY }}>
                                  {evt.venueName}
                                </p>
                              )}
                              {evt.venueAddress && (
                                <p className="mt-1 text-xs leading-[1.72]" style={{ color: TEXT_SECONDARY }}>
                                  {evt.venueAddress}
                                </p>
                              )}

                              <div className="mt-3.5">
                                {directionsUrl && (
                                <a
                                  href={directionsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[2px] border bg-white/80 px-4 py-1.5 text-xs font-medium tracking-wide transition-colors hover:bg-white"
                                  style={{
                                    borderColor: ACCENT_BROWN,
                                    color: TEXT_PRIMARY,
                                  }}
                                >
                                  <MapPin
                                    className="h-3.5 w-3.5"
                                    style={{ color: ACCENT_SAGE }}
                                    aria-hidden="true"
                                  />
                                  <span>Chỉ Đường Google Maps</span>
                                </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </SunlitReveal>
                </section>
              )}

              {/* 4. CHUYỆN CHÚNG MÌNH (story — Cuộn Ảnh Điện Ảnh mở rèm lời tựa, độc quyền Standard) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="relative flex flex-col items-center">
                      <img
                        src={`${ASSET_BASE}/white-tulip-olive.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none mb-2 h-20 w-[56px] object-contain opacity-90"
                      />

                      <h2
                        className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-7 text-center"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>

                      <CinematicLookbookStory
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </SunlitReveal>
                </section>
              )}

              {/* 5. TRANG PHỤC THAM DỰ (dresscode — Dải thanh màu ngang mảnh, KHÔNG hộp & KHÔNG mã màu) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Trang Phục Tham Dự
                      </h2>

                      <div className="flex items-stretch justify-center gap-1.5 rounded-[2px] p-1 bg-[#FAF9F5]/80 shadow-xs">
                        {dressColors.map((hex, idx) => {
                          const isSelected = selectedDressIdx === idx;
                          return (
                            <button
                              key={`${hex}-${idx}`}
                              type="button"
                              onClick={() => handleSwatchTap(idx)}
                              aria-pressed={isSelected}
                              aria-label={`Sắc màu trang phục ${idx + 1}`}
                              className="h-8 w-12 sm:w-14 cursor-pointer touch-manipulation rounded-[1px] border transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A99A87]"
                              style={{
                                backgroundColor: hex,
                                borderColor: isSelected ? ACCENT_SAGE : "rgba(41, 41, 39, 0.12)",
                                transform: isSelected
                                  ? "translate3d(0px, -4px, 0px) scale3d(1.06, 1.12, 1)"
                                  : "translate3d(0px, 0px, 0px)",
                              }}
                            />
                          );
                        })}
                      </div>

                      {selectedDressIdx === null && (
                        <p
                          className="mt-4 inline-block border-b pb-0.5 text-[11px] italic tracking-[0.06em]"
                          style={{
                            fontFamily: TITLE_FONT,
                            borderColor: "rgba(164, 146, 125, 0.55)",
                            color: ACCENT_BROWN,
                          }}
                        >
                          Chạm chọn sắc nắng
                        </p>
                      )}
                    </div>
                  </SunlitReveal>
                </section>
              )}

              {/* 6. LỊCH THÁNG & ĐẾM NGƯỢC (calendar — Thoáng không đóng hộp, chạm vẽ vòng mực bung note giấy xé) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-3"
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

                      {/* Lịch bàn chỉ kẻ đường ngang mảnh + Watermark số tháng khổng lồ phía sau */}
                      <div
                        className="relative w-full max-w-[360px] overflow-hidden border-y py-5"
                        style={{ borderColor: BORDER_TABLE }}
                      >
                        <span
                          aria-hidden="true"
                          data-calendar-watermark="true"
                          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center select-none text-[104px] sm:text-[120px] leading-none font-normal italic opacity-[0.06]"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: TEXT_PRIMARY,
                          }}
                        >
                          {calendarData.monthText}
                        </span>

                        <div
                          className="relative z-10 grid grid-cols-7 gap-1 border-b pb-2 mb-2 text-[10px] uppercase tracking-wider"
                          style={{
                            color: TEXT_SECONDARY,
                            borderColor: BORDER_TABLE,
                          }}
                        >
                          <span>T2</span>
                          <span>T3</span>
                          <span>T4</span>
                          <span>T5</span>
                          <span>T6</span>
                          <span>T7</span>
                          <span>CN</span>
                        </div>
                        <div className="relative z-10 grid grid-cols-7 gap-1 text-xs sm:text-sm">
                          {calendarData.days.map((cell, idx) => {
                            const hasEvent = cell.day !== null && cell.events.length > 0;
                            const isPrimary = cell.day === calendarData.primaryDay;
                            const isInkDrawn = hasInkCircled && cell.day === activeCalendarDay;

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
                                        cell.day !== null && handleCalendarDayTap(cell.day)
                                      }
                                      aria-pressed={isInkDrawn}
                                      aria-label={`Chạm khoanh tròn ngày cưới ${cell.day}`}
                                      className="relative flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A99A87]"
                                      style={{
                                        backgroundColor: isPrimary && !isInkDrawn ? "rgba(236,234,228,0.65)" : "transparent",
                                        color: TEXT_PRIMARY,
                                      }}
                                    >
                                      {!isInkDrawn && (
                                        <span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute inset-0.5 rounded-full border border-dashed"
                                          style={{ borderColor: ACCENT_BROWN }}
                                        />
                                      )}

                                      {!hasInkCircled && (
                                        <m.span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                          style={{ borderColor: ACCENT_BROWN }}
                                          animate={
                                            reduce
                                              ? undefined
                                              : { opacity: [0.25, 0.85, 0.25], scale: [1, 1.12, 1] }
                                          }
                                          transition={
                                            reduce
                                              ? undefined
                                              : { duration: 2.1, repeat: Infinity, ease: "easeInOut" }
                                          }
                                        />
                                      )}

                                      <svg
                                        viewBox="0 0 40 40"
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                                      >
                                        <path
                                          d="M 20 3 C 30 3, 37 10, 36 20 C 35 30, 29 37, 19 36 C 9 35, 3 28, 4 19 C 5 10, 12 4, 21 5"
                                          fill="none"
                                          stroke={ACCENT_SAGE}
                                          strokeWidth="2.2"
                                          strokeLinecap="round"
                                          strokeDasharray="130"
                                          strokeDashoffset={isInkDrawn ? "0" : "130"}
                                          style={{
                                            transition: reduce
                                              ? "none"
                                              : "stroke-dashoffset 0.56s cubic-bezier(0.22, 1, 0.36, 1)",
                                          }}
                                        />
                                      </svg>

                                      <span className={cn("relative z-10", (isInkDrawn || isPrimary) && "font-semibold")}>
                                        {cell.day}
                                      </span>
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

                      {!hasInkCircled && (
                        <p
                          className="mt-4 mb-5 inline-block border-b pb-0.5 text-[11px] italic tracking-[0.06em]"
                          style={{
                            borderColor: "rgba(164, 146, 125, 0.5)",
                            color: ACCENT_BROWN,
                          }}
                        >
                          Chạm ngày {calendarData.primaryDay} để khoanh tròn bút mực
                        </p>
                      )}

                      {activeCalendarEvents.length > 0 && (
                        <div
                          data-calendar-note="true"
                          className={cn(
                            "relative w-full max-w-[360px] overflow-hidden transition-all duration-500 ease-out",
                            hasInkCircled
                              ? "mt-4 mb-6 px-5 py-3.5 opacity-100 max-h-48 scale-100"
                              : "mt-0 mb-2 px-5 py-0 opacity-0 max-h-0 scale-95 pointer-events-none",
                          )}
                        >
                          <img
                            src={`${ASSET_BASE}/torn-paper-matte.webp`}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-95"
                          />
                          <div className="relative z-10 flex flex-col gap-1">
                            {activeCalendarEvents.map((evt, eIdx) => {
                              const evtParts = formatWeddingDateParts(
                                evt.startsAt || eventDateStr,
                              );
                              return (
                                <div key={evt.id || eIdx} className="text-xs leading-relaxed">
                                  <span
                                    className="font-medium"
                                    style={{ color: TEXT_PRIMARY }}
                                  >
                                    {evt.title || "Lễ Thành Hôn"}
                                  </span>
                                  <span style={{ color: TEXT_SECONDARY }}>
                                    {" "}
                                    · {evtParts.time} · {evt.venueName}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Dải tương phản tối toàn khổ Charcoal Espresso #2A2623 cho Đếm ngược */}
                      <div
                        data-espresso-countdown-band="true"
                        className="mt-7 -mx-5 sm:-mx-7 w-[calc(100%+2.5rem)] sm:w-[calc(100%+3.5rem)] px-5 py-9 sm:py-10 text-center"
                        style={{ backgroundColor: BG_CONTRAST, color: BG_BASE }}
                      >
                        <p
                          className="mb-5 text-[10px] uppercase tracking-[0.24em]"
                          style={{ fontFamily: BODY_FONT, color: "#C8B9A6" }}
                        >
                          Đếm Ngược Tới Ngày Chung Đôi
                        </p>

                        <div className="mx-auto mb-6 flex w-full max-w-[360px] items-center justify-center">
                          {[
                            { label: "Ngày", val: padCountdownUnit(countdown.days) },
                            { label: "Giờ", val: padCountdownUnit(countdown.hours) },
                            { label: "Phút", val: padCountdownUnit(countdown.minutes) },
                            { label: "Giây", val: padCountdownUnit(countdown.seconds) },
                          ].map((item, idx) => (
                            <React.Fragment key={item.label}>
                              {idx > 0 && (
                                <span
                                  aria-hidden="true"
                                  className="h-9 w-[1px] shrink-0"
                                  style={{ backgroundColor: "rgba(244, 239, 230, 0.16)" }}
                                />
                              )}
                              <div className="flex flex-1 flex-col items-center justify-center px-1">
                                <span
                                  className="text-[30px] sm:text-[36px] leading-none font-normal tabular-nums"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: BG_BASE,
                                  }}
                                >
                                  {item.val}
                                </span>
                                <span
                                  className="mt-2 text-[10px] font-normal uppercase tracking-[0.18em]"
                                  style={{ fontFamily: BODY_FONT, color: "#C8B9A6" }}
                                >
                                  {item.label}
                                </span>
                              </div>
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
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-white/10"
                          style={{
                            borderColor: "rgba(200, 185, 166, 0.55)",
                            color: BG_BASE,
                          }}
                        >
                          <Calendar
                            className="h-3.5 w-3.5"
                            style={{ color: "#C8B9A6" }}
                            aria-hidden="true"
                          />
                          <span>Lưu Vào Lịch</span>
                        </a>
                      </div>
                    </div>
                  </SunlitReveal>
                </section>
              )}

              {/* 7. HỘP QUÀ MỪNG CƯỚI (gift — Đặt trực tiếp lên nền nắng Ivory, KHÔNG đóng hộp) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-4"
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
                        className="relative my-1 h-44 w-44 cursor-pointer touch-manipulation transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A99A87]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Hộp quà mừng cưới"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain drop-shadow-[0_10px_22px_rgba(41,41,39,0.09)]"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="mt-4 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[2px] border px-6 py-2.5 text-xs font-medium tracking-wide transition-colors disabled:opacity-75"
                        style={{
                          backgroundColor: BG_CARD,
                          borderColor: ACCENT_SAGE,
                          color: ACCENT_SAGE,
                        }}
                      >
                        <span>{giftTappedOnce ? "Mở Hộp Quà Mừng" : "Chạm Mở Hộp Quà Mừng"}</span>
                      </button>
                    </div>
                  </SunlitReveal>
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
                      wrap: "bg-transparent text-[#2A2623]",
                      eyebrow: "text-[#8B9382]",
                      heading:
                        "font-display font-normal italic tracking-wide text-[#2A2623] [font-synthesis:none]",
                      subtext: "text-[#6B645D]",
                      card: "border border-[#D8D0C4] bg-[#FBF8F3] text-[#2A2623]",
                      input:
                        "rounded-none border-0 border-b border-[#A4927D] bg-transparent px-0 text-[#2A2623] placeholder:text-[#6B645D]/70 focus:border-[#8B9382] focus:ring-0",
                      primaryBtn:
                        "bg-[#2A2623] border-[#2A2623] text-[#F4EFE6] hover:bg-[#3B3632] font-medium rounded-[2px]",
                      outlineBtn:
                        "border-[#A4927D] bg-[#FBF8F3] text-[#2A2623] hover:bg-white rounded-[2px]",
                      alert: "border-[#A4927D] bg-[#FBF8F3] text-[#2A2623]",
                      badge: "border-[#D8D0C4] bg-white text-[#8B9382]",
                      optionBg: "#FFFFFF",
                      optionColor: "#2A2623",
                    }}
                  />
                </section>
              )}

              {/* 9. ALBUM ẢNH CƯỚI (album — Editorial Lookbook Bất Đối Xứng thoáng sạch) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-center text-center"
                >
                  <SunlitReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-2"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: TEXT_PRIMARY,
                        }}
                      >
                        Album Ảnh Cưới
                      </h2>

                      {!hasOpenedAlbum ? (
                        <div className="mb-4 flex w-full justify-end px-0.5">
                          <span
                            data-album-hint="true"
                            className="text-[10px] uppercase tracking-[0.16em]"
                            style={{ color: ACCENT_BROWN }}
                          >
                            Chạm ảnh xem lớn
                          </span>
                        </div>
                      ) : (
                        <div className="mb-5" />
                      )}

                      {featuredAlbumPhoto && (
                        <button
                          type="button"
                          onClick={() => openAlbumLightbox(0)}
                          aria-label="Xem ảnh cưới nổi bật"
                          className="group relative w-full cursor-pointer text-left transition-transform duration-300 hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A99A87]"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden shadow-[0_12px_28px_rgba(42,38,35,0.08)]" style={{ backgroundColor: BG_WARM }}>
                            <img
                              src={featuredAlbumPhoto.url}
                              alt="Ảnh cưới nổi bật"
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.92] transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="mt-2.5 flex items-center justify-between px-0.5 text-[10px] tracking-[0.2em]" style={{ color: ACCENT_BROWN }}>
                            <span>01</span>
                            <span>KHOẢNH KHẮC ĐẦU TIÊN</span>
                          </div>
                        </button>
                      )}

                      {lookbookPairPhotos.length > 0 && (
                        <div className="mt-5 grid w-full grid-cols-2 items-start gap-3.5">
                          {lookbookPairPhotos.map((photo, idx) => {
                            const isTall = idx % 2 === 0;
                            const numLabel = String(idx + 2).padStart(2, "0");
                            return (
                              <button
                                key={photo.id || idx}
                                type="button"
                                onClick={() => openAlbumLightbox(idx + 1)}
                                aria-label={`Xem ảnh cưới ${idx + 2}`}
                                className={cn(
                                  "group flex w-full cursor-pointer flex-col text-left transition-transform duration-300 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A4927D]",
                                  isTall ? "mt-4" : "mt-0",
                                )}
                              >
                                <div
                                  className={cn(
                                    "w-full overflow-hidden shadow-[0_8px_22px_rgba(42,38,35,0.07)]",
                                    isTall ? "aspect-[3/4]" : "aspect-square",
                                  )}
                                  style={{ backgroundColor: BG_WARM }}
                                >
                                  <img
                                    src={photo.url}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.92] transition-transform duration-300 group-hover:scale-105"
                                  />
                                </div>
                                <span
                                  className="mt-1.5 px-0.5 text-[10px] tracking-[0.18em]"
                                  style={{ color: ACCENT_BROWN }}
                                >
                                  {numLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </SunlitReveal>
                </section>
              )}

              {/* 10. ALBUM QR CHO KHÁCH (albumQr — Gated Standard+) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{
                      order: orderOf("albumQr"),
                      borderColor: BORDER_RULE,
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

              {/* FOOTER (order: 999) */}
              <footer
                style={{ order: 999, borderColor: BORDER_RULE }}
                className="flex flex-col items-center border-t pt-8 pb-6 text-center"
              >
                <div
                  className={cn(
                    "mb-3 transition-transform duration-700",
                    rsvpSubmittedGlow && "scale-110",
                  )}
                >
                  <img
                    src={`${ASSET_BASE}/calla-lily-sprig.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-auto object-contain opacity-90"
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
                  className="max-w-[360px] text-[13px] sm:text-sm leading-[1.7]"
                  style={{ color: TEXT_SECONDARY }}
                >
                  {data.ui?.thankYouBody ||
                    "Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này."}
                </p>
              </footer>
            </>
          )}
        </main>
      </SunlitScrollContext.Provider>

      {/* MODALS (Lightbox & GiftModal) */}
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

export default PhiaSauAnhNangTemplate;
