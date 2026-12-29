"use client";

import * as React from "react";
import { m } from "motion/react";
import {
  ArrowUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plane,
} from "lucide-react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import type { GiftBoxStage } from "@/hooks/useGiftBoxInteraction";
import {
  getEventDirectionsUrl,
  getNearestUpcomingEvent,
  getVisibleEventsForGuest,
} from "@/lib/events";
import { playInteractionSfx } from "@/lib/sfx";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
} from "@/lib/utils";
import type {
  TemplatePhotoItem,
  WeddingEvent,
  WeddingPlan,
} from "@/lib/wedding-types";
import { useWeddingCountdown } from "@/templates/shared/useCountdown";
import type { WeddingTemplateProps } from "../types";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import {
  buildGoogleCalendarUrl,
  CalendarMonthTabs,
  splitParents,
  StandardReveal,
  useMultiMonthCalendar,
  useStandardCoverLifecycle,
  useStandardGiftBox,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/chuyen-bay-tram-nam";
const NAVY_MIDNIGHT = "#0A1520";
const ARCHIVAL_CREAM = "#F7F3EA";
const LINEN_SHADE = "#EFE9DC";
const CHAMPAGNE_BRASS = "#B89352";
const PALE_CHAMPAGNE = "#DFC99B";
const CHARCOAL_INK = "#141E29";
const MUTED_SLATE = "#5C6773";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const COUPLE_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const DISPLAY_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const LUGGAGE_TAG_CLIP =
  "polygon(15% 0%, 85% 0%, 100% 18%, 100% 100%, 0% 100%, 0% 18%)";

const DEFAULT_DRESS_COLORS = [
  "#0A1520",
  "#EFE9DC",
  "#B89352",
  "#495867",
  "#D3C5B0",
] as const;

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
    {
      year: "2022",
      title: "Chuyến Bay Định Mệnh",
      content:
        "Số ghế 14A và 14B trên chuyến bay đêm Hà Nội — Sài Gòn vô tình nối hai cuộc đời bận rộn thành một điểm hẹn chung.",
    },
    {
      year: "2024",
      title: "Những Dặm Bay Xa",
      content:
        "Hai năm yêu xa nối dài bằng những tấm thẻ lên máy bay ép phẳng trong sổ tay và những buổi đón nhau ở ga đến.",
    },
    {
      year: "2026",
      title: "Lời Cầu Hôn Lúc Hoàng Hôn",
      content:
        "Chiếc nhẫn trao nhau bên khung cửa sổ nhìn ra đường băng rực nắng, khép lại mọi chuyến đi một mình.",
    },
    {
      year: "2027",
      title: "Hạ Cánh Về Chung Một Nhà",
      content:
        "Trân trọng mời bạn lên chuyến bay đặc biệt mang tên Hạnh Phúc cùng tụi mình trong ngày trọng đại.",
    },
  ];

const AVIATION_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border-y border-[#B89352]/40 bg-[#F7F3EA] px-2 py-7 sm:px-4",
  eyebrow: "text-[#B89352]",
  heading: "text-[#0A1520] font-normal tracking-[0.01em]",
  subtext: "text-[#5C6773]",
  card: "border border-[#B89352]/35 bg-[#FBF8F1]",
  input:
    "border border-[#B89352]/45 bg-[#FBF8F1] text-[#0A1520] placeholder:text-[#5C6773]/60 focus:border-[#0A1520]",
  primaryBtn:
    "bg-[#0A1520] text-[#DFC99B] hover:bg-[#142538] border border-[#B89352]/65 uppercase tracking-[0.16em] text-[11px] font-medium min-h-[46px]",
  outlineBtn:
    "border border-[#0A1520]/75 text-[#0A1520] hover:bg-[#0A1520] hover:text-[#F7F3EA] min-h-[46px]",
  alert: "border border-[#B89352]/45 bg-[#EFE9DC]/65 text-[#0A1520]",
  badge: "bg-[#0A1520] text-[#DFC99B]",
  optionBg: "#FBF8F1",
  optionColor: "#0A1520",
};

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Dò ancestor cuộn gần nhất (tránh kẹt trên ?embed=1 hoặc khung contained). */
function findNearestScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = el?.parentElement ?? null;
  const view = el?.ownerDocument.defaultView ?? window;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = view.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/** Thanh Đường Bay theo cuộn trang (0 React setState, thuần passive scroll + RAF). */
function FlightPathScrollTracker({
  contained,
  reduce,
}: {
  contained: boolean;
  reduce: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const planeRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const hostEl = hostRef.current;
    const trackEl = trackRef.current;
    const planeEl = planeRef.current;
    if (!hostEl || !trackEl || !planeEl) return;

    const scrollRoot = findNearestScrollParent(hostEl);
    let rafId = 0;

    const syncPlane = () => {
      rafId = 0;
      const travel = Math.max(40, trackEl.clientHeight - 16);
      let progress = 0;
      if (scrollRoot) {
        const max = scrollRoot.scrollHeight - scrollRoot.clientHeight;
        progress = max > 4 ? clamp01(scrollRoot.scrollTop / max) : 0;
      } else {
        const doc = hostEl.ownerDocument;
        const win = doc.defaultView ?? window;
        const max =
          doc.documentElement.scrollHeight -
          (win.innerHeight || doc.documentElement.clientHeight);
        const top = win.scrollY || doc.documentElement.scrollTop || 0;
        progress = max > 4 ? clamp01(top / max) : 0;
      }
      planeEl.style.transform = `translate3d(0px, ${(progress * travel).toFixed(1)}px, 0px)`;
    };

    const scheduleSync = () => {
      if (reduce) {
        syncPlane();
        return;
      }
      if (rafId) return;
      rafId = requestAnimationFrame(syncPlane);
    };

    syncPlane();
    const target = scrollRoot ?? (hostEl.ownerDocument.defaultView ?? window);
    target.addEventListener("scroll", scheduleSync, { passive: true });
    target.addEventListener("resize", scheduleSync, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      target.removeEventListener("scroll", scheduleSync);
      target.removeEventListener("resize", scheduleSync);
    };
  }, [contained, reduce]);

  const railBody = (
    <div
      ref={trackRef}
      className={cn(
        "relative flex flex-col items-center",
        contained ? "h-[min(56dvh,360px)] w-full" : "h-full w-full",
      )}
    >
      {/* Điểm Cất Cánh */}
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B89352]/75"
      />
      {/* Trục nét đứt đường bay */}
      <span
        aria-hidden="true"
        className="my-1 w-px flex-1 border-l border-dashed border-[#B89352]/38"
      />
      {/* Điểm Hạ Cánh */}
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full border border-[#B89352]/75 bg-[#F7F3EA]"
      />
      {/* Biểu tượng máy bay mũi hướng xuống theo chiều đọc */}
      <div
        ref={planeRef}
        className="absolute top-0 left-1/2 -ml-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#F7F3EA]/90"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 16 16"
          className="h-3 w-3 text-[#B89352]"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 14.5l1.15-3.9L14 8.95V7.5L9.15 8.85V4.6l1.7-1.35V2.1L8 2.95 5.15 2.1v1.15L6.85 4.6v4.25L2 7.5v1.45l4.85 1.65L8 14.5z" />
        </svg>
      </div>
    </div>
  );

  if (contained) {
    return (
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none sticky top-14 z-20 ml-auto mr-0.5 hidden h-0 w-4 overflow-visible min-[350px]:block"
      >
        {railBody}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-20 right-[max(4px,calc(50%-254px))] bottom-20 z-20 hidden w-4 flex-col items-center min-[350px]:flex"
    >
      {railBody}
    </div>
  );
}

/** Tuyến bay Boarding Pass Hero: Máy bay ánh kim lướt ngang đường nét đứt và đậu ở tâm. */
function HeroFlightArc({
  coverGone,
  reduce,
}: {
  coverGone: boolean;
  reduce: boolean;
}) {
  return (
    <div className="mt-5 flex items-center justify-center gap-3 px-2">
      <span
        className="text-[10px] font-medium tracking-[0.18em] uppercase"
        style={{ fontFamily: DISPLAY_FONT, color: CHARCOAL_INK }}
      >
        Hai Ngả
      </span>

      <div className="relative flex flex-1 max-w-[164px] items-center justify-center py-1">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-[#B89352]/65"
        />
        {coverGone && !reduce && (
          <m.span
            key="hero-jet-stream"
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0.85 }}
            animate={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-1/2 left-1/2 h-[1.5px] w-20 -translate-x-1/2 -translate-y-1/2 origin-left bg-gradient-to-r from-transparent via-[#B89352] to-[#DFC99B]"
          />
        )}
        <m.div
          key={coverGone ? "hero-plane-landed" : "hero-plane-idle"}
          initial={
            coverGone && !reduce
              ? { x: -42, opacity: 0.3, scale: 0.86 }
              : false
          }
          animate={{ x: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 bg-[#F7F3EA] px-2"
        >
          <img
            src={`${ASSET_BASE}/may-bay-anh-kim.webp`}
            alt=""
            aria-hidden="true"
            className="h-3.5 w-auto object-contain"
          />
        </m.div>
      </div>

      <span
        className="text-[10px] font-medium tracking-[0.18em] uppercase"
        style={{
          fontFamily: DISPLAY_FONT,
          color: CHAMPAGNE_BRASS,
        }}
      >
        Một Nhà
      </span>
    </div>
  );
}

/** Dấu bưu điện hàng không mảnh thuần hình học (không chèn chữ thừa). */
function AirmailPostmarkSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 112 36"
      className={cn("pointer-events-none select-none", className)}
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r="14"
        fill="none"
        stroke="#B89352"
        strokeWidth="0.9"
      />
      <circle
        cx="18"
        cy="18"
        r="10.2"
        fill="none"
        stroke="#0A1520"
        strokeWidth="0.55"
        strokeDasharray="2 1.8"
      />
      <path
        d="M12.5 18.2l11-3.5-3.2 4.3 2.4 2.4-3.7-.7-1.6 3.1-1.3-3.5-3.6-2.1z"
        fill="#0A1520"
        fillOpacity="0.72"
      />
      <path
        d="M37 11c8-3 14 3 22 0s14 3 22 0 14 3 22 0"
        fill="none"
        stroke="#B89352"
        strokeWidth="0.75"
      />
      <path
        d="M37 18c8-3 14 3 22 0s14 3 22 0 14 3 22 0"
        fill="none"
        stroke="#0A1520"
        strokeOpacity="0.65"
        strokeWidth="0.7"
      />
      <path
        d="M37 25c8-3 14 3 22 0s14 3 22 0 14 3 22 0"
        fill="none"
        stroke="#B89352"
        strokeWidth="0.75"
      />
    </svg>
  );
}

/** Cung đường bay cong nối giữa Chặng 01 và Chặng 02 (tự vẽ stroke-dashoffset khi vào màn hình). */
function FlightRouteArcSvg({ reduce }: { reduce: boolean }) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [drawn, setDrawn] = React.useState(reduce);

  React.useEffect(() => {
    if (reduce) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setDrawn(true), 0);
      return () => window.clearTimeout(id);
    }
    const scrollRoot = findNearestScrollParent(el);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { root: scrollRoot, threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  const showArc = reduce || drawn;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="mx-auto my-2 flex w-[250px] flex-col items-center justify-center"
    >
      <svg viewBox="0 0 260 52" className="h-[52px] w-full overflow-visible">
        <path
          d="M 24 40 Q 130 6 236 40"
          fill="none"
          stroke="#B89352"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <path
          d="M 24 40 Q 130 6 236 40"
          fill="none"
          stroke="#B89352"
          strokeWidth="1.25"
          strokeDasharray="240"
          strokeDashoffset={showArc ? 0 : 240}
          style={{
            transition: reduce
              ? "none"
              : "stroke-dashoffset 1050ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
        <circle cx="24" cy="40" r="3" fill="#0A1520" />
        <circle cx="24" cy="40" r="1.2" fill="#DFC99B" />
        <circle
          cx="236"
          cy="40"
          r="3.2"
          fill="#F7F3EA"
          stroke="#B89352"
          strokeWidth="1.2"
        />
        <circle cx="236" cy="40" r="1.2" fill="#B89352" />
        <g
          transform="translate(130 22)"
          style={{
            opacity: showArc ? 1 : 0,
            transition: reduce ? "none" : "opacity 500ms ease-out 420ms",
          }}
        >
          <circle r="10" fill="#F7F3EA" />
          <path
            d="M6 0H1.8l-3.1-4.8h-1.5L-1 0h-2.8l-1.2-1.7h-1.1l.7 1.7-.7 1.7H-5L-3.8 0H-1l-1.8 4.8h1.5L1.8 0H6z"
            fill="#B89352"
          />
        </g>
      </svg>
    </div>
  );
}

/** Quai dây da & móc khóa đồng thau nối vào lỗ khuyên thẻ hành lý ChamferedLeatherTag. */
function LuggageStrapSvg() {
  return (
    <svg
      viewBox="0 0 84 44"
      className="pointer-events-none relative z-20 mx-auto -mb-5 block h-10 w-[76px]"
      aria-hidden="true"
    >
      {/* Khoen D đồng thau treo ở đỉnh */}
      <rect
        x="28"
        y="2"
        width="28"
        height="11"
        rx="5.5"
        fill="none"
        stroke="#B89352"
        strokeWidth="2.2"
      />
      {/* Thân dây da xanh navy vát côn nhẹ xuống khuyên thẻ */}
      <path
        d="M32 9 H52 L48 39 C47.5 41.5 36.5 41.5 36 39 Z"
        fill="#0D1D2D"
        stroke="#B89352"
        strokeOpacity="0.72"
        strokeWidth="0.9"
      />
      {/* Đường chỉ khâu đôi nhũ vàng */}
      <line
        x1="35.5"
        y1="12"
        x2="38.2"
        y2="37"
        stroke="#DFC99B"
        strokeOpacity="0.65"
        strokeWidth="0.7"
        strokeDasharray="2 2"
      />
      <line
        x1="48.5"
        y1="12"
        x2="45.8"
        y2="37"
        stroke="#DFC99B"
        strokeOpacity="0.65"
        strokeWidth="0.7"
        strokeDasharray="2 2"
      />
      {/* Đinh tán đồng thau */}
      <circle cx="42" cy="18" r="2.2" fill="#DFC99B" stroke="#0A1520" strokeWidth="0.6" />
    </svg>
  );
}

/** Khung ảnh Album vào nhịp bưu thiếp đặt xuống bàn (chỉ dùng đơn lớp, không lồng Reveal). */
function PostcardPhotoTile({
  idx,
  reduce,
  isOddLead,
  children,
}: {
  idx: number;
  reduce: boolean;
  isOddLead: boolean;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = React.useState(reduce);

  React.useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShown(true), 0);
      return () => window.clearTimeout(id);
    }
    const scrollRoot = findNearestScrollParent(el);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { root: scrollRoot, rootMargin: "0px 0px -22% 0px", threshold: 0.05 },
    );
    io.observe(el);

    let lastCheck = 0;
    const checkNearBottom = () => {
      const now = Date.now();
      if (now - lastCheck < 160) return;
      lastCheck = now;
      if (scrollRoot) {
        if (
          scrollRoot.scrollTop + scrollRoot.clientHeight >=
          scrollRoot.scrollHeight - 80
        ) {
          setShown(true);
          io.disconnect();
        }
      } else {
        const doc = el.ownerDocument;
        const win = doc.defaultView ?? window;
        if (
          (win.innerHeight || doc.documentElement.clientHeight) +
            (win.scrollY || doc.documentElement.scrollTop || 0) >=
          doc.documentElement.scrollHeight - 80
        ) {
          setShown(true);
          io.disconnect();
        }
      }
    };

    const target = scrollRoot ?? (el.ownerDocument.defaultView ?? window);
    target.addEventListener("scroll", checkNearBottom, { passive: true });
    return () => {
      io.disconnect();
      target.removeEventListener("scroll", checkNearBottom);
    };
  }, [reduce]);

  const initialTilt = idx % 2 === 0 ? -0.9 : 0.9;
  const visible = reduce || shown;

  return (
    <div
      ref={ref}
      className={cn(isOddLead && "col-span-2")}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translate3d(0px, 0px, 0px) rotate(0deg)"
          : `translate3d(0px, 18px, 0px) rotate(${initialTilt}deg)`,
        transition: reduce
          ? "none"
          : `transform 580ms cubic-bezier(0.22, 1, 0.36, 1) ${(idx % 3) * 75}ms, opacity 520ms ease-out ${(idx % 3) * 75}ms`,
        willChange: visible ? undefined : "transform, opacity",
      }}
    >
      {children}
    </div>
  );
}

/** Ảnh chân dung Hero với fallback trời hoàng hôn + máy bay ánh kim nếu ảnh lỗi tải. */
function WindowPortraitImage({
  heroPhotoUrl,
  coupleDisplay,
  highPriority,
  className,
}: {
  heroPhotoUrl: string | null;
  coupleDisplay: string;
  highPriority: boolean;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const showHeroImg = Boolean(heroPhotoUrl && failedSrc !== heroPhotoUrl);

  if (showHeroImg && heroPhotoUrl) {
    return (
      <img
        src={heroPhotoUrl}
        alt={coupleDisplay}
        loading="eager"
        fetchPriority={highPriority ? "high" : undefined}
        onError={() => setFailedSrc(heroPhotoUrl)}
        className={cn("h-full w-full object-cover object-[50%_18%]", className)}
      />
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center p-4 text-center"
      style={{
        background:
          "linear-gradient(180deg, #0D1B2A 0%, #24374C 54%, #9E7C45 100%)",
      }}
    >
      <img
        src={`${ASSET_BASE}/ban-do-duong-bay-mo.webp`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
      />
      <img
        src={`${ASSET_BASE}/may-bay-anh-kim.webp`}
        alt=""
        aria-hidden="true"
        className="relative h-10 w-auto object-contain opacity-90"
      />
    </div>
  );
}

/** Ô số Split-Flap cơ học 2 tông trên/dưới + chốt bản lề đồng + lật gập 3D Solari. */
function SplitFlapUnit({
  value,
  label,
  reduce,
}: {
  value: number;
  label: string;
  reduce: boolean;
}) {
  const padded = String(value).padStart(2, "0");
  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex h-[58px] w-full items-center justify-center overflow-hidden rounded-[2px] border border-[#B89352]/45 shadow-[0_8px_18px_-10px_rgba(10,21,32,0.55)]"
        style={{ backgroundColor: NAVY_MIDNIGHT, perspective: "360px" }}
      >
        {/* Nửa trên sáng nhẹ + nửa dưới trầm hơn tạo chiều sâu cơ học bảng bay sân bay */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[#122335]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[#08121C]"
        />
        {/* Rãnh bản lề ngang & 2 chốt đồng thau 2 mép */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-black/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-0 z-20 h-1.5 w-[2.5px] -translate-y-1/2 bg-[#B89352]/55"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-0 z-20 h-1.5 w-[2.5px] -translate-y-1/2 bg-[#B89352]/55"
        />

        <m.span
          key={padded}
          initial={reduce ? false : { rotateX: -78, opacity: 0.55 }}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-2xl font-normal tabular-nums tracking-[0.06em]"
          style={{
            fontFamily: MONO_FONT,
            color: PALE_CHAMPAGNE,
            transformOrigin: "50% 52%",
            ...WEBKIT_BACKFACE_HIDDEN,
          }}
        >
          {padded}
        </m.span>
      </div>
      <span
        className="mt-2 text-[9.5px] font-medium tracking-[0.2em] uppercase"
        style={{ fontFamily: DISPLAY_FONT, color: MUTED_SLATE }}
      >
        {label}
      </span>
    </div>
  );
}

/** Tách riêng component đếm ngược 1s để không re-render vòng RAF mở bìa. */
function SplitFlapCountdown({
  eventDateStr,
  reduce,
}: {
  eventDateStr: string;
  reduce: boolean;
}) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  return (
    <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-2.5">
      <SplitFlapUnit value={countdown.days} label="Ngày" reduce={reduce} />
      <SplitFlapUnit value={countdown.hours} label="Giờ" reduce={reduce} />
      <SplitFlapUnit value={countdown.minutes} label="Phút" reduce={reduce} />
      <SplitFlapUnit value={countdown.seconds} label="Giây" reduce={reduce} />
    </div>
  );
}

/** Con dấu Hộ chiếu SVG tự co cỡ chữ theo độ dài chuỗi năm/mốc (không bao giờ tràn viền). */
function PassportStampSvg({ label }: { label: string }) {
  const trimmed = label.trim();
  const displayLabel =
    trimmed.length > 11 ? `${trimmed.slice(0, 10)}…` : trimmed;
  const len = displayLabel.length;
  const centerFontSize =
    len <= 4 ? 12.5 : len <= 6 ? 9.8 : len <= 8 ? 8 : 6.7;
  const centerSpacing = len <= 4 ? "1" : len <= 7 ? "0.35" : "0.1";
  const centerY = len <= 4 ? 48 : len <= 7 ? 47 : 46.5;

  return (
    <svg
      viewBox="0 0 88 88"
      className="h-[74px] w-[74px]"
      aria-hidden="true"
    >
      <circle
        cx="44"
        cy="44"
        r="40"
        fill="none"
        stroke="#0A1520"
        strokeWidth="0.95"
      />
      <circle
        cx="44"
        cy="44"
        r="34"
        fill="none"
        stroke="#0A1520"
        strokeWidth="0.6"
        strokeDasharray="2.5 2"
      />
      <path
        d="M15 31 Q29 27 44 31 T73 31"
        fill="none"
        stroke="#0A1520"
        strokeWidth="0.6"
      />
      <path
        d="M15 57 Q29 53 44 57 T73 57"
        fill="none"
        stroke="#0A1520"
        strokeWidth="0.6"
      />
      <text
        x="44"
        y="25"
        textAnchor="middle"
        fill="#B89352"
        fontSize="6.2"
        fontFamily="monospace"
        letterSpacing="1.8"
      >
        HỘ CHIẾU
      </text>
      <text
        x="44"
        y={centerY}
        textAnchor="middle"
        fill="#0A1520"
        fontSize={centerFontSize}
        fontWeight="600"
        fontFamily="monospace"
        letterSpacing={centerSpacing}
        textLength={len > 6 ? 50 : undefined}
        lengthAdjust={len > 6 ? "spacingAndGlyphs" : undefined}
      >
        {displayLabel}
      </text>
      <text
        x="44"
        y="66"
        textAnchor="middle"
        fill="#0A1520"
        fontSize="5.4"
        fontFamily="monospace"
        letterSpacing="1.6"
      >
        ĐÃ ĐÓNG DẤU
      </text>
    </svg>
  );
}

/** Sổ Hộ Chiếu Kỷ Niệm (trượt trang có hướng + đóng dấu mực dập thật + halo mực bung nhẹ). */
function PassportChronicle({
  milestones,
  sfxMuted,
  reduce,
}: {
  milestones: Array<{
    year?: string;
    title: string;
    content: string;
    imageUrl?: string;
  }>;
  sfxMuted: boolean;
  reduce: boolean;
}) {
  const [navState, setNavState] = React.useState<{ idx: number; dir: 1 | -1 }>({
    idx: 0,
    dir: 1,
  });
  const safeIdx = Math.min(navState.idx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];
  const stampLabel =
    current.year?.trim() || `C${String(safeIdx + 1).padStart(2, "0")}`;

  const selectIndex = (next: number, explicitDir?: 1 | -1) => {
    const bounded = (next + milestones.length) % milestones.length;
    if (bounded === safeIdx) return;
    const dir: 1 | -1 = explicitDir ?? (bounded > safeIdx ? 1 : -1);
    playInteractionSfx("stamp-press", { muted: sfxMuted });
    setNavState({ idx: bounded, dir });
  };

  return (
    <div>
      {milestones.length > 1 && (
        <div
          className={cn(
            "mb-6 border-b border-[#B89352]/25",
            milestones.length <= 4
              ? "grid gap-1"
              : "flex flex-wrap justify-center gap-3",
          )}
          style={
            milestones.length <= 4
              ? {
                gridTemplateColumns: `repeat(${milestones.length}, minmax(0, 1fr))`,
              }
              : undefined
          }
        >
          {milestones.map((item, i) => {
            const isActive = i === safeIdx;
            const label =
              item.year?.trim() || `Chặng ${String(i + 1).padStart(2, "0")}`;
            return (
              <button
                key={`${item.title}-${i}`}
                type="button"
                onClick={() => selectIndex(i)}
                className={cn(
                  "-mb-px min-h-[42px] cursor-pointer truncate border-b-2 px-1 text-xs tracking-[0.14em] transition focus:outline-none",
                  isActive
                    ? "border-[#B89352] font-semibold text-[#0A1520]"
                    : "border-transparent font-normal text-[#5C6773] hover:text-[#0A1520]",
                )}
                style={{ fontFamily: MONO_FONT }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Trang hộ chiếu thoáng không khung hộp dày (tránh overflow-hidden làm xén nét serif bên trái trên WebKit) */}
      <div className="relative overflow-visible px-0.5 py-2">
        {/* Vòng mực mờ bung nhẹ khi dập dấu */}
        {!reduce && (
          <m.span
            key={`halo-${safeIdx}`}
            aria-hidden="true"
            initial={{ scale: 0.85, opacity: 0.36 }}
            animate={{ scale: 1.24, opacity: 0 }}
            transition={{ duration: 0.44, ease: "easeOut" }}
            className="pointer-events-none absolute top-0 right-1 h-[70px] w-[70px] rounded-full border border-[#0A1520]/45"
          />
        )}

        <m.div
          key={`stamp-${safeIdx}`}
          initial={
            reduce ? false : { scale: 1.38, opacity: 0.15, rotate: -18 }
          }
          animate={{ scale: 1, opacity: 0.62, rotate: -10 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute -top-1 right-0"
        >
          <PassportStampSvg label={stampLabel} />
        </m.div>

        <m.div
          key={`page-${safeIdx}`}
          initial={
            reduce ? false : { x: navState.dir * 16, opacity: 0 }
          }
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className="pr-20 text-[10px] font-medium tracking-[0.2em] uppercase"
            style={{ fontFamily: MONO_FONT, color: CHAMPAGNE_BRASS }}
          >
            Chặng {String(safeIdx + 1).padStart(2, "0")} /{" "}
            {String(milestones.length).padStart(2, "0")}
          </p>

          <h3
            className="mt-2 pr-20 text-[26px] font-normal leading-snug break-words"
            style={{ fontFamily: TITLE_FONT, color: NAVY_MIDNIGHT }}
          >
            {current.title || "Điểm Hẹn Chung Đôi"}
          </h3>

          {current.imageUrl?.trim() && (
            <div className="mt-5 border border-[#B89352]/30 p-1">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={current.imageUrl.trim()}
                  alt={current.title || "Kỷ niệm hành trình"}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%]"
                />
              </div>
            </div>
          )}

          {current.content?.trim() && (
            <p
              className="mt-4 text-[15px] leading-[1.85] break-words"
              style={{ color: CHARCOAL_INK }}
            >
              {current.content}
            </p>
          )}
        </m.div>

        {milestones.length > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-[#B89352]/25 pt-3">
            <button
              type="button"
              onClick={() => selectIndex(safeIdx - 1, -1)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-1 text-[11px] font-medium tracking-[0.16em] text-[#0A1520] uppercase transition hover:text-[#B89352] focus:outline-none"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => selectIndex(safeIdx + 1, 1)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-1 text-[11px] font-medium tracking-[0.16em] text-[#0A1520] uppercase transition hover:text-[#B89352] focus:outline-none"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              <span>Tiếp</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Thẻ Hành Lý Da Vát Góc 45° + Quai Dây Da + Đung Đưa Con Lắc 0% CPU ngoài màn hình. */
function ChamferedLeatherTag({
  giftStage,
  isGiftOpening,
  onGiftClick,
  reduce,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
  reduce: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const pendulumRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const hostEl = hostRef.current;
    const swingEl = pendulumRef.current;
    if (!hostEl || !swingEl) return;

    if (reduce) {
      swingEl.style.transform = "rotate(0deg)";
      return;
    }

    let inView = true;
    let rafId = 0;
    const started = performance.now();
    const scrollRoot = findNearestScrollParent(hostEl);

    const stepPendulum = (now: number) => {
      if (!inView) return;
      const t = (now - started) / 1000;
      const deg = Math.sin(t * ((2 * Math.PI) / 4.4)) * 1.5;
      swingEl.style.transform = `rotate(${deg.toFixed(3)}deg)`;
      rafId = requestAnimationFrame(stepPendulum);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            if (visible && !inView) {
              inView = true;
              rafId = requestAnimationFrame(stepPendulum);
            } else if (!visible && inView) {
              inView = false;
              cancelAnimationFrame(rafId);
            }
          },
          { root: scrollRoot, threshold: 0.05 },
        )
        : null;

    io?.observe(hostEl);
    rafId = requestAnimationFrame(stepPendulum);

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [reduce]);

  return (
    <div ref={hostRef} className="mx-auto w-full max-w-[310px] pt-1">
      <div
        ref={pendulumRef}
        className="w-full"
        style={{
          transformOrigin: "50% 18px",
          willChange: reduce ? undefined : "transform",
        }}
      >
        <LuggageStrapSvg />

        <button
          type="button"
          onClick={onGiftClick}
          aria-label="Mở thẻ hành lý mừng hỷ sự"
          className="group relative mx-auto block w-full cursor-pointer appearance-none px-6 pt-12 pb-8 text-center transition hover:brightness-105 focus:outline-none"
          style={{
            backgroundColor: NAVY_MIDNIGHT,
            backgroundImage: `linear-gradient(180deg, rgba(10,21,32,0.52), rgba(7,16,25,0.68)), url(${ASSET_BASE}/bao-ve-da-xanh-nhu-vang.webp)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            clipPath: LUGGAGE_TAG_CLIP,
            WebkitClipPath: LUGGAGE_TAG_CLIP,
          }}
        >
          {/* Viền chỉ khâu SVG 6 cạnh chạy song song đúng phom thẻ vát góc 45° */}
          <svg
            viewBox="0 0 310 214"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polygon
              points="49,8 261,8 302,42 302,206 8,206 8,42"
              fill="none"
              stroke="#B89352"
              strokeOpacity="0.65"
              strokeWidth="0.9"
              strokeDasharray="3 3"
            />
          </svg>

          {/* Lỗ khuyên đồng thau căn giữa 0px ở đỉnh thẻ */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-1/2 z-20 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full border border-[#DFC99B] bg-[#F7F3EA]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#B89352]" />
          </span>

          <m.div
            animate={
              isGiftOpening ? { scale: 1.07, rotate: -10 } : { scale: 1, rotate: -4 }
            }
            transition={{ duration: 0.28 }}
            className="mx-auto flex h-14 w-14 items-center justify-center"
          >
            <img
              src={`${ASSET_BASE}/dau-moc-hang-nhat.webp`}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain opacity-90"
            />
          </m.div>

          <h2
            className="mt-3 text-[26px] font-normal"
            style={{ fontFamily: TITLE_FONT, color: PALE_CHAMPAGNE }}
          >
            Mừng Hỷ Sự
          </h2>
          <p
            className="mt-1.5 text-sm leading-relaxed"
            style={{ color: ARCHIVAL_CREAM }}
          >
            {giftStage === "open"
              ? "Đang mở thông tin mừng cưới..."
              : "Chạm thẻ hành lý để gửi lời chúc"}
          </p>
        </button>
      </div>
    </div>
  );
}

export function ChuyenBayTramNamTemplate({
  data,
  mode = "preview",
  isOpened = false,
  onOpenedChange,
  externalMusicControl = false,
  contained = false,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  guestName,
  initialStatus,
  initialPlusOnes,
  initialDiet,
  initialSongRequest,
  initialRideNeeded,
}: WeddingTemplateProps) {
  const {
    reduce,
    sfxMuted,
    isOpening,
    coverGone,
    handleOpenCover,
  } = useStandardCoverLifecycle({
    isOpened,
    onOpenedChange,
    coverSfx: "boarding-pass-tear",
    finishMs: 1740,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("aviation-pouch-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Trung tâm Hội nghị Tiệc cưới",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr =
    targetEvent?.startsAt || data.date || "2027-06-12T17:30:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  const [openingContained, setOpeningContained] = React.useState<boolean | null>(
    null,
  );
  const effectiveContained =
    !coverGone && isOpening && openingContained !== null
      ? openingContained
      : contained;

  const lunarText = React.useMemo(
    () => formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const groomName = data.couple?.groomName?.trim() || "Đức Anh";
  const brideName = data.couple?.brideName?.trim() || "Khánh Vân";
  const groomTitle = data.couple?.groomTitle?.trim() || "";
  const brideTitle = data.couple?.brideTitle?.trim() || "";
  const groomFullName = data.couple?.groomFullName?.trim() || groomName;
  const brideFullName = data.couple?.brideFullName?.trim() || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const dressColors = React.useMemo(() => {
    const valid = data.dressCode?.filter((color) =>
      /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim()),
    );
    return valid && valid.length > 0
      ? valid.slice(0, 6)
      : [...DEFAULT_DRESS_COLORS];
  }, [data.dressCode]);

  const timelineItems = React.useMemo(
    () =>
      (data.timeline ?? []).filter(
        (item) => item.time?.trim() || item.label?.trim(),
      ),
    [data.timeline],
  );

  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);

  const rawGallery = data.photos?.gallery;
  const galleryItems: TemplatePhotoItem[] = React.useMemo(
    () => rawGallery ?? [],
    [rawGallery],
  );

  const heroPhotoUrl =
    data.photos?.heroUrl?.trim() || galleryItems[0]?.url?.trim() || null;

  const {
    eventMonths,
    activeMonthKey,
    selectMonth,
    calGrid,
    selectedCalDay,
    setSelectedCalDay,
    activeDayInView,
    activeEvent: calActiveEvent,
  } = useMultiMonthCalendar({
    visibleEvents,
    eventDateStr,
    fallbackDate: data.date,
    defaultYmd: { year: 2027, month: 5, day: 12 },
  });

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    const evLunar = formatLunarDateClean(ev.lunarDate) || lunarText;
    return {
      dayText: String(activeDayInView).padStart(2, "0"),
      monthText: calGrid.monthText,
      yearText: calGrid.yearText,
      lunarText: evLunar,
      title: ev.title || "Lễ Thành Hôn",
      time: parts.time || dateParts.time || "17:30",
    };
  }, [
    calActiveEvent,
    targetEvent,
    eventDateStr,
    lunarText,
    activeDayInView,
    calGrid.monthText,
    calGrid.yearText,
    dateParts.time,
  ]);

  const calendarExportEvent = calActiveEvent ?? targetEvent;
  const googleCalUrl = React.useMemo(
    () =>
      buildGoogleCalendarUrl({
        title: `Lễ Cưới ${groomName} & ${brideName}`,
        eventDateStr: calendarExportEvent?.startsAt || eventDateStr,
        details: data.quote,
        location: calendarExportEvent?.venueName
          ? `${calendarExportEvent.venueName} - ${calendarExportEvent.venueAddress ?? ""}`
          : "",
      }),
    [groomName, brideName, eventDateStr, data.quote, calendarExportEvent],
  );

  const plan: WeddingPlan = (data.plan as WeddingPlan) || "pro";
  const isFree = plan === "free";
  const hiddenSections = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const sectionOrder = React.useMemo(
    () =>
      data.sectionOrder?.length ? data.sectionOrder : CANONICAL_SECTION_ORDER,
    [data.sectionOrder],
  );
  const orderOf = React.useCallback(
    (key: string) => {
      const idx = sectionOrder.indexOf(key);
      return idx === -1 ? 99 : idx;
    },
    [sectionOrder],
  );

  const isStoryVisible =
    !isFree &&
    !hiddenSections.has("story") &&
    !hiddenSections.has("loveStory");
  const rawStory = data.story;
  const storyMilestones = React.useMemo(() => {
    const filtered = rawStory?.filter(
      (item) => item.title?.trim() || item.content?.trim(),
    );
    return filtered && filtered.length > 0 ? filtered : DEFAULT_STORY;
  }, [rawStory]);

  const coupleDisplay = `${groomName} & ${brideName}`;
  const coverEyebrow = data.ui?.eyebrow?.trim() || "Thiệp mời tham dự lễ cưới";
  const effectiveWeddingSlug = weddingSlug || data.weddingSlug;
  const displayGuest =
    guestName?.trim() || data.ui?.defaultGuestName || "Quý Khách Quý Mến";

  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);
  const coverRootRef = React.useRef<HTMLDivElement | null>(null);
  const cabinSwayRef = React.useRef<HTMLDivElement | null>(null);
  const cabinZoomGroupRef = React.useRef<HTMLDivElement | null>(null);
  const coverUpperRef = React.useRef<HTMLDivElement | null>(null);
  const coverLowerRef = React.useRef<HTMLDivElement | null>(null);
  const windowShadeRef = React.useRef<HTMLDivElement | null>(null);
  const shadeClaspRef = React.useRef<HTMLDivElement | null>(null);
  const sunlightSweepRef = React.useRef<HTMLDivElement | null>(null);
  const cloudTop1Ref = React.useRef<HTMLImageElement | null>(null);
  const cloudTop2Ref = React.useRef<HTMLImageElement | null>(null);
  const cloudBot1Ref = React.useRef<HTMLImageElement | null>(null);
  const cloudBot2Ref = React.useRef<HTMLImageElement | null>(null);
  const windowMistLRef = React.useRef<HTMLImageElement | null>(null);
  const windowMistRRef = React.useRef<HTMLImageElement | null>(null);
  const windRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const shadeDragStartY = React.useRef<number | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const triggerOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [coverGone, isOpening, contained, handleOpenCover]);

  // Vòng lặp bay trên mây: mây trôi liên tục 1 chiều parallax + 5 luồng gió tầng cao + dập dìu êm (0% CPU ngoài màn hình)
  React.useEffect(() => {
    if (coverGone || isOpening || reduce) return;
    const rootEl = coverRootRef.current;
    if (!rootEl) return;

    let inView = true;
    let rafId = 0;
    const started = performance.now();

    const moveCloudStream = (
      el: HTMLImageElement | null,
      t: number,
      durationSec: number,
      phaseOffset: number,
      peakOpacity: number,
      flipX: boolean,
    ) => {
      if (!el) return;
      const u = ((t / durationSec) + phaseOffset) % 1;
      const xPct = 145 - 260 * u;
      const op = Math.sin(u * Math.PI) * peakOpacity;
      el.style.transform = `translate3d(${xPct.toFixed(1)}%, 0px, 0px)${flipX ? " scaleX(-1)" : ""}`;
      el.style.opacity = op.toFixed(3);
    };

    const WIND_TRACKS: ReadonlyArray<{
      dur: number;
      phase: number;
      peak: number;
    }> = [
        { dur: 1.7, phase: 0.12, peak: 0.54 },
        { dur: 2.1, phase: 0.58, peak: 0.45 },
        { dur: 1.45, phase: 0.34, peak: 0.58 },
        { dur: 2.35, phase: 0.78, peak: 0.42 },
        { dur: 1.85, phase: 0.91, peak: 0.5 },
      ];

    const stepAmbient = (now: number) => {
      if (!inView) return;
      const t = (now - started) / 1000;

      // Dập dìu 2 tần số mô phỏng máy bay lướt êm qua luồng khí trên không (scale 1.018 chống hở 1px mép)
      const swayEl = cabinSwayRef.current;
      if (swayEl) {
        const dy = Math.sin(t * 1.55) * 2.7 + Math.sin(t * 4.2) * 0.65;
        const rot = Math.sin(t * 1.02) * 0.32;
        swayEl.style.transform = `translate3d(0px, ${dy.toFixed(2)}px, 0px) rotate(${rot.toFixed(3)}deg) scale(1.018)`;
      }

      // 2 lớp mây trôi parallax liên tục từ phải -> trái (luôn nối tiếp nhau qua màn hình)
      moveCloudStream(cloudTop1Ref.current, t, 6.4, 0.35, 0.68, false);
      moveCloudStream(cloudTop2Ref.current, t, 6.4, 0.85, 0.58, true);
      moveCloudStream(cloudBot1Ref.current, t, 4.6, 0.28, 0.74, true);
      moveCloudStream(cloudBot2Ref.current, t, 4.6, 0.78, 0.62, false);

      // Mây sương vờn lướt qua góc đáy ô kính
      const wml = windowMistLRef.current;
      if (wml) {
        const um1 = ((t / 3.8) + 0.2) % 1;
        wml.style.transform = `translate3d(${(110 - 220 * um1).toFixed(1)}%, 0px, 0px)`;
        wml.style.opacity = (Math.sin(um1 * Math.PI) * 0.52).toFixed(3);
      }
      const wmr = windowMistRRef.current;
      if (wmr) {
        const um2 = ((t / 3.8) + 0.7) % 1;
        wmr.style.transform = `translate3d(${(110 - 220 * um2).toFixed(1)}%, 0px, 0px) scaleX(-1)`;
        wmr.style.opacity = (Math.sin(um2 * Math.PI) * 0.45).toFixed(3);
      }

      // 5 luồng gió tầng cao bay vút ngang liên tục
      for (let i = 0; i < WIND_TRACKS.length; i += 1) {
        const wEl = windRefs.current[i];
        if (!wEl) continue;
        const tr = WIND_TRACKS[i];
        const uw = ((t / tr.dur) + tr.phase) % 1;
        const xw = 240 - 380 * uw;
        wEl.style.transform = `translate3d(${xw.toFixed(1)}%, 0px, 0px)`;
        wEl.style.opacity = (Math.sin(uw * Math.PI) * tr.peak).toFixed(3);
      }

      rafId = requestAnimationFrame(stepAmbient);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            if (visible && !inView) {
              inView = true;
              rafId = requestAnimationFrame(stepAmbient);
            } else if (!visible && inView) {
              inView = false;
              cancelAnimationFrame(rafId);
            }
          },
          { threshold: 0.05 },
        )
        : null;

    io?.observe(rootEl);
    rafId = requestAnimationFrame(stepAmbient);

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [coverGone, isOpening, reduce]);

  // Chuỗi mở 1-RAF: Nhả chốt rèm -> Kéo rèm + Tách mây -> Zoom xuyên qua cửa sổ máy bay (scale 1 -> 4.95)
  React.useEffect(() => {
    if (!isOpening) {
      coverStartedAtRef.current = null;
      return;
    }
    const bodyEl = scrollBodyRef.current;
    if (reduce) {
      if (bodyEl) bodyEl.style.transform = "none";
      return;
    }

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startedAt = coverStartedAtRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      const swayEl = cabinSwayRef.current;
      const zoomEl = cabinZoomGroupRef.current;
      const upperEl = coverUpperRef.current;
      const lowerEl = coverLowerRef.current;
      const shadeEl = windowShadeRef.current;
      const claspEl = shadeClaspRef.current;
      const sunEl = sunlightSweepRef.current;
      const clouds = [
        cloudTop1Ref.current,
        cloudTop2Ref.current,
        cloudBot1Ref.current,
        cloudBot2Ref.current,
      ];
      const wml = windowMistLRef.current;
      const wmr = windowMistRRef.current;

      // Dập dìu lắng về 0 trước khi zoom
      if (swayEl) {
        swayEl.style.transform = "translate3d(0px, 0px, 0px) rotate(0deg) scale(1.018)";
      }

      // Pha 1 (0ms -> 200ms): Chốt đồng nhích + chữ bìa & vệt gió tan mượt
      const nudgeU = clamp01(elapsed / 180);
      if (claspEl) {
        const yNudge = Math.sin(nudgeU * Math.PI) * 3;
        claspEl.style.transform = `translate3d(0px, ${yNudge.toFixed(2)}px, 0px)`;
      }
      const textFade = 1 - clamp01((elapsed - 30) / 180);
      if (upperEl) upperEl.style.opacity = textFade.toFixed(3);
      if (lowerEl) lowerEl.style.opacity = textFade.toFixed(3);
      for (const wEl of windRefs.current) {
        if (wEl) wEl.style.opacity = "0";
      }

      // Pha 2 (140ms -> 860ms): Kéo rèm lên & Tách mây lộ ảnh cưới thật bên dưới lỗ kính
      const shadeU = clamp01((elapsed - 140) / 720);
      const shadeEase =
        shadeU < 0.5
          ? 4 * shadeU * shadeU * shadeU
          : 1 - Math.pow(-2 * shadeU + 2, 3) / 2;
      if (shadeEl) {
        shadeEl.style.transform = `translate3d(0px, -${(106 * shadeEase).toFixed(2)}%, 0px)`;
      }

      const mistU = clamp01((elapsed - 140) / 700);
      const mistFade = 1 - mistU;
      if (wml) {
        wml.style.transform = `translate3d(-${(44 * mistU).toFixed(1)}%, 0px, 0px)`;
        wml.style.opacity = (0.48 * mistFade).toFixed(3);
      }
      if (wmr) {
        wmr.style.transform = `translate3d(${(44 * mistU).toFixed(1)}%, 0px, 0px) scaleX(-1)`;
        wmr.style.opacity = (0.44 * mistFade).toFixed(3);
      }
      const outerCloudFade = 1 - clamp01((elapsed - 160) / 480);
      for (const cEl of clouds) {
        if (cEl) cEl.style.opacity = (0.52 * outerCloudFade).toFixed(3);
      }

      if (sunEl) {
        const sunU = clamp01((elapsed - 280) / 620);
        const shift = -120 + 240 * sunU;
        const sunOp = Math.sin(sunU * Math.PI) * 0.42;
        sunEl.style.transform = `translate3d(${shift.toFixed(1)}%, 0px, 0px)`;
        sunEl.style.opacity = sunOp.toFixed(3);
      }

      // Pha 3 (740ms -> 1680ms): Zoom xuyên khung cửa sổ (scale 1.0 -> 4.95) cho đến khi hết viền viên thuốc
      const zoomU = clamp01((elapsed - 740) / 940);
      const zoomEase =
        zoomU < 0.5
          ? 4 * zoomU * zoomU * zoomU
          : 1 - Math.pow(-2 * zoomU + 2, 3) / 2;
      const zoomFade = 1 - clamp01((elapsed - 1340) / 340);
      if (zoomEl) {
        const sc = 1 + 3.95 * zoomEase;
        zoomEl.style.transform = `scale(${sc.toFixed(4)})`;
        zoomEl.style.opacity = zoomFade.toFixed(3);
      }

      if (bodyEl) {
        const bU = clamp01((elapsed - 740) / 860);
        const bEase = 1 - Math.pow(1 - bU, 3);
        if (bU >= 1) {
          bodyEl.style.transform = "none";
        } else {
          const s = 0.91 + 0.09 * bEase;
          bodyEl.style.transform = `scale(${s.toFixed(4)})`;
        }
      }

      if (elapsed < 1720) {
        rafId = requestAnimationFrame(tick);
      } else if (bodyEl) {
        bodyEl.style.transform = "none";
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce]);

  const familyCols = isBrideFirst
    ? [
      {
        label: "Nhà Gái",
        parents: brideParents,
        title: brideTitle,
        name: brideFullName,
      },
      {
        label: "Nhà Trai",
        parents: groomParents,
        title: groomTitle,
        name: groomFullName,
      },
    ]
    : [
      {
        label: "Nhà Trai",
        parents: groomParents,
        title: groomTitle,
        name: groomFullName,
      },
      {
        label: "Nhà Gái",
        parents: brideParents,
        title: brideTitle,
        name: brideFullName,
      },
    ];

  return (
    <div
      data-template-id="chuyen-bay-tram-nam"
      className={cn(
        "relative w-full antialiased selection:bg-[#0A1520] selection:text-[#F7F3EA]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-clip"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-clip",
      )}
      style={{
        backgroundColor: ARCHIVAL_CREAM,
        color: CHARCOAL_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Vân giấy mỹ thuật mờ toàn trang */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-45"
        style={{
          backgroundImage: `url(${ASSET_BASE}/nen-giay-ve-my-thuat.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "340px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai Điệu Hành Trình Hạnh Phúc"}
          visible={coverGone}
          tone="obsidian"
        />
      )}

      {coverGone && (
        <FlightPathScrollTracker contained={effectiveContained} reduce={reduce} />
      )}

      {/* ============================================================
          BÌA KHOANG MÁY BAY THẬT + MÂY TRÔI DẬP DÌU -> ZOOM XUYÊN CỬA SỔ (1-RAF)
          ============================================================ */}
      {!coverGone && (
        <m.div
          ref={coverRootRef}
          onClick={triggerOpen}
          className={cn(
            "absolute inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden select-none touch-manipulation",
            isOpening && "pointer-events-none",
          )}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* Nhóm Zoom tâm chuẩn chính giữa ô cửa sổ máy bay (50%, 42.03%) */}
          <div
            ref={cabinZoomGroupRef}
            className="relative flex h-full w-full items-center justify-center"
            style={{
              transformOrigin: "50% 42.03%",
              willChange: "transform, opacity",
            }}
          >
            {/* Vỏ Dập Dìu nhẹ mô phỏng máy bay bay trên mây (shrink-0 giữ chuẩn 920:1380 mọi chiều cao) */}
            <div
              ref={cabinSwayRef}
              className="relative flex h-full shrink-0 items-center justify-center"
              style={{
                aspectRatio: "920 / 1380",
                minWidth: "100%",
                transform: "scale(1.018)",
                willChange: !isOpening && !reduce ? "transform" : undefined,
              }}
            >
              {/* 1. Lớp mây sương & vệt nắng bên ngoài mép kính cửa sổ (xuyên thấu thấy Hero bên dưới) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute overflow-hidden rounded-[68px]"
                style={{
                  zIndex: 12,
                  top: "23.2%",
                  bottom: "39.2%",
                  left: "30.0%",
                  right: "30.0%",
                }}
              >
                <img
                  ref={windowMistLRef}
                  src={`${ASSET_BASE}/cloud-wisps.webp`}
                  alt=""
                  className="pointer-events-none absolute -bottom-6 -left-10 w-[115%] max-w-none object-contain opacity-48"
                  style={{ willChange: "transform, opacity" }}
                />
                <img
                  ref={windowMistRRef}
                  src={`${ASSET_BASE}/cloud-wisps.webp`}
                  alt=""
                  className="pointer-events-none absolute -bottom-8 -right-10 w-[105%] max-w-none -scale-x-100 object-contain opacity-44"
                  style={{ willChange: "transform, opacity" }}
                />
                <div
                  ref={sunlightSweepRef}
                  className="pointer-events-none absolute inset-0 opacity-0"
                  style={{
                    willChange: "transform, opacity",
                    background:
                      "linear-gradient(115deg, rgba(223,201,155,0) 20%, rgba(223,201,155,0.68) 50%, rgba(223,201,155,0) 80%)",
                    transform: "translate3d(-120%, 0px, 0px)",
                  }}
                />
              </div>

              {/* 2. Tấm Màn Chắn Cửa Sổ Máy Bay đặt đúng rãnh kính (z-15 < vách khoang z-20) */}
              <div
                onTouchStart={(e) => {
                  shadeDragStartY.current = e.touches[0]?.clientY ?? null;
                }}
                onTouchMove={(e) => {
                  if (shadeDragStartY.current === null) return;
                  const dy =
                    shadeDragStartY.current - (e.touches[0]?.clientY ?? 0);
                  if (dy > 26) {
                    shadeDragStartY.current = null;
                    triggerOpen();
                  }
                }}
                onTouchEnd={() => {
                  shadeDragStartY.current = null;
                }}
                className="absolute overflow-hidden rounded-[68px]"
                style={{
                  zIndex: 15,
                  top: "23.2%",
                  bottom: "39.2%",
                  left: "30.0%",
                  right: "30.0%",
                }}
              >
                <div
                  ref={windowShadeRef}
                  data-cover-open="true"
                  className="flex h-full w-full flex-col items-center justify-between px-4 pt-8 pb-5 text-center"
                  style={{
                    backgroundColor: LINEN_SHADE,
                    backgroundImage:
                      "repeating-linear-gradient(180deg, rgba(184,147,82,0.06) 0px, rgba(184,147,82,0.06) 1px, transparent 1px, transparent 10px)",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.35)",
                    willChange: "transform",
                  }}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      className="whitespace-nowrap text-[8.5px] font-medium tracking-[0.14em]"
                      style={{ fontFamily: DISPLAY_FONT, color: CHARCOAL_INK }}
                    >
                      HAI NGẢ
                    </span>
                    <img
                      src={`${ASSET_BASE}/may-bay-anh-kim.webp`}
                      alt=""
                      aria-hidden="true"
                      className="h-3 w-auto shrink-0 object-contain opacity-90"
                    />
                    <span
                      className="whitespace-nowrap text-[8.5px] font-medium tracking-[0.14em]"
                      style={{
                        fontFamily: DISPLAY_FONT,
                        color: CHAMPAGNE_BRASS,
                      }}
                    >
                      MỘT NHÀ
                    </span>
                  </div>

                  <div className="my-auto w-full py-1">
                    <p
                      className="text-[14px] font-medium tracking-[0.16em]"
                      style={{ fontFamily: MONO_FONT, color: NAVY_MIDNIGHT }}
                    >
                      {dateParts.dotDate}
                    </p>
                    <div
                      aria-hidden="true"
                      className="mx-auto my-2 h-px w-9 bg-[#B89352]/40"
                    />
                    <p
                      className="line-clamp-2 text-[11px] leading-snug break-words"
                      style={{ color: MUTED_SLATE }}
                    >
                      Kính mời:{" "}
                      <span
                        className="font-medium"
                        style={{ color: CHARCOAL_INK }}
                      >
                        {displayGuest}
                      </span>
                    </p>
                  </div>

                  <div
                    ref={shadeClaspRef}
                    className="mx-auto flex h-[17px] w-14 items-center justify-center rounded-full border border-[#B89352]/55 bg-[#EFE9DC]"
                    style={{ willChange: "transform" }}
                  >
                    <span className="h-[2.5px] w-8 rounded-full bg-[#B89352]" />
                  </div>
                </div>
              </div>

              {/* 3. Ảnh Vách Khoang Máy Bay Thật đục lỗ cửa sổ alpha=0 (z-20) */}
              <img
                src={`${ASSET_BASE}/cabin-fuselage-wall.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                style={{ zIndex: 20 }}
              />

              {/* 4. Yếu tố Mây Trời Parallax & 5 Luồng Gió Tầng Cao bay vút liên tục (z-25) */}
              {!reduce && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ zIndex: 25 }}
                >
                  <img
                    ref={cloudTop1Ref}
                    src={`${ASSET_BASE}/cloud-wisps.webp`}
                    alt=""
                    className="absolute -top-6 left-0 w-[68%] max-w-[360px] object-contain opacity-0"
                    style={{ willChange: "transform, opacity" }}
                  />
                  <img
                    ref={cloudTop2Ref}
                    src={`${ASSET_BASE}/cloud-wisps.webp`}
                    alt=""
                    className="absolute top-[5%] left-0 w-[62%] max-w-[330px] object-contain opacity-0"
                    style={{ willChange: "transform, opacity" }}
                  />
                  <img
                    ref={cloudBot1Ref}
                    src={`${ASSET_BASE}/cloud-wisps.webp`}
                    alt=""
                    className="absolute -bottom-8 left-0 w-[74%] max-w-[390px] object-contain opacity-0"
                    style={{ willChange: "transform, opacity" }}
                  />
                  <img
                    ref={cloudBot2Ref}
                    src={`${ASSET_BASE}/cloud-wisps.webp`}
                    alt=""
                    className="absolute bottom-[4%] left-0 w-[66%] max-w-[350px] object-contain opacity-0"
                    style={{ willChange: "transform, opacity" }}
                  />

                  {[
                    { top: "11%", w: "42%", h: "1.5px", gold: false },
                    { top: "20%", w: "34%", h: "1px", gold: true },
                    { top: "66%", w: "46%", h: "1.5px", gold: false },
                    { top: "75%", w: "36%", h: "1px", gold: true },
                    { top: "86%", w: "40%", h: "1.5px", gold: false },
                  ].map((trk, idx) => (
                    <span
                      key={idx}
                      ref={(el) => {
                        windRefs.current[idx] = el;
                      }}
                      className="absolute left-0 opacity-0"
                      style={{
                        top: trk.top,
                        width: trk.w,
                        height: trk.h,
                        background: trk.gold
                          ? "linear-gradient(90deg, rgba(223,201,155,0) 0%, rgba(223,201,155,0.85) 50%, rgba(223,201,155,0) 100%)"
                          : "linear-gradient(90deg, rgba(247,243,234,0) 0%, rgba(247,243,234,0.85) 50%, rgba(247,243,234,0) 100%)",
                        willChange: "transform, opacity",
                      }}
                    />
                  ))}
                </div>
              )}

              {/* 5. Chữ Bìa phía trên cửa sổ (căn gọn vào vùng visible mobile z-30) */}
              <div
                ref={coverUpperRef}
                className="pointer-events-none absolute top-[2.5%] left-1/2 flex h-[20%] w-[min(92vw,340px)] -translate-x-1/2 flex-col items-center justify-center px-3 text-center"
                style={{ zIndex: 30, willChange: "opacity" }}
              >
                <p
                  className="text-[9px] font-medium tracking-[0.24em] uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]"
                  style={{
                    fontFamily: DISPLAY_FONT,
                    color: "rgba(223, 201, 155, 0.92)",
                  }}
                >
                  {coverEyebrow}
                </p>

                <h1
                  className="mt-1.5 px-2 font-normal drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
                  style={{
                    fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                    color: ARCHIVAL_CREAM,
                    fontSynthesis: "none",
                  }}
                >
                  <span
                    className="block leading-[1.25] break-words"
                    style={{ fontSize: "clamp(1.75rem, 6.8vw, 2.35rem)" }}
                  >
                    {groomName}
                  </span>
                  <span
                    className="my-0.5 block text-[0.58em] leading-none"
                    style={{ color: PALE_CHAMPAGNE }}
                  >
                    &amp;
                  </span>
                  <span
                    className="block leading-[1.25] break-words"
                    style={{ fontSize: "clamp(1.75rem, 6.8vw, 2.35rem)" }}
                  >
                    {brideName}
                  </span>
                </h1>
              </div>

              {/* 6. Link biên tập mảnh phía dưới đường ray khoang máy bay (z-30) */}
              <div
                ref={coverLowerRef}
                className="absolute bottom-[6.5%] left-1/2 w-[min(92vw,340px)] -translate-x-1/2 text-center"
                style={{ zIndex: 30, willChange: "opacity" }}
              >
                <button
                  type="button"
                  data-cover-open="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerOpen();
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border-b border-[#B89352]/65 bg-transparent px-2 pb-1 text-[10px] font-medium tracking-[0.2em] text-[#DFC99B] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] transition hover:border-[#DFC99B] hover:text-[#F7F3EA] focus:outline-none"
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chạm hoặc vuốt mở cửa sổ</span>
                </button>
              </div>
            </div>
          </div>
        </m.div>
      )}

      {/* ============================================================
          RUỘT THIỆP 10 PHẦN: PURE EDITORIAL HAIRLINE TRÊN GIẤY MỸ THUẬT
          ============================================================ */}
      <div
        ref={scrollBodyRef}
        className="relative z-10 mx-auto max-w-[520px] origin-[50%_40%] px-5 py-9"
        style={{
          willChange: !coverGone ? "transform" : undefined,
          transform: !coverGone && !reduce ? "scale(0.91)" : undefined,
        }}
      >
        <div className="flex flex-col">
          {/* 1. HERO (`order: -1`) */}
          <section style={{ order: -1 }} className="relative pb-8 text-center">
            <img
              src={`${ASSET_BASE}/ban-do-duong-bay-mo.webp`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-2 left-1/2 w-full max-w-[440px] -translate-x-1/2 object-contain opacity-12"
            />

            <p
              className="relative text-[10px] font-medium tracking-[0.24em] uppercase"
              style={{ fontFamily: DISPLAY_FONT, color: CHAMPAGNE_BRASS }}
            >
              {coverEyebrow}
            </p>

            {/* Khung ảnh cưới kiến trúc vòm trên - đáy phẳng mảnh 1px */}
            <div className="relative mx-auto mt-6 aspect-[3/4.05] w-[280px] rounded-t-[160px] rounded-b-[6px] border border-[#B89352]/65 p-[6px] sm:w-[308px]">
              <div className="h-full w-full overflow-hidden rounded-t-[148px] rounded-b-[3px] bg-[#EFE9DC]">
                <WindowPortraitImage
                  heroPhotoUrl={heroPhotoUrl}
                  coupleDisplay={coupleDisplay}
                  highPriority={coverGone}
                />
              </div>
            </div>

            {/* Thẻ Lên Máy Bay Editorial phẳng kiểu bảng kẻ chỉ 0.5px */}
            <div className="mt-7 border-y border-[#B89352]/40 py-6 text-center">
              <h1
                className="flex flex-col items-center px-2 font-normal leading-[1.25] break-words"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSize: "clamp(2rem, 8.5vw, 2.75rem)",
                  color: NAVY_MIDNIGHT,
                  fontSynthesis: "none",
                }}
              >
                <span className="block max-w-full break-words">{groomName}</span>
                <span
                  className="my-0.5 block text-[0.58em] leading-none"
                  style={{ color: CHAMPAGNE_BRASS }}
                >
                  &amp;
                </span>
                <span className="block max-w-full break-words">{brideName}</span>
              </h1>

              {/* Tuyến Khởi hành -> Điểm đến có máy bay lướt ngang */}
              <HeroFlightArc coverGone={coverGone} reduce={reduce} />

              {/* Bảng thông số 2 cột ngăn vạch dọc mảnh */}
              <div className="mt-5 grid grid-cols-2 divide-x divide-[#B89352]/30 text-left">
                <div className="pr-3">
                  <p
                    className="text-[9.5px] tracking-[0.18em] uppercase"
                    style={{ fontFamily: MONO_FONT, color: MUTED_SLATE }}
                  >
                    Ngày bay
                  </p>
                  <p
                    className="mt-1 text-[13px] font-medium"
                    style={{ fontFamily: MONO_FONT, color: NAVY_MIDNIGHT }}
                  >
                    {dateParts.weekday}, {dateParts.dotDate}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: MUTED_SLATE }}>
                    Âm lịch: {lunarText}
                  </p>
                </div>
                <div className="pl-3 text-right">
                  <p
                    className="text-[9.5px] tracking-[0.18em] uppercase"
                    style={{ fontFamily: MONO_FONT, color: MUTED_SLATE }}
                  >
                    Giờ cất cánh
                  </p>
                  <p
                    className="mt-1 text-[13px] font-medium"
                    style={{ fontFamily: MONO_FONT, color: NAVY_MIDNIGHT }}
                  >
                    {dateParts.time || "17:30"}
                  </p>
                  <p
                    className="mt-0.5 line-clamp-1 text-xs font-medium break-words"
                    style={{ color: CHARCOAL_INK }}
                  >
                    {displayGuest}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-center gap-3">
                <img
                  src={`${ASSET_BASE}/ma-vach-the-len-may-bay.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-6 w-32 object-contain opacity-65"
                />
                <AirmailPostmarkSvg className="h-6 w-[74px] opacity-35" />
              </div>
            </div>

            {data.quote?.trim() && (
              <p
                className="mx-auto mt-6 max-w-[380px] text-center text-[15px] italic leading-[1.85] break-words"
                style={{ fontFamily: TITLE_FONT, color: MUTED_SLATE }}
              >
                “{data.quote.trim()}”
              </p>
            )}

            <SplitFlapCountdown eventDateStr={eventDateStr} reduce={reduce} />
          </section>

          {/* CHỈ RENDER CÁC SECTION DƯỚI KHI BÌA ĐÃ MỞ XONG */}
          {coverGone && (
            <>
              {/* 2. FAMILY (`orderOf("family")`) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="border-t border-[#B89352]/35 py-8"
                >
                  <StandardReveal>
                    <div className="grid grid-cols-1 gap-6 text-center sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-[#B89352]/30">
                      {familyCols.map((col, idx) => (
                        <div
                          key={col.label}
                          className={cn(
                            "min-w-0",
                            idx === 0 ? "sm:pr-5" : "sm:pl-5",
                          )}
                        >
                          <p
                            className="text-[10px] font-medium tracking-[0.22em] uppercase"
                            style={{
                              fontFamily: DISPLAY_FONT,
                              color: CHAMPAGNE_BRASS,
                            }}
                          >
                            {col.label}
                          </p>
                          {col.parents.length > 0 && (
                            <div
                              className="mt-2.5 space-y-0.5 text-sm leading-relaxed"
                              style={{ color: CHARCOAL_INK }}
                            >
                              {col.parents.map((p, i) => (
                                <p key={i} className="break-words">
                                  {p}
                                </p>
                              ))}
                            </div>
                          )}
                          {col.title && (
                            <p
                              className="mt-3 text-[10px] tracking-[0.14em] uppercase"
                              style={{ color: MUTED_SLATE }}
                            >
                              {col.title}
                            </p>
                          )}
                          <p
                            className={cn(
                              "text-[26px] font-normal leading-tight break-words",
                              col.title ? "mt-1" : "mt-3",
                            )}
                            style={{
                              fontFamily: TITLE_FONT,
                              color: NAVY_MIDNIGHT,
                            }}
                          >
                            {col.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 3. MAP & EVENTS: FLIGHT MANIFEST EDITORIAL (`orderOf("map")`) */}
              {!hiddenSections.has("map") &&
                (visibleEvents.length > 0 || timelineItems.length > 0) && (
                  <section
                    style={{ order: orderOf("map") }}
                    className="border-t border-[#B89352]/35 py-8 text-center"
                  >
                    <StandardReveal>
                      <h2
                        className="text-[28px] font-normal"
                        style={{
                          fontFamily: TITLE_FONT,
                          color: NAVY_MIDNIGHT,
                        }}
                      >
                        {data.ui?.eventsTitle?.trim() || "Lịch Trình Chuyến Bay"}
                      </h2>

                      {visibleEvents.length > 0 && (
                        <div className="mt-6 space-y-2">
                          {visibleEvents.map((ev, idx) => {
                            const evParts = formatWeddingDateParts(
                              ev.startsAt || eventDateStr,
                            );
                            const evLunar = formatLunarDateClean(ev.lunarDate);
                            const dirUrl = getEventDirectionsUrl(ev);
                            return (
                              <React.Fragment key={ev.id || `${ev.title}-${idx}`}>
                                <div className="relative border border-[#B89352]/30 bg-[#FBF8F1]/65 px-5 py-6">
                                  {/* Hai vết khuyết nửa tròn cuống vé Boarding Pass ở mép trái/phải */}
                                  <svg
                                    viewBox="0 0 8 16"
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 -left-px h-4 w-2 -translate-y-1/2"
                                  >
                                    <path
                                      d="M0 0 A8 8 0 0 1 0 16 Z"
                                      fill={ARCHIVAL_CREAM}
                                    />
                                    <path
                                      d="M0 0 A8 8 0 0 1 0 16"
                                      fill="none"
                                      stroke="#B89352"
                                      strokeOpacity="0.45"
                                      strokeWidth="1"
                                    />
                                  </svg>
                                  <svg
                                    viewBox="0 0 8 16"
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 -right-px h-4 w-2 -translate-y-1/2"
                                  >
                                    <path
                                      d="M8 0 A8 8 0 0 0 8 16 Z"
                                      fill={ARCHIVAL_CREAM}
                                    />
                                    <path
                                      d="M8 0 A8 8 0 0 0 8 16"
                                      fill="none"
                                      stroke="#B89352"
                                      strokeOpacity="0.45"
                                      strokeWidth="1"
                                    />
                                  </svg>

                                  <p
                                    className="text-[10px] font-medium tracking-[0.22em] uppercase"
                                    style={{
                                      fontFamily: MONO_FONT,
                                      color: CHAMPAGNE_BRASS,
                                    }}
                                  >
                                    Chặng {String(idx + 1).padStart(2, "0")} ·{" "}
                                    {evParts.dotDate}
                                  </p>

                                  {/* Giờ cất cánh cỡ lớn editorial */}
                                  <p
                                    className="mt-2 text-[40px] font-light leading-none tabular-nums"
                                    style={{
                                      fontFamily: MONO_FONT,
                                      color: NAVY_MIDNIGHT,
                                    }}
                                  >
                                    {evParts.time || "17:30"}
                                  </p>

                                  {evLunar && (
                                    <p
                                      className="mt-2 text-xs"
                                      style={{ color: MUTED_SLATE }}
                                    >
                                      Âm lịch: {evLunar}
                                    </p>
                                  )}

                                  <h3
                                    className="mt-3 text-[23px] font-normal leading-snug break-words"
                                    style={{
                                      fontFamily: TITLE_FONT,
                                      color: NAVY_MIDNIGHT,
                                    }}
                                  >
                                    {ev.title}
                                  </h3>

                                  {ev.venueName && (
                                    <p
                                      className="mt-1.5 text-sm font-medium break-words"
                                      style={{ color: CHARCOAL_INK }}
                                    >
                                      {ev.venueName}
                                    </p>
                                  )}

                                  {ev.venueAddress && (
                                    <p
                                      className="mx-auto mt-1 max-w-[380px] text-sm leading-relaxed break-words"
                                      style={{ color: MUTED_SLATE }}
                                    >
                                      {ev.venueAddress}
                                    </p>
                                  )}

                                  {dirUrl && (
                                    <div className="mt-5">
                                      <a
                                        href={dirUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#0A1520]/75 px-6 text-[11px] font-medium tracking-[0.16em] text-[#0A1520] uppercase transition hover:bg-[#0A1520] hover:text-[#F7F3EA]"
                                        style={{ fontFamily: DISPLAY_FONT }}
                                      >
                                        <MapPin
                                          className="h-3.5 w-3.5 shrink-0"
                                          aria-hidden="true"
                                        />
                                        <span>Xem Bản Đồ Chỉ Đường</span>
                                      </a>
                                    </div>
                                  )}
                                </div>

                                {idx < visibleEvents.length - 1 && (
                                  <FlightRouteArcSvg reduce={reduce} />
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}

                      {/* Nghi thức trong ngày khi khách nhập data.timeline */}
                      {timelineItems.length > 0 && (
                        <div className="mt-7 border-t border-[#B89352]/30 pt-6 text-left">
                          <p
                            className="mb-4 text-center text-[10px] font-medium tracking-[0.22em] uppercase"
                            style={{
                              fontFamily: MONO_FONT,
                              color: CHAMPAGNE_BRASS,
                            }}
                          >
                            Nghi Thức Trong Ngày
                          </p>
                          <div className="relative space-y-3 pl-5 before:absolute before:top-2 before:bottom-2 before:left-[6px] before:w-px before:bg-[#B89352]/45">
                            {timelineItems.map((item, i) => (
                              <div
                                key={item.id || `${item.time}-${i}`}
                                className="relative flex items-baseline gap-4 text-sm"
                              >
                                <span
                                  aria-hidden="true"
                                  className="absolute top-1.5 -left-[17px] h-2 w-2 rounded-full border border-[#B89352] bg-[#F7F3EA]"
                                />
                                <span
                                  className="shrink-0 font-medium tabular-nums"
                                  style={{
                                    fontFamily: MONO_FONT,
                                    color: NAVY_MIDNIGHT,
                                  }}
                                >
                                  {item.time?.trim() || "--:--"}
                                </span>
                                <span
                                  className="min-w-0 flex-1 leading-relaxed break-words"
                                  style={{ color: CHARCOAL_INK }}
                                >
                                  {item.label?.trim()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </StandardReveal>
                  </section>
                )}

              {/* 4. STORY (`orderOf("story")`) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="border-t border-[#B89352]/35 py-8"
                >
                  <StandardReveal>
                    <h2
                      className="mb-5 text-center text-[28px] font-normal"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: NAVY_MIDNIGHT,
                      }}
                    >
                      Sổ Hộ Chiếu Kỷ Niệm
                    </h2>
                    <PassportChronicle
                      milestones={storyMilestones}
                      sfxMuted={sfxMuted}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 5. DRESSCODE: MẪU VẢI/DA HÀNH LÝ 1 HÀNG CÂN ĐỐI (`orderOf("dresscode")`) */}
              {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="border-t border-[#B89352]/35 py-8 text-center"
                >
                  <StandardReveal>
                    <h2
                      className="text-[28px] font-normal"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: NAVY_MIDNIGHT,
                      }}
                    >
                      Trang Phục Dự Tiệc
                    </h2>

                    <div
                      className={cn(
                        "mt-6 flex items-center justify-center",
                        dressColors.length >= 6
                          ? "gap-2 sm:gap-3"
                          : "gap-3 sm:gap-4",
                      )}
                    >
                      {dressColors.map((hex, i) => (
                        <div
                          key={`${hex}-${i}`}
                          aria-label={hex}
                          className={cn(
                            "relative shrink-0 rounded-[4px] border border-[#0A1520]/15 p-1",
                            dressColors.length >= 6
                              ? "h-10 w-8 sm:h-12 sm:w-10"
                              : "h-11 w-10 sm:h-12 sm:w-11",
                          )}
                          style={{ backgroundColor: hex }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none block h-full w-full rounded-[2px] border border-[#B89352]/40"
                          />
                        </div>
                      ))}
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 6. CALENDAR: LỊCH KHỞI HÀNH KHÔNG KHUNG HỘP (`orderOf("calendar")`) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="border-t border-[#B89352]/35 py-8 text-center"
                >
                  <StandardReveal>
                    <h2
                      className="text-[28px] font-normal"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: NAVY_MIDNIGHT,
                      }}
                    >
                      Tháng {calGrid.monthText} · {calGrid.yearText}
                    </h2>

                    <CalendarMonthTabs
                      eventMonths={eventMonths}
                      activeMonthKey={activeMonthKey}
                      onSelectMonth={selectMonth}
                      activeClassName="border-b-2 border-[#B89352] text-[#0A1520]"
                      inactiveClassName="border-b-2 border-transparent text-[#5C6773] hover:text-[#0A1520]"
                      fontFamily={MONO_FONT}
                      sfxMuted={sfxMuted}
                    />

                    <div className="mt-5 border-y border-[#B89352]/30 py-5">
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                          <div
                            key={d}
                            className="py-1.5 text-[11px] font-medium tracking-[0.08em]"
                            style={{ fontFamily: MONO_FONT, color: MUTED_SLATE }}
                          >
                            {d}
                          </div>
                        ))}
                        {calGrid.cells.map((cell, idx) => {
                          if (!cell.day) return <div key={`empty-${idx}`} />;
                          const dayNumCell = cell.day;
                          const isEvent =
                            cell.events.length > 0 || cell.isPrimary;
                          const isSelected = selectedCalDay === dayNumCell;
                          if (!isEvent) {
                            return (
                              <div
                                key={`day-${dayNumCell}`}
                                className="flex h-10 items-center justify-center text-sm"
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: CHARCOAL_INK,
                                }}
                              >
                                {dayNumCell}
                              </div>
                            );
                          }
                          return (
                            <button
                              key={`day-${dayNumCell}`}
                              type="button"
                              onClick={() => {
                                playInteractionSfx("ticket-punch", {
                                  muted: sfxMuted,
                                });
                                setSelectedCalDay(dayNumCell);
                              }}
                              className={cn(
                                "mx-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B89352] text-sm font-medium transition focus:outline-none",
                                isSelected && "scale-105 ring-2 ring-[#0A1520]/25",
                              )}
                              style={{
                                fontFamily: MONO_FONT,
                                backgroundColor: NAVY_MIDNIGHT,
                                color: PALE_CHAMPAGNE,
                              }}
                            >
                              {dayNumCell}
                            </button>
                          );
                        })}
                      </div>

                      {activeCalendarSummary && (
                        <div className="mt-5 border-t border-[#B89352]/25 pt-4 text-sm leading-relaxed">
                          <p
                            className="font-medium"
                            style={{ color: NAVY_MIDNIGHT }}
                          >
                            Ngày {activeCalendarSummary.dayText}/
                            {activeCalendarSummary.monthText}/
                            {activeCalendarSummary.yearText} ·{" "}
                            {activeCalendarSummary.title} (
                            {activeCalendarSummary.time})
                          </p>
                          <p className="mt-0.5 text-xs" style={{ color: MUTED_SLATE }}>
                            Âm lịch: {activeCalendarSummary.lunarText}
                          </p>
                        </div>
                      )}

                      <div className="mt-5">
                        <a
                          href={googleCalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#0A1520]/75 px-6 text-[11px] font-medium tracking-[0.16em] text-[#0A1520] uppercase transition hover:bg-[#0A1520] hover:text-[#F7F3EA]"
                          style={{ fontFamily: DISPLAY_FONT }}
                        >
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Lưu Vào Lịch Điện Thoại</span>
                        </a>
                      </div>
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 7. GIFT: THẺ HÀNH LÝ DA VÁT GÓC 45° (`orderOf("gift")`) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="border-t border-[#B89352]/35 py-8"
                >
                  <StandardReveal>
                    <ChamferedLeatherTag
                      giftStage={giftStage}
                      isGiftOpening={isGiftOpening}
                      onGiftClick={handleGiftClick}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 8. RSVP (`orderOf("rsvp")`) */}
              {!hiddenSections.has("rsvp") && (
                <section
                  style={{ order: orderOf("rsvp") }}
                  className="py-4"
                >
                  <StandardReveal>
                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="minimal"
                      customTheme={AVIATION_RSVP_THEME}
                      contained={contained}
                      inviteSlug={inviteSlug}
                      weddingSlug={effectiveWeddingSlug}
                      invitationMode={invitationMode}
                      guestName={guestName}
                      initialStatus={initialStatus}
                      initialPlusOnes={initialPlusOnes}
                      initialDiet={initialDiet}
                      initialSongRequest={initialSongRequest}
                      initialRideNeeded={initialRideNeeded}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 9. ALBUM: LOOKBOOK DU HÀNH NHỊP BƯU THIẾP (`orderOf("album")`) */}
              {!hiddenSections.has("album") && galleryItems.length > 0 && (
                <section
                  data-section-key="album"
                  style={{ order: orderOf("album") }}
                  className="border-t border-[#B89352]/35 py-8"
                >
                  <StandardReveal>
                    <h2
                      className="mb-6 text-center text-[28px] font-normal"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: NAVY_MIDNIGHT,
                      }}
                    >
                      {data.ui?.galleryTitle?.trim() || "Khoảnh Khắc Hành Trình"}
                    </h2>
                  </StandardReveal>

                  <div className="grid grid-cols-2 gap-4">
                    {galleryItems.map((item, idx) => {
                      const isOddLead =
                        galleryItems.length % 2 === 1 && idx === 0;
                      return (
                        <PostcardPhotoTile
                          key={`${item.url}-${idx}`}
                          idx={idx}
                          reduce={reduce}
                          isOddLead={isOddLead}
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxIdx(idx)}
                            className="group w-full cursor-pointer text-left focus:outline-none"
                          >
                            <div
                              className={cn(
                                "w-full overflow-hidden border border-[#B89352]/25 bg-[#EFE9DC]",
                                isOddLead ? "aspect-[16/11]" : "aspect-[3/4]",
                              )}
                            >
                              <img
                                src={item.url}
                                alt={item.alt || `Khoảnh khắc ${idx + 1}`}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_18%] transition duration-500 group-hover:scale-[1.03]"
                              />
                            </div>
                            <div className="mt-1.5 flex items-center justify-between">
                              <p
                                className="text-[10px] tracking-[0.18em]"
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: MUTED_SLATE,
                                }}
                              >
                                {String(idx + 1).padStart(2, "0")} /{" "}
                                {String(galleryItems.length).padStart(2, "0")}
                              </p>
                              {idx === 0 && (
                                <AirmailPostmarkSvg className="h-5 w-16 opacity-40" />
                              )}
                            </div>
                          </button>
                        </PostcardPhotoTile>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 10. ALBUM QR (`orderOf("albumQr")`) */}
              {!isFree && !hiddenSections.has("albumQr") && (
                <section
                  style={{ order: orderOf("albumQr") }}
                  className="border-t border-[#B89352]/35 py-8"
                >
                  <GuestAlbumQr
                    slug={effectiveWeddingSlug}
                    accentColor={NAVY_MIDNIGHT}
                    textColor={CHARCOAL_INK}
                    mutedColor={MUTED_SLATE}
                  />
                </section>
              )}

              {/* FOOTER (`order: 999`) */}
              <footer
                style={{ order: 999 }}
                className="border-t border-[#B89352]/35 pt-8 pb-6 text-center"
              >
                <div className="mx-auto flex max-w-[160px] items-center justify-center gap-3">
                  <span className="h-px flex-1 bg-[#B89352]/45" />
                  <Plane
                    className="h-3.5 w-3.5 text-[#B89352]"
                    aria-hidden="true"
                  />
                  <span className="h-px flex-1 bg-[#B89352]/45" />
                </div>
                <p
                  className="mt-3.5 text-2xl font-normal break-words"
                  style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none", color: NAVY_MIDNIGHT }}
                >
                  <span>{groomName}</span>{" "}
                  <span className="italic" style={{ color: CHAMPAGNE_BRASS }}>
                    &amp;
                  </span>{" "}
                  <span>{brideName}</span>
                </p>
                <p className="mt-1 text-xs" style={{ color: MUTED_SLATE }}>
                  {dateParts.dotDate} · Trân trọng cảm ơn
                </p>
              </footer>
            </>
          )}
        </div>
      </div>

      <GiftModal
        open={giftModalOpen}
        onClose={() => {
          handleCloseGiftModal();
          setGiftStage("normal");
        }}
        gift={data.gift}
        plan={plan}
        coupleName={coupleDisplay}
        guestName={displayGuest}
        tone="obsidian"
      />

      <TemplateLightboxModal
        photos={galleryItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
}

export default ChuyenBayTramNamTemplate;
