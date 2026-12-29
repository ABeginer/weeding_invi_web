"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { m } from "motion/react";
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
  ChateauScriptReveal,
  ChateauSoftFade,
  ChateauWordReveal,
} from "../chateau-jardin-ivory/ChateauEditorialMotion";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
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
import { HoaiNiemEnvelopeCover } from "./HoaiNiemEnvelopeCover";

/* ============================================================
   HOÀI NIỆM SONG HỶ (hoai-niem-song-hy) — STANDARD EDITION
   Indochine Vintage Parchment, Emerald Linen & Tropical Song Hỷ
   ============================================================ */

const ASSET_BASE = "/templates/hoai-niem-song-hy";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-chonburi), "Chonburi", Georgia, serif';
const SCRIPT_FONT = 'var(--font-great-vibes), "Great Vibes", cursive';
const BODY_FONT = 'var(--font-lora), "Lora", Georgia, serif';

const EMERALD = "#1B4332";
const PARCHMENT = "#F3E4C2";
const CRIMSON = "#9E1B1E";
const INK = "#3A2C1E";

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

const DEFAULT_DRESS = ["#1B4332", "#9E1B1E", "#D4AF63"] as const;

const DEFAULT_TIMELINE = [
  { time: "16:30", label: "Đón tiếp quan khách & Chụp ảnh lưu niệm" },
  { time: "17:30", label: "Lễ thành hôn & Dâng rượu mừng" },
  { time: "18:00", label: "Khai tiệc chung vui cùng hai họ" },
  { time: "19:30", label: "Giao lưu văn nghệ & Chia sẻ lời chúc" },
  { time: "20:30", label: "Tiễn khách & Trao quà cảm tạ" },
] as const;

const DEFAULT_STORY: readonly WeddingStoryMilestone[] = [
  {
    year: "2021",
    title: "Lần đầu gặp gỡ",
    content:
      "Một buổi chiều mùa thu dịu nắng, cuộc trò chuyện tình cờ đã mở ra hành trình gắn bó dài lâu.",
  },
  {
    year: "2024",
    title: "Cùng nhau trưởng thành",
    content:
      "Đi qua nhiều mùa mưa nắng, sự lắng nghe và sẻ chia khiến cả hai thêm trân quý từng phút giây bên nhau.",
  },
  {
    year: "2027",
    title: "Chung một mái nhà",
    content:
      "Trong niềm vui đoàn tụ của hai gia đình, chúng mình trân trọng trao nhau lời hẹn trăm năm.",
  },
];

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const RSVP_CUSTOM_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent p-0",
  heading: "text-[#9E1B1E] font-normal",
  subtext: "text-[#7C6851]",
  card: "bg-transparent border-0 shadow-none p-0",
  input:
    "bg-[#FAF3E0]/85 border border-[#B89F74] text-[#3A2C1E] placeholder:text-[#7C6851]/80 focus:border-[#1B4332] focus:ring-[#1B4332]/20 rounded-xl",
  primaryBtn:
    "bg-[#9E1B1E] hover:bg-[#7E1416] text-[#FAF3E0] rounded-full border border-[#9E1B1E]",
  outlineBtn:
    "bg-[#FAF3E0] hover:bg-[#EADBB8] text-[#3A2C1E] border border-[#1B4332]/60 rounded-full",
  alert: "bg-[#EFE0BE] border border-[#B89F74] text-[#3A2C1E]",
  badge: "bg-[#EADBB8] text-[#1B4332] border border-[#B89F74]",
  optionBg: "#FAF3E0",
  optionColor: "#3A2C1E",
};

const PARCHMENT_BG_STYLE: React.CSSProperties = {
  backgroundColor: PARCHMENT,
  backgroundImage: `url('${asset("bg-paper-parchment.webp")}')`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const EMERALD_BG_STYLE: React.CSSProperties = {
  backgroundColor: EMERALD,
  backgroundImage: `url('${asset("bg-linen-emerald.webp")}')`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const FRAME_COORDS = {
  heroArch: { top: "3.24%", left: "5.38%", width: "89.23%", height: "93.13%" },
  stampWide: { top: "12.14%", left: "8.79%", width: "82.41%", height: "75.71%" },
  stampSquare: { top: "12.26%", left: "12.14%", width: "75.71%", height: "75.24%" },
  closingTropical: { top: "11.44%", left: "13.13%", width: "75.00%", height: "74.37%" },
} as const;

function DoubleFrameBorder({ tone = "emerald" }: { tone?: "emerald" | "gold" }) {
  const outer = tone === "emerald" ? "border-[#1B4332]/65" : "border-[#D4AF63]/55";
  const inner = tone === "emerald" ? "border-[#1B4332]/30" : "border-[#D4AF63]/25";
  return (
    <>
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-[10px] border", outer)} />
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-[14px] border", inner)} />
    </>
  );
}

function SafeCustomerImage({
  src,
  alt,
  className,
  fallbackBg = "#E8D7B4",
  loading = "lazy",
  fetchPriority,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackBg?: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const valid = Boolean(src && src.trim().length > 0 && failedSrc !== src);
  if (!valid) {
    return (
      <div
        aria-hidden="true"
        className={cn("h-full w-full", className)}
        style={{ backgroundColor: fallbackBg }}
      />
    );
  }
  return (
    <img
      src={src!}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onError={() => setFailedSrc(src!)}
      className={className}
    />
  );
}

function SectionHeading({
  scriptLabel,
  title,
  inView,
  immediate = false,
  dark = false,
  className,
}: {
  scriptLabel?: string;
  title: string;
  inView: boolean;
  immediate?: boolean;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      {scriptLabel && (
        <ChateauScriptReveal active={inView} immediate={immediate} delay={0.04} duration={0.7}>
          <p
            className={cn(
              "px-3 text-[28px] leading-[1.25] font-normal",
              dark ? "text-[#E9CF94]" : "text-[#7C6851]",
            )}
            style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
          >
            {scriptLabel}
          </p>
        </ChateauScriptReveal>
      )}
      <ChateauSoftFade active={inView} immediate={immediate} delay={0.14} duration={0.62} y={8}>
        <h2
          className={cn(
            "mt-0.5 px-2 text-[24px] leading-[1.25] font-normal tracking-[0.04em] uppercase sm:text-[26px]",
            dark ? "text-[#D4AF63]" : "text-[#9E1B1E]",
          )}
          style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
        >
          {title}
        </h2>
      </ChateauSoftFade>
      <ChateauLineExpand
        active={inView}
        immediate={immediate}
        delay={0.22}
        className={cn("mt-2.5 h-px w-20", dark ? "bg-[#D4AF63]" : "bg-[#1B4332]")}
      />
    </div>
  );
}

export default function HoaiNiemSongHyTemplate({
  data,
  mode = "demo",
  contained = false,
  viewport = "phone",
  isOpened: parentIsOpened = false,
  onOpenedChange,
  externalMusicControl,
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
  const experience = useInvitationExperience();
  const experienceRef = React.useRef(experience);
  React.useEffect(() => {
    experienceRef.current = experience;
  }, [experience]);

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
  const [heroActive, setHeroActive] = React.useState(parentIsOpened);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  // Lock static Hero height once on mount so iOS Safari/Messenger URL-bar resize never shifts text.
  // NEVER clamp rawH === 0 up to 600px (caused a -244px/-310px vertical jump at handoff!).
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
      const clamped = Math.max(600, Math.min(980, Math.round(rawH)));
      setLockedHeroHeight(clamped);
    };
    const t = window.setTimeout(measure, 0);
    return () => window.clearTimeout(t);
  }, [contained]);

  // Sync external parentIsOpened without cutting off active 3D envelope animation
  React.useEffect(() => {
    if (!parentIsOpened || coverGone || coverOpeningRef.current) return;
    const t = window.setTimeout(() => {
      setCoverGone(true);
      setHeroActive(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [parentIsOpened, coverGone]);

  // Cleanup timers on unmount
  React.useEffect(() => {
    const timersRef = stopAutoTimersRef;
    return () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Preload first body section (#family) assets immediately when cover starts opening
  React.useEffect(() => {
    if (!coverOpening && !coverGone) return;
    const urls = [
      asset("family-wedding-rings.webp"),
      asset("family-ruoc-dau.webp"),
      asset("closing-tropical-frame.webp"),
    ];
    urls.forEach((u) => {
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

  const handleCoverComplete = React.useCallback((stageHeightPx?: number) => {
    if (typeof stageHeightPx === "number" && stageHeightPx >= 500) {
      setLockedHeroHeight(Math.round(stageHeightPx));
    }
    setCoverGone(true);
    setHeroActive(true);
    coverOpeningRef.current = false;

    // Guarantee scrollY = 0 and rest exactly 500ms before auto-scroll starts
    if (contained) {
      const parentEl = rootRef.current?.parentElement;
      if (parentEl) {
        parentEl.scrollTo({ top: 0, behavior: "auto" });
      }
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    experienceRef.current?.stopAutoScroll(false);

    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    // Rest cleanly 500ms after handoff so below-fold sections finish mounting/painting before auto-scroll starts
    settleTimerRef.current = window.setTimeout(() => {
      try {
        window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
      } catch {
        // ignore
      }
    }, 500);
  }, [contained]);

  // Gift envelope interaction (closed → open → VietQR GiftModal)
  const {
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal,
  } = useGiftBoxInteraction({ sfxType: "vintage-kraft-gift" });

  // Data preparation
  const groomName = data.couple?.groomName || "Minh Quân";
  const brideName = data.couple?.brideName || "Ngọc Anh";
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
    if (Number.isNaN(d.getTime())) return new Date(2027, 0, 16);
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
    return valid && valid.length > 0 ? valid : [...DEFAULT_STORY];
  }, [data.story]);

  const galleryLimit = data.plan === "free" ? 5 : 30;
  const galleryPhotos: TemplatePhotoItem[] = React.useMemo(
    () => (data.photos?.gallery ?? []).slice(0, galleryLimit),
    [data.photos?.gallery, galleryLimit],
  );
  const heroPhotoUrl = data.photos?.heroUrl || galleryPhotos[0]?.url || "";
  const mapPhotoUrl = galleryPhotos[1]?.url || heroPhotoUrl;
  const closingPhotoUrl = galleryPhotos[2]?.url || galleryPhotos[0]?.url || heroPhotoUrl;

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
            role: data.couple?.brideTitle || "Trưởng Nữ",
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
            role: data.couple?.brideTitle || "Trưởng Nữ",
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

  // Shared Hero Card Face (100% IDENTICAL DOM & opacity inside the rising envelope slot AND final locked #hero
  // so there is ZERO blink, ZERO re-animation, and ZERO pixel jump at handoff!)
  const renderHeroCardFace = (_activeState: boolean, isRealSection: boolean) => {
    const inner = (
      <>
        <DoubleFrameBorder tone="emerald" />

        {/* Dấu bưu điện trái tim góc trên-trái */}
        <img
          src={asset("postmark-heart.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none absolute top-[16px] left-[16px] z-[2] w-[68px] opacity-55 mix-blend-multiply"
        />

        <div className="relative z-10 flex w-full flex-col items-center">
          <p
            className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#7C6851]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>

          <p
            className={cn(
              "mt-1 font-normal tracking-[0.06em] uppercase text-[#9E1B1E]",
              isCompactHero ? "text-[26px] leading-[1.15]" : "text-[32px] leading-[1.18]",
            )}
            style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
          >
            Đám Cưới
          </p>

          {/* Tên CD–CR xếp 3 hàng dọc chuẩn Vườn Thệ Ước (tĩnh 100% giữa bìa & Hero để 0 nháy lúc bàn giao) */}
          {isRealSection ? (
            <h1
              className="mt-1 flex w-full flex-col items-center px-2 font-normal leading-[1.25] text-[#1B4332]"
              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
            >
              <span
                className={cn(
                  "block px-3 leading-[1.24] break-words",
                  isCompactHero ? "text-[33px]" : "text-[39px]",
                )}
              >
                {groomName}
              </span>
              <span className="my-0.5 block text-[19px] leading-none text-[#9E1B1E]">&amp;</span>
              <span
                className={cn(
                  "block px-3 leading-[1.24] break-words",
                  isCompactHero ? "text-[33px]" : "text-[39px]",
                )}
              >
                {brideName}
              </span>
            </h1>
          ) : (
            <div
              className="mt-1 flex w-full flex-col items-center px-2 font-normal leading-[1.25] text-[#1B4332]"
              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
            >
              <span
                className={cn(
                  "block px-3 leading-[1.24] break-words",
                  isCompactHero ? "text-[33px]" : "text-[39px]",
                )}
              >
                {groomName}
              </span>
              <span className="my-0.5 block text-[19px] leading-none text-[#9E1B1E]">&amp;</span>
              <span
                className={cn(
                  "block px-3 leading-[1.24] break-words",
                  isCompactHero ? "text-[33px]" : "text-[39px]",
                )}
              >
                {brideName}
              </span>
            </div>
          )}

          {/* Cụm Song Hỷ Thiên Điểu hậu cảnh + Khung vòm ảnh cưới TO HƠN & nổi bật hơn */}
          <div
            className={cn(
              "relative mx-auto flex w-full items-center justify-center",
              isCompactHero ? "mt-2 max-w-[330px]" : "mt-3.5 max-w-[372px]",
            )}
            style={{ aspectRatio: "720 / 761" }}
          >
            <img
              src={asset("hero-song-hy-tropical.webp")}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full object-contain opacity-95"
            />

            {/* Khung vòm ảnh cưới khách hàng ở trung tâm (tăng từ 56% → 64%) */}
            <div
              className="relative z-10 w-[64%] drop-shadow-[0_14px_26px_rgba(27,67,50,0.3)]"
              style={{ aspectRatio: "520 / 771" }}
            >
              <div
                className="absolute z-0 overflow-hidden rounded-t-full bg-[#E8D7B4]"
                style={{
                  top: FRAME_COORDS.heroArch.top,
                  left: FRAME_COORDS.heroArch.left,
                  width: FRAME_COORDS.heroArch.width,
                  height: FRAME_COORDS.heroArch.height,
                }}
              >
                <SafeCustomerImage
                  src={heroPhotoUrl}
                  alt={`${groomName} & ${brideName}`}
                  loading="eager"
                  fetchPriority="high"
                  className="h-full w-full object-cover object-[50%_18%]"
                />
              </div>
              <img
                src={asset("hero-photo-arch.webp")}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="pointer-events-none relative z-10 h-full w-full object-contain"
              />
            </div>
          </div>

          <div
            className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-[#1B4332]/40 bg-[#FAF3E0]/85 px-4 py-1 text-[11px] font-medium tracking-[0.14em] uppercase text-[#1B4332]"
            style={{ fontFamily: BODY_FONT }}
          >
            <span className="capitalize">{dateParts.weekday}</span>
            <span aria-hidden="true" className="text-[#9E1B1E]">·</span>
            <span>{dateParts.dotDate}</span>
          </div>
        </div>
      </>
    );

    if (isRealSection) {
      return (
        <section
          id="hero"
          data-section="hero"
          className="relative flex w-full flex-col items-center justify-center overflow-hidden px-4 text-center"
          style={{
            ...PARCHMENT_BG_STYLE,
            ...heroHeightStyle,
            order: -1,
            paddingTop: isCompactHero ? "22px" : "34px",
            paddingBottom: isCompactHero ? "20px" : "32px",
          }}
        >
          {inner}
        </section>
      );
    }

    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 text-center"
        style={{
          ...PARCHMENT_BG_STYLE,
          paddingTop: isCompactHero ? "22px" : "34px",
          paddingBottom: isCompactHero ? "20px" : "32px",
        }}
      >
        {inner}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      data-template-id="hoai-niem-song-hy"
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
        backgroundColor: PARCHMENT,
        color: INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* ==================== BÌA PHONG BÌ 3D 2 PHA + TRƯỢT LIỀN MẠCH VÀO HERO ==================== */}
      {!coverGone && (
        <HoaiNiemEnvelopeCover
          guestName={displayGuest}
          eyebrow={eyebrow}
          contained={contained}
          isCompact={isCompactHero}
          lockedHeight={lockedHeroHeight}
          opening={coverOpening}
          renderHeroCard={(expanded) => renderHeroCardFace(expanded, false)}
          onStartOpen={handleStartOpen}
          onComplete={handleCoverComplete}
        />
      )}

      {/* ==================== THÂN THIỆP (MOUNT SAU KHI MỞ BÌA) ==================== */}
      {coverGone && (
        <MainTag className="relative z-10 flex w-full flex-col">
          {/* ==============================================================
              (1) HERO — KHUNG VÒM CỔ ĐIỂN & SONG HỶ NHIỆT ĐỚI
              ============================================================== */}
          {renderHeroCardFace(heroActive, true)}

          {/* ==============================================================
              (2) FAMILY — THÔNG TIN HAI GIA ĐÌNH & ĐOÀN RƯỚC DÂU MÀU NƯỚC
              ============================================================== */}
          {!hidden.has("family") && (
            <section
              id="family"
              data-section="family"
              className="relative w-full overflow-hidden px-4 py-11 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("family") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[390px]">
                    {/* Dải băng đỏ son Nhà Trai / Nhà Gái */}
                    <div className="mx-1 grid grid-cols-2 divide-x divide-[#D4AF63]/50 rounded-sm bg-[#9E1B1E] py-2 text-[#FAF3E0] shadow-sm">
                      {familyParties.map((party) => (
                        <div
                          key={party.key}
                          className="text-[12px] font-normal tracking-[0.14em] uppercase"
                          style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                        >
                          {party.label}
                        </div>
                      ))}
                    </div>

                    {/* Tên phụ huynh hai bên */}
                    <div className="mt-4 grid grid-cols-2 gap-3 px-2">
                      {familyParties.map((party) => (
                        <div key={party.key} className="space-y-0.5 text-[12px] leading-relaxed text-[#3A2C1E]">
                          {party.parents.length > 0 ? (
                            party.parents.map((line, i) => (
                              <p key={i} className="font-medium break-words">
                                {line}
                              </p>
                            ))
                          ) : (
                            <p className="text-[#7C6851]">Song thân</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <ChateauSoftFade active={inView} delay={0.1} duration={0.6} y={6}>
                      <p className="mt-6 text-[11px] font-medium tracking-[0.16em] uppercase text-[#7C6851]">
                        Trân trọng báo tin lễ thành hôn
                      </p>
                    </ChateauSoftFade>

                    {/* Tên cô dâu chú rể + Nhẫn cưới màu nước ở giữa */}
                    <div className="mt-3 flex flex-col items-center gap-2">
                      <ChateauSoftFade active={inView} delay={0.16} duration={0.65} y={8}>
                        <p
                          className="px-2 text-[22px] leading-[1.2] font-normal text-[#9E1B1E] break-words sm:text-[24px]"
                          style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                        >
                          {familyParties[0].fullName}
                        </p>
                        <p
                          className="text-[20px] leading-[1.2] font-normal text-[#7C6851]"
                          style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                        >
                          {familyParties[0].role}
                        </p>
                      </ChateauSoftFade>

                      <img
                        src={asset("family-wedding-rings.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className="my-1 w-[82px] object-contain"
                      />

                      <ChateauSoftFade active={inView} delay={0.28} duration={0.65} y={8}>
                        <p
                          className="px-2 text-[22px] leading-[1.2] font-normal text-[#9E1B1E] break-words sm:text-[24px]"
                          style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                        >
                          {familyParties[1].fullName}
                        </p>
                        <p
                          className="text-[20px] leading-[1.2] font-normal text-[#7C6851]"
                          style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                        >
                          {familyParties[1].role}
                        </p>
                      </ChateauSoftFade>
                    </div>

                    {lunarText && (
                      <p className="mt-5 text-[12px] italic text-[#7C6851]">
                        (Tức ngày {lunarText})
                      </p>
                    )}

                    {/* Dải tranh màu nước đoàn rước dâu neo đáy section */}
                    <ChateauSoftFade active={inView} delay={0.34} duration={0.75} y={10}>
                      <img
                        src={asset("family-ruoc-dau.webp")}
                        alt="Đoàn rước dâu màu nước"
                        loading="eager"
                        decoding="async"
                        className="mx-auto mt-6 w-[96%] object-contain"
                      />
                    </ChateauSoftFade>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (3) MAP — THÔNG TIN TIỆC CƯỚI & BẢN ĐỒ (HỖ TRỢ ĐA SỰ KIỆN)
              ============================================================== */}
          {!hidden.has("map") && (
            <section
              id="map"
              data-section="map"
              className="relative w-full overflow-hidden px-5 py-12 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("map") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <img
                src={asset("postmark-heart.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute top-[20px] left-[20px] z-[2] w-[86px] opacity-65 mix-blend-multiply"
              />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading
                      scriptLabel="Trân trọng kính mời"
                      title="Thông Tin Tiệc Cưới"
                      inView={inView}
                    />

                    {/* Khung nhiệt đới hiển thị ảnh cưới khách tải lên */}
                    <div
                      className="relative mx-auto mt-6 w-full max-w-[320px]"
                      style={{ aspectRatio: "640 / 437" }}
                    >
                      <div
                        className="absolute z-0 overflow-hidden bg-[#E8D7B4]"
                        style={{
                          top: FRAME_COORDS.closingTropical.top,
                          left: FRAME_COORDS.closingTropical.left,
                          width: FRAME_COORDS.closingTropical.width,
                          height: FRAME_COORDS.closingTropical.height,
                        }}
                      >
                        <SafeCustomerImage
                          src={mapPhotoUrl}
                          alt="Ảnh tiệc cưới"
                          className="h-full w-full object-cover object-[50%_18%]"
                        />
                      </div>
                      <img
                        src={asset("closing-tropical-frame.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none relative z-10 h-full w-full object-contain"
                      />
                    </div>

                    {displayGuest && (
                      <p
                        className="mt-4 text-[26px] leading-[1.2] font-normal text-[#1B4332]"
                        style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                      >
                        {displayGuest}
                      </p>
                    )}

                    <div className="mt-5 space-y-4">
                      {visibleEvents.map((evt, idx) => {
                        const evtParts = formatWeddingDateParts(evt.startsAt || targetIso);
                        const mapUrl = getEventDirectionsUrl(evt);
                        return (
                          <div
                            key={evt.id ?? idx}
                            className="rounded-lg border border-[#1B4332]/25 bg-[#FAF3E0]/75 px-4 py-5 shadow-xs"
                          >
                            <p
                              className="text-[19px] leading-[1.25] font-normal text-[#9E1B1E]"
                              style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                            >
                              {evt.title || "Tiệc Cưới"}
                            </p>
                            {evt.venueName && (
                              <p className="mt-1.5 text-[14px] font-semibold text-[#1B4332]">
                                {evt.venueName}
                              </p>
                            )}
                            {evt.venueAddress && (
                              <p className="mt-1 text-[13px] leading-relaxed text-[#7C6851]">
                                {evt.venueAddress}
                              </p>
                            )}

                            {/* Khối đỏ son ngày/tháng/năm + giờ đón khách */}
                            <div className="mx-auto mt-3.5 inline-flex items-center gap-3 rounded-md bg-[#9E1B1E] px-4 py-2 text-[#FAF3E0] shadow-xs">
                              <span className="text-[12px] tracking-[0.1em] uppercase">
                                {evtParts.time || "18:00"}
                              </span>
                              <span aria-hidden="true" className="h-4 w-px bg-[#D4AF63]/60" />
                              <span
                                className="text-[15px] font-normal tracking-[0.06em]"
                                style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                              >
                                {evtParts.dotDate}
                              </span>
                            </div>

                            {mapUrl && (
                              <div className="mt-4">
                                <a
                                  href={mapUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#1B4332] px-6 py-2 text-[12px] font-medium tracking-[0.12em] uppercase text-[#FAF3E0] transition-colors hover:bg-[#9E1B1E]"
                                >
                                  <MapPin className="h-3.5 w-3.5" />
                                  <span>Chỉ đường đến tiệc cưới</span>
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (4) STORY — CHUYỆN CHÚNG MÌNH (DẠNG THƯ TAY DÒNG KẺ)
              ============================================================== */}
          {!hidden.has("story") && (
            <section
              id="story"
              data-section="story"
              className="relative w-full overflow-hidden px-6 py-12"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("story") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <img
                src={asset("postmark-heart.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute top-[20px] right-[18px] z-[2] w-[80px] opacity-60 mix-blend-multiply"
              />
              <img
                src={asset("botanical-bird-of-paradise.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute bottom-[-8px] left-[-12px] z-[2] w-[96px] opacity-80"
              />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[360px]">
                    <SectionHeading
                      scriptLabel="Hành trình yêu thương"
                      title="Chuyện Chúng Mình"
                      inView={inView}
                    />

                    <div className="mt-8 space-y-6 border-l border-[#9E1B1E]/35 pl-5">
                      {storyItems.map((milestone, idx) => (
                        <div
                          key={`${milestone.year ?? idx}-${idx}`}
                          className="relative border-b border-[#B89F74]/45 pb-5 last:border-b-0 last:pb-0"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute top-2 -left-[25px] h-2.5 w-2.5 rounded-full border border-[#D4AF63] bg-[#9E1B1E]"
                          />
                          {milestone.year && (
                            <p
                              className="text-[13px] font-normal tracking-[0.14em] text-[#9E1B1E]"
                              style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                            >
                              {milestone.year}
                            </p>
                          )}
                          {milestone.title && (
                            <p
                              className="mt-0.5 text-[24px] leading-[1.25] font-normal text-[#1B4332]"
                              style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                            >
                              {milestone.title}
                            </p>
                          )}
                          {milestone.content && (
                            <ChateauWordReveal
                              text={milestone.content}
                              active={inView}
                              delay={0.12 + idx * 0.12}
                              className="mt-1.5 text-[13.5px] leading-[1.7] text-[#3A2C1E]"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (5) DRESSCODE + TIMELINE (TỐI ĐA 6 MỐC) — NỀN XANH LỤC BẢO
              ============================================================== */}
          {!hidden.has("dresscode") && (
            <section
              id="dresscode"
              data-section="dresscode"
              className="relative w-full overflow-hidden px-6 py-12 text-center text-[#FAF3E0]"
              style={{ ...EMERALD_BG_STYLE, order: orderOf("dresscode") }}
            >
              <DoubleFrameBorder tone="gold" />
              <img
                src={asset("botanical-tropical-corner.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute top-0 right-0 z-[2] w-[124px] opacity-90"
              />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[360px]">
                    <SectionHeading
                      scriptLabel="Sắc màu ngày vui"
                      title="Trang Phục"
                      inView={inView}
                      dark
                    />

                    {/* 3 vòng tròn màu động từ dữ liệu khách hàng */}
                    <div className="mt-6 flex items-center justify-center gap-5">
                      {dressColors.map((hex, i) => (
                        <m.div
                          key={`${hex}-${i}`}
                          initial={{ opacity: 0, scale: 0.78 }}
                          animate={inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.78 }}
                          transition={{ duration: 0.5, delay: 0.15 + i * 0.1, ease: EASE_EDITORIAL }}
                          className="h-14 w-14 rounded-full border-2 border-[#D4AF63] shadow-[0_8px_18px_rgba(0,0,0,0.32)]"
                          style={{ backgroundColor: hex }}
                          aria-label={`Màu trang phục ${hex}`}
                        />
                      ))}
                    </div>

                    {/* Timeline tối đa 6 khung giờ */}
                    {timelineItems.length > 0 && (
                      <div className="mt-9 border-t border-[#D4AF63]/35 pt-7">
                        <p
                          className="text-[20px] font-normal tracking-[0.06em] uppercase text-[#D4AF63]"
                          style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                        >
                          Lịch Trình
                        </p>
                        <div className="mt-5 space-y-3 text-left">
                          {timelineItems.map((item, idx) => (
                            <div
                              key={item.id ?? `${item.time}-${idx}`}
                              className="flex items-baseline gap-4 border-b border-[#D4AF63]/20 pb-2.5 last:border-b-0"
                            >
                              <span
                                className="w-[58px] shrink-0 text-[14px] font-normal tracking-[0.04em] text-[#E9CF94]"
                                style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                              >
                                {item.time}
                              </span>
                              <span className="text-[13.5px] leading-snug text-[#FAF3E0]/95">
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (6) CALENDAR — LỊCH THÁNG VÒNG TIM & ĐẾM NGƯỢC
              ============================================================== */}
          {!hidden.has("calendar") && (
            <section
              id="calendar"
              data-section="calendar"
              className="relative w-full overflow-hidden px-5 py-12 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("calendar") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <img
                src={asset("postmark-heart.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute top-[20px] right-[18px] z-[2] w-[80px] opacity-60 mix-blend-multiply"
              />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[350px]">
                    <SectionHeading
                      scriptLabel="Lưu giữ ngày lành"
                      title={`Tháng ${String(calDate.getMonth() + 1).padStart(2, "0")} · ${calDate.getFullYear()}`}
                      inView={inView}
                    />

                    {/* Lưới lịch 7 cột */}
                    <div className="mt-6 rounded-xl border border-[#1B4332]/25 bg-[#FAF3E0]/80 p-4 shadow-xs">
                      <div className="grid grid-cols-7 gap-1 text-[11px] font-semibold tracking-wider text-[#1B4332]">
                        {WEEKDAY_LABELS.map((w) => (
                          <div key={w} className="py-1">
                            {w}
                          </div>
                        ))}
                      </div>
                      <div className="mt-1 grid grid-cols-7 gap-1 text-[13px] text-[#3A2C1E]">
                        {calendarCells.map((day, idx) => {
                          const isWeddingDay = day === calDate.getDate();
                          return (
                            <div
                              key={idx}
                              className="relative flex h-9 items-center justify-center"
                            >
                              {isWeddingDay && (
                                <img
                                  src={asset("calendar-heart-ring.webp")}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  decoding="async"
                                  className="pointer-events-none absolute inset-[-5px] m-auto h-[42px] w-[42px] object-contain"
                                />
                              )}
                              <span
                                className={cn(
                                  "relative z-10",
                                  isWeddingDay && "font-bold text-[#9E1B1E]",
                                )}
                              >
                                {day ?? ""}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Đếm ngược 4 cột */}
                    <div className="mt-7">
                      <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#7C6851]">
                        Còn lại
                      </p>
                      <div className="mt-3 grid grid-cols-4 gap-2">
                        {[
                          { label: "Ngày", val: padCountdownUnit(countdown?.days ?? 0) },
                          { label: "Giờ", val: padCountdownUnit(countdown?.hours ?? 0) },
                          { label: "Phút", val: padCountdownUnit(countdown?.minutes ?? 0) },
                          { label: "Giây", val: padCountdownUnit(countdown?.seconds ?? 0) },
                        ].map((unit) => (
                          <div
                            key={unit.label}
                            className="rounded-lg border border-[#D4AF63]/60 bg-[#FAF3E0]/85 py-2.5 shadow-xs"
                          >
                            <p
                              className="text-[24px] leading-none font-normal text-[#9E1B1E]"
                              style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
                            >
                              {unit.val}
                            </p>
                            <p className="mt-1 text-[10px] tracking-[0.12em] uppercase text-[#7C6851]">
                              {unit.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (7) GIFT — QUÀ MỪNG (PHONG BÌ ĐÓNG → MỞ KÍCH HOẠT VIETQR MODAL)
              ============================================================== */}
          {!hidden.has("gift") && (
            <section
              id="gift"
              data-section="gift"
              className="relative w-full overflow-hidden px-5 py-12 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("gift") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[360px]">
                    <SectionHeading
                      scriptLabel="Gửi chút yêu thương"
                      title="Quà Mừng"
                      inView={inView}
                    />

                    <button
                      type="button"
                      data-gift-trigger="true"
                      onClick={handleGiftClick}
                      aria-label="Chạm mở phong bì quà mừng"
                      className="group relative mx-auto mt-6 block w-[78%] max-w-[280px] cursor-pointer touch-manipulation border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B1E]"
                      style={{ aspectRatio: "560 / 450" }}
                    >
                      <img
                        src={asset("gift-envelope-closed.webp")}
                        alt="Phong bì mừng cưới"
                        loading="lazy"
                        decoding="async"
                        className={cn(
                          "absolute inset-0 h-full w-full object-contain transition-all duration-300",
                          isGiftOpening ? "scale-105 opacity-0" : "opacity-100 group-hover:scale-[1.03]",
                        )}
                      />
                      <img
                        src={asset("gift-envelope-open.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className={cn(
                          "absolute inset-0 h-full w-full object-contain transition-all duration-300",
                          isGiftOpening ? "scale-105 opacity-100" : "opacity-0",
                        )}
                      />
                    </button>

                    <p className="mt-4 text-[12px] tracking-[0.12em] uppercase text-[#7C6851]">
                      Chạm phong bì để gửi lời chúc &amp; mừng cưới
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
              className="relative w-full overflow-hidden px-5 py-12"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("rsvp") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <img
                src={asset("postmark-heart.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute top-[20px] right-[18px] z-[2] w-[80px] opacity-60 mix-blend-multiply"
              />
              <img
                src={asset("botanical-bird-of-paradise.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute bottom-[-8px] left-[-14px] z-[2] w-[92px] opacity-75"
              />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading
                      scriptLabel="Hân hạnh đón tiếp"
                      title="Xác nhận tham dự"
                      inView={inView}
                      className="mb-5"
                    />
                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="emerald"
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
                      customTheme={RSVP_CUSTOM_THEME}
                    />
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (9) ALBUM — KHOẢNH KHẮC HẠNH PHÚC (KHUNG TEM THƯ RĂNG CƯA)
              ============================================================== */}
          {!hidden.has("album") && galleryPhotos.length > 0 && (
            <section
              id="album"
              data-section="album"
              className="relative w-full overflow-hidden px-5 py-12 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("album") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <ChateauCascade>
                {(inView) => (
                  <div className="relative z-10 mx-auto max-w-[380px]">
                    <SectionHeading
                      scriptLabel="Khoảnh khắc"
                      title="Hạnh Phúc"
                      inView={inView}
                    />

                    {/* Ảnh chính đầu tiên trong khung tem thư ngang */}
                    <button
                      type="button"
                      onClick={() => {
                        playInteractionSfx("card-flip");
                        setLightboxIndex(0);
                      }}
                      aria-label="Xem ảnh cưới 1"
                      className="relative mx-auto mt-6 block w-full max-w-[340px] cursor-pointer border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                      style={{ aspectRatio: "580 / 420" }}
                    >
                      <div
                        className="absolute z-0 overflow-hidden bg-[#E8D7B4]"
                        style={{
                          top: FRAME_COORDS.stampWide.top,
                          left: FRAME_COORDS.stampWide.left,
                          width: FRAME_COORDS.stampWide.width,
                          height: FRAME_COORDS.stampWide.height,
                        }}
                      >
                        <SafeCustomerImage
                          src={galleryPhotos[0].url}
                          alt={galleryPhotos[0].alt || "Ảnh cưới 1"}
                          className="h-full w-full object-cover object-[50%_18%]"
                        />
                      </div>
                      <img
                        src={asset("album-stamp-wide.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none relative z-10 h-full w-full object-contain drop-shadow-[0_10px_20px_rgba(27,67,50,0.18)]"
                      />
                      <img
                        src={asset("postmark-heart.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute top-[-14px] right-[-10px] z-20 w-[76px] rotate-6 opacity-75 mix-blend-multiply"
                      />
                    </button>

                    {/* Lưới 2×2 khung tem thư vuông */}
                    {galleryPhotos.length > 1 && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {galleryPhotos.slice(1).map((photo, idx) => (
                          <button
                            key={`${photo.url}-${idx}`}
                            type="button"
                            onClick={() => {
                              playInteractionSfx("card-flip");
                              setLightboxIndex(idx + 1);
                            }}
                            aria-label={`Xem ảnh cưới ${idx + 2}`}
                            className="relative block w-full cursor-pointer border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                            style={{ aspectRatio: "420 / 424" }}
                          >
                            <div
                              className="absolute z-0 overflow-hidden bg-[#E8D7B4]"
                              style={{
                                top: FRAME_COORDS.stampSquare.top,
                                left: FRAME_COORDS.stampSquare.left,
                                width: FRAME_COORDS.stampSquare.width,
                                height: FRAME_COORDS.stampSquare.height,
                              }}
                            >
                              <SafeCustomerImage
                                src={photo.url}
                                alt={photo.alt || `Ảnh cưới ${idx + 2}`}
                                className="h-full w-full object-cover object-[50%_18%]"
                              />
                            </div>
                            <img
                              src={asset("album-stamp-square.webp")}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="pointer-events-none relative z-10 h-full w-full object-contain drop-shadow-[0_6px_14px_rgba(27,67,50,0.16)]"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ==============================================================
              (10) ALBUM QR — ĐỘC LẬP NGOÀI FOOTER (STANDARD+)
              ============================================================== */}
          {data.plan !== "free" && !hidden.has("albumQr") && (
            <section
              id="albumQr"
              data-section="albumQr"
              className="relative w-full overflow-hidden px-5 py-10 text-center"
              style={{ ...PARCHMENT_BG_STYLE, order: orderOf("albumQr") }}
            >
              <DoubleFrameBorder tone="emerald" />
              <div className="relative z-10 mx-auto max-w-[360px]">
                <GuestAlbumQr
                  slug={weddingSlug ?? data.weddingSlug}
                  accentColor={CRIMSON}
                  textColor={EMERALD}
                />
              </div>
            </section>
          )}

          {/* ==============================================================
              CLOSING FOOTER — LỜI CẢM ƠN & KHUNG NHIỆT ĐỚI
              ============================================================== */}
          <footer
            id="closing"
            data-section="closing"
            className="relative w-full overflow-hidden px-5 py-12 text-center"
            style={{ ...PARCHMENT_BG_STYLE, order: 999 }}
          >
            <DoubleFrameBorder tone="emerald" />
            <ChateauCascade>
              {(inView) => (
                <div className="relative z-10 mx-auto max-w-[360px]">
                  <SectionHeading
                    scriptLabel="Từ tận đáy lòng"
                    title="Lời Cảm Ơn"
                    inView={inView}
                  />

                  <ChateauWordReveal
                    text="Sự hiện diện và lời chúc phúc của quý vị là niềm vinh hạnh lớn lao đối với gia đình chúng tôi."
                    active={inView}
                    delay={0.18}
                    className="mx-auto mt-4 max-w-[300px] text-[13.5px] leading-[1.7] text-[#3A2C1E]"
                  />

                  <div
                    className="relative mx-auto mt-6 w-full max-w-[316px]"
                    style={{ aspectRatio: "640 / 437" }}
                  >
                    <div
                      className="absolute z-0 overflow-hidden bg-[#E8D7B4]"
                      style={{
                        top: FRAME_COORDS.closingTropical.top,
                        left: FRAME_COORDS.closingTropical.left,
                        width: FRAME_COORDS.closingTropical.width,
                        height: FRAME_COORDS.closingTropical.height,
                      }}
                    >
                      <SafeCustomerImage
                        src={closingPhotoUrl}
                        alt={`${groomName} & ${brideName}`}
                        className="h-full w-full object-cover object-[50%_18%]"
                      />
                    </div>
                    <img
                      src={asset("closing-tropical-frame.webp")}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none relative z-10 h-full w-full object-contain"
                    />
                  </div>

                  <p
                    className="mt-5 px-2 text-[32px] leading-[1.25] font-normal text-[#9E1B1E]"
                    style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
                  >
                    {groomName} &amp; {brideName}
                  </p>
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
            tone="emerald"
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
        tone="olive"
        wishAnchorId="rsvp"
      />

      {/* Lightbox xem ảnh lớn */}
      <TemplateLightboxModal
        photos={galleryPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
