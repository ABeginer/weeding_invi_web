"use client";

import * as React from "react";
import { ArrowUpRight, Expand } from "lucide-react";
import { m } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import type { GiftBoxStage } from "@/hooks/useGiftBoxInteraction";
import { playInteractionSfx } from "@/lib/sfx";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
} from "@/lib/utils";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import {
  getEventDirectionsUrl,
  getNearestUpcomingEvent,
  getVisibleEventsForGuest,
} from "@/lib/events";
import type {
  TemplatePhotoItem,
  WeddingEvent,
  WeddingPlan,
} from "@/lib/wedding-types";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import { useWeddingCountdown } from "@/templates/shared/useCountdown";
import type { WeddingTemplateProps } from "../types";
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

const ASSET_BASE = "/templates/dau-son-trang-lich";
const PAPER_MATTE = "#F5F3EE";
const PAPER_BACKDROP = "#E9E5DC";
const PAPER_ACCENT_SOFT = "#EDE9DF";
const INK_CHARCOAL = "#191817";
const LIPSTICK_RED = "#B91C1C";
const MUTED_STONE = "#5E5A53";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const SWISS_SANS = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_DRESS_COLORS = [
  "#191817",
  "#B91C1C",
  "#D6CFC2",
  "#5E5A53",
  "#FFFFFF",
] as const;

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI"] as const;

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
  {
    year: "2021",
    title: "Trang Lịch Đầu Tiên",
    content:
      "Cuộc gặp gỡ tình cờ trong buổi triển lãm thiết kế tối giản vào một chiều tháng Tư đầy nắng.",
  },
  {
    year: "2023",
    title: "Nhịp Sống Chung Đôi",
    content:
      "Những tờ lịch bàn đánh dấu từng kỷ niệm nhỏ, từng chuyến đi và những bữa tối tự nấu ấm áp.",
  },
  {
    year: "2025",
    title: "Khoanh Tròn Một Ngày Hẹn",
    content:
      "Chọn ra một ngày đẹp nhất trong năm để khoanh bút son, ngỏ lời mời đồng hành suốt quãng đời còn lại.",
  },
  {
    year: "2027",
    title: "Trang Lịch Trọng Đại",
    content:
      "Tờ lịch trang trọng nhất được xé xuống trong sự chứng kiến ấm áp của hai bên gia đình và bằng hữu.",
  },
];

const SWISS_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "rounded-none border-y border-[#191817]/20 bg-[#F5F3EE] px-4 py-7 sm:px-5",
  eyebrow: "text-[#B91C1C]",
  heading: "text-[#191817] font-normal italic tracking-tight",
  subtext: "text-[#5E5A53]",
  card: "rounded-none border border-[#191817]/15 bg-[#EDE9DF]",
  input:
    "rounded-none border border-[#191817]/25 bg-white text-[#191817] placeholder:text-[#5E5A53]/60 focus:border-[#B91C1C]",
  primaryBtn:
    "rounded-none bg-[#191817] text-[#F5F3EE] hover:bg-[#B91C1C] uppercase tracking-[0.16em] text-xs font-semibold",
  outlineBtn:
    "rounded-none border border-[#191817]/30 text-[#191817] hover:bg-[#191817] hover:text-[#F5F3EE]",
  alert: "rounded-none border border-[#B91C1C]/40 bg-[#FDF2F2] text-[#191817]",
  badge: "rounded-none bg-[#191817] text-[#F5F3EE]",
  optionBg: "#FFFFFF",
  optionColor: "#191817",
};

interface FlipGeom {
  fromX: number;
  fromY: number;
  fromScale: number;
  toX: number;
  toY: number;
  targetW: number;
  targetH: number;
  stageH: number;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function splitDropCap(text: string): { firstChar: string; restText: string } {
  const chars = Array.from(text.trim());
  if (chars.length === 0) return { firstChar: "", restText: "" };
  return {
    firstChar: chars[0],
    restText: chars.slice(1).join(""),
  };
}

function RegistrationRule() {
  return (
    <div className="relative flex items-center" aria-hidden="true">
      <span
        className="-ml-0.5 shrink-0 text-[11px] leading-none select-none"
        style={{ fontFamily: MONO_FONT, color: "rgba(25, 24, 23, 0.3)" }}
      >
        +
      </span>
      <span className="mx-1.5 h-px flex-1 bg-[#191817]/15" />
      <span
        className="-mr-0.5 shrink-0 text-[11px] leading-none select-none"
        style={{ fontFamily: MONO_FONT, color: "rgba(25, 24, 23, 0.3)" }}
      >
        +
      </span>
    </div>
  );
}

/**
 * Hero Poster Triển Lãm Thuần Typography:
 * số ngày khổng lồ 164-184px + chữ xoay dọc biên phải + cụm tên điêu khắc Roman/Italic.
 * Dùng chung cho lớp lót FLIP và Hero thật để bàn giao 0.0px nhảy khung.
 */
function CalendarHeroPoster({
  coverEyebrow,
  monthText,
  yearText,
  weekday,
  dayNum,
  timeText,
  lunarText,
  groomName,
  brideName,
  displayGuest,
  coupleDisplay,
  customHeroUrl,
  useHeading,
  highPriority,
}: {
  coverEyebrow: string;
  monthText: string;
  yearText: string;
  weekday: string;
  dayNum: string;
  timeText: string;
  lunarText: string;
  groomName: string;
  brideName: string;
  displayGuest: string;
  coupleDisplay: string;
  customHeroUrl: string | null;
  useHeading: boolean;
  highPriority: boolean;
}) {
  return (
    <div className="pt-0 pb-2 text-left">
      <img
        src={`${ASSET_BASE}/calendar-perforation.webp`}
        alt=""
        aria-hidden="true"
        className="block h-4 w-full object-cover opacity-85"
      />

      <div className="px-5 pt-4 sm:px-6">
        <RegistrationRule />

        {/* Tầng 1: Số ngày khổng lồ + Cột thông tin & Dòng chữ dọc biên phải */}
        <div className="mt-4 flex items-stretch justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span
              className="block font-semibold leading-[0.76] tracking-[-0.06em] tabular-nums"
              style={{
                fontFamily: TITLE_FONT,
                color: LIPSTICK_RED,
                fontSize: "clamp(8.5rem, 36vw, 11.5rem)",
              }}
            >
              {dayNum}
            </span>
          </div>

          <div className="flex shrink-0 items-stretch gap-2.5">
            <div className="flex flex-col items-end justify-between py-0.5 text-right">
              <div style={{ fontFamily: MONO_FONT }}>
                <span
                  className="block text-xs font-semibold tracking-[0.18em] uppercase"
                  style={{ color: INK_CHARCOAL }}
                >
                  {timeText}
                </span>
                <span
                  className="mt-0.5 block max-w-[142px] text-[10.5px] leading-snug text-balance"
                  style={{ color: MUTED_STONE }}
                >
                  {lunarText}
                </span>
              </div>
              <img
                src={`${ASSET_BASE}/stamp-luu-ngay.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none h-13 w-13 -rotate-6 object-contain opacity-90"
              />
            </div>

            <div
              className="flex items-center justify-center border-l border-[#191817]/15 pl-2 text-[10px] font-semibold tracking-[0.26em] uppercase"
              style={{
                fontFamily: MONO_FONT,
                color: MUTED_STONE,
                writingMode: "vertical-rl",
              }}
            >
              THÁNG {monthText} · {yearText} · {weekday}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <RegistrationRule />
        </div>

        {/* Tầng 2: Cụm Tên Điêu Khắc Roman ↔ Italic + ký tự '&' chìm cỡ đại */}
        <div className="mt-6">
          <p
            className="text-[10px] font-semibold tracking-[0.24em] uppercase"
            style={{ fontFamily: SWISS_SANS, color: MUTED_STONE }}
          >
            {coverEyebrow}
          </p>

          <div className="relative mt-3 py-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2 italic leading-none select-none"
              style={{
                fontFamily: TITLE_FONT,
                color: "rgba(185, 28, 28, 0.16)",
                fontSize: "clamp(5.2rem, 22vw, 6.75rem)",
              }}
            >
              &amp;
            </span>

            {useHeading ? (
              <h1
                className="relative z-10 px-2 font-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  color: INK_CHARCOAL,
                  fontSynthesis: "none",
                }}
              >
                <span
                  className="block text-left leading-[1.2] tracking-normal break-words"
                  style={{ fontSize: "clamp(2.4rem, 10vw, 3.4rem)" }}
                >
                  {groomName}
                </span>
                <span
                  className="mt-2 block text-right leading-[1.2] tracking-normal break-words"
                  style={{ fontSize: "clamp(2.4rem, 10vw, 3.4rem)" }}
                >
                  {brideName}
                </span>
              </h1>
            ) : (
              <p
                className="relative z-10 px-2 font-normal"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  color: INK_CHARCOAL,
                  fontSynthesis: "none",
                }}
              >
                <span
                  className="block text-left leading-[1.2] tracking-normal break-words"
                  style={{ fontSize: "clamp(2.4rem, 10vw, 3.4rem)" }}
                >
                  {groomName}
                </span>
                <span
                  className="mt-2 block text-right leading-[1.2] tracking-normal break-words"
                  style={{ fontSize: "clamp(2.4rem, 10vw, 3.4rem)" }}
                >
                  {brideName}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-6">
          <RegistrationRule />
        </div>

        {/* Dòng kính mời thoáng, giữ 2-3 dòng tự nhiên khi tên khách dài */}
        <div
          className="pt-3.5 text-xs leading-relaxed break-words"
          style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
        >
          <span className="tracking-[0.18em] uppercase">Trân trọng kính mời · </span>
          <span className="font-semibold" style={{ color: INK_CHARCOAL }}>
            {displayGuest}
          </span>
        </div>

        {/* Ảnh Hero chỉ hiện khi khách tự tải ảnh thật (Demo mặc định thuần Typography) */}
        {customHeroUrl && (
          <figure className="mt-6">
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#EDE9DF]">
              <img
                src={customHeroUrl}
                alt={coupleDisplay}
                loading="eager"
                fetchPriority={highPriority ? "high" : undefined}
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>
            <figcaption
              className="mt-2 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase"
              style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
            >
              <span>Ảnh Kỷ Niệm</span>
              <span>№ {dayNum}.{monthText}.{yearText}</span>
            </figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}

/**
 * Đếm ngược phân cấp bất đối xứng: Ngày phóng đại 72-80px cột trái, Giờ/Phút/Giây xếp dọc cột phải.
 * Tách thành component con riêng để tick 1s không re-render RAF mở bìa của cha.
 */
function SwissCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const subUnits = [
    { label: "Giờ", val: countdown.hours },
    { label: "Phút", val: countdown.minutes },
    { label: "Giây", val: countdown.seconds },
  ];

  return (
    <div className="mt-7 flex items-center justify-between gap-4 border-y border-[#191817]/15 py-5">
      <div className="min-w-0 flex-1">
        <p
          className="font-normal tabular-nums leading-[0.82] tracking-[-0.04em]"
          style={{
            fontFamily: TITLE_FONT,
            color: LIPSTICK_RED,
            fontSize: "clamp(4.2rem, 17vw, 5.1rem)",
          }}
        >
          {String(countdown.days).padStart(2, "0")}
        </p>
        <p
          className="mt-2.5 text-[10px] font-semibold tracking-[0.24em] uppercase"
          style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
        >
          Ngày Còn Lại
        </p>
      </div>

      <div className="shrink-0 space-y-2 border-l border-[#191817]/15 pl-5 sm:pl-7">
        {subUnits.map((u) => (
          <div key={u.label} className="flex items-baseline justify-between gap-4">
            <span
              className="min-w-[34px] text-2xl font-normal tabular-nums leading-none"
              style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
            >
              {String(u.val).padStart(2, "0")}
            </span>
            <span
              className="text-[10px] font-semibold tracking-[0.2em] uppercase"
              style={{ fontFamily: SWISS_SANS, color: MUTED_STONE }}
            >
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Mục lục năm tạp chí (không đóng khung hộp) + Drop Cap đỏ son cho Chuyện Chúng Mình.
 */
function SwissIndexStory({
  milestones,
  sfxMuted,
}: {
  milestones: Array<{
    year?: string;
    title: string;
    content: string;
    imageUrl?: string;
  }>;
  sfxMuted: boolean;
}) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];
  const { firstChar, restText } = splitDropCap(current.content || "");

  const selectIndex = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(nextIdx, milestones.length - 1));
    if (bounded === safeIdx) return;
    playInteractionSfx("calendar-tear-sheet", { muted: sfxMuted });
    setActiveIdx(bounded);
  };

  return (
    <div>
      {/* Thanh năm biên tập không đóng hộp, co giãn tự nhiên 1..8+ mốc */}
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 border-b border-[#191817]/15 pb-3">
        {milestones.map((item, idx) => {
          const isActive = idx === safeIdx;
          const label =
            item.year?.trim() || String(idx + 1).padStart(2, "0");
          return (
            <button
              key={`${item.title}-${idx}`}
              type="button"
              onClick={() => selectIndex(idx)}
              className={cn(
                "min-h-[44px] cursor-pointer appearance-none border-0 bg-transparent px-0.5 pb-1 text-[28px] leading-none tabular-nums transition focus:outline-none",
                isActive
                  ? "border-b-2 border-[#B91C1C] font-normal italic"
                  : "font-normal opacity-30 hover:opacity-75",
              )}
              style={{
                fontFamily: TITLE_FONT,
                color: isActive ? LIPSTICK_RED : INK_CHARCOAL,
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Nội dung mở trực tiếp trên nền giấy lì + Drop Cap đỏ son */}
      <div className="pt-6">
        <p
          className="text-[10px] font-semibold tracking-[0.22em] uppercase"
          style={{ fontFamily: MONO_FONT, color: LIPSTICK_RED }}
        >
          Chương {String(safeIdx + 1).padStart(2, "0")} /{" "}
          {String(milestones.length).padStart(2, "0")}
          {current.year?.trim() ? ` · ${current.year.trim()}` : ""}
        </p>

        <h3
          className="mt-2.5 text-[26px] font-normal leading-snug break-words"
          style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
        >
          {current.title || "Kỷ Niệm Chung Đôi"}
        </h3>

        {current.imageUrl?.trim() && (
          <div className="mt-4 aspect-[4/3] w-full overflow-hidden bg-[#EDE9DF]">
            <img
              src={current.imageUrl.trim()}
              alt={current.title || "Kỷ niệm"}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[50%_18%]"
            />
          </div>
        )}

        {firstChar && (
          <p
            className="mt-4 flow-root text-[15px] leading-[1.85] break-words"
            style={{ color: MUTED_STONE }}
          >
            <span
              className="float-left mr-2.5 mt-1 text-[44px] font-normal leading-[0.8]"
              style={{ fontFamily: TITLE_FONT, color: LIPSTICK_RED }}
            >
              {firstChar}
            </span>
            {restText}
          </p>
        )}

        {milestones.length > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-[#191817]/12 pt-3">
            <button
              type="button"
              onClick={() =>
                selectIndex(safeIdx === 0 ? milestones.length - 1 : safeIdx - 1)
              }
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border-0 bg-transparent px-0 text-xs font-semibold tracking-[0.14em] uppercase transition hover:text-[#B91C1C]"
              style={{ fontFamily: MONO_FONT, color: INK_CHARCOAL }}
            >
              <span>← Chương trước</span>
            </button>

            <button
              type="button"
              onClick={() => selectIndex((safeIdx + 1) % milestones.length)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border-0 bg-transparent px-0 text-xs font-semibold tracking-[0.14em] uppercase transition hover:text-[#B91C1C]"
              style={{ fontFamily: MONO_FONT, color: INK_CHARCOAL }}
            >
              <span>Chương tiếp →</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Phiếu In Mừng Hỷ Sự có dải chữ dọc "HỶ SỰ" và con dấu mộc tràn nhẹ ra mép viền phải.
 */
function RedStampGiftSlip({
  giftStage,
  isGiftOpening,
  onGiftClick,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onGiftClick}
      aria-label="Mở thông tin mừng hỷ sự"
      className="group relative flex w-full cursor-pointer items-center justify-between gap-3 border border-[#191817]/15 py-5 pr-2 pl-0 text-left transition hover:border-[#191817]/40 focus:outline-none sm:py-6"
      style={{ backgroundColor: PAPER_ACCENT_SOFT }}
    >
      {/* Dải chữ dọc bên cạnh đường đục lỗ nét đứt */}
      <div className="flex shrink-0 items-center self-stretch border-r border-dashed border-[#191817]/30 px-3">
        <span
          className="text-[10px] font-semibold tracking-[0.32em] uppercase"
          style={{
            fontFamily: MONO_FONT,
            color: LIPSTICK_RED,
            writingMode: "vertical-rl",
          }}
        >
          HỶ SỰ
        </span>
      </div>

      <div className="min-w-0 flex-1 pl-2">
        <p
          className="text-[10px] font-semibold tracking-[0.22em] uppercase"
          style={{ fontFamily: SWISS_SANS, color: LIPSTICK_RED }}
        >
          Gửi Trao Tấm Lòng
        </p>
        <h2
          className="mt-1 text-[26px] font-normal italic leading-tight"
          style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
        >
          Mừng Hỷ Sự
        </h2>
        <p
          className="mt-1.5 text-xs tracking-[0.03em]"
          style={{ fontFamily: BODY_FONT, color: MUTED_STONE }}
        >
          {giftStage === "open"
            ? "Đang mở thông tin mừng cưới..."
            : "Chạm dấu mộc để gửi lời chúc"}
        </p>
      </div>

      <m.div
        animate={
          isGiftOpening ? { scale: 0.92, rotate: -10 } : { scale: 1, rotate: -6 }
        }
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="-mr-3 flex h-[76px] w-[76px] shrink-0 items-center justify-center"
      >
        <img
          src={`${ASSET_BASE}/stamp-luu-ngay.webp`}
          alt=""
          aria-hidden="true"
          className="h-[76px] w-[76px] object-contain opacity-95 transition group-hover:scale-105"
        />
      </m.div>
    </button>
  );
}

export function DauSonTrangLichTemplate({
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
    coverSfx: "swiss-calendar-tear",
    finishMs: 2050,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("editorial-box-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Phòng Triển Lãm Nghệ Thuật",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr =
    targetEvent?.startsAt || data.date || "2027-03-20T10:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  // Khóa effectiveContained bằng state để tránh giật chiều cao mobile khi container cha đổi state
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

  const groomName = data.couple?.groomName?.trim() || "Minh Đăng";
  const brideName = data.couple?.brideName?.trim() || "Thanh Trúc";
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
    return valid && valid.length > 0 ? valid.slice(0, 6) : [...DEFAULT_DRESS_COLORS];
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

  const {
    primaryYmd,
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
    defaultYmd: { year: 2027, month: 2, day: 20 },
  });
  const primaryMonthText = String(primaryYmd.month + 1).padStart(2, "0");
  const primaryYearText = String(primaryYmd.year);

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    return {
      dayText: String(activeDayInView).padStart(2, "0"),
      monthText: calGrid.monthText,
      title: ev.title || "Lễ Thành Hôn",
      time: parts.time || dateParts.time || "10:00",
    };
  }, [
    calActiveEvent,
    targetEvent,
    eventDateStr,
    activeDayInView,
    calGrid.monthText,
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
  const dayNum = String(primaryYmd.day).padStart(2, "0");
  const rawHeroUrl = data.photos?.heroUrl?.trim() || "";
  const customHeroUrl =
    rawHeroUrl && (mode !== "demo" || !rawHeroUrl.includes("/demo/"))
      ? rawHeroUrl
      : null;

  const quoteDropCap = React.useMemo(
    () => (data.quote?.trim() ? splitDropCap(data.quote.trim()) : null),
    [data.quote],
  );

  const heroMeasureRef = React.useRef<HTMLDivElement | null>(null);
  const heroTailRef = React.useRef<HTMLDivElement | null>(null);
  const calendarStageRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const tearStubRef = React.useRef<HTMLImageElement | null>(null);
  const tearSheetRef = React.useRef<HTMLDivElement | null>(null);
  const coverStampRef = React.useRef<HTMLImageElement | null>(null);
  const flyingCardRef = React.useRef<HTMLDivElement | null>(null);
  const flyingFrameRef = React.useRef<HTMLDivElement | null>(null);
  const flipGeomRef = React.useRef<FlipGeom | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);
  const dragOriginRef = React.useRef<{ x: number; y: number } | null>(null);
  const didDragTriggerRef = React.useRef(false);

  const measureFlipGeom = React.useCallback((): FlipGeom | null => {
    const stageEl = calendarStageRef.current;
    const heroEl = heroMeasureRef.current;
    if (!stageEl || !heroEl) return null;
    const sRect = stageEl.getBoundingClientRect();
    const hRect = heroEl.getBoundingClientRect();
    if (sRect.width < 10 || hRect.width < 10 || hRect.height < 10) return null;
    const cardInsideW = Math.max(220, sRect.width - 12);
    const fromScale = cardInsideW / hRect.width;
    return {
      fromX: 6,
      fromY: 0,
      fromScale,
      toX: hRect.left - sRect.left,
      toY: hRect.top - sRect.top,
      targetW: hRect.width,
      targetH: hRect.height,
      stageH: sRect.height,
    };
  }, []);

  React.useEffect(() => {
    if (coverGone || isOpening) return;
    const update = () => {
      const g = measureFlipGeom();
      if (!g) return;
      flipGeomRef.current = g;
      // Pre-mount sẵn trang lót ở opacity 1 với nền giấy đặc 100% sau tờ lịch
      const cEl = flyingCardRef.current;
      if (cEl) {
        cEl.style.width = `${g.targetW}px`;
        cEl.style.transform = `translate3d(${g.fromX}px, ${g.fromY}px, 0) scale(${g.fromScale})`;
        const cardH = cEl.offsetHeight || g.targetH;
        const maxLocalH = (g.stageH - 8 - g.fromY) / Math.max(0.25, g.fromScale);
        const cut = Math.max(0, Math.ceil(cardH - maxLocalH));
        const clipVal = cut > 0 ? `inset(0px 0px ${cut}px 0px)` : "none";
        cEl.style.clipPath = clipVal;
        (
          cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }
        ).webkitClipPath = clipVal;
        cEl.style.opacity = "1";
      }
    };
    update();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (ro && calendarStageRef.current) ro.observe(calendarStageRef.current);
    if (ro && heroMeasureRef.current) ro.observe(heroMeasureRef.current);
    window.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [coverGone, isOpening, measureFlipGeom]);

  const handleTearOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    const g = measureFlipGeom();
    if (g) flipGeomRef.current = g;
    coverStartedAtRef.current = null;
    if (tearSheetRef.current && !reduce) {
      tearSheetRef.current.style.transform =
        "translate3d(0px, 0px, 0) rotateX(0deg) rotateZ(0deg)";
    }
    handleOpenCover();
  }, [coverGone, isOpening, contained, measureFlipGeom, reduce, handleOpenCover]);

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOpening || coverGone) return;
    didDragTriggerRef.current = false;
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin || isOpening || coverGone || didDragTriggerRef.current) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    const dist = Math.hypot(dx, dy);
    if (tearSheetRef.current && !reduce && dist > 3) {
      const pullY = Math.max(-4, Math.min(24, dy * 0.45));
      const tilt = Math.max(-5, Math.min(5, dx * 0.08 - Math.max(0, dy) * 0.06));
      tearSheetRef.current.style.transform = `translate3d(0px, ${pullY.toFixed(1)}px, 8px) rotateZ(${tilt.toFixed(2)}deg)`;
    }
    if (dist >= 28) {
      didDragTriggerRef.current = true;
      dragOriginRef.current = null;
      handleTearOpen();
    }
  };

  const handleSheetPointerEnd = () => {
    if (isOpening || coverGone) return;
    dragOriginRef.current = null;
    if (!didDragTriggerRef.current && tearSheetRef.current && !reduce) {
      tearSheetRef.current.style.transform = "";
    }
  };

  React.useEffect(() => {
    if (!isOpening) {
      coverStartedAtRef.current = null;
      return;
    }
    if (reduce) {
      if (heroMeasureRef.current) heroMeasureRef.current.style.opacity = "1";
      if (heroTailRef.current) heroTailRef.current.style.opacity = "1";
      return;
    }

    let geom = flipGeomRef.current ?? measureFlipGeom();
    const cardEl = flyingCardRef.current;
    if (geom && cardEl) {
      cardEl.style.width = `${geom.targetW}px`;
      cardEl.style.transform = `translate3d(${geom.fromX}px, ${geom.fromY}px, 0) scale(${geom.fromScale})`;
      cardEl.style.opacity = "1";
    }
    const cardTotalH = cardEl?.offsetHeight || geom?.targetH || 580;
    if (heroMeasureRef.current) heroMeasureRef.current.style.opacity = "0";
    if (heroTailRef.current) heroTailRef.current.style.opacity = "0";

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startedAt = coverStartedAtRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      // Đồng bộ lại đích (toX, toY) trong 180ms đầu sau khi TemplateDemoViewer ổn định kích thước
      if (elapsed < 180) {
        const fresh = measureFlipGeom();
        if (fresh) {
          geom = geom
            ? {
                ...geom,
                toX: fresh.toX,
                toY: fresh.toY,
                targetW: fresh.targetW,
                targetH: fresh.targetH,
              }
            : fresh;
          flipGeomRef.current = geom;
        }
      }

      const cEl = flyingCardRef.current;
      const frameEl = flyingFrameRef.current;
      const backdropEl = coverBackdropRef.current;
      const stubEl = tearStubRef.current;
      const sheetEl = tearSheetRef.current;
      const stampEl = coverStampRef.current;

      // 1. Đóng dấu mộc son (0ms -> 260ms): từ 0.35 dập sắc nét scale 1.65 -> 1
      if (stampEl) {
        const stU = clamp01(elapsed / 260);
        const stEase = 1 - Math.pow(1 - stU, 3);
        const scale = 1.65 - 0.65 * stEase;
        const rot = -14 + 8 * stEase;
        const opacity = 0.35 + 0.65 * stEase;
        stampEl.style.transform = `scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
        stampEl.style.opacity = opacity.toFixed(3);
      }

      // 2. Xé tờ lịch khỏi mép răng cưa (240ms -> 860ms): giữ hoàn toàn ở +Z phía trước trang lót (0% giao cắt 3D WebKit)
      if (sheetEl) {
        if (elapsed <= 240) {
          const punchT = Math.sin(clamp01(elapsed / 240) * Math.PI);
          sheetEl.style.transform = `translate3d(0px, ${(2.5 * punchT).toFixed(2)}px, 12px) rotateX(0deg) rotateZ(0deg)`;
          sheetEl.style.opacity = "1";
        } else {
          const tearU = clamp01((elapsed - 240) / 560);
          const tearEase = tearU * tearU * (2.2 - 1.2 * tearU);
          const fallY = 520 * tearEase;
          const liftZ = 16 + 64 * Math.sin(tearU * Math.PI * 0.65);
          const rotX = 12 * tearEase;
          const rotZ = -8.5 * tearEase;
          const sheetFade = 1 - clamp01((elapsed - 660) / 200);
          sheetEl.style.transform = `translate3d(0px, ${fallY.toFixed(2)}px, ${liftZ.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
          sheetEl.style.opacity = sheetFade.toFixed(3);
        }
      }

      // 3. Trang lót giữ 100% nền giấy đặc #F5F3EE, FLIP mượt C¹ khớp 1:1 Hero thật (420ms -> 1520ms)
      const u = clamp01((elapsed - 420) / 1100);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const x = geom.fromX + (geom.toX - geom.fromX) * p;
        const y = geom.fromY + (geom.toY - geom.fromY) * p;
        const s = geom.fromScale + (1 - geom.fromScale) * p;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

        const stageBottom = geom.stageH - 8;
        const maxLocalH = (stageBottom - y) / Math.max(0.25, s);
        const rawCut = Math.max(0, cardTotalH - maxLocalH);
        const unclipT = clamp01((u - 0.08) / 0.44);
        const unclipEase = unclipT * unclipT * (3 - 2 * unclipT);
        const smoothCut = rawCut * (1 - unclipEase);
        if (smoothCut > 0.5) {
          const clipVal = `inset(0px 0px ${smoothCut.toFixed(1)}px 0px)`;
          cEl.style.clipPath = clipVal;
          (
            cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }
          ).webkitClipPath = clipVal;
        } else {
          cEl.style.clipPath = "none";
          (
            cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }
          ).webkitClipPath = "none";
        }

        const handedOff = elapsed >= 1760;
        cEl.style.opacity = handedOff ? "0" : "1";

        if (heroMeasureRef.current) {
          heroMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        if (frameEl) {
          // Chỉ hạ viền & bóng ngoài, tuyệt đối không giảm alpha backgroundColor để tránh bóng mờ
          const shellU = clamp01((elapsed - 860) / 600);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(25, 24, 23, ${(0.18 * shellAlpha).toFixed(3)})`;
          frameEl.style.boxShadow = `0 20px 44px rgba(25, 24, 23, ${(0.14 * shellAlpha).toFixed(3)})`;
        }
      }

      // 4. Backdrop xám giấy ấm & phần răng cưa trên đỉnh hòa tan mượt sang #F5F3EE (960ms -> 1660ms)
      const bgU = clamp01((elapsed - 960) / 700);
      const bgAlpha = 1 - bgU * (2 - bgU);
      if (backdropEl) {
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }
      if (stubEl) {
        stubEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 5. Quote Drop Cap + Đếm ngược bất đối xứng hiện dịu nhẹ (1540ms -> 1940ms)
      if (heroTailRef.current) {
        const tu = clamp01((elapsed - 1540) / 400);
        heroTailRef.current.style.opacity = (tu * (2 - tu)).toFixed(3);
      }

      if (elapsed < 2040) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce, measureFlipGeom]);

  const familyBlocks = isBrideFirst
    ? [
        {
          num: "01",
          label: "01 / Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
        },
        {
          num: "02",
          label: "02 / Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
        },
      ]
    : [
        {
          num: "01",
          label: "01 / Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
        },
        {
          num: "02",
          label: "02 / Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
        },
      ];

  return (
    <div
      data-template-id="dau-son-trang-lich"
      className={cn(
        "relative w-full antialiased selection:bg-[#B91C1C] selection:text-white",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: PAPER_MATTE,
        color: INK_CHARCOAL,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Vân giấy mỹ thuật lì */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-55"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-matte-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Dấu Son Trang Lịch"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY ĐẦU: TỜ LỊCH POSTER KHỔNG LỒ + CHỮ DỌC + DẤU XÉ TỐI GIẢN
          ============================================================ */}
      {!coverGone && (
        <m.div
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-4 select-none",
            isOpening && "pointer-events-none",
          )}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* Nền trưng bày tách riêng để hòa tan mượt về #F5F3EE */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: PAPER_BACKDROP,
              backgroundImage: `url(${ASSET_BASE}/bg-matte-paper.webp)`,
              backgroundRepeat: "repeat",
              backgroundSize: "420px auto",
            }}
          />

          {/* Stage tờ lịch (KHÔNG đặt border/shadow cố định ở đây) */}
          <div
            ref={calendarStageRef}
            className="relative z-10 h-[504px] w-full max-w-[336px]"
          >
            {/* LỚP TRANG LÓT FLIP (z-15): pre-mount ở opacity 1 với nền giấy đặc 100% */}
            {!reduce && (
              <div
                ref={flyingCardRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 origin-top-left"
                style={{
                  zIndex: 15,
                  isolation: "isolate",
                  willChange: "transform, opacity",
                }}
              >
                <div
                  ref={flyingFrameRef}
                  className="border border-[#191817]/18 pb-6"
                  style={{
                    backgroundColor: PAPER_MATTE,
                    backgroundImage: `url(${ASSET_BASE}/bg-matte-paper.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 20px 44px rgba(25, 24, 23, 0.14)",
                  }}
                >
                  <CalendarHeroPoster
                    coverEyebrow={coverEyebrow}
                    monthText={primaryMonthText}
                    yearText={primaryYearText}
                    weekday={dateParts.weekday}
                    dayNum={dayNum}
                    timeText={dateParts.time || "10:00"}
                    lunarText={lunarText}
                    groomName={groomName}
                    brideName={brideName}
                    displayGuest={displayGuest}
                    coupleDisplay={coupleDisplay}
                    customHeroUrl={customHeroUrl}
                    useHeading={false}
                    highPriority={false}
                  />
                </div>
              </div>
            )}

            {/* Dải răng cưa cố định đỉnh tờ lịch */}
            <img
              ref={tearStubRef}
              src={`${ASSET_BASE}/calendar-perforation.webp`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-5 w-full object-cover"
              style={{ zIndex: 35, willChange: "opacity" }}
            />

            {/* TỜ LỊCH MẶT BÌA 3D (z-30): hỗ trợ chạm & kéo xé */}
            <div
              aria-hidden={isOpening}
              className="absolute inset-0 pt-[18px]"
              style={{
                zIndex: 30,
                isolation: "isolate",
                perspective: "1300px",
                WebkitPerspective: "1300px",
              }}
            >
              <div
                ref={tearSheetRef}
                onPointerDown={handleSheetPointerDown}
                onPointerMove={handleSheetPointerMove}
                onPointerUp={handleSheetPointerEnd}
                onPointerCancel={handleSheetPointerEnd}
                onClick={handleTearOpen}
                className="relative flex h-full w-full origin-top cursor-pointer flex-col justify-between border border-t-0 border-[#191817]/18 px-5 pt-3 pb-3.5 text-left shadow-[0_24px_48px_-16px_rgba(25,24,23,0.22)] touch-manipulation"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundColor: PAPER_MATTE,
                  backgroundImage: `url(${ASSET_BASE}/bg-matte-paper.webp)`,
                  backgroundRepeat: "repeat",
                  backgroundSize: "420px auto",
                }}
              >
                <RegistrationRule />

                {/* Khối số ngày 148px + chữ xoay dọc biên phải */}
                <div className="flex items-stretch justify-between gap-2 py-1">
                  <span
                    className="text-[138px] font-semibold leading-[0.76] tracking-[-0.06em] tabular-nums sm:text-[148px]"
                    style={{ fontFamily: TITLE_FONT, color: LIPSTICK_RED }}
                  >
                    {dayNum}
                  </span>

                  <div className="flex shrink-0 flex-col items-end justify-between py-0.5">
                    <span
                      className="text-[10px] font-semibold tracking-[0.26em] uppercase"
                      style={{
                        fontFamily: MONO_FONT,
                        color: MUTED_STONE,
                        writingMode: "vertical-rl",
                      }}
                    >
                      THÁNG {primaryMonthText} · {primaryYearText} ·{" "}
                      {dateParts.weekday}
                    </span>
                    <span
                      className="text-[10.5px] font-semibold tracking-[0.16em]"
                      style={{ fontFamily: MONO_FONT, color: INK_CHARCOAL }}
                    >
                      {dateParts.time || "10:00"}
                    </span>
                  </div>
                </div>

                <RegistrationRule />

                {/* Cụm tên điêu khắc Roman ↔ Italic + '&' mờ chìm */}
                <div className="py-1">
                  <p
                    className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                    style={{ fontFamily: SWISS_SANS, color: MUTED_STONE }}
                  >
                    {coverEyebrow}
                  </p>

                  <div className="relative mt-1.5 py-0.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2 text-[74px] italic leading-none select-none"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: "rgba(185, 28, 28, 0.19)",
                      }}
                    >
                      &amp;
                    </span>

                    <h1
                      className="relative z-10 px-2 font-normal"
                      style={{
                        fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                        color: INK_CHARCOAL,
                        fontSynthesis: "none",
                      }}
                    >
                      <span
                        className="block text-left leading-[1.2] tracking-normal break-words"
                        style={{ fontSize: "clamp(2rem, 8.2vw, 2.55rem)" }}
                      >
                        {groomName}
                      </span>
                      <span
                        className="mt-1.5 block text-right leading-[1.2] tracking-normal break-words"
                        style={{ fontSize: "clamp(2rem, 8.2vw, 2.55rem)" }}
                      >
                        {brideName}
                      </span>
                    </h1>
                  </div>
                </div>

                {/* Kính mời trái + Dấu mộc son phải */}
                <div className="flex items-end justify-between gap-2 pt-1">
                  <div className="min-w-0 flex-1">
                    <span
                      className="block text-[9.5px] font-semibold tracking-[0.2em] uppercase"
                      style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
                    >
                      Trân Trọng Kính Mời
                    </span>
                    <span
                      className="mt-0.5 line-clamp-2 block text-xs font-semibold leading-snug break-words"
                      style={{ fontFamily: MONO_FONT, color: INK_CHARCOAL }}
                    >
                      {displayGuest}
                    </span>
                  </div>

                  <img
                    ref={coverStampRef}
                    src={`${ASSET_BASE}/stamp-luu-ngay.webp`}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none h-16 w-16 shrink-0 object-contain"
                    style={{
                      opacity: 0.35,
                      transform: "scale(1.06) rotate(-10deg)",
                      willChange: "transform, opacity",
                    }}
                  />
                </div>

                {/* Dải xé tối giản thay cho nút đen đặc kiểu SaaS */}
                <button
                  type="button"
                  data-cover-open="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTearOpen();
                  }}
                  className="mt-1.5 flex min-h-[44px] w-full cursor-pointer appearance-none items-center justify-between border-0 border-t border-dashed border-[#191817]/30 bg-transparent px-0 pt-2.5 text-left transition hover:opacity-75 focus:outline-none"
                >
                  <span
                    className="text-[10px] font-semibold tracking-[0.2em] uppercase"
                    style={{ fontFamily: SWISS_SANS, color: LIPSTICK_RED }}
                  >
                    ↓ Chạm hoặc kéo xé tờ lịch
                  </span>
                  <span
                    className="shrink-0 text-[10px] font-semibold tracking-[0.16em]"
                    style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
                  >
                    № {dayNum}.{primaryMonthText}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: EDITORIAL POSTER TYPOGRAPHY
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[540px] flex-col">
        {/* 1. HERO POSTER (`order: -1`) */}
        <section style={{ order: -1 }} className="pb-8">
          <div
            ref={heroMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <CalendarHeroPoster
              coverEyebrow={coverEyebrow}
              monthText={primaryMonthText}
              yearText={primaryYearText}
              weekday={dateParts.weekday}
              dayNum={dayNum}
              timeText={dateParts.time || "10:00"}
              lunarText={lunarText}
              groomName={groomName}
              brideName={brideName}
              displayGuest={displayGuest}
              coupleDisplay={coupleDisplay}
              customHeroUrl={customHeroUrl}
              useHeading={coverGone}
              highPriority={coverGone}
            />
          </div>

          <div
            ref={heroTailRef}
            className={cn(
              "px-5 sm:px-6",
              !coverGone && "pointer-events-none",
              !coverGone && !isOpening && "opacity-0",
            )}
          >
            {/* Lời dẫn mở đầu bằng Editorial Drop Cap đỏ son */}
            {quoteDropCap && quoteDropCap.firstChar && (
              <p
                className="mt-7 flow-root text-[18px] italic leading-[1.72] break-words"
                style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
              >
                <span
                  className="float-left mr-2.5 mt-1 text-[52px] font-normal not-italic leading-[0.8]"
                  style={{ fontFamily: TITLE_FONT, color: LIPSTICK_RED }}
                >
                  {quoteDropCap.firstChar}
                </span>
                {quoteDropCap.restText}
              </p>
            )}

            <SwissCountdown eventDateStr={eventDateStr} />
          </div>
        </section>

        {/* CHỈ RENDER CÁC SECTION SAU KHI BÌA ĐÃ MỞ XONG */}
        {coverGone && (
          <>
            {/* 2. FAMILY: HAI GIA ĐÌNH VỚI MONOGRAM KIẾN TRÚC 01 / 02 */}
            {!hiddenSections.has("family") && (
              <section style={{ order: orderOf("family") }} className="px-5 py-7 sm:px-6">
                <StandardReveal>
                  <div className="flex flex-col space-y-8">
                    {familyBlocks.map((col, idx) => {
                      const isRight = idx === 1;
                      return (
                        <div
                          key={col.label}
                          className={cn(
                            "relative border-t border-[#191817]/20 pt-5",
                            isRight ? "pl-6 text-right" : "pr-6 text-left",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none absolute top-2 text-[88px] font-normal italic leading-none tabular-nums select-none",
                              isRight ? "left-0" : "right-0",
                            )}
                            style={{
                              fontFamily: TITLE_FONT,
                              color: "rgba(25, 24, 23, 0.06)",
                            }}
                          >
                            {col.num}
                          </span>

                          <div
                            className={cn(
                              "relative z-10",
                              isRight
                                ? "border-r border-[#B91C1C]/45 pr-4"
                                : "border-l border-[#B91C1C]/45 pl-4",
                            )}
                          >
                            <p
                              className="text-[11px] font-semibold tracking-[0.22em] uppercase"
                              style={{ fontFamily: MONO_FONT, color: LIPSTICK_RED }}
                            >
                              {col.label}
                            </p>

                            {col.parents.length > 0 && (
                              <div
                                className="mt-3 space-y-1 text-sm leading-relaxed"
                                style={{ color: MUTED_STONE }}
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
                                className="mt-3 text-[11px] font-medium tracking-[0.18em] uppercase"
                                style={{ fontFamily: SWISS_SANS, color: MUTED_STONE }}
                              >
                                {col.title}
                              </p>
                            )}

                            <p
                              className={cn(
                                "text-[30px] font-normal leading-tight break-words",
                                col.title ? "mt-1" : "mt-3",
                                isRight ? "italic" : "not-italic",
                              )}
                              style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                            >
                              {col.name}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 3. MAP & EVENTS: GIỜ CỠ ĐẠI 48PX + LINK GẠCH CHÂN ↗ */}
            {!hiddenSections.has("map") &&
              (visibleEvents.length > 0 || timelineItems.length > 0) && (
                <section style={{ order: orderOf("map") }} className="px-5 py-7 sm:px-6">
                  <StandardReveal>
                    <div className="mb-5">
                      <span
                        aria-hidden="true"
                        className="mb-3 block h-[2px] w-10 bg-[#B91C1C]"
                      />
                      <h2
                        className="text-3xl font-normal tracking-tight"
                        style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                      >
                        {data.ui?.eventsTitle?.trim() || "Lịch Trình Hôn Lễ"}
                      </h2>
                    </div>

                    {visibleEvents.length > 0 && (
                      <div className="divide-y divide-[#191817]/15 border-y border-[#191817]/15">
                        {visibleEvents.map((ev, idx) => {
                          const evParts = formatWeddingDateParts(
                            ev.startsAt || eventDateStr,
                          );
                          const evLunar = formatLunarDateClean(ev.lunarDate);
                          const dirUrl = getEventDirectionsUrl(ev);
                          return (
                            <div
                              key={ev.id || `${ev.title}-${idx}`}
                              className="flex items-start gap-4 py-6 sm:gap-5"
                            >
                              <div className="w-[114px] shrink-0">
                                <span
                                  className="block text-[42px] font-normal leading-[0.88] tracking-[-0.03em] tabular-nums sm:text-[48px]"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    color: LIPSTICK_RED,
                                  }}
                                >
                                  {evParts.time || "10:00"}
                                </span>
                                <span
                                  className="mt-2 block text-[11px] font-semibold tracking-[0.12em]"
                                  style={{
                                    fontFamily: MONO_FONT,
                                    color: INK_CHARCOAL,
                                  }}
                                >
                                  {evParts.dotDate}
                                </span>
                                {evLunar && (
                                  <span
                                    className="mt-0.5 block text-[11px] leading-snug"
                                    style={{ color: MUTED_STONE }}
                                  >
                                    {evLunar}
                                  </span>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <h3
                                  className="text-2xl font-normal leading-snug break-words"
                                  style={{
                                    fontFamily: TITLE_FONT,
                                    color: INK_CHARCOAL,
                                  }}
                                >
                                  {ev.title}
                                </h3>
                                {ev.venueName && (
                                  <p className="mt-1.5 text-sm font-semibold break-words">
                                    {ev.venueName}
                                  </p>
                                )}
                                {ev.venueAddress && (
                                  <p
                                    className="mt-1 text-xs leading-relaxed break-words"
                                    style={{ color: MUTED_STONE }}
                                  >
                                    {ev.venueAddress}
                                  </p>
                                )}
                                {dirUrl && (
                                  <a
                                    href={dirUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 border-b border-[#191817] pb-0.5 text-xs font-semibold tracking-[0.14em] uppercase transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
                                    style={{
                                      fontFamily: SWISS_SANS,
                                      color: INK_CHARCOAL,
                                    }}
                                  >
                                    <span>Chỉ đường bản đồ</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Khối Diễn Biến Ngày Vui: tự động hiện khi khách nhập data.timeline */}
                    {timelineItems.length > 0 && (
                      <div className="mt-6">
                        <p
                          className="mb-3 text-[11px] font-semibold tracking-[0.2em] uppercase"
                          style={{ fontFamily: SWISS_SANS, color: LIPSTICK_RED }}
                        >
                          Diễn Biến Ngày Vui
                        </p>
                        <div className="space-y-3">
                          {timelineItems.map((item, i) => (
                            <div
                              key={item.id || `${item.time}-${i}`}
                              className="flex items-baseline gap-3"
                            >
                              <span
                                className="shrink-0 text-xs font-semibold tabular-nums"
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: LIPSTICK_RED,
                                }}
                              >
                                {item.time?.trim() || "--:--"}
                              </span>
                              <span
                                aria-hidden="true"
                                className="h-px flex-1 bg-[#191817]/15"
                              />
                              <span className="max-w-[65%] text-right text-sm leading-snug break-words">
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

            {/* 4. STORY: MỤC LỤC NĂM KHÔNG ĐÓNG HỘP + DROP CAP */}
            {isStoryVisible && (
              <section style={{ order: orderOf("story") }} className="px-5 py-7 sm:px-6">
                <StandardReveal>
                  <div className="mb-5">
                    <span
                      aria-hidden="true"
                      className="mb-3 block h-[2px] w-10 bg-[#B91C1C]"
                    />
                    <h2
                      className="text-3xl font-normal tracking-tight"
                      style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                    >
                      Chuyện Chúng Mình
                    </h2>
                  </div>
                  <SwissIndexStory
                    milestones={storyMilestones}
                    sfxMuted={sfxMuted}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 5. DRESSCODE: DẢI CỘT MÀU TRIỂN LÃM PANTONE + SỐ LA MÃ */}
            {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
              <section style={{ order: orderOf("dresscode") }} className="px-5 py-6 sm:px-6">
                <StandardReveal>
                  <div className="border-y border-[#191817]/15 py-6">
                    <h2
                      className="text-[28px] font-normal tracking-tight sm:text-3xl"
                      style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                    >
                      Bảng Màu Trang Phục
                    </h2>

                    <div
                      className="mt-4 grid border border-[#191817]/15 divide-x divide-[#191817]/12"
                      style={{
                        gridTemplateColumns: `repeat(${dressColors.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {dressColors.map((hex, i) => (
                        <div
                          key={`${hex}-${i}`}
                          aria-label={hex}
                          className="h-24 w-full"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    <div
                      className="mt-2 grid text-center"
                      style={{
                        gridTemplateColumns: `repeat(${dressColors.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {dressColors.map((hex, i) => (
                        <span
                          key={`roman-${hex}-${i}`}
                          className="text-sm font-normal italic"
                          style={{ fontFamily: TITLE_FONT, color: MUTED_STONE }}
                        >
                          {ROMAN_NUMERALS[i] || String(i + 1)}
                        </span>
                      ))}
                    </div>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 6. CALENDAR: SỐ THÁNG CHÌM KHỔNG LỒ + THANH LƯU LỊCH BIÊN TẬP */}
            {!hiddenSections.has("calendar") && (
              <section style={{ order: orderOf("calendar") }} className="px-5 py-7 sm:px-6">
                <StandardReveal>
                  <div className="relative pt-2">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none block text-[104px] font-semibold leading-[0.76] tabular-nums select-none sm:text-[116px]"
                      style={{
                        fontFamily: TITLE_FONT,
                        color: "rgba(185, 28, 28, 0.11)",
                      }}
                    >
                      {calGrid.monthText}
                    </span>

                    <div className="-mt-6 flex items-baseline justify-between border-b border-[#191817]/15 pb-3">
                      <h2
                        className="text-3xl font-normal"
                        style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                      >
                        Tháng {calGrid.monthText}
                      </h2>
                      <span
                        className="text-xs font-semibold tracking-[0.22em]"
                        style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
                      >
                        {calGrid.yearText}
                      </span>
                    </div>
                  </div>

                  <CalendarMonthTabs
                    eventMonths={eventMonths}
                    activeMonthKey={activeMonthKey}
                    onSelectMonth={selectMonth}
                    activeClassName="border-b-2 border-[#B91C1C] text-[#191817]"
                    inactiveClassName="border-b-2 border-transparent text-[#5E5A53] hover:text-[#191817]"
                    fontFamily={MONO_FONT}
                    sfxMuted={sfxMuted}
                  />

                  <div
                    className="mt-4 grid grid-cols-7 gap-1 text-center text-xs"
                    style={{ fontFamily: MONO_FONT }}
                  >
                    {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                      <div
                        key={d}
                        className="py-1.5 text-[11px] font-semibold"
                        style={{ color: LIPSTICK_RED }}
                      >
                        {d}
                      </div>
                    ))}
                    {calGrid.cells.map((cell, idx) => {
                      if (!cell.day) return <div key={`empty-${idx}`} />;
                      const dayNumCell = cell.day;
                      const isEvent = cell.events.length > 0 || cell.isPrimary;
                      const isSelected = selectedCalDay === dayNumCell;
                      if (!isEvent) {
                        return (
                          <div
                            key={`day-${dayNumCell}`}
                            className="flex h-10 items-center justify-center text-sm"
                            style={{ color: INK_CHARCOAL }}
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
                            playInteractionSfx("calendar-tear-sheet", {
                              muted: sfxMuted,
                            });
                            setSelectedCalDay(dayNumCell);
                          }}
                          className={cn(
                            "relative flex h-10 cursor-pointer items-center justify-center text-sm font-bold text-[#B91C1C] transition focus:outline-none",
                            isSelected && "scale-105",
                          )}
                        >
                          <img
                            src={`${ASSET_BASE}/red-marker-circle.webp`}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 m-auto h-10 w-10 object-contain"
                          />
                          <span className="relative z-10">{dayNumCell}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeCalendarSummary && (
                    <p
                      className="mt-4 border-l-2 border-[#B91C1C] pl-3 text-xs font-medium"
                      style={{ fontFamily: MONO_FONT, color: INK_CHARCOAL }}
                    >
                      Ngày {activeCalendarSummary.dayText}/
                      {activeCalendarSummary.monthText} ·{" "}
                      {activeCalendarSummary.title} ({activeCalendarSummary.time})
                    </p>
                  )}

                  {/* Thanh lưu lịch biên tập (thay nút đen đặc SaaS) */}
                  <div className="mt-5">
                    <a
                      href={googleCalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex min-h-[46px] w-full items-center justify-between border-y border-[#191817] px-1 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition hover:bg-[#191817] hover:px-3 hover:text-[#F5F3EE]"
                      style={{ fontFamily: SWISS_SANS, color: INK_CHARCOAL }}
                    >
                      <span>Lưu ngày vào lịch</span>
                      <ArrowUpRight
                        className="h-4 w-4 text-[#B91C1C] transition group-hover:text-[#F5F3EE]"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 7. GIFT: PHIẾU DẤU MỘC TRÀN VIỀN & CHỮ DỌC HỶ SỰ */}
            {!hiddenSections.has("gift") && (
              <section style={{ order: orderOf("gift") }} className="px-5 py-7 sm:px-6">
                <StandardReveal>
                  <RedStampGiftSlip
                    giftStage={giftStage}
                    isGiftOpening={isGiftOpening}
                    onGiftClick={handleGiftClick}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 8. RSVP (`orderOf("rsvp")`) */}
            {!hiddenSections.has("rsvp") && (
              <section style={{ order: orderOf("rsvp") }} className="px-5 py-7 sm:px-6">
                <StandardReveal>
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="minred"
                    customTheme={SWISS_RSVP_THEME}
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

            {/* 9. ALBUM: ẨN TRÊN DEMO THUẦN TYPOGRAPHY, TỰ HIỆN NẾU KHÁCH BẬT & TẢI ẢNH */}
            {!hiddenSections.has("album") && galleryItems.length > 0 && (
              <section
                data-section-key="album"
                style={{ order: orderOf("album") }}
                className="px-5 py-7 sm:px-6"
              >
                <StandardReveal>
                  <div className="mb-5">
                    <span
                      aria-hidden="true"
                      className="mb-3 block h-[2px] w-10 bg-[#B91C1C]"
                    />
                    <h2
                      className="text-3xl font-normal tracking-tight"
                      style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
                    >
                      {data.ui?.galleryTitle?.trim() || "Tư Liệu Hình Ảnh"}
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {galleryItems.map((item, idx) => {
                      const isOddLead =
                        galleryItems.length % 2 === 1 && idx === 0;
                      return (
                        <button
                          key={`${item.url}-${idx}`}
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className={cn(
                            "group relative cursor-pointer bg-white/80 p-1.5 text-left transition hover:bg-white",
                            isOddLead && "col-span-2",
                          )}
                        >
                          <div
                            className={cn(
                              "w-full overflow-hidden bg-[#EDE9DF]",
                              isOddLead ? "aspect-[4/5]" : "aspect-[3/4]",
                            )}
                          >
                            <img
                              src={item.url}
                              alt={item.alt || `Ảnh cưới ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover object-[50%_18%] transition duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div
                            className="mt-1.5 flex items-center justify-between text-[11px]"
                            style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
                          >
                            <span>#{String(idx + 1).padStart(2, "0")}</span>
                            <Expand className="h-3 w-3" aria-hidden="true" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 10. ALBUM QR (`orderOf("albumQr")`) */}
            {!isFree && !hiddenSections.has("albumQr") && (
              <section style={{ order: orderOf("albumQr") }} className="px-5 py-7 sm:px-6">
                <GuestAlbumQr
                  slug={effectiveWeddingSlug}
                  accentColor={LIPSTICK_RED}
                  textColor={INK_CHARCOAL}
                  mutedColor={MUTED_STONE}
                />
              </section>
            )}

            {/* FOOTER (`order: 999`) */}
            <footer
              style={{ order: 999 }}
              className="mt-4 border-t border-[#191817]/15 px-5 pt-7 pb-12 text-center sm:px-6"
            >
              <img
                src={`${ASSET_BASE}/editorial-barcode.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mx-auto h-9 w-auto object-contain opacity-90"
              />
              <p
                className="mt-3 text-lg font-normal break-words"
                style={{ fontFamily: TITLE_FONT, color: INK_CHARCOAL }}
              >
                {coupleDisplay}
              </p>
              <p
                className="mt-1 text-xs tracking-[0.14em]"
                style={{ fontFamily: MONO_FONT, color: MUTED_STONE }}
              >
                {dateParts.dotDate} · Trân trọng cảm ơn
              </p>
            </footer>
          </>
        )}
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
        tone="minred"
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

export default DauSonTrangLichTemplate;
