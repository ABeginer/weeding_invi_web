"use client";

import * as React from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  MapPin,
  RotateCw,
  Scissors,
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
   THE ARCHIVE OF US — K-MINIMALIST ARCHIVE SCRAPBOOK (TACTILE)
   - Archive Ivory: #F2EFE7 phủ bg-archive-ivory.webp (0.24)
   - Giấy mỹ thuật: #FAF9F5 | Kraft Beige: #CBBBA5
   - Olive Grey: #929487 | Dusty Brown: #887765
   - Ink Black: #292925 | Faded Burgundy (Dấu mộc): #895E5A
   - ZERO backdrop-blur, 60fps iOS WebKit, CANONICAL_SECTION_ORDER
   ============================================================ */

const BG_IVORY = "#F2EFE7";
const KRAFT_BEIGE = "#CBBBA5";
const OLIVE_GREY = "#929487";
const DUSTY_BROWN = "#887765";
const INK_BLACK = "#292925";
const STAMP_BURGUNDY = "#895E5A";
const BORDER_ARCHIVE = "rgba(203, 187, 165, 0.65)";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const SCRIPT_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';

const EASE_ARCHIVE = [0.22, 1, 0.36, 1] as const;
const COVER_FINISH_MS = 1300;
const ASSET_BASE = "/templates/the-archive-of-us";

const DEFAULT_DRESS_COLORS = ["#F2EFE7", "#CBBBA5", "#887765", "#929487", "#895E5A"];

type StoryMilestone = NonNullable<TemplateData["story"]>[number];

const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    year: "2020",
    title: "Lần đầu gặp nhau",
    content:
      "Buổi chiều muộn tại góc phòng triển lãm nhỏ, hai tấm vé trùng giờ xem mở đầu cho cuộc trò chuyện kéo dài mãi.",
  },
  {
    year: "2022",
    title: "Ngày bắt đầu",
    content:
      "Lá thư tay vẫn còn nguyên nếp gấp từ buổi tối mưa nhẹ, đánh dấu ngày hai đứa chính thức gọi tên nhau.",
  },
  {
    year: "2024",
    title: "Những chuyến đi",
    content:
      "Mỗi vùng đất đi qua đều giữ lại một con tem kỷ niệm, vài tấm phim chụp vội và vô số tiếng cười.",
  },
  {
    year: "2027",
    title: "Lời hẹn trăm năm",
    content:
      "Trang lưu trữ mới chính thức mở ra trong nắng xuân, trân trọng kính mời bạn đến chung vui cùng hai gia đình.",
  },
];

const STORY_HANDWRITTEN_NOTES = [
  "Ánh nắng chiều hôm ấy thật dịu...",
  "Gửi người giữ chìa khóa trái tim",
  "Lưu giữ từng dặm đường chung bước",
  "Và từ hôm nay, mãi về sau",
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
   GỢI Ý CHẠM NHẤP NHÁY (TapBeacon)
   - Gắn IntersectionObserver -> 0% CPU khi ngoài viewport
   - Tự tắt ngay khi khách đã tương tác (dismissed = true)
   - Tôn trọng prefers-reduced-motion
   ============================================================ */

function useArchiveInViewGate<T extends HTMLElement>(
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

function TapBeacon({
  active = true,
  label,
  className,
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const [hostRef, inView] = useArchiveInViewGate<HTMLSpanElement>(active && !reduce);

  if (!active) return null;

  const shouldAnimate = inView && !reduce;

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none inline-flex items-center gap-1.5 select-none",
        className,
      )}
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
        {shouldAnimate && (
          <m.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: STAMP_BURGUNDY }}
            initial={{ scale: 1, opacity: 0.72 }}
            animate={{ scale: [1, 2.5, 2.5], opacity: [0.72, 0, 0] }}
            transition={{
              duration: 1.75,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        )}
        <span
          className="relative h-2 w-2 rounded-full"
          style={{ backgroundColor: STAMP_BURGUNDY }}
        />
      </span>
      {label && (
        <span
          className="whitespace-nowrap text-[10px] font-medium tracking-[0.12em] uppercase"
          style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* ============================================================
   COMPONENT TÁI SỬ DỤNG: DẤU MỘC TRIỂN LÃM BURGUNDY (#895E5A)
   ============================================================ */

function ArchiveStampSvg({
  dateText,
  topText = "LƯU TRỮ",
  compact = false,
  className,
}: {
  dateText: string;
  topText?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center justify-center rounded-full border-[1.5px] text-center select-none",
        compact ? "px-2 py-1.5" : "px-2.5 py-2",
        className,
      )}
      style={{
        borderColor: "rgba(137, 94, 90, 0.84)",
        color: STAMP_BURGUNDY,
        backgroundColor: "rgba(250, 249, 245, 0.88)",
        fontFamily: MONO_FONT,
      }}
    >
      <span className="text-[7px] tracking-[0.2em] leading-none opacity-85">
        {topText}
      </span>
      <span
        className="my-0.5 h-[1px] w-7 opacity-40"
        style={{ backgroundColor: STAMP_BURGUNDY }}
        aria-hidden="true"
      />
      <span className="text-[9px] font-medium tracking-[0.06em] leading-none">
        {dateText}
      </span>
    </div>
  );
}

/* ============================================================
   SCROLL REVEAL 1/3 MÀN HÌNH (CHỐNG LỒNG 2 LỚP REVEAL)
   ============================================================ */

interface ArchiveScrollContextValue {
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  contained: boolean;
}

const ArchiveScrollContext = React.createContext<ArchiveScrollContextValue>({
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

function ArchiveReveal({
  children,
  className,
  delay = 0,
  distance = 14,
  duration = 0.72,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  duration?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const { scrollRootRef, contained } = React.useContext(ArchiveScrollContext);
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
          reduce ? { duration: 0.01 } : { duration, delay, ease: EASE_ARCHIVE }
        }
        style={shown ? undefined : { willChange: "transform, opacity" }}
      >
        {children}
      </m.div>
    </div>
  );
}

/* ============================================================
   WOW #1: VÉ TRIỂN LÃM PHÔI THẬT — XÉ RỜI HẲN CUỐNG VÉ & ĐÓNG DẤU MẠNH
   ============================================================ */

function ExhibitionTicketCard({
  event,
  index,
  fallbackDate,
  sfxMuted,
}: {
  event: WeddingEvent;
  index: number;
  fallbackDate: string;
  sfxMuted: boolean;
}) {
  const reduce = Boolean(useReducedMotion());
  const [stubTorn, setStubTorn] = React.useState(false);
  const [stubHintRef, stubInView] = useArchiveInViewGate<HTMLButtonElement>(
    index === 0 && !stubTorn && !reduce,
  );

  const evtStr = event.startsAt || fallbackDate || "2027-03-20T10:00:00+07:00";
  const evtParts = formatWeddingDateParts(evtStr);
  const cleanLunar = event.lunarDate ? formatLunarDateClean(event.lunarDate) : "";
  const directionsUrl = getEventDirectionsUrl(event);
  const ticketNo = `VÉ SỐ ${String(index + 1).padStart(2, "0")}`;
  const cardTilt = index % 2 === 0 ? "-0.8deg" : "0.8deg";

  const handleToggleStub = () => {
    playInteractionSfx("paper-tear", { muted: sfxMuted });
    setStubTorn((prev) => !prev);
  };

  return (
    <div
      className="relative flex w-full items-stretch transition-transform duration-300"
      style={{ transform: `rotate(${cardTilt})` }}
    >
      {/* NỬA TRÁI (75%): Thân vé chính dùng phôi archive-ticket-blank.webp */}
      <div className="relative flex-1 overflow-hidden shadow-[0_8px_22px_rgba(41,41,37,0.09)]">
        <img
          src={`${ASSET_BASE}/archive-ticket-blank.webp`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-[133.4%] max-w-none object-fill"
          style={{ objectPosition: "left center" }}
        />

        {/* Dấu mộc ĐÃ LƯU VÉ đập mạnh lên thân vé chính sau khi xé cuống */}
        {stubTorn && (
          <m.div
            data-ticket-stamped="true"
            initial={reduce ? false : { scale: 1.9, opacity: 0, rotate: -18 }}
            animate={{ scale: 1, opacity: 0.92, rotate: -10 }}
            transition={{ duration: 0.34, ease: EASE_ARCHIVE }}
            className="pointer-events-none absolute right-4 bottom-4 z-20 rounded-sm border-[2px] px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em]"
            style={{
              borderColor: STAMP_BURGUNDY,
              color: STAMP_BURGUNDY,
              backgroundColor: "rgba(250, 249, 245, 0.92)",
              fontFamily: MONO_FONT,
            }}
          >
            ĐÃ LƯU VÉ
          </m.div>
        )}

        <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6 text-left">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span
                className="text-[10px] tracking-[0.2em]"
                style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
              >
                {ticketNo}
              </span>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ fontFamily: MONO_FONT, color: OLIVE_GREY }}
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                {evtParts.time || "10:00"}
              </span>
            </div>

            <h3
              className="text-2xl font-normal italic leading-snug"
              style={{
                fontFamily: TITLE_FONT,
                fontSynthesis: "none",
                color: INK_BLACK,
              }}
            >
              {event.title || (index === 0 ? "Lễ Thành Hôn" : `Tiệc Mừng ${index + 1}`)}
            </h3>

            <p
              className="mt-1 text-xs font-medium"
              style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
            >
              {evtParts.weekday} · {evtParts.day}.{evtParts.month}.{evtParts.year}
            </p>
            {cleanLunar && (
              <p className="mt-0.5 text-xs italic" style={{ color: DUSTY_BROWN }}>
                ({cleanLunar})
              </p>
            )}

            {event.venueName && (
              <p className="mt-3 text-sm font-medium leading-snug" style={{ color: INK_BLACK }}>
                {event.venueName}
              </p>
            )}
            {event.venueAddress && (
              <p className="mt-0.5 text-xs leading-[1.55]" style={{ color: DUSTY_BROWN }}>
                {event.venueAddress}
              </p>
            )}
          </div>

          <div className="mt-4">
            {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 border bg-[#FAF9F5]/95 px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors hover:bg-[#F2EFE7]"
              style={{ borderColor: KRAFT_BEIGE, color: INK_BLACK }}
            >
              <MapPin
                className="h-3.5 w-3.5"
                style={{ color: STAMP_BURGUNDY }}
                aria-hidden="true"
              />
              <span>Xem bản đồ</span>
            </a>
            )}
          </div>
        </div>
      </div>

      {/* NỬA PHẢI (25%): Cuống vé xé rời hẳn xuống & xoay 12deg kèm biểu tượng cắt đường răng cưa */}
      <button
        ref={stubHintRef}
        type="button"
        onClick={handleToggleStub}
        data-ticket-stub="true"
        aria-pressed={stubTorn}
        aria-label={`Xé cuống soát vé ${ticketNo}`}
        className="relative flex w-[25%] min-w-[74px] max-w-[92px] shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-between overflow-visible px-2 pt-5 pb-6 sm:pt-6 sm:pb-7 text-center shadow-[0_8px_22px_rgba(41,41,37,0.09)] transition-all duration-400 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
        style={{
          transformOrigin: "top left",
          transform: stubTorn
            ? "translate3d(14px, 16px, 0px) rotate(12deg)"
            : "translate3d(0px, 0px, 0px) rotate(0deg)",
          opacity: stubTorn ? 0.78 : 1,
        }}
      >
        <img
          src={`${ASSET_BASE}/archive-ticket-blank.webp`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-[400%] max-w-none object-fill"
          style={{ right: 0, left: "auto", objectPosition: "right center" }}
        />

        {index === 0 && !stubTorn && (
          <m.span
            aria-hidden="true"
            className="pointer-events-none absolute -left-[7px] top-1/2 z-20 -translate-y-1/2 rounded-full bg-[#FAF9F5] p-0.5 shadow-2xs"
            animate={stubInView ? { y: [-3, 3, -3] } : { y: 0 }}
            transition={{ duration: 2.1, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut" }}
          >
            <Scissors className="h-3 w-3 -rotate-90" style={{ color: STAMP_BURGUNDY }} />
          </m.span>
        )}

        <span
          className="relative z-10 text-[9px] tracking-[0.16em]"
          style={{
            writingMode: "vertical-rl",
            fontFamily: MONO_FONT,
            color: DUSTY_BROWN,
          }}
        >
          {evtParts.day}.{evtParts.month}
        </span>

        <m.div
          className="relative z-10 flex flex-col items-center gap-1.5"
          animate={stubInView ? { rotate: [0, 2.5, 0] } : { rotate: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" }}
        >
          <span
            className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.18em]"
            style={{
              writingMode: "vertical-rl",
              fontFamily: MONO_FONT,
              color: stubTorn || index === 0 ? STAMP_BURGUNDY : INK_BLACK,
            }}
          >
            {stubTorn ? "ĐÃ XÉ" : "XÉ SOÁT VÉ"}
          </span>
        </m.div>

        <span
          className="relative z-10 text-[9px] tracking-[0.12em]"
          style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
      </button>
    </div>
  );
}

/* ============================================================
   WOW #2: 4 KỶ VẬT SCRAPBOOK "ĐÓNG KÍN -> MỞ RA MỚI THẤY BÍ MẬT"
   1. Tờ thư gấp đôi thật: đóng kín nội dung -> chạm mở bung tờ thư
   2. Phong bì rút thư thật: thẻ nằm ẩn trong phong bì -> chạm rút trồi vút lên
   3. Bưu thiếp lật 2 mặt 3D: mặt trước ảnh + tem -> chạm lật 180° đọc mặt sau
   4. Thẻ hồ sơ đính nhãn + kéo giấy can lộ lời hẹn viết tay
   ============================================================ */

function ScrapbookStorySeries({
  milestones,
  albumPhotos,
  fallbackPhotoUrl,
  stampDateText,
  sfxMuted,
}: {
  milestones: StoryMilestone[];
  albumPhotos: TemplatePhotoItem[];
  fallbackPhotoUrl: string;
  stampDateText: string;
  sfxMuted: boolean;
}) {
  const reduce = Boolean(useReducedMotion());
  const [letterOpened, setLetterOpened] = React.useState(false);
  const [envelopePulled, setEnvelopePulled] = React.useState(false);
  const [postcardFlipped, setPostcardFlipped] = React.useState(false);
  const [vellumSlid, setVellumSlid] = React.useState(false);

  const [letterHintRef, letterInView] = useArchiveInViewGate<HTMLDivElement>(
    !letterOpened && !reduce,
  );
  const [envHintRef, envInView] = useArchiveInViewGate<HTMLDivElement>(
    !envelopePulled && !reduce,
  );
  const [postcardHintRef, postcardInView] = useArchiveInViewGate<HTMLDivElement>(
    !postcardFlipped && !reduce,
  );
  const [vellumHintRef, vellumInView] = useArchiveInViewGate<HTMLButtonElement>(
    !vellumSlid && !reduce,
  );

  if (milestones.length === 0) return null;

  const getPhoto = (idx: number, item: StoryMilestone) =>
    item.imageUrl?.trim() ||
    (albumPhotos.length > 0
      ? albumPhotos[idx % albumPhotos.length].url
      : fallbackPhotoUrl);

  return (
    <div className="flex w-full flex-col gap-12">
      {milestones.map((item, idx) => {
        const variant = idx % 4;
        const photoUrl = getPhoto(idx, item);
        const noteText =
          STORY_HANDWRITTEN_NOTES[idx % STORY_HANDWRITTEN_NOTES.length];
        const codeLabel = `${String(idx + 1).padStart(2, "0")}${item.year ? ` · ${item.year}` : ""}`;

        /* KỶ VẬT 01 — TỜ THƯ GẤP ĐÔI THẬT (ĐÓNG KÍN -> CHẠM BUNG MỞ LÁ THƯ) */
        if (variant === 0) {
          return (
            <div
              ref={letterHintRef}
              key={`${idx}-${item.title}`}
              className="relative mx-auto w-full max-w-[440px]"
              style={{ transform: "rotate(-1deg)" }}
            >
              <button
                type="button"
                onClick={() => {
                  playInteractionSfx("paper-rustle", { muted: sfxMuted });
                  setLetterOpened((prev) => !prev);
                }}
                data-folded-letter="true"
                aria-expanded={letterOpened}
                aria-label={letterOpened ? "Gấp lại lá thư" : "Chạm mở lá thư gấp đôi"}
                className="relative block w-full cursor-pointer touch-manipulation overflow-hidden px-5 py-5 sm:px-7 sm:py-6 text-left shadow-[0_10px_28px_rgba(41,41,37,0.11)] transition-transform duration-300 hover:scale-[1.008] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
              >
                <img
                  src={`${ASSET_BASE}/archive-folded-letter.webp`}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />

                {/* Mặt ngoài khi đang gấp đôi */}
                <div className="relative z-10 flex items-center gap-4">
                  <div
                    className="w-[92px] sm:w-[104px] shrink-0 border-[3px] border-white bg-white p-0.5 shadow-[0_4px_12px_rgba(41,41,37,0.14)]"
                    style={{ transform: "rotate(-3deg)" }}
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden bg-[#F2EFE7]">
                      <img
                        src={photoUrl}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
                      />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <span
                      className="block text-[10px] tracking-[0.2em]"
                      style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                    >
                      {codeLabel}
                    </span>
                    <h3
                      className="mt-1 text-2xl font-normal italic leading-snug"
                      style={{
                        fontFamily: TITLE_FONT,
                        fontSynthesis: "none",
                        color: INK_BLACK,
                      }}
                    >
                      {item.title}
                    </h3>
                    <p
                      className="mt-1 text-base leading-tight"
                      style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: DUSTY_BROWN }}
                    >
                      {noteText}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      {!letterOpened ? (
                        <m.span
                          className="inline-flex items-center gap-1.5 border border-dashed px-2.5 py-1 text-[10px] tracking-[0.12em] uppercase"
                          style={{
                            fontFamily: MONO_FONT,
                            borderColor: "rgba(137, 94, 90, 0.5)",
                            color: STAMP_BURGUNDY,
                            backgroundColor: "rgba(250, 249, 245, 0.86)",
                          }}
                          animate={letterInView ? { y: [0, -2.5, 0] } : { y: 0 }}
                          transition={{
                            duration: 1.9,
                            repeat: Infinity,
                            repeatDelay: 1.6,
                            ease: "easeInOut",
                          }}
                        >
                          Chạm mở lá thư ↓
                        </m.span>
                      ) : (
                        <span
                          className="text-[10px] tracking-[0.14em] uppercase"
                          style={{ fontFamily: MONO_FONT, color: OLIVE_GREY }}
                        >
                          Chạm để gấp lại ↑
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phần ruột lá thư giấu kín — chỉ mở bung theo nếp gấp giữa khi chạm */}
                <div
                  className="relative z-10 grid transition-[grid-template-rows,opacity] duration-500 ease-out"
                  style={{
                    gridTemplateRows: letterOpened ? "1fr" : "0fr",
                    opacity: letterOpened ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <div
                      data-folded-letter-body="true"
                      className="mt-5 border-t border-dashed pt-4"
                      style={{ borderColor: BORDER_ARCHIVE }}
                    >
                      <p
                        className="text-[13px] sm:text-sm leading-[1.8]"
                        style={{ color: INK_BLACK }}
                      >
                        {item.content}
                      </p>
                      <p
                        className="mt-2.5 text-right text-lg"
                        style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: STAMP_BURGUNDY }}
                      >
                        — Lưu giữ từ {item.year || "2020"} —
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        }

        /* KỶ VẬT 02 — PHONG BÌ RÚT THƯ THẬT (ĐÓNG CHỈ LỘ DUY NHẤT MÃ THƯ -> RÚT TRỒI VÚT LÊN) */
        if (variant === 1) {
          return (
            <div
              ref={envHintRef}
              key={`${idx}-${item.title}`}
              className="relative mx-auto flex w-full max-w-[420px] flex-col items-center"
              style={{ transform: "rotate(0.9deg)" }}
            >
              {/* Khoang chứa động: khi đóng chỉ lộ sạch duy nhất dòng mã thư, tuyệt đối không ló mép ảnh */}
              <div
                className="relative z-10 w-[88%] overflow-hidden transition-[max-height] duration-500 ease-out"
                style={{
                  maxHeight: envelopePulled ? "360px" : "46px",
                  marginBottom: envelopePulled ? "-18px" : "-10px",
                }}
              >
                <m.div
                  animate={envInView ? { y: [0, -3, 0] } : { y: 0 }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    repeatDelay: 1.8,
                    ease: "easeInOut",
                  }}
                >
                  <div
                    data-envelope-letter-card="true"
                    className={cn(
                      "border bg-[#FAF9F5] text-left shadow-[0_8px_22px_rgba(41,41,37,0.1)] transition-[transform,padding] duration-500 ease-out",
                      envelopePulled ? "p-4 sm:p-5" : "px-4 pt-3 pb-6 sm:px-5 sm:pt-3.5 sm:pb-6",
                    )}
                    style={{
                      borderColor: KRAFT_BEIGE,
                      transform: envelopePulled
                        ? "translate3d(0px, 0px, 0px) rotate(-0.8deg)"
                        : "translate3d(0px, 0px, 0px) rotate(0deg)",
                    }}
                  >
                    <div
                      className={cn(
                        "flex items-center justify-between",
                        envelopePulled ? "mb-2" : "mb-6",
                      )}
                    >
                      <span
                        className="text-[10px] tracking-[0.2em]"
                        style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                      >
                        {codeLabel} · {item.title}
                      </span>
                    </div>

                    <div className="mt-2 flex items-start gap-3.5">
                      <div className="w-[84px] shrink-0 overflow-hidden border border-[#E6DFD2] bg-[#F2EFE7] p-0.5">
                        <div className="aspect-[4/5] w-full overflow-hidden">
                          <img
                            src={photoUrl}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
                          />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          className="text-xl sm:text-2xl font-normal italic leading-snug"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: INK_BLACK,
                          }}
                        >
                          {item.title}
                        </h3>
                        <p
                          className="mt-1 text-base"
                          style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: DUSTY_BROWN }}
                        >
                          {noteText}
                        </p>
                        <p
                          className="mt-2 text-[13px] leading-[1.72]"
                          style={{ color: INK_BLACK }}
                        >
                          {item.content}
                        </p>
                      </div>
                    </div>
                  </div>
                </m.div>
              </div>

              {/* Túi phong bì thật archive-envelope.webp cỡ lớn làm nút chạm rút thẻ */}
              <button
                type="button"
                onClick={() => {
                  playInteractionSfx("paper-rustle", { muted: sfxMuted });
                  setEnvelopePulled((prev) => !prev);
                }}
                data-envelope-pull="true"
                aria-expanded={envelopePulled}
                aria-label={
                  envelopePulled
                    ? "Cất lá thư lại vào phong bì"
                    : "Chạm rút thư từ phong bì"
                }
                className="group relative z-20 w-full cursor-pointer touch-manipulation overflow-hidden drop-shadow-[0_12px_22px_rgba(41,41,37,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
              >
                <div className="relative aspect-[5/3] w-full">
                  <img
                    src={`${ASSET_BASE}/archive-envelope.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                  <div className="absolute inset-x-0 bottom-[16%] flex flex-col items-center justify-center px-6 text-center">
                    <span
                      className="inline-flex items-center gap-2 border px-3.5 py-1.5 text-[10px] tracking-[0.14em] transition-colors group-hover:bg-[#FAF9F5]"
                      style={{
                        fontFamily: MONO_FONT,
                        color: STAMP_BURGUNDY,
                        borderColor: "rgba(137, 94, 90, 0.55)",
                        backgroundColor: "rgba(250, 249, 245, 0.92)",
                      }}
                    >
                      <span>
                        {envelopePulled
                          ? "Chạm cất thư vào phong bì ↓"
                          : "Chạm rút thư từ phong bì ↑"}
                      </span>
                    </span>
                  </div>
                </div>
              </button>
            </div>
          );
        }

        /* KỶ VẬT 03 — BƯU THIẾP LẬT 2 MẶT 3D (CHUẨN iOS WEBKIT: tách perspective + cross-opacity 90°) */
        if (variant === 2) {
          return (
            <div
              ref={postcardHintRef}
              key={`${idx}-${item.title}`}
              className="relative mx-auto w-full max-w-[440px]"
              style={{ transform: "rotate(1.1deg)" }}
            >
              <div
                style={{
                  perspective: "1100px",
                  WebkitPerspective: "1100px",
                }}
              >
                <m.div
                  style={{
                    transformStyle: "preserve-3d",
                    WebkitTransformStyle: "preserve-3d",
                  }}
                  animate={postcardInView ? { rotateY: [0, -5, 0] } : { rotateY: 0 }}
                  transition={{
                    duration: 1.1,
                    repeat: Infinity,
                    repeatDelay: 2.2,
                    ease: "easeInOut",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      playInteractionSfx("card-flip", { muted: sfxMuted });
                      setPostcardFlipped((prev) => !prev);
                    }}
                    data-postcard-flip="true"
                    aria-pressed={postcardFlipped}
                    aria-label={
                      postcardFlipped
                        ? "Lật lại mặt ảnh bưu thiếp"
                        : "Chạm lật mặt sau đọc lời nhắn bưu thiếp"
                    }
                    className="relative block w-full cursor-pointer touch-manipulation text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                    style={{
                      transformStyle: "preserve-3d",
                      WebkitTransformStyle: "preserve-3d",
                      transition: "transform 0.62s cubic-bezier(0.22, 1, 0.36, 1)",
                      transform: postcardFlipped
                        ? "rotateY(180deg)"
                        : "rotateY(0deg)",
                    }}
                  >
                    {/* MẶT TRƯỚC: Ảnh bưu thiếp lớn + con tem olive + dấu mộc bưu điện */}
                    <div
                      className={cn(
                        "relative z-10 w-full bg-[#FAF9F5] p-3 pb-4 shadow-[0_10px_26px_rgba(41,41,37,0.1)]",
                        postcardFlipped && "pointer-events-none",
                      )}
                      style={{
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "translateZ(1px)",
                        opacity: postcardFlipped ? 0 : 1,
                        transition: "opacity 0.16s ease 0.18s",
                      }}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFE7]">
                        <img
                          src={photoUrl}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
                        />
                      </div>

                      {/* Con tem olive & dấu mộc bưu điện dán góc trên phải */}
                      <div
                        className="pointer-events-none absolute -top-2.5 right-3 z-20 flex flex-col items-end"
                        style={{ transform: "rotate(4deg)" }}
                      >
                        <img
                          src={`${ASSET_BASE}/archive-postage-stamp.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="h-[62px] w-[54px] object-contain drop-shadow-[0_2px_6px_rgba(41,41,37,0.14)]"
                        />
                        <div
                          className="-mt-5 -mr-1"
                          style={{ transform: "rotate(-11deg)", opacity: 0.9 }}
                        >
                          <ArchiveStampSvg dateText={stampDateText} topText="BƯU ĐIỆN" compact />
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 px-1">
                        <div>
                          <span
                            className="block text-[10px] tracking-[0.2em]"
                            style={{ fontFamily: MONO_FONT, color: OLIVE_GREY }}
                          >
                            {codeLabel}
                          </span>
                          <h3
                            className="text-xl font-normal italic"
                            style={{
                              fontFamily: TITLE_FONT,
                              fontSynthesis: "none",
                              color: INK_BLACK,
                            }}
                          >
                            {item.title}
                          </h3>
                        </div>

                        <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#CBBBA5] bg-[#F2EFE7]/90 px-2.5 py-1.5">
                          <span
                            className="text-[10px] tracking-[0.1em] uppercase"
                            style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                          >
                            Chạm lật mặt sau
                          </span>
                          <RotateCw
                            className="h-3 w-3"
                            style={{ color: STAMP_BURGUNDY }}
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>

                    {/* MẶT SAU: Bưu thiếp viết tay cổ điển có đường kẻ bưu chính */}
                    <div
                      data-postcard-back="true"
                      className={cn(
                        "absolute inset-0 z-20 flex flex-col justify-between border bg-[#FAF9F5] p-5 sm:p-6 shadow-[0_10px_26px_rgba(41,41,37,0.1)]",
                        !postcardFlipped && "pointer-events-none",
                      )}
                      style={{
                        borderColor: KRAFT_BEIGE,
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "rotateY(180deg) translateZ(2px)",
                        opacity: postcardFlipped ? 1 : 0,
                        transition: "opacity 0.16s ease 0.18s",
                      }}
                    >
                      <div
                        className="flex items-start justify-between border-b pb-3"
                        style={{ borderColor: BORDER_ARCHIVE }}
                      >
                        <div>
                          <span
                            className="block text-[10px] tracking-[0.2em]"
                            style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                          >
                            BƯU THIẾP · {codeLabel}
                          </span>
                          <h3
                            className="mt-0.5 text-2xl font-normal italic"
                            style={{
                              fontFamily: TITLE_FONT,
                              fontSynthesis: "none",
                              color: INK_BLACK,
                            }}
                          >
                            {item.title}
                          </h3>
                        </div>
                        <ArchiveStampSvg dateText={stampDateText} topText="BƯU ĐIỆN" compact />
                      </div>

                      <div className="my-auto py-3">
                        <p
                          className="text-[13px] sm:text-sm leading-[1.82]"
                          style={{ color: INK_BLACK }}
                        >
                          {item.content}
                        </p>
                        <p
                          className="mt-3 text-lg"
                          style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: STAMP_BURGUNDY }}
                        >
                          {noteText}
                        </p>
                      </div>

                      <div
                        className="flex items-center justify-between border-t pt-2.5 text-[10px] tracking-[0.14em] uppercase"
                        style={{
                          borderColor: BORDER_ARCHIVE,
                          fontFamily: MONO_FONT,
                          color: OLIVE_GREY,
                        }}
                      >
                        <span>Chạm lật lại mặt ảnh</span>
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                      </div>
                    </div>
                  </button>
                </m.div>
              </div>
            </div>
          );
        }

        /* KỶ VẬT 04 — THẺ HỒ SƠ ĐÍNH NHÃN + TỜ GIẤY CAN KÉO LỘ LỜI HẸN */
        return (
          <div
            key={`${idx}-${item.title}`}
            className="relative mx-auto w-full max-w-[430px] pt-4 text-left"
          >
            {/* Mảnh giấy Kraft lót sau */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-6 bottom-1 bg-[#CBBBA5]/45"
              style={{ transform: "rotate(1.8deg)" }}
            />

            {/* Nhãn phân loại archive-label-tag ghim ở cạnh trên */}
            <div
              className="relative z-20 mx-auto -mb-3.5 inline-flex items-center px-5 py-1.5 drop-shadow-[0_3px_8px_rgba(41,41,37,0.12)]"
              style={{ transform: "rotate(-1.8deg)" }}
            >
              <img
                src={`${ASSET_BASE}/archive-label-tag.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
              <span
                className="relative z-10 pl-3 text-[10px] tracking-[0.18em]"
                style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
              >
                {codeLabel}
              </span>
            </div>

            <div
              className="relative z-10 overflow-hidden bg-[#FAF9F5] p-5 sm:p-6 shadow-[0_8px_22px_rgba(41,41,37,0.09)]"
              style={{ transform: "rotate(-0.6deg)" }}
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#F2EFE7] mb-4">
                <img
                  src={photoUrl}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
                />
              </div>

              <h3
                className="text-2xl font-normal italic leading-snug"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: INK_BLACK,
                }}
              >
                {item.title}
              </h3>

              {/* Lời hẹn bọc lớp giấy can bán đục — chạm gạt hẳn sang bên */}
              <div className="relative mt-2.5 min-h-[84px]">
                <p
                  className="text-[13px] sm:text-sm leading-[1.75]"
                  style={{ color: INK_BLACK }}
                >
                  {item.content}
                </p>
                <p
                  className="mt-2 text-lg"
                  style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: STAMP_BURGUNDY }}
                >
                  {noteText}
                </p>

                <button
                  ref={vellumHintRef}
                  type="button"
                  onClick={() => {
                    playInteractionSfx("paper-rustle", { muted: sfxMuted });
                    setVellumSlid((prev) => !prev);
                  }}
                  data-vellum-toggle="true"
                  aria-pressed={vellumSlid}
                  aria-label={vellumSlid ? "Đậy giấy can lại" : "Gạt tờ giấy can xem lời hẹn"}
                  className="absolute -inset-x-2 -inset-y-1 z-20 flex cursor-pointer touch-manipulation items-center justify-center border border-[#D9D7CF] transition-transform duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                  style={{
                    backgroundColor: "rgba(250, 249, 245, 0.88)",
                    transform: vellumSlid
                      ? "translate3d(96%, -4px, 0px) rotate(3deg)"
                      : "translate3d(0px, 0px, 0px)",
                  }}
                >
                  <m.span
                    className="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.14em] uppercase"
                    style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                    animate={!vellumSlid && vellumInView ? { x: [0, 6, 0] } : { x: 0 }}
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      repeatDelay: 1.8,
                      ease: "easeInOut",
                    }}
                  >
                    Chạm gạt giấy can →
                  </m.span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   WOW #3: TỆP QUẠT MÀU PANTONE XÒE TAY (DressCodeFanDeck)
   - Ban đầu xếp chồng gọn gắn đinh tán đồng ở đáy
   - Chạm -> 5 thẻ màu xòe quạt (-28°, -14°, 0°, +14°, +28°)
   ============================================================ */

const FAN_OPEN_ANGLES = [-28, -14, 0, 14, 28] as const;
const FAN_CLOSED_ANGLES = [-4, -2, 0, 2, 4] as const;

function DressCodeFanDeck({
  colors,
  sfxMuted,
}: {
  colors: string[];
  sfxMuted: boolean;
}) {
  const [isFanned, setIsFanned] = React.useState(false);
  const [selectedIdx, setSelectedIdx] = React.useState<number | null>(null);

  const handleChipClick = (idx: number) => {
    playInteractionSfx("paper-rustle", { muted: sfxMuted });
    if (!isFanned) {
      setIsFanned(true);
      setSelectedIdx(idx);
    } else {
      setSelectedIdx((prev) => (prev === idx ? null : idx));
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div
        data-dress-fan="true"
        className="relative mt-2 mb-4 flex h-[146px] w-[260px] items-end justify-center"
      >
        {colors.map((hex, idx) => {
          const angle = isFanned
            ? FAN_OPEN_ANGLES[idx % FAN_OPEN_ANGLES.length]
            : FAN_CLOSED_ANGLES[idx % FAN_CLOSED_ANGLES.length];
          const isPicked = isFanned && selectedIdx === idx;
          return (
            <button
              key={`${hex}-${idx}`}
              type="button"
              onClick={() => handleChipClick(idx)}
              aria-pressed={isPicked}
              aria-label={`Sắc màu trang phục ${idx + 1}`}
              className="absolute bottom-3 h-[112px] w-[46px] cursor-pointer touch-manipulation rounded-t-[3px] rounded-b-[10px] border bg-[#FAF9F5] p-1 pb-4 shadow-[0_4px_14px_rgba(41,41,37,0.14)] transition-transform duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
              style={{
                borderColor: isPicked ? STAMP_BURGUNDY : "rgba(41,41,37,0.16)",
                transformOrigin: "center 92%",
                transform: isPicked
                  ? `rotate(${angle}deg) translate3d(0px, -14px, 0px)`
                  : `rotate(${angle}deg) translate3d(0px, 0px, 0px)`,
                zIndex: isPicked ? 30 : 10 + idx,
              }}
            >
              <span
                className="block h-full w-full rounded-[2px] border border-black/10"
                style={{ backgroundColor: hex }}
              />
            </button>
          );
        })}

        {/* Chốt đinh tán đồng ở đáy tệp màu */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[18px] z-40 h-3 w-3 rounded-full border border-[#887765] bg-[#CBBBA5] shadow-xs"
        />
      </div>

      <button
        type="button"
        onClick={() => {
          playInteractionSfx("paper-rustle", { muted: sfxMuted });
          setIsFanned((prev) => !prev);
          if (isFanned) setSelectedIdx(null);
        }}
        data-dress-fan-toggle="true"
        className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-2 border bg-[#FAF9F5]/90 px-4 py-1.5 text-[10px] tracking-[0.14em] uppercase transition-colors hover:bg-[#FAF9F5]"
        style={{
          fontFamily: MONO_FONT,
          borderColor: KRAFT_BEIGE,
          color: STAMP_BURGUNDY,
        }}
      >
        <span>{isFanned ? "Gấp gọn bảng màu" : "Chạm xòe bảng màu"}</span>
      </button>
    </div>
  );
}

/* ============================================================
   WOW #5: XẤP ẢNH RỬA TAY LẬT TỪNG TẤM (ScrapbookPhotoDeck)
   ============================================================ */

function ScrapbookPhotoDeck({
  photos,
  stampDateText,
  sfxMuted,
  onOpenLightbox,
}: {
  photos: TemplatePhotoItem[];
  stampDateText: string;
  sfxMuted: boolean;
  onOpenLightbox: (index: number) => void;
}) {
  const [topIdx, setTopIdx] = React.useState(0);
  const [hasFlipped, setHasFlipped] = React.useState(false);
  const [isTossing, setIsTossing] = React.useState(false);
  const tossTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (tossTimerRef.current) clearTimeout(tossTimerRef.current);
    };
  }, []);

  if (photos.length === 0) return null;

  const total = photos.length;
  const safeTop = topIdx % total;
  const nextIdx = (safeTop + 1) % total;
  const thirdIdx = (safeTop + 2) % total;

  const handleFlipNext = () => {
    if (total <= 1 || isTossing) return;
    playInteractionSfx("card-flip", { muted: sfxMuted });
    setHasFlipped(true);
    setIsTossing(true);
    if (tossTimerRef.current) clearTimeout(tossTimerRef.current);
    tossTimerRef.current = setTimeout(() => {
      setTopIdx((prev) => (prev + 1) % total);
      setIsTossing(false);
      tossTimerRef.current = null;
    }, 260);
  };

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative mx-auto w-full max-w-[330px] py-3">
        {/* Tấm thứ 3 dưới đáy xấp */}
        {total >= 3 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-4 bottom-2 bg-[#FAF9F5] p-2.5 shadow-[0_6px_16px_rgba(41,41,37,0.08)]"
            style={{ transform: "rotate(3.5deg)", zIndex: 1 }}
          >
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#F2EFE7]">
              <img
                src={photos[thirdIdx].url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover opacity-75"
              />
            </div>
          </div>
        )}

        {/* Tấm thứ 2 sẵn sàng nảy lên */}
        {total >= 2 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-3.5 bottom-2.5 bg-[#FAF9F5] p-2.5 shadow-[0_8px_20px_rgba(41,41,37,0.1)] transition-transform duration-300"
            style={{
              transform: isTossing ? "rotate(-0.6deg) scale(1.01)" : "rotate(-2.6deg)",
              zIndex: 2,
            }}
          >
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#F2EFE7]">
              <img
                src={photos[nextIdx].url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%]"
              />
            </div>
          </div>
        )}

        {/* Tấm trên cùng tương tác lật trực tiếp */}
        <button
          type="button"
          onClick={handleFlipNext}
          data-photo-deck="true"
          aria-label={`Lật xem ảnh cưới tiếp theo (${safeTop + 1}/${total})`}
          className="relative z-10 block w-full cursor-pointer touch-manipulation bg-[#FAF9F5] p-3 pb-4 text-left shadow-[0_12px_30px_rgba(41,41,37,0.13)] transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
          style={{
            transform: isTossing
              ? "translate3d(-112%, -14px, 0px) rotate(-14deg)"
              : "translate3d(0px, 0px, 0px) rotate(-0.6deg)",
            opacity: isTossing ? 0.1 : 1,
          }}
        >
          <div className="aspect-[4/5] w-full overflow-hidden bg-[#F2EFE7]">
            <img
              src={photos[safeTop].url}
              alt={`Ảnh cưới ${safeTop + 1}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.9]"
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span
              className="text-[10px] tracking-[0.18em]"
              style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
            >
              {String(safeTop + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} ·{" "}
              {stampDateText}
            </span>
            <TapBeacon active={!hasFlipped && total > 1} label="Chạm lật ảnh" />
          </div>
        </button>
      </div>

      {/* Thanh nút gọn dưới xấp ảnh */}
      <div className="mt-2 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleFlipNext}
          className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1.5 border bg-[#FAF9F5] px-4 py-1.5 text-xs font-medium tracking-wide transition-colors hover:bg-[#F2EFE7]"
          style={{ borderColor: KRAFT_BEIGE, color: INK_BLACK }}
        >
          <span>Lật tấm tiếp theo ({safeTop + 1}/{total})</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenLightbox(safeTop)}
          aria-label="Phóng to ảnh hiện tại"
          className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1.5 border bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-[#F2EFE7]"
          style={{ borderColor: KRAFT_BEIGE, color: STAMP_BURGUNDY }}
        >
          <Expand className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Phóng to</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   CONTACT SHEET 35MM (dải film lỗ perforation + mã khung)
   ============================================================ */

function ContactSheetStrip({
  photos,
  onSelectPhoto,
}: {
  photos: TemplatePhotoItem[];
  onSelectPhoto: (globalIndex: number) => void;
}) {
  if (photos.length === 0) return null;

  return (
    <div
      data-contact-sheet="true"
      className="w-full overflow-x-auto border py-2.5 px-3 shadow-[0_8px_22px_rgba(41,41,37,0.14)]"
      style={{
        backgroundColor: INK_BLACK,
        borderColor: "#42423B",
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="h-2 w-3 shrink-0 rounded-[1px]"
            style={{ backgroundColor: BG_IVORY, opacity: 0.78 }}
          />
        ))}
      </div>

      <div className="flex gap-2.5 min-w-max">
        {photos.map((photo, idx) => {
          const frameCode = `${String(idx + 1).padStart(2, "0")}A`;
          return (
            <button
              key={photo.id || idx}
              type="button"
              onClick={() => onSelectPhoto(idx)}
              aria-label={`Xem khung phim ${frameCode}`}
              className="group flex w-[108px] sm:w-[122px] shrink-0 cursor-pointer flex-col items-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF9F5]"
            >
              <div className="aspect-[3/4] w-full overflow-hidden border border-[#515048] bg-[#1F1F1C]">
                <img
                  src={photo.url}
                  alt={`Khung phim ${frameCode}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_20%] contrast-[0.98] saturate-[0.88] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <span
                className="mt-1 text-[10px] tracking-[0.16em]"
                style={{ fontFamily: MONO_FONT, color: KRAFT_BEIGE }}
              >
                {frameCode}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 px-1">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="h-2 w-3 shrink-0 rounded-[1px]"
            style={{ backgroundColor: BG_IVORY, opacity: 0.78 }}
          />
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENT CHÍNH: THE ARCHIVE OF US
   ============================================================ */

export function TheArchiveOfUsTemplate({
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
  const folderFrontRef = React.useRef<HTMLDivElement | null>(null);
  const peekPhotoRef = React.useRef<HTMLDivElement | null>(null);
  const peekVellumRef = React.useRef<HTMLDivElement | null>(null);
  const stampButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const vellumSheetRef = React.useRef<HTMLDivElement | null>(null);
  const coverHintRef = React.useRef<HTMLDivElement | null>(null);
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

  // Vũ đạo Mở Bìa Hồ Sơ Kẹp Tài Liệu (1300ms 60fps, bản lề trái 1 pha an toàn iOS WebKit)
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

      // Pha 1 (0–260ms): Dấu mộc nhấn mạnh + tài liệu trong khe xòe bung lên
      const stampT = clamp01(elapsed / 240);
      const stampBounce =
        stampT < 0.45
          ? 1 - 0.1 * easeOutCubic(stampT / 0.45)
          : 0.9 + 0.22 * easeOutCubic((stampT - 0.45) / 0.55);
      if (stampButtonRef.current) {
        stampButtonRef.current.style.transform = `scale3d(${stampBounce.toFixed(4)}, ${stampBounce.toFixed(4)}, 1) rotate(-4deg)`;
      }
      if (peekPhotoRef.current) {
        const fanT = easeOutCubic(clamp01(elapsed / 380));
        const fadeOut = 1 - easeOutCubic(clamp01((elapsed - 540) / 240));
        peekPhotoRef.current.style.transform = `translate3d(${(-18 * fanT).toFixed(1)}px, ${(-22 * fanT).toFixed(1)}px, 0px) rotate(${(-3.5 - 8 * fanT).toFixed(2)}deg)`;
        peekPhotoRef.current.style.opacity = String(fadeOut.toFixed(3));
      }
      if (peekVellumRef.current) {
        const fanT = easeOutCubic(clamp01(elapsed / 380));
        const fadeOut = 1 - easeOutCubic(clamp01((elapsed - 540) / 240));
        peekVellumRef.current.style.transform = `translate3d(${(16 * fanT).toFixed(1)}px, ${(-20 * fanT).toFixed(1)}px, 0px) rotate(${(2.4 + 6 * fanT).toFixed(2)}deg)`;
        peekVellumRef.current.style.opacity = String(fadeOut.toFixed(3));
      }
      if (coverHintRef.current) {
        const hintFade = 1 - easeOutCubic(clamp01((elapsed - 120) / 220));
        coverHintRef.current.style.opacity = String(hintFade.toFixed(3));
      }

      // Pha 2 (220–720ms): Bìa trước Kraft mở gập sang trái quanh gáy trái (0° -> -88°, ẩn tại biên)
      const swingT = easeInOutCubic(clamp01((elapsed - 220) / 500));
      if (folderFrontRef.current) {
        const rotY = -88 * swingT;
        const folderOp = swingT >= 0.96 ? 0 : 1 - easeOutCubic(clamp01((swingT - 0.72) / 0.28));
        folderFrontRef.current.style.transform = `perspective(1000px) rotateY(${rotY.toFixed(2)}deg)`;
        folderFrontRef.current.style.opacity = String(folderOp.toFixed(3));
      }

      // Pha 3 (540–1060ms): Lớp giấy can bán trong suốt kéo trượt sang phải (+108%)
      const vellumInT = easeOutCubic(clamp01((elapsed - 320) / 220));
      const vellumSlideT = easeInOutCubic(clamp01((elapsed - 540) / 520));
      if (vellumSheetRef.current) {
        const xRight = 108 * vellumSlideT;
        const vellumOp = vellumInT * (1 - easeOutCubic(clamp01((elapsed - 740) / 320)));
        vellumSheetRef.current.style.transform = `translate3d(${xRight.toFixed(2)}%, 0px, 0px)`;
        vellumSheetRef.current.style.opacity = String(vellumOp.toFixed(3));
      }

      if (coverBackdropRef.current) {
        const bgFade = 1 - easeOutCubic(clamp01((elapsed - 840) / 420));
        coverBackdropRef.current.style.opacity = String(bgFade.toFixed(3));
      }

      // Pha 4 (640–1300ms): Trang Hero đầu tiên thu phóng êm 1.04 -> 1
      if (heroZoomRef.current) {
        const heroFade = easeOutCubic(clamp01((elapsed - 600) / 520));
        const heroScale = 1.04 - 0.04 * easeOutCubic(clamp01((elapsed - 680) / 600));
        heroZoomRef.current.style.opacity = String(heroFade.toFixed(3));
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

    playCoverSfx("archive-folder-unfold", { muted: sfxMuted });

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

  // WOW #4: Memory Box 3 trạng thái
  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick: triggerGiftInteraction,
    handleCloseModal: handleCloseGiftModal,
  } = useGiftBoxInteraction({
    sfxType: "archive-memory-box",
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
    imgOpening.src = `${ASSET_BASE}/memory-box-opening.webp`;
    const imgOpened = new Image();
    imgOpened.src = `${ASSET_BASE}/memory-box-opened.webp`;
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
      ? `${ASSET_BASE}/memory-box-opening.webp`
      : giftStage === "open" || giftStage === "active"
        ? `${ASSET_BASE}/memory-box-opened.webp`
        : `${ASSET_BASE}/memory-box-closed.webp`;

  const [rsvpSubmittedGlow, setRsvpSubmittedGlow] = React.useState(false);

  // Sự kiện đa lễ, lịch đa tháng & đếm ngược
  const visibleEvents = React.useMemo(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Trung tâm triển lãm tiệc cưới",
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
      const isPrimary = Boolean(
        primary && primary.year === year && primary.month === month && primary.day === i,
      );
      cells.push({ day: i, events: evts, isPrimary });
    }

    return {
      monthText: String(month + 1).padStart(2, "0"),
      yearText: String(year),
      cells,
    };
  }, [viewingYm, eventDateStr, visibleEvents, data.date]);

  // Đóng dấu mộc #895E5A giáng mạnh trên lịch
  const [stampedCalKey, setStampedCalKey] = React.useState<string | null>(null);
  const [stampJustPressed, setStampJustPressed] = React.useState(false);
  const stampTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    };
  }, []);

  const primaryDayKey = (() => {
    const p = extractHcmYmd(eventDateStr);
    return p ? `${p.year}-${p.month}-${p.day}` : "2027-2-20";
  })();
  const activeCalKey = stampedCalKey ?? primaryDayKey;

  const handleStampCalendarDay = (day: number, events: WeddingEvent[]) => {
    if (events.length === 0) return;
    playInteractionSfx("vintage-stamp", { muted: sfxMuted });
    setStampedCalKey(`${viewingYm.year}-${viewingYm.month}-${day}`);
    if (!reduce) {
      setStampJustPressed(true);
      if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
      stampTimerRef.current = setTimeout(() => {
        setStampJustPressed(false);
        stampTimerRef.current = null;
      }, 420);
    }
  };

  const selectedDayEvents = React.useMemo(() => {
    const [, , dayStr] = activeCalKey.split("-");
    const dayNum = Number(dayStr);
    const found = calendarGrid.cells.find((c) => c.day === dayNum)?.events;
    return found && found.length > 0 ? found : visibleEvents.slice(0, 1);
  }, [activeCalKey, calendarGrid.cells, visibleEvents]);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const groomName = data.couple?.groomName || "Thanh Tùng";
  const brideName = data.couple?.brideName || "Ngọc Diệp";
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

  const familySides = isBrideFirst
    ? [
      {
        key: "bride",
        code: "01 / NHÀ GÁI",
        parents: brideParentsList,
        fallbackParent: "Ông Bà Nhà Gái",
        roleLabel: data.couple?.brideTitle || "Cô dâu",
        personName: brideFullName,
      },
      {
        key: "groom",
        code: "02 / NHÀ TRAI",
        parents: groomParentsList,
        fallbackParent: "Ông Bà Nhà Trai",
        roleLabel: data.couple?.groomTitle || "Chú rể",
        personName: groomFullName,
      },
    ]
    : [
      {
        key: "groom",
        code: "01 / NHÀ TRAI",
        parents: groomParentsList,
        fallbackParent: "Ông Bà Nhà Trai",
        roleLabel: data.couple?.groomTitle || "Chú rể",
        personName: groomFullName,
      },
      {
        key: "bride",
        code: "02 / NHÀ GÁI",
        parents: brideParentsList,
        fallbackParent: "Ông Bà Nhà Gái",
        roleLabel: data.couple?.brideTitle || "Cô dâu",
        personName: brideFullName,
      },
    ];

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    if (!document.getElementById("archive-scrapbook-fonts")) {
      const link = document.createElement("link");
      link.id = "archive-scrapbook-fonts";
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;500&family=IBM+Plex+Mono:wght@400;500&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  return (
    <div
      ref={rootRef}
      data-template-id="the-archive-of-us"
      className={cn(
        "relative w-full antialiased selection:bg-[#CBBBA5]/35 selection:text-[#292925]",
        contained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen overflow-x-hidden",
      )}
      style={{
        backgroundColor: BG_IVORY,
        color: INK_BLACK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Mặt giấy Archive Ivory liền mạch toàn trang */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-archive-ivory.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
          opacity: 0.24,
        }}
      />

      {/* Nút nhạc nền nổi */}
      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai điệu lưu giữ kỷ niệm"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA HỒ SƠ SCRAPBOOK & MỞ GẬP BÌA KRAFT BẢN LỀ TRÁI (1300ms)
          ============================================================ */}
      {!coverGone && (
        <div
          key="archive-folder-cover"
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-6 select-none",
            isOpening && "pointer-events-none",
          )}
        >
          {/* Nền giấy Archive Ivory khi bìa đóng */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: BG_IVORY,
              backgroundImage: `url(${ASSET_BASE}/bg-archive-ivory.webp)`,
              backgroundSize: "420px auto",
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          />

          {/* Lớp giấy can bán trong suốt giữa folder và Hero (ZERO backdrop-blur) */}
          <div
            ref={vellumSheetRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-6 sm:inset-10 z-10 border"
            style={{
              backgroundColor: "rgba(250, 249, 245, 0.86)",
              borderColor: "#D9D7CF",
              opacity: 0,
              transform: "translate3d(0px, 0px, 0px)",
              willChange: "transform, opacity",
            }}
          />

          {/* Chính giữa: Bìa hồ sơ Kraft bản lề trái + tài liệu lấp ló xòe bung khi mở */}
          <div className="relative z-20 mt-4 w-full max-w-[336px] drop-shadow-[0_14px_30px_rgba(41,41,37,0.14)]">
            {/* Tài liệu kẹp bên trong khe trên (xòe bung khi mở hồ sơ) */}
            <div aria-hidden="true" className="pointer-events-none relative mx-auto h-0 w-full">
              <div
                ref={peekPhotoRef}
                className="absolute -top-6 left-[34%] h-14 w-16 overflow-hidden border-[3px] border-[#FAF9F5] bg-[#FAF9F5] shadow-[0_3px_10px_rgba(41,41,37,0.14)]"
                style={{ transform: "rotate(-3.5deg)", willChange: "transform, opacity" }}
              >
                <img
                  src={heroPhotoUrl}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover object-top contrast-[0.96] saturate-[0.86]"
                />
              </div>

              <div
                ref={peekVellumRef}
                className="absolute -top-8 right-5 h-16 w-[44%] border shadow-xs"
                style={{
                  backgroundColor: "rgba(250, 249, 245, 0.88)",
                  borderColor: "#D9D7CF",
                  transform: "rotate(2.4deg)",
                  willChange: "transform, opacity",
                }}
              >
                <div className="px-2.5 pt-2">
                  <span
                    className="block text-[8px] tracking-[0.18em] opacity-65"
                    style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
                  >
                    TƯ LIỆU LƯU TRỮ
                  </span>
                </div>
              </div>
            </div>

            {/* Mặt bìa hồ sơ trước xoay bản lề trái (an toàn iOS WebKit) */}
            <div
              ref={folderFrontRef}
              className="relative z-10 aspect-[320/268] w-full"
              style={{
                transformOrigin: "left center",
                transform: "perspective(1000px) rotateY(0deg)",
                opacity: isOpening && reduce ? 0 : 1,
                transition: reduce ? "opacity 0.16s ease" : undefined,
                willChange: "transform, opacity",
              }}
            >
              <img
                src={`${ASSET_BASE}/archive-folder-tab.webp`}
                alt="Hồ sơ lưu trữ lễ cưới"
                loading="eager"
                decoding="async"
                className="h-full w-full object-fill"
              />

              <span
                className="absolute left-[6%] top-[3.5%] text-[10px] tracking-[0.18em]"
                style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
              >
                HỒ SƠ 01
              </span>

              <div className="absolute inset-x-4 sm:inset-x-6 top-[16%] bottom-[6.5%] flex flex-col items-center justify-between text-center">
                <div className="flex w-full items-start justify-between gap-2">
                  <div
                    className="h-[76px] w-[62px] sm:h-[88px] sm:w-[72px] shrink-0 overflow-hidden border-[3px] border-[#FAF9F5] bg-[#FAF9F5] shadow-[0_3px_10px_rgba(41,41,37,0.14)]"
                    style={{ transform: "rotate(-2deg)" }}
                  >
                    <img
                      src={heroPhotoUrl}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-top contrast-[0.98] saturate-[0.88]"
                    />
                  </div>

                  <img
                    src={`${ASSET_BASE}/archive-postage-stamp.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="mt-1 h-[54px] w-[48px] sm:h-[60px] sm:w-[54px] shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(41,41,37,0.1)]"
                    style={{ transform: "rotate(3deg)" }}
                  />
                </div>

                <div
                  className="w-full border-t border-b py-1.5 sm:py-2"
                  style={{ borderColor: "rgba(41,41,37,0.16)" }}
                >
                  <h2
                    className="text-[clamp(17px,5.5vw,27px)] leading-[1.14] font-normal tracking-wide whitespace-nowrap"
                    style={{
                      fontFamily: TITLE_FONT,
                      fontSynthesis: "none",
                      color: INK_BLACK,
                    }}
                  >
                    {groomName}{" "}
                    <span className="italic" style={{ color: STAMP_BURGUNDY }}>
                      &amp;
                    </span>{" "}
                    {brideName}
                  </h2>
                </div>

                <div className="flex w-full items-center justify-between gap-2">
                  <div
                    className="relative inline-flex shrink-0 items-center px-2.5 sm:px-3 py-1"
                    style={{ transform: "rotate(-1deg)" }}
                  >
                    <img
                      src={`${ASSET_BASE}/archive-label-tag.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                    />
                    <span
                      className="relative z-10 pl-1.5 sm:pl-2 text-[9px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap"
                      style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
                    >
                      {stampDateDot}
                    </span>
                  </div>

                  {/* Dấu mộc niêm phong có chấm sóng nhấp nháy mời chạm mở */}
                  <button
                    ref={stampButtonRef}
                    type="button"
                    data-cover-open="true"
                    onClick={handleOpenCover}
                    disabled={isOpening}
                    aria-label="Chạm mở hồ sơ lưu trữ thiệp cưới"
                    className="relative inline-flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border-[1.5px] border-dashed px-3 py-1.5 text-center transition-colors hover:bg-[#895E5A]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                    style={{
                      borderColor: STAMP_BURGUNDY,
                      color: STAMP_BURGUNDY,
                      backgroundColor: "rgba(250, 249, 245, 0.78)",
                      fontFamily: MONO_FONT,
                      transform: "rotate(-4deg)",
                      willChange: "transform",
                    }}
                  >
                    <TapBeacon active={!isOpening} />
                    <span className="flex flex-col items-start">
                      <span className="whitespace-nowrap text-[9px] sm:text-[10px] font-semibold tracking-[0.08em] uppercase leading-tight">
                        Chạm mở hồ sơ
                      </span>
                      <span className="mt-0.5 whitespace-nowrap text-[7px] tracking-[0.16em] opacity-80 leading-none">
                        {stampDateDot}
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            ref={coverHintRef}
            className="relative z-20 mt-7 flex flex-col items-center text-center"
            style={{
              opacity: isOpening && reduce ? 0 : 1,
              transition: reduce ? "opacity 0.16s ease" : undefined,
              willChange: "opacity",
            }}
          >
            <p
              className="text-[11px] uppercase tracking-[0.2em] font-medium"
              style={{ color: DUSTY_BROWN }}
            >
              {coverEyebrow}
            </p>
            {guestName && guestName.trim().length > 0 && (
              <p className="mt-2.5 text-xs tracking-[0.12em]" style={{ color: INK_BLACK }}>
                Thân gửi: <span className="font-medium">{guestName}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          THÂN THIỆP 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER + FOOTER
          ============================================================ */}
      <ArchiveScrollContext.Provider value={scrollContextValue}>
        <main
          className={cn(
            "relative z-10 mx-auto flex w-full max-w-[580px] flex-col gap-20 px-5 pb-16 sm:gap-24 sm:px-7 sm:pb-20",
            contained ? "pt-14 sm:pt-14" : "pt-10 sm:pt-12",
          )}
        >
          {/* 1. HERO (order: -1) */}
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
                style={{ color: DUSTY_BROWN }}
              >
                {coverEyebrow}
              </p>

              <div className="relative mx-auto w-full max-w-[356px] pt-3 pb-2">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1 top-5 bottom-0 bg-[#CBBBA5]/45 shadow-xs"
                  style={{ transform: "rotate(1.6deg)" }}
                />

                <div
                  className="relative z-10 bg-[#FAF9F5] p-3 pb-4 shadow-[0_12px_30px_rgba(41,41,37,0.1)]"
                  style={{ transform: "rotate(-0.7deg)" }}
                >
                  <div
                    className="mb-2 flex items-center justify-start text-[10px] tracking-[0.18em]"
                    style={{ fontFamily: MONO_FONT, color: OLIVE_GREY }}
                  >
                    <span>01 · LƯU TRỮ</span>
                  </div>

                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#F2EFE7]">
                    <img
                      src={heroPhotoUrl}
                      alt={`${groomFullName} & ${brideFullName}`}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-top contrast-[0.98] saturate-[0.9]"
                    />
                  </div>

                  <p
                    className="mt-3 text-lg leading-none"
                    style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: DUSTY_BROWN }}
                  >
                    Khoảnh khắc bắt đầu hành trình chung đôi...
                  </p>
                </div>

                <div
                  className="pointer-events-none absolute -top-2 -right-2 z-20 flex flex-col items-center"
                  style={{ transform: "rotate(3.5deg)" }}
                >
                  <img
                    src={`${ASSET_BASE}/archive-postage-stamp.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="h-[68px] w-[58px] sm:h-[76px] sm:w-[66px] object-contain drop-shadow-[0_3px_8px_rgba(41,41,37,0.14)]"
                  />
                  <div
                    className="-mt-6 -ml-8"
                    style={{ transform: "rotate(-11deg)", opacity: 0.88 }}
                  >
                    <ArchiveStampSvg dateText={stampDateDot} compact />
                  </div>
                </div>
              </div>

              <h1
                className="mt-8 text-[36px] sm:text-[46px] leading-[1.14] font-normal tracking-wide"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSynthesis: "none",
                  color: INK_BLACK,
                }}
              >
                <span className="block">{groomFullName}</span>
                <span
                  className="my-0.5 block italic text-2xl sm:text-3xl font-normal"
                  style={{ color: STAMP_BURGUNDY }}
                >
                  &amp;
                </span>
                <span className="block italic">{brideFullName}</span>
              </h1>

              <div className="mt-4 flex items-center justify-center gap-3">
                <span
                  className="h-[1px] w-7"
                  style={{ backgroundColor: KRAFT_BEIGE }}
                  aria-hidden="true"
                />
                <span
                  className="text-xs sm:text-sm tracking-[0.22em]"
                  style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
                >
                  {stampDateDot}
                </span>
                <span
                  className="h-[1px] w-7"
                  style={{ backgroundColor: KRAFT_BEIGE }}
                  aria-hidden="true"
                />
              </div>

              {data.quote && (
                <p
                  className="mt-5 max-w-[390px] text-[13px] sm:text-sm italic leading-[1.72]"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: DUSTY_BROWN,
                  }}
                >
                  &ldquo;{data.quote}&rdquo;
                </p>
              )}
            </div>
          </section>

          {coverGone && (
            <>
              {/* 2. GIA ĐÌNH HAI BÊN (family) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-7"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
                        }}
                      >
                        Gia Đình Hai Bên
                      </h2>

                      <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
                        {familySides.map((side, sIdx) => (
                          <div
                            key={side.key}
                            className={cn(
                              "flex w-[88%] flex-col justify-between border-l-2 bg-[#FAF9F5]/80 px-5 py-4 text-left shadow-[0_4px_14px_rgba(41,41,37,0.05)] sm:w-full",
                              sIdx === 0 ? "mr-auto" : "ml-auto sm:mt-5",
                            )}
                            style={{
                              borderColor: KRAFT_BEIGE,
                              transform:
                                sIdx === 0 ? "rotate(-0.6deg)" : "rotate(0.7deg)",
                            }}
                          >
                            <div>
                              <span
                                className="block text-[10px] tracking-[0.2em] mb-2"
                                style={{ fontFamily: MONO_FONT, color: OLIVE_GREY }}
                              >
                                {side.code}
                              </span>
                              <div
                                className="flex flex-col gap-0.5 text-[13px] sm:text-sm leading-[1.72]"
                                style={{ color: INK_BLACK }}
                              >
                                {side.parents.length > 0 ? (
                                  side.parents.map((p, idx) => (
                                    <span key={idx}>{p}</span>
                                  ))
                                ) : (
                                  <span>{side.fallbackParent}</span>
                                )}
                              </div>
                            </div>

                            <div
                              className="mt-3 border-t pt-2.5"
                              style={{ borderColor: BORDER_ARCHIVE }}
                            >
                              <span
                                className="block text-[10px] uppercase tracking-[0.16em]"
                                style={{ color: DUSTY_BROWN }}
                              >
                                {side.roleLabel}
                              </span>
                              <span
                                className="mt-0.5 block text-xl font-normal"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  fontSynthesis: "none",
                                  color: INK_BLACK,
                                }}
                              >
                                {side.personName}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 3. THỜI GIAN & ĐỊA ĐIỂM (map) — Vé triển lãm xé rời cuống */}
              {!hiddenSections.has("map") && (
                <section
                  style={{ order: orderOf("map") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-6"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
                        }}
                      >
                        Thời Gian &amp; Địa Điểm
                      </h2>

                      <div className="flex w-full flex-col gap-7">
                        {visibleEvents.map((evt, idx) => (
                          <ExhibitionTicketCard
                            key={evt.id || `event-${idx}`}
                            event={evt}
                            index={idx}
                            fallbackDate={data.date || "2027-03-20T10:00:00+07:00"}
                            sfxMuted={sfxMuted}
                          />
                        ))}
                      </div>
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 4. CHUYỆN CHÚNG MÌNH (story — 4 kỷ vật đóng kín -> mở ra mới thấy bí mật) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="flex flex-col items-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-7 text-center"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>

                      <ScrapbookStorySeries
                        milestones={storyMilestones}
                        albumPhotos={albumPhotos}
                        fallbackPhotoUrl={heroPhotoUrl}
                        stampDateText={stampDateDot}
                        sfxMuted={sfxMuted}
                      />
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 5. TRANG PHỤC THAM DỰ (dresscode — Tệp quạt màu xòe tay) */}
              {!hiddenSections.has("dresscode") && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-4"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
                        }}
                      >
                        Trang Phục Tham Dự
                      </h2>

                      <DressCodeFanDeck colors={dressColors} sfxMuted={sfxMuted} />
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 6. LỊCH NGÀY VUI & ĐẾM NGƯỢC (calendar — Dấu mộc giáng mạnh + đèn báo nháy) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="relative mx-auto flex w-full max-w-[420px] flex-col items-center pt-4">
                      <div className="relative z-20 -mb-3.5 inline-flex items-center gap-2 px-5 py-1.5 drop-shadow-[0_3px_8px_rgba(41,41,37,0.12)]">
                        <img
                          src={`${ASSET_BASE}/archive-label-tag.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                        />
                        <div className="relative z-10 flex items-center gap-2 pl-2.5">
                          {eventMonths.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setMonthPageIdx((i) => Math.max(0, i - 1))}
                              disabled={safeMonthIdx === 0}
                              aria-label="Tháng trước"
                              className="flex h-5 w-5 items-center justify-center disabled:opacity-35"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <span
                            className="text-[11px] uppercase tracking-[0.2em]"
                            style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
                          >
                            THÁNG {calendarGrid.monthText} · {calendarGrid.yearText}
                          </span>
                          {eventMonths.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setMonthPageIdx((i) => Math.min(eventMonths.length - 1, i + 1))
                              }
                              disabled={safeMonthIdx >= eventMonths.length - 1}
                              aria-label="Tháng sau"
                              className="flex h-5 w-5 items-center justify-center disabled:opacity-35"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        className="relative z-10 flex w-full flex-col items-center bg-[#FAF9F5] px-5 pt-8 pb-7 sm:px-7 shadow-[0_8px_24px_rgba(41,41,37,0.07)]"
                        style={{ transform: "rotate(-0.4deg)" }}
                      >
                        <h2
                          className="text-[28px] sm:text-[32px] font-normal italic tracking-wide mb-4"
                          style={{
                            fontFamily: TITLE_FONT,
                            fontSynthesis: "none",
                            color: INK_BLACK,
                          }}
                        >
                          Lịch Ngày Vui
                        </h2>

                        <div
                          className="w-full border-y py-4"
                          style={{ borderColor: BORDER_ARCHIVE }}
                        >
                          <div
                            className="grid grid-cols-7 gap-1 text-[10px] uppercase tracking-wider mb-2"
                            style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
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
                                        aria-label={`Đóng dấu mộc ngày cưới ${cell.day}`}
                                        className="relative flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                                        style={{
                                          backgroundColor: isStamped
                                            ? "rgba(137, 94, 90, 0.14)"
                                            : cell.isPrimary
                                              ? BG_IVORY
                                              : "transparent",
                                          borderWidth: isStamped ? "2px" : "1.5px",
                                          borderStyle: isStamped ? "solid" : "dashed",
                                          borderColor: isStamped
                                            ? STAMP_BURGUNDY
                                            : DUSTY_BROWN,
                                          color: isStamped ? STAMP_BURGUNDY : INK_BLACK,
                                          transform: isStamped
                                            ? stampJustPressed
                                              ? "scale3d(2.0, 2.0, 1) rotate(-10deg)"
                                              : "scale3d(1, 1, 1) rotate(-4deg)"
                                            : "scale3d(1, 1, 1)",
                                          transition: reduce
                                            ? "none"
                                            : "transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)",
                                        }}
                                      >
                                        {!isStamped && !stampedCalKey && (
                                          <m.span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -inset-1 rounded-full border border-dashed"
                                            style={{ borderColor: STAMP_BURGUNDY }}
                                            animate={reduce ? undefined : { opacity: [0.25, 0.78, 0.25] }}
                                            transition={reduce ? undefined : { duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
                                          />
                                        )}
                                        <span
                                          className="relative z-10 font-semibold"
                                          style={{ fontFamily: MONO_FONT }}
                                        >
                                          {cell.day}
                                        </span>
                                      </button>
                                    ) : (
                                      <span style={{ color: INK_BLACK }}>{cell.day}</span>
                                    ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div
                          data-calendar-summary="true"
                          className="mt-3 mb-5 flex flex-col items-center gap-1"
                        >
                          <span
                            className="text-[11px] tracking-[0.06em]"
                            style={{
                              color: stampedCalKey ? STAMP_BURGUNDY : OLIVE_GREY,
                            }}
                          >
                            {stampedCalKey
                              ? "Đã đóng dấu mộc lưu lịch ngày chung đôi"
                              : "Chạm ngày cưới để đóng dấu mộc lưu lịch"}
                          </span>
                          {selectedDayEvents.map((evt, eIdx) => {
                            const ep = formatWeddingDateParts(evt.startsAt || eventDateStr);
                            return (
                              <p
                                key={evt.id || eIdx}
                                className="text-xs"
                                style={{ color: DUSTY_BROWN }}
                              >
                                <span className="font-medium" style={{ color: INK_BLACK }}>
                                  {evt.title || "Lễ Thành Hôn"}
                                </span>{" "}
                                · {ep.time} · {evt.venueName}
                              </p>
                            );
                          })}
                        </div>

                        <div className="mb-6 flex w-full items-center justify-center">
                          {[
                            { label: "Ngày", val: padCountdownUnit(countdown.days) },
                            { label: "Giờ", val: padCountdownUnit(countdown.hours) },
                            { label: "Phút", val: padCountdownUnit(countdown.minutes) },
                            { label: "Giây", val: padCountdownUnit(countdown.seconds) },
                          ].map((item, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && (
                                <span
                                  aria-hidden="true"
                                  className="h-8 w-[1px] shrink-0"
                                  style={{ backgroundColor: BORDER_ARCHIVE }}
                                />
                              )}
                              <div className="flex flex-1 flex-col items-center justify-center px-1">
                                <span
                                  className="text-2xl sm:text-[28px] font-normal leading-none"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    fontSynthesis: "none",
                                    color: INK_BLACK,
                                  }}
                                >
                                  {item.val}
                                </span>
                                <span
                                  className="mt-1.5 text-[10px] uppercase tracking-[0.16em]"
                                  style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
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
                          className="inline-flex min-h-[38px] items-center gap-1.5 border bg-white px-5 py-2 text-xs font-medium tracking-wide transition-colors hover:bg-[#F2EFE7]"
                          style={{ borderColor: KRAFT_BEIGE, color: INK_BLACK }}
                        >
                          <Calendar
                            className="h-3.5 w-3.5"
                            style={{ color: STAMP_BURGUNDY }}
                            aria-hidden="true"
                          />
                          <span>Lưu Vào Lịch</span>
                        </a>
                      </div>
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 7. HỘP QUÀ MỪNG CƯỚI (gift — Memory Box đặt trực tiếp trên nền giấy + đèn báo) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center py-2">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide mb-3"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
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
                        aria-label="Mở hộp Memory Box mừng cưới"
                        className="relative my-1 h-48 w-48 cursor-pointer touch-manipulation transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                      >
                        <img
                          src={giftImageSrc}
                          alt="Hộp Memory Box mừng cưới"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(41,41,37,0.12)]"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={handleGiftOpenClick}
                        disabled={isGiftOpening}
                        className="relative mt-3 inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 px-6 py-2.5 drop-shadow-[0_4px_10px_rgba(41,41,37,0.1)] transition-transform duration-300 hover:scale-[1.02] disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#895E5A]"
                        style={{ transform: "rotate(-1deg)" }}
                      >
                        <img
                          src={`${ASSET_BASE}/archive-label-tag.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                        />
                        <span className="relative z-10 inline-flex items-center gap-2 pl-3">
                          <span
                            className="text-xs font-medium tracking-[0.14em] uppercase"
                            style={{ fontFamily: MONO_FONT, color: STAMP_BURGUNDY }}
                          >
                            {giftTappedOnce ? "Mở Hộp Quà Mừng" : "Chạm Mở Hộp Quà Mừng"}
                          </span>
                        </span>
                      </button>
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 8. XÁC NHẬN THAM DỰ (rsvp) */}
              {!hiddenSections.has("rsvp") && (
                <section style={{ order: orderOf("rsvp") }} className="w-full">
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
                      wrap: "bg-transparent text-[#292925]",
                      eyebrow: "text-[#929487]",
                      heading:
                        "font-display font-normal italic tracking-wide text-[#292925] [font-synthesis:none]",
                      subtext: "text-[#887765]",
                      card: "bg-[#FAF9F5] border border-[#CBBBA5]/70 text-[#292925] shadow-[0_8px_22px_rgba(41,41,37,0.06)]",
                      input:
                        "rounded-none border-0 border-b border-[#CBBBA5] bg-transparent px-0 text-[#292925] placeholder:text-[#887765]/70 focus:border-[#895E5A] focus:ring-0",
                      primaryBtn:
                        "bg-[#895E5A] border-[#895E5A] text-[#FAF9F5] hover:bg-[#734E4A] font-medium rounded-none",
                      outlineBtn:
                        "border-[#CBBBA5] bg-[#FAF9F5] text-[#292925] hover:bg-[#F2EFE7] rounded-none",
                      alert: "border-[#CBBBA5] bg-[#FAF9F5] text-[#292925]",
                      badge: "border-[#CBBBA5] bg-white text-[#895E5A]",
                      optionBg: "#FAF9F5",
                      optionColor: "#292925",
                    }}
                  />
                </section>
              )}

              {/* 9. ALBUM ẢNH CƯỚI (album — Xấp ảnh rửa tay lật từng tấm + Contact Sheet 35mm) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  style={{ order: orderOf("album") }}
                  className="flex flex-col items-center text-center"
                >
                  <ArchiveReveal className="w-full">
                    <div className="flex flex-col items-center gap-6">
                      <h2
                        className="text-[28px] sm:text-[32px] font-normal tracking-wide"
                        style={{
                          fontFamily: TITLE_FONT,
                          fontSynthesis: "none",
                          color: INK_BLACK,
                        }}
                      >
                        Album Ảnh Cưới
                      </h2>

                      <ScrapbookPhotoDeck
                        photos={albumPhotos}
                        stampDateText={stampDateDot}
                        sfxMuted={sfxMuted}
                        onOpenLightbox={(idx) => setLightboxIndex(idx)}
                      />

                      <ContactSheetStrip
                        photos={albumPhotos}
                        onSelectPhoto={(idx) => setLightboxIndex(idx)}
                      />

                      <p
                        className="text-[10px] tracking-[0.14em] uppercase"
                        style={{ fontFamily: MONO_FONT, color: DUSTY_BROWN }}
                      >
                        Chạm dải phim 35mm để xem lớn
                      </p>
                    </div>
                  </ArchiveReveal>
                </section>
              )}

              {/* 10. ALBUM QR CHO KHÁCH (albumQr) */}
              {!isFree &&
                !hiddenSections.has("albumQr") &&
                effectiveWeddingSlug && (
                  <section
                    style={{ order: orderOf("albumQr") }}
                    className="relative mx-auto w-full max-w-[420px] pt-4"
                  >
                    <div
                      className="relative z-20 mx-auto -mb-3 inline-flex items-center px-4 py-1 drop-shadow-[0_3px_8px_rgba(41,41,37,0.12)]"
                      style={{ transform: "rotate(-1.5deg)" }}
                    >
                      <img
                        src={`${ASSET_BASE}/archive-label-tag.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                      />
                      <span
                        className="relative z-10 pl-2.5 text-[10px] tracking-[0.16em]"
                        style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
                      >
                        KỶ NIỆM CHUNG ĐÔI
                      </span>
                    </div>

                    <div
                      className="relative z-10 bg-[#FAF9F5] pt-3 shadow-[0_8px_24px_rgba(41,41,37,0.08)]"
                      style={{ transform: "rotate(0.8deg)" }}
                    >
                      <GuestAlbumQr
                        slug={effectiveWeddingSlug}
                        accentColor={STAMP_BURGUNDY}
                        textColor={INK_BLACK}
                        mutedColor={DUSTY_BROWN}
                      />
                    </div>
                  </section>
                )}

              {/* FOOTER (order: 999) */}
              <footer
                style={{ order: 999, borderColor: BORDER_ARCHIVE }}
                className="flex flex-col items-center border-t pt-8 pb-6 text-center"
              >
                <div
                  className={cn(
                    "mb-4 transition-transform duration-700",
                    rsvpSubmittedGlow && "scale-110",
                  )}
                >
                  <ArchiveStampSvg dateText={stampDateDot} topText="CẢM ƠN" />
                </div>

                <h3
                  className="text-xl sm:text-2xl font-normal italic mb-2"
                  style={{
                    fontFamily: TITLE_FONT,
                    fontSynthesis: "none",
                    color: INK_BLACK,
                  }}
                >
                  Chân Thành Cảm Ơn
                </h3>

                <p
                  className="max-w-[360px] text-[13px] sm:text-sm leading-[1.7]"
                  style={{ color: DUSTY_BROWN }}
                >
                  {data.ui?.thankYouBody ||
                    "Cảm ơn bạn đã trở thành một phần trong câu chuyện của chúng mình."}
                </p>

                <p
                  className="mt-4 text-xl"
                  style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none", color: STAMP_BURGUNDY }}
                >
                  {coupleDisplayName}
                </p>
              </footer>
            </>
          )}
        </main>
      </ArchiveScrollContext.Provider>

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

export default TheArchiveOfUsTemplate;
