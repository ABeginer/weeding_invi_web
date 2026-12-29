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
import { playCoverSfx, playInteractionSfx } from "@/lib/sfx";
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
import { MeoCamCover } from "./MeoCamCover";

/* ============================================================
   MÈO CAM RƯỚC NÀNG (meo-cam-ruoc-dau) — STANDARD EDITION
   Expressive Storybook Gouache & Ink (Ginger & British Shorthair)
   ============================================================ */

const ASSET_BASE = "/templates/meo-cam-ruoc-dau";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-fraunces), "Fraunces", Georgia, serif';
const BODY_FONT = 'var(--font-nunito), "Nunito", system-ui, sans-serif';

const CREAM = "#FFF9F0";
const VERMILION = "#C43B2B";
const COCOA = "#2E2522";

const DEFAULT_DRESS = ["#C43B2B", "#E58A3C", "#F6E7CF"] as const;

const DEFAULT_TIMELINE = [
  { time: "16:30", label: "Đón tiếp quan khách" },
  { time: "17:30", label: "Lễ thành hôn" },
  { time: "18:00", label: "Khai tiệc chung vui" },
  { time: "19:30", label: "Giao lưu & Chụp ảnh" },
  { time: "20:30", label: "Tiễn khách cảm tạ" },
] as const;

const DEFAULT_STORY: WeddingStoryMilestone[] = [
  {
    year: "Lần đầu",
    title: "Buổi trà sữa nhớ đời",
    content: "Vừa muốn ghi điểm lịch lãm, chú rể lại lóng ngóng làm văng trà sữa ngay buổi hẹn đầu.",
  },
  {
    year: "Ăn hỏi",
    title: "Bưng mâm quả đổ mồ hôi",
    content: "Ngày sang thưa chuyện hai họ, hồi hộp đến mức mồ hôi lấm tấm nhưng vẫn cười thật tươi.",
  },
  {
    year: "Cầu hôn",
    title: "Mở nhầm hộp nhẫn",
    content: "Chân thành quỳ xuống trao lời hẹn ước, chỉ tiếc hộp nhẫn lại xoay ngược về phía mình.",
  },
];

const STORY_IMAGES = [
  asset("cat-story-1-boba.webp"),
  asset("cat-story-2-mamqua.webp"),
  asset("cat-story-3-ring.webp"),
];

const RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent p-0",
  heading: "text-[#C43B2B]",
  subtext: "text-[#5C6B73]",
  card: "bg-transparent border-0 shadow-none p-0",
  input:
    "bg-[#FFF9F0] border border-[#EAD8C0] text-[#2E2522] placeholder:text-[#5C6B73]/80 focus:border-[#C43B2B] focus:ring-[#C43B2B]/15 rounded-xl",
  primaryBtn:
    "bg-[#C43B2B] hover:bg-[#A93123] text-[#FFF9F0] rounded-full border border-[#C43B2B]",
  outlineBtn:
    "bg-[#FFF9F0] hover:bg-[#F5E7D2] text-[#2E2522] border border-[#EAD8C0] rounded-full",
  alert: "bg-[#FBEFE0] border border-[#EAD8C0] text-[#2E2522]",
  badge: "bg-[#F5E7D2] text-[#C43B2B] border border-[#EAD8C0]",
  optionBg: "#FFF9F0",
  optionColor: "#2E2522",
};

const CREAM_BG_STYLE: React.CSSProperties = {
  backgroundColor: CREAM,
  backgroundImage: `url('${asset("bg-paper-warm.webp")}')`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

function WarmDoubleBorder() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-[10px] border border-[#C43B2B]/28" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[14px] border border-[#E58A3C]/30" />
    </>
  );
}

function LotusPawDivider({ width = 196 }: { width?: number }) {
  return (
    <img
      src={asset("divider-lantern-paw.webp")}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className="mx-auto h-auto object-contain opacity-92"
      style={{ width: `${width}px` }}
    />
  );
}

function SectionHeading({
  title,
  inView,
  immediate = false,
}: {
  title: string;
  inView: boolean;
  immediate?: boolean;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <ChateauSoftFade active={inView} immediate={immediate} delay={0.05} duration={0.65} y={8}>
        <h2
          className="text-[26px] leading-[1.24] font-bold tracking-[0.01em] text-[#C43B2B] sm:text-[29px]"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          {title}
        </h2>
      </ChateauSoftFade>
      <ChateauLineExpand
        active={inView}
        immediate={immediate}
        delay={0.14}
        className="mt-2.5 h-[1.5px] w-14 rounded-full bg-[#E58A3C]/75"
      />
    </div>
  );
}

function SafeCustomerImage({
  src,
  alt,
  className,
  fallbackBg = "#F5E7D2",
  loading = "lazy",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackBg?: string;
  loading?: "eager" | "lazy";
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    const el = imgRef.current;
    if (src && el && el.complete && el.naturalWidth === 0) {
      setFailedSrc(src);
    }
  }, [src]);

  const valid = Boolean(src && src.trim().length > 0 && failedSrc !== src);
  if (!valid) {
    return (
      <div
        aria-label={alt}
        className={cn("h-full w-full", className)}
        style={{ backgroundColor: fallbackBg }}
      />
    );
  }
  return (
    <img
      ref={imgRef}
      src={src!}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src ?? null)}
      className={className}
    />
  );
}

export default function MeoCamRuocDauTemplate({
  data,
  mode = "demo",
  guestName,
  isOpened: parentIsOpened = false,
  onOpenedChange,
  viewport = "phone",
  contained = false,
  inviteSlug,
  weddingSlug,
  invitationMode,
  initialStatus,
  initialPlusOnes,
  initialDiet,
  initialSongRequest,
  initialRideNeeded,
  externalMusicControl,
}: WeddingTemplateProps) {
  const experience = useInvitationExperience();
  const experienceRef = React.useRef(experience);
  React.useEffect(() => {
    experienceRef.current = experience;
  }, [experience]);

  const prefersReduced = useReducedMotion();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const coverOpeningRef = React.useRef(false);
  const onOpenedChangeRef = React.useRef(onOpenedChange);
  const settleTimerRef = React.useRef<number | null>(null);
  const stopAutoTimersRef = React.useRef<number[]>([]);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  const [lockedHeroHeight, setLockedHeroHeight] = React.useState<number | null>(null);
  const [coverOpening, setCoverOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(parentIsOpened);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  // Lock static Hero height once on mount without clamping rawH === 0 down to 600px
  React.useEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      const scroller = el?.closest('[class*="overflow-y-auto"]') as HTMLElement | null;
      const rawH = contained
        ? (scroller && scroller.clientHeight > 100 ? scroller.clientHeight : 0) ||
          (el?.parentElement && el.parentElement.clientHeight > 100 ? el.parentElement.clientHeight : 0) ||
          (el && el.clientHeight > 100 ? el.clientHeight : 0) ||
          (window.innerHeight > 100 ? window.innerHeight : 740)
        : window.innerHeight > 100
          ? window.innerHeight
          : 740;
      setLockedHeroHeight(Math.max(600, Math.min(980, Math.round(rawH))));
    };
    const t = window.setTimeout(measure, 0);
    return () => window.clearTimeout(t);
  }, [contained]);

  // Sync external parentIsOpened without cutting off active cover animation
  React.useEffect(() => {
    if (!parentIsOpened || coverGone || coverOpeningRef.current) return;
    const t = window.setTimeout(() => setCoverGone(true), 0);
    return () => window.clearTimeout(t);
  }, [parentIsOpened, coverGone]);

  // Cleanup timers on unmount
  React.useEffect(() => {
    const active = stopAutoTimersRef;
    return () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      active.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Preload #family & #map assets immediately when cover starts opening
  React.useEffect(() => {
    if (!coverOpening && !coverGone) return;
    [
      asset("cat-family-tea.webp"),
      asset("cat-map-vespa.webp"),
      asset("divider-lantern-paw.webp"),
    ].forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }, [coverOpening, coverGone]);

  const isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730;

  const handleStartOpen = React.useCallback(() => {
    if (coverOpeningRef.current || coverGone) return;
    coverOpeningRef.current = true;
    playCoverSfx("vintage-wax-letter");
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
      // Rest exactly 500ms after cover finishes before triggering auto-scroll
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

  // Gift lacquer box interaction (closed → open → VietQR GiftModal)
  const {
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal,
  } = useGiftBoxInteraction({ sfxType: "vintage-kraft-gift" });

  // Couple & event data
  const groomName = data.couple?.groomName || "Hoàng Nam";
  const brideName = data.couple?.brideName || "Lan Chi";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = splitParentNames(data.couple?.groomParents);
  const brideParents = splitParentNames(data.couple?.brideParents);
  const hostFirst = data.hostFirst === "bride" ? "bride" : "groom";

  const visibleEvents = getVisibleEvents(data);
  const primaryEvent = getNearestUpcomingEvent(visibleEvents, data.date);
  const targetIso = resolveEventIso(primaryEvent?.startsAt ?? data.date);
  const dateParts = React.useMemo(() => formatWeddingDateParts(targetIso), [targetIso]);
  const lunarText = React.useMemo(
    () => formatLunarDateClean(primaryEvent?.lunarDate),
    [primaryEvent?.lunarDate],
  );
  const countdown = useWeddingCountdown(targetIso);

  const calDate = React.useMemo(() => {
    const d = new Date(targetIso);
    if (Number.isNaN(d.getTime())) return new Date(2027, 2, 20);
    return d;
  }, [targetIso]);

  const calendarCells = React.useMemo(
    () => buildMonthCalendarCells(calDate.getFullYear(), calDate.getMonth(), true),
    [calDate],
  );

  const dressColors = React.useMemo(() => resolveDressColors(data, DEFAULT_DRESS, 3), [data]);
  const timelineItems = React.useMemo(
    () => resolveTimeline(data, DEFAULT_TIMELINE).slice(0, 6),
    [data],
  );
  const storyItems = React.useMemo(() => {
    const valid = data.story?.filter((s) => s.title?.trim() || s.content?.trim());
    return valid && valid.length > 0 ? valid : DEFAULT_STORY;
  }, [data.story]);

  const galleryLimit = data.plan === "free" ? 5 : 30;
  const galleryPhotos: TemplatePhotoItem[] = React.useMemo(
    () => (data.photos?.gallery ?? []).slice(0, galleryLimit),
    [data.photos?.gallery, galleryLimit],
  );

  const hidden = React.useMemo(() => new Set(data.hiddenSections ?? []), [data.hiddenSections]);
  const orderOf = React.useMemo(
    () => createSectionOrderLookup(data.sectionOrder, CANONICAL_SECTION_ORDER),
    [data.sectionOrder],
  );

  const displayGuest =
    guestName && guestName.trim().length > 0
      ? guestName.trim()
      : mode === "demo"
        ? data.ui?.defaultGuestName
        : null;

  const isReadOnlyPreview = mode === "demo" || mode === "preview";
  const resolvedExternalMusic = externalMusicControl ?? isReadOnlyPreview;
  const eyebrow = data.ui?.eyebrow?.trim() || "Thiệp mời tham dự lễ cưới";

  const familyParties =
    hostFirst === "bride"
      ? [
          {
            key: "bride",
            label: "Nhà Gái",
            parents: brideParents,
            role: data.couple?.brideTitle || "Ái Nữ",
            fullName: brideFullName,
          },
          {
            key: "groom",
            label: "Nhà Trai",
            parents: groomParents,
            role: data.couple?.groomTitle || "Trưởng Nam",
            fullName: groomFullName,
          },
        ]
      : [
          {
            key: "groom",
            label: "Nhà Trai",
            parents: groomParents,
            role: data.couple?.groomTitle || "Trưởng Nam",
            fullName: groomFullName,
          },
          {
            key: "bride",
            label: "Nhà Gái",
            parents: brideParents,
            role: data.couple?.brideTitle || "Ái Nữ",
            fullName: brideFullName,
          },
        ];

  const MainTag = contained ? "div" : "main";
  const isDesktop = viewport === "desktop" && !contained;
  const heroHeightStyle: React.CSSProperties = contained
    ? { height: lockedHeroHeight ? `${lockedHeroHeight}px` : "100%" }
    : lockedHeroHeight
      ? { height: `${lockedHeroHeight}px` }
      : { minHeight: "100svh" };

  return (
    <div
      ref={rootRef}
      data-template-id="meo-cam-ruoc-dau"
      className={cn(
        "relative mx-auto w-full min-w-0 overflow-x-hidden antialiased",
        isDesktop ? "max-w-[460px] shadow-2xl" : "max-w-[460px]",
        !coverGone
          ? contained
            ? "h-full overflow-hidden"
            : "h-screen-dvh max-h-full overflow-hidden"
          : contained
            ? "min-h-full"
            : "min-h-screen-dvh",
      )}
      style={{
        backgroundColor: CREAM,
        color: COCOA,
        fontFamily: BODY_FONT,
      }}
    >
      {/* ==================== BÌA CHÚ RỂ MÈO CAM ==================== */}
      {!coverGone && (
        <MeoCamCover
          guestName={displayGuest}
          eyebrow={eyebrow}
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

      {/* ==================== THÂN THIỆP (MOUNT SAU KHI MỞ BÌA) ==================== */}
      {coverGone && (
        <MainTag className="relative z-10 flex w-full flex-col">
          {/* ==============================================================
              (1) HERO — ĐIỂM NHẤN LỚN #1: ÁO DÀI CƯỚI VIỆT NAM
              ============================================================== */}
          <section
            id="hero"
            data-section="hero"
            className="relative flex w-full flex-col items-center justify-center overflow-hidden px-5 text-center"
            style={{
              ...CREAM_BG_STYLE,
              ...heroHeightStyle,
              order: -1,
              paddingTop: isCompactHero ? "18px" : "32px",
              paddingBottom: isCompactHero ? "18px" : "28px",
            }}
          >
            <WarmDoubleBorder />

            <div className="relative z-10 flex w-full flex-col items-center">
              <m.p
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#5C6B73]"
                style={{ fontFamily: BODY_FONT }}
              >
                {eyebrow}
              </m.p>

              {/* Tên CD–CR xếp 3 hàng dọc lướt nét mực trái → phải */}
              <h1
                className="mt-2 flex w-full flex-col items-center px-2 font-bold leading-[1.18] text-[#C43B2B]"
                style={{ fontFamily: DISPLAY_FONT }}
              >
                <InkSweepReveal active={coverGone} delay={0.12} duration={0.82}>
                  <span
                    className={cn(
                      "block break-words px-2 tracking-[0.01em]",
                      isCompactHero ? "text-[31px]" : "text-[39px]",
                    )}
                  >
                    {groomName}
                  </span>
                </InkSweepReveal>
                <m.span
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="my-0.5 block text-[20px] leading-none font-semibold italic text-[#E58A3C]"
                >
                  &amp;
                </m.span>
                <InkSweepReveal active={coverGone} delay={0.38} duration={0.82}>
                  <span
                    className={cn(
                      "block break-words px-2 tracking-[0.01em]",
                      isCompactHero ? "text-[31px]" : "text-[39px]",
                    )}
                  >
                    {brideName}
                  </span>
                </InkSweepReveal>
              </h1>

              {/* Chân dung Áo Dài cưới Việt Nam */}
              <m.div
                initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.72, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "mx-auto flex w-full items-center justify-center",
                  isCompactHero ? "mt-2 max-w-[206px]" : "mt-4 max-w-[286px]",
                )}
                style={{ aspectRatio: "512 / 620" }}
              >
                <m.img
                  src={asset("cat-hero-aodai.webp")}
                  alt={`Đôi mèo mặc áo dài cưới ${groomName} và ${brideName}`}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  animate={prefersReduced ? undefined : { y: [0, -4, 0] }}
                  transition={
                    prefersReduced
                      ? undefined
                      : { duration: 3.8, repeat: Infinity, ease: "easeInOut", delay: 0.9 }
                  }
                  className="h-full w-full object-contain"
                />
              </m.div>

              <m.div
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#E58A3C]/65 bg-[#FBEFE0]/92 px-4 py-1 text-[11.5px] font-semibold tracking-[0.14em] uppercase text-[#2E2522]"
                style={{ fontFamily: BODY_FONT }}
              >
                <span className="capitalize">{dateParts.weekday}</span>
                <span aria-hidden="true" className="text-[#C43B2B]">·</span>
                <span>{dateParts.dotDate}</span>
              </m.div>

              {lunarText && (
                <m.p
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-1.5 text-[12px] font-medium italic text-[#5C6B73]"
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  ({lunarText})
                </m.p>
              )}
            </div>
          </section>

          {/* ==============================================================
              (2) FAMILY — BÁO TIN HAI HỌ (VIGNETTE BƯNG TRÀ NHỎ GỌN)
              ============================================================== */}
          {!hidden.has("family") && (
            <section
              id="family"
              data-section="family"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("family") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[390px]">
                    <StorybookRise active={inView} delay={0} y={8} scale={0.94}>
                      <LotusPawDivider />
                    </StorybookRise>

                    <div className="mt-3">
                      <SectionHeading title="Trân Trọng Báo Tin" inView={inView} />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-y border-dashed border-[#EAD8C0] py-4">
                      {familyParties.map((party, idx) => (
                        <StorybookSideSlide
                          key={party.key}
                          active={inView}
                          from={idx === 0 ? "left" : "right"}
                          delay={0.14 + idx * 0.08}
                          className={cn(
                            "flex flex-col items-center px-1",
                            idx === 0 ? "border-r border-[#EAD8C0]" : "",
                          )}
                        >
                          <p
                            className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#E58A3C]"
                            style={{ fontFamily: BODY_FONT }}
                          >
                            {party.label}
                          </p>
                          <div className="mt-2 space-y-0.5 text-[12.5px] leading-[1.55] text-[#2E2522]">
                            {party.parents.length > 0 ? (
                              party.parents.map((line, i) => (
                                <p key={i} className="break-words">
                                  {line}
                                </p>
                              ))
                            ) : (
                              <p className="text-[#5C6B73]">Gia đình hai bên</p>
                            )}
                          </div>
                          <p
                            className="mt-2 text-[11px] italic text-[#5C6B73]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            {party.role}
                          </p>
                          <p
                            className="mt-0.5 break-words text-[16px] leading-[1.25] font-bold text-[#C43B2B]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            {party.fullName}
                          </p>
                        </StorybookSideSlide>
                      ))}
                    </div>

                    <StorybookRise active={inView} delay={0.28} y={14} scale={0.93}>
                      <img
                        src={asset("cat-family-tea.webp")}
                        alt="Đôi mèo bưng trà dâng hai họ"
                        loading="eager"
                        decoding="async"
                        className="mx-auto mt-4 h-auto w-[122px] object-contain"
                      />
                    </StorybookRise>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (3) MAP — THỜI GIAN & ĐỊA ĐIỂM (ICON VESPA GÓC PHẢI)
              ============================================================== */}
          {!hidden.has("map") && (
            <section
              id="map"
              data-section="map"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("map") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading title="Thời Gian & Địa Điểm" inView={inView} />

                    <div className="mt-10 space-y-4">
                      {visibleEvents.map((ev, idx) => {
                        const evParts = formatWeddingDateParts(resolveEventIso(ev.startsAt));
                        const evLunar = formatLunarDateClean(ev.lunarDate);
                        const mapsUrl = getEventDirectionsUrl(ev);
                        return (
                          <StorybookRise
                            key={ev.id || idx}
                            active={inView}
                            delay={0.12 + idx * 0.12}
                            y={16}
                            scale={0.98}
                          >
                            <div className="relative rounded-[20px] border border-[#EAD8C0] bg-[#FBEFE0]/92 p-5 text-center">
                              {idx === 0 && (
                                <m.img
                                  src={asset("cat-map-vespa.webp")}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  initial={prefersReduced ? false : { opacity: 0, x: 18, scale: 0.92 }}
                                  animate={
                                    prefersReduced
                                      ? { opacity: 1, x: 0, scale: 1 }
                                      : inView
                                        ? { opacity: 1, x: 0, scale: 1, y: [0, -3, 0] }
                                        : { opacity: 0, x: 18, scale: 0.92 }
                                  }
                                  transition={
                                    prefersReduced
                                      ? { duration: 0.15 }
                                      : {
                                          opacity: { duration: 0.55, delay: 0.25 },
                                          x: { duration: 0.65, delay: 0.25, ease: [0.22, 1, 0.36, 1] },
                                          scale: { duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] },
                                          y: { duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.8 },
                                        }
                                  }
                                  className="pointer-events-none absolute -top-10 right-1 h-auto w-[78px] object-contain drop-shadow-sm"
                                />
                              )}
                            <p
                              className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#E58A3C]"
                              style={{ fontFamily: BODY_FONT }}
                            >
                              {ev.title || "Lễ Thành Hôn"}
                            </p>
                            <p
                              className="mt-2 text-[22px] leading-[1.25] font-bold text-[#C43B2B]"
                              style={{ fontFamily: DISPLAY_FONT }}
                            >
                              {evParts.time} · {evParts.weekday}
                            </p>
                            <p className="mt-1 text-[13px] font-semibold text-[#2E2522]">
                              Ngày {evParts.day} tháng {evParts.month} năm {evParts.year}
                            </p>
                            {evLunar && (
                              <p
                                className="mt-0.5 text-[12px] italic text-[#5C6B73]"
                                style={{ fontFamily: DISPLAY_FONT }}
                              >
                                ({evLunar})
                              </p>
                            )}
                            {ev.venueName && (
                              <p className="mt-3 text-[14px] font-bold text-[#2E2522]">
                                {ev.venueName}
                              </p>
                            )}
                            {ev.venueAddress && (
                              <p className="mt-1 text-[13px] leading-[1.6] text-[#2E2522]/90">
                                {ev.venueAddress}
                              </p>
                            )}
                            {mapsUrl && (
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playInteractionSfx("card-flip")}
                                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C43B2B] px-5 py-2 text-[12px] font-bold tracking-[0.06em] text-[#FFF9F0] transition-colors hover:bg-[#A93123]"
                              >
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Xem chỉ đường</span>
                              </a>
                            )}
                            </div>
                          </StorybookRise>
                        );
                      })}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (4) STORY — 3 HÀNG NGANG SO LE GỌN ĐẸP (STANDARD+)
              ============================================================== */}
          {data.plan !== "free" && !hidden.has("story") && (
            <section
              id="story"
              data-section="story"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("story") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading title="Chuyện Chúng Mình" inView={inView} />

                    <div className="mt-6 space-y-4">
                      {storyItems.map((item, idx) => {
                        const storyImg = STORY_IMAGES[idx % STORY_IMAGES.length];
                        const flip = idx % 2 === 1;
                        return (
                          <StorybookSideSlide
                            key={`${item.year ?? ""}-${idx}`}
                            active={inView}
                            from={flip ? "right" : "left"}
                            delay={0.1 + idx * 0.14}
                          >
                            <article
                              className={cn(
                                "flex items-center gap-3.5 rounded-[18px] border border-[#EAD8C0] bg-[#FBEFE0]/88 p-3.5",
                                flip ? "flex-row-reverse text-right" : "flex-row text-left",
                              )}
                            >
                              <div className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-2xl bg-[#FFF9F0]/90 p-1">
                                <img
                                  src={storyImg}
                                  alt={item.title || "Câu chuyện tình yêu"}
                                  loading="lazy"
                                  decoding="async"
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p
                                  className="text-[10.5px] font-bold tracking-[0.15em] uppercase text-[#E58A3C]"
                                  style={{ fontFamily: BODY_FONT }}
                                >
                                  {item.year || `Mốc ${idx + 1}`}
                                </p>
                                {item.title && (
                                  <h3
                                    className="mt-0.5 text-balance text-[17.5px] leading-[1.25] font-bold text-[#C43B2B]"
                                    style={{ fontFamily: DISPLAY_FONT }}
                                  >
                                    {item.title}
                                  </h3>
                                )}
                                {item.content && (
                                  <ChateauWordReveal
                                    text={item.content}
                                    active={inView}
                                    delay={0.18 + idx * 0.12}
                                    className="mt-1 text-[12.5px] leading-[1.58] text-[#2E2522]"
                                  />
                                )}
                              </div>
                            </article>
                          </StorybookSideSlide>
                        );
                      })}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (5) DRESSCODE (ĐỒ TRUNG TÍNH!) & TIMELINE TỐI ĐA 6 KHUNG GIỜ
              ============================================================== */}
          {!hidden.has("dresscode") && (
            <section
              id="dresscode"
              data-section="dresscode"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("dresscode") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading title="Trang Phục & Lịch Trình" inView={inView} />

                    <div className="mt-5 flex items-center justify-center gap-4">
                      <StorybookSideSlide active={inView} from="left" delay={0.1}>
                        <img
                          src={asset("cat-dresscode-pose.webp")}
                          alt="Đôi mèo diện trang phục trung tính thanh lịch"
                          loading="lazy"
                          decoding="async"
                          className="h-auto w-[132px] shrink-0 object-contain"
                        />
                      </StorybookSideSlide>
                      <div className="flex flex-col items-center gap-2.5">
                        <p
                          className="text-[10.5px] font-bold tracking-[0.15em] uppercase text-[#E58A3C]"
                          style={{ fontFamily: BODY_FONT }}
                        >
                          Sắc màu gợi ý
                        </p>
                        <div className="flex items-center justify-center gap-3">
                          {dressColors.map((hex, idx) => (
                            <m.span
                              key={`${hex}-${idx}`}
                              initial={prefersReduced ? false : { opacity: 0, scale: 0.55 }}
                              animate={inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.55 }}
                              transition={{ duration: 0.45, delay: 0.22 + idx * 0.1, ease: [0.34, 1.35, 0.64, 1] }}
                              className="h-9 w-9 rounded-full border-2 border-[#EAD8C0] shadow-sm"
                              style={{ backgroundColor: hex }}
                              aria-label={`Màu trang phục ${idx + 1}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {timelineItems.length > 0 && (
                      <StorybookRise active={inView} delay={0.22} y={14} scale={0.98}>
                        <div className="mt-6 rounded-[20px] border border-[#EAD8C0] bg-[#FBEFE0]/92 p-5 text-left">
                          <p
                            className="mb-3 text-center text-[11px] font-bold tracking-[0.16em] uppercase text-[#E58A3C]"
                            style={{ fontFamily: BODY_FONT }}
                          >
                            Lịch Trình Ngày Vui
                          </p>
                          <ul className="divide-y divide-dashed divide-[#EAD8C0]">
                            {timelineItems.map((item, idx) => (
                              <m.li
                                key={`${item.time}-${idx}`}
                                initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                                animate={inView ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
                                transition={{ duration: 0.42, delay: 0.28 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                                className="flex items-baseline gap-4 py-2.5"
                              >
                                <span
                                  className="w-[56px] shrink-0 text-[16px] font-bold text-[#C43B2B]"
                                  style={{ fontFamily: DISPLAY_FONT }}
                                >
                                  {item.time}
                                </span>
                                <span className="text-[13.5px] leading-[1.45] text-[#2E2522]">
                                  {item.label}
                                </span>
                              </m.li>
                            ))}
                          </ul>
                        </div>
                      </StorybookRise>
                    )}
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (6) CALENDAR — VÒNG TAI MÈO ĐỎ SON RỖNG RUỘT & ĐẾM NGƯỢC
              ============================================================== */}
          {!hidden.has("calendar") && (
            <section
              id="calendar"
              data-section="calendar"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("calendar") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading
                      title={`Tháng ${calDate.getMonth() + 1} · ${calDate.getFullYear()}`}
                      inView={inView}
                    />

                    <StorybookRise active={inView} delay={0.12} y={14} scale={0.98}>
                      <div className="mt-5 rounded-[22px] border border-[#EAD8C0] bg-[#FBEFE0]/92 p-4">
                        <div className="grid grid-cols-7 gap-1 pb-2 text-[11px] font-bold uppercase text-[#5C6B73]">
                          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                            <span key={d}>{d}</span>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-y-2 text-[13px] font-semibold text-[#2E2522]">
                          {calendarCells.map((day, i) => {
                            const isTarget = day === calDate.getDate();
                            return (
                              <div
                                key={i}
                                className="relative flex h-9 items-center justify-center"
                              >
                                {isTarget && (
                                  <StorybookRingPop active={inView} delay={0.34}>
                                    <img
                                      src={asset("calendar-red-cat-ring.webp")}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      className="h-[38px] w-[38px] object-contain"
                                    />
                                  </StorybookRingPop>
                                )}
                                <span
                                  className={cn(
                                    "relative z-10",
                                    isTarget ? "font-bold text-[#C43B2B]" : "",
                                  )}
                                >
                                  {day ?? ""}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </StorybookRise>

                    <div className="mt-5 grid grid-cols-4 gap-2">
                      {[
                        { label: "Ngày", value: padCountdownUnit(countdown?.days ?? 0) },
                        { label: "Giờ", value: padCountdownUnit(countdown?.hours ?? 0) },
                        { label: "Phút", value: padCountdownUnit(countdown?.minutes ?? 0) },
                        { label: "Giây", value: padCountdownUnit(countdown?.seconds ?? 0) },
                      ].map((u, idx) => (
                        <StorybookRise
                          key={u.label}
                          active={inView}
                          delay={0.28 + idx * 0.06}
                          y={10}
                          scale={0.94}
                          className="rounded-2xl border border-[#EAD8C0] bg-[#FBEFE0]/92 py-2.5"
                        >
                          <p
                            className="text-[22px] leading-none font-bold text-[#C43B2B]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            {u.value}
                          </p>
                          <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5C6B73]">
                            {u.label}
                          </p>
                        </StorybookRise>
                      ))}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (7) GIFT — ĐIỂM NHẤN LỚN #3: TRÁP CƯỚI SƠN MÀI ĐỎ SON
              ============================================================== */}
          {!hidden.has("gift") && (
            <section
              id="gift"
              data-section="gift"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("gift") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[360px]">
                    <SectionHeading title="Quà Mừng" inView={inView} />

                    <StorybookRise active={inView} delay={0.14} y={14} scale={0.92}>
                      <m.button
                        type="button"
                        onClick={handleGiftClick}
                        aria-label="Chạm mở tráp quà mừng cưới"
                        animate={
                          isGiftOpening || prefersReduced
                            ? undefined
                            : { y: [0, -3, 0] }
                        }
                        transition={
                          isGiftOpening || prefersReduced
                            ? undefined
                            : { duration: 3.1, repeat: Infinity, ease: "easeInOut" }
                        }
                        className="group relative mx-auto mt-6 block w-[224px] cursor-pointer touch-manipulation border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C43B2B]"
                        style={{ aspectRatio: "540 / 488" }}
                      >
                        <img
                          src={asset("cat-gift-closed.webp")}
                          alt="Tráp quà mừng cưới sơn mài đỏ đóng kín"
                          loading="lazy"
                          decoding="async"
                          className={cn(
                            "h-full w-full object-contain transition-all duration-300",
                            isGiftOpening ? "scale-[1.03] opacity-0" : "opacity-100 group-hover:scale-[1.02]",
                          )}
                        />
                        <img
                          src={asset("cat-gift-open.webp")}
                          alt="Tráp quà mừng cưới bật nắp tỏa cánh sen"
                          loading="lazy"
                          decoding="async"
                          className={cn(
                            "pointer-events-none absolute inset-0 h-full w-full object-contain transition-all duration-300",
                            isGiftOpening ? "scale-[1.04] opacity-100" : "opacity-0",
                          )}
                        />
                      </m.button>
                    </StorybookRise>

                    <p className="mt-3 text-[12.5px] text-[#5C6B73]">
                      Chạm vào tráp quà để gửi lời chúc mừng cưới
                    </p>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (8) RSVP — XÁC NHẬN THAM DỰ (DUY NHẤT 1 id="rsvp")
              ============================================================== */}
          {!hidden.has("rsvp") && (
            <section
              data-section="rsvp"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("rsvp") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade rootMargin="0px 0px 100px 0px">
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[390px]">
                    <StorybookRise active={inView} delay={0.08} y={14} scale={0.94}>
                      <img
                        src={asset("cat-rsvp-check.webp")}
                        alt="Chú rể Mèo Cam đếm ngón tay bên sổ ghi danh"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none relative z-10 mx-auto -mb-4 h-auto w-[126px] object-contain"
                      />
                    </StorybookRise>
                    <div className="rounded-[22px] border border-dashed border-[#E58A3C]/60 bg-[#FBEFE0]/92 px-4 pt-6 pb-5 text-left">
                      <TemplateRsvpSection
                        data={data}
                        mode={mode}
                        tone="red"
                        contained={contained}
                        inviteSlug={inviteSlug}
                        weddingSlug={weddingSlug ?? data.weddingSlug}
                        invitationMode={invitationMode}
                        guestName={displayGuest ?? undefined}
                        initialStatus={initialStatus}
                        initialPlusOnes={initialPlusOnes}
                        initialDiet={initialDiet}
                        initialSongRequest={initialSongRequest}
                        initialRideNeeded={initialRideNeeded}
                        customTheme={RSVP_THEME}
                      />
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (9) ALBUM — CHỈ HIỆN KHI KHÁCH UPLOAD ẢNH CƯỚI THẬT
              ============================================================== */}
          {!hidden.has("album") && galleryPhotos.length > 0 && (
            <section
              id="album"
              data-section="album"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("album") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[390px]">
                    <SectionHeading title="Khoảnh Khắc Hạnh Phúc" inView={inView} />

                    <div className="mt-6 grid grid-cols-2 gap-3">
                      {galleryPhotos.map((photo, idx) => (
                        <button
                          key={photo.id || `${photo.url}-${idx}`}
                          type="button"
                          onClick={() => {
                            playInteractionSfx("card-flip");
                            setLightboxIndex(idx);
                          }}
                          className={cn(
                            "group cursor-pointer overflow-hidden rounded-xl border border-[#EAD8C0] bg-[#FFF9F0] p-1.5 shadow-sm transition-transform hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C43B2B]",
                            idx === 0 ? "col-span-2" : "",
                          )}
                        >
                          <div
                            className={cn(
                              "w-full overflow-hidden rounded-lg bg-[#F5E7D2]",
                              idx === 0 ? "aspect-[4/3]" : "aspect-square",
                            )}
                          >
                            <SafeCustomerImage
                              src={photo.url}
                              alt={`Ảnh cưới ${idx + 1}`}
                              className="h-full w-full object-cover object-[50%_18%]"
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (10) ALBUM QR — ĐỘC LẬP NGOÀI FOOTER + ĐÔI MÈO ĂN BÁNH CƯỚI
              ============================================================== */}
          {data.plan !== "free" && !hidden.has("albumQr") && (
            <section
              id="albumQr"
              data-section="albumQr"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...CREAM_BG_STYLE, order: orderOf("albumQr") }}
            >
              <WarmDoubleBorder />
              <ChateauCascade rootMargin="0px 0px 100px 0px">
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[360px]">
                    <StorybookRise active={inView} delay={0.08} y={14} scale={0.94}>
                      <img
                        src={asset("cat-album-2-feast.webp")}
                        alt="Đôi mèo nghỉ giải lao ăn bánh cưới phía trên mã QR album"
                        loading="lazy"
                        decoding="async"
                        className="mx-auto -mb-2 h-auto w-[226px] object-contain"
                      />
                    </StorybookRise>
                    <GuestAlbumQr
                      slug={weddingSlug ?? data.weddingSlug}
                      accentColor={VERMILION}
                      textColor={COCOA}
                    />
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              CLOSING / FOOTER — LỜI CẢM ƠN
              ============================================================== */}
          <footer
            id="closing"
            className="relative w-full overflow-hidden px-5 py-12 text-center"
            style={{ ...CREAM_BG_STYLE, order: 999 }}
          >
            <WarmDoubleBorder />
            <ChateauCascade rootMargin="0px 0px 120px 0px">
              {(inView) => (
                <div className="relative z-10 mx-auto max-w-[360px]">
                  <SectionHeading title="Lời Cảm Ơn" inView={inView} />

                  <ChateauWordReveal
                    text="Sự hiện diện và lời chúc phúc của quý vị là niềm vinh hạnh lớn lao đối với gia đình chúng tôi."
                    active={inView}
                    delay={0.14}
                    className="mx-auto mt-4 max-w-[300px] text-[13.5px] leading-[1.7] text-[#2E2522]"
                  />

                  <StorybookRise active={inView} delay={0.22} y={16} scale={0.94}>
                    <img
                      src={asset("cat-closing-wave.webp")}
                      alt="Đôi mèo vẫy tay cảm ơn khách mời"
                      loading="lazy"
                      decoding="async"
                      className="mx-auto mt-5 h-auto w-[166px] object-contain"
                    />
                  </StorybookRise>

                  <StorybookRise active={inView} delay={0.3} y={6} scale={0.94} className="mt-3">
                    <LotusPawDivider width={140} />
                  </StorybookRise>

                  <InkSweepReveal active={inView} delay={0.36} duration={0.82} className="mt-2.5">
                    <p
                      className="px-2 text-[25px] leading-[1.25] font-bold text-[#C43B2B]"
                      style={{ fontFamily: DISPLAY_FONT }}
                    >
                      {groomName}{" "}
                      <span className="font-semibold italic text-[#E58A3C]">&amp;</span>{" "}
                      {brideName}
                    </p>
                  </InkSweepReveal>
                </div>
              )}
            </ChateauCascade>
          </footer>
        </MainTag>
      )}

      {/* Nhạc nổi (tôn trọng ẩn music & externalMusicControl) */}
      {!resolvedExternalMusic && data.music && !hidden.has("music") && coverGone && (
        <div className="fixed right-4 bottom-4 z-40">
          <LiveMusicFloatingButton
            src={data.music.src}
            title={data.music.title}
            visible={coverGone}
            tone="red"
          />
        </div>
      )}

      {/* Modal Quà Mừng VietQR */}
      <GiftModal
        open={giftModalOpen}
        onClose={handleCloseModal}
        gift={data.gift}
        plan={data.plan}
        coupleName={`${groomName} & ${brideName}`}
        guestName={displayGuest ?? undefined}
        tone="red"
        wishAnchorId="rsvp"
      />

      {/* Lightbox xem ảnh cưới thật */}
      <TemplateLightboxModal
        photos={galleryPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
