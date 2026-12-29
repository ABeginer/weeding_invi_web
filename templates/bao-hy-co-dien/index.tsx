"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
  resolveEventIso,
} from "@/lib/utils";
import { getNearestUpcomingEvent, getVisibleEventsForGuest } from "@/lib/events";
import type { TemplateData } from "@/lib/wedding-types";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import type { WeddingTemplateProps } from "../types";

/* ============================================================
   MẪU THIỆP: BÁO HỶ CỔ ĐIỂN (`bao-hy-co-dien`)
   - Phong cách: Stationery Báo Hỷ Cổ Điển (Pearl Ivory & Burgundy)
   - Giấy mỹ thuật trắng ngà ánh nhũ nhẹ: #F7F4F0 trên nền ấm #EFEAE4
   - Mực in đỏ rượu vang: #6E2634 | Mực bút máy tên khách: #2B3F72
   - Bố cục chuẩn 3 tờ: Bìa phong bì (Ảnh 1) → Tờ thiệp mời (Ảnh 2) → Tờ lịch (Ảnh 3)
   ============================================================ */

const ASSET_VER = "3";
const ASSET_BASE = "/templates/bao-hy-co-dien";
const asset = (file: string) => `${ASSET_BASE}/${file}?v=${ASSET_VER}`;

const SERIF_DISPLAY = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const VENUE_DISPLAY = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const SERIF_CLASSIC = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const SERIF_BODY = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const CALENDAR_SANS = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const SCRIPT_MONOGRAM = 'var(--font-great-vibes), "Great Vibes", cursive';
const SCRIPT_HAND = 'var(--font-great-vibes), "Great Vibes", cursive';

const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

const PAPER_SURFACE_STYLE: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
};

const CARD_SHADOW_STYLE: React.CSSProperties = {
  boxShadow:
    "0 2px 8px rgba(58, 28, 34, 0.06), 0 12px 28px -12px rgba(58, 28, 34, 0.12)",
};

const DEFAULT_THANK_YOU_LINES = [
  "Cảm ơn mọi người",
  "vì đã trở thành một phần quan trọng",
  "trong ngày đặc biệt của gia đình chúng tôi",
] as const;

const BAO_HY_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-white px-4 py-7 sm:px-6 sm:py-8",
  eyebrow: "text-[#6E2634]/75",
  heading: "text-[#6E2634] font-serif",
  subtext: "text-[#6E2634]/80",
  card: "bg-[#FAF7F2]/70 border border-[#6E2634]/20 rounded-xl shadow-none",
  input:
    "bg-white border border-[#6E2634]/25 text-[#3B1820] placeholder:text-[#6E2634]/45 focus:border-[#6E2634] focus:ring-[#6E2634]/20",
  primaryBtn:
    "bg-[#6E2634] text-[#FAF7F2] border border-[#6E2634] hover:bg-[#5B1E2A] shadow-sm",
  outlineBtn:
    "bg-white text-[#6E2634] border-[#6E2634]/45 hover:bg-[#6E2634]/5",
  alert: "bg-[#FAF7F2] border border-[#6E2634]/20 text-[#6E2634]",
  badge: "bg-[#6E2634]/10 text-[#6E2634] border border-[#6E2634]/25",
  optionBg: "#FFFFFF",
  optionColor: "#3B1820",
};

function getLastNameInitial(fullOrShortName: string, fallback: string): string {
  const cleaned = fullOrShortName.trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const lastWord = parts[parts.length - 1] ?? cleaned;
  return lastWord.charAt(0).toUpperCase();
}

function splitVenueHeading(rawVenue: string): { eyebrow: string; main: string } {
  const trimmed = rawVenue.trim();
  if (!trimmed) {
    return {
      eyebrow: "TRUNG TÂM HỘI NGHỊ TIỆC CƯỚI",
      main: "AROMA CENTER",
    };
  }
  const sepMatch = trimmed.split(/\s*(?:—|–|\||\n)\s*/).filter(Boolean);
  if (sepMatch.length >= 2) {
    return {
      eyebrow: sepMatch[0].toUpperCase(),
      main: sepMatch.slice(1).join(" ").toUpperCase(),
    };
  }
  const prefixMatch = trimmed.match(
    /^(trung tâm hội nghị(?:\s*[-–—]?\s*tiệc cưới)?|nhà hàng tiệc cưới|nhà hàng|khách sạn|tư gia nhà (?:trai|gái))\s+(.+)$/i,
  );
  if (prefixMatch) {
    return {
      eyebrow: prefixMatch[1].toUpperCase(),
      main: prefixMatch[2].toUpperCase(),
    };
  }
  return {
    eyebrow: "TRUNG TÂM HỘI NGHỊ TIỆC CƯỚI",
    main: trimmed.toUpperCase(),
  };
}

function formatVietnameseTimeLabel(timeStr: string): string {
  const match = timeStr.trim().match(/^(\d{1,2})[:h](\d{2})$/i);
  if (!match) return timeStr;
  return `${match[1].padStart(2, "0")} GIỜ ${match[2]}`;
}

function buildCalendarCells(year: number, month1Based: number): Array<number | null> {
  const safeYear = Number.isFinite(year) && year > 1900 ? year : 2027;
  const safeMonth =
    Number.isFinite(month1Based) && month1Based >= 1 && month1Based <= 12
      ? month1Based
      : 1;
  const firstJsDay = new Date(Date.UTC(safeYear, safeMonth - 1, 1)).getUTCDay();
  // Monday-first offset: Mon=0, Tue=1, ..., Sun=6
  const startOffset = (firstJsDay + 6) % 7;
  const daysInMonth = new Date(Date.UTC(safeYear, safeMonth, 0)).getUTCDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

interface BaoHyParsedInfo {
  brideUpper: string;
  groomUpper: string;
  brideInitial: string;
  groomInitial: string;
  guestName: string;
  dotDate: string;
  timeUpper: string;
  weekdayUpper: string;
  monthPadded: string;
  dayPadded: string;
  dayNumber: number;
  monthNumber: number;
  yearNumber: number;
  yearText: string;
  lunarClean: string;
  venueEyebrow: string;
  venueMain: string;
  venueAddress: string;
  customQuote: string | null;
}

function parseBaoHyInfo(
  data: TemplateData,
  mode: WeddingTemplateProps["mode"],
  guestNameProp?: string | null,
): BaoHyParsedInfo {
  const visibleEvents = getVisibleEventsForGuest(data.events ?? []);
  const primaryEvent = getNearestUpcomingEvent(visibleEvents) ?? visibleEvents[0];

  const eventIso = primaryEvent?.startsAt || resolveEventIso(data.date);
  const parts = formatWeddingDateParts(eventIso);

  const brideRaw = data.couple.brideName?.trim() || "Như Quỳnh";
  const groomRaw = data.couple.groomName?.trim() || "Bá Phong";

  const venueRaw =
    primaryEvent?.venueName?.trim() ||
    "Trung Tâm Hội Nghị Tiệc Cưới — AROMA CENTER";
  const { eyebrow: venueEyebrow, main: venueMain } = splitVenueHeading(venueRaw);

  const venueAddress =
    primaryEvent?.venueAddress?.trim() ||
    "119 Hoàng Hoa Thám, Phường Vũng Tàu, TP. Hồ Chí Minh";

  const rawLunar = primaryEvent?.lunarDate || "";
  const lunarClean = formatLunarDateClean(rawLunar);

  const guestName =
    guestNameProp?.trim() ||
    data.ui?.defaultGuestName?.trim() ||
    (mode === "demo" ? "Chị Mai Hương & gia đình" : "Quý Khách");

  const dayNum = Number.parseInt(parts.day, 10) || 2;
  const monthNum = Number.parseInt(parts.month, 10) || 1;
  const yearNum = Number.parseInt(parts.year, 10) || 2027;

  const trimmedQuote = data.quote?.trim() || "";
  const isDefaultQuote =
    !trimmedQuote ||
    trimmedQuote.toLowerCase().includes("cảm ơn mọi người") ||
    trimmedQuote.toLowerCase().includes("hạnh phúc");

  return {
    brideUpper: brideRaw.toUpperCase(),
    groomUpper: groomRaw.toUpperCase(),
    brideInitial: getLastNameInitial(brideRaw, "Q"),
    groomInitial: getLastNameInitial(groomRaw, "P"),
    guestName,
    dotDate: parts.dotDate,
    timeUpper: formatVietnameseTimeLabel(parts.time),
    weekdayUpper: parts.weekday.toUpperCase(),
    monthPadded: parts.month,
    dayPadded: parts.day,
    dayNumber: dayNum,
    monthNumber: monthNum,
    yearNumber: yearNum,
    yearText: parts.year,
    lunarClean,
    venueEyebrow,
    venueMain,
    venueAddress,
    customQuote: isDefaultQuote ? null : trimmedQuote,
  };
}

export default function BaoHyCoDienTemplate({
  data,
  mode,
  contained = false,
  inviteSlug,
  weddingSlug,
  invitationMode,
  guestName,
  initialStatus,
  initialPlusOnes,
  initialDiet,
  initialSongRequest,
  initialRideNeeded,
  isOpened: parentIsOpened,
  onOpenedChange,
  externalMusicControl = false,
}: WeddingTemplateProps) {
  const prefersReducedMotion = useReducedMotion();
  const initialOpened = Boolean(parentIsOpened);

  const [coverOpening, setCoverOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(initialOpened);
  const [giftOpen, setGiftOpen] = React.useState(false);

  const coverOpeningRef = React.useRef(false);
  const finishTimerRef = React.useRef<number | null>(null);
  const onOpenedChangeRef = React.useRef(onOpenedChange);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  React.useEffect(() => {
    if (parentIsOpened && !coverOpeningRef.current) {
      setCoverGone(true);
    } else if (parentIsOpened === false && !coverOpeningRef.current) {
      setCoverGone(false);
      setCoverOpening(false);
    }
  }, [parentIsOpened]);

  React.useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const handleOpenCover = React.useCallback(() => {
    if (coverGone || coverOpeningRef.current) return;
    coverOpeningRef.current = true;
    window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));

    if (prefersReducedMotion) {
      setCoverOpening(false);
      setCoverGone(true);
      coverOpeningRef.current = false;
      onOpenedChangeRef.current?.(true);
      return;
    }

    setCoverOpening(true);
    finishTimerRef.current = window.setTimeout(() => {
      setCoverGone(true);
      setCoverOpening(false);
      coverOpeningRef.current = false;
      onOpenedChangeRef.current?.(true);
    }, 620);
  }, [coverGone, prefersReducedMotion]);

  const info = React.useMemo(
    () => parseBaoHyInfo(data, mode, guestName),
    [data, mode, guestName],
  );
  const hiddenSections = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const calendarCells = React.useMemo(
    () => buildCalendarCells(info.yearNumber, info.monthNumber),
    [info.yearNumber, info.monthNumber],
  );

  const handleOpenGift = React.useCallback(() => {
    setGiftOpen(true);
  }, []);

  const showCalendar = !hiddenSections.has("calendar");
  const showGift = !hiddenSections.has("gift");
  const showRsvp = !hiddenSections.has("rsvp");
  const showFloatingMusic = !externalMusicControl && !hiddenSections.has("music");

  // Co giãn cỡ chữ tên cặp đôi theo tổng độ dài để luôn nằm gọn trên 1 hàng duy nhất (không xuống dòng)
  const coupleCharCount = info.brideUpper.length + info.groomUpper.length;
  const coverNameSizeClass =
    coupleCharCount > 28
      ? "text-[clamp(9.5px,2.7vw,13px)]"
      : coupleCharCount > 21
        ? "text-[clamp(11px,3.1vw,15px)]"
        : "text-[clamp(13px,3.8vw,18px)]";
  const mainNameSizeClass =
    coupleCharCount > 28
      ? "text-[clamp(10.5px,3.0vw,15px)]"
      : coupleCharCount > 21
        ? "text-[clamp(12.5px,3.6vw,17.5px)]"
        : "text-[clamp(15px,4.4vw,21px)]";
  const coverAndHeightClass =
    coupleCharCount > 24
      ? "h-[clamp(10px,2.8vw,14px)]"
      : "h-[clamp(12px,3.4vw,16px)]";
  const mainAndHeightClass =
    coupleCharCount > 24
      ? "h-[clamp(11px,3.0vw,15px)]"
      : "h-[clamp(13.5px,3.6vw,17px)]";

  return (
    <div
      className={cn(
        "relative w-full bg-[#FAF7F2] text-[#6E2634] antialiased selection:bg-[#6E2634]/15",
        !coverGone
          ? contained
            ? "h-full overflow-hidden"
            : "h-screen-dvh max-h-full overflow-hidden"
          : "min-h-screen-dvh overflow-x-clip",
      )}
    >
      {/* ============================================================
          PHẦN 1 — BÌA PHONG BÌ (ẢNH 1)
          ============================================================ */}
      {!coverGone && (
        <div
          className={cn(
            "absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#FAF7F2] px-3.5 py-6 transition-all duration-500 ease-out",
            coverOpening
              ? "-translate-y-4 scale-[1.02] opacity-0 pointer-events-none"
              : "translate-y-0 scale-100 opacity-100",
          )}
          style={{
            transform: coverOpening ? "translate3d(0, -16px, 0) scale(1.02)" : "translate3d(0, 0, 0)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <button
            type="button"
            data-cover-open="true"
            onClick={handleOpenCover}
            aria-label="Mở thiệp báo hỷ"
            className="group relative flex w-full max-w-[440px] cursor-pointer flex-col items-center justify-between text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2634]/50"
            style={{
              ...PAPER_SURFACE_STYLE,
              ...CARD_SHADOW_STYLE,
              aspectRatio: "14 / 10",
              padding: "clamp(16px, 5vw, 28px) clamp(14px, 4.5vw, 26px) clamp(14px, 4vw, 22px)",
            }}
          >
            {/* Khối tiêu đề THIỆP + Báo Hỷ + Tên cặp đôi + Ngày */}
            <div className="flex w-full flex-1 flex-col items-center justify-center">
              <div className="relative flex w-full flex-col items-center">
                {/* THIỆP đặt lệch phải nhẹ phía trên chữ Báo Hỷ đúng như Ảnh 1 */}
                <p
                  className="mb-[-3.5%] pl-[12%] text-[clamp(14px,4.2vw,20px)] font-normal leading-none tracking-[0.06em] text-[#6E2634]"
                  style={{ fontFamily: SERIF_DISPLAY }}
                >
                  THIỆP
                </p>

                {/* Chữ thư pháp Báo Hỷ tách trực tiếp từ Ảnh 1 */}
                <img
                  src={asset("bao-hy-title.webp")}
                  alt="Báo Hỷ"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="pointer-events-none h-auto w-[68%] max-w-[270px] select-none object-contain"
                />
              </div>

              {/* NHƯ QUỲNH and BÁ PHONG — luôn giữ 1 hàng duy nhất */}
              <div className="mt-[2.5%] flex w-full flex-nowrap items-baseline justify-center gap-x-1.5 whitespace-nowrap px-1">
                <span
                  className={cn(
                    "font-normal leading-none tracking-[0.03em] text-[#6E2634]",
                    coverNameSizeClass,
                  )}
                  style={{ fontFamily: SERIF_DISPLAY }}
                >
                  {info.brideUpper}
                </span>
                <img
                  src={asset("and-script.webp")}
                  alt="and"
                  loading="eager"
                  decoding="async"
                  className={cn(
                    "pointer-events-none inline-block w-auto shrink-0 translate-y-[1px] select-none object-contain",
                    coverAndHeightClass,
                  )}
                />
                <span
                  className={cn(
                    "font-normal leading-none tracking-[0.03em] text-[#6E2634]",
                    coverNameSizeClass,
                  )}
                  style={{ fontFamily: SERIF_DISPLAY }}
                >
                  {info.groomUpper}
                </span>
              </div>

              {/* 02.01.2027 */}
              <p
                className="mt-1.5 text-[clamp(10px,2.7vw,12px)] font-semibold tracking-[0.08em] text-[#6E2634]"
                style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
              >
                {info.dotDate}
              </p>
            </div>

            {/* Dòng TRÂN TRỌNG KÍNH MỜI: ......... (đúng bố cục chân phong bì Ảnh 1) */}
            <div className="mt-2 flex w-full items-end justify-center gap-1.5 px-1 text-left">
              <span
                className="shrink-0 pb-[1px] text-[clamp(8.5px,2.3vw,10.5px)] font-semibold leading-none tracking-[0.03em] text-[#6E2634]"
                style={{ fontFamily: SERIF_CLASSIC }}
              >
                TRÂN TRỌNG KÍNH MỜI:
              </span>
              <span className="relative min-w-0 flex-1 border-b border-dotted border-[#6E2634]/80 text-center">
                <span
                  className="block max-w-full translate-y-[2px] overflow-hidden text-ellipsis whitespace-nowrap px-1 text-[clamp(15px,4.4vw,20px)] font-normal leading-[1.2] text-[#2B3F72]"
                  style={{
                    fontFamily: SCRIPT_HAND,
                    fontSynthesis: "none",
                  }}
                >
                  {info.guestName}
                </span>
              </span>
            </div>
          </button>

          {/* Gợi ý chạm mở tối giản ngoài phong bì */}
          <button
            type="button"
            data-cover-open="true"
            onClick={handleOpenCover}
            className="mt-5 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#6E2634]/35 bg-white px-5 py-2 text-[12px] font-medium tracking-[0.12em] uppercase text-[#6E2634] transition-colors hover:bg-[#6E2634] hover:text-white"
            style={{ fontFamily: SERIF_BODY }}
          >
            Chạm để mở thiệp
          </button>
        </div>
      )}

      {/* ============================================================
          NỘI DUNG BÊN TRONG: TỜ 1 (ẢNH 2) + TỜ 2 (ẢNH 3)
          ============================================================ */}
      <main
        className={cn(
          "mx-auto flex w-full max-w-[460px] flex-col items-center gap-5 px-3 py-5 sm:gap-6 sm:px-4 sm:py-7",
          !coverGone && !coverOpening && "hidden pointer-events-none",
        )}
      >
        {/* ==========================================================
            TỜ 1 — THIỆP MỜI CHÍNH (ẢNH 2)
            ========================================================== */}
        <section
          aria-label="Thiệp mời tiệc báo hỷ"
          className="relative w-full p-3.5 sm:p-4"
          style={{
            ...PAPER_SURFACE_STYLE,
            ...CARD_SHADOW_STYLE,
          }}
        >
          {/* Khung viền mảnh đỏ rượu vang đúng như Ảnh 2 */}
          <div className="flex w-full flex-col items-center border border-[#6E2634] px-4 pt-6 pb-5 text-center sm:px-6 sm:pt-8 sm:pb-6">
            {/* Tiệc Báo Hỷ tách trực tiếp từ Ảnh 2 */}
            <img
              src={asset("tiec-bao-hy-title.webp")}
              alt="Tiệc Báo Hỷ"
              loading="eager"
              decoding="async"
              className="pointer-events-none h-auto w-[66%] max-w-[245px] select-none object-contain"
            />

            {/* NHƯ QUỲNH and BÁ PHONG — luôn giữ 1 hàng duy nhất */}
            <div className="mt-3.5 flex w-full flex-nowrap items-baseline justify-center gap-x-1.5 whitespace-nowrap">
              <span
                className={cn(
                  "font-medium leading-none tracking-[0.025em] text-[#6E2634]",
                  mainNameSizeClass,
                )}
                style={{ fontFamily: SERIF_DISPLAY }}
              >
                {info.brideUpper}
              </span>
              <img
                src={asset("and-script.webp")}
                alt="and"
                loading="lazy"
                decoding="async"
                className={cn(
                  "pointer-events-none inline-block w-auto shrink-0 translate-y-[1px] select-none object-contain",
                  mainAndHeightClass,
                )}
              />
              <span
                className={cn(
                  "font-medium leading-none tracking-[0.025em] text-[#6E2634]",
                  mainNameSizeClass,
                )}
                style={{ fontFamily: SERIF_DISPLAY }}
              >
                {info.groomUpper}
              </span>
            </div>

            {/* TRÂN TRỌNG KÍNH MỜI */}
            <p
              className="mt-5 text-[12px] font-semibold tracking-[0.08em] text-[#6E2634] sm:text-[13px]"
              style={{ fontFamily: SERIF_CLASSIC }}
            >
              TRÂN TRỌNG KÍNH MỜI
            </p>

            {/* Tên khách trên đường chấm chấm */}
            <div className="mt-3 w-[82%] border-b border-dotted border-[#6E2634]/80">
              <p
                className="translate-y-[2px] truncate px-1 text-[clamp(20px,5.8vw,26px)] font-normal leading-[1.2] text-[#2B3F72]"
                style={{
                  fontFamily: SCRIPT_HAND,
                  fontSynthesis: "none",
                }}
              >
                {info.guestName}
              </p>
            </div>

            {/* Đến dự buổi tiệc rượu chung vui cùng gia đình chúng tôi tại */}
            <p
              className="mt-2.5 text-[10.5px] font-medium leading-relaxed text-[#6E2634] sm:text-[11.5px]"
              style={{ fontFamily: SERIF_BODY }}
            >
              Đến dự buổi tiệc rượu chung vui cùng gia đình chúng tôi tại
            </p>

            {/* TRUNG TÂM HỘI NGHỊ TIỆC CƯỚI */}
            <p
              className="mt-4 text-[12px] font-semibold tracking-[0.05em] text-[#6E2634] sm:text-[13px]"
              style={{ fontFamily: SERIF_CLASSIC }}
            >
              {info.venueEyebrow}
            </p>

            {/* AROMA CENTER */}
            <h1
              className="mt-1 text-[clamp(22px,6.6vw,30px)] font-normal leading-tight tracking-[0.05em] text-[#6E2634]"
              style={{
                fontFamily: VENUE_DISPLAY,
                fontSynthesis: "none",
              }}
            >
              {info.venueMain}
            </h1>

            {/* Địa chỉ in nghiêng */}
            <p
              className="mt-1.5 text-[11.5px] font-semibold italic leading-snug text-[#6E2634] sm:text-[12.5px]"
              style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
            >
              {info.venueAddress}
            </p>

            {/* VÀO LÚC: 18 GIỜ 00 - THỨ BẢY */}
            <p
              className="mt-4 text-[12px] font-bold tracking-[0.05em] text-[#6E2634] sm:text-[13px]"
              style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
            >
              VÀO LÚC: {info.timeUpper} - {info.weekdayUpper}
            </p>

            {/* Cụm ngày 3 cột: THÁNG 01 | 02 | NĂM 2027 */}
            <div className="mt-3 flex w-full max-w-[270px] items-center justify-center gap-3">
              <div className="flex-1 border-y border-[#6E2634] py-1.5 text-center">
                <span
                  className="text-[13px] font-bold tracking-[0.04em] text-[#6E2634] sm:text-[14px]"
                  style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
                >
                  THÁNG {info.monthPadded}
                </span>
              </div>

              <span
                className="shrink-0 px-0.5 text-[clamp(34px,9.5vw,42px)] font-bold leading-none text-[#6E2634]"
                style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
              >
                {info.dayPadded}
              </span>

              <div className="flex-1 border-y border-[#6E2634] py-1.5 text-center">
                <span
                  className="text-[13px] font-bold tracking-[0.04em] text-[#6E2634] sm:text-[14px]"
                  style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
                >
                  NĂM {info.yearText}
                </span>
              </div>
            </div>

            {/* Ngày âm lịch */}
            {info.lunarClean && (
              <p
                className="mt-2.5 text-[12px] font-medium italic text-[#6E2634] sm:text-[13px]"
                style={{ fontFamily: SERIF_BODY }}
              >
                (Nhằm ngày {info.lunarClean})
              </p>
            )}

            {/* Lời cảm ơn 2 dòng */}
            <p
              className="mt-5 text-[12px] font-semibold italic leading-relaxed text-[#6E2634] sm:text-[13px]"
              style={{ fontFamily: SERIF_BODY }}
            >
              Sự hiện diện của Quý Khách
              <br />
              là niềm vinh hạnh cho gia đình chúng tôi
            </p>

            {/* Hân hạnh được đón tiếp! tách trực tiếp từ Ảnh 2 */}
            <img
              src={asset("han-hanh-don-tiep.webp")}
              alt="Hân hạnh được đón tiếp!"
              loading="lazy"
              decoding="async"
              className="pointer-events-none mt-4 h-auto w-[58%] max-w-[215px] select-none object-contain"
            />

            {/* KÍNH MỜI! canh phải dưới cùng */}
            <div className="mt-5 flex w-full justify-end pr-2">
              <span
                className="text-[12px] font-bold tracking-[0.06em] text-[#6E2634] sm:text-[13px]"
                style={{ fontFamily: SERIF_CLASSIC }}
              >
                KÍNH MỜI!
              </span>
            </div>
          </div>
        </section>

        {/* ==========================================================
            TỜ 2 — TỜ LỊCH SAVE THE DATE (ẢNH 3)
            ========================================================== */}
        {showCalendar && (
          <section
            aria-label="Lịch ngày báo hỷ"
            className="relative flex w-full flex-col items-center px-6 pt-7 pb-8 text-center sm:px-8 sm:pt-9 sm:pb-10"
            style={{
              ...PAPER_SURFACE_STYLE,
              ...CARD_SHADOW_STYLE,
            }}
          >
            {/* Huy hiệu khiên + cành lá tách từ Ảnh 3 + Monogram động 2 chữ cái */}
            <div className="relative aspect-[484/306] w-[54%] max-w-[205px]">
              <img
                src={asset("crest-frame.webp")}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none h-full w-full select-none object-contain"
              />
              {/* 2 chữ cái đầu động đặt đúng lòng khiên bằng tọa độ % */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 select-none"
              >
                <span
                  className="absolute left-[43%] top-[41%] -translate-x-1/2 -translate-y-1/2 text-[clamp(23px,6.4vw,30px)] font-normal leading-none text-[#6E2634]"
                  style={{
                    fontFamily: SCRIPT_MONOGRAM,
                    fontSynthesis: "none",
                  }}
                >
                  {info.brideInitial}
                </span>
                <span
                  className="absolute left-[56%] top-[55%] -translate-x-1/2 -translate-y-1/2 text-[clamp(23px,6.4vw,30px)] font-normal leading-none text-[#6E2634]"
                  style={{
                    fontFamily: SCRIPT_MONOGRAM,
                    fontSynthesis: "none",
                  }}
                >
                  {info.groomInitial}
                </span>
              </div>
            </div>

            {/* save the date tách trực tiếp từ Ảnh 3 */}
            <img
              src={asset("save-the-date.webp")}
              alt="save the date"
              loading="lazy"
              decoding="async"
              className="pointer-events-none mt-4 h-auto w-[76%] max-w-[285px] select-none object-contain"
            />

            {/* – Tháng 01 – Năm 2027 – */}
            <p
              className="mt-3 text-[16px] font-semibold italic tracking-[0.03em] text-[#6E2634] sm:text-[18px]"
              style={{ fontFamily: SERIF_CLASSIC, fontVariantNumeric: "lining-nums" }}
            >
              &ndash; Tháng {info.monthPadded} &ndash; Năm {info.yearText} &ndash;
            </p>

            {/* Bảng lịch chuẩn Ảnh 3: thanh tiêu đề đỏ rượu T2..CN + trái tim đặc ngày cưới */}
            <div className="mt-3.5 w-full max-w-[300px]">
              <div
                className="grid grid-cols-7 bg-[#6E2634] py-1.5 text-[12px] font-semibold tracking-[0.02em] text-[#FAF7F4] sm:text-[13px]"
                style={{ fontFamily: CALENDAR_SANS }}
              >
                {WEEKDAY_HEADERS.map((label) => (
                  <div key={label} className="text-center">
                    {label}
                  </div>
                ))}
              </div>

              <div
                className="mt-2 grid grid-cols-7 gap-y-1.5 text-[13.5px] font-medium text-[#2B2527] sm:text-[14.5px]"
                style={{ fontFamily: CALENDAR_SANS }}
              >
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-8" />;
                  }
                  const isWeddingDay = day === info.dayNumber;
                  if (isWeddingDay) {
                    return (
                      <div
                        key={`day-${day}`}
                        className="relative flex h-8 items-center justify-center"
                      >
                        <img
                          src={asset("calendar-heart.webp")}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="pointer-events-none absolute left-1/2 top-1/2 h-[31px] w-[34px] -translate-x-1/2 -translate-y-1/2 select-none object-contain"
                        />
                        <span className="relative z-10 -translate-y-[1px] text-[13.5px] font-semibold text-[#FAF7F4]">
                          {day}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={`day-${day}`}
                      className="flex h-8 items-center justify-center"
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lời cảm ơn viết tay + icon 2 trái tim nét mảnh tách từ Ảnh 3 */}
            <div
              className="mt-7 max-w-[310px] text-[15px] font-normal leading-[1.7] text-[#6E2634] sm:text-[16px]"
              style={{
                fontFamily: SCRIPT_HAND,
                fontSynthesis: "none",
              }}
            >
              {info.customQuote ? (
                <p className="whitespace-pre-line">
                  &ldquo;{info.customQuote}&rdquo;{" "}
                  <img
                    src={asset("double-heart.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none inline-block h-[18px] w-auto -translate-y-[2px] select-none object-contain align-middle"
                  />
                </p>
              ) : (
                <p>
                  &ldquo;{DEFAULT_THANK_YOU_LINES[0]}{" "}
                  <img
                    src={asset("double-heart.webp")}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none inline-block h-[19px] w-auto -translate-y-[2px] select-none object-contain align-middle"
                  />
                  <br />
                  {DEFAULT_THANK_YOU_LINES[1]}
                  <br />
                  {DEFAULT_THANK_YOU_LINES[2]}&rdquo;
                </p>
              )}
            </div>
          </section>
        )}

        {/* ==========================================================
            PHẦN 4 — HỘP QUÀ MỪNG (BÊ TỪ ĐỎ TRUYỀN THỐNG, ĐỒNG BỘ MÀU & FONT)
            ========================================================== */}
        {showGift && (
          <section
            aria-label="Hộp quà mừng"
            className="relative w-full px-5 pt-6 pb-7 text-center sm:px-7 sm:pt-7 sm:pb-8"
            style={{
              ...PAPER_SURFACE_STYLE,
              ...CARD_SHADOW_STYLE,
            }}
          >
            <h2
              className="flex items-center justify-center gap-3 bg-[#6E2634] px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-[0.2em] text-[#FAF7F2]"
              style={{ fontFamily: SERIF_CLASSIC }}
            >
              <span aria-hidden="true" className="h-px w-6 bg-[#FAF7F2]/55" />
              <span>Hộp quà mừng</span>
              <span aria-hidden="true" className="h-px w-6 bg-[#FAF7F2]/55" />
            </h2>

            <m.button
              type="button"
              onClick={handleOpenGift}
              className="mx-auto mt-5 block w-[62%] max-w-[230px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E2634]/40"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              aria-label="Mở hộp quà mừng"
            >
              <img
                src="/templates/do-truyen-thong/gift-box.webp"
                alt="Hộp quà mừng cưới"
                width={760}
                height={760}
                className="h-auto w-full"
                loading="lazy"
                decoding="async"
              />
            </m.button>

            <p
              className="mt-2.5 text-[12px] font-medium italic tracking-[0.04em] text-[#6E2634]/80"
              style={{ fontFamily: SERIF_BODY }}
            >
              Nhấn để mở
            </p>
          </section>
        )}

        {/* ==========================================================
            PHẦN 5 — XÁC NHẬN THAM DỰ (RSVP) THEO THEME THIỆP
            ========================================================== */}
        {showRsvp && (
          <div
            id="rsvp-wishes"
            className="w-full scroll-mt-6 overflow-hidden"
            style={{
              ...PAPER_SURFACE_STYLE,
              ...CARD_SHADOW_STYLE,
              fontFamily: SERIF_BODY,
            }}
          >
            <TemplateRsvpSection
              data={data}
              mode={mode}
              tone="red"
              customTheme={BAO_HY_RSVP_THEME}
              contained={contained}
              inviteSlug={inviteSlug}
              weddingSlug={weddingSlug ?? data.weddingSlug}
              invitationMode={invitationMode}
              guestName={guestName}
              initialStatus={initialStatus}
              initialPlusOnes={initialPlusOnes}
              initialDiet={initialDiet}
              initialSongRequest={initialSongRequest}
              initialRideNeeded={initialRideNeeded}
            />
          </div>
        )}
      </main>

      <GiftModal
        open={giftOpen}
        onClose={() => setGiftOpen(false)}
        gift={data.gift}
        plan={data.plan}
        coupleName={`${data.couple.brideName?.trim() || "Như Quỳnh"} & ${data.couple.groomName?.trim() || "Bá Phong"}`}
        guestName={guestName ?? null}
        tone="red"
        wishAnchorId="rsvp-wishes"
      />

      <LiveMusicFloatingButton
        visible={showFloatingMusic && coverGone}
        src={data.music?.src}
        title={data.music?.title}
      />
    </div>
  );
}
