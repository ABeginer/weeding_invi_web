"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { useInvitationExperience } from "@/components/invitation/InvitationExperienceProvider";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import { useGiftBoxInteraction } from "@/hooks/useGiftBoxInteraction";
import {
  getEventDirectionsUrl,
  getNearestUpcomingEvent,
  getVisibleEvents,
} from "@/lib/events";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
  resolveEventIso,
} from "@/lib/utils";
import type { TemplatePhotoItem, WeddingStoryMilestone } from "@/lib/wedding-types";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import {
  buildMonthCalendarCells,
  createSectionOrderLookup,
  findScrollParent,
  resolveDressColors,
  resolveTimeline,
  splitParentNames,
} from "../shared/template-utils";
import { padCountdownUnit, useWeddingCountdown } from "../shared/useCountdown";
import type { WeddingTemplateProps } from "../types";
import { ChateauCurtainCanvas } from "./ChateauCurtainCanvas";
import {
  ChateauCascade,
  ChateauInstantProvider,
  ChateauLineExpand,
  ChateauScriptReveal,
  ChateauSoftFade,
  ChateauWordReveal,
  useChateauInstant,
} from "./ChateauEditorialMotion";
import { ChateauFlyingBirds } from "./ChateauFlyingBirds";

/* ============================================================
   VƯỜN THỆ ƯỚC (chateau-jardin-ivory) — STANDARD EDITION
   French Château Watercolor & Rococo Plaster
   ============================================================ */

const ASSET_BASE = "/templates/chateau-jardin-ivory";
const ASSET_VER = "4";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const SCRIPT_FONT = "var(--font-great-vibes), cursive";
const SERIF_FONT = "var(--font-playfair), Georgia, serif";
const BODY_FONT = "var(--font-be-vietnam), sans-serif";

const HERO_ASSET_PRELOAD = [
  "bg-paper-ivory.webp",
  "hero-top-branch.webp",
  "hero-chateau-fountain.webp",
  "hero-foreground-hydrangeas.webp",
  "cover-curtain-left.webp",
  "cover-curtain-right.webp",
] as const;

const BODY_ASSET_PRELOAD_WAVE_1 = [
  "family-rococo-frame.webp",
  "intro-top-foliage.webp",
  "intro-fountain-arch.webp",
  "bg-velvet-forest.webp",
  "map-floral-tl.webp",
  "map-floral-tr.webp",
  "map-floral-bl.webp",
  "map-floral-br.webp",
  "map-mansion-watercolor.webp",
] as const;

const BODY_ASSET_PRELOAD_WAVE_2 = [
  "dresscode-wisteria-tl.webp",
  "timeline-fountain-right.webp",
  "timeline-pedestal-left.webp",
  "timeline-pedestal-right.webp",
  "countdown-gazebo-bg.webp",
  "calendar-leaf-ring.webp",
  "gift-title-frame.webp",
  "gift-urn-flowers.webp",
  "gift-box-closed.webp",
  "gift-box-open.webp",
  "closing-silk-drape.webp",
  "closing-fountain-roses.webp",
  "closing-plaque-ribbon.webp",
] as const;

const EASE_CURTAIN = [0.22, 1, 0.36, 1] as const;

const DEFAULT_DRESS = ["#3D502E", "#C8A86B", "#FAF7F0"] as const;

const DEFAULT_TIMELINE = [
  { time: "16:30", label: "Đón khách & Chụp ảnh lưu niệm" },
  { time: "17:30", label: "Nghi thức Lễ Thành Hôn" },
  { time: "18:00", label: "Khai tiệc & Nâng ly chúc phúc" },
  { time: "19:30", label: "Giao lưu & Chia sẻ niềm vui" },
  { time: "20:30", label: "Tiễn khách & Trao quà cảm tạ" },
] as const;

const DEFAULT_STORY: readonly WeddingStoryMilestone[] = [
  {
    year: "2022",
    title: "Buổi chiều đầu tiên",
    content:
      "Giữa khu vườn nhỏ ngập nắng, cuộc trò chuyện tình cờ mở ra hành trình gắn bó dài lâu.",
  },
  {
    year: "2024",
    title: "Cùng đi qua bốn mùa",
    content:
      "Những chuyến đi xa, những lần sẻ chia lặng thầm khiến cả hai thêm trân quý từng phút giây bên nhau.",
  },
  {
    year: "2026",
    title: "Lời thệ ước",
    content:
      "Dưới vòm hoa trắng dịu êm, một lời hẹn trăm năm được trao bằng tất cả chân thành.",
  },
];

const RSVP_CUSTOM_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent p-0",
  heading: "text-[#2B3D1F] font-normal",
  subtext: "text-[#5C6B50]",
  card: "bg-transparent border-0 shadow-none p-0",
  input:
    "bg-white border border-[#D6D1C4] text-[#2B3D1F] placeholder:text-[#7E8675] focus:border-[#3D502E] focus:ring-[#3D502E]/20 rounded-xl",
  primaryBtn:
    "bg-[#3D502E] hover:bg-[#2B3D1F] text-[#FAF7F0] rounded-full border border-[#3D502E]",
  outlineBtn:
    "bg-[#FAF7F0] hover:bg-[#EFECE3] text-[#2B3D1F] border border-[#687A52]/60 rounded-full",
  alert: "bg-[#F3EFE4] border border-[#C6B68E] text-[#3B4830]",
  badge: "bg-[#EFECE3] text-[#3D502E] border border-[#C6B68E]/60",
  optionBg: "#FFFFFF",
  optionColor: "#2B3D1F",
};

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

/* ============================================================
   SCROLL REVEAL HELPER (SSR-SAFE, BÁM ĐÚNG SCROLL CONTAINER)
   ============================================================ */
function useChateauInView<T extends HTMLElement>(rootMargin = "0px 0px -10% 0px") {
  const instant = useChateauInstant();
  const ref = React.useRef<T | null>(null);
  const [inView, setInView] = React.useState(instant);

  React.useEffect(() => {
    if (instant) return;
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }

    const scrollRoot = findScrollParent(el);
    const root =
      scrollRoot === document.documentElement || scrollRoot === document.body
        ? null
        : scrollRoot;

    const revealIfVisible = () => {
      const view = el.ownerDocument?.defaultView ?? window;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return false;
      const rootBottom = root
        ? root.getBoundingClientRect().bottom
        : view.innerHeight;
      if (rect.top <= rootBottom * 0.94 && rect.bottom >= 0) {
        setInView(true);
        return true;
      }
      return false;
    };

    if (revealIfVisible()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { root, rootMargin, threshold: 0.02 },
    );
    observer.observe(el);

    let lastCheck = 0;
    const targetScroll: EventTarget = root ?? window;
    const checkNearBottom = () => {
      const now = Date.now();
      if (now - lastCheck < 160) return;
      lastCheck = now;
      if (revealIfVisible()) {
        observer.disconnect();
      }
    };
    targetScroll.addEventListener("scroll", checkNearBottom, { passive: true });
    return () => {
      observer.disconnect();
      targetScroll.removeEventListener("scroll", checkNearBottom);
    };
  }, [instant, inView, rootMargin]);

  return { ref, inView: instant || inView };
}

function ChateauReveal({
  children,
  className,
  delay = 0,
  x = 0,
  y = 18,
  scale = 1,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  x?: number;
  y?: number;
  scale?: number;
}) {
  const instant = useChateauInstant();
  const { ref, inView } = useChateauInView<HTMLDivElement>();

  if (instant) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  return (
    <m.div
      ref={ref}
      initial={{ opacity: 0, x, y, scale }}
      animate={
        inView
          ? { opacity: 1, x: 0, y: 0, scale: 1 }
          : { opacity: 0, x, y, scale }
      }
      transition={{ duration: 0.72, delay, ease: EASE_CURTAIN }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/* ============================================================
   TIÊU ĐỀ TÊN CẶP ĐÔI 3 HÀNG DỌC BẮT BUỘC (CHÚ RỂ / & / CÔ DÂU)
   ============================================================ */
function CoupleNameThreeLines({
  groomName,
  brideName,
  color = "#2B3D1F",
  ampColor = "#687A52",
  sizeClass = "text-[clamp(2.25rem,10vw,2.85rem)]",
  ampSizeClass = "text-[clamp(1.35rem,6vw,1.7rem)]",
  asHeading = true,
  reveal,
}: {
  groomName: string;
  brideName: string;
  color?: string;
  ampColor?: string;
  sizeClass?: string;
  ampSizeClass?: string;
  asHeading?: boolean;
  reveal?: { active: boolean; immediate: boolean };
}) {
  const content = reveal ? (
    <>
      <ChateauScriptReveal
        active={reveal.active}
        immediate={reveal.immediate}
        delay={2.3}
        duration={1.45}
      >
        <span
          className={cn(
            "block max-w-full px-3 leading-[1.28] break-words",
            sizeClass,
          )}
        >
          {groomName}
        </span>
      </ChateauScriptReveal>
      <ChateauSoftFade
        active={reveal.active}
        immediate={reveal.immediate}
        delay={2.75}
        duration={0.9}
        y={4}
        scale={0.88}
      >
        <span
          className={cn("my-0.5 block leading-[1.15]", ampSizeClass)}
          style={{ color: ampColor }}
        >
          &amp;
        </span>
      </ChateauSoftFade>
      <ChateauScriptReveal
        active={reveal.active}
        immediate={reveal.immediate}
        delay={2.9}
        duration={1.45}
      >
        <span
          className={cn(
            "block max-w-full px-3 leading-[1.28] break-words",
            sizeClass,
          )}
        >
          {brideName}
        </span>
      </ChateauScriptReveal>
    </>
  ) : (
    <>
      <span
        className={cn(
          "block max-w-full px-3 leading-[1.28] break-words",
          sizeClass,
        )}
      >
        {groomName}
      </span>
      <span
        className={cn("my-0.5 block leading-[1.15]", ampSizeClass)}
        style={{ color: ampColor }}
      >
        &amp;
      </span>
      <span
        className={cn(
          "block max-w-full px-3 leading-[1.28] break-words",
          sizeClass,
        )}
      >
        {brideName}
      </span>
    </>
  );

  const commonClass = "flex flex-col items-center text-center font-normal";
  const commonStyle: React.CSSProperties = {
    fontFamily: SCRIPT_FONT,
    color,
    fontSynthesis: "none",
  };

  if (asHeading) {
    return (
      <h1 className={commonClass} style={commonStyle}>
        {content}
      </h1>
    );
  }
  return (
    <div className={commonClass} style={commonStyle}>
      {content}
    </div>
  );
}

/* ============================================================
   TIMELINE ĐƯỜNG CONG S (HỖ TRỢ TỐI ĐA 6 MỐC GIỜ + VẼ NÉT SVG)
   ============================================================ */
function TimelineSCurve({
  items,
}: {
  items: ReadonlyArray<{ id?: string; time: string; label: string }>;
}) {
  const instant = useChateauInstant();
  const skip = Boolean(instant);
  const { ref, inView } = useChateauInView<HTMLDivElement>("0px 0px -18% 0px");
  const visible = items.slice(0, 6);
  if (visible.length === 0) return null;

  const maxLabelLen = visible.reduce((m, it) => Math.max(m, it.label.length), 0);
  const rowHeight = maxLabelLen > 85 ? 104 : maxLabelLen > 65 ? 90 : 76;
  const totalHeight = Math.max(120, visible.length * rowHeight);
  const centerX = 160;
  const amplitude = 28;

  const points = visible.map((_, idx) => {
    const isLeft = idx % 2 === 0;
    const x = centerX + (isLeft ? -amplitude * 0.45 : amplitude * 0.45);
    const y = idx * rowHeight + rowHeight * 0.5;
    return { x, y, isLeft };
  });

  let pathD = "";
  if (points.length === 1) {
    pathD = `M ${centerX} 8 Q ${points[0].x} ${points[0].y * 0.5} ${points[0].x} ${points[0].y} L ${centerX} ${totalHeight - 8}`;
  } else {
    pathD = `M ${centerX} 6 Q ${centerX} ${points[0].y * 0.45} ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const midY = (prev.y + curr.y) / 2;
      pathD += ` C ${prev.x} ${midY}, ${curr.x} ${midY}, ${curr.x} ${curr.y}`;
    }
    const last = points[points.length - 1];
    pathD += ` Q ${last.x} ${totalHeight - 16} ${centerX} ${totalHeight - 6}`;
  }

  return (
    <div
      ref={ref}
      className="relative mx-auto w-full max-w-[330px]"
      style={{ height: totalHeight }}
    >
      {/* Đường cong SVG tự vẽ nét khi cuộn tới */}
      <svg
        viewBox={`0 0 320 ${totalHeight}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {skip ? (
          <path
            d={pathD}
            fill="none"
            stroke="rgba(250, 247, 240, 0.78)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        ) : (
          <m.path
            d={pathD}
            fill="none"
            stroke="rgba(250, 247, 240, 0.78)"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={
              inView
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0.3 }
            }
            transition={{ duration: 1.35, ease: EASE_CURTAIN }}
          />
        )}
      </svg>

      {visible.map((item, idx) => {
        const pt = points[idx];
        const topPct = (pt.y / totalHeight) * 100;
        const leftPct = (pt.x / 320) * 100;
        const delay = skip ? 0 : 0.14 + idx * 0.14;
        const inner = (
          <>
            <span
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2B3D1F] bg-[#FAF7F0] shadow-[0_0_0_3px_rgba(200,168,107,0.35)]"
              style={{ left: `${leftPct}%` }}
              aria-hidden="true"
            />
            {pt.isLeft ? (
              <div
                className="pr-3 text-right"
                style={{ width: `calc(${leftPct}% - 10px)` }}
              >
                <p
                  className="text-[15px] font-semibold tracking-wide text-[#FAF7F0]"
                  style={{ fontFamily: SERIF_FONT, textShadow: "0 1px 2px rgba(20,32,14,0.85)" }}
                >
                  {item.time}
                </p>
                <p
                  className="mt-0.5 text-[12.5px] leading-[1.45] text-[#FAF7F0]/95 break-words"
                  style={{ fontFamily: BODY_FONT, textShadow: "0 1px 2px rgba(20,32,14,0.85)" }}
                >
                  {item.label}
                </p>
              </div>
            ) : (
              <div
                className="pl-3 text-left"
                style={{
                  marginLeft: `calc(${leftPct}% + 10px)`,
                  width: `calc(${100 - leftPct}% - 10px)`,
                }}
              >
                <p
                  className="text-[15px] font-semibold tracking-wide text-[#FAF7F0]"
                  style={{ fontFamily: SERIF_FONT, textShadow: "0 1px 2px rgba(20,32,14,0.85)" }}
                >
                  {item.time}
                </p>
                <p
                  className="mt-0.5 text-[12.5px] leading-[1.45] text-[#FAF7F0]/95 break-words"
                  style={{ fontFamily: BODY_FONT, textShadow: "0 1px 2px rgba(20,32,14,0.85)" }}
                >
                  {item.label}
                </p>
              </div>
            )}
          </>
        );
        if (skip) {
          return (
            <div
              key={item.id ?? `${item.time}-${idx}`}
              className="absolute inset-x-0"
              style={{ top: `${topPct}%`, transform: "translateY(-50%)" }}
            >
              {inner}
            </div>
          );
        }
        return (
          <m.div
            key={item.id ?? `${item.time}-${idx}`}
            initial={{ opacity: 0, x: pt.isLeft ? -14 : 14 }}
            animate={
              inView
                ? { opacity: 1, x: 0 }
                : { opacity: 0, x: pt.isLeft ? -14 : 14 }
            }
            transition={{ duration: 0.6, delay, ease: EASE_CURTAIN }}
            className="absolute inset-x-0"
            style={{ top: `${topPct}%`, transform: "translateY(-50%)" }}
          >
            {inner}
          </m.div>
        );
      })}
    </div>
  );
}

/* ============================================================
   LỊCH THÁNG (VÒNG LÁ XOAY MƯỢT VÀO Ô NGÀY CƯỚI, KHÔNG CHE SỐ)
   ============================================================ */
function WeddingMonthCalendar({
  dateIso,
  accentColor = "#3D502E",
}: {
  dateIso: string;
  accentColor?: string;
}) {
  const instant = useChateauInstant();
  const skip = Boolean(instant);
  const { ref, inView } = useChateauInView<HTMLDivElement>("0px 0px -20% 0px");

  const parsed = React.useMemo(() => {
    const d = new Date(dateIso);
    if (Number.isNaN(d.getTime())) {
      return { year: 2027, month0: 2, day: 20 };
    }
    const vnMs = d.getTime() + 7 * 60 * 60 * 1000;
    const vn = new Date(vnMs);
    return {
      year: vn.getUTCFullYear(),
      month0: vn.getUTCMonth(),
      day: vn.getUTCDate(),
    };
  }, [dateIso]);

  const cells = React.useMemo(
    () => buildMonthCalendarCells(parsed.year, parsed.month0, true),
    [parsed.year, parsed.month0],
  );

  return (
    <div ref={ref} className="mx-auto w-full max-w-[330px] px-2">
      <p
        className="mb-4 text-center text-[15px] font-semibold tracking-[0.14em] uppercase"
        style={{ fontFamily: SERIF_FONT, color: accentColor }}
      >
        Tháng {parsed.month0 + 1} · {parsed.year}
      </p>

      <div
        className="grid grid-cols-7 gap-y-2.5 text-center"
        style={{ fontFamily: BODY_FONT }}
      >
        {WEEKDAY_LABELS.map((wd) => (
          <div
            key={wd}
            className="pb-1 text-[11px] font-semibold tracking-[0.08em] text-[#687A52]"
          >
            {wd}
          </div>
        ))}

        {cells.map((dayNum, idx) => {
          if (dayNum === null) {
            return <div key={`empty-${idx}`} className="h-9" />;
          }
          const isWeddingDay = dayNum === parsed.day;
          return (
            <div
              key={`day-${dayNum}`}
              className="relative flex h-9 items-center justify-center"
            >
              {isWeddingDay && (
                skip ? (
                  <img
                    src={asset("calendar-leaf-ring.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="sync"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[54px] w-[54px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                  />
                ) : (
                  <m.img
                    src={asset("calendar-leaf-ring.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="sync"
                    initial={{ opacity: 0, scale: 1.2, rotate: -14 }}
                    animate={
                      inView
                        ? { opacity: 1, scale: 1, rotate: 0 }
                        : { opacity: 0, scale: 1.2, rotate: -14 }
                    }
                    transition={{ duration: 0.85, delay: 0.18, ease: EASE_CURTAIN }}
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[54px] w-[54px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                  />
                )
              )}
              <span
                className={cn(
                  "relative z-10 text-[13px] tabular-nums leading-none",
                  isWeddingDay
                    ? "font-bold text-[#2B3D1F]"
                    : "font-normal text-[#3B4830]",
                )}
              >
                {dayNum}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ChateauCountdownDigits = React.memo(function ChateauCountdownDigits({
  primaryDateIso,
  finishedText,
  inView,
}: {
  primaryDateIso: string;
  finishedText: string;
  inView: boolean;
}) {
  const countdown = useWeddingCountdown(primaryDateIso);

  if (!countdown || countdown.finished) {
    return (
      <ChateauWordReveal
        text={
          countdown?.finished
            ? finishedText
            : "Đang cập nhật thời gian"
        }
        active={inView}
        delay={0.2}
        className="mt-3 text-[13.5px] font-medium tracking-wide text-[#FAF7F0]"
        style={{ fontFamily: SERIF_FONT }}
      />
    );
  }

  return (
    <div
      className="mt-4 grid w-full max-w-[320px] grid-cols-4 gap-2"
      style={{ fontFamily: BODY_FONT }}
    >
      {[
        { val: padCountdownUnit(countdown.days), lbl: "NGÀY" },
        { val: padCountdownUnit(countdown.hours), lbl: "GIỜ" },
        { val: padCountdownUnit(countdown.minutes), lbl: "PHÚT" },
        { val: padCountdownUnit(countdown.seconds), lbl: "GIÂY" },
      ].map((unit, uIdx) => (
        <ChateauSoftFade
          key={unit.lbl}
          active={inView}
          delay={0.18 + uIdx * 0.08}
          y={8}
          className="flex flex-col items-center"
        >
          <span className="text-[26px] font-semibold leading-none tabular-nums text-[#FAF7F0]">
            {unit.val}
          </span>
          <span className="mt-1.5 text-[10px] font-medium tracking-[0.14em] text-[#FAF7F0]/85">
            {unit.lbl}
          </span>
        </ChateauSoftFade>
      ))}
    </div>
  );
});

/* ============================================================
   COMPONENT CHÍNH: CHATEAU JARDIN IVORY — VƯỜN THỆ ƯỚC
   ============================================================ */
export default function ChateauJardinIvoryTemplate({
  data,
  mode,
  contained = false,
  guestName,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  initialStatus,
  initialPlusOnes,
  initialDiet,
  initialSongRequest,
  isOpened: parentIsOpened,
  externalMusicControl = true,
  onOpenedChange,
}: WeddingTemplateProps) {
  const prefersReduced = useReducedMotion();
  const experience = useInvitationExperience();
  const isReadOnlyPreview = mode === "demo" || mode === "preview";

  // Single unified cover stage machine ("closed" -> "opening" -> "opened") for zero-jank handoff
  const [coverStage, setCoverStage] = React.useState<"closed" | "opening" | "opened">(
    parentIsOpened ? "opened" : "closed",
  );
  const skipPreloadGate = Boolean(parentIsOpened || contained);
  const [isAssetsReady, setIsAssetsReady] = React.useState(skipPreloadGate);
  const [splashDismissed, setSplashDismissed] = React.useState(skipPreloadGate);
  const [loadProgress, setLoadProgress] = React.useState(skipPreloadGate ? 100 : 8);
  const isAssetsReadyRef = React.useRef(skipPreloadGate);
  const [hasTappedGift, setHasTappedGift] = React.useState(false);
  const coverTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoScrollPauseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelLateTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollHoldActiveRef = React.useRef(false);
  const coverOpenedRef = React.useRef(Boolean(parentIsOpened));
  // Lock Hero height ONCE in static px on mount so iOS Safari / Messenger URL-bar collapse
  // NEVER dynamically shifts the château or overlaps the guest name while scrolling!
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const heroSectionRef = React.useRef<HTMLElement | null>(null);
  const [lockedHeroHeight, setLockedHeroHeight] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const rawH = contained
      ? heroSectionRef.current?.parentElement?.clientHeight || window.innerHeight
      : window.innerHeight;
    // Clamp cleanly: fits short iPhone Safari/Messenger (~620-680px) without cropping château,
    // and caps at 840px on giant screens so sky spacing stays balanced.
    const clamped = Math.max(600, Math.min(840, Math.round(rawH)));
    setLockedHeroHeight((prev) => (prev === null ? clamped : prev));
  }, [contained]);

  const isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730;

  // Lock initial text transition config once mounted so handoff never swaps delay/causes snap
  const [textPreOpened] = React.useState(Boolean(parentIsOpened));
  const coverOpening = coverStage === "opening";
  const coverGone = coverStage === "opened";

  const onOpenedChangeRef = React.useRef(onOpenedChange);
  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  const experienceRef = React.useRef(experience);
  React.useEffect(() => {
    experienceRef.current = experience;
  }, [experience]);

  React.useEffect(() => {
    if (parentIsOpened && !coverOpenedRef.current) {
      coverOpenedRef.current = true;
      setCoverStage("opened");
    } else if (parentIsOpened && scrollHoldActiveRef.current) {
      // Cancel any late startAutoScrollWithDelay queued by initialOpened prop flip during opening/pause
      experienceRef.current?.stopAutoScroll(false);
    }
  }, [parentIsOpened]);

  React.useEffect(() => {
    return () => {
      if (coverTimerRef.current) {
        clearTimeout(coverTimerRef.current);
        coverTimerRef.current = null;
      }
      if (autoScrollPauseTimerRef.current) {
        clearTimeout(autoScrollPauseTimerRef.current);
        autoScrollPauseTimerRef.current = null;
      }
      if (cancelLateTimerRef.current) {
        clearTimeout(cancelLateTimerRef.current);
        cancelLateTimerRef.current = null;
      }
    };
  }, []);

  const handleOpenCurtain = React.useCallback(() => {
    if (!isAssetsReadyRef.current || coverOpenedRef.current) return;
    coverOpenedRef.current = true;
    scrollHoldActiveRef.current = true;

    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch { }
    // Cancel the default 2.5s auto-scroll timer both synchronously and right after the initialOpened commit
    experienceRef.current?.stopAutoScroll(false);
    if (cancelLateTimerRef.current) clearTimeout(cancelLateTimerRef.current);
    cancelLateTimerRef.current = setTimeout(() => {
      cancelLateTimerRef.current = null;
      if (scrollHoldActiveRef.current) {
        experienceRef.current?.stopAutoScroll(false);
      }
    }, 80);

    setCoverStage("opening");
    const openMs = 4800;
    const pauseBeforeScrollMs = 500;

    if (coverTimerRef.current) clearTimeout(coverTimerRef.current);
    if (autoScrollPauseTimerRef.current) clearTimeout(autoScrollPauseTimerRef.current);

    coverTimerRef.current = setTimeout(() => {
      setCoverStage("opened");
      coverTimerRef.current = null;
      onOpenedChangeRef.current?.(true);
      // Guarantee page stays resting at scrollY = 0 throughout the crisp 0.5s pause
      experienceRef.current?.stopAutoScroll(false);

      autoScrollPauseTimerRef.current = setTimeout(() => {
        autoScrollPauseTimerRef.current = null;
        scrollHoldActiveRef.current = false;
        try {
          window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
        } catch { }
      }, pauseBeforeScrollMs);
    }, openMs);
  }, []);

  // Listen to external trigger only when still strictly closed
  React.useEffect(() => {
    const onExternalOpen = () => {
      if (!isAssetsReadyRef.current || coverOpenedRef.current) return;
      coverOpenedRef.current = true;
      scrollHoldActiveRef.current = true;
      experienceRef.current?.stopAutoScroll(false);
      if (cancelLateTimerRef.current) clearTimeout(cancelLateTimerRef.current);
      cancelLateTimerRef.current = setTimeout(() => {
        cancelLateTimerRef.current = null;
        if (scrollHoldActiveRef.current) {
          experienceRef.current?.stopAutoScroll(false);
        }
      }, 80);
      setCoverStage("opening");
      const openMs = 4800;
      const pauseBeforeScrollMs = 500;
      if (coverTimerRef.current) clearTimeout(coverTimerRef.current);
      if (autoScrollPauseTimerRef.current) clearTimeout(autoScrollPauseTimerRef.current);
      coverTimerRef.current = setTimeout(() => {
        setCoverStage("opened");
        coverTimerRef.current = null;
        experienceRef.current?.stopAutoScroll(false);
        autoScrollPauseTimerRef.current = setTimeout(() => {
          autoScrollPauseTimerRef.current = null;
          scrollHoldActiveRef.current = false;
          try {
            window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
          } catch { }
        }, pauseBeforeScrollMs);
      }, openMs);
    };
    window.addEventListener("inviwedd:open-envelope", onExternalOpen);
    return () => window.removeEventListener("inviwedd:open-envelope", onExternalOpen);
  }, []);

  const hidden = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const orderOf = React.useMemo(
    () => createSectionOrderLookup(data.sectionOrder, CANONICAL_SECTION_ORDER),
    [data.sectionOrder],
  );

  const visibleEvents = React.useMemo(() => getVisibleEvents(data), [data]);
  const nearestEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents),
    [visibleEvents],
  );
  const primaryDateIso = React.useMemo(() => {
    const raw = nearestEvent?.startsAt ?? data.date;
    return resolveEventIso(raw);
  }, [nearestEvent, data.date]);

  const heroDateParts = React.useMemo(
    () => formatWeddingDateParts(data.date),
    [data.date],
  );

  const groomParents = React.useMemo(
    () => splitParentNames(data.couple.groomParents),
    [data.couple.groomParents],
  );
  const brideParents = React.useMemo(
    () => splitParentNames(data.couple.brideParents),
    [data.couple.brideParents],
  );

  const dressColors = React.useMemo(
    () => resolveDressColors(data, DEFAULT_DRESS, 3),
    [data],
  );
  const timelineItems = React.useMemo(
    () => resolveTimeline(data, DEFAULT_TIMELINE).slice(0, 6),
    [data],
  );

  const storyItems = React.useMemo(() => {
    const fromData = data.story?.filter(
      (item) => item.title?.trim() || item.content?.trim(),
    );
    if (fromData && fromData.length > 0) return fromData;
    return isReadOnlyPreview ? [...DEFAULT_STORY] : [];
  }, [data.story, isReadOnlyPreview]);

  const galleryPhotos = React.useMemo<TemplatePhotoItem[]>(
    () => data.photos.gallery ?? [],
    [data.photos.gallery],
  );
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);
  const [failedStoryBgUrl, setFailedStoryBgUrl] = React.useState<string | null>(null);

  // Prefer customer's uploaded album photo (chateau has hero: false), fall back safely if broken
  const storyBgUrl = galleryPhotos[0]?.url || data.photos.heroUrl || null;
  const showStoryBgImg = Boolean(storyBgUrl && failedStoryBgUrl !== storyBgUrl);

  const gift = useGiftBoxInteraction({
    sfxType: "dawn-linen-gift",
    delayMs: 650,
  });
  const { ref: giftInViewRef, inView: giftInView } =
    useChateauInView<HTMLDivElement>("0px 0px -15% 0px");

  const handleGiftBoxTap = () => {
    setHasTappedGift(true);
    gift.handleGiftClick();
  };

  const displayGuestName =
    (guestName && guestName.trim()) ||
    (isReadOnlyPreview ? data.ui.defaultGuestName : "");

  const showGiftSection = !hidden.has("gift");
  const showAlbumQr =
    data.plan !== "free" && !hidden.has("albumQr") && Boolean(data.weddingSlug);

  // Giữ tham chiếu mạnh để iOS WebKit không thu hồi bitmap WebP đã giải mã trước khi auto-scroll tới
  const preloadedImgsRef = React.useRef<HTMLImageElement[]>([]);
  const preloadedUrlsRef = React.useRef<Set<string>>(new Set());

  const preloadAssetBatch = React.useCallback((urls: readonly string[]): Promise<void>[] => {
    const tasks: Promise<void>[] = [];
    for (const url of urls) {
      if (!url || preloadedUrlsRef.current.has(url)) continue;
      preloadedUrlsRef.current.add(url);
      const img = new Image();
      img.decoding = "async";
      const task = new Promise<void>((resolve) => {
        const finish = () => {
          if (typeof img.decode === "function") {
            img.decode().catch(() => { }).finally(() => resolve());
          } else {
            resolve();
          }
        };
        img.onload = finish;
        img.onerror = () => resolve();
        img.src = url;
        if (img.complete) finish();
      });
      preloadedImgsRef.current.push(img);
      tasks.push(task);
    }
    return tasks;
  }, []);

  // Cổng tải trước toàn bộ font chữ uốn lượn tiếng Việt (Great Vibes, Playfair) + tất cả ảnh
  // trước khi mở khóa nút "Chạm để mở thiệp" (giới hạn an toàn tối đa 5s cho mạng yếu).
  React.useEffect(() => {
    if (skipPreloadGate || isAssetsReadyRef.current) return;
    let cancelled = false;
    const allUrls = Array.from(
      new Set([
        ...HERO_ASSET_PRELOAD.map(asset),
        ...BODY_ASSET_PRELOAD_WAVE_1.map(asset),
        ...BODY_ASSET_PRELOAD_WAVE_2.map(asset),
        data.photos.groomUrl,
        data.photos.brideUrl,
        ...galleryPhotos.slice(0, 8).map((p) => p.url),
        ...storyItems.map((s) => s.imageUrl),
      ].filter((u): u is string => Boolean(u))),
    );

    const fontTasks: Promise<unknown>[] = [];
    const el = rootRef.current;
    if (el && typeof document !== "undefined" && "fonts" in document) {
      const sampleVi =
        "Cô Dâu Chú Rể Lời Ngỏ Hôn Lễ Lịch Trình Đếm Ngược ăâđêôơưĂÂĐÊÔƠƯỳỷỹỵ";
      const styles = getComputedStyle(el);
      const scriptFamily = styles.getPropertyValue("--font-great-vibes").trim();
      const serifFamily = styles.getPropertyValue("--font-playfair").trim();
      const fontDescs = [
        scriptFamily ? `400 32px ${scriptFamily}` : "",
        serifFamily ? `400 16px ${serifFamily}` : "",
        serifFamily ? `600 16px ${serifFamily}` : "",
      ].filter(Boolean);
      for (const desc of fontDescs) {
        fontTasks.push(document.fonts.load(desc, sampleVi).catch(() => { }));
      }
    }

    const imgTasks = preloadAssetBatch(allUrls);
    const allTasks = [...fontTasks, ...imgTasks];
    const total = Math.max(1, allTasks.length);
    let done = 0;

    const completeGate = () => {
      if (cancelled || isAssetsReadyRef.current) return;
      isAssetsReadyRef.current = true;
      setLoadProgress(100);
      setIsAssetsReady(true);
    };

    const safetyTimer = window.setTimeout(completeGate, 5000);

    for (const task of allTasks) {
      void task.finally(() => {
        if (cancelled) return;
        done += 1;
        setLoadProgress(Math.min(99, Math.round((done / total) * 100)));
      });
    }

    void Promise.allSettled(allTasks).then(() => {
      window.clearTimeout(safetyTimer);
      completeGate();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [
    skipPreloadGate,
    data.photos.groomUrl,
    data.photos.brideUrl,
    galleryPhotos,
    storyItems,
    preloadAssetBatch,
  ]);

  // Gỡ màn hình chờ sau khi fade-out 500ms để không còn lớp overlay cản thao tác
  React.useEffect(() => {
    if (!isAssetsReady || splashDismissed) return;
    const t = window.setTimeout(() => setSplashDismissed(true), 520);
    return () => window.clearTimeout(t);
  }, [isAssetsReady, splashDismissed]);

  const rootHeightLock = !coverGone
    ? contained
      ? "h-full overflow-hidden"
      : "h-screen-dvh max-h-full overflow-hidden"
    : "";

  const curtainsSwept = coverOpening || coverGone;

  const groomFamilyBlock = (
    <div key="groom" className="text-center">
      <p
        className="text-[11px] font-semibold tracking-[0.22em] text-[#687A52] uppercase"
        style={{ fontFamily: BODY_FONT }}
      >
        Nhà Trai
      </p>
      <div className="mt-1 space-y-0.5">
        {groomParents.map((line, i) => (
          <p
            key={`gp-${i}`}
            className="text-[12.5px] leading-[1.38] text-[#3B4830] break-words"
            style={{ fontFamily: SERIF_FONT }}
          >
            {line}
          </p>
        ))}
      </div>
      <p
        className="mt-1.5 text-[clamp(1.35rem,5.6vw,1.6rem)] leading-[1.26] font-normal text-[#2B3D1F] break-words"
        style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
      >
        {data.couple.groomFullName || data.couple.groomName}
      </p>
    </div>
  );

  const brideFamilyBlock = (
    <div key="bride" className="text-center">
      <p
        className="text-[11px] font-semibold tracking-[0.22em] text-[#687A52] uppercase"
        style={{ fontFamily: BODY_FONT }}
      >
        Nhà Gái
      </p>
      <div className="mt-1 space-y-0.5">
        {brideParents.map((line, i) => (
          <p
            key={`bp-${i}`}
            className="text-[12.5px] leading-[1.38] text-[#3B4830] break-words"
            style={{ fontFamily: SERIF_FONT }}
          >
            {line}
          </p>
        ))}
      </div>
      <p
        className="mt-1.5 text-[clamp(1.35rem,5.6vw,1.6rem)] leading-[1.26] font-normal text-[#2B3D1F] break-words"
        style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
      >
        {data.couple.brideFullName || data.couple.brideName}
      </p>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative mx-auto w-full max-w-[430px] bg-[#FAF7F0] text-[#3B4830] selection:bg-[#3D502E]/20",
        rootHeightLock,
      )}
      style={{
        backgroundImage: `url(${asset("bg-paper-ivory.webp")})`,
        backgroundSize: "100% auto",
        backgroundRepeat: "repeat-y",
      }}
    >
      {!splashDismissed && (
        <div
          data-preload-gate="true"
          className={cn(
            "fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF7F0] px-8 text-center transition-opacity duration-500",
            isAssetsReady ? "pointer-events-none opacity-0" : "opacity-100",
          )}
          style={{
            backgroundImage: `url(${asset("bg-paper-ivory.webp")})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <p
            className="text-[11px] font-medium tracking-[0.2em] text-[#687A52] uppercase"
            style={{ fontFamily: BODY_FONT }}
          >
            Thiệp mời cưới
          </p>
          <p
            className="mt-3 text-[26px] leading-[1.3] font-normal text-[#2B3D1F]"
            style={{ fontFamily: SERIF_FONT }}
          >
            {data.couple.groomName} &amp; {data.couple.brideName}
          </p>
          <div className="mt-6 h-[2px] w-44 overflow-hidden rounded-full bg-[#C6B68E]/30">
            <div
              className="h-full rounded-full bg-[#3D502E] transition-[width] duration-200 ease-out"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <p
            className="mt-3 text-[11.5px] tracking-[0.06em] text-[#5C6B50]"
            style={{ fontFamily: BODY_FONT }}
          >
            Đang chuẩn bị thiệp mời… {loadProgress}%
          </p>
        </div>
      )}

      {/* Warm-up glyph cache tiếng Việt cho Great Vibes & Playfair ngay lúc mở link (0 ảnh hưởng bố cục/a11y) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-[0.001] select-none"
      >
        <span style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}>
          Cô Dâu &amp; Chú Rể Lời Ngỏ Lịch Trình Đếm Ngược Trang Phục ăâđêôơưỳỷỹỵ
        </span>
        <span style={{ fontFamily: SERIF_FONT }}>
          Ông Bà Nhà Trai Nhà Gái Trân trọng kính mời ăâđêôơưỳỷỹỵ
        </span>
      </div>
      {!externalMusicControl && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title}
          visible={!hidden.has("music")}
          tone="flowery"
        />
      )}

      {/* ============================================================
          SECTION 1: HERO — SÂN KHẤU RÈM VÉN CONG 3 PHA (CHUẨN VIDEO GỐC)
          ============================================================ */}
      <section
        ref={heroSectionRef}
        id="hero"
        className={cn(
          "relative flex w-full flex-col justify-between overflow-hidden",
          lockedHeroHeight === null && "h-[100svh] min-h-[620px] max-h-[840px]",
        )}
        style={{
          ...(lockedHeroHeight !== null ? { height: `${lockedHeroHeight}px` } : {}),
          backgroundImage: `url(${asset("bg-paper-ivory.webp")})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          order: -1,
        }}
      >
        {/* z-10: Nhành lá xanh rủ từ đỉnh (lộ ra khi rèm vén) */}
        <m.img
          src={asset("hero-top-branch.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          initial={{ opacity: 0.6, y: -12 }}
          animate={
            curtainsSwept ? { opacity: 0.96, y: 0 } : { opacity: 0.4, y: -12 }
          }
          transition={{ duration: 1.9, delay: 0.45, ease: EASE_CURTAIN }}
          className="pointer-events-none absolute left-1/2 top-0 z-10 w-[56%] max-w-[230px] -translate-x-1/2 object-contain"
        />

        {/* z-10: Cụm chữ Hero 6 nhịp nối tiếp — căn theo chiều cao khóa tĩnh (0 nhảy trên Messenger/Safari) */}
        <div
          className={cn(
            "relative z-10 flex flex-col items-center px-5 text-center",
            isCompactHero ? "pt-[76px] pb-2" : "pt-[128px] pb-5",
          )}
        >
          <ChateauWordReveal
            text="Welcome to our wedding"
            active={curtainsSwept}
            immediate={textPreOpened}
            delay={2.38}
            stepSec={0.055}
            maxSpreadSec={0.36}
            className={cn(
              "font-medium tracking-[0.18em] text-[#3D502E] uppercase",
              isCompactHero ? "text-[10px]" : "text-[clamp(11.5px,3vw,13px)]",
            )}
            style={{ fontFamily: BODY_FONT }}
          />

          <div className={cn("w-full", isCompactHero ? "mt-1" : "mt-3.5")}>
            <CoupleNameThreeLines
              groomName={data.couple.groomName}
              brideName={data.couple.brideName}
              color="#2B3D1F"
              ampColor="#687A52"
              sizeClass={
                isCompactHero
                  ? "text-[clamp(1.95rem,9.2vw,2.4rem)]"
                  : "text-[clamp(2.6rem,12vw,3.45rem)]"
              }
              ampSizeClass={
                isCompactHero
                  ? "text-[clamp(1.15rem,5vw,1.4rem)]"
                  : "text-[clamp(1.55rem,6.8vw,2rem)]"
              }
              reveal={{ active: curtainsSwept, immediate: textPreOpened }}
            />
          </div>

          <ChateauLineExpand
            active={curtainsSwept}
            immediate={textPreOpened}
            delay={3.35}
            className={cn(
              "h-px w-24 bg-[#687A52]/65",
              isCompactHero ? "my-1.5" : "my-3",
            )}
          />

          <ChateauSoftFade
            active={curtainsSwept}
            immediate={textPreOpened}
            delay={3.45}
            duration={1.05}
            y={6}
          >
            <p
              className={cn(
                "font-medium tracking-[0.18em] text-[#3D502E] tabular-nums",
                isCompactHero ? "text-[12px]" : "text-[clamp(14.5px,3.8vw,16.5px)]",
              )}
              style={{ fontFamily: SERIF_FONT }}
            >
              {heroDateParts.dotDate ||
                `${heroDateParts.day}.${heroDateParts.month}.${heroDateParts.year}`}
            </p>
          </ChateauSoftFade>

          {displayGuestName && (
            <div className={cn("max-w-[300px]", isCompactHero ? "mt-1.5" : "mt-3.5")}>
              <ChateauWordReveal
                text="Trân trọng kính mời"
                active={curtainsSwept}
                immediate={textPreOpened}
                delay={3.6}
                stepSec={0.065}
                maxSpreadSec={0.3}
                className={cn(
                  "tracking-[0.12em] text-[#5C6B50]",
                  isCompactHero ? "text-[10.5px]" : "text-[clamp(12px,3.2vw,13.5px)]",
                )}
                style={{ fontFamily: BODY_FONT }}
              />
              <ChateauScriptReveal
                active={curtainsSwept}
                immediate={textPreOpened}
                delay={3.78}
                duration={1.25}
              >
                <p
                  className={cn(
                    "font-normal text-[#2B3D1F] break-words",
                    isCompactHero
                      ? "mt-0.5 text-[clamp(1.2rem,5.4vw,1.5rem)] leading-[1.2]"
                      : "mt-1 text-[clamp(1.6rem,7vw,2.05rem)] leading-[1.3]",
                  )}
                  style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                >
                  {displayGuestName}
                </p>
              </ChateauScriptReveal>
            </div>
          )}
        </div>

        {/* z-15: 2 cánh rèm vải mềm 64 lát trên <canvas> (vén cong parabol thực) */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 z-15 h-[72%] overflow-hidden",
            coverGone ? "pointer-events-none" : "cursor-pointer",
          )}
          onClick={!coverGone ? handleOpenCurtain : undefined}
        >
          <ChateauCurtainCanvas
            leftSrc={asset("cover-curtain-left.webp")}
            rightSrc={asset("cover-curtain-right.webp")}
            isOpening={coverOpening}
            isOpened={coverGone}
            prefersReduced={false}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
        </div>

        {/* z-20: Toàn cảnh lâu đài & cẩm tú cầu ghim bottom-0 trong Hero đã khóa chiều cao tĩnh (0 cắt đáy, 0 nhảy khi ẩn/hiện thanh địa chỉ) */}
        <img
          src={asset("hero-chateau-fountain.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 w-full object-contain object-bottom"
        />
        <img
          src={asset("hero-foreground-hydrangeas.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 w-full object-contain object-bottom"
        />

        {/* z-25: Đôi chim màu nước vỗ cánh thật bay quỹ đạo Bézier (Pha 2) */}
        <ChateauFlyingBirds
          isActive={coverOpening || coverGone}
          isCompleted={coverGone}
          prefersReduced={false}
          className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
        />

        {/* z-30: Nút mở thiệp bán trong suốt gọn ngay trên đài phun nước */}
        {!coverGone && (
          <div
            className={cn(
              "absolute inset-x-0 bottom-[18%] z-30 flex justify-center px-6 transition-opacity duration-700",
              coverOpening ? "pointer-events-none opacity-0" : "opacity-100",
            )}
          >
            <button
              type="button"
              data-cover-open="true"
              disabled={!isAssetsReady}
              onClick={(e) => {
                e.stopPropagation();
                handleOpenCurtain();
              }}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#FAF7F0]/70 bg-[#2B3D1F]/80 px-6 py-2.5 text-[12px] font-medium tracking-[0.14em] text-[#FAF7F0] uppercase shadow-[0_8px_22px_-6px_rgba(20,32,14,0.55)] transition-transform active:scale-95 touch-manipulation select-none"
              style={{ fontFamily: BODY_FONT }}
            >
              Chạm để mở thiệp
            </button>
          </div>
        )}
      </section>

      {/* ============================================================
          THÂN THIỆP: RENDER 1 LẦN DUY NHẤT (0 OBSERVER / 0 SCROLL LISTENER / 0 JANK)
          ============================================================ */}
      {coverGone && (
        <ChateauInstantProvider value={true}>
          <main className="flex flex-col">
            {/* ---------- SECTION 2: FAMILY (GIA ĐÌNH & LỜI NGỎ) ---------- */}
            {!hidden.has("family") && (
              <section
                id="family"
                className="relative overflow-hidden pb-10 pt-2"
                style={{ order: orderOf("family") }}
              >
                <ChateauCascade className="w-full overflow-hidden" rootMargin="0px 0px 120px 0px">
                  {(inView) => (
                    <div className="relative -my-8 -ml-[10%] aspect-[3/4] w-[120%]">
                      <img
                        src={asset("family-rococo-frame.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="sync"
                        className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
                      />
                      {/* Lòng khung full-bleed đã căn tỉ lệ pixel thực */}
                      <div
                        className="absolute z-20 flex flex-col items-center justify-center overflow-hidden px-3 py-2 text-center"
                        style={{
                          top: "23.7%",
                          left: "23.8%",
                          width: "53.1%",
                          height: "56.0%",
                        }}
                      >
                        <ChateauScriptReveal active={inView} delay={0.05}>
                          <h2
                            className="text-[clamp(1.65rem,6.8vw,1.95rem)] leading-[1.2] font-normal text-[#2B3D1F] whitespace-nowrap"
                            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                          >
                            Cô Dâu &amp; Chú Rể
                          </h2>
                        </ChateauScriptReveal>

                        <ChateauLineExpand
                          active={inView}
                          delay={0.14}
                          className="my-2.5 h-px w-16 bg-[#C6B68E]/80"
                        />

                        <div className="flex w-full flex-col items-center gap-3">
                          {(data.hostFirst === "bride"
                            ? [brideFamilyBlock, groomFamilyBlock]
                            : [groomFamilyBlock, brideFamilyBlock]
                          ).map((block, bIdx) => (
                            <React.Fragment key={`fam-blk-${bIdx}`}>
                              {bIdx === 1 && (
                                <div
                                  className="h-px w-10 bg-[#C6B68E]/55"
                                  aria-hidden="true"
                                />
                              )}
                              <ChateauSoftFade
                                active={inView}
                                delay={0.18 + bIdx * 0.14}
                                y={8}
                                className="w-full"
                              >
                                {block}
                              </ChateauSoftFade>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </ChateauCascade>

                {/* Khối Lời Ngỏ (tán lá tràn sát 2 rìa thiệp) */}
                {data.quote?.trim() && (
                  <div className="relative mt-10 overflow-hidden pt-16 text-center">
                    <img
                      src={asset("intro-top-foliage.webp")}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="sync"
                      className="pointer-events-none absolute inset-x-0 top-0 z-0 w-full object-contain"
                    />
                    <ChateauCascade className="relative z-10 px-6">
                      {(inView) => (
                        <>
                          <ChateauScriptReveal active={inView} delay={0.05}>
                            <h2
                              className="text-[clamp(1.9rem,8vw,2.35rem)] leading-[1.3] font-normal text-[#2B3D1F]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              Lời Ngỏ
                            </h2>
                          </ChateauScriptReveal>
                          <ChateauLineExpand
                            active={inView}
                            delay={0.2}
                            className="mx-auto my-2 h-px w-20 bg-[#687A52]/60"
                          />
                          <ChateauSoftFade active={inView} delay={0.24} scale={0.96} y={10}>
                            <img
                              src={asset("intro-fountain-arch.webp")}
                              alt=""
                              aria-hidden="true"
                              loading="eager"
                              decoding="sync"
                              className="mx-auto my-3 w-[74%] max-w-[260px] object-contain"
                            />
                          </ChateauSoftFade>
                          <ChateauWordReveal
                            text={(() => {
                              const raw = (data.quote ?? "").trim();
                              if (!raw) return "";
                              const cap = raw.charAt(0).toUpperCase() + raw.slice(1);
                              return /\bcủa$/i.test(cap) ? `${cap}:` : cap;
                            })()}
                            active={inView}
                            delay={0.34}
                            className="mx-auto max-w-[310px] text-[13.5px] leading-[1.7] text-[#3B4830]"
                            style={{ fontFamily: SERIF_FONT }}
                          />
                        </>
                      )}
                    </ChateauCascade>
                  </div>
                )}

                {/* Cặp ảnh chân dung dọc riêng của Cô Dâu & Chú Rể (dưới Lời Ngỏ) */}
                {!data.hideCouplePhotos &&
                  (data.photos.groomUrl || data.photos.brideUrl) && (() => {
                    const portraits = [
                      data.photos.groomUrl
                        ? {
                          key: "groom",
                          url: data.photos.groomUrl,
                          role: "Chú rể",
                          name: data.couple.groomName,
                        }
                        : null,
                      data.photos.brideUrl
                        ? {
                          key: "bride",
                          url: data.photos.brideUrl,
                          role: "Cô dâu",
                          name: data.couple.brideName,
                        }
                        : null,
                    ].filter(
                      (
                        item,
                      ): item is {
                        key: string;
                        url: string;
                        role: string;
                        name: string;
                      } => item !== null,
                    );
                    if (data.hostFirst === "bride" && portraits.length === 2) {
                      portraits.reverse();
                    }
                    const isSingle = portraits.length === 1;
                    return (
                      <ChateauCascade className="relative z-10 mx-auto mt-8 max-w-[392px] px-3">
                        {(inView) => (
                          <div
                            className={cn(
                              "relative",
                              isSingle
                                ? "mx-auto max-w-[184px]"
                                : "grid grid-cols-[1fr_44px_1fr] items-center gap-1.5",
                            )}
                          >
                            {portraits.map((person, pIdx) => (
                              <React.Fragment key={person.key}>
                                {pIdx === 1 && !isSingle && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none flex items-center justify-center -mt-9"
                                  >
                                    <img
                                      src={asset("couple-heart.webp")}
                                      alt=""
                                      loading="eager"
                                      decoding="sync"
                                      className="h-11 w-11 object-contain"
                                    />
                                  </div>
                                )}
                                <ChateauSoftFade
                                  active={inView}
                                  delay={0.06 + pIdx * 0.1}
                                  y={6}
                                >
                                  <figure className="rounded-[14px] border border-[#C6B68E]/75 bg-[#FAF7F0] p-1.5 shadow-[0_10px_24px_-12px_rgba(43,61,31,0.28)]">
                                    <div className="aspect-[3/4] w-full overflow-hidden rounded-[9px] bg-[#EFE9DA]">
                                      <img
                                        src={person.url}
                                        alt={`${person.role} ${person.name}`}
                                        loading="eager"
                                        decoding="sync"
                                        className="h-full w-full object-cover object-[50%_20%]"
                                      />
                                    </div>
                                    <figcaption className="py-2.5 text-center">
                                      <p
                                        className="text-[clamp(1.22rem,5.2vw,1.45rem)] leading-[1.25] font-normal text-[#2B3D1F]"
                                        style={{
                                          fontFamily: SCRIPT_FONT,
                                          fontSynthesis: "none",
                                        }}
                                      >
                                        {person.name}
                                      </p>
                                    </figcaption>
                                  </figure>
                                </ChateauSoftFade>
                              </React.Fragment>
                            ))}
                          </div>
                        )}
                      </ChateauCascade>
                    );
                  })()}
              </section>
            )
            }

            {/* ---------- SECTION 3: MAP (THÔNG TIN HÔN LỄ & BẢN ĐỒ) ---------- */}
            {!hidden.has("map") && visibleEvents.length > 0 && (
              <section
                id="map"
                className="relative overflow-hidden px-5 py-16 text-center"
                style={{ order: orderOf("map") }}
              >
                {/* 4 cụm hoa đẩy sát 4 góc rìa */}
                <img
                  src={asset("map-floral-tl.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute left-[-4%] top-[-2%] z-0 w-[38%] object-contain"
                />
                <img
                  src={asset("map-floral-tr.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute right-[-4%] top-[-2%] z-0 w-[38%] object-contain"
                />
                <img
                  src={asset("map-floral-bl.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-[-2%] left-[-4%] z-0 w-[38%] object-contain"
                />
                <img
                  src={asset("map-floral-br.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-[-2%] right-[-4%] z-0 w-[38%] object-contain"
                />

                <div className="relative z-10 mx-auto max-w-[330px]">
                  <ChateauCascade>
                    {(inView) => (
                      <>
                        <ChateauScriptReveal active={inView}>
                          <h2
                            className="text-[clamp(1.95rem,8.2vw,2.35rem)] leading-[1.3] font-normal text-[#2B3D1F]"
                            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                          >
                            Thông Tin Hôn Lễ
                          </h2>
                        </ChateauScriptReveal>
                        <ChateauSoftFade active={inView} delay={0.18} scale={0.97} y={10}>
                          <img
                            src={asset("map-mansion-watercolor.webp")}
                            alt=""
                            aria-hidden="true"
                            loading="eager"
                            decoding="sync"
                            className="mx-auto my-4 w-[80%] object-contain"
                          />
                        </ChateauSoftFade>
                      </>
                    )}
                  </ChateauCascade>

                  <div className="flex flex-col gap-7">
                    {visibleEvents.map((ev) => {
                      const parts = formatWeddingDateParts(ev.startsAt);
                      const lunarClean = formatLunarDateClean(ev.lunarDate);
                      const dirUrl = getEventDirectionsUrl(ev);

                      return (
                        <ChateauCascade
                          key={ev.id}
                          className="flex flex-col items-center text-center"
                        >
                          {(inView) => (
                            <>
                              <ChateauSoftFade active={inView} delay={0.02} y={7}>
                                <p
                                  className="text-[12px] font-semibold tracking-[0.16em] text-[#687A52] uppercase"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {ev.title}
                                </p>
                              </ChateauSoftFade>

                              <ChateauSoftFade active={inView} delay={0.1} y={8} scale={0.96}>
                                <p
                                  className="mt-1.5 text-[28px] font-semibold leading-tight text-[#2B3D1F] tabular-nums"
                                  style={{ fontFamily: SERIF_FONT }}
                                >
                                  {parts.time}
                                </p>
                              </ChateauSoftFade>

                              <ChateauSoftFade active={inView} delay={0.18} y={6}>
                                <p
                                  className="mt-1 text-[13.5px] font-medium text-[#3B4830]"
                                  style={{ fontFamily: SERIF_FONT }}
                                >
                                  {parts.weekday}, {parts.day}/{parts.month}/{parts.year}
                                </p>
                                {lunarClean && (
                                  <p
                                    className="mt-0.5 text-[12px] italic text-[#5C6B50]"
                                    style={{ fontFamily: SERIF_FONT }}
                                  >
                                    ({lunarClean})
                                  </p>
                                )}
                              </ChateauSoftFade>

                              <ChateauLineExpand
                                active={inView}
                                delay={0.24}
                                className="my-2.5 h-px w-16 bg-[#C6B68E]"
                              />

                              <ChateauSoftFade active={inView} delay={0.28} y={7}>
                                <p
                                  className="text-[15px] font-semibold text-[#2B3D1F] break-words"
                                  style={{ fontFamily: SERIF_FONT }}
                                >
                                  {ev.venueName}
                                </p>
                                {ev.venueAddress && (
                                  <p
                                    className="mt-1 max-w-[290px] text-[12.5px] leading-[1.55] text-[#5C6B50] break-words"
                                    style={{ fontFamily: BODY_FONT }}
                                  >
                                    {ev.venueAddress}
                                  </p>
                                )}
                              </ChateauSoftFade>

                              {dirUrl && (
                                <ChateauSoftFade active={inView} delay={0.36} y={7}>
                                  <a
                                    href={dirUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#3D502E] px-6 py-2 text-[12.5px] font-medium tracking-wide text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#2B3D1F]"
                                    style={{ fontFamily: BODY_FONT }}
                                  >
                                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Xem bản đồ</span>
                                  </a>
                                </ChateauSoftFade>
                              )}
                            </>
                          )}
                        </ChateauCascade>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* ---------- SECTION 4: STORY (CHUYỆN CHÚNG MÌNH) ---------- */}
            {!hidden.has("story") && data.plan !== "free" && storyItems.length > 0 && (
              <section
                id="story"
                className="relative overflow-hidden bg-[#1D2B15] px-6 py-16 text-center text-[#FAF7F0]"
                style={{
                  order: orderOf("story"),
                  backgroundImage: `url(${asset("bg-velvet-forest.webp")})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {showStoryBgImg && storyBgUrl && (
                  <img
                    src={storyBgUrl}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="sync"
                    onError={() => setFailedStoryBgUrl(storyBgUrl)}
                    className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-[50%_20%]"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0 z-0 bg-[#14200E]/68"
                  aria-hidden="true"
                />

                <div className="relative z-10 mx-auto max-w-[330px]">
                  <ChateauCascade>
                    {(inView) => (
                      <>
                        <ChateauScriptReveal active={inView}>
                          <h2
                            className="text-[clamp(1.95rem,8.4vw,2.4rem)] leading-[1.3] font-normal text-[#FAF7F0]"
                            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                          >
                            Chuyện Chúng Mình
                          </h2>
                        </ChateauScriptReveal>
                        <ChateauLineExpand
                          active={inView}
                          delay={0.2}
                          className="mx-auto my-3 h-px w-24 bg-[#FAF7F0]/60"
                        />
                      </>
                    )}
                  </ChateauCascade>

                  <div className="mt-7 flex flex-col gap-7">
                    {storyItems.map((item, idx) => (
                      <ChateauCascade
                        key={`story-${idx}-${item.year ?? ""}`}
                        className="flex flex-col items-center"
                      >
                        {(inView) => (
                          <>
                            {item.year && (
                              <ChateauSoftFade active={inView} delay={0.02} y={6}>
                                <span
                                  className="mb-1 inline-block text-[11px] font-medium tracking-[0.18em] text-[#E6D4AC] uppercase"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {item.year}
                                </span>
                              </ChateauSoftFade>
                            )}
                            <ChateauScriptReveal active={inView} delay={0.1}>
                              <h3
                                className="text-[24px] leading-[1.3] font-normal text-[#FAF7F0]"
                                style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                              >
                                {item.title}
                              </h3>
                            </ChateauScriptReveal>
                            {item.content && (
                              <ChateauWordReveal
                                text={item.content}
                                active={inView}
                                delay={0.22}
                                className="mt-1.5 text-[13px] leading-[1.7] text-[#FAF7F0]/90 break-words"
                                style={{ fontFamily: SERIF_FONT }}
                              />
                            )}
                            {item.imageUrl && (
                              <ChateauSoftFade active={inView} delay={0.34} scale={0.97} y={10}>
                                <div className="mt-3 w-full max-w-[260px] overflow-hidden rounded-xl border border-[#FAF7F0]/35">
                                  <img
                                    src={item.imageUrl}
                                    alt={item.title}
                                    loading="eager"
                                    decoding="sync"
                                    className="aspect-[4/3] w-full object-cover object-[50%_20%]"
                                  />
                                </div>
                              </ChateauSoftFade>
                            )}
                          </>
                        )}
                      </ChateauCascade>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ---------- SECTION 5: DRESSCODE + TIMELINE (TỐI ĐA 6 KHUNG GIỜ) ---------- */}
            {!hidden.has("dresscode") && (!data.hideDressCode || timelineItems.length > 0) && (
              <section
                id="dresscode"
                className="relative overflow-hidden bg-[#2B3D1F] px-5 py-16 text-center text-[#FAF7F0]"
                style={{
                  order: orderOf("dresscode"),
                  backgroundImage: `url(${asset("bg-velvet-forest.webp")})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {/* Toàn bộ asset đẩy sát rìa ngoài */}
                <img
                  src={asset("dresscode-wisteria-tl.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute left-[-4%] top-[-2%] z-10 w-[44%] object-contain"
                />
                <img
                  src={asset("timeline-fountain-right.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute right-[-18%] top-[5%] z-0 w-[32%] opacity-40 object-contain"
                />
                <img
                  src={asset("timeline-pedestal-left.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-0 left-[-11%] z-0 w-[32%] opacity-90 object-contain"
                />
                <img
                  src={asset("timeline-pedestal-right.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-0 right-[-11%] z-0 w-[32%] opacity-90 object-contain"
                />

                <div className="relative z-20 mx-auto max-w-[350px]">
                  {!data.hideDressCode && (
                    <ChateauCascade>
                      {(inView) => (
                        <>
                          <ChateauScriptReveal active={inView}>
                            <h2
                              className="text-[clamp(2rem,8.4vw,2.45rem)] leading-[1.3] font-normal text-[#FAF7F0]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              Trang Phục
                            </h2>
                          </ChateauScriptReveal>
                          <div className="mx-auto mt-5 flex items-center justify-center gap-5">
                            {dressColors.map((hex, idx) => (
                              <ChateauSoftFade
                                key={`${hex}-${idx}`}
                                active={inView}
                                delay={0.18 + idx * 0.1}
                                scale={0.78}
                                y={8}
                              >
                                <span
                                  className="block h-14 w-14 rounded-full border-2 border-[#FAF7F0]/55 shadow-[0_6px_16px_rgba(0,0,0,0.28)]"
                                  style={{ backgroundColor: hex }}
                                  aria-label={`Màu trang phục ${idx + 1}: ${hex}`}
                                />
                              </ChateauSoftFade>
                            ))}
                          </div>
                        </>
                      )}
                    </ChateauCascade>
                  )}

                  {timelineItems.length > 0 && (
                    <div className={cn(data.hideDressCode ? "pb-24" : "mt-14 pb-24")}>
                      <ChateauCascade>
                        {(inView) => (
                          <ChateauScriptReveal active={inView}>
                            <h2
                              className="mb-6 text-[clamp(1.9rem,8vw,2.3rem)] leading-[1.3] font-normal text-[#FAF7F0]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              Lịch Trình
                            </h2>
                          </ChateauScriptReveal>
                        )}
                      </ChateauCascade>
                      <TimelineSCurve items={timelineItems} />
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ---------- SECTION 6: CALENDAR (ĐẾM NGƯỢC & LỊCH THÁNG) ---------- */}
            {!hidden.has("calendar") && (
              <section
                id="calendar"
                className="relative overflow-hidden"
                style={{ order: orderOf("calendar") }}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={asset("countdown-gazebo-bg.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="sync"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#14200E]/48 px-4 text-center text-[#FAF7F0]">
                    <ChateauCascade className="flex w-full flex-col items-center">
                      {(inView) => (
                        <>
                          <ChateauScriptReveal active={inView}>
                            <h2
                              className="text-[clamp(1.85rem,7.8vw,2.2rem)] leading-[1.3] font-normal text-[#FAF7F0]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              Đếm Ngược Ngày Chung Đôi
                            </h2>
                          </ChateauScriptReveal>

                          <ChateauCountdownDigits
                            primaryDateIso={primaryDateIso}
                            finishedText={
                              data.ui.countdownFinished || "Chúc hai bạn trăm năm hạnh phúc"
                            }
                            inView={inView}
                          />
                        </>
                      )}
                    </ChateauCascade>
                  </div>
                </div>

                <div className="py-12">
                  <WeddingMonthCalendar dateIso={primaryDateIso} />
                </div>
              </section>
            )}

            {/* ---------- SECTION 7: GIFT (QUÀ MỪNG ĐÓNG -> MỞ, KHÔNG CHỒNG HOA) ---------- */}
            {showGiftSection && (
              <section
                id="gift"
                className="relative overflow-hidden px-5 pb-28 pt-12 text-center"
                style={{ order: orderOf("gift") }}
              >
                <ChateauCascade>
                  {(inView) => (
                    <ChateauSoftFade active={inView} scale={0.96} y={10}>
                      <div className="relative mx-auto aspect-[16/9] w-[76%] max-w-[290px]">
                        <img
                          src={asset("gift-title-frame.webp")}
                          alt=""
                          aria-hidden="true"
                          loading="eager"
                          decoding="sync"
                          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                        />
                        <div
                          className="absolute flex items-center justify-center"
                          style={{
                            top: "28%",
                            left: "20%",
                            width: "60%",
                            height: "44%",
                          }}
                        >
                          <ChateauScriptReveal active={inView} delay={0.14}>
                            <h2
                              className="whitespace-nowrap text-[clamp(1.65rem,6.8vw,2rem)] leading-[1.25] font-normal text-[#2B3D1F]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              Quà Mừng
                            </h2>
                          </ChateauScriptReveal>
                        </div>
                      </div>
                    </ChateauSoftFade>
                  )}
                </ChateauCascade>

                {/* Hộp quà tương tác có nhịp mời chạm nhẹ (tắt ngay sau lần chạm đầu) */}
                <div ref={giftInViewRef} className="relative z-20 mt-4 flex flex-col items-center">
                  <m.button
                    type="button"
                    onClick={handleGiftBoxTap}
                    aria-label="Mở hộp quà mừng cưới"
                    animate={
                      giftInView && !prefersReduced && !hasTappedGift && gift.stage !== "open"
                        ? {
                          scale: [1, 1.035, 1],
                          rotate: [0, -1.6, 1.6, 0],
                        }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={
                      giftInView && !prefersReduced && !hasTappedGift && gift.stage !== "open"
                        ? { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.25 }
                    }
                    className="group relative h-[196px] w-[196px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D502E]/40"
                  >
                    <img
                      src={asset("gift-box-closed.webp")}
                      alt="Hộp quà mừng đóng"
                      loading="eager"
                      decoding="sync"
                      className={cn(
                        "absolute inset-0 h-full w-full object-contain transition-all duration-300",
                        gift.stage === "open"
                          ? "scale-95 opacity-0"
                          : "scale-100 opacity-100 group-hover:scale-[1.03]",
                      )}
                    />
                    <img
                      src={asset("gift-box-open.webp")}
                      alt="Hộp quà mừng mở"
                      loading="eager"
                      decoding="sync"
                      className={cn(
                        "absolute inset-0 h-full w-full object-contain transition-all duration-300",
                        gift.stage === "open"
                          ? "scale-[1.05] opacity-100"
                          : "scale-95 opacity-0",
                      )}
                    />
                  </m.button>

                  <ChateauWordReveal
                    text="Chạm hộp quà để gửi chúc phúc"
                    active={giftInView}
                    delay={0.12}
                    className="mt-2 text-[12px] tracking-[0.06em] text-[#5C6B50]"
                    style={{ fontFamily: BODY_FONT }}
                  />
                </div>

                {/* 2 cụm trang trí rìa đối xứng sạch sẽ (không chồng 2 lớp hoa) */}
                <img
                  src={asset("map-floral-bl.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-0 left-[-4%] z-10 w-[34%] object-contain"
                />
                <img
                  src={asset("gift-urn-flowers.webp")}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  className="pointer-events-none absolute bottom-0 right-[-6%] z-10 w-[30%] object-contain"
                />
              </section>
            )}

            {/* ---------- SECTION 8: RSVP (KHÔNG TRÙNG ID #rsvp) ---------- */}
            {!hidden.has("rsvp") && (
              <section
                data-section="rsvp"
                className="relative overflow-hidden bg-[#2B3D1F] px-5 py-12"
                style={{
                  order: orderOf("rsvp"),
                  backgroundImage: `url(${asset("bg-velvet-forest.webp")})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <ChateauReveal className="relative rounded-[24px] bg-[#FAF7F0] px-5 py-7 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)]">
                  <div
                    className="pointer-events-none absolute inset-[10px] rounded-[18px] border border-[#C6B68E]"
                    aria-hidden="true"
                  />
                  <div className="relative z-10">
                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="flowery"
                      customTheme={RSVP_CUSTOM_THEME}
                      contained={contained}
                      inviteSlug={inviteSlug}
                      weddingSlug={weddingSlug}
                      invitationMode={invitationMode}
                      guestName={guestName}
                      initialStatus={initialStatus}
                      initialPlusOnes={initialPlusOnes}
                      initialDiet={initialDiet}
                      initialSongRequest={initialSongRequest}
                    />
                  </div>
                </ChateauReveal>
              </section>
            )}

            {/* ---------- SECTION 9: ALBUM ẢNH (TỐI ĐA 12 ẢNH) ---------- */}
            {!hidden.has("album") && galleryPhotos.length > 0 && (
              <section
                id="album"
                className="relative overflow-hidden pb-10 pt-12"
                style={{ order: orderOf("album") }}
              >
                <ChateauCascade className="px-5">
                  {(inView) => (
                    <>
                      <div className="text-center">
                        <ChateauScriptReveal active={inView}>
                          <h2
                            className="text-center text-[clamp(1.95rem,8.4vw,2.35rem)] leading-[1.3] font-normal text-[#2B3D1F]"
                            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                          >
                            Album Ảnh
                          </h2>
                        </ChateauScriptReveal>
                      </div>

                      <div
                        className={cn(
                          "mt-5 grid gap-3",
                          galleryPhotos.length === 1
                            ? "mx-auto max-w-[260px] grid-cols-1"
                            : "grid-cols-2",
                        )}
                      >
                        {galleryPhotos.slice(0, 12).map((photo, idx) => {
                          const remainingCount = galleryPhotos.length - 12;
                          const showMoreOverlay = idx === 11 && remainingCount > 0;
                          return (
                            <button
                              key={photo.id ?? `${photo.url}-${idx}`}
                              type="button"
                              onClick={() => setLightboxIdx(idx)}
                              className="relative block w-full cursor-pointer overflow-hidden rounded-2xl bg-[#EFE9DA] shadow-[0_6px_18px_-10px_rgba(43,61,31,0.22)] transition-transform active:scale-[0.98]"
                              aria-label={
                                showMoreOverlay
                                  ? `Xem thêm ${remainingCount} ảnh cưới`
                                  : `Xem ảnh cưới ${idx + 1} toàn màn hình`
                              }
                            >
                              <img
                                src={photo.url}
                                alt={photo.alt || `Ảnh cưới ${idx + 1}`}
                                loading="eager"
                                decoding="sync"
                                className={cn(
                                  "aspect-[3/4] w-full object-cover object-[50%_20%]",
                                  showMoreOverlay && "scale-105 blur-[3px]",
                                )}
                              />
                              {showMoreOverlay && (
                                <span
                                  className="absolute inset-0 flex items-center justify-center bg-[#1A2413]/52 text-[28px] font-semibold tracking-wide text-[#FAF7F0]"
                                  style={{ fontFamily: SERIF_FONT }}
                                >
                                  +{remainingCount}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </ChateauCascade>
              </section>
            )}

            {/* ---------- SECTION 10: ALBUM QR ĐỘC LẬP (KÉO THẢ & ẨN/HIỆN CHUẨN) ---------- */}
            {showAlbumQr && (
              <section
                id="albumQr"
                className="relative overflow-hidden px-5 py-10 text-center"
                style={{ order: orderOf("albumQr") }}
              >
                <ChateauReveal className="mx-auto w-full max-w-[310px] rounded-2xl border border-[#C8A86B] bg-[#FAF7F0] p-4 text-[#2B3D1F] shadow-sm">
                  <GuestAlbumQr
                    slug={data.weddingSlug}
                    accentColor="#3D502E"
                    textColor="#2B3D1F"
                    mutedColor="#5C6B50"
                  />
                </ChateauReveal>
              </section>
            )}

            {/* ---------- FOOTER: LỜI CẢM ƠN ---------- */}
            <footer
              id="closing"
              className="relative overflow-hidden bg-[#2B3D1F] px-5 pb-16 pt-12 text-center text-[#FAF7F0]"
              style={{
                order: 999,
                backgroundImage: `url(${asset("bg-velvet-forest.webp")})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {/* Lụa kem trái tan mềm vào nền nhung */}
              <img
                src={asset("closing-silk-drape.webp")}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="sync"
                className="pointer-events-none absolute left-0 top-0 z-0 h-auto w-[62%] object-contain object-left-top opacity-88"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to right, black 62%, transparent 98%), linear-gradient(to bottom, black 68%, transparent 98%)",
                  WebkitMaskComposite: "source-in",
                  maskImage:
                    "linear-gradient(to right, black 62%, transparent 98%), linear-gradient(to bottom, black 68%, transparent 98%)",
                  maskComposite: "intersect",
                }}
              />
              {/* Đài phun nước hoa hồng rìa dưới-phải khối Lời Cảm Ơn */}
              <img
                src={asset("closing-fountain-roses.webp")}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="sync"
                className="pointer-events-none absolute bottom-0 right-[-8%] z-10 w-[38%] object-contain"
              />

              <ChateauCascade className="relative z-20 mx-auto flex max-w-[360px] flex-col items-center">
                {(inView) => (
                  <ChateauSoftFade active={inView} scale={0.96} y={12} className="w-full flex justify-center">
                    <div className="relative aspect-[3/4] w-[96%]">
                      <img
                        src={asset("closing-plaque-ribbon.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="sync"
                        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-contain"
                      />
                      <div
                        className="absolute z-10 flex flex-col items-center justify-center overflow-hidden px-2.5 text-center"
                        style={{
                          top: "22%",
                          left: "22.3%",
                          width: "55.3%",
                          height: "42.5%",
                        }}
                      >
                        <ChateauScriptReveal active={inView} delay={0.12}>
                          <h2
                            className="text-[clamp(1.35rem,5.6vw,1.65rem)] leading-[1.22] font-normal text-[#2B3D1F]"
                            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                          >
                            Lời Cảm Ơn
                          </h2>
                        </ChateauScriptReveal>
                        <ChateauWordReveal
                          text={
                            data.ui.thankYouBody ||
                            `Cảm ơn sự yêu thương, hiện diện và lời chúc phúc mọi người dành cho ${data.couple.groomName} & ${data.couple.brideName}.`
                          }
                          active={inView}
                          delay={0.26}
                          className="mt-1.5 text-[10.5px] leading-[1.42] text-[#3B4830] break-words"
                          style={{ fontFamily: SERIF_FONT }}
                        />
                      </div>
                    </div>
                  </ChateauSoftFade>
                )}
              </ChateauCascade>
            </footer>
          </main>
        </ChateauInstantProvider>
      )}

      <GiftModal
        open={gift.isModalOpen}
        onClose={gift.handleCloseModal}
        gift={data.gift}
        plan={data.plan}
        coupleName={`${data.couple.groomName} & ${data.couple.brideName}`}
        guestName={guestName}
        tone="flowery"
        wishAnchorId="rsvp"
      />

      <TemplateLightboxModal
        photos={galleryPhotos}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(nextIdx) => setLightboxIdx(nextIdx)}
      />
    </div>
  );
}
