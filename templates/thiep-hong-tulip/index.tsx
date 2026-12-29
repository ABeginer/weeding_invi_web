"use client";

import * as React from "react";
import { Clock, MapPin } from "lucide-react";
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
import { TulipEnvelopeCover } from "./TulipEnvelopeCover";

/* ============================================================
   THIỆP HỒNG TULIP (thiep-hong-tulip) — STANDARD EDITION
   Faithful reproduction of Canva design DAHesd1yMMg (3 pages)
   ============================================================ */

const ASSET_BASE = "/templates/thiep-hong-tulip";
const ASSET_VER = "3";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

/** Đổi sang true nếu khách muốn dùng tiêu đề tiếng Việt "NGÀY chung ĐÔI". */
const USE_VIETNAMESE_HERO_HEADING = false;

const DISPLAY_FONT = 'var(--font-viaoda), "Viaoda Libre", Georgia, serif';
const SERIF_FONT =
  'var(--font-cormorant), "Cormorant Garamond", Georgia, serif';
const CONDENSED_FONT =
  'var(--font-playfair), "Playfair Display", Georgia, serif';
const SCRIPT_FONT =
  'var(--font-alex-brush), "Alex Brush", var(--font-pinyon-script), cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const PAPER_BG = "#FFFAF1";
const CRIMSON = "#960E0C";
const DUSTY_ROSE = "#D08683";
const ANTIQUE_GOLD = "#91621E";
const OVAL_GOLD = "#A99164";

const DEFAULT_DRESS = ["#960E0C", "#F3C1CE", "#FFFAF1"] as const;

const DEFAULT_TIMELINE = [
  { time: "17:00", label: "Đón khách & Chụp ảnh lưu niệm" },
  { time: "18:00", label: "Nghi thức Lễ Thành Hôn" },
  { time: "18:30", label: "Khai tiệc & Nâng ly chúc phúc" },
  { time: "19:45", label: "Giao lưu & Chia sẻ niềm vui" },
  { time: "21:00", label: "Tiễn khách & Trao quà cảm tạ" },
] as const;

const DEFAULT_STORY: WeddingStoryMilestone[] = [
  {
    year: "2021",
    title: "Lần đầu gặp gỡ",
    content:
      "Một buổi chiều nhẹ nắng tình cờ ngồi chung bàn cà phê, câu chuyện nhỏ kéo dài tới tận khi đèn phố bật sáng.",
  },
  {
    year: "2023",
    title: "Đồng hành qua bốn mùa",
    content:
      "Cùng nhau đi qua những chuyến đi xa, những buổi tối giản dị và luôn là chốn bình yên của nhau.",
  },
  {
    year: "2026",
    title: "Lời hẹn trăm năm",
    content:
      "Giữa sắc hoa dịu dàng và sự chúc phúc của hai gia đình, chúng mình sẵn sàng nắm tay nhau bước sang chương mới.",
  },
];

const BODY_PRELOAD_ASSETS = [
  "tulip-bouquet.webp",
  "tulip-branch-leaves.webp",
  "tulip-bg-wash.webp",
  "red-bow-small.webp",
  "crimson-bow-arch.webp",
  "gold-divider.webp",
  "double-hearts-gold.webp",
  "wax-seal-gold.webp",
  "cream-bow.webp",
] as const;

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const TULIP_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent py-0",
  eyebrow: "text-[#91621E]",
  heading: "text-[#960E0C]",
  subtext: "text-[#7A5D46]",
  card: "rounded-[18px] border border-[#E6D5BE] bg-white/90 shadow-none",
  input:
    "rounded-[10px] border border-[#E2CDB5] bg-[#FFFAF1] text-[#4A2525] placeholder:text-[#A99164] focus:border-[#960E0C]",
  primaryBtn:
    "rounded-full border border-[#960E0C] bg-[#960E0C] text-white hover:bg-[#7A0B09]",
  outlineBtn:
    "rounded-full border border-[#960E0C]/40 bg-white text-[#960E0C] hover:bg-[#FDF2F4]",
  alert: "rounded-[10px] border border-[#960E0C]/30 bg-[#FDF2F4] text-[#960E0C]",
  badge: "border border-[#E2CDB5] bg-[#FFFAF1] text-[#91621E]",
  optionBg: "#FFFAF1",
  optionColor: "#4A2525",
};

/** SafeImg handles live errors and SSR pre-hydration 404s cleanly with zero sync setState in useEffect. */
function SafeImg({
  src,
  alt,
  className,
  style,
  loading = "eager",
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
      loading={loading}
      decoding={decoding}
      className={className}
      style={style}
      onError={() => onBrokenRef.current()}
    />
  );
}

/** Splits a Vietnamese full name cleanly into 3 vertical lines matching Canva Page 3 (`TRẦN / MẠNH / TƯỜNG`). */
function splitFullNameStack(fullName: string): string[] {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 3) return parts;
  return [parts[0], parts.slice(1, parts.length - 1).join(" "), parts[parts.length - 1]];
}

const TulipCountdownDigits = React.memo(function TulipCountdownDigits({
  primaryDateIso,
}: {
  primaryDateIso: string;
}) {
  const countdown = useWeddingCountdown(primaryDateIso);
  if (!countdown || countdown.finished) {
    return (
      <p
        className="mt-4 text-center text-[13px] text-[#91621E]"
        style={{ fontFamily: SERIF_FONT }}
      >
        {countdown?.finished ? "Lễ cưới đã diễn ra tốt đẹp" : "Đang cập nhật thời gian"}
      </p>
    );
  }

  return (
    <div className="mt-5 grid grid-cols-4 gap-2">
      {[
        { label: "Ngày", value: padCountdownUnit(countdown.days) },
        { label: "Giờ", value: padCountdownUnit(countdown.hours) },
        { label: "Phút", value: padCountdownUnit(countdown.minutes) },
        { label: "Giây", value: padCountdownUnit(countdown.seconds) },
      ].map((item) => (
        <div
          key={item.label}
          className="rounded-[12px] border border-[#E5D2B8] bg-white/85 py-2.5 text-center"
        >
          <p
            className="text-[22px] leading-none font-semibold text-[#960E0C] tabular-nums"
            style={{ fontFamily: SERIF_FONT }}
          >
            {item.value}
          </p>
          <p
            className="mt-1.5 text-[10px] tracking-[0.12em] uppercase text-[#91621E]"
            style={{ fontFamily: BODY_FONT }}
          >
            {item.label}
          </p>
        </div>
      ))}
    </div>
  );
});

/** Nền cánh hoa tulip hồng kem siêu mềm mịn (mờ dần 2 đầu chống lộ viền nối giữa các phần). */
function TulipSectionBg({
  flip = false,
  opacity = 0.72,
}: {
  flip?: boolean;
  opacity?: number;
}) {
  return (
    <img
      src={asset("tulip-bg-wash.webp")}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-right"
      style={{
        opacity,
        transform: flip ? "scaleX(-1)" : undefined,
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
      }}
    />
  );
}

function TulipSectionHeading({
  title,
  active,
  withGoldDivider = true,
}: {
  title: string;
  active: boolean;
  withGoldDivider?: boolean;
}) {
  return (
    <div className="mb-5 flex flex-col items-center text-center">
      <InkSweepReveal active={active} delay={0.06} duration={0.78}>
        <h2
          className="text-[28px] leading-[1.22] font-normal tracking-[0.04em] uppercase text-[#960E0C]"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          {title}
        </h2>
      </InkSweepReveal>
      {withGoldDivider ? (
        <ChateauSoftFade active={active} delay={0.18} className="mt-2.5">
          <img
            src={asset("gold-divider.webp")}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="mx-auto h-auto w-[198px] object-contain"
          />
        </ChateauSoftFade>
      ) : (
        <ChateauLineExpand
          active={active}
          delay={0.2}
          className="mt-2.5 h-px w-16 bg-[#A99164]/70"
        />
      )}
    </div>
  );
}

export default function ThiepHongTulipTemplate({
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

  // Khóa tĩnh #hero đúng 1 lần khi mount (chống nhảy khung khi thanh địa chỉ Safari/Messenger co giãn)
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

  // Đồng bộ nếu component cha chủ động mở thiệp
  React.useEffect(() => {
    if (parentIsOpened && !coverGone && !coverOpeningRef.current) {
      coverOpeningRef.current = true;
      setCoverOpening(true);
      setCoverGone(true);
    }
  }, [parentIsOpened, coverGone]);

  // Preload asset thân thiệp ngay khi bắt đầu mở bìa
  React.useEffect(() => {
    if (!coverOpening) return;
    BODY_PRELOAD_ASSETS.forEach((name) => {
      const img = new Image();
      img.src = asset(name);
    });
  }, [coverOpening]);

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

  // Lắng nghe nút "Mở thiệp" từ thanh Preview bên ngoài
  React.useEffect(() => {
    const onExternal = () => handleStartOpen();
    window.addEventListener("inviwedd:open-envelope", onExternal);
    return () => window.removeEventListener("inviwedd:open-envelope", onExternal);
  }, [handleStartOpen]);

  const handleCoverComplete = React.useCallback(
    (stageHeightPx?: number) => {
      if (stageHeightPx && stageHeightPx >= 480) {
        setLockedHeroHeight(Math.min(840, Math.round(stageHeightPx)));
      }
      setCoverGone(true);
      if (!contained) {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      experienceRef.current?.stopAutoScroll(false);

      // Nghỉ đúng 500ms ở scrollY = 0 trước khi bắt đầu auto-scroll
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        try {
          window.dispatchEvent(new CustomEvent("inviwedd:cover-settled"));
        } catch {}
      }, 500);
    },
    [contained],
  );

  const isCompactHero = lockedHeroHeight !== null && lockedHeroHeight < 730;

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

  const parsedCal = React.useMemo(() => {
    const d = new Date(eventIso);
    if (Number.isNaN(d.getTime())) {
      return { year: 2027, month0: 2, day: 20 };
    }
    const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    return {
      year: vn.getUTCFullYear(),
      month0: vn.getUTCMonth(),
      day: vn.getUTCDate(),
    };
  }, [eventIso]);

  const calendarCells = React.useMemo(
    () => buildMonthCalendarCells(parsedCal.year, parsedCal.month0, true),
    [parsedCal.year, parsedCal.month0],
  );

  const groomName = data.couple?.groomName || "Mạnh Tường";
  const brideName = data.couple?.brideName || "Khánh Vy";
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const coupleDisplay = `${groomName} & ${brideName}`;

  const groomParents = React.useMemo(
    () => splitParentNames(data.couple?.groomParents),
    [data.couple?.groomParents],
  );
  const brideParents = React.useMemo(
    () => splitParentNames(data.couple?.brideParents),
    [data.couple?.brideParents],
  );
  const isBrideFirst = data.hostFirst === "bride";

  const galleryPhotos = React.useMemo<TemplatePhotoItem[]>(
    () => (data.photos?.gallery ?? []).filter((p) => Boolean(p?.url)),
    [data.photos?.gallery],
  );
  const heroPhoto1 = data.photos?.heroUrl || galleryPhotos[0]?.url || "";
  const heroPhoto2 =
    galleryPhotos.find((p) => p.url !== heroPhoto1)?.url ||
    galleryPhotos[1]?.url ||
    heroPhoto1;

  const dressColors = React.useMemo(
    () => resolveDressColors(data, DEFAULT_DRESS, 3),
    [data],
  );
  const timelineItems = React.useMemo(
    () => resolveTimeline(data, DEFAULT_TIMELINE).slice(0, 6),
    [data],
  );
  const storyItems = React.useMemo<WeddingStoryMilestone[]>(() => {
    const raw = (data.story ?? []).filter(
      (item) => item && (item.title || item.content),
    );
    return raw.length > 0 ? raw : DEFAULT_STORY;
  }, [data.story]);

  const showAlbumGrid = galleryPhotos.slice(0, 8);
  const extraPhotoCount = Math.max(0, galleryPhotos.length - 8);
  const showAlbumQr =
    data.plan !== "free" && !hidden.has("albumQr") && Boolean(weddingSlug || data.weddingSlug);

  const gift = useGiftBoxInteraction({ sfxType: "vintage-kraft-gift" });

  const thankYouCopy =
    data.ui?.thankYouBody?.trim() ||
    `Cảm ơn sự yêu thương, hiện diện và lời chúc phúc mọi người dành cho ${coupleDisplay}.`;

  const heroHeightStyle: React.CSSProperties =
    lockedHeroHeight !== null
      ? { height: `${lockedHeroHeight}px` }
      : { minHeight: "100svh" };

  const familyCols = React.useMemo(() => {
    const groomCol = {
      role: "Nhà Trai",
      parents: groomParents,
      fullLines: splitFullNameStack(groomFullName),
    };
    const brideCol = {
      role: "Nhà Gái",
      parents: brideParents,
      fullLines: splitFullNameStack(brideFullName),
    };
    return isBrideFirst ? [brideCol, groomCol] : [groomCol, brideCol];
  }, [isBrideFirst, groomParents, brideParents, groomFullName, brideFullName]);

  const cerMonthNum = parsedCal.month0 + 1;
  const cerDayPad = String(parsedCal.day).padStart(2, "0");

  return (
    <div
      ref={rootRef}
      data-template-id="thiep-hong-tulip"
      className={cn(
        "relative mx-auto flex w-full max-w-[460px] flex-col overflow-x-clip text-[#4A2525]",
        !coverGone &&
          (contained
            ? "h-full overflow-hidden"
            : "h-screen-dvh max-h-full overflow-hidden"),
      )}
      style={{
        backgroundColor: PAPER_BG,
        fontFamily: BODY_FONT,
        containerType: "inline-size",
      }}
    >
      {/* Nút nhạc nổi (ẩn khi disableAudio hoặc bị tắt) */}
      <LiveMusicFloatingButton
        src={data.music?.src}
        visible={!hidden.has("music")}
        tone="minred"
      />

      {/* Bìa phong bì hồng phấn (Trang 1 Canva) */}
      {!coverGone ? (
        <TulipEnvelopeCover
          guestName={guestName}
          groomName={groomName}
          brideName={brideName}
          dateDot={dateParts.dotDate}
          heroPhotoUrl={heroPhoto1}
          contained={contained}
          isCompact={isCompactHero}
          lockedHeight={lockedHeroHeight}
          opening={coverOpening}
          onStartOpen={handleStartOpen}
          onComplete={handleCoverComplete}
        />
      ) : null}

      {/* ============================================================
          (1) HERO — Bám sát 100% bố cục Trang 2 Canva
          ============================================================ */}
      <section
        id="hero"
        data-section="hero"
        className={cn(
          "relative flex w-full shrink-0 flex-col items-center justify-between overflow-hidden px-5 text-center",
          isCompactHero ? "pt-6 pb-5" : "pt-8 pb-7",
        )}
        style={{
          ...heroHeightStyle,
          order: -1,
          backgroundColor: PAPER_BG,
        }}
      >
        {/* Nền cánh hoa tulip hồng kem siêu mềm mịn (khớp 100% backdrop trang 2 Canva, 0 lá xanh rối) */}
        <img
          src={asset("tulip-bg-wash.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-right opacity-90"
        />

        {/* Nhánh 3 hoa tulip rìa trái — phóng to đúng tỷ lệ Canva trang 2 */}
        <img
          src={asset("tulip-bouquet.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          className="pointer-events-none absolute z-10 object-contain opacity-95"
          style={{
            top: "19%",
            left: "-8%",
            width: "24%",
            height: "auto",
            transform: "scaleX(-1) rotate(12deg)",
          }}
        />

        {/* Khối chữ đỉnh — mặc định SAVE the DATE (đổi USE_VIETNAMESE_HERO_HEADING = true khi khách cần "NGÀY chung ĐÔI") */}
        <div className="relative z-20 flex w-full flex-col items-center">
          {USE_VIETNAMESE_HERO_HEADING ? (
            <div
              aria-label="Ngày chung đôi"
              className="relative flex w-full items-center justify-center px-1 select-none"
              style={{
                marginTop: isCompactHero ? "0px" : "4px",
                height: "clamp(64px, 21cqw, 90px)",
              }}
            >
              <span
                className="inline-block origin-right font-normal tracking-[0.02em] whitespace-nowrap uppercase"
                style={{
                  color: DUSTY_ROSE,
                  fontFamily: CONDENSED_FONT,
                  fontSize: "clamp(42px, 16.5cqw, 72px)",
                  lineHeight: 0.9,
                  transform: "scaleX(0.72) scaleY(1.22)",
                }}
              >
                Ngày
              </span>
              <span
                className="relative z-10 inline-block font-normal whitespace-nowrap"
                style={{
                  color: CRIMSON,
                  fontFamily: SCRIPT_FONT,
                  fontSynthesis: "none",
                  fontSize: "clamp(38px, 15cqw, 64px)",
                  lineHeight: 0.9,
                  marginLeft: "-2px",
                  marginRight: "-2px",
                  transform: "translateY(4px) rotate(-6deg)",
                }}
              >
                chung
              </span>
              <span
                className="inline-block origin-left font-normal tracking-[0.02em] whitespace-nowrap uppercase"
                style={{
                  color: DUSTY_ROSE,
                  fontFamily: CONDENSED_FONT,
                  fontSize: "clamp(42px, 16.5cqw, 72px)",
                  lineHeight: 0.9,
                  transform: "scaleX(0.72) scaleY(1.22)",
                }}
              >
                Đôi
              </span>
            </div>
          ) : (
            <div
              aria-label="Save the date"
              className="relative flex w-full items-center justify-center px-1 select-none"
              style={{
                marginTop: isCompactHero ? "0px" : "2px",
                height: "clamp(66px, 23cqw, 102px)",
              }}
            >
              <span
                className="inline-block origin-right font-normal tracking-[0.01em] whitespace-nowrap uppercase"
                style={{
                  color: DUSTY_ROSE,
                  fontFamily: CONDENSED_FONT,
                  fontSize: "clamp(46px, 18.5cqw, 80px)",
                  lineHeight: 0.88,
                  transform: "scaleX(0.68) scaleY(1.26)",
                }}
              >
                Save
              </span>
              <span
                className="relative z-10 inline-block font-normal whitespace-nowrap"
                style={{
                  color: CRIMSON,
                  fontFamily: SCRIPT_FONT,
                  fontSynthesis: "none",
                  fontSize: "clamp(44px, 17.5cqw, 74px)",
                  lineHeight: 0.85,
                  marginLeft: "4px",
                  marginRight: "6px",
                  transform: "translateY(2px) rotate(-7deg)",
                }}
              >
                the
              </span>
              <span
                className="inline-block origin-left font-normal tracking-[0.01em] whitespace-nowrap uppercase"
                style={{
                  color: DUSTY_ROSE,
                  fontFamily: CONDENSED_FONT,
                  fontSize: "clamp(46px, 18.5cqw, 80px)",
                  lineHeight: 0.88,
                  transform: "scaleX(0.68) scaleY(1.26)",
                }}
              >
                Date
              </span>
            </div>
          )}

          {/* Oval ngày kép viền vàng champagne (phóng to đúng tỷ lệ Canva page 2) */}
          <div
            className={cn(
              "inline-flex items-center justify-center rounded-full border p-[3px]",
              isCompactHero ? "mt-2" : "mt-3",
            )}
            style={{ borderColor: OVAL_GOLD }}
          >
            <div
              className="rounded-full border px-8 py-1.5"
              style={{ borderColor: OVAL_GOLD }}
            >
              <span
                className="font-medium tracking-[0.1em] whitespace-nowrap tabular-nums"
                style={{
                  color: OVAL_GOLD,
                  fontFamily: SERIF_FONT,
                  fontSize: "clamp(15px, 5.2cqw, 22px)",
                }}
              >
                {dateParts.dotDate}
              </span>
            </div>
          </div>

          {/* Tên cô dâu & chú rể (phóng to đúng tỷ lệ Canva, dấu & hồng phấn lệch trái dòng 2) */}
          <div
            className={cn(
              "flex flex-col items-center",
              isCompactHero ? "mt-2.5 gap-0" : "mt-3.5 gap-0.5",
            )}
          >
            <h1
              className="leading-[1.06] font-normal tracking-[0.03em] whitespace-nowrap uppercase"
              style={{
                color: CRIMSON,
                fontFamily: DISPLAY_FONT,
                fontSize: "clamp(28px, 10.2cqw, 44px)",
              }}
            >
              {groomName}
            </h1>
            <div className="flex flex-wrap items-baseline justify-center">
              <span
                className="mr-1.5 -translate-y-1 leading-none font-normal"
                style={{
                  color: DUSTY_ROSE,
                  fontFamily: SERIF_FONT,
                  fontSize: "clamp(27px, 9.8cqw, 42px)",
                }}
              >
                &amp;
              </span>
              <p
                className="leading-[1.06] font-normal tracking-[0.03em] whitespace-nowrap uppercase"
                style={{
                  color: CRIMSON,
                  fontFamily: DISPLAY_FONT,
                  fontSize: "clamp(28px, 10.2cqw, 44px)",
                }}
              >
                {brideName}
              </p>
            </div>
          </div>
        </div>

        {/* 2 ảnh Polaroid lớn bên trái + Bộ 3 tulip san hô phóng to vươn cao sát tên cặp đôi (đúng tỷ lệ Canva trang 2) */}
        <div
          className="relative z-20 mt-auto w-full"
          style={{
            height: isCompactHero ? "310px" : "410px",
          }}
        >
          {/* Polaroid 1 (lớn, thẳng bên trái) */}
          <div
            className="absolute z-10 bg-white shadow-[0_14px_30px_-14px_rgba(120,25,38,0.28)]"
            style={{
              width: "56%",
              left: "0%",
              top: "0%",
              padding: "7px 7px 32px",
              border: "1px solid #E6DED2",
            }}
          >
            <div className="aspect-[4/4.2] w-full overflow-hidden bg-[#F4EFE9]">
              {heroPhoto1 && !failedUrls.has(heroPhoto1) ? (
                <SafeImg
                  src={heroPhoto1}
                  alt={coupleDisplay}
                  loading="eager"
                  decoding="sync"
                  className="h-full w-full object-cover object-top"
                  onBroken={() => markUrlBroken(heroPhoto1)}
                />
              ) : null}
            </div>
          </div>

          {/* Polaroid 2 (lớn hơn, nghiêng +14° đặt thấp sang phải để giữ trọn 2 khuôn mặt ở Polaroid 1) */}
          <div
            className="absolute z-20 bg-white shadow-[0_14px_30px_-12px_rgba(120,25,38,0.34)]"
            style={{
              width: "43%",
              left: "25%",
              bottom: "2%",
              padding: "6px 6px 26px",
              border: "1px solid #E6DED2",
              transform: "rotate(14deg)",
            }}
          >
            <div className="aspect-[4/4.2] w-full overflow-hidden bg-[#F4EFE9]">
              {heroPhoto2 && !failedUrls.has(heroPhoto2) ? (
                <SafeImg
                  src={heroPhoto2}
                  alt={`${coupleDisplay} kỷ niệm`}
                  loading="eager"
                  decoding="sync"
                  className="h-full w-full object-cover object-top"
                  onBroken={() => markUrlBroken(heroPhoto2)}
                />
              ) : null}
            </div>
          </div>

          {/* Bộ 3 hoa tulip san hô của designer PHÓNG TO vươn cao sát tên cặp đôi + nơ đỏ mảnh (khớp Canva trang 2) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-30"
            style={{
              right: "-10%",
              bottom: "-10px",
              width: "50%",
            }}
          >
            <img
              src={asset("tulip-bouquet.webp")}
              alt=""
              loading="eager"
              decoding="sync"
              className="block h-auto w-full object-contain drop-shadow-[0_10px_20px_rgba(150,14,12,0.1)]"
            />
            <img
              src={asset("red-bow-small.webp")}
              alt=""
              loading="eager"
              decoding="sync"
              className="pointer-events-none absolute object-contain"
              style={{
                bottom: "1%",
                left: "57%",
                width: "42%",
                transform: "rotate(2deg)",
              }}
            />
          </div>
        </div>
      </section>

      {/* Mount thân thiệp sau khi mở bìa để tránh kẹt IntersectionObserver trên iOS WebKit */}
      {coverGone ? (
        <main className="flex w-full flex-col">
          {/* ============================================================
              (2) FAMILY — Bám sát 100% bố cục Trang 3 Canva
              ============================================================ */}
          {!hidden.has("family") ? (
            <section
              id="family"
              data-section="family"
              className="relative overflow-hidden px-3 pt-5 pb-14 text-center"
              style={{ order: orderOf("family") }}
            >
              {/* Nền cánh hoa tulip hồng kem siêu mềm mịn (0 lá xanh loang sau chữ) */}
              <img
                src={asset("tulip-bg-wash.webp")}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-right opacity-85"
              />

              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(active) => (
                  <div className="relative z-10">
                    {/* Khung dây ruy-băng đỏ 3 nơ ôm trọn tiêu đề + 2 nhà + tên cặp đôi (tỷ lệ % + cqw — không vỡ trên Desktop PhoneFrame!) */}
                    <div className="relative pt-[16%] pb-2">
                      <img
                        src={asset("crimson-bow-arch.webp")}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="sync"
                        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-auto w-full object-contain"
                      />

                      <div className="relative z-10 px-5">
                        {/* Tiêu đề 1 dòng duy nhất ở MỌI bề rộng 300px–460px */}
                        <InkSweepReveal active={active} delay={0.05} duration={0.78}>
                          <h2
                            className="leading-[1.2] font-normal tracking-[0.03em] whitespace-nowrap uppercase"
                            style={{
                              color: CRIMSON,
                              fontFamily: DISPLAY_FONT,
                              fontSize: "clamp(16px, 6cqw, 26px)",
                            }}
                          >
                            Thông Tin Lễ Cưới
                          </h2>
                        </InkSweepReveal>
                        <img
                          src={asset("gold-divider.webp")}
                          alt=""
                          aria-hidden="true"
                          loading="eager"
                          decoding="sync"
                          className="mx-auto mt-2.5 h-auto w-[62%] max-w-[224px] object-contain"
                        />

                        {/* 2 cột thông tin phụ huynh — bỏ cột trống giữa để tên bố mẹ LUÔN gọn trên 1 dòng! */}
                        <div className="mt-5 grid grid-cols-2 items-start gap-2">
                          {familyCols.map((col) => (
                            <div
                              key={col.role}
                              className="flex flex-col items-center text-center"
                            >
                              <p
                                className="font-semibold tracking-[0.05em] whitespace-nowrap"
                                style={{
                                  color: ANTIQUE_GOLD,
                                  fontFamily: SERIF_FONT,
                                  fontSize: "clamp(11.5px, 3.4cqw, 13.5px)",
                                }}
                              >
                                {col.role}
                              </p>
                              <div
                                className="mt-1 min-h-[36px] space-y-0.5 leading-[1.42]"
                                style={{
                                  color: ANTIQUE_GOLD,
                                  fontFamily: SERIF_FONT,
                                  fontSize: "clamp(9.8px, 2.95cqw, 12px)",
                                }}
                              >
                                {col.parents.map((line, lIdx) => (
                                  <p
                                    key={`${col.role}-p-${lIdx}`}
                                    className="whitespace-nowrap"
                                  >
                                    {line}
                                  </p>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Hàng tên đầy đủ xếp dọc 3 dòng + 2 trái tim vàng lồng căn đúng giữa */}
                        <div className="mt-3.5 grid grid-cols-[1fr_14%_1fr] items-center gap-1">
                          {familyCols.map((col, idx) => (
                            <React.Fragment key={`${col.role}-name`}>
                              {idx === 1 ? (
                                <div
                                  aria-hidden="true"
                                  className="flex items-center justify-center"
                                >
                                  <img
                                    src={asset("double-hearts-gold.webp")}
                                    alt=""
                                    loading="eager"
                                    decoding="sync"
                                    className="h-auto w-full max-w-[58px] object-contain"
                                  />
                                </div>
                              ) : null}
                              <div
                                className="flex flex-col items-center space-y-0.5 leading-[1.2] font-normal tracking-[0.04em] uppercase"
                                style={{
                                  color: CRIMSON,
                                  fontFamily: DISPLAY_FONT,
                                  fontSize: "clamp(16px, 5.4cqw, 23px)",
                                }}
                              >
                                {col.fullLines.map((word, wIdx) => (
                                  <span
                                    key={`${col.role}-w-${wIdx}`}
                                    className="whitespace-nowrap"
                                  >
                                    {word}
                                  </span>
                                ))}
                              </div>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Khối ngày giờ Lễ Thành Hôn (đúng bố cục trang 3 Canva!) */}
                    <div className="relative z-10 mt-10 flex flex-col items-center px-4 text-center">
                      <p
                        className="text-[11.5px] tracking-[0.08em]"
                        style={{ color: ANTIQUE_GOLD, fontFamily: SERIF_FONT }}
                      >
                        Trân trọng kính mời tham dự
                      </p>
                      <p
                        className="mt-1 text-[27px] leading-[1.2] font-bold tracking-[0.04em] uppercase"
                        style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                      >
                        {nearestEvent?.title || "Lễ Thành Hôn"}
                      </p>
                      <p
                        className="mt-2.5 text-[16px] font-medium tracking-[0.08em] uppercase"
                        style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                      >
                        Tháng {cerMonthNum}
                      </p>
                      <div className="mt-1.5 grid w-full max-w-[300px] grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="border-y border-[#960E0C]/65 py-1.5">
                          <span
                            className="text-[14px] font-medium tracking-[0.06em] uppercase"
                            style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                          >
                            {dateParts.weekday}
                          </span>
                        </div>
                        <span
                          className="text-[50px] leading-none font-semibold tabular-nums"
                          style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                        >
                          {cerDayPad}
                        </span>
                        <div className="border-y border-[#960E0C]/65 py-1.5">
                          <span
                            className="text-[14px] font-medium tracking-[0.06em] tabular-nums"
                            style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                          >
                            {dateParts.time}
                          </span>
                        </div>
                      </div>
                      <p
                        className="mt-1.5 text-[26px] leading-none font-medium tracking-[0.08em] tabular-nums"
                        style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                      >
                        {parsedCal.year}
                      </p>
                      {lunarClean ? (
                        <p
                          className="mt-2.5 text-[11.5px] text-[#91621E]"
                          style={{ fontFamily: BODY_FONT }}
                        >
                          (Nhằm ngày {lunarClean})
                        </p>
                      ) : null}
                    </div>

                    {/* Nhánh 3 hoa tulip san hô mảnh góc trái dưới — lật hướng vào trong, thoáng dưới "THỨ BẢY" */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute z-0 opacity-95"
                      style={{
                        bottom: "-36px",
                        left: "-6%",
                        width: "19%",
                        transform: "scaleX(-1) rotate(6deg)",
                      }}
                    >
                      <img
                        src={asset("tulip-bouquet.webp")}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-auto w-full object-contain"
                      />
                    </div>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (3) MAP & EVENTS — Thẻ địa điểm + ẩn nút Google Maps nếu trống
              ============================================================ */}
          {!hidden.has("map") && visibleEvents.length > 0 ? (
            <section
              id="map"
              data-section="map"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("map") }}
            >
              <TulipSectionBg flip opacity={0.76} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading title="Địa Điểm Tổ Chức" active={active} />
                    <div className="space-y-3.5">
                      {visibleEvents.map((ev, idx) => {
                        const evIso = resolveEventIso(ev.startsAt);
                        const evParts = formatWeddingDateParts(evIso);
                        const evLunar = formatLunarDateClean(ev.lunarDate ?? "");
                        const dirUrl = getEventDirectionsUrl(ev);

                        return (
                          <StorybookSideSlide
                            key={ev.id || idx}
                            active={active}
                            delay={0.1 + idx * 0.08}
                            from={idx % 2 === 0 ? "left" : "right"}
                          >
                            <div className="rounded-[18px] border border-[#E6D5BE] bg-white/92 p-4.5 text-center shadow-[0_10px_28px_-18px_rgba(150,14,12,0.18)]">
                              <p
                                className="text-[19px] font-semibold tracking-[0.04em] uppercase"
                                style={{ color: CRIMSON, fontFamily: SERIF_FONT }}
                              >
                                {ev.title || "Lễ cưới"}
                              </p>
                              <p
                                className="mt-1 text-[12.5px] font-medium text-[#91621E]"
                                style={{ fontFamily: BODY_FONT }}
                              >
                                {evParts.time} · {evParts.weekday}, {evParts.day}/{evParts.month}/{evParts.year}
                              </p>
                              {evLunar ? (
                                <p className="mt-0.5 text-[11px] text-[#A99164]">
                                  (Nhằm ngày {evLunar})
                                </p>
                              ) : null}
                              {(ev.venueName || ev.venueAddress) ? (
                                <div className="mt-3 space-y-0.5 text-[12.5px] leading-[1.55] text-[#4A2525]">
                                  {ev.venueName ? (
                                    <p className="font-semibold text-[#960E0C]">
                                      {ev.venueName}
                                    </p>
                                  ) : null}
                                  {ev.venueAddress ? <p>{ev.venueAddress}</p> : null}
                                </div>
                              ) : null}
                              {dirUrl ? (
                                <div className="mt-3.5">
                                  <a
                                    href={dirUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#960E0C] bg-[#960E0C] px-5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#7A0B09]"
                                  >
                                    <MapPin className="h-3.5 w-3.5" />
                                    Chỉ đường Google Maps
                                  </a>
                                </div>
                              ) : null}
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
              (4) STORY — Chuyện Chúng Mình
              ============================================================ */}
          {!hidden.has("story") && data.plan !== "free" ? (
            <section
              id="story"
              data-section="story"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("story") }}
            >
              <TulipSectionBg opacity={0.78} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading title="Chuyện Chúng Mình" active={active} />
                    <div className="relative pl-6">
                      <div
                        aria-hidden="true"
                        className="absolute top-3 bottom-3 left-[8px] w-px bg-gradient-to-b from-[#960E0C]/55 via-[#D08683]/60 to-[#A99164]/60"
                      />
                      <div className="space-y-4">
                        {storyItems.map((item, idx) => {
                          const hasImg =
                            Boolean(item.imageUrl) && !failedUrls.has(item.imageUrl!);
                          return (
                            <StorybookRise
                              key={`${item.year}-${idx}`}
                              active={active}
                              delay={0.1 + idx * 0.08}
                            >
                              <div className="relative rounded-[16px] border border-[#E6D5BE] bg-white/92 p-4 shadow-[0_8px_22px_-16px_rgba(150,14,12,0.16)]">
                                <span
                                  aria-hidden="true"
                                  className="absolute top-5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-[#960E0C] bg-[#FFFAF1]"
                                />
                                <p
                                  className="text-[11px] font-semibold tracking-[0.14em] text-[#D08683]"
                                  style={{ fontFamily: SERIF_FONT }}
                                >
                                  {item.year}
                                </p>
                                {hasImg ? (
                                  <div className="mt-2 aspect-[16/10] w-full overflow-hidden rounded-[10px] bg-[#F4EFE9]">
                                    <SafeImg
                                      src={item.imageUrl!}
                                      alt={item.title || "Kỷ niệm"}
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                      onBroken={() => markUrlBroken(item.imageUrl!)}
                                    />
                                  </div>
                                ) : null}
                                <h3
                                  className="mt-1.5 text-[20px] leading-[1.28] font-normal text-[#960E0C]"
                                  style={{ fontFamily: DISPLAY_FONT }}
                                >
                                  {item.title}
                                </h3>
                                {item.content ? (
                                  <p className="mt-1.5 text-[12.5px] leading-[1.65] text-[#5C3D34]">
                                    {item.content}
                                  </p>
                                ) : null}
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
              (5) DRESSCODE & TIMELINE
              ============================================================ */}
          {!hidden.has("dresscode") ? (
            <section
              id="dresscode"
              data-section="dresscode"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("dresscode") }}
            >
              <TulipSectionBg flip opacity={0.74} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading
                      title={data.hideDressCode ? "Lịch Trình" : "Trang Phục & Lịch Trình"}
                      active={active}
                    />
                    {!data.hideDressCode ? (
                      <StorybookRise active={active} delay={0.08}>
                        <div className="mb-4 rounded-[18px] border border-[#E6D5BE] bg-white/92 px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-4">
                            {dressColors.map((hex, idx) => (
                              <div key={`${hex}-${idx}`} className="flex flex-col items-center gap-1.5">
                                <span
                                  className="h-10 w-10 rounded-full border border-[#D4C3AE] shadow-inner"
                                  style={{ backgroundColor: hex }}
                                />
                                <span className="text-[10px] tracking-[0.08em] uppercase text-[#91621E]">
                                  {hex}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </StorybookRise>
                    ) : null}

                    {timelineItems.length > 0 ? (
                      <StorybookRise active={active} delay={0.14}>
                        <div className="divide-y divide-[#F0E3D2] rounded-[18px] border border-[#E6D5BE] bg-white/92 px-4 py-1">
                          {timelineItems.map((slot, idx) => (
                            <div
                              key={`${slot.time}-${idx}`}
                              className="flex items-center gap-3.5 py-3"
                            >
                              <span
                                className="inline-flex min-w-[56px] shrink-0 items-center gap-1 text-[13px] font-semibold text-[#960E0C] tabular-nums"
                                style={{ fontFamily: SERIF_FONT }}
                              >
                                <Clock className="h-3.5 w-3.5 text-[#D08683]" />
                                {slot.time}
                              </span>
                              <span className="text-[12.5px] leading-[1.45] text-[#4A2525]">
                                {slot.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </StorybookRise>
                    ) : null}
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (6) CALENDAR — Lịch tháng viền vàng + Countdown
              ============================================================ */}
          {!hidden.has("calendar") ? (
            <section
              id="calendar"
              data-section="calendar"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("calendar") }}
            >
              <TulipSectionBg opacity={0.78} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading title="Đếm Ngược Ngày Vui" active={active} />
                    <StorybookRise active={active} delay={0.1}>
                      <div className="rounded-[20px] border border-[#E2CDB5] bg-white/92 p-4.5 shadow-[0_12px_30px_-18px_rgba(150,14,12,0.16)]">
                        <p
                          className="mb-3 text-center text-[17px] font-semibold tracking-[0.06em] uppercase text-[#960E0C]"
                          style={{ fontFamily: SERIF_FONT }}
                        >
                          Tháng {cerMonthNum} · {parsedCal.year}
                        </p>
                        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#91621E]">
                          {WEEKDAY_LABELS.map((wd) => (
                            <span key={wd}>{wd}</span>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center">
                          {calendarCells.map((cell, idx) => {
                            if (!cell) return <div key={`empty-${idx}`} className="aspect-square" />;
                            const isWedding = cell === parsedCal.day;
                            return (
                              <div
                                key={`day-${cell}`}
                                className="relative flex aspect-square items-center justify-center text-[12px]"
                              >
                                {isWedding ? (
                                  <StorybookRingPop active={active} delay={0.28}>
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#960E0C] bg-[#F3C1CE]/45 font-semibold text-[#960E0C]">
                                      {cell}
                                    </span>
                                  </StorybookRingPop>
                                ) : (
                                  <span className="text-[#5C3D34]">{cell}</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {lunarClean ? (
                          <p className="mt-3 text-center text-[11px] text-[#91621E]">
                            Nhằm ngày {lunarClean}
                          </p>
                        ) : null}
                        <TulipCountdownDigits primaryDateIso={eventIso} />
                      </div>
                    </StorybookRise>
                  </div>
                )}
              </ChateauCascade>
            </section>
          ) : null}

          {/* ============================================================
              (7) GIFT — Phong bì hồng phấn nơ kem mở GiftModal
              ============================================================ */}
          {!hidden.has("gift") ? (
            <section
              id="gift"
              data-section="gift"
              className="relative overflow-hidden px-5 py-11 text-center"
              style={{ order: orderOf("gift") }}
            >
              <TulipSectionBg flip opacity={0.74} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading title="Quà Mừng" active={active} />
                    <StorybookRise active={active} delay={0.1}>
                      <div className="flex flex-col items-center rounded-[20px] border border-[#E6D5BE] bg-white/90 px-5 py-6">
                        <button
                          type="button"
                          onClick={gift.handleGiftClick}
                          aria-label="Mở hộp quà mừng cưới"
                          className="relative flex h-[140px] w-[206px] cursor-pointer items-center justify-center touch-manipulation rounded-[12px] bg-[#F3C1CE] shadow-[0_14px_28px_-14px_rgba(150,14,12,0.3)] transition-transform active:scale-95"
                        >
                          <svg
                            viewBox="0 0 210 140"
                            className="h-full w-full rounded-[12px]"
                            preserveAspectRatio="none"
                          >
                            <polygon points="0,0 105,78 210,0" fill="#F7CFDA" />
                            <polygon points="0,140 105,74 210,140" fill="#EDB4C4" />
                          </svg>
                          <img
                            src={asset("wax-seal-gold.webp")}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="pointer-events-none absolute top-1/2 left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_6px_12px_rgba(92,48,30,0.28)]"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={gift.handleGiftClick}
                          className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full border border-[#960E0C] bg-[#960E0C] px-6 py-2 text-[12px] font-medium whitespace-nowrap text-white transition-colors hover:bg-[#7A0B09]"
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
              (8) RSVP — Duy nhất 1 id="rsvp"
              ============================================================ */}
          {!hidden.has("rsvp") ? (
            <section
              data-section="rsvp"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("rsvp") }}
            >
              <TulipSectionBg opacity={0.76} />
              <div className="relative z-10">
                <TemplateRsvpSection
                  data={data}
                  mode={mode}
                  tone="minred"
                  customTheme={TULIP_RSVP_THEME}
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
            </section>
          ) : null}

          {/* ============================================================
              (9) ALBUM — Lưới Polaroid (tối đa 8 ảnh + "+N")
              ============================================================ */}
          {!hidden.has("album") && galleryPhotos.length > 0 ? (
            <section
              id="album"
              data-section="album"
              className="relative overflow-hidden px-5 py-11"
              style={{ order: orderOf("album") }}
            >
              <TulipSectionBg flip opacity={0.78} />
              <ChateauCascade>
                {(active) => (
                  <div className="relative z-10">
                    <TulipSectionHeading title="Album Ảnh" active={active} />
                    <StorybookRise active={active} delay={0.08}>
                      <div className="grid grid-cols-2 gap-3.5">
                        {showAlbumGrid.map((photo, idx) => {
                          const isLastWithMore =
                            idx === 7 && extraPhotoCount > 0;
                          const isOddTrailing =
                            showAlbumGrid.length % 2 === 1 &&
                            idx === showAlbumGrid.length - 1;
                          return (
                            <button
                              key={photo.id || `${photo.url}-${idx}`}
                              type="button"
                              onClick={() => {
                                playInteractionSfx("polaroid-flip");
                                setLightboxIdx(idx);
                              }}
                              className={cn(
                                "group cursor-pointer bg-white p-[6px] pb-[18px] shadow-[0_10px_24px_-14px_rgba(120,25,38,0.28)] transition-transform active:scale-[0.98]",
                                isOddTrailing && "col-span-2",
                              )}
                              style={{ border: "1px solid #E6DED2" }}
                            >
                              <div
                                className={cn(
                                  "relative w-full overflow-hidden bg-[#F4EFE9]",
                                  isOddTrailing ? "aspect-[16/10]" : "aspect-[3/4]",
                                )}
                              >
                                {!failedUrls.has(photo.url) ? (
                                  <SafeImg
                                    src={photo.url}
                                    alt={photo.alt || `Ảnh cưới ${idx + 1}`}
                                    loading="lazy"
                                    className={cn(
                                      "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105",
                                      isOddTrailing ? "object-[50%_45%]" : "object-top",
                                      isLastWithMore && "blur-[2px] brightness-75",
                                    )}
                                    onBroken={() => markUrlBroken(photo.url)}
                                  />
                                ) : null}
                                {isLastWithMore ? (
                                  <span
                                    className="absolute inset-0 flex items-center justify-center bg-[#960E0C]/35 text-[28px] font-semibold text-white"
                                    style={{ fontFamily: SERIF_FONT }}
                                  >
                                    +{extraPhotoCount}
                                  </span>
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
              (10) ALBUM QR — Độc lập ngoài footer
              ============================================================ */}
          {showAlbumQr ? (
            <section
              id="albumQr"
              data-section="albumQr"
              className="relative overflow-hidden px-5 py-9 text-center"
              style={{ order: orderOf("albumQr") }}
            >
              <TulipSectionBg opacity={0.7} />
              <div className="relative z-10 mx-auto max-w-[310px] rounded-[18px] border border-[#E6D5BE] bg-white/95 p-4 shadow-sm">
                <GuestAlbumQr
                  slug={weddingSlug || data.weddingSlug}
                  accentColor="#960E0C"
                  textColor="#4A2525"
                  mutedColor="#91621E"
                />
              </div>
            </section>
          ) : null}

          {/* ============================================================
              FOOTER — id="closing", order: 999
              ============================================================ */}
          <footer
            id="closing"
            data-section="closing"
            className="relative mt-2 overflow-hidden border-t border-[#E6D5BE]/70 px-6 pt-12 pb-16 text-center"
            style={{
              order: 999,
              backgroundColor: PAPER_BG,
            }}
          >
            <img
              src={asset("tulip-bg-wash.webp")}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-right opacity-75"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to bottom, transparent 0%, black 18%, black 100%)",
                maskImage:
                  "linear-gradient(to bottom, transparent 0%, black 18%, black 100%)",
              }}
            />
            <div className="relative z-10">
              <img
                src={asset("tulip-branch-leaves.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none mx-auto mb-3 h-auto w-[108px] object-contain"
              />
              <h2
                className="text-[28px] leading-[1.2] font-normal tracking-[0.04em] uppercase"
                style={{ color: CRIMSON, fontFamily: DISPLAY_FONT }}
              >
                Trân Trọng Cảm Ơn
              </h2>
              <img
                src={asset("gold-divider.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="mx-auto mt-2.5 h-auto w-[184px] object-contain"
              />
              <ChateauCascade rootMargin="0px 0px 80px 0px">
                {(active) => (
                  <div className="mx-auto mt-4 max-w-[310px]">
                    <ChateauWordReveal
                      active={active}
                      delay={0.1}
                      text={thankYouCopy}
                      className="text-[13px] leading-[1.7] text-[#5C3D34]"
                      style={{ fontFamily: SERIF_FONT }}
                    />
                  </div>
                )}
              </ChateauCascade>
              <p
                className="mt-5 text-[24px] font-normal tracking-[0.03em] uppercase"
                style={{ color: CRIMSON, fontFamily: DISPLAY_FONT }}
              >
                {groomName}{" "}
                <span
                  className="mx-0.5 inline-block align-baseline font-normal"
                  style={{
                    color: DUSTY_ROSE,
                    fontFamily: SCRIPT_FONT,
                    fontSynthesis: "none",
                    fontSize: "28px",
                  }}
                >
                  &amp;
                </span>{" "}
                {brideName}
              </p>
              <p
                className="mt-2 text-[11px] font-medium tracking-[0.16em] text-[#A99164] tabular-nums"
                style={{ fontFamily: SERIF_FONT }}
              >
                {dateParts.dotDate}
              </p>
            </div>
          </footer>
        </main>
      ) : null}

      <GiftModal
        open={gift.isModalOpen}
        onClose={gift.handleCloseModal}
        gift={data.gift}
        plan={data.plan}
        coupleName={coupleDisplay}
        guestName={guestName}
        tone="minred"
        wishAnchorId="rsvp"
      />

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
