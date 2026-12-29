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
import { BengalCover } from "./BengalCover";

/* ============================================================
   BÁO NHỎ & TAI CỤP (bengal-va-tai-cup) — STANDARD EDITION
   Rustic Dalat Pine Garden Botanical Watercolor
   ============================================================ */

const ASSET_BASE = "/templates/bengal-va-tai-cup";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-fraunces), "Fraunces", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const GARDEN_CREAM = "#F8F5EE";
const IVORY_CARD = "#FFFDF9";
const PINE_ESPRESSO = "#3A2F28";
const BORDER_LINEN = "#E4DDD0";

const DEFAULT_DRESS = ["#4A6352", "#B87333", "#F8F5EE"] as const;

const DEFAULT_TIMELINE = [
  { time: "15:30", label: "Đón khách & Trà chiều" },
  { time: "16:30", label: "Lễ Thành Hôn" },
  { time: "17:30", label: "Khai tiệc sân vườn" },
  { time: "19:00", label: "Giao lưu & Chụp ảnh" },
  { time: "20:30", label: "Tiễn khách cảm tạ" },
] as const;

const DEFAULT_STORY: WeddingStoryMilestone[] = [
  {
    year: "2021",
    title: "Chiều đầu tiên bên dốc thông",
    content:
      "Gặp nhau thật tình cờ trên cung đường nhỏ ngoại ô. Ánh mắt hiền cùng bông cúc trắng trên tay đã khiến chàng trai vốn ít nói lúng túng mỉm cười suốt cả buổi chiều.",
  },
  {
    year: "2023",
    title: "Những buổi chiều bình yên",
    content:
      "Từ người quen đi đây đi đó một mình, anh bỗng yêu những buổi chiều chậm rãi bên đồi thông, vụng về tết vòng hoa cúc và học cách lắng nghe từng điều nhỏ bé.",
  },
  {
    year: "2026",
    title: "Lời hẹn dưới ánh đèn vàng",
    content:
      "Khi hoàng hôn buông xuống sau rừng thông lặng gió, anh mở chiếc hộp gỗ nhỏ mang theo lời hứa sẽ luôn che chở và đồng hành cùng em trọn chặng đường phía trước.",
  },
];

const STORY_IMAGES = [
  "cat-story-1-bike.webp",
  "cat-story-2-picnic.webp",
  "cat-story-3-propose.webp",
] as const;

const BODY_PRELOAD_ASSETS = [
  "cat-hero-couple.webp",
  "cat-family-tea.webp",
  "cat-map-jeep-dalat.webp",
  "cat-story-1-bike.webp",
  "cat-story-2-picnic.webp",
  "cat-story-3-propose.webp",
  "cat-dresscode-neutral.webp",
  "calendar-sage-wreath-ring.webp",
  "cat-gift-closed.webp",
  "cat-gift-open.webp",
  "cat-rsvp-woodsign.webp",
  "cat-album-1-campfire.webp",
  "cat-album-2-hammock.webp",
  "cat-closing-toast.webp",
] as const;

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const RSVP_CUSTOM_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent p-0",
  heading: "text-[#4A6352] font-semibold",
  subtext: "text-[#6D5E52]",
  card: "bg-transparent border-0 shadow-none p-0",
  input:
    "bg-[#F8F5EE] border border-[#E4DDD0] text-[#3A2F28] placeholder:text-[#8E7F72] focus:border-[#4A6352] focus:ring-[#4A6352]/15 rounded-xl",
  primaryBtn:
    "bg-[#4A6352] hover:bg-[#3C5243] text-[#FFFDF9] rounded-full border border-[#4A6352]",
  outlineBtn:
    "bg-[#F8F5EE] hover:bg-[#EFE9DC] text-[#4A6352] border border-[#8FA893] rounded-full",
  alert: "bg-[#F8F5EE] border border-[#8FA893]/70 text-[#3A2F28]",
  badge: "bg-[#F8F5EE] text-[#4A6352] border border-[#E4DDD0]",
  optionBg: "#F8F5EE",
  optionColor: "#4A6352",
};

/** Leaf component so 1s countdown ticks never re-render the entire template. */
const BengalCountdownDigits = React.memo(function BengalCountdownDigits({
  primaryDateIso,
  finishedText,
}: {
  primaryDateIso: string;
  finishedText: string;
}) {
  const countdown = useWeddingCountdown(primaryDateIso);

  if (!countdown || countdown.finished) {
    return (
      <p
        className="mt-4 text-center text-[14px] italic text-[#6D5E52]"
        style={{ fontFamily: DISPLAY_FONT }}
      >
        {countdown?.finished ? finishedText : "Đang cập nhật thời gian"}
      </p>
    );
  }

  return (
    <div
      className="mt-5 grid w-full max-w-[300px] grid-cols-4 gap-2"
      style={{ fontFamily: BODY_FONT }}
    >
      {[
        { val: padCountdownUnit(countdown.days), lbl: "Ngày" },
        { val: padCountdownUnit(countdown.hours), lbl: "Giờ" },
        { val: padCountdownUnit(countdown.minutes), lbl: "Phút" },
        { val: padCountdownUnit(countdown.seconds), lbl: "Giây" },
      ].map((u) => (
        <div
          key={u.lbl}
          className="flex flex-col items-center rounded-xl border border-[#E4DDD0] bg-[#F8F5EE] py-2.5"
        >
          <span
            className="text-[20px] font-semibold leading-none tabular-nums text-[#4A6352]"
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {u.val}
          </span>
          <span className="mt-1 text-[10px] font-medium tracking-[0.1em] uppercase text-[#6D5E52]">
            {u.lbl}
          </span>
        </div>
      ))}
    </div>
  );
});

function SectionDivider() {
  return (
    <img
      src={asset("divider-eucalyptus-daisy.webp")}
      alt=""
      aria-hidden="true"
      loading="eager"
      decoding="async"
      className="pointer-events-none mx-auto h-auto w-[198px] object-contain opacity-94"
    />
  );
}

/** Handles both live load errors and SSR pre-hydration 404s so iOS Safari never shows [?]. */
function SafeImg({
  src,
  alt,
  className,
  onBroken,
}: {
  src: string;
  alt: string;
  className?: string;
  onBroken: () => void;
}) {
  const ref = React.useRef<HTMLImageElement | null>(null);
  const onBrokenRef = React.useRef(onBroken);
  React.useEffect(() => {
    onBrokenRef.current = onBroken;
  }, [onBroken]);

  React.useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) {
      onBrokenRef.current();
    }
  }, [src]);

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      onError={() => onBrokenRef.current()}
      className={className}
    />
  );
}

export default function BengalVaTaiCupTemplate({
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

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const experienceRef = React.useRef(experience);
  const onOpenedChangeRef = React.useRef(onOpenedChange);
  const coverOpeningRef = React.useRef(false);
  const stopAutoTimersRef = React.useRef<number[]>([]);
  const settleTimerRef = React.useRef<number | null>(null);
  const preloadedImgsRef = React.useRef<HTMLImageElement[]>([]);

  const [coverOpening, setCoverOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(Boolean(parentIsOpened));
  const [lockedHeroHeight, setLockedHeroHeight] = React.useState<number | null>(null);
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);
  const [hasTappedGift, setHasTappedGift] = React.useState(false);
  const [failedUrls, setFailedUrls] = React.useState<Set<string>>(() => new Set());

  const markFailedUrl = React.useCallback((url: string) => {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  React.useEffect(() => {
    experienceRef.current = experience;
  }, [experience]);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  // Lock Hero height once on mount so iOS Safari / Messenger URL bar never shifts layout
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const rawH = contained
      ? rootRef.current?.parentElement?.clientHeight || window.innerHeight
      : window.innerHeight;
    const clamped = Math.max(600, Math.min(840, Math.round(rawH)));
    setLockedHeroHeight((prev) => (prev === null ? clamped : prev));
  }, [contained]);

  const isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730;

  // Sync external opened flag without cutting short an active opening transition
  React.useEffect(() => {
    if (parentIsOpened && !coverOpeningRef.current) {
      setCoverGone(true);
    }
  }, [parentIsOpened]);

  // Preload & decode body WebP assets while the cover is visible/opening
  React.useEffect(() => {
    if (preloadedImgsRef.current.length > 0) return;
    const timer = window.setTimeout(() => {
      for (const file of BODY_PRELOAD_ASSETS) {
        const img = new Image();
        img.decoding = "async";
        img.src = asset(file);
        if (typeof img.decode === "function") {
          void img.decode().catch(() => {});
        }
        preloadedImgsRef.current.push(img);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    const autoTimers = stopAutoTimersRef;
    return () => {
      autoTimers.current.forEach((id) => window.clearTimeout(id));
      autoTimers.current = [];
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  // Silent cover opening (per user preference — no playCoverSfx & isSilentCoverTemplate)
  const handleStartOpen = React.useCallback(() => {
    if (coverOpeningRef.current || coverGone) return;
    coverOpeningRef.current = true;
    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch {
      // ignore
    }
    experienceRef.current?.stopAutoScroll(false);
    const t1 = window.setTimeout(() => experienceRef.current?.stopAutoScroll(false), 80);
    stopAutoTimersRef.current.push(t1);
    setCoverOpening(true);
    onOpenedChangeRef.current?.(true);
  }, [coverGone]);

  const handleCoverComplete = React.useCallback(
    (stageHeightPx?: number) => {
      if (typeof stageHeightPx === "number" && stageHeightPx >= 500) {
        setLockedHeroHeight(Math.round(stageHeightPx));
      }
      setCoverGone(true);
      coverOpeningRef.current = false;

      if (contained) {
        const scroller = rootRef.current?.closest('[class*="overflow-y-auto"]') as HTMLElement | null;
        scroller?.scrollTo({ top: 0, behavior: "auto" });
      } else if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      experienceRef.current?.stopAutoScroll(false);

      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        try {
          window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
        } catch {
          // ignore
        }
      }, 500);
    },
    [contained],
  );

  // Listen for external open trigger
  React.useEffect(() => {
    const onExternal = () => handleStartOpen();
    window.addEventListener("inviwedd:open-envelope", onExternal);
    return () => window.removeEventListener("inviwedd:open-envelope", onExternal);
  }, [handleStartOpen]);

  const {
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal,
  } = useGiftBoxInteraction({ sfxType: "vintage-kraft-gift" });

  const handleGiftTap = React.useCallback(() => {
    setHasTappedGift(true);
    handleGiftClick();
  }, [handleGiftClick]);

  // Data lookups
  const groomName = data.couple?.groomName || "Gia Bảo";
  const brideName = data.couple?.brideName || "Minh Thư";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = React.useMemo(
    () => splitParentNames(data.couple?.groomParents),
    [data.couple?.groomParents],
  );
  const brideParents = React.useMemo(
    () => splitParentNames(data.couple?.brideParents),
    [data.couple?.brideParents],
  );
  const hostFirst = data.hostFirst === "bride" ? "bride" : "groom";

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

  const parsedCalendar = React.useMemo(() => {
    const d = new Date(primaryDateIso);
    if (Number.isNaN(d.getTime())) {
      return { year: 2027, month0: 4, day: 16 };
    }
    const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    return {
      year: vn.getUTCFullYear(),
      month0: vn.getUTCMonth(),
      day: vn.getUTCDate(),
    };
  }, [primaryDateIso]);

  const calendarCells = React.useMemo(
    () => buildMonthCalendarCells(parsedCalendar.year, parsedCalendar.month0, true),
    [parsedCalendar.year, parsedCalendar.month0],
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
    if (fromData && fromData.length > 0) return fromData.slice(0, 3);
    return isReadOnlyPreview ? DEFAULT_STORY : [];
  }, [data.story, isReadOnlyPreview]);

  const galleryPhotos = React.useMemo<TemplatePhotoItem[]>(
    () => data.photos.gallery ?? [],
    [data.photos.gallery],
  );

  const showAlbumQr =
    data.plan !== "free" && !hidden.has("albumQr") && Boolean(data.weddingSlug);

  const displayEyebrow = "Thiệp mời tham dự lễ cưới";
  const displayGuestName =
    guestName?.trim() || (isReadOnlyPreview ? data.ui.defaultGuestName : "");

  const rootHeightLock = !coverGone
    ? contained
      ? "h-full overflow-hidden"
      : "h-screen-dvh max-h-full overflow-hidden"
    : "";

  const groomFamilyCol = (
    <div key="groom" className="text-center">
      <p
        className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-[#B87333]"
        style={{ fontFamily: BODY_FONT }}
      >
        Nhà Trai
      </p>
      <div className="mt-1.5 space-y-0.5">
        {groomParents.map((line, i) => (
          <p
            key={`gp-${i}`}
            className="text-[12.5px] leading-[1.45] text-[#3A2F28] break-words"
            style={{ fontFamily: BODY_FONT }}
          >
            {line}
          </p>
        ))}
      </div>
      <p
        className="mt-2 text-[clamp(1.06rem,4.4vw,1.26rem)] font-semibold leading-[1.28] text-[#4A6352] break-words"
        style={{ fontFamily: DISPLAY_FONT }}
      >
        {groomFullName}
      </p>
    </div>
  );

  const brideFamilyCol = (
    <div key="bride" className="text-center">
      <p
        className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-[#B87333]"
        style={{ fontFamily: BODY_FONT }}
      >
        Nhà Gái
      </p>
      <div className="mt-1.5 space-y-0.5">
        {brideParents.map((line, i) => (
          <p
            key={`bp-${i}`}
            className="text-[12.5px] leading-[1.45] text-[#3A2F28] break-words"
            style={{ fontFamily: BODY_FONT }}
          >
            {line}
          </p>
        ))}
      </div>
      <p
        className="mt-2 text-[clamp(1.06rem,4.4vw,1.26rem)] font-semibold leading-[1.28] text-[#4A6352] break-words"
        style={{ fontFamily: DISPLAY_FONT }}
      >
        {brideFullName}
      </p>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative mx-auto w-full max-w-[460px] bg-[#F8F5EE] text-[#3A2F28] selection:bg-[#4A6352]/15",
        rootHeightLock,
      )}
      style={{
        backgroundColor: GARDEN_CREAM,
        backgroundImage: `url('${asset("bg-paper-garden-linen.webp")}')`,
        backgroundSize: "100% auto",
        backgroundRepeat: "repeat-y",
      }}
    >
      {!externalMusicControl && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title}
          visible={!hidden.has("music")}
          tone="minimal"
        />
      )}

      {/* Bìa phong thư kraft kem buộc dây gai (không phát âm thanh mở) */}
      {!coverGone && (
        <BengalCover
          guestName={displayGuestName}
          eyebrow={displayEyebrow}
          groomName={groomName}
          brideName={brideName}
          contained={contained}
          isCompact={isCompactHero}
          lockedHeight={lockedHeroHeight}
          opening={coverOpening}
          onStartOpen={handleStartOpen}
          onComplete={handleCoverComplete}
        />
      )}

      {/* ---------- SECTION 1: HERO (KHÓA CHIỀU CAO TĨNH) ---------- */}
      <section
        id="hero"
        className={cn(
          "relative flex w-full flex-col items-center justify-between overflow-hidden px-6 text-center",
          lockedHeroHeight === null && "h-[100svh] min-h-[620px] max-h-[840px]",
          isCompactHero ? "py-7" : "py-10",
        )}
        style={{
          ...(lockedHeroHeight !== null ? { height: `${lockedHeroHeight}px` } : {}),
          order: -1,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[12px] border border-[#8FA893]/48"
        />

        <div className="relative z-10 flex flex-col items-center">
          <p
            className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#6D5E52]"
            style={{ fontFamily: BODY_FONT }}
          >
            {displayEyebrow}
          </p>

          <h1
            className={cn(
              "mt-2.5 font-semibold text-[#4A6352]",
              isCompactHero
                ? "text-[clamp(1.92rem,8.4vw,2.28rem)]"
                : "text-[clamp(2.2rem,9.6vw,2.72rem)]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            <span className="block leading-[1.15]">{groomName}</span>
            <span
              className="my-0.5 block text-[0.58em] font-medium italic text-[#B87333]"
              aria-hidden="true"
            >
              &amp;
            </span>
            <span className="block leading-[1.15]">{brideName}</span>
          </h1>
        </div>

        <img
          src={asset("cat-hero-couple.webp")}
          alt="Chân dung cưới đôi mèo Bengal và Tai Cụp trước cổng gỗ hoa cúc đồi thông"
          loading="eager"
          decoding="async"
          className={cn(
            "relative z-10 mx-auto w-auto object-contain",
            isCompactHero ? "max-h-[268px]" : "max-h-[344px]",
          )}
        />

        <div className="relative z-10 flex flex-col items-center gap-1.5">
          <div className="h-px w-14 bg-[#B87333]/65" aria-hidden="true" />
          <p
            className="text-[14px] font-semibold tracking-[0.18em] text-[#4A6352] tabular-nums"
            style={{ fontFamily: BODY_FONT }}
          >
            {heroDateParts.dotDate}
          </p>
          {displayGuestName && (
            <p
              className="mt-0.5 max-w-[280px] text-[12.5px] text-[#6D5E52]"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời:{" "}
              <span className="font-semibold text-[#4A6352]">{displayGuestName}</span>
            </p>
          )}
        </div>
      </section>

      {/* ---------- THÂN THIỆP (MOUNT SAU KHI BÌA ĐÃ MỞ) ---------- */}
      {coverGone && (
        <main className="flex flex-col">
          {/* ---------- SECTION 2: FAMILY ---------- */}
          {!hidden.has("family") && (
            <section
              id="family"
              className="relative px-5 py-12 text-center"
              style={{ order: orderOf("family") }}
            >
              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Báo Tin Hai Họ
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <div
                      className="mt-5 rounded-[22px] border px-4 py-6"
                      style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                    >
                      <StorybookRise active={inView} delay={0.1}>
                        <img
                          src={asset("cat-family-tea.webp")}
                          alt="Đôi mèo mời trà hoa cúc ấm bên bàn gỗ ngoài trời"
                          loading="eager"
                          decoding="async"
                          className="mx-auto mb-4 h-auto w-[74%] max-w-[248px] object-contain"
                        />
                      </StorybookRise>

                      <div className="grid grid-cols-2 gap-4">
                        {hostFirst === "bride"
                          ? [brideFamilyCol, groomFamilyCol]
                          : [groomFamilyCol, brideFamilyCol]}
                      </div>
                    </div>

                    {data.quote?.trim() && (
                      <div className="mt-7 px-3">
                        <ChateauWordReveal
                          text={data.quote.trim()}
                          active={inView}
                          delay={0.22}
                          className="mx-auto max-w-[320px] text-[14px] italic leading-[1.72] text-[#4A6352]"
                          style={{ fontFamily: DISPLAY_FONT }}
                        />
                      </div>
                    )}

                    <div className="mt-7">
                      <SectionDivider />
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 3: MAP ---------- */}
          {!hidden.has("map") && visibleEvents.length > 0 && (
            <section
              id="map"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("map") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Địa Điểm Tổ Chức
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <StorybookSideSlide active={inView} from="left" delay={0.14}>
                      <img
                        src={asset("cat-map-jeep-dalat.webp")}
                        alt="Chú rể lái xe Jeep xanh rêu chở cô dâu qua đồi thông Đà Lạt"
                        loading="eager"
                        decoding="async"
                        className="mx-auto mt-2 h-auto w-[80%] max-w-[280px] object-contain"
                      />
                    </StorybookSideSlide>

                    <div className="mt-4 space-y-4">
                      {visibleEvents.map((event) => {
                        const parts = formatWeddingDateParts(event.startsAt);
                        const lunarText = formatLunarDateClean(event.lunarDate);
                        const directionsUrl = getEventDirectionsUrl(event);
                        return (
                          <div
                            key={event.id}
                            className="rounded-[22px] border px-5 py-6"
                            style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                          >
                            <p
                              className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#B87333]"
                              style={{ fontFamily: BODY_FONT }}
                            >
                              {event.title}
                            </p>
                            <p
                              className="mt-2 text-[19px] font-semibold text-[#4A6352]"
                              style={{ fontFamily: DISPLAY_FONT }}
                            >
                              {parts.time} · {parts.weekday}, {parts.dotDate}
                            </p>
                            {lunarText && (
                              <p
                                className="mt-1 text-[12.5px] italic text-[#6D5E52]"
                                style={{ fontFamily: DISPLAY_FONT }}
                              >
                                {lunarText}
                              </p>
                            )}
                            {event.venueName && (
                              <p
                                className="mt-3 text-[14.5px] font-semibold text-[#4A6352]"
                                style={{ fontFamily: BODY_FONT }}
                              >
                                {event.venueName}
                              </p>
                            )}
                            {event.venueAddress && (
                              <p
                                className="mt-1 text-[13px] leading-[1.55] text-[#3A2F28]"
                                style={{ fontFamily: BODY_FONT }}
                              >
                                {event.venueAddress}
                              </p>
                            )}
                            {directionsUrl && (
                              <a
                                href={directionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#4A6352] px-5 py-2 text-[12.5px] font-medium text-[#FFFDF9] transition-colors hover:bg-[#3C5243]"
                                style={{ fontFamily: BODY_FONT }}
                              >
                                <MapPin className="h-4 w-4" aria-hidden="true" />
                                <span>Chỉ đường Google Maps</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 4: STORY ---------- */}
          {!hidden.has("story") && storyItems.length > 0 && (
            <section
              id="story"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("story") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Chuyện Chúng Mình
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <div className="relative mt-6 space-y-5">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-6 left-1/2 top-6 w-px -translate-x-1/2 bg-[#B87333]/40"
                      />
                      {storyItems.map((milestone, idx) => {
                        const fallbackArt = STORY_IMAGES[idx % STORY_IMAGES.length];
                        const rawUrl = milestone.imageUrl?.trim();
                        const imgSrc =
                          rawUrl && !failedUrls.has(rawUrl) ? rawUrl : asset(fallbackArt);
                        return (
                          <ChateauSoftFade
                            key={`${milestone.year}-${idx}`}
                            active={inView}
                            delay={0.12 + idx * 0.12}
                            y={10}
                          >
                            <article
                              className="relative z-10 overflow-hidden rounded-[22px] border px-5 py-5 text-center"
                              style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                            >
                              <SafeImg
                                src={imgSrc}
                                alt={milestone.title}
                                onBroken={() => {
                                  if (rawUrl) markFailedUrl(rawUrl);
                                }}
                                className="mx-auto h-[182px] w-auto object-contain"
                              />
                              <p
                                className="mt-3 text-[11.5px] font-semibold tracking-[0.18em] uppercase text-[#B87333]"
                                style={{ fontFamily: BODY_FONT }}
                              >
                                {milestone.year}
                              </p>
                              <h3
                                className="mt-1 text-[18px] font-semibold text-[#4A6352]"
                                style={{ fontFamily: DISPLAY_FONT }}
                              >
                                {milestone.title}
                              </h3>
                              {milestone.content && (
                                <p
                                  className="mt-1.5 text-[13px] leading-[1.65] text-[#3A2F28]"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {milestone.content}
                                </p>
                              )}
                            </article>
                          </ChateauSoftFade>
                        );
                      })}
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 5: DRESSCODE & TIMELINE ---------- */}
          {!hidden.has("dresscode") && (
            <section
              id="dresscode"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("dresscode") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Trang Phục Tham Dự
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <div
                      className="mt-5 rounded-[22px] border px-5 py-6"
                      style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                    >
                      <div className="flex flex-col items-center gap-4">
                        <StorybookSideSlide active={inView} from="left" delay={0.1}>
                          <img
                            src={asset("cat-dresscode-neutral.webp")}
                            alt="Gợi ý trang phục dự tiệc sân vườn"
                            loading="eager"
                            decoding="async"
                            className="mx-auto h-auto w-[205px] object-contain"
                          />
                        </StorybookSideSlide>

                        <div className="flex items-center justify-center gap-4">
                          {dressColors.map((hex, idx) => (
                            <span
                              key={`${hex}-${idx}`}
                              className="block h-11 w-11 rounded-full border-2 border-[#E4DDD0] shadow-xs"
                              style={{ backgroundColor: hex }}
                              aria-label={`Màu trang phục ${idx + 1}: ${hex}`}
                            />
                          ))}
                        </div>
                      </div>

                      {timelineItems.length > 0 && (
                        <div className="mt-7 border-t border-[#E4DDD0] pt-6">
                          <h3
                            className="text-[20px] font-semibold text-[#4A6352]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            Lịch Trình
                          </h3>
                          <ul className="mt-4 space-y-2.5 text-left">
                            {timelineItems.map((item, idx) => (
                              <li
                                key={item.id ?? `${item.time}-${idx}`}
                                className="flex items-baseline gap-3 rounded-xl bg-[#F8F5EE] px-3.5 py-2.5"
                              >
                                <span
                                  className="shrink-0 text-[13.5px] font-semibold text-[#4A6352] tabular-nums"
                                  style={{ fontFamily: DISPLAY_FONT }}
                                >
                                  {item.time}
                                </span>
                                <span
                                  className="text-[13px] leading-[1.45] text-[#3A2F28]"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {item.label}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 6: CALENDAR & COUNTDOWN ---------- */}
          {!hidden.has("calendar") && (
            <section
              id="calendar"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("calendar") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Lịch Cưới
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <div
                      className="mt-5 flex flex-col items-center rounded-[22px] border px-4 py-6"
                      style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                    >
                      <p
                        className="text-[14.5px] font-semibold tracking-[0.14em] uppercase text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Tháng {parsedCalendar.month0 + 1} · {parsedCalendar.year}
                      </p>

                      <div
                        className="mt-4 grid w-full max-w-[320px] grid-cols-7 gap-y-2.5 text-center"
                        style={{ fontFamily: BODY_FONT }}
                      >
                        {WEEKDAY_LABELS.map((wd) => (
                          <div
                            key={wd}
                            className="pb-1 text-[11px] font-semibold text-[#B87333]"
                          >
                            {wd}
                          </div>
                        ))}
                        {calendarCells.map((dayNum, idx) => {
                          if (dayNum === null) {
                            return <div key={`empty-${idx}`} className="h-9" />;
                          }
                          const isWeddingDay = dayNum === parsedCalendar.day;
                          return (
                            <div
                              key={`day-${dayNum}`}
                              className="relative flex h-9 items-center justify-center"
                            >
                              {isWeddingDay && (
                                <StorybookRingPop active={inView} delay={0.2}>
                                  <img
                                    src={asset("calendar-sage-wreath-ring.webp")}
                                    alt=""
                                    aria-hidden="true"
                                    loading="eager"
                                    decoding="async"
                                    className="pointer-events-none absolute left-1/2 top-1/2 h-[48px] w-[48px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                                  />
                                </StorybookRingPop>
                              )}
                              <span
                                className={cn(
                                  "relative z-10 text-[13px] tabular-nums leading-none",
                                  isWeddingDay
                                    ? "font-bold text-[#4A6352]"
                                    : "text-[#3A2F28]",
                                )}
                              >
                                {dayNum}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <BengalCountdownDigits
                        primaryDateIso={primaryDateIso}
                        finishedText={
                          data.ui.countdownFinished || "Chúc hai bạn trăm năm hạnh phúc"
                        }
                      />
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 7: GIFT ---------- */}
          {!hidden.has("gift") && (
            <section
              id="gift"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("gift") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Hộp Quà Mừng
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    <div className="mt-4 flex flex-col items-center">
                      <m.button
                        type="button"
                        onClick={handleGiftTap}
                        aria-label="Mở hộp quà mừng cưới"
                        animate={
                          !prefersReduced && !hasTappedGift && !isGiftOpening
                            ? { y: [0, -5, 0] }
                            : { y: 0 }
                        }
                        transition={
                          !prefersReduced && !hasTappedGift && !isGiftOpening
                            ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                            : { duration: 0.25 }
                        }
                        className="relative h-[196px] w-[196px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6352]"
                      >
                        <img
                          src={asset("cat-gift-closed.webp")}
                          alt="Hộp quà gỗ thông đóng nắp thắt nơ xanh xô thơm"
                          loading="eager"
                          decoding="async"
                          className={cn(
                            "pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300",
                            isGiftOpening ? "opacity-0" : "opacity-100",
                          )}
                        />
                        <img
                          src={asset("cat-gift-open.webp")}
                          alt="Hộp quà gỗ thông mở nắp lộ phong bao ánh vàng"
                          loading="eager"
                          decoding="async"
                          className={cn(
                            "pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300",
                            isGiftOpening ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </m.button>
                      <button
                        type="button"
                        onClick={handleGiftTap}
                        className="mt-3 min-h-[40px] cursor-pointer rounded-full border border-[#8FA893]/80 bg-[#4A6352] px-6 py-2 text-[12px] font-medium tracking-[0.12em] uppercase text-[#FFFDF9] transition-colors hover:bg-[#3C5243]"
                        style={{ fontFamily: BODY_FONT }}
                      >
                        Mở hộp quà
                      </button>
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 8: RSVP ---------- */}
          {!hidden.has("rsvp") && (
            <section
              data-section="rsvp"
              className="relative px-5 py-12"
              style={{ order: orderOf("rsvp") }}
            >
              <img
                src={asset("cat-rsvp-woodsign.webp")}
                alt="Đôi mèo bên bàn gỗ ghi sổ khách mời"
                loading="eager"
                decoding="async"
                className="pointer-events-none relative z-10 mx-auto -mb-5 block h-auto w-[78%] max-w-[280px] object-contain"
              />
              <div
                className="relative rounded-[22px] border px-5 pb-6 pt-8 shadow-[0_12px_28px_-16px_rgba(74,99,82,0.18)]"
                style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
              >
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
            </section>
          )}

          {/* ---------- SECTION 9: ALBUM (ẢNH CƯỚI HOẶC 2 TRANH KỶ NIỆM) ---------- */}
          {!hidden.has("album") && (
            <section
              id="album"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("album") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <InkSweepReveal active={inView}>
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] text-[#4A6352]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Album Ảnh
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.14}
                      className="mx-auto my-2.5 h-px w-16 bg-[#8FA893]"
                    />

                    {galleryPhotos.length > 0 ? (
                      <div
                        className={cn(
                          "mt-5 grid gap-3",
                          galleryPhotos.length === 1
                            ? "mx-auto max-w-[260px] grid-cols-1"
                            : "grid-cols-2",
                        )}
                      >
                        {galleryPhotos.slice(0, 8).map((photo, idx) => {
                          const remaining = galleryPhotos.length - 8;
                          const showMore = idx === 7 && remaining > 0;
                          const isBroken = failedUrls.has(photo.url);
                          return (
                            <button
                              key={photo.id ?? `${photo.url}-${idx}`}
                              type="button"
                              onClick={() => setLightboxIdx(idx)}
                              className="relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] transition-transform active:scale-[0.98]"
                              aria-label={
                                showMore
                                  ? `Xem thêm ${remaining} ảnh cưới`
                                  : `Xem ảnh cưới ${idx + 1}`
                              }
                            >
                              {isBroken ? (
                                <div
                                  className="flex aspect-[3/4] w-full items-center justify-center bg-[#EFE9DC] px-2 text-xs text-[#6D5E52]"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  Không tải được ảnh
                                </div>
                              ) : (
                                <SafeImg
                                  src={photo.url}
                                  alt={photo.alt || `Ảnh cưới ${idx + 1}`}
                                  onBroken={() => markFailedUrl(photo.url)}
                                  className={cn(
                                    "aspect-[3/4] w-full object-cover object-[50%_20%]",
                                    showMore && "scale-105 blur-[3px]",
                                  )}
                                />
                              )}
                              {showMore && (
                                <span
                                  className="absolute inset-0 flex items-center justify-center bg-[#4A6352]/58 text-[26px] font-semibold text-[#FFFDF9]"
                                  style={{ fontFamily: DISPLAY_FONT }}
                                >
                                  +{remaining}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-5 space-y-4">
                        <div
                          className="rounded-[22px] border px-5 py-5"
                          style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                        >
                          <img
                            src={asset("cat-album-1-campfire.webp")}
                            alt="Đôi mèo bên bếp lửa đêm se lạnh Đà Lạt"
                            loading="eager"
                            decoding="async"
                            className="mx-auto h-auto w-[92%] max-w-[300px] object-contain"
                          />
                          <p
                            className="mt-3 text-[13.5px] italic text-[#6D5E52]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            Đêm se lạnh bên bếp lửa ấm
                          </p>
                        </div>

                        <div
                          className="rounded-[22px] border px-5 py-5"
                          style={{ backgroundColor: IVORY_CARD, borderColor: BORDER_LINEN }}
                        >
                          <img
                            src={asset("cat-album-2-hammock.webp")}
                            alt="Đôi mèo đọc sách trên thảm dã ngoại đồi thông"
                            loading="eager"
                            decoding="async"
                            className="mx-auto h-auto w-[92%] max-w-[300px] object-contain"
                          />
                          <p
                            className="mt-3 text-[13.5px] italic text-[#6D5E52]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            Sáng bình yên dưới tán thông xanh
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 10: ALBUM QR (ĐỘC LẬP NGOÀI FOOTER) ---------- */}
          {showAlbumQr && (
            <section
              id="albumQr"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("albumQr") }}
            >
              <div
                className="rounded-[22px] border px-5 py-6"
                style={{ backgroundColor: IVORY_CARD, borderColor: "#8FA893" }}
              >
                <GuestAlbumQr slug={data.weddingSlug!} />
              </div>
            </section>
          )}

          {/* ---------- FOOTER ---------- */}
          <footer
            id="closing"
            className="relative px-6 pb-16 pt-10 text-center"
            style={{ order: 999, color: PINE_ESPRESSO }}
          >
            <SectionDivider />
            <img
              src={asset("cat-closing-toast.webp")}
              alt="Chú rể Báo Nhỏ cúi chào và cô dâu Tai Cụp vẫy tay cảm ơn khách mời"
              loading="eager"
              decoding="async"
              className="mx-auto mt-6 h-auto w-[78%] max-w-[280px] object-contain"
            />
            <p
              className="mt-4 text-[24px] font-semibold leading-[1.24] text-[#4A6352]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Trân trọng cảm ơn
            </p>
            <p
              className="mx-auto mt-2 max-w-[290px] text-[13px] leading-[1.65] text-[#3A2F28]"
              style={{ fontFamily: BODY_FONT }}
            >
              Sự hiện diện của quý khách là niềm vinh hạnh lớn nhất của gia đình hai bên.
            </p>
            <p
              className="mt-4 text-[14.5px] italic text-[#B87333]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              {groomName} &amp; {brideName}
            </p>
          </footer>
        </main>
      )}

      {/* Modal Quà Mừng VietQR */}
      <GiftModal
        open={giftModalOpen}
        onClose={handleCloseModal}
        gift={data.gift}
        plan={data.plan}
        coupleName={`${groomName} & ${brideName}`}
        guestName={displayGuestName || undefined}
        tone="olive"
        wishAnchorId="rsvp"
      />

      {/* Lightbox xem ảnh cưới */}
      <TemplateLightboxModal
        photos={galleryPhotos}
        activeIndex={lightboxIdx}
        onClose={() => {
          playInteractionSfx("card-flip");
          setLightboxIdx(null);
        }}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
}
