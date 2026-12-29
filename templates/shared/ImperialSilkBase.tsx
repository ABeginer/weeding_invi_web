"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Calendar,
  Clock,
} from "lucide-react";
import { m, AnimatePresence, useReducedMotion } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { useGiftBoxInteraction } from "@/hooks/useGiftBoxInteraction";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { playCoverSfx } from "@/lib/sfx";
import { playOpenCardSound } from "@/lib/sound-effects";
import { cn, formatLunarDateClean, formatWeddingDateParts } from "@/lib/utils";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import {
  getVisibleEvents,
  getNearestUpcomingEvent,
  getEventDirectionsUrl,
} from "@/lib/events";
import type { TemplatePhotoItem } from "@/lib/wedding-types";
import { TemplateRsvpSection } from "../shared/TemplateRsvpSection";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import { useWeddingCountdown } from "../shared/useCountdown";
import type { WeddingTemplateProps } from "../types";

export interface ImperialSilkThemeConfig {
  id: string;
  altLabel: string;
  titleFont: string;
  defaultGroomName: string;
  defaultBrideName: string;
  coverSfx: "silk" | "open-card";
  dust: { color: string; glowColor: string; baseDuration: number };
  palette: {
    primary: string;
    primaryDark: string;
    ink: string;
    muted: string;
    gold: string;
    goldLight: string;
    borderSoft: string;
    surfaceTint: string;
    surface: string;
  };
  defaultDress: Array<{ name: string; color: string }>;
  assets: {
    bgDesktop: string;
    bgMobile: string;
    corner: string;
    waxSeal: string;
    divider: string;
    archFrame: string;
    giftBoxNormal: string;
    giftBoxGlow: string;
    giftBoxOpen: string;
  };
}

const TEXT_WHITE = "#FFFFFF";
const COUPLE_FONT = 'var(--font-pinyon-script), "Pinyon Script", cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const EASE_IMPERIAL = [0.22, 1, 0.36, 1] as const;

export interface ImperialSilkBaseProps extends WeddingTemplateProps {
  theme: ImperialSilkThemeConfig;
}

function cleanParentLine(line: string): string {
  return line.replace(/^(thân sinh|cha mẹ|song thân)\s*[:：]\s*/i, "").trim();
}

function splitParentNames(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/\s*&\s*|\r?\n/)
    .map((s) => cleanParentLine(s))
    .filter(Boolean);
}



/**
 * Hiệu ứng bụi vàng ngọc sa trôi nhẹ trên bìa thiệp (pointer-events-none, tuyệt đối không dùng emoji lá)
 */
function BotanicalGoldDust({ count = 16 }: { count?: number }) {
  const shouldReduceMotion = useReducedMotion();
  const particles = React.useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: (i * 19 + 7) % 100,
      y: (i * 23 + 11) % 100,
      size: (i % 3) + 2,
      duration: 3.8 + (i % 4) * 0.8,
      delay: (i % 5) * 0.4,
    }));
  }, [count]);

  if (shouldReduceMotion) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {particles.map((p) => (
        <m.div
          key={p.id}
          className="absolute rounded-full bg-[var(--is-gold-light)] shadow-[0_0_8px_#A8894B]"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: ["0px", "-24px", "0px"],
            opacity: [0.2, 0.85, 0.2],
            scale: [0.8, 1.25, 0.8],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

export function ImperialSilkBase({
  theme,
  data,
  mode = "preview",
  isOpened = false,
  onOpenedChange,
  contained = false,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  guestName,
}: ImperialSilkBaseProps) {
  const JADE_DEEP = theme.palette.primary;
  const SAGE_IVORY_BG = theme.palette.surface;
  const TITLE_FONT = theme.titleFont;
  const DEFAULT_DRESS = theme.defaultDress;
  // Trạng thái mở bìa thiệp
  const [isOpen, setIsOpen] = React.useState(isOpened);
  const [isOpening, setIsOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(isOpened);

  // 2-way sync với parent frame
  const parentOpenedRef = React.useRef(isOpened);
  React.useEffect(() => {
    let syncTimer: number | undefined;
    if (isOpened && !isOpen) {
      syncTimer = window.setTimeout(() => {
        setIsOpen(true);
        setCoverGone(true);
      }, 0);
    } else if (!isOpened && parentOpenedRef.current) {
      syncTimer = window.setTimeout(() => {
        setIsOpen(false);
        setCoverGone(false);
        setIsOpening(false);
      }, 0);
    }
    parentOpenedRef.current = isOpened;
    return () => {
      if (syncTimer !== undefined) window.clearTimeout(syncTimer);
    };
  }, [isOpened, isOpen]);

  const handleOpenCover = () => {
    if (isOpen || isOpening) return;
    onOpenedChange?.(true);
    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch { }
    setIsOpening(true);
    if (theme.coverSfx === "silk") { playCoverSfx("silk"); } else { playOpenCardSound(); }
    setTimeout(() => {
      setIsOpen(true);
      setCoverGone(true);
      setIsOpening(false);
      if (!contained && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }, 650);
  };

  // Gift modal state & Box hover
  // Gift modal state & Parcel interaction (700ms delay + SFX box)
  const {
    stage: boxState,
    setStage: setBoxState,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal,
  } = useGiftBoxInteraction({
    sfxType: "box",
  });

  // Lightbox modal state
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  // Album photos (gói Free tối đa 5 ảnh, không in dòng chữ quảng cáo)
  const albumPhotos = React.useMemo<TemplatePhotoItem[]>(() => {
    const list = data.photos?.gallery || [];
    return data.plan === "free" ? list.slice(0, 5) : list;
  }, [data.photos?.gallery, data.plan]);

  const [activePhotoIdx, setActivePhotoIdx] = React.useState(0);

  // Multi-event support
  const visibleEvents = getVisibleEvents(data);
  const targetEvent = getNearestUpcomingEvent(visibleEvents, data.date);
  const eventDateStr = targetEvent.startsAt || data.date || "2026-12-18";
  const dateParts = formatWeddingDateParts(eventDateStr);
  const lunarDateClean = targetEvent.lunarDate
    ? formatLunarDateClean(targetEvent.lunarDate)
    : "Ngày Hoàng Đạo";

  // Countdown timer dùng chung (an toàn hydration)
  const timeLeft = useWeddingCountdown(eventDateStr);

  // Calendar month days calculation (hỗ trợ đa lễ)
  const calendarData = React.useMemo(() => {
    const d = new Date(eventDateStr);
    const year = d.getFullYear() || 2026;
    const month = d.getMonth() || 11;
    const currentDay = d.getDate() || 18;

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const eventDays = new Set(
      visibleEvents
        .map((evt) => {
          const dt = new Date(evt.startsAt || eventDateStr);
          return dt.getFullYear() === year && dt.getMonth() === month ? dt.getDate() : null;
        })
        .filter((val): val is number => val !== null)
    );
    if (eventDays.size === 0) {
      eventDays.add(currentDay);
    }

    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      days.push(day);
    }
    return {
      days,
      currentDay,
      eventDays,
      monthYear: `THÁNG ${month + 1} / ${year}`,
    };
  }, [eventDateStr, visibleEvents]);

  // Section order & hidden sections
  const hiddenSections = React.useMemo(() => {
    return new Set(data.hiddenSections || []);
  }, [data.hiddenSections]);

  const defaultOrder = CANONICAL_SECTION_ORDER;

  const sectionOrder = React.useMemo(() => {
    const order = data.sectionOrder || defaultOrder;
    const seen = new Set(order);
    const remaining = defaultOrder.filter((key) => !seen.has(key));
    return [...order, ...remaining];
  }, [data.sectionOrder, defaultOrder]);

  const orderOf = React.useCallback(
    (key: string) => {
      const idx = sectionOrder.indexOf(key);
      return idx === -1 ? 99 : idx;
    },
    [sectionOrder]
  );

  const groomDisplayName = data.couple?.groomName || theme.defaultGroomName;
  const brideDisplayName = data.couple?.brideName || theme.defaultBrideName;
  const groomFullName = data.couple?.groomFullName || groomDisplayName;
  const brideFullName = data.couple?.brideFullName || brideDisplayName;

  const groomParentsList = splitParentNames(data.couple?.groomParents);
  const brideParentsList = splitParentNames(data.couple?.brideParents);

  const heroPhotoUrl = data.photos?.heroUrl;
  const groomPhotoUrl = data.photos?.groomUrl;
  const bridePhotoUrl = data.photos?.brideUrl;

  // Calendar links
  const calendarLinks = React.useMemo(() => {
    const title = encodeURIComponent(
      `Lễ Thành Hôn: ${groomDisplayName} & ${brideDisplayName}`
    );
    const details = encodeURIComponent(
      `Trân trọng kính mời Quý khách đến chung vui cùng hai gia đình chúng tôi tại ${targetEvent?.venueName || targetEvent?.venueAddress || "Hôn trường"
      }.`
    );
    const location = encodeURIComponent(
      targetEvent?.venueAddress || targetEvent?.venueName || ""
    );
    const d = new Date(eventDateStr);
    const startIso = d.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const endDate = new Date(d.getTime() + 3 * 3600 * 1000);
    const endIso = endDate.toISOString().replace(/-|:|\.\d\d\d/g, "");

    const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
    return { google };
  }, [groomDisplayName, brideDisplayName, targetEvent, eventDateStr]);

  return (
    <div
      className={cn(
        "relative w-full text-[var(--is-ink)] antialiased select-none overflow-x-hidden",
        !coverGone
          ? contained
            ? "h-full overflow-hidden"
            : "h-screen-dvh max-h-full overflow-hidden"
          : "min-h-screen-dvh"
      )}
      style={{
        backgroundColor: SAGE_IVORY_BG,
        fontFamily: BODY_FONT,
        ["--is-primary" as string]: theme.palette.primary,
        ["--is-primary-dark" as string]: theme.palette.primaryDark,
        ["--is-ink" as string]: theme.palette.ink,
        ["--is-muted" as string]: theme.palette.muted,
        ["--is-gold" as string]: theme.palette.gold,
        ["--is-gold-light" as string]: theme.palette.goldLight,
        ["--is-border-soft" as string]: theme.palette.borderSoft,
        ["--is-surface-tint" as string]: theme.palette.surfaceTint,
        ["--is-surface" as string]: theme.palette.surface,
      }}
    >
      {/* --------------------------------------------------------
          TRANG BÌA (COVER SECTION)
          Phân tầng Z-Index chuẩn Anti-Blur & Anti-Drift (§5.1 card_exp.md):
          z-0: Background nhung xanh ngọc bích (mobile / desktop)
          z-[5]: Bụi vàng ngọc sa trôi nhẹ (không emoji lá)
          z-10: Thẻ lụa ngà #F6F8F4 bo góc viền vàng đồng + mai_lan_corner
          z-20: Con dấu sáp ngọc bích, tên cặp đôi 3 dòng, nút Mở Thiệp
          -------------------------------------------------------- */}
      <AnimatePresence>
        {!coverGone && (
          <m.div
            key="envelope-cover"
            className={cn(
              "z-50 w-full max-w-full overflow-hidden flex flex-col items-center justify-center select-none",
              contained
                ? "h-full px-4 py-6"
                : "absolute inset-0 px-4 py-4 sm:px-6"
            )}
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 0.96,
              transition: { duration: 0.65, ease: EASE_IMPERIAL },
            }}
          >
            {/* z-0: Ảnh nền nhung xanh rừng ngọc bích sắc nét 100% */}
            <div className="absolute inset-0 z-0">
              <picture>
                {!contained && (
                  <source
                    media="(min-width: 768px)"
                    srcSet={theme.assets.bgDesktop}
                  />
                )}
                <img decoding="async"
                  src={theme.assets.bgMobile}
                  alt={`Nền nhung ${theme.altLabel}`}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </picture>
              <div
                className="absolute inset-0 bg-[var(--is-primary-dark)]/45 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            {/* z-[5]: Bụi vàng ngọc sa trôi chậm */}
            <BotanicalGoldDust count={16} />

            {/* Màn xanh ngọc bích tách cánh khi bấm Mở Thiệp (z-[5] pointer-events-none) */}
            {isOpening && (
              <div className="pointer-events-none absolute inset-0 z-[5] flex overflow-hidden">
                <m.div
                  className="w-1/2 h-full bg-[var(--is-primary)] shadow-2xl"
                  initial={{ x: 0 }}
                  animate={{ x: "-100%" }}
                  transition={{ duration: 0.65, ease: EASE_IMPERIAL }}
                />
                <m.div
                  className="w-1/2 h-full bg-[var(--is-primary)] shadow-2xl"
                  initial={{ x: 0 }}
                  animate={{ x: "100%" }}
                  transition={{ duration: 0.65, ease: EASE_IMPERIAL }}
                />
              </div>
            )}

            {/* Thẻ Lụa Ngà Thanh Nhã Trung Tâm (z-20) */}
            <m.div
              className="relative w-full max-w-[328px] sm:max-w-[380px] mx-auto flex flex-col items-center text-center rounded-3xl p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.7)] border border-[var(--is-gold)]/50 overflow-hidden z-20"
              style={{ backgroundColor: theme.palette.surface }}
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={
                isOpening
                  ? {
                    scale: 1.03,
                    opacity: 0,
                    y: -25,
                    transition: { duration: 0.65, ease: EASE_IMPERIAL },
                  }
                  : {
                    scale: 1,
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.6, ease: EASE_IMPERIAL },
                  }
              }
            >
              {/* Viền chỉ vàng cổ lồng bên trong */}
              <div
                className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/35"
                aria-hidden="true"
              />

              {/* Hoa Văn Nhành Mai Lan Góc mai_lan_corner.webp */}
              <img loading="lazy" decoding="async"
                src={theme.assets.corner}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 w-11 sm:w-12 object-contain opacity-85 z-10"
              />
              <img loading="lazy" decoding="async"
                src={theme.assets.corner}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 w-11 sm:w-12 object-contain opacity-85 -scale-100 z-10"
              />

              {/* Con Dấu Sáp Ngọc Bích & Vàng Hoàng Gia */}
              <div className="relative z-20 mt-1 mb-3">
                <img loading="lazy" decoding="async"
                  src={theme.assets.waxSeal}
                  alt="Thanh Mai Ngọc Lan"
                  className="w-14 sm:w-16 h-auto object-contain drop-shadow-[0_4px_12px_rgba(30,61,46,0.35)]"
                />
              </div>

              {/* Lời dẫn tao nhã */}
              <p
                className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold mb-3"
                style={{ fontFamily: BODY_FONT }}
              >
                Trân Trọng Kính Mời
              </p>

              {/* Tên cặp đôi 3 dòng chuẩn với break-words */}
              <div
                className="text-center my-2 max-w-full px-2"
                style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none" }}
              >
                <div className="text-[36px] sm:text-[42px] font-normal text-[var(--is-primary)] tracking-normal break-words drop-shadow-sm leading-[1.25]">
                  {groomDisplayName}
                </div>
                <div className="text-[22px] font-normal text-[var(--is-gold)] my-0.5 leading-none">&amp;</div>
                <div className="text-[36px] sm:text-[42px] font-normal text-[var(--is-primary)] tracking-normal break-words drop-shadow-sm leading-[1.25]">
                  {brideDisplayName}
                </div>
              </div>

              {/* Dải phân cách cành mai ngọc dát vàng */}
              <img loading="lazy" decoding="async"
                src={theme.assets.divider}
                alt=""
                aria-hidden="true"
                className="w-44 sm:w-52 h-auto object-contain my-3 opacity-90"
              />

              {/* Dành riêng cho khách mời (nếu có) */}
              {guestName && (
                <div className="my-2 px-3 py-1.5 rounded-full bg-[var(--is-surface-tint)] border border-[var(--is-gold)]/30 max-w-full">
                  <p className="text-xs text-[var(--is-muted)] truncate">
                    Kính mời: <span className="text-[var(--is-primary)] font-semibold">{guestName}</span>
                  </p>
                </div>
              )}

              {/* Nút Mở Thiệp xanh rừng ngọc viền vàng */}
              <button
                type="button"
                onClick={handleOpenCover}
                disabled={isOpening}
                className="mt-4 px-8 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-widest uppercase transition-all duration-300 transform active:scale-95 shadow-[0_4px_20px_rgba(30,61,46,0.35)] hover:shadow-[0_6px_25px_rgba(30,61,46,0.5)] hover:brightness-110 cursor-pointer"
                style={{
                  backgroundColor: JADE_DEEP,
                  color: TEXT_WHITE,
                  border: "1px solid rgba(168, 137, 75, 0.6)",
                  fontFamily: BODY_FONT,
                }}
              >
                Mở Thiệp
              </button>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------
          THÂN THIỆP CHÍNH (MAIN INVITATION CONTENT)
          Nền lụa ngà dịu mát #F6F8F4 quý phái
          -------------------------------------------------------- */}
      <div
        className={cn(
          "relative z-10 w-full min-h-screen",
          !isOpen && !isOpening ? "hidden" : "block"
        )}
      >
        {/* Khung nội dung tối đa 680px chuẩn typography */}
        <div className="relative z-10 max-w-[680px] mx-auto px-4 sm:px-6 py-10 sm:py-16 flex flex-col gap-10 sm:gap-14">
          {/* ========================================================
              SECTION 1: HERO (KHUNG VÒM MAI LAN HOÀNG KIM)
              ======================================================== */}
          <section className="relative text-center flex flex-col items-center">
            {/* Nhãn mở đầu & Phong cách */}
            <div className="mb-3 flex items-center justify-center gap-2">
              <span className="w-8 h-px bg-gradient-to-r from-transparent to-[var(--is-gold)]/70" />
              <span
                className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                style={{ fontFamily: BODY_FONT }}
              >
                Lễ Thành Hôn
              </span>
              <span className="w-8 h-px bg-gradient-to-l from-transparent to-[var(--is-gold)]/70" />
            </div>

            {/* Tên cặp đôi 3 dòng ở Hero (tuyệt đối không lặp ngày cưới) */}
            <div
              className="my-3 text-center px-4 max-w-full"
              style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none" }}
            >
              <h1
                className="text-[38px] sm:text-[46px] md:text-[52px] font-normal text-[var(--is-primary)] tracking-normal break-words drop-shadow-sm leading-[1.25]"
                style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none" }}
              >
                {groomDisplayName}
              </h1>
              <div
                className="text-[22px] sm:text-[26px] font-normal text-[var(--is-gold)] my-0.5 leading-none"
                style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none" }}
              >
                &amp;
              </div>
              <h2
                className="text-[38px] sm:text-[46px] md:text-[52px] font-normal text-[var(--is-primary)] tracking-normal break-words drop-shadow-sm leading-[1.25]"
                style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none" }}
              >
                {brideDisplayName}
              </h2>
            </div>

            <p
              className="text-xs sm:text-sm text-[var(--is-muted)] max-w-md mx-auto mt-1 mb-6 px-4 leading-relaxed"
              style={{ fontFamily: BODY_FONT }}
            >
              Mai vàng hội ngộ lan rừng biếc · Trăm năm gắn bó vẹn chữ duyên
            </p>

            {/* Khung Vòm Mai Lan ôm ảnh cưới */}
            <div className="relative w-full max-w-[320px] sm:max-w-[360px] aspect-[680/880] mx-auto flex items-center justify-center">
              {/* Lõi bên trong: Ảnh cặp đôi bo vòm khớp lòng khung vòm */}
              <div className="absolute inset-x-[11%] top-[12%] bottom-[10%] rounded-t-full overflow-hidden bg-[var(--is-surface-tint)]">
                {heroPhotoUrl ? (
                  <img loading="lazy" decoding="async"
                    src={heroPhotoUrl}
                    alt={`${groomDisplayName} & ${brideDisplayName}`}
                    className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[var(--is-surface-tint)] to-[var(--is-border-soft)]">
                    <img loading="lazy" decoding="async"
                      src={theme.assets.waxSeal}
                      alt="Thanh Mai Ngọc Lan"
                      className="w-20 h-auto mb-3 opacity-90 drop-shadow-md"
                    />
                    <p
                      className="text-[var(--is-primary)] text-sm font-serif tracking-wider font-medium"
                      style={{ fontFamily: TITLE_FONT }}
                    >
                      Mỹ Thuật Màu Nước & Xanh Rừng Ngọc
                    </p>
                  </div>
                )}
              </div>

              {/* Lớp khung vòm Phù Điêu Mai Lan đè lên trên (pointer-events-none) */}
              <img loading="lazy" decoding="async"
                src={theme.assets.archFrame}
                alt="Khung vòm Mai Lan Hoàng Kim"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-contain z-10 drop-shadow-[0_12px_36px_rgba(30,61,46,0.18)]"
              />
            </div>

            {/* Dải phân cách dưới Hero */}
            <img loading="lazy" decoding="async"
              src={theme.assets.divider}
              alt=""
              aria-hidden="true"
              className="w-48 sm:w-56 h-auto object-contain mt-6 opacity-90"
            />
          </section>

          {/* ========================================================
              CONTAINER CHO CÁC SECTION CÓ THỂ ĐỔI THỨ TỰ (sectionOrder)
              ======================================================== */}
          <div className="flex flex-col gap-10 sm:gap-14">
            {/* ----------------------------------------------------
                SECTION: GIA ĐÌNH & CHÂN DUNG CẶP ĐÔI (family, couple: true)
                ---------------------------------------------------- */}
            {!hiddenSections.has("family") && (
              <section
                style={{ order: orderOf("family") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />

                {/* Góc nhành mai lan trang trí */}
                <img loading="lazy" decoding="async"
                  src={theme.assets.corner}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2.5 left-2.5 w-10 sm:w-11 object-contain opacity-75"
                />
                <img loading="lazy" decoding="async"
                  src={theme.assets.corner}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2.5 right-2.5 w-10 sm:w-11 object-contain opacity-75 -scale-100"
                />

                <div className="relative z-10 text-center mb-6">
                  <span
                    className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    Trân Trọng Báo Tin
                  </span>
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif mt-1"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    Hai Họ Tác Hợp
                  </h3>
                </div>

                {/* Hai thẻ chân dung Chú Rể & Cô Dâu */}
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                  {/* CỘT NHÀ TRAI / CHÚ RỂ */}
                  <div className="flex flex-col items-center text-center p-5 rounded-2xl bg-[var(--is-surface)] border border-[var(--is-gold-light)]/50">
                    {/* Ảnh chân dung tròn viền vàng đồng */}
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 border-2 border-[var(--is-gold)] shadow-[0_4px_16px_rgba(168,137,75,0.25)] mb-4 bg-white overflow-hidden">
                      {groomPhotoUrl ? (
                        <img loading="lazy" decoding="async"
                          src={groomPhotoUrl}
                          alt={groomDisplayName}
                          className="w-full h-full object-cover object-[50%_20%] rounded-full"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full flex items-center justify-center bg-[var(--is-surface-tint)] text-[var(--is-primary)] font-serif text-2xl">
                          {groomDisplayName.charAt(0)}
                        </div>
                      )}
                    </div>

                    <span
                      className="text-[11px] tracking-[0.2em] uppercase text-[var(--is-gold)] font-semibold mb-1"
                      style={{ fontFamily: BODY_FONT }}
                    >
                      {data.couple?.groomTitle || "Chú Rể"}
                    </span>
                    <h4
                      className="text-xl sm:text-2xl text-[var(--is-primary)] font-serif mb-3"
                      style={{ fontFamily: TITLE_FONT }}
                    >
                      {groomFullName}
                    </h4>

                    {/* Danh tính song thân tách 2 dòng sạch sẽ, không có & và không có "Thân sinh:" */}
                    {groomParentsList.length > 0 && (
                      <div className="w-full pt-3 border-t border-[var(--is-gold-light)]/40 text-xs sm:text-sm text-[var(--is-muted)] space-y-1">
                        <p className="text-[11px] uppercase tracking-wider text-[var(--is-primary)] font-semibold mb-1">
                          Nhà Trai
                        </p>
                        {groomParentsList.map((pName, pIdx) => (
                          <p key={pIdx} className="font-light">
                            {pName}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* CỘT NHÀ GÁI / CÔ DÂU */}
                  <div className="flex flex-col items-center text-center p-5 rounded-2xl bg-[var(--is-surface)] border border-[var(--is-gold-light)]/50">
                    {/* Ảnh chân dung tròn viền vàng đồng */}
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 border-2 border-[var(--is-gold)] shadow-[0_4px_16px_rgba(168,137,75,0.25)] mb-4 bg-white overflow-hidden">
                      {bridePhotoUrl ? (
                        <img loading="lazy" decoding="async"
                          src={bridePhotoUrl}
                          alt={brideDisplayName}
                          className="w-full h-full object-cover object-[50%_20%] rounded-full"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full flex items-center justify-center bg-[var(--is-surface-tint)] text-[var(--is-primary)] font-serif text-2xl">
                          {brideDisplayName.charAt(0)}
                        </div>
                      )}
                    </div>

                    <span
                      className="text-[11px] tracking-[0.2em] uppercase text-[var(--is-gold)] font-semibold mb-1"
                      style={{ fontFamily: BODY_FONT }}
                    >
                      {data.couple?.brideTitle || "Cô Dâu"}
                    </span>
                    <h4
                      className="text-xl sm:text-2xl text-[var(--is-primary)] font-serif mb-3"
                      style={{ fontFamily: TITLE_FONT }}
                    >
                      {brideFullName}
                    </h4>

                    {/* Danh tính song thân tách 2 dòng sạch sẽ */}
                    {brideParentsList.length > 0 && (
                      <div className="w-full pt-3 border-t border-[var(--is-gold-light)]/40 text-xs sm:text-sm text-[var(--is-muted)] space-y-1">
                        <p className="text-[11px] uppercase tracking-wider text-[var(--is-primary)] font-semibold mb-1">
                          Nhà Gái
                        </p>
                        {brideParentsList.map((pName, pIdx) => (
                          <p key={pIdx} className="font-light">
                            {pName}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: LỊCH CƯỚI, ĐẾM NGƯỢC & BẢN ĐỒ (calendar, map)
                ---------------------------------------------------- */}
            {!hiddenSections.has("calendar") && (
              <section
                style={{ order: orderOf("calendar") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />

                <div className="relative z-10 text-center mb-6">
                  <span
                    className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    Nghi Thức Thành Hôn
                  </span>
                  {/* Lần 1 xuất hiện ngày cưới trên toàn thiệp */}
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif mt-1"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    {dateParts.weekday}, Ngày {dateParts.day} Tháng {dateParts.month} Năm {dateParts.year}
                  </h3>
                  {targetEvent?.lunarDate && (
                    <p className="text-xs sm:text-sm text-[var(--is-muted)] mt-1 italic">
                      ({lunarDateClean})
                    </p>
                  )}
                </div>

                {/* BẢNG LỊCH THÁNG (Lần 2 & là lần cuối cùng xuất hiện ngày cưới) */}
                <div className="relative z-10 max-w-sm mx-auto p-4 sm:p-5 rounded-2xl bg-[var(--is-surface)] border border-[var(--is-gold-light)]/60 mb-8">
                  <p
                    className="text-center text-xs tracking-widest uppercase font-semibold text-[var(--is-primary)] mb-3"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {calendarData.monthYear}
                  </p>
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] sm:text-xs">
                    {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map((wDay, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "py-1 font-semibold",
                          idx === 0 ? "text-[var(--is-gold)]" : "text-[var(--is-muted)]"
                        )}
                      >
                        {wDay}
                      </div>
                    ))}
                    {calendarData.days.map((day, idx) => {
                      const isWeddingDay = day !== null && calendarData.eventDays.has(day);
                      return (
                        <div
                          key={idx}
                          className="h-8 flex items-center justify-center relative"
                        >
                          {day !== null && (
                            <span
                              className={cn(
                                "w-7 h-7 flex items-center justify-center rounded-full transition-colors",
                                isWeddingDay
                                  ? "bg-[var(--is-primary)] text-white font-bold shadow-[0_0_10px_rgba(30,61,46,0.4)]"
                                  : "text-[var(--is-ink)]"
                              )}
                            >
                              {day}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ĐỒNG HỒ ĐẾM NGƯỢC (4 Ô NỀN NHẤN DỊU) */}
                {timeLeft && (
                  <div className="relative z-10 mb-8">
                    <p
                      className="text-center text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[var(--is-gold)] font-semibold mb-3"
                      style={{ fontFamily: BODY_FONT }}
                    >
                      Cùng Đếm Ngược Khoảnh Khắc
                    </p>
                    <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-md mx-auto text-center">
                      {[
                        { label: "Ngày", val: timeLeft.days },
                        { label: "Giờ", val: timeLeft.hours },
                        { label: "Phút", val: timeLeft.minutes },
                        { label: "Giây", val: timeLeft.seconds },
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 sm:p-4 rounded-2xl bg-[var(--is-surface-tint)] border border-[var(--is-gold-light)]/60 shadow-sm flex flex-col items-center"
                        >
                          <span
                            className="text-2xl sm:text-3xl text-[var(--is-primary)] font-bold font-serif leading-none"
                            style={{ fontFamily: TITLE_FONT }}
                          >
                            {String(item.val).padStart(2, "0")}
                          </span>
                          <span className="text-[10px] sm:text-xs text-[var(--is-muted)] uppercase tracking-wider mt-1.5 font-medium">
                            {item.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: SỰ KIỆN & ĐỊA ĐIỂM (map)
                ---------------------------------------------------- */}
            {!hiddenSections.has("map") && visibleEvents.length > 0 && (
              <section
                style={{ order: orderOf("map") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />
                <div className="relative z-10 text-center mb-6">
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    Sự Kiện Cưới
                  </h3>
                </div>
                {/* THỜI GIAN & ĐỊA ĐIỂM TIỆC (hỗ trợ đa lễ) */}
                <div
                  className={cn(
                    "relative z-10 w-full grid gap-4",
                    visibleEvents.length === 1 ? "max-w-md mx-auto" : "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto"
                  )}
                >
                  {visibleEvents.map((evt, idx) => {
                    const evtDateParts = formatWeddingDateParts(evt.startsAt || eventDateStr);
                    const directionsUrl = getEventDirectionsUrl(evt);

                    return (
                      <div
                        key={evt.id || `evt-${idx}`}
                        className="p-5 rounded-2xl bg-[var(--is-surface)] border border-[var(--is-gold-light)]/60 text-center flex flex-col justify-between items-center gap-3"
                      >
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--is-primary)] font-semibold tracking-wider uppercase">
                          <Clock className="w-4 h-4 text-[var(--is-gold)]" />
                          <span>
                            {evtDateParts.time || "17:30"} · {evt.title || (idx === 0 ? "Lễ Thành Hôn" : "Tiệc Báo Hỷ")}
                          </span>
                        </div>

                        <div className="flex flex-col items-center text-center">
                          <p
                            className="text-lg sm:text-xl text-[var(--is-primary)] font-serif font-medium"
                            style={{ fontFamily: TITLE_FONT }}
                          >
                            {evt.venueName || "Trung Tâm Hội Nghị Tiệc Cưới"}
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--is-muted)] mt-1 leading-relaxed">
                            {evt.venueAddress || "Địa chỉ hôn trường đang cập nhật"}
                          </p>
                        </div>

                        {/* Nút chỉ đường & Thêm vào lịch */}
                        <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                          {directionsUrl && (
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--is-primary)] text-white text-xs font-semibold tracking-wider uppercase transition-transform active:scale-95 hover:brightness-110 shadow-sm"
                            style={{ fontFamily: BODY_FONT }}
                          >
                            <MapPin className="w-3.5 h-3.5 text-[var(--is-gold)]" />
                            <span>Chỉ Đường</span>
                          </a>
                          )}
                          <a
                            href={calendarLinks.google}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--is-primary)] text-[var(--is-primary)] text-xs font-semibold tracking-wider uppercase hover:bg-[var(--is-primary)]/10 transition-colors"
                            style={{ fontFamily: BODY_FONT }}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Thêm Vào Lịch</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: TRANG PHỤC GỢI Ý (dresscode)
                Chỉ hiển thị các chấm/ô màu tròn viền vàng đồng
                TUYỆT ĐỐI KHÔNG HIỂN THỊ MÃ MÀU #XXXXXX
                ---------------------------------------------------- */}
            {!hiddenSections.has("dresscode") && (
              <section
                style={{ order: orderOf("dresscode") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden text-center"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />

                <div className="relative z-10 max-w-md mx-auto">
                  <span
                    className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    Ý Niệm Hòa Sắc
                  </span>
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif mt-1 mb-2"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    Trang Phục Gợi Ý
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--is-muted)] italic leading-relaxed mb-6">
                    Gửi gắm vài sắc màu thanh nhã để ngày chung vui thêm phần hài hòa
                  </p>

                  {/* Các ô màu tròn viền vàng cổ điển - TUYỆT ĐỐI KHÔNG IN MÃ HEX HOẶC TÊN MÀU */}
                  <div className="flex items-center justify-center gap-6 sm:gap-8">
                    {DEFAULT_DRESS.map((item, idx) => (
                      <div
                        key={idx}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-[var(--is-gold)] shadow-[0_4px_12px_rgba(0,0,0,0.12)] transition-transform hover:scale-110"
                        style={{ backgroundColor: item.color }}
                        title={item.name}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: ALBUM ẢNH CƯỚI (album, albumQr)
                Carousel mượt mà, Lightbox phóng to
                Không in dòng quảng cáo gói Free/Pro lên mặt thiệp
                ---------------------------------------------------- */}
            {!hiddenSections.has("album") && albumPhotos.length > 0 && (
              <section
                style={{ order: orderOf("album") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />

                {/* Góc nhành mai lan trang trí */}
                <img loading="lazy" decoding="async"
                  src={theme.assets.corner}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2.5 left-2.5 w-10 sm:w-11 object-contain opacity-75"
                />
                <img loading="lazy" decoding="async"
                  src={theme.assets.corner}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2.5 right-2.5 w-10 sm:w-11 object-contain opacity-75 -scale-100"
                />

                <div className="relative z-10 text-center mb-6">
                  <span
                    className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    Khoảnh Khắc Lưu Giữ
                  </span>
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif mt-1"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    Album Tình Yêu
                  </h3>
                </div>

                {/* CAROUSEL HIỂN THỊ ẢNH CHÍNH */}
                <div className="relative z-10 max-w-lg mx-auto">
                  <div
                    className="relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--is-gold-light)]/80 shadow-[0_12px_36px_rgba(30,61,46,0.12)] cursor-pointer group bg-[var(--is-surface-tint)]"
                    onClick={() => setLightboxIndex(activePhotoIdx)}
                  >
                    <img loading="lazy" decoding="async"
                      src={albumPhotos[activePhotoIdx]?.url}
                      alt={albumPhotos[activePhotoIdx]?.alt || `Ảnh cưới ${activePhotoIdx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-4">
                      <span className="text-xs text-white bg-black/40 px-3 py-1.5 rounded-full border border-white/20">
                        Chạm để phóng to
                      </span>
                    </div>

                    {/* Nút chuyển ảnh Trước / Sau */}
                    {albumPhotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePhotoIdx(
                              (prev) => (prev - 1 + albumPhotos.length) % albumPhotos.length
                            );
                          }}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 text-[var(--is-primary)] hover:bg-white border border-[var(--is-gold-light)] flex items-center justify-center transition-all shadow-md cursor-pointer"
                          aria-label="Ảnh trước"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePhotoIdx(
                              (prev) => (prev + 1) % albumPhotos.length
                            );
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 text-[var(--is-primary)] hover:bg-white border border-[var(--is-gold-light)] flex items-center justify-center transition-all shadow-md cursor-pointer"
                          aria-label="Ảnh kế tiếp"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Chấm chỉ báo trang ảnh */}
                  {albumPhotos.length > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                      {albumPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={cn(
                            "w-2.5 h-2.5 rounded-full transition-all cursor-pointer",
                            idx === activePhotoIdx
                              ? "bg-[var(--is-primary)] w-6 shadow-sm"
                              : "bg-[var(--is-primary)]/25 hover:bg-[var(--is-primary)]/50"
                          )}
                          aria-label={`Xem ảnh ${idx + 1}`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Thumbnail dải ảnh nhỏ */}
                  {albumPhotos.length > 1 && (
                    <div className="flex items-center justify-center gap-2 sm:gap-3 mt-4 overflow-x-auto py-2">
                      {albumPhotos.map((photo, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={cn(
                            "w-12 h-16 sm:w-14 sm:h-20 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer",
                            idx === activePhotoIdx
                              ? "border-[var(--is-primary)] scale-105 shadow-md"
                              : "border-transparent opacity-60 hover:opacity-100"
                          )}
                        >
                          <img loading="lazy" decoding="async"
                            src={photo.url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

              </section>
            )}

            {/* QR Album dành cho khách tải ảnh lên (chỉ hiện khi có url & không phải gói Free) */}
            {data.plan !== "free" && !hiddenSections.has("albumQr") && (inviteSlug || weddingSlug) && (
              <section
                style={{ order: orderOf("albumQr") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden flex flex-col items-center"
              >
                <GuestAlbumQr
                  slug={inviteSlug || weddingSlug}
                  accentColor={theme.palette.primary}
                  textColor={theme.palette.ink}
                  mutedColor={theme.palette.muted}
                />
              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: HỘP QUÀ CHÚC PHÚC (gift)
                3 trạng thái dùng đúng 3 asset chuẩn 360x360:
                gift_box_normal -> gift_box_glow -> gift_box_open
                Mở GiftModal qua createPortal
                ---------------------------------------------------- */}
            {!hiddenSections.has("gift") && (
              <section
                style={{ order: orderOf("gift") }}
                className="relative rounded-3xl p-6 sm:p-8 bg-white border border-[var(--is-gold-light)]/70 shadow-[0_16px_40px_rgba(30,61,46,0.08)] overflow-hidden text-center"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed border-[var(--is-gold)]/30"
                  aria-hidden="true"
                />

                <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
                  <span
                    className="text-[11px] sm:text-xs tracking-[0.25em] uppercase text-[var(--is-gold)] font-semibold"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    Gửi Gắm Yêu Thương
                  </span>
                  <h3
                    className="text-2xl sm:text-3xl text-[var(--is-primary)] font-serif mt-1 mb-4"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    Hộp Quà Chúc Phúc
                  </h3>

                  {/* Hộp quà nhung xanh ngọc 3 trạng thái tương tác */}
                  <div
                    className="relative w-48 sm:w-56 aspect-square my-2 cursor-pointer group transition-transform active:scale-95"
                    onClick={handleGiftClick}
                    onMouseEnter={() => !isGiftOpening && setBoxState("glow")}
                    onMouseLeave={() => !isGiftOpening && boxState !== "open" && setBoxState("normal")}
                  >
                    <img loading="lazy" decoding="async"
                      src={
                        boxState === "open"
                          ? theme.assets.giftBoxOpen
                          : boxState === "glow"
                            ? theme.assets.giftBoxGlow
                            : theme.assets.giftBoxNormal
                      }
                      alt="Hộp Quà Chúc Phúc"
                      className="w-full h-full object-contain drop-shadow-[0_8px_24px_rgba(30,61,46,0.2)] transition-all duration-300"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleGiftClick} disabled={isGiftOpening}
                    className="mt-3 px-8 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wider uppercase transition-all duration-300 active:scale-95 shadow-[0_4px_16px_rgba(30,61,46,0.3)] hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor: JADE_DEEP,
                      color: TEXT_WHITE,
                      border: "1px solid rgba(168, 137, 75, 0.6)",
                      fontFamily: BODY_FONT,
                    }}
                  >
                    Mừng Cưới
                  </button>
                </div>
              </section>
            )}

            {/* ----------------------------------------------------
                SECTION: XÁC NHẬN THAM DỰ & LỜI CHÚC (rsvp)
                Đồng bộ 100% theme Thanh Mai Ngọc Lan
                [color-scheme:light] và optionBg/Color tường minh
                ---------------------------------------------------- */}
            {!hiddenSections.has("rsvp") && (
              <section
                style={{ order: orderOf("rsvp") }}
                className="relative z-10 [color-scheme:light]"
              >
                <TemplateRsvpSection
                  data={data}
                  mode={mode}
                  tone="emerald"
                  customTheme={{
                    isDark: false,
                    wrap: "bg-white border-[var(--is-gold-light)]/70 text-[var(--is-ink)] shadow-[0_16px_40px_rgba(30,61,46,0.08)] rounded-3xl",
                    card: "bg-[var(--is-surface)] border border-[var(--is-gold-light)]/60 text-[var(--is-ink)]",
                    eyebrow: "text-[var(--is-gold)] tracking-[0.25em] uppercase font-semibold text-[11px]",
                    heading: "text-[var(--is-primary)] font-serif text-2xl sm:text-3xl",
                    subtext: "text-[var(--is-muted)] text-xs sm:text-sm",
                    input: "bg-white border-[var(--is-gold-light)] text-[var(--is-ink)] placeholder:text-[var(--is-muted)]/70 focus:border-[var(--is-primary)] focus:ring-1 focus:ring-[var(--is-primary)]",
                    primaryBtn: "bg-[var(--is-primary)] hover:bg-[var(--is-primary-dark)] text-white font-semibold shadow-md",
                    outlineBtn: "border-[var(--is-primary)] text-[var(--is-primary)] hover:bg-[var(--is-primary)]/10",
                    alert: "border-[var(--is-gold-light)] bg-[var(--is-surface)] text-[var(--is-ink)]",
                    badge: "border-[var(--is-gold-light)] bg-[var(--is-surface)] text-[var(--is-primary)]",
                    optionBg: "#FFFFFF",
                    optionColor: theme.palette.ink,
                  }}
                  contained={contained}
                  inviteSlug={inviteSlug}
                  weddingSlug={weddingSlug}
                  invitationMode={invitationMode}
                  guestName={guestName}
                />
              </section>
            )}
          </div>

          {/* ========================================================
              FOOTER (BÊN NGOÀI CONTAINER CÓ ORDER)
              Lời cảm ơn ấm áp, không lặp lại ngày cưới
              ======================================================== */}
          <footer className="relative z-10 text-center pt-8 sm:pt-12 pb-16 border-t border-[var(--is-gold-light)]/40">
            <img loading="lazy" decoding="async"
              src={theme.assets.waxSeal}
              alt="Thanh Mai Ngọc Lan"
              className="w-10 sm:w-12 h-auto mx-auto mb-4 opacity-85"
            />
            <p
              className="text-base sm:text-lg text-[var(--is-primary)] font-serif font-medium mb-1"
              style={{ fontFamily: TITLE_FONT }}
            >
              {groomDisplayName} & {brideDisplayName}
            </p>
            <p className="text-xs sm:text-sm text-[var(--is-muted)] max-w-md mx-auto leading-relaxed px-4">
              Chân thành cảm ơn tình cảm và sự hiện diện quý báu của Quý khách trong ngày vui của chúng tôi.
            </p>
          </footer>
        </div>

        {/* ========================================================
            MODALS & OVERLAYS (PORTALS)
            ======================================================== */}
        {/* Modal Hộp Quà Mừng Cưới */}
        <GiftModal
          open={giftModalOpen}
          onClose={handleCloseModal}
          gift={data.gift}
          plan={data.plan || "free"}
          coupleName={`${groomDisplayName} & ${brideDisplayName}`}
          guestName={guestName}
          tone="olive"
        />

        {/* Modal Lightbox Phóng To Ảnh Cưới */}
        <TemplateLightboxModal
          photos={albumPhotos}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={(idx) => setLightboxIndex(idx)}
        />

        {/* Nút Nhạc Nền Nổi (LiveMusicFloatingButton) */}
        {!data.hiddenSections?.includes("music") && (
          <LiveMusicFloatingButton
            src={data.music?.src || "/media/co-dien.mp3"}
            title={data.music?.title || "Thanh Mai Ngọc Lan"}
            visible={isOpen || coverGone}
            tone="emerald"
          />
        )}
      </div>
    </div>
  );
}
