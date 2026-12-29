"use client";

import * as React from "react";
import { Calendar, Check, Clock, GitCommitHorizontal, MapPin } from "lucide-react";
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
import { playInteractionSfx } from "@/lib/sfx";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
  resolveEventIso,
} from "@/lib/utils";
import type { TemplatePhotoItem, WeddingStoryMilestone } from "@/lib/wedding-types";
import {
  ChateauCascade,
  ChateauLineExpand,
  ChateauSoftFade,
  ChateauWordReveal,
} from "../chateau-jardin-ivory/ChateauEditorialMotion";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import {
  InkSweepReveal,
  StorybookRingPop,
  StorybookRise,
  StorybookSideSlide,
} from "../shared/StorybookMotion";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import {
  buildMonthCalendarCells,
  createSectionOrderLookup,
  resolveDressColors,
  resolveTimeline,
  splitParentNames,
} from "../shared/template-utils";
import { padCountdownUnit, useWeddingCountdown } from "../shared/useCountdown";
import type { WeddingTemplateProps } from "../types";
import { DevCover } from "./DevCover";

/* ============================================================
   wedding.init (wedding-init) — STANDARD EDITION
   Dark Luxury Hardware Keynote × Dev Editorial (Real Photos)
   ============================================================ */

const ASSET_BASE = "/templates/wedding-init";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT =
  'var(--font-playfair), "Playfair Display", Georgia, serif';
const SCRIPT_FONT =
  'var(--font-pinyon-script), "Pinyon Script", "Playfair Display", cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';
const MONO_FONT = 'var(--font-ibm-mono), "IBM Plex Mono", ui-monospace, monospace';

const BG_OBSIDIAN = "#0D1117";
const TEXT_PRIMARY = "#F0F2F5";
const GOLD = "#D4B475";

const DEFAULT_DRESS = ["#0D1117", "#F0F2F5", "#D4B475"] as const;

const DEFAULT_TIMELINE = [
  { time: "17:30", label: "Check-in & Cà phê chào mừng" },
  { time: "18:30", label: "Nghi thức phát hành v1.0.0" },
  { time: "19:00", label: "Khai tiệc & Nâng ly chung vui" },
  { time: "20:15", label: "Giao lưu cùng đồng nghiệp & bạn bè" },
  { time: "21:15", label: "Kết tiệc trong niềm vui trọn vẹn" },
] as const;

const DEFAULT_STORY: WeddingStoryMilestone[] = [
  {
    year: "2021",
    title: "Khởi tạo nhánh đầu tiên",
    content:
      "Lần đầu bắt chuyện bên góc pantry công ty lúc đang chờ máy cà phê, tưởng chỉ nói vài câu xả stress mà hóa ra kéo dài cả một buổi chiều.",
  },
  {
    year: "2023",
    title: "Vượt qua mọi bài kiểm thử",
    content:
      "Cùng nhau đi qua những mùa chạy deadline khuya, những chuyến du lịch xa và vô số lần góp ý thẳng thắn nhưng luôn tôn trọng lẫn nhau.",
  },
  {
    year: "2026",
    title: "Chính thức triển khai trọn đời",
    content:
      "Quyết định gộp chung một nhánh duy nhất — rất mong hội anh chị em đồng nghiệp và bạn thân cùng tới chứng kiến ngày ra mắt bản chính thức.",
  },
];

const BODY_PRELOAD_ASSETS = [
  "hero-keycap-rings.webp",
  "story-desk-still-life.webp",
  "gift-release-box-closed.webp",
  "gift-release-box-open.webp",
  "closing-wafer-rings.webp",
] as const;

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const COMMIT_HASHES = ["a1b9f02", "c7e4d18", "v1.0.0"] as const;

const DEV_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: true,
  wrap: "bg-transparent py-0",
  eyebrow: "text-[#D4B475]",
  heading: "text-[#F0F2F5]",
  subtext: "text-[#8B949E]",
  card: "rounded-[12px] border border-[#30363D] bg-[#0D1117]/90 shadow-none",
  input:
    "rounded-[8px] border border-[#30363D] bg-[#161B22] text-[#F0F2F5] placeholder:text-[#6E7681] focus:border-[#D4B475]",
  primaryBtn:
    "rounded-[8px] border border-[#D4B475] bg-[#D4B475] text-[#0D1117] hover:bg-[#DEC288]",
  outlineBtn:
    "rounded-[8px] border border-[#30363D] bg-[#161B22] text-[#F0F2F5] hover:border-[#D4B475]",
  alert: "rounded-[8px] border border-[#3FB950]/40 bg-[#3FB950]/10 text-[#3FB950]",
  badge: "border border-[#3FB950]/40 bg-[#3FB950]/12 text-[#3FB950]",
  optionBg: "#161B22",
  optionColor: "#F0F2F5",
};

/** SafeImg catches BOTH post-hydration errors AND pre-hydration SSR 404s on WebKit without synchronous setState in useEffect. */
function SafeImg({
  src,
  alt,
  className,
  style,
  loading = "lazy",
  decoding = "async",
  onBroken,
}: {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: "eager" | "lazy";
  decoding?: "async" | "sync" | "auto";
  onBroken: () => void;
}) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const onBrokenRef = React.useRef(onBroken);

  React.useEffect(() => {
    onBrokenRef.current = onBroken;
  }, [onBroken]);

  React.useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) {
      onBrokenRef.current();
    }
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={className}
      style={style}
      onError={() => onBrokenRef.current()}
    />
  );
}

function DevCountdownDigits({ targetIso }: { targetIso: string }) {
  const countdown = useWeddingCountdown(targetIso);
  if (!countdown || countdown.finished) {
    return (
      <p
        className="py-2 text-center text-[11.5px] text-[#8B949E]"
        style={{ fontFamily: MONO_FONT }}
      >
        {countdown?.finished ? "Hôm nay là ngày trọng đại" : "Đang cập nhật thời gian"}
      </p>
    );
  }
  const items = [
    { label: "NGÀY", value: padCountdownUnit(countdown.days) },
    { label: "GIỜ", value: padCountdownUnit(countdown.hours) },
    { label: "PHÚT", value: padCountdownUnit(countdown.minutes) },
    { label: "GIÂY", value: padCountdownUnit(countdown.seconds) },
  ];

  return (
    <div className="grid grid-cols-4 gap-2" aria-label="Đếm ngược ngày cưới">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[10px] border border-[#262C36] bg-[#0D1117]/90 px-2 py-2.5 text-center"
        >
          <p
            className="text-[21px] leading-none font-semibold text-[#D4B475] tabular-nums"
            style={{ fontFamily: MONO_FONT }}
          >
            {item.value}
          </p>
          <p
            className="mt-1.5 text-[9.5px] font-medium tracking-[0.12em] text-[#8B949E]"
            style={{ fontFamily: MONO_FONT }}
          >
            {item.label}
          </p>
        </div>
      ))}
    </div>
  );
}

function SectionHeading({
  fileTag,
  title,
  active,
}: {
  fileTag: string;
  title: string;
  active: boolean;
}) {
  return (
    <div className="mb-5 flex flex-col items-center text-center">
      <ChateauSoftFade active={active} delay={0}>
        <span
          className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#30363D] bg-[#161B22] px-3 py-1 text-[10px] font-medium tracking-[0.1em] text-[#D4B475]"
          style={{ fontFamily: MONO_FONT }}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#D4B475]/80"
          />
          {fileTag}
        </span>
      </ChateauSoftFade>
      <InkSweepReveal active={active} delay={0.08} duration={0.78}>
        <h2
          className="text-[28px] leading-[1.2] font-semibold tracking-[-0.01em] text-[#F0F2F5]"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          {title}
        </h2>
      </InkSweepReveal>
      <ChateauLineExpand
        active={active}
        delay={0.22}
        className="mt-3 h-[1px] w-16 bg-gradient-to-r from-transparent via-[#D4B475]/80 to-transparent"
      />
    </div>
  );
}

function WindowHeader({
  label,
  right,
}: {
  label: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#262C36] bg-[#0D1117]/80 px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-[#30363D]" />
          <span className="h-2 w-2 rounded-full bg-[#30363D]" />
          <span className="h-2 w-2 rounded-full bg-[#30363D]" />
        </div>
        <span
          className="truncate text-[10.5px] tracking-[0.04em] text-[#8B949E]"
          style={{ fontFamily: MONO_FONT }}
        >
          {label}
        </span>
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

function FamilyCard({
  roleLabel,
  parentLine1,
  parentLine2,
  fullName,
}: {
  roleLabel: string;
  parentLine1: string;
  parentLine2: string;
  fullName: string;
}) {
  return (
    <div className="flex flex-col rounded-[12px] border border-[#262C36] bg-[#161B22] p-4 text-center">
      <p
        className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#D4B475]"
        style={{ fontFamily: MONO_FONT }}
      >
        {roleLabel}
      </p>
      <div className="my-2.5 h-px w-full bg-[#262C36]" />
      <div
        className="min-h-[42px] space-y-0.5 text-[12px] leading-[1.45] text-[#C9D1D9]"
        style={{ fontFamily: BODY_FONT }}
      >
        {parentLine1 ? <p>{parentLine1}</p> : null}
        {parentLine2 ? <p>{parentLine2}</p> : null}
      </div>
      <p
        className="mt-3 text-[16px] leading-[1.3] font-semibold text-[#F0F2F5]"
        style={{ fontFamily: DISPLAY_FONT }}
      >
        {fullName}
      </p>
    </div>
  );
}

/** Smoothly builds a deterministic subtle contribution intensity grid (4 shades of slate + 1 glowing wedding day cell). */
function getContribShade(dayNum: number, weddingDay: number): string {
  if (dayNum === weddingDay) {
    return GOLD;
  }
  const score = (dayNum * 17 + 7) % 11;
  if (score <= 2) return "#161B22";
  if (score <= 5) return "#1F2630";
  if (score <= 8) return "#2A3342";
  return "#394558";
}

export default function WeddingInitTemplate({
  data,
  mode,
  contained = false,
  isOpened: parentIsOpened,
  onOpenedChange,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  guestName,
  initialStatus = "pending",
  initialPlusOnes = 0,
  initialDiet = "meat",
  initialSongRequest = "",
  initialRideNeeded = false,
}: WeddingTemplateProps) {
  const prefersReduced = useReducedMotion();
  const experience = useInvitationExperience();
  const experienceRef = React.useRef(experience);

  React.useEffect(() => {
    experienceRef.current = experience;
  }, [experience]);

  const [coverOpening, setCoverOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(() => Boolean(parentIsOpened));
  const [lockedHeroHeight, setLockedHeroHeight] = React.useState<number | null>(
    null,
  );
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);
  const [failedUrls, setFailedUrls] = React.useState<Set<string>>(() => new Set());

  const markUrlBroken = React.useCallback((url: string) => {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const settleTimerRef = React.useRef<number | null>(null);
  const blockScrollTimersRef = React.useRef<number[]>([]);
  const coverOpeningRef = React.useRef(false);
  const onOpenedChangeRef = React.useRef(onOpenedChange);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  // Measure and lock #hero height ONCE on mount (prevents Safari/Messenger URL bar jumps)
  React.useLayoutEffect(() => {
    const measure = () => {
      if (contained && rootRef.current?.parentElement) {
        const parentH = Math.round(
          rootRef.current.parentElement.getBoundingClientRect().height,
        );
        if (parentH >= 200) {
          setLockedHeroHeight(Math.max(480, Math.min(840, parentH)));
          return;
        }
      }
      const winH = Math.round(window.innerHeight || 780);
      setLockedHeroHeight(Math.max(600, Math.min(840, winH)));
    };
    measure();
  }, [contained]);

  // Sync if parent explicitly opens invitation (e.g. demo controls)
  React.useEffect(() => {
    if (parentIsOpened && !coverGone && !coverOpeningRef.current) {
      coverOpeningRef.current = true;
      setCoverOpening(true);
      setCoverGone(true);
    }
  }, [parentIsOpened, coverGone]);

  // Preload body WebPs as soon as cover starts opening
  React.useEffect(() => {
    if (!coverOpening) return;
    BODY_PRELOAD_ASSETS.forEach((name) => {
      const img = new Image();
      img.src = asset(name);
    });
  }, [coverOpening]);

  // Cleanup settle & auto-scroll block timers
  React.useEffect(() => {
    const st = settleTimerRef;
    const bt = blockScrollTimersRef;
    return () => {
      if (st.current) window.clearTimeout(st.current);
      bt.current.forEach((id) => window.clearTimeout(id));
      bt.current = [];
    };
  }, []);

  const handleStartOpen = React.useCallback(() => {
    if (coverOpeningRef.current || coverGone) return;
    coverOpeningRef.current = true;
    setCoverOpening(true);
    onOpenedChangeRef.current?.(true);

    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch {}

    experienceRef.current?.stopAutoScroll(false);
    [80, 260, 620].forEach((ms) => {
      blockScrollTimersRef.current.push(
        window.setTimeout(() => {
          experienceRef.current?.stopAutoScroll(false);
        }, ms),
      );
    });
  }, [coverGone]);

  // Listen for external open-envelope trigger from Preview navbar
  React.useEffect(() => {
    const onExternal = () => handleStartOpen();
    window.addEventListener("inviwedd:open-envelope", onExternal);
    return () => window.removeEventListener("inviwedd:open-envelope", onExternal);
  }, [handleStartOpen]);

  const handleCoverComplete = React.useCallback((stageHeightPx?: number) => {
    if (stageHeightPx && stageHeightPx >= 480) {
      setLockedHeroHeight(Math.min(840, Math.round(stageHeightPx)));
    }
    setCoverGone(true);
    if (!contained) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    experienceRef.current?.stopAutoScroll(false);

    // Hold scrollY = 0 for exactly 500ms before triggering auto-scroll
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      try {
        window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
      } catch {}
    }, 500);
  }, [contained]);

  const isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730;

  // Derived wedding data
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
  const eventIso = resolveEventIso(nearestEvent?.startsAt ?? data.date);
  const dateParts = formatWeddingDateParts(eventIso);
  const lunarClean = formatLunarDateClean(nearestEvent?.lunarDate ?? "");

  const targetDate = React.useMemo(() => new Date(eventIso), [eventIso]);
  const calYear = Number.isNaN(targetDate.getTime())
    ? 2027
    : targetDate.getFullYear();
  const calMonth0 = Number.isNaN(targetDate.getTime())
    ? 2
    : targetDate.getMonth();
  const calDay = Number.isNaN(targetDate.getTime()) ? 20 : targetDate.getDate();
  const calendarCells = React.useMemo(
    () => buildMonthCalendarCells(calYear, calMonth0, true),
    [calYear, calMonth0],
  );

  const groomParents = React.useMemo(
    () => splitParentNames(data.couple?.groomParents),
    [data.couple?.groomParents],
  );
  const brideParents = React.useMemo(
    () => splitParentNames(data.couple?.brideParents),
    [data.couple?.brideParents],
  );
  const isBrideFirst = data.hostFirst === "bride";

  const groomShort = data.couple?.groomName || "Đức Anh";
  const brideShort = data.couple?.brideName || "Thanh Thảo";
  const groomFull = data.couple?.groomFullName || groomShort;
  const brideFull = data.couple?.brideFullName || brideShort;
  const coupleDisplay = `${groomShort} & ${brideShort}`;

  const versionTag = `v1.0.${String(calYear).slice(-2)}`;

  const galleryPhotos: TemplatePhotoItem[] = React.useMemo(
    () => (data.photos?.gallery ?? []).filter((p) => Boolean(p?.url)),
    [data.photos?.gallery],
  );
  const heroPhotoUrl = data.photos?.heroUrl || galleryPhotos[0]?.url || "";
  const hasVisibleHeroPhoto =
    Boolean(heroPhotoUrl) && !failedUrls.has(heroPhotoUrl);

  const dressColors = React.useMemo(
    () => resolveDressColors(data, DEFAULT_DRESS, 3),
    [data],
  );
  const timelineItems = React.useMemo(
    () => resolveTimeline(data, DEFAULT_TIMELINE).slice(0, 6),
    [data],
  );
  const storyItems: WeddingStoryMilestone[] = React.useMemo(() => {
    const raw = (data.story ?? []).filter(
      (item) => item && (item.title || item.content),
    );
    return raw.length > 0 ? raw : DEFAULT_STORY;
  }, [data.story]);

  const showAlbumGrid = galleryPhotos.slice(0, 8);
  const extraPhotoCount = Math.max(0, galleryPhotos.length - 8);

  const gift = useGiftBoxInteraction({ sfxType: "vintage-kraft-gift" });

  const handleOpenAlbumPhoto = React.useCallback((index: number) => {
    playInteractionSfx("polaroid-flip");
    setLightboxIdx(index);
  }, []);

  const thankYouCopy =
    data.ui?.thankYouBody?.trim() ||
    "Sự hiện diện và lời chúc phúc của anh chị em đồng nghiệp, bạn bè là cột mốc đẹp nhất trong hành trình mới của chúng mình.";

  const heroHeightStyle: React.CSSProperties =
    lockedHeroHeight !== null
      ? { height: `${lockedHeroHeight}px` }
      : { minHeight: "100svh" };

  return (
    <div
      ref={rootRef}
      data-template-id="wedding-init"
      className={cn(
        "relative mx-auto flex w-full max-w-[460px] flex-col overflow-x-clip text-[#F0F2F5]",
        !coverGone && (contained ? "h-full overflow-hidden" : "h-screen-dvh max-h-full overflow-hidden"),
      )}
      style={{
        backgroundColor: BG_OBSIDIAN,
        color: TEXT_PRIMARY,
        fontFamily: BODY_FONT,
        backgroundImage: [
          "radial-gradient(65% 32% at 50% 0%, rgba(212, 180, 117, 0.10), rgba(13, 17, 23, 0) 72%)",
          "radial-gradient(circle, rgba(240, 242, 245, 0.045) 1px, transparent 1px)",
        ].join(", "),
        backgroundSize: "100% 100%, 24px 24px",
      }}
    >
      {/* Floating Music Button (hidden when disableAudio or hidden section) */}
      <LiveMusicFloatingButton
        src={data.music?.src}
        visible={!hidden.has("music")}
        tone="obsidian"
      />

      {/* Cover Overlay */}
      {!coverGone ? (
        <DevCover
          guestName={guestName}
          eyebrow="Thiệp mời tham dự lễ cưới"
          groomName={groomShort}
          brideName={brideShort}
          groomSideLabel="Nhà Trai"
          brideSideLabel="Nhà Gái"
          versionTag={versionTag}
          contained={contained}
          isCompact={isCompactHero}
          lockedHeight={lockedHeroHeight}
          opening={coverOpening}
          onStartOpen={handleStartOpen}
          onComplete={handleCoverComplete}
        />
      ) : null}

      {/* ============================================================
          (1) HERO — Locked static height (0px jump on Safari URL bar)
          ============================================================ */}
      <section
        id="hero"
        data-section="hero"
        className={cn(
          "relative flex w-full shrink-0 flex-col items-center justify-between overflow-hidden px-5 text-center",
          isCompactHero ? "py-5" : "py-7",
        )}
        style={{
          ...heroHeightStyle,
          order: -1,
          backgroundColor: BG_OBSIDIAN,
          backgroundImage: [
            "radial-gradient(75% 42% at 50% 8%, rgba(212, 180, 117, 0.14), rgba(13, 17, 23, 0) 72%)",
            "radial-gradient(circle, rgba(240, 242, 245, 0.05) 1px, transparent 1px)",
          ].join(", "),
          backgroundSize: "100% 100%, 24px 24px",
        }}
      >
        {/* Top subtle status row */}
        <div
          className="flex w-full items-center justify-between gap-2 text-[10px]"
          style={{ fontFamily: MONO_FONT }}
        >
          <span className="flex items-center gap-1.5 tracking-[0.1em] text-[#8B949E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3FB950]" />
            {versionTag} · released
          </span>
          <span className="tracking-[0.12em] uppercase text-[#D4B475]">
            {dateParts.dotDate}
          </span>
        </div>

        {/* Center Identity + Framed Photo */}
        <div className="my-auto flex w-full flex-col items-center">
          <p
            className="text-[10.5px] font-medium tracking-[0.18em] uppercase text-[#8B949E]"
            style={{ fontFamily: BODY_FONT }}
          >
            Thiệp mời tham dự lễ cưới
          </p>

          {/* 3-line Vietnamese couple names */}
          <div className={cn("mt-2.5 flex flex-col items-center", isCompactHero ? "gap-0" : "gap-0.5")}>
            <h1
              className={cn(
                "font-semibold tracking-[-0.01em] text-[#F0F2F5]",
                isCompactHero ? "text-[31px] leading-[1.16]" : "text-[36px] leading-[1.16]",
              )}
              style={{ fontFamily: DISPLAY_FONT }}
            >
              {groomShort}
            </h1>
            <span
              className="block font-normal text-[#D4B475]"
              style={{
                fontFamily: SCRIPT_FONT,
                fontSynthesis: "none",
                fontSize: isCompactHero ? "33px" : "40px",
                lineHeight: 0.96,
              }}
            >
              &amp;
            </span>
            <p
              className={cn(
                "font-semibold tracking-[-0.01em] text-[#F0F2F5]",
                isCompactHero ? "text-[31px] leading-[1.16]" : "text-[36px] leading-[1.16]",
              )}
              style={{ fontFamily: DISPLAY_FONT }}
            >
              {brideShort}
            </p>
          </div>

          {/* Keynote Hero Visual Card */}
          <div
            className={cn(
              "relative w-full max-w-[336px] overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22] shadow-[0_22px_54px_rgba(0,0,0,0.55)]",
              isCompactHero ? "mt-3.5" : "mt-5",
            )}
          >
            <WindowHeader
              label={hasVisibleHeroPhoto ? "portrait.raw" : "wedding.init"}
              right={
                <span
                  className="text-[9.5px] text-[#3FB950]"
                  style={{ fontFamily: MONO_FONT }}
                >
                  ● live
                </span>
              }
            />
            {hasVisibleHeroPhoto ? (
              <div
                className={cn(
                  "relative w-full overflow-hidden bg-[#12161D]",
                  isCompactHero ? "aspect-[4/3.6]" : "aspect-[4/4.2]",
                )}
              >
                <SafeImg
                  src={heroPhotoUrl}
                  alt={coupleDisplay}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                  onBroken={() => markUrlBroken(heroPhotoUrl)}
                />
                {/* Subtle inner edge & bottom transition so bright studio photos blend smoothly into obsidian chrome without altering skin/dress tones */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(13,17,23,0) 76%, rgba(13,17,23,0.34) 100%)",
                  }}
                />
                {/* Tiny corner inset of iconic macro keycap rings */}
                <div className="pointer-events-none absolute right-2.5 bottom-2.5 h-[54px] w-[72px] overflow-hidden rounded-[6px] border border-[#D4B475]/55 bg-[#0D1117]/90 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
                  <img
                    src={asset("hero-keycap-rings.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#12161D]">
                <img
                  src={asset("hero-keycap-rings.webp")}
                  alt="Nhẫn cưới trên phím macro đen nhám"
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Date Bar */}
        <div className="flex w-full flex-col items-center gap-1 pt-2">
          <div className="flex items-center gap-2.5 text-[12px] text-[#F0F2F5]">
            <span className="h-px w-6 bg-[#D4B475]/50" />
            <span
              className="font-medium tracking-[0.06em]"
              style={{ fontFamily: MONO_FONT }}
            >
              {dateParts.time} · {dateParts.weekday} · {dateParts.day}.{dateParts.month}.{dateParts.year}
            </span>
            <span className="h-px w-6 bg-[#D4B475]/50" />
          </div>
          {lunarClean ? (
            <p
              className="text-[11px] text-[#8B949E]"
              style={{ fontFamily: BODY_FONT }}
            >
              (Nhằm ngày {lunarClean})
            </p>
          ) : null}
        </div>
      </section>

      {/* Mount body strictly AFTER cover finishes to prevent WebKit IO opacity:0 bug */}
      {coverGone ? (
        <main className="flex w-full flex-col">
          {/* ============================================================
              (2) FAMILY — maintainers.json
              ============================================================ */}
          {!hidden.has("family") ? (
            <section
              id="family"
              data-section="family"
              className="px-5 py-11"
              style={{ order: orderOf("family") }}
            >
              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="maintainers.json"
                      title="Thông Tin Gia Đình"
                      active={active}
                    />
                    <StorybookRise active={active} delay={0.12}>
                      <div className="grid grid-cols-2 gap-3">
                        {isBrideFirst ? (
                          <>
                            <FamilyCard
                              roleLabel="Nhà Gái"
                              parentLine1={brideParents[0] ?? ""}
                              parentLine2={brideParents[1] ?? ""}
                              fullName={brideFull}
                            />
                            <FamilyCard
                              roleLabel="Nhà Trai"
                              parentLine1={groomParents[0] ?? ""}
                              parentLine2={groomParents[1] ?? ""}
                              fullName={groomFull}
                            />
                          </>
                        ) : (
                          <>
                            <FamilyCard
                              roleLabel="Nhà Trai"
                              parentLine1={groomParents[0] ?? ""}
                              parentLine2={groomParents[1] ?? ""}
                              fullName={groomFull}
                            />
                            <FamilyCard
                              roleLabel="Nhà Gái"
                              parentLine1={brideParents[0] ?? ""}
                              parentLine2={brideParents[1] ?? ""}
                              fullName={brideFull}
                            />
                          </>
                        )}
                      </div>
                    </StorybookRise>
                    {data.quote ? (
                      <div className="mt-5 rounded-[12px] border border-[#262C36] bg-[#161B22]/75 px-4 py-3.5 text-center">
                        <ChateauWordReveal
                          active={active}
                          delay={0.22}
                          text={`“${data.quote}”`}
                          className="text-[13.5px] leading-[1.7] italic text-[#C9D1D9]"
                          style={{ fontFamily: DISPLAY_FONT }}
                        />
                      </div>
                    ) : null}
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (3) MAP & EVENTS — hide Directions if empty
              ============================================================ */}
          {!hidden.has("map") && visibleEvents.length > 0 ? (
            <section
              id="map"
              data-section="map"
              className="px-5 py-11"
              style={{ order: orderOf("map") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="location.config"
                      title="Địa Điểm Tổ Chức"
                      active={active}
                    />

                    {/* Events list */}
                    <div className="space-y-3">
                      {visibleEvents.map((ev, idx) => {
                        const evIso = resolveEventIso(ev.startsAt);
                        const evParts = formatWeddingDateParts(evIso);
                        const evLunar = formatLunarDateClean(ev.lunarDate ?? "");
                        const dirUrl = getEventDirectionsUrl(ev);

                        return (
                          <StorybookSideSlide
                            key={ev.id || idx}
                            active={active}
                            delay={0.16 + idx * 0.08}
                            from={idx % 2 === 0 ? "left" : "right"}
                          >
                            <div className="overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                              <WindowHeader
                                label={ev.title || "Lễ cưới"}
                                right={
                                  <span
                                    className="text-[10px] font-medium text-[#D4B475]"
                                    style={{ fontFamily: MONO_FONT }}
                                  >
                                    {evParts.time}
                                  </span>
                                }
                              />
                              <div className="space-y-2.5 p-4 text-left">
                                <div className="flex items-start gap-2.5">
                                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B475]" />
                                  <div className="text-[13px] leading-[1.5] text-[#F0F2F5]">
                                    <span className="font-medium">
                                      {evParts.weekday}, {evParts.day}/{evParts.month}/{evParts.year}
                                    </span>
                                    {evLunar ? (
                                      <p className="text-[11.5px] text-[#8B949E]">
                                        Nhằm {evLunar}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>

                                {(ev.venueName || ev.venueAddress) ? (
                                  <div className="flex items-start gap-2.5">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B475]" />
                                    <div className="text-[13px] leading-[1.5]">
                                      {ev.venueName ? (
                                        <p className="font-medium text-[#F0F2F5]">
                                          {ev.venueName}
                                        </p>
                                      ) : null}
                                      {ev.venueAddress ? (
                                        <p className="text-[12px] text-[#8B949E]">
                                          {ev.venueAddress}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>
                                ) : null}

                                {dirUrl ? (
                                  <div className="pt-1.5">
                                    <a
                                      href={dirUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[38px] items-center gap-2 rounded-[8px] border border-[#D4B475]/60 bg-[#D4B475]/10 px-3.5 py-1.5 text-[12px] font-medium text-[#D4B475] transition-colors hover:bg-[#D4B475] hover:text-[#0D1117]"
                                      style={{ fontFamily: BODY_FONT }}
                                    >
                                      <MapPin className="h-3.5 w-3.5" />
                                      Chỉ đường Google Maps
                                    </a>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </StorybookSideSlide>
                        );
                      })}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (4) STORY — git log --graph + story-desk-still-life.webp
              ============================================================ */}
          {!hidden.has("story") && data.plan !== "free" ? (
            <section
              id="story"
              data-section="story"
              className="px-5 py-11"
              style={{ order: orderOf("story") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="git log --graph"
                      title="Chuyện Chúng Mình"
                      active={active}
                    />

                    {/* Editorial sunlit morning desk still-life */}
                    <StorybookRise active={active} delay={0.08}>
                      <div className="mb-5 overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                        <div className="aspect-[4/3] w-full overflow-hidden">
                          <img
                            src={asset("story-desk-still-life.webp")}
                            alt="Góc bàn làm việc buổi sáng cùng nhẫn cưới và ly cà phê"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    </StorybookRise>

                    {/* Commit Timeline */}
                    <div className="relative pl-6">
                      <div
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-[9px] w-px bg-gradient-to-b from-[#D4B475] via-[#30363D] to-[#3FB950]"
                      />
                      <div className="space-y-4">
                        {storyItems.map((item, idx) => {
                          const hasPhoto =
                            Boolean(item.imageUrl) && !failedUrls.has(item.imageUrl!);
                          const hash =
                            COMMIT_HASHES[idx] ?? `c0${idx + 1}a${idx + 4}`;
                          const isLatest = idx === storyItems.length - 1;

                          return (
                            <StorybookRise
                              key={`${item.year}-${idx}`}
                              active={active}
                              delay={0.14 + idx * 0.09}
                            >
                              <div className="relative">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "absolute top-4 -left-[22px] flex h-[15px] w-[15px] items-center justify-center rounded-full border-2 bg-[#0D1117]",
                                    isLatest
                                      ? "border-[#3FB950]"
                                      : "border-[#D4B475]",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full",
                                      isLatest ? "bg-[#3FB950]" : "bg-[#D4B475]",
                                    )}
                                  />
                                </span>
                                <div className="overflow-hidden rounded-[12px] border border-[#262C36] bg-[#161B22]">
                                  <div className="flex items-center justify-between border-b border-[#262C36] bg-[#0D1117]/60 px-3.5 py-2">
                                    <span
                                      className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#D4B475]"
                                      style={{ fontFamily: MONO_FONT }}
                                    >
                                      <GitCommitHorizontal className="h-3.5 w-3.5" />
                                      {hash}
                                    </span>
                                    <span
                                      className="text-[10.5px] text-[#8B949E]"
                                      style={{ fontFamily: MONO_FONT }}
                                    >
                                      {item.year}
                                    </span>
                                  </div>
                                  <div className="space-y-2 p-3.5">
                                    {hasPhoto ? (
                                      <div className="aspect-[16/10] w-full overflow-hidden rounded-[8px] border border-[#262C36]">
                                        <SafeImg
                                          src={item.imageUrl!}
                                          alt={item.title || "Kỷ niệm"}
                                          className="h-full w-full object-cover"
                                          onBroken={() => markUrlBroken(item.imageUrl!)}
                                        />
                                      </div>
                                    ) : null}
                                    <h3
                                      className="text-[17px] leading-[1.3] font-semibold text-[#F0F2F5]"
                                      style={{ fontFamily: DISPLAY_FONT }}
                                    >
                                      {item.title}
                                    </h3>
                                    {item.content ? (
                                      <p
                                        className="text-[12.5px] leading-[1.65] text-[#C9D1D9]"
                                        style={{ fontFamily: BODY_FONT }}
                                      >
                                        {item.content}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            </StorybookRise>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (5) DRESS CODE & TIMELINE — dresscode.css
              ============================================================ */}
          {!hidden.has("dresscode") ? (
            <section
              id="dresscode"
              data-section="dresscode"
              className="px-5 py-11"
              style={{ order: orderOf("dresscode") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="dresscode.css"
                      title={data.hideDressCode ? "Lịch Trình" : "Trang Phục & Lịch Trình"}
                      active={active}
                    />

                    {/* Dress Code CSS Block */}
                    {!data.hideDressCode ? (
                      <StorybookRise active={active} delay={0.1}>
                        <div className="mb-4 overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                          <WindowHeader label="dresscode.css" />
                          <div
                            className="space-y-2.5 p-4 text-[12px]"
                            style={{ fontFamily: MONO_FONT }}
                          >
                            <p className="text-[#8B949E]">
                              <span className="text-[#D4B475]">:root</span> {"{"}
                            </p>
                            {dressColors.map((hex, idx) => (
                              <div
                                key={`${hex}-${idx}`}
                                className="flex items-center justify-between gap-3 pl-3"
                              >
                                <div className="flex items-center gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="h-5 w-5 shrink-0 rounded-full border border-[#F0F2F5]/30 shadow-inner"
                                    style={{ backgroundColor: hex }}
                                  />
                                  <span className="text-[#C9D1D9]">
                                    --guest-{idx + 1}:
                                  </span>
                                </div>
                                <span className="uppercase text-[#F0F2F5]">
                                  {hex};
                                </span>
                              </div>
                            ))}
                            <p className="text-[#8B949E]">{"}"}</p>
                          </div>
                        </div>
                      </StorybookRise>
                    ) : null}

                    {/* Timeline Block (max 6 slots) */}
                    {timelineItems.length > 0 ? (
                      <StorybookRise active={active} delay={0.18}>
                        <div className="overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                          <WindowHeader label="schedule.yaml" />
                          <div className="divide-y divide-[#262C36] px-4 py-1">
                            {timelineItems.map((slot, idx) => (
                              <div
                                key={`${slot.time}-${idx}`}
                                className="flex items-center gap-3.5 py-3"
                              >
                                <span
                                  className="inline-flex min-w-[54px] shrink-0 items-center gap-1 text-[12px] font-medium text-[#D4B475] tabular-nums"
                                  style={{ fontFamily: MONO_FONT }}
                                >
                                  <Clock className="h-3 w-3 shrink-0 opacity-80" />
                                  {slot.time}
                                </span>
                                <span
                                  className="text-[13px] leading-[1.45] text-[#F0F2F5]"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {slot.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </StorybookRise>
                    ) : null}
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (6) CALENDAR — Contribution Heatmap + Month Grid + Countdown
              ============================================================ */}
          {!hidden.has("calendar") ? (
            <section
              id="calendar"
              data-section="calendar"
              className="px-5 py-11"
              style={{ order: orderOf("calendar") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="release-date"
                      title="Đếm Ngược Ngày Vui"
                      active={active}
                    />

                    <StorybookRise active={active} delay={0.1}>
                      <div className="overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                        <WindowHeader
                          label={`Tháng ${String(calMonth0 + 1).padStart(2, "0")} / ${calYear}`}
                          right={
                            <span
                              className="inline-flex items-center gap-1 text-[10px] text-[#D4B475]"
                              style={{ fontFamily: MONO_FONT }}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-[#D4B475]" />
                              D-Day: {String(calDay).padStart(2, "0")}
                            </span>
                          }
                        />

                        <div className="space-y-4 p-4">
                          {/* Month Contribution Calendar */}
                          <div>
                            <div
                              className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-[#8B949E]"
                              style={{ fontFamily: MONO_FONT }}
                            >
                              {WEEKDAY_LABELS.map((wd) => (
                                <span key={wd}>{wd}</span>
                              ))}
                            </div>
                            <div className="grid grid-cols-7 gap-1.5">
                              {calendarCells.map((cell, idx) => {
                                if (!cell) {
                                  return <div key={`empty-${idx}`} className="aspect-square" />;
                                }
                                const isWeddingDay = cell === calDay;
                                const cellBg = getContribShade(cell, calDay);

                                return (
                                  <div
                                    key={`day-${cell}`}
                                    className="relative flex aspect-square items-center justify-center rounded-[5px] border"
                                    style={{
                                      backgroundColor: cellBg,
                                      borderColor: isWeddingDay
                                        ? GOLD
                                        : "rgba(48, 54, 61, 0.7)",
                                      boxShadow: isWeddingDay
                                        ? "0 0 18px rgba(212, 180, 117, 0.45)"
                                        : undefined,
                                    }}
                                  >
                                    {isWeddingDay ? (
                                      <StorybookRingPop active={active} delay={0.3}>
                                        <span
                                          className="text-[12px] font-bold text-[#0D1117]"
                                          style={{ fontFamily: MONO_FONT }}
                                        >
                                          {cell}
                                        </span>
                                      </StorybookRingPop>
                                    ) : (
                                      <span
                                        className="text-[11px] text-[#C9D1D9]"
                                        style={{ fontFamily: MONO_FONT }}
                                      >
                                        {cell}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Lunar note */}
                          {lunarClean ? (
                            <p
                              className="text-center text-[11.5px] text-[#8B949E]"
                              style={{ fontFamily: BODY_FONT }}
                            >
                              Nhằm ngày {lunarClean}
                            </p>
                          ) : null}

                          {/* Live Countdown */}
                          <DevCountdownDigits targetIso={eventIso} />
                        </div>
                      </div>
                    </StorybookRise>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (7) GIFT — Pixel-locked Obsidian Gift Box → GiftModal
              ============================================================ */}
          {!hidden.has("gift") ? (
            <section
              id="gift"
              data-section="gift"
              className="px-5 py-11"
              style={{ order: orderOf("gift") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="sponsor.box"
                      title="Quà Mừng"
                      active={active}
                    />
                    <StorybookRise active={active} delay={0.12}>
                      <div className="flex flex-col items-center rounded-[12px] border border-[#30363D] bg-[#161B22] p-5 text-center">
                        <button
                          type="button"
                          onClick={gift.handleGiftClick}
                          aria-label="Mở hộp quà mừng cưới"
                          className="group relative aspect-square w-[216px] touch-manipulation overflow-hidden rounded-[12px] border border-[#262C36] bg-[#0D1117] transition-transform duration-300 active:scale-95"
                        >
                          <img
                            src={asset("gift-release-box-closed.webp")}
                            alt="Hộp quà mừng cưới đóng"
                            loading="lazy"
                            decoding="async"
                            className={cn(
                              "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                              gift.isOpening || gift.isModalOpen
                                ? "opacity-0"
                                : "opacity-100",
                            )}
                          />
                          <img
                            src={asset("gift-release-box-open.webp")}
                            alt="Hộp quà mừng cưới mở"
                            loading="lazy"
                            decoding="async"
                            className={cn(
                              "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                              gift.isOpening || gift.isModalOpen
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={gift.handleGiftClick}
                          className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-[8px] border border-[#D4B475] bg-[#D4B475]/12 px-6 py-2 text-[12.5px] font-medium whitespace-nowrap text-[#D4B475] transition-colors hover:bg-[#D4B475] hover:text-[#0D1117]"
                          style={{ fontFamily: MONO_FONT }}
                        >
                          Mở Hộp Quà Mừng
                        </button>
                      </div>
                    </StorybookRise>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (8) RSVP — Single id="rsvp" inside TemplateRsvpSection
              ============================================================ */}
          {!hidden.has("rsvp") ? (
            <section
              data-section="rsvp"
              className="px-5 py-11"
              style={{ order: orderOf("rsvp") }}
            >
              <div className="overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]">
                <WindowHeader
                  label="rsvp.sh"
                  right={
                    <span
                      className="text-[10px] text-[#3FB950]"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      bash
                    </span>
                  }
                />
                <div className="px-3 py-5">
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="obsidian"
                    customTheme={DEV_RSVP_THEME}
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
                  />
                </div>
              </div>
            </section>
          ) : null}

          {/* ============================================================
              (9) ALBUM — IDE photo preview grid (max 8 + "+N")
              ============================================================ */}
          {!hidden.has("album") && galleryPhotos.length > 0 ? (
            <section
              id="album"
              data-section="album"
              className="px-5 py-11"
              style={{ order: orderOf("album") }}
            >
              <ChateauCascade>
                {(active) => (
                  <div>
                    <SectionHeading
                      fileTag="album/"
                      title="Album Ảnh"
                      active={active}
                    />
                    <StorybookRise active={active} delay={0.1}>
                      <div className="grid grid-cols-2 gap-3">
                        {showAlbumGrid.map((photo, idx) => {
                          const isLastWithMore =
                            idx === 7 && extraPhotoCount > 0;
                          const isOddTrailing =
                            showAlbumGrid.length % 2 === 1 &&
                            idx === showAlbumGrid.length - 1;
                          const fileName = `photo_${String(idx + 1).padStart(2, "0")}.raw`;

                          return (
                            <button
                              key={photo.id || `${photo.url}-${idx}`}
                              type="button"
                              onClick={() => handleOpenAlbumPhoto(idx)}
                              className={cn(
                                "group overflow-hidden rounded-[10px] border border-[#30363D] bg-[#161B22] text-left transition-colors hover:border-[#D4B475]/65",
                                isOddTrailing && "col-span-2",
                              )}
                            >
                              <div className="flex items-center justify-between border-b border-[#262C36] bg-[#0D1117]/75 px-2.5 py-1.5">
                                <span
                                  className="truncate text-[9.5px] text-[#8B949E]"
                                  style={{ fontFamily: MONO_FONT }}
                                >
                                  {fileName}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 rounded-full bg-[#30363D] group-hover:bg-[#D4B475]"
                                />
                              </div>
                              <div
                                className={cn(
                                  "relative w-full overflow-hidden bg-[#0D1117]",
                                  isOddTrailing ? "aspect-[16/10]" : "aspect-[3/4]",
                                )}
                              >
                                {!failedUrls.has(photo.url) ? (
                                  <SafeImg
                                    src={photo.url}
                                    alt={`Ảnh cưới ${idx + 1}`}
                                    className={cn(
                                      "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105",
                                      isOddTrailing ? "object-[50%_45%]" : "object-top",
                                      isLastWithMore && "blur-[2px] brightness-50",
                                    )}
                                    onBroken={() => markUrlBroken(photo.url)}
                                  />
                                ) : null}
                                {isLastWithMore ? (
                                  <div className="absolute inset-0 flex items-center justify-center bg-[#0D1117]/45">
                                    <span
                                      className="text-[28px] font-semibold tracking-tight text-[#F0F2F5]"
                                      style={{ fontFamily: MONO_FONT }}
                                    >
                                      +{extraPhotoCount}
                                    </span>
                                  </div>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </StorybookRise>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (10) ALBUM QR — Standalone outside <footer>, gated Pro+
              ============================================================ */}
          {data.plan !== "free" && !hidden.has("albumQr") ? (
            <section
              id="albumQr"
              data-section="albumQr"
              className="px-5 py-9"
              style={{ order: orderOf("albumQr") }}
            >
              <GuestAlbumQr
                slug={weddingSlug || data.weddingSlug}
                accentColor="#0D1117"
                textColor="#F0F2F5"
                mutedColor="#8B949E"
              />
            </section>
          ) : null}

          {/* ============================================================
              CLOSING FOOTER — order: 999, closing-wafer-rings.webp
              ============================================================ */}
          <footer
            id="closing"
            data-section="closing"
            className="mt-2 border-t border-[#262C36] px-5 pt-11 pb-14 text-center"
            style={{
              order: 999,
              background:
                "linear-gradient(180deg, rgba(13,17,23,0) 0%, rgba(22,27,34,0.85) 100%)",
            }}
          >
            <ChateauCascade rootMargin="0px 0px 80px 0px">
              {(active) => (
                <div className="flex flex-col items-center">
                  <div className="mb-6 w-full max-w-[300px] overflow-hidden rounded-[12px] border border-[#30363D] bg-[#0D1117] shadow-[0_18px_46px_rgba(0,0,0,0.55)]">
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={asset("closing-wafer-rings.webp")}
                        alt="Đôi nhẫn cưới trên đĩa silicon đen"
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  <InkSweepReveal active={active} delay={0.14} duration={0.78}>
                    <h2
                      className="text-[28px] leading-[1.2] font-semibold text-[#F0F2F5]"
                      style={{ fontFamily: DISPLAY_FONT }}
                    >
                      Trân Trọng Cảm Ơn
                    </h2>
                  </InkSweepReveal>

                  <div className="mt-3 max-w-[320px]">
                    <ChateauWordReveal
                      active={active}
                      delay={0.22}
                      text={thankYouCopy}
                      className="text-[13px] leading-[1.7] text-[#C9D1D9]"
                      style={{ fontFamily: BODY_FONT }}
                    />
                  </div>

                  <div className="mt-6 flex flex-col items-center gap-2">
                    <p
                      className="text-[22px] font-semibold text-[#F0F2F5]"
                      style={{ fontFamily: DISPLAY_FONT }}
                    >
                      {groomShort}{" "}
                      <span
                        className="mx-0.5 inline-block align-baseline font-normal text-[#D4B475]"
                        style={{
                          fontFamily: SCRIPT_FONT,
                          fontSynthesis: "none",
                          fontSize: "31px",
                        }}
                      >
                        &amp;
                      </span>{" "}
                      {brideShort}
                    </p>
                    <m.span
                      animate={
                        prefersReduced
                          ? undefined
                          : { opacity: [0.78, 1, 0.78] }
                      }
                      transition={
                        prefersReduced
                          ? undefined
                          : { duration: 3, repeat: Infinity, ease: "easeInOut" }
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3FB950]/35 bg-[#3FB950]/10 px-3 py-1 text-[10px] font-medium tracking-[0.08em] text-[#3FB950]"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      <Check className="h-3 w-3" />
                      {versionTag} · {dateParts.dotDate}
                    </m.span>
                  </div>
                </div>
              )}
            </ChateauCascade>
          </footer>
        </main>
      ) : null}

      {/* Shared GiftModal */}
      <GiftModal
        open={gift.isModalOpen}
        onClose={gift.handleCloseModal}
        gift={data.gift}
        plan={data.plan}
        coupleName={coupleDisplay}
        guestName={guestName}
        tone="obsidian"
        wishAnchorId="rsvp"
      />

      {/* Shared Lightbox Modal */}
      {lightboxIdx !== null && galleryPhotos.length > 0 ? (
        <TemplateLightboxModal
          photos={galleryPhotos}
          activeIndex={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onChangeIndex={setLightboxIdx}
        />
      ) : null}
    </div>
  );
}
