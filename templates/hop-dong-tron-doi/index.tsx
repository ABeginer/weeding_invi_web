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
import { ContractCover } from "./ContractCover";

/* ============================================================
   HỢP ĐỒNG TRỌN ĐỜI (hop-dong-tron-doi) — STANDARD EDITION
   Gen Z Editorial Flat-Lay Stationery (Real Wedding Photos)
   ============================================================ */

const ASSET_BASE = "/templates/hop-dong-tron-doi";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT =
  'var(--font-playfair), "Playfair Display", Georgia, serif';
const SCRIPT_FONT =
  'var(--font-pinyon-script), "Pinyon Script", "Playfair Display", cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';
const MONO_FONT = 'var(--font-ibm-mono), "IBM Plex Mono", ui-monospace, monospace';

const PAPER_BG = "#FAF8F3";
const SURFACE_CARD = "#FFFFFF";
const INK_NAVY = "#182235";
const BRASS = "#B89352";
const BORDER_SUBTLE = "#E2DDD2";

const DEFAULT_DRESS = ["#182235", "#FAF8F3", "#C0392B"] as const;

const DEFAULT_TIMELINE = [
  { time: "17:00", label: "Check-in & Chụp ảnh lấy liền" },
  { time: "18:00", label: "Tuyên bố hiệu lực hợp đồng" },
  { time: "18:30", label: "Khai tiệc & Nâng ly chung vui" },
  { time: "20:00", label: "Mini game & Giao lưu hội bạn" },
  { time: "21:00", label: "Ký biên bản kết thúc vui vẻ" },
] as const;

const DEFAULT_STORY: WeddingStoryMilestone[] = [
  {
    year: "2021",
    title: "Ký kết sơ bộ",
    content:
      "Từ một buổi hẹn cà phê tưởng chừng bình thường, hai đứa lỡ nói chuyện tới lúc quán dọn ghế và bắt đầu gửi tin nhắn mỗi tối.",
  },
  {
    year: "2023",
    title: "Thử việc thành công",
    content:
      "Đi qua đủ những chuyến đi xa, deadline chồng chất và vô số lần tranh nhau chọn quán ăn tối, cả hai vẫn chọn ngồi cùng một bàn.",
  },
  {
    year: "2026",
    title: "Chính thức chốt đơn",
    content:
      "Không gia hạn thử việc thêm nữa — tụi mình quyết định đóng dấu trọn đời và rủ toàn bộ hội bạn thân tới làm nhân chứng danh dự.",
  },
];

const BODY_PRELOAD_ASSETS = [
  "hero-binder-clip.webp",
  "divider-paperclip.webp",
  "family-wax-seal.webp",
  "map-pushpin-paper.webp",
  "story-desk-clips.webp",
  "dresscode-neutral.webp",
  "calendar-stamp-ring.webp",
  "gift-box-closed.webp",
  "gift-box-open.webp",
  "rsvp-fountain-pen.webp",
  "closing-rubber-stamp.webp",
] as const;

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const RSVP_CUSTOM_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent p-0",
  heading: "text-[#182235] font-semibold font-serif",
  subtext: "text-[#5B6475]",
  card: "bg-transparent border-0 shadow-none p-0",
  input:
    "bg-[#FAF8F3] border border-[#E2DDD2] text-[#182235] placeholder:text-[#868E9D] focus:border-[#182235] focus:ring-[#182235]/12 rounded-[6px]",
  primaryBtn:
    "bg-[#182235] hover:bg-[#23324D] text-[#FAF8F3] rounded-[6px] border border-[#182235]",
  outlineBtn:
    "bg-[#FAF8F3] hover:bg-[#F2EDE3] text-[#182235] border border-[#182235]/35 rounded-[6px]",
  alert: "bg-[#FAF8F3] border border-[#C0392B]/40 text-[#182235]",
  badge: "bg-[#FAF8F3] text-[#182235] border border-[#E2DDD2]",
  optionBg: "#FAF8F3",
  optionColor: "#182235",
};

/** Leaf component so 1s countdown ticks never re-render the entire template. */
const ContractCountdownDigits = React.memo(function ContractCountdownDigits({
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
        className="mt-4 text-center text-[12.5px] text-[#5B6475]"
        style={{ fontFamily: MONO_FONT }}
      >
        {countdown?.finished ? finishedText : "ĐANG CẬP NHẬT NGÀY HIỆU LỰC"}
      </p>
    );
  }

  return (
    <div
      className="mt-5 grid w-full max-w-[308px] grid-cols-4 gap-2"
      style={{ fontFamily: MONO_FONT }}
    >
      {[
        { val: padCountdownUnit(countdown.days), lbl: "Ngày" },
        { val: padCountdownUnit(countdown.hours), lbl: "Giờ" },
        { val: padCountdownUnit(countdown.minutes), lbl: "Phút" },
        { val: padCountdownUnit(countdown.seconds), lbl: "Giây" },
      ].map((u) => (
        <div
          key={u.lbl}
          className="flex flex-col items-center rounded-[4px] border border-[#E2DDD2] bg-[#FAF8F3] py-2.5"
        >
          <span
            className="text-[22px] font-semibold leading-none tabular-nums text-[#182235]"
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {u.val}
          </span>
          <span className="mt-1.5 text-[9.5px] font-medium tracking-[0.12em] uppercase text-[#5B6475]">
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
      src={asset("divider-paperclip.webp")}
      alt=""
      aria-hidden="true"
      loading="eager"
      decoding="async"
      className="pointer-events-none mx-auto h-auto w-[224px] object-contain opacity-95 mix-blend-multiply"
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

export default function HopDongTronDoiTemplate({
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
        const scroller = rootRef.current?.closest(
          '[class*="overflow-y-auto"]',
        ) as HTMLElement | null;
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

  // Data lookups
  const groomName = data.couple?.groomName || "Minh Khôi";
  const brideName = data.couple?.brideName || "Hà Anh";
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
  const lunarClean = React.useMemo(
    () => formatLunarDateClean(nearestEvent?.lunarDate),
    [nearestEvent?.lunarDate],
  );

  const parsedCalendar = React.useMemo(() => {
    const d = new Date(primaryDateIso);
    if (Number.isNaN(d.getTime())) {
      return { year: 2027, month0: 3, day: 10 };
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
    () => (data.photos.gallery ?? []).filter((p) => Boolean(p?.url?.trim())),
    [data.photos.gallery],
  );

  const heroPhotoUrl = React.useMemo(() => {
    const h = data.photos.heroUrl?.trim();
    if (h) return h;
    return galleryPhotos[0]?.url?.trim() ?? "";
  }, [data.photos.heroUrl, galleryPhotos]);
  const showHeroPhoto = Boolean(heroPhotoUrl) && !failedUrls.has(heroPhotoUrl);

  const showAlbumQr =
    data.plan !== "free" && !hidden.has("albumQr") && Boolean(data.weddingSlug);

  const displayEyebrow = "Thiệp mời tham dự lễ cưới";
  const displayGuestName =
    guestName?.trim() || (isReadOnlyPreview ? data.ui.defaultGuestName : "");
  const contractCode = `HĐ-${heroDateParts.year || parsedCalendar.year}-01`;

  const rootHeightLock = !coverGone
    ? contained
      ? "h-full overflow-hidden"
      : "h-screen-dvh max-h-full overflow-hidden"
    : "";

  const heroHeightStyle: React.CSSProperties =
    lockedHeroHeight !== null ? { height: `${lockedHeroHeight}px` } : {};

  const familyCols = React.useMemo(() => {
    const groomCol = {
      role: "Nhà Trai",
      parents: groomParents,
      personName: groomFullName,
      roleSub: "Bên A · Chú Rể",
    };
    const brideCol = {
      role: "Nhà Gái",
      parents: brideParents,
      personName: brideFullName,
      roleSub: "Bên B · Cô Dâu",
    };
    return hostFirst === "bride" ? [brideCol, groomCol] : [groomCol, brideCol];
  }, [hostFirst, groomParents, brideParents, groomFullName, brideFullName]);

  return (
    <div
      ref={rootRef}
      data-template="hop-dong-tron-doi"
      className={cn(
        "relative mx-auto w-full max-w-[460px] text-[#182235]",
        rootHeightLock,
        coverGone && "min-h-full overflow-x-clip",
      )}
      style={{
        backgroundColor: PAPER_BG,
        backgroundImage: `url('${asset("bg-paper-legal.webp")}')`,
        backgroundRepeat: "repeat-y",
        backgroundSize: "100% auto",
        fontFamily: BODY_FONT,
      }}
    >
      {/* Nút nhạc nổi (chỉ hiện trên link công khai gửi khách khi chưa bị ẩn) */}
      {!externalMusicControl && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title}
          visible={!hidden.has("music")}
          tone="minimal"
        />
      )}

      {/* Bìa hồ sơ mở im lặng */}
      {!coverGone && (
        <ContractCover
          guestName={displayGuestName}
          eyebrow={displayEyebrow}
          groomName={groomName}
          brideName={brideName}
          contractCode={contractCode}
          contained={contained}
          isCompact={isCompactHero}
          lockedHeight={lockedHeroHeight}
          opening={coverOpening}
          onStartOpen={handleStartOpen}
          onComplete={handleCoverComplete}
        />
      )}

      {/* ---------- HERO TĨNH 0px ---------- */}
      <section
        id="hero"
        className={cn(
          "relative flex w-full shrink-0 flex-col items-center justify-between overflow-hidden px-5 text-center",
          lockedHeroHeight === null && "h-[100svh] min-h-[600px] max-h-[840px]",
          isCompactHero ? "pb-5 pt-5" : "pb-7 pt-7",
        )}
        style={{ ...heroHeightStyle, order: -1 }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[12px] border border-[#182235]/16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[17px] border border-[#B89352]/32"
        />

        {/* Dòng đầu trang hành chính */}
        <div
          className="relative z-10 flex w-full items-center justify-between px-3 pt-1"
          style={{ fontFamily: MONO_FONT }}
        >
          <span className="text-[10px] font-medium tracking-[0.14em] text-[#5B6475]">
            {contractCode}
          </span>
          <span className="rounded-[2px] border border-[#15803D] bg-[#FFFFFF]/90 px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.12em] uppercase text-[#15803D]">
            CÓ HIỆU LỰC
          </span>
        </div>

        {/* Ảnh cưới thật kẹp bởi hero-binder-clip.webp */}
        <div className="relative z-10 my-auto flex w-full flex-col items-center pt-3">
          <p
            className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-[#5B6475]"
            style={{ fontFamily: BODY_FONT }}
          >
            {displayEyebrow}
          </p>

          <div
            className={cn(
              "relative mx-auto w-full",
              isCompactHero ? "mt-10 max-w-[206px]" : "mt-12 max-w-[248px]",
            )}
          >
            <img
              src={asset("hero-binder-clip.webp")}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className={cn(
                "pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 object-contain mix-blend-multiply",
                isCompactHero ? "-top-[26px] w-[40px]" : "-top-[32px] w-[48px]",
              )}
            />

            <div className="relative rounded-[3px] border-[5px] border-[#FFFFFF] bg-[#EDE8DD] shadow-[0_14px_30px_-14px_rgba(24,34,53,0.28)] ring-1 ring-[#E2DDD2]">
              <div className="relative overflow-hidden rounded-[1px]">
                {showHeroPhoto ? (
                  <SafeImg
                    src={heroPhotoUrl}
                    alt={`${groomName} và ${brideName}`}
                    onBroken={() => markFailedUrl(heroPhotoUrl)}
                    className={cn(
                      "w-full object-cover object-[50%_20%]",
                      isCompactHero ? "aspect-[4/4.2]" : "aspect-[3/3.45]",
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      "flex w-full flex-col items-center justify-center gap-2 bg-[#F4EFE5] px-4 text-[#5B6475]",
                      isCompactHero ? "aspect-[4/4.2]" : "aspect-[3/3.45]",
                    )}
                    style={{ fontFamily: MONO_FONT }}
                  >
                    <span className="text-[11px] font-medium tracking-[0.12em] uppercase">
                      Đính kèm ảnh cưới
                    </span>
                  </div>
                )}
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 bottom-2.5 z-20 -rotate-[10deg] rounded-[3px] border-[2px] border-[#C0392B] bg-[#FAF8F3]/95 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[#C0392B] shadow-sm"
                style={{ fontFamily: MONO_FONT }}
              >
                CHỐT ĐƠN
              </div>
            </div>
          </div>

          {/* Tên cặp đôi 3 hàng dọc — Playfair Display + Pinyon Script & */}
          <div className={cn(isCompactHero ? "mt-3" : "mt-4")}>
            <h1
              className={cn(
                "font-semibold tracking-[-0.01em] text-[#182235]",
                isCompactHero ? "text-[30px] leading-[1.12]" : "text-[36px] leading-[1.1]",
              )}
              style={{ fontFamily: DISPLAY_FONT }}
            >
              <span className="block">{groomName}</span>
              <span
                className={cn(
                  "my-0.5 block font-normal leading-[0.88] text-[#C0392B]",
                  isCompactHero ? "text-[30px]" : "text-[36px]",
                )}
                style={{ fontFamily: SCRIPT_FONT, fontSynthesis: "none" }}
              >
                &amp;
              </span>
              <span className="block">{brideName}</span>
            </h1>
          </div>
        </div>

        {/* Chân trang Hero: ngày ký kết */}
        <div
          className="relative z-10 flex flex-col items-center gap-1 pb-1"
          style={{ fontFamily: MONO_FONT }}
        >
          <span className="text-[12.5px] font-semibold tracking-[0.16em] text-[#182235]">
            {heroDateParts.day}.{heroDateParts.month}.{heroDateParts.year}
          </span>
          {lunarClean && (
            <span className="text-[10.5px] text-[#5B6475]">({lunarClean})</span>
          )}
          <m.span
            aria-hidden="true"
            animate={prefersReduced ? undefined : { y: [0, 4, 0] }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
            }
            className="mt-1 text-[10px] tracking-[0.14em] uppercase text-[#B89352]"
          >
            ↓ Cuộn xem điều khoản
          </m.span>
        </div>
      </section>

      {/* ---------- THÂN THIỆP: MOUNT SAU KHI MỞ BÌA ---------- */}
      {coverGone && (
        <main className="relative flex flex-col">
          {/* ---------- SECTION 2: FAMILY ---------- */}
          {!hidden.has("family") && (
            <section
              id="family"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("family") }}
            >
              <ChateauCascade rootMargin="0px 0px 120px 0px">
                {(inView) => (
                  <>
                    <SectionDivider />
                    <img
                      src={asset("family-wax-seal.webp")}
                      alt="Dấu sáp đỏ và kẹp giấy đồng"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none mx-auto mt-6 h-auto w-[142px] object-contain mix-blend-multiply"
                    />
                    <InkSweepReveal active={inView} className="mt-3">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Hai Bên Gia Đình
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                      {familyCols.map((col, i) => (
                        <StorybookRise
                          key={col.role}
                          active={inView}
                          delay={0.14 + i * 0.1}
                          className="rounded-[6px] border border-[#E2DDD2] bg-[#FFFFFF] px-3 py-4 shadow-[0_6px_18px_-12px_rgba(24,34,53,0.16)]"
                        >
                          <p
                            className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#C0392B]"
                            style={{ fontFamily: MONO_FONT }}
                          >
                            {col.role}
                          </p>
                          <div className="mt-2.5 space-y-0.5 text-[12px] leading-[1.45] text-[#5B6475]">
                            {col.parents.length > 0 ? (
                              col.parents.map((line, idx) => (
                                <p key={idx} className="break-words">
                                  {line}
                                </p>
                              ))
                            ) : (
                              <p>Đang cập nhật</p>
                            )}
                          </div>
                          <div className="mx-auto my-3 h-px w-8 bg-[#E2DDD2]" />
                          <p
                            className="break-words text-[15px] font-semibold leading-[1.32] text-[#182235]"
                            style={{ fontFamily: DISPLAY_FONT }}
                          >
                            {col.personName}
                          </p>
                          <p
                            className="mt-1 text-[9.5px] tracking-[0.06em] uppercase text-[#B89352]"
                            style={{ fontFamily: MONO_FONT }}
                          >
                            {col.roleSub}
                          </p>
                        </StorybookRise>
                      ))}
                    </div>

                    {data.quote?.trim() && (
                      <ChateauSoftFade active={inView} delay={0.28}>
                        <blockquote
                          className="mx-auto mt-6 max-w-[314px] border-l-2 border-[#B89352] pl-3.5 text-left text-[15px] italic leading-[1.62] text-[#5B6475]"
                          style={{ fontFamily: DISPLAY_FONT }}
                        >
                          &ldquo;{data.quote.trim()}&rdquo;
                        </blockquote>
                      </ChateauSoftFade>
                    )}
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
                    <SectionDivider />
                    <img
                      src={asset("map-pushpin-paper.webp")}
                      alt="Tờ giấy gấp cắm đinh ghim đỏ đánh dấu địa điểm"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none mx-auto mt-6 h-auto w-[198px] object-contain mix-blend-multiply"
                    />
                    <InkSweepReveal active={inView} className="mt-3">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Tọa Độ Tập Kết
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div className="mt-4 space-y-3">
                      {visibleEvents.map((ev, idx) => {
                        const evIso = resolveEventIso(ev.startsAt ?? data.date);
                        const evParts = formatWeddingDateParts(evIso);
                        const directionsUrl = getEventDirectionsUrl(ev);
                        return (
                          <StorybookRise
                            key={ev.id ?? idx}
                            active={inView}
                            delay={0.12 + idx * 0.1}
                            className="rounded-[6px] border border-[#E2DDD2] bg-[#FFFFFF] px-5 py-5 shadow-[0_8px_20px_-14px_rgba(24,34,53,0.18)]"
                          >
                            <p
                              className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#C0392B]"
                              style={{ fontFamily: MONO_FONT }}
                            >
                              {ev.title || `Điều khoản địa điểm 0${idx + 1}`}
                            </p>
                            <p
                              className="mt-2 text-[14px] font-semibold text-[#182235]"
                              style={{ fontFamily: MONO_FONT }}
                            >
                              {[
                                evParts.time,
                                `${evParts.day}/${evParts.month}/${evParts.year}`,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {ev.venueName && (
                              <p
                                className="mt-2 text-[17px] font-semibold text-[#182235]"
                                style={{ fontFamily: DISPLAY_FONT }}
                              >
                                {ev.venueName}
                              </p>
                            )}
                            {ev.venueAddress && (
                              <p className="mt-1 text-[13px] leading-[1.55] text-[#5B6475]">
                                {ev.venueAddress}
                              </p>
                            )}
                            {directionsUrl && (
                              <a
                                href={directionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[4px] border border-[#182235] bg-[#182235] px-5 py-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#FAF8F3] transition-colors hover:bg-[#23324D]"
                                style={{ fontFamily: MONO_FONT }}
                              >
                                <MapPin className="h-3.5 w-3.5" />
                                Chỉ đường Google Maps
                              </a>
                            )}
                          </StorybookRise>
                        );
                      })}
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 4: STORY ---------- */}
          {data.plan !== "free" && !hidden.has("story") && storyItems.length > 0 && (
            <section
              id="story"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("story") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <SectionDivider />
                    <img
                      src={asset("story-desk-clips.webp")}
                      alt="Kẹp giấy đồng và băng keo giấy"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none mx-auto mt-6 h-auto w-[168px] object-contain mix-blend-multiply"
                    />
                    <InkSweepReveal active={inView} className="mt-2">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Hành Trình Thẩm Định
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div className="mt-4 space-y-3 text-left">
                      {storyItems.map((item, idx) => {
                        const storyPhoto =
                          item.imageUrl?.trim() && !failedUrls.has(item.imageUrl.trim())
                            ? item.imageUrl.trim()
                            : "";
                        return (
                          <StorybookSideSlide
                            key={`${item.year}-${idx}`}
                            active={inView}
                            from={idx % 2 === 0 ? "left" : "right"}
                            delay={0.12 + idx * 0.12}
                            className="rounded-[6px] border border-[#E2DDD2] bg-[#FFFFFF] p-4 shadow-[0_8px_20px_-14px_rgba(24,34,53,0.16)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="rounded-[2px] border border-[#B89352]/60 bg-[#FAF8F3] px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-[#182235]"
                                style={{ fontFamily: MONO_FONT }}
                              >
                                MỤC 0{idx + 1}
                              </span>
                              {item.year && (
                                <span
                                  className="text-[11px] font-semibold tracking-[0.12em] text-[#C0392B]"
                                  style={{ fontFamily: MONO_FONT }}
                                >
                                  {item.year}
                                </span>
                              )}
                            </div>

                            <h3
                              className="mt-2.5 text-[17px] font-semibold leading-[1.3] text-[#182235]"
                              style={{ fontFamily: DISPLAY_FONT }}
                            >
                              {item.title}
                            </h3>

                            {storyPhoto && (
                              <div className="mt-3 overflow-hidden rounded-[4px] border border-[#E2DDD2]">
                                <SafeImg
                                  src={storyPhoto}
                                  alt={item.title || `Kỷ niệm ${idx + 1}`}
                                  onBroken={() => markFailedUrl(storyPhoto)}
                                  className="aspect-[16/10] w-full object-cover object-[50%_25%]"
                                />
                              </div>
                            )}

                            {item.content && (
                              <ChateauWordReveal
                                active={inView}
                                delay={0.2 + idx * 0.08}
                                className="mt-2 text-[13px] leading-[1.65] text-[#5B6475]"
                                text={item.content}
                              />
                            )}
                          </StorybookSideSlide>
                        );
                      })}
                    </div>
                  </>
                )}
              </ChateauCascade>
            </section>
          )}

          {/* ---------- SECTION 5: DRESS CODE & TIMELINE ---------- */}
          {!hidden.has("dresscode") && (
            <section
              id="dresscode"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("dresscode") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <SectionDivider />
                    <img
                      src={asset("dresscode-neutral.webp")}
                      alt="Vải linen trung tính và phụ kiện trang phục dự tiệc"
                      loading="eager"
                      decoding="async"
                      className="pointer-events-none mx-auto mt-6 h-auto w-[198px] object-contain mix-blend-multiply"
                    />
                    <InkSweepReveal active={inView} className="mt-2">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Quy Chuẩn Đồng Phục
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div
                      className="mt-4 rounded-[6px] border border-[#E2DDD2] px-5 py-5 shadow-[0_8px_20px_-14px_rgba(24,34,53,0.16)]"
                      style={{ backgroundColor: SURFACE_CARD }}
                    >
                      {!data.hideDressCode && (
                        <>
                          <div className="flex items-center justify-center gap-4">
                            {dressColors.map((hex, i) => (
                              <span
                                key={`${hex}-${i}`}
                                className="h-9 w-9 rounded-full border border-[#E2DDD2] shadow-sm ring-2 ring-[#FAF8F3]"
                                style={{ backgroundColor: hex }}
                                aria-label={`Màu trang phục ${i + 1}: ${hex}`}
                              />
                            ))}
                          </div>
                          {timelineItems.length > 0 && (
                            <div className="my-5 border-t border-dashed border-[#E2DDD2]" />
                          )}
                        </>
                      )}

                      {timelineItems.length > 0 && (
                        <>
                          <p
                            className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#C0392B]"
                            style={{ fontFamily: MONO_FONT }}
                          >
                            Lịch Trình Thi Hành
                          </p>
                          <ul className="mt-4 space-y-2.5 text-left">
                            {timelineItems.map((slot, idx) => (
                              <li
                                key={slot.id ?? `${slot.time}-${idx}`}
                                className="flex items-baseline gap-2.5 border-b border-dotted border-[#E2DDD2] pb-2 last:border-b-0 last:pb-0"
                              >
                                <span
                                  className="w-[52px] shrink-0 text-[12.5px] font-semibold tabular-nums text-[#182235]"
                                  style={{ fontFamily: MONO_FONT }}
                                >
                                  {slot.time}
                                </span>
                                <span className="text-[13px] leading-[1.45] text-[#5B6475]">
                                  {slot.label}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </>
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
                    <SectionDivider />
                    <InkSweepReveal active={inView} className="mt-6">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Ngày Ký Kết
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div
                      className="mx-auto mt-4 flex w-full max-w-[344px] flex-col items-center rounded-[6px] border border-[#E2DDD2] px-4 py-6 shadow-[0_8px_20px_-14px_rgba(24,34,53,0.16)]"
                      style={{ backgroundColor: SURFACE_CARD }}
                    >
                      <p
                        className="text-[17px] font-semibold tracking-[0.06em] uppercase text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Tháng {parsedCalendar.month0 + 1} · {parsedCalendar.year}
                      </p>
                      {lunarClean && (
                        <p className="mt-1 text-[11.5px] text-[#5B6475]">
                          ({lunarClean})
                        </p>
                      )}

                      <div
                        className="mt-4 grid w-full grid-cols-7 gap-y-2 text-[10.5px] font-semibold text-[#5B6475]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {WEEKDAY_LABELS.map((d) => (
                          <span key={d}>{d}</span>
                        ))}
                      </div>

                      <div
                        className="mt-2 grid w-full grid-cols-7 gap-y-1.5 text-[13px] text-[#182235]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {calendarCells.map((cell, idx) => {
                          if (!cell) return <span key={`empty-${idx}`} />;
                          const isWeddingDay = cell === parsedCalendar.day;
                          return (
                            <span
                              key={`day-${cell}-${idx}`}
                              className={cn(
                                "relative mx-auto flex h-10 w-10 items-center justify-center tabular-nums",
                                isWeddingDay && "font-semibold text-[#C0392B]",
                              )}
                            >
                              {isWeddingDay && (
                                <StorybookRingPop active={inView}>
                                  <img
                                    src={asset("calendar-stamp-ring.webp")}
                                    alt=""
                                    aria-hidden="true"
                                    loading="eager"
                                    decoding="async"
                                    className="pointer-events-none h-10 w-10 object-contain"
                                  />
                                </StorybookRingPop>
                              )}
                              <span className="relative z-10">{cell}</span>
                            </span>
                          );
                        })}
                      </div>

                      <ContractCountdownDigits
                        primaryDateIso={primaryDateIso}
                        finishedText="Hợp đồng đã chính thức có hiệu lực!"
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
                    <SectionDivider />
                    <InkSweepReveal active={inView} className="mt-6">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Quỹ Chung Trọn Đời
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
                    />

                    <div className="mt-4 flex flex-col items-center">
                      <m.button
                        type="button"
                        onClick={handleGiftClick}
                        whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                        aria-label="Mở hộp quỹ chung mừng cưới"
                        className="relative h-[186px] w-[186px] cursor-pointer touch-manipulation border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#182235]"
                      >
                        <img
                          src={asset("gift-box-closed.webp")}
                          alt="Hộp quà linen kem thắt nơ đỏ"
                          loading="eager"
                          decoding="async"
                          className={cn(
                            "pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-multiply transition-opacity duration-300",
                            isGiftOpening ? "opacity-0" : "opacity-100",
                          )}
                        />
                        <img
                          src={asset("gift-box-open.webp")}
                          alt="Hộp quà mở nắp lộ phong bì đỏ và kẹp giấy đồng"
                          loading="eager"
                          decoding="async"
                          className={cn(
                            "pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-multiply transition-opacity duration-300",
                            isGiftOpening ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </m.button>
                      <button
                        type="button"
                        onClick={handleGiftClick}
                        className="mt-3 min-h-[40px] cursor-pointer rounded-[4px] border border-[#182235] bg-[#182235] px-6 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FAF8F3] transition-colors hover:bg-[#23324D]"
                        style={{ fontFamily: MONO_FONT }}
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
              <SectionDivider />
              <img
                src={asset("rsvp-fountain-pen.webp")}
                alt="Bút máy navy và thẻ ký tên"
                loading="eager"
                decoding="async"
                className="pointer-events-none relative z-10 mx-auto -mb-3 mt-5 block h-auto w-[68%] max-w-[238px] object-contain mix-blend-multiply"
              />
              <div
                className="relative rounded-[6px] border px-5 pb-6 pt-7 shadow-[0_12px_28px_-16px_rgba(24,34,53,0.18)]"
                style={{ backgroundColor: SURFACE_CARD, borderColor: BORDER_SUBTLE }}
              >
                <TemplateRsvpSection
                  data={data}
                  mode={mode}
                  tone="minimal"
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

          {/* ---------- SECTION 9: ALBUM (ẢNH CƯỚI THẬT) ---------- */}
          {!hidden.has("album") && (
            <section
              id="album"
              className="relative px-5 py-10 text-center"
              style={{ order: orderOf("album") }}
            >
              <ChateauCascade>
                {(inView) => (
                  <>
                    <SectionDivider />
                    <InkSweepReveal active={inView} className="mt-6">
                      <h2
                        className="text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
                        style={{ fontFamily: DISPLAY_FONT }}
                      >
                        Bằng Chứng Đính Kèm
                      </h2>
                    </InkSweepReveal>
                    <ChateauLineExpand
                      active={inView}
                      delay={0.12}
                      className="mx-auto my-3 h-px w-16 bg-[#C0392B]"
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
                          const visibleSlice = galleryPhotos.slice(0, 8);
                          const remaining = galleryPhotos.length - 8;
                          const showMore = idx === 7 && remaining > 0;
                          const isBroken = failedUrls.has(photo.url);
                          const isTrailingOdd =
                            visibleSlice.length > 1 &&
                            visibleSlice.length % 2 === 1 &&
                            idx === visibleSlice.length - 1;
                          const figLabel = `FIG. ${String(idx + 1).padStart(2, "0")}`;
                          return (
                            <button
                              key={photo.id ?? `${photo.url}-${idx}`}
                              type="button"
                              onClick={() => setLightboxIdx(idx)}
                              className={cn(
                                "group relative block w-full cursor-pointer overflow-hidden rounded-[4px] border border-[#E2DDD2] bg-[#FFFFFF] p-1.5 pb-2.5 text-left shadow-[0_6px_16px_-10px_rgba(24,34,53,0.16)] transition-transform active:scale-[0.98]",
                                isTrailingOdd && "col-span-2",
                              )}
                              aria-label={
                                showMore
                                  ? `Xem thêm ${remaining} ảnh cưới`
                                  : `Xem ảnh cưới ${idx + 1}`
                              }
                            >
                              <div className="relative overflow-hidden rounded-[2px] bg-[#EDE8DD]">
                                {isBroken ? (
                                  <div
                                    className={cn(
                                      "flex w-full items-center justify-center px-2 text-xs text-[#5B6475]",
                                      isTrailingOdd ? "aspect-[16/10]" : "aspect-[3/4]",
                                    )}
                                  >
                                    Không tải được ảnh
                                  </div>
                                ) : (
                                  <SafeImg
                                    src={photo.url}
                                    alt={photo.alt || `Ảnh cưới ${idx + 1}`}
                                    onBroken={() => markFailedUrl(photo.url)}
                                    className={cn(
                                      "w-full object-cover object-[50%_20%]",
                                      isTrailingOdd ? "aspect-[16/10]" : "aspect-[3/4]",
                                      showMore && "scale-105 blur-[3px]",
                                    )}
                                  />
                                )}
                                {showMore && (
                                  <span
                                    className="absolute inset-0 flex items-center justify-center bg-[#182235]/60 text-[24px] font-semibold text-[#FAF8F3]"
                                    style={{ fontFamily: MONO_FONT }}
                                  >
                                    +{remaining}
                                  </span>
                                )}
                              </div>
                              <span
                                className="mt-2 block text-center text-[9.5px] font-medium tracking-[0.14em] text-[#5B6475]"
                                style={{ fontFamily: MONO_FONT }}
                              >
                                {figLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className="mt-5 rounded-[6px] border border-dashed border-[#E2DDD2] bg-[#FFFFFF] px-5 py-8 text-[12.5px] text-[#5B6475]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        Chưa đính kèm ảnh cưới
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
                className="rounded-[6px] border px-5 py-6 shadow-[0_8px_20px_-14px_rgba(24,34,53,0.16)]"
                style={{ backgroundColor: SURFACE_CARD, borderColor: BRASS }}
              >
                <GuestAlbumQr slug={data.weddingSlug!} />
              </div>
            </section>
          )}

          {/* ---------- FOOTER ---------- */}
          <footer
            id="closing"
            className="relative px-6 pb-16 pt-10 text-center"
            style={{ order: 999, color: INK_NAVY }}
          >
            <SectionDivider />
            <img
              src={asset("closing-rubber-stamp.webp")}
              alt="Con dấu gỗ và kẹp giấy đồng"
              loading="eager"
              decoding="async"
              className="pointer-events-none mx-auto mt-6 h-auto w-[156px] object-contain mix-blend-multiply"
            />
            <p
              className="mt-4 text-[26px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#182235]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Trân trọng cảm ơn
            </p>
            <p className="mx-auto mt-2 max-w-[300px] text-[13px] leading-[1.65] text-[#5B6475]">
              {data.ui?.thankYouBody?.trim() ||
                "Hẹn gặp bạn đúng giờ — nhớ mang theo chiếc bụng đói và thật nhiều năng lượng vui nhé!"}
            </p>
            <p
              className="mt-4 text-[22px] italic font-normal leading-[1.3] text-[#182235]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              {groomName}{" "}
              <span
                className="mx-0.5 inline-block font-normal text-[#C0392B]"
                style={{
                  fontFamily: SCRIPT_FONT,
                  fontSynthesis: "none",
                  fontSize: "1.22em",
                }}
              >
                &amp;
              </span>{" "}
              {brideName}
            </p>
            <div
              className="mx-auto mt-3.5 inline-flex items-center gap-2 rounded-[3px] border border-[#C0392B] px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#C0392B]"
              style={{ fontFamily: MONO_FONT }}
            >
              <span>ĐÃ ĐÓNG DẤU</span>
              <span>·</span>
              <span className="text-[#182235]">{contractCode}</span>
            </div>
            <p
              className="mt-3 text-[10px] tracking-[0.12em] uppercase text-[#5B6475]"
              style={{ fontFamily: MONO_FONT }}
            >
              HIỆU LỰC TRỌN ĐỜI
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
        tone="minimal"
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
