"use client";

import * as React from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Expand,
  MapPin,
} from "lucide-react";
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
  WEBKIT_3D_PRESERVE,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/hy-sac-son-vang";
const VELVET_DARK = "#4B0A11";
const ROYAL_CRIMSON = "#7A141E";
const LACQUER_RED = "#6E131B";
const IMPERIAL_GOLD = "#C5983E";
const BRIGHT_GOLD = "#FCE9B8";
const WARM_IVORY = "#FAF5E8";
const DEEP_INK = "#241412";
const WARM_BROWN = "#593E36";

// Lưu ý typography (AGENTS.md §9.2): Viaoda Libre là display single-weight -> luôn dùng font-normal + fontSynthesis: "none"
const DISPLAY_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const COUPLE_FONT = 'var(--font-pinyon-script), "Pinyon Script", cursive';
const SERIF_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_DRESS_COLORS = [
  "#7A141E",
  "#C5983E",
  "#FAF5E8",
  "#3D1E1E",
  "#E6D2B5",
] as const;

const SPARKLE_VECTORS: ReadonlyArray<{ dx: number; dy: number; size: number }> = [
  { dx: -112, dy: -84, size: 6 },
  { dx: -74, dy: -124, size: 5 },
  { dx: 76, dy: -120, size: 6 },
  { dx: 118, dy: -78, size: 5 },
  { dx: -120, dy: 64, size: 5 },
  { dx: -72, dy: 112, size: 6 },
  { dx: 74, dy: 114, size: 5 },
  { dx: 116, dy: 68, size: 6 },
];

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
  {
    year: "2022",
    title: "Mùa Xuân Gặp Gỡ",
    content:
      "Nhờ sự se duyên của hai bên gia đình trong dịp đầu xuân, hai đứa có buổi trò chuyện thân tình đầu tiên.",
  },
  {
    year: "2024",
    title: "Thương Nhau Từ Nếp Nhà",
    content:
      "Càng tìm hiểu càng trân trọng sự hiếu thảo, chân thành và nếp sống ấm áp của hai gia đình.",
  },
  {
    year: "2026",
    title: "Lễ Dạm Ngõ Ấm Cúng",
    content:
      "Trầu cau thắm đượm trong ngày hai họ chính thức nhận mặt, định ngày lành tháng tốt cho đôi trẻ.",
  },
  {
    year: "2027",
    title: "Song Hỷ Lâm Môn",
    content:
      "Kính mời quý quan khách, bà con họ hàng cùng đến dự lễ thành hôn và chung vui cùng hai họ.",
  },
];

const ROYAL_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "bg-transparent px-2 py-6 text-base",
  eyebrow: "text-[#C5983E]",
  heading: "text-[#7A141E] font-normal text-3xl",
  subtext: "text-[#593E36] text-base",
  card: "border border-[#C5983E]/65 bg-white/85",
  input:
    "border border-[#C5983E]/75 bg-white text-base text-[#241412] placeholder:text-[#593E36]/60 focus:border-[#7A141E] min-h-[50px]",
  primaryBtn:
    "bg-[#7A141E] text-[#FAF5E8] hover:bg-[#5E0F17] min-h-[52px] text-base font-semibold tracking-[0.06em]",
  outlineBtn:
    "border border-[#7A141E] text-[#7A141E] hover:bg-[#7A141E] hover:text-[#FAF5E8] min-h-[50px] text-base font-medium",
  alert: "border border-[#C5983E] bg-[#FFF8EA] text-[#241412] text-base",
  badge: "bg-[#7A141E] text-[#FAF5E8]",
  optionBg: "#FFFFFF",
  optionColor: "#241412",
};

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function GoldKnotDivider() {
  return (
    <div className="my-7 flex items-center justify-center">
      <img
        src={`${ASSET_BASE}/divider-traditional-gold.webp`}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="h-7 w-auto object-contain opacity-95"
      />
    </div>
  );
}

/**
 * Hero Thiếp Hồng Đôi Cỡ Lớn (chuẩn AAA cho người lớn tuổi).
 * Dùng chung cho lớp lót FLIP và Hero thật để bàn giao 0.0px nhảy khung.
 */
function ImperialHeroScroll({
  coverEyebrow,
  groomName,
  brideName,
  coupleDisplay,
  weekday,
  dotDate,
  timeText,
  lunarText,
  displayGuest,
  customHeroUrl,
  useHeading,
  highPriority,
}: {
  coverEyebrow: string;
  groomName: string;
  brideName: string;
  coupleDisplay: string;
  weekday: string;
  dotDate: string;
  timeText: string;
  lunarText: string;
  displayGuest: string;
  customHeroUrl: string | null;
  useHeading: boolean;
  highPriority: boolean;
}) {
  const namesMarkup = (
    <>
      <span
        className="block leading-[1.1] break-words"
        style={{ fontSize: "clamp(2.2rem, 9.2vw, 3.25rem)" }}
      >
        {groomName}
      </span>
      <span className="my-2 flex items-center justify-center gap-3">
        <span className="h-px w-8 bg-[#C5983E]/65" />
        <span
          className="text-2xl italic leading-none"
          style={{ fontFamily: SERIF_FONT, color: IMPERIAL_GOLD }}
        >
          &amp;
        </span>
        <span className="h-px w-8 bg-[#C5983E]/65" />
      </span>
      <span
        className="block leading-[1.1] break-words"
        style={{ fontSize: "clamp(2.2rem, 9.2vw, 3.25rem)" }}
      >
        {brideName}
      </span>
    </>
  );

  return (
    <div className="relative px-4 pt-7 pb-5 text-center sm:px-6">
      {/* Hồi văn vàng đồng 2 góc trên */}
      <img
        src={`${ASSET_BASE}/corner-ornament-gold.webp`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-2.5 h-9 w-9 object-contain opacity-90"
      />
      <img
        src={`${ASSET_BASE}/corner-ornament-gold.webp`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 h-9 w-9 -scale-x-100 object-contain opacity-90"
      />

      <img
        src={`${ASSET_BASE}/song-hy-gold-seal.webp`}
        alt=""
        aria-hidden="true"
        className="mx-auto h-14 w-14 object-contain"
      />

      <p
        className="mt-3 text-xs font-semibold tracking-[0.2em] uppercase"
        style={{ color: ROYAL_CRIMSON }}
      >
        {coverEyebrow}
      </p>

      {useHeading ? (
        <h1
          className="mt-4 px-2 font-normal leading-[1.25]"
          style={{
            fontFamily: COUPLE_FONT,
            fontSynthesis: "none",
            color: ROYAL_CRIMSON,
          }}
        >
          {namesMarkup}
        </h1>
      ) : (
        <p
          className="mt-4 px-2 font-normal leading-[1.25]"
          style={{
            fontFamily: COUPLE_FONT,
            fontSynthesis: "none",
            color: ROYAL_CRIMSON,
          }}
        >
          {namesMarkup}
        </p>
      )}

      {/* Khánh Đỏ Vàng Song Hành Ngày Dương – Ngày Âm nổi bật nhất trang */}
      <div
        className="mt-6 border border-[#C5983E] px-4 py-4 text-center shadow-[0_10px_24px_-12px_rgba(122,20,30,0.35)]"
        style={{ backgroundColor: ROYAL_CRIMSON }}
      >
        <p
          className="text-base font-semibold tracking-[0.06em] sm:text-lg"
          style={{ fontFamily: SERIF_FONT, color: WARM_IVORY }}
        >
          {weekday} · {dotDate} · {timeText}
        </p>
        <div
          aria-hidden="true"
          className="mx-auto my-2 h-px w-24"
          style={{ backgroundColor: "rgba(197, 152, 62, 0.65)" }}
        />
        <p
          className="text-base font-medium"
          style={{ color: BRIGHT_GOLD }}
        >
          Tức {lunarText}
        </p>
      </div>

      <p
        className="mt-5 text-base leading-relaxed break-words"
        style={{ color: DEEP_INK }}
      >
        <span style={{ color: WARM_BROWN }}>Trân trọng kính mời: </span>
        <span className="font-semibold">{displayGuest}</span>
      </p>

      {/* Ảnh cưới chỉ hiện khi khách tự tải ảnh trong Dashboard (Demo thuần Typography) */}
      {customHeroUrl && (
        <div className="mt-6 border-2 border-[#C5983E] bg-white p-1.5">
          <div className="aspect-[4/5] w-full overflow-hidden bg-[#F3E9D2]">
            <img
              src={customHeroUrl}
              alt={coupleDisplay}
              loading="eager"
              fetchPriority={highPriority ? "high" : undefined}
              className="h-full w-full object-cover object-[50%_18%]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 4 ô đếm ngược cỡ chữ lớn chuẩn đọc cho ông bà / cha mẹ (tách riêng tránh re-render RAF).
 */
function ImperialCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const units = [
    { label: "Ngày", val: countdown.days },
    { label: "Giờ", val: countdown.hours },
    { label: "Phút", val: countdown.minutes },
    { label: "Giây", val: countdown.seconds },
  ];

  return (
    <div className="mt-6 grid grid-cols-4 gap-2">
      {units.map((u) => (
        <div
          key={u.label}
          className="border border-[#C5983E]/65 bg-white/80 py-3 text-center"
        >
          <p
            className="text-3xl font-semibold tabular-nums leading-none"
            style={{ fontFamily: SERIF_FONT, color: ROYAL_CRIMSON }}
          >
            {String(u.val).padStart(2, "0")}
          </p>
          <p
            className="mt-1.5 text-xs font-semibold tracking-[0.06em]"
            style={{ color: WARM_BROWN }}
          >
            {u.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * Hồi ức Chuyện Chúng Mình cỡ chữ lớn 16-17px, hỗ trợ động 1..8+ mốc & nút chạm 48px.
 */
function HeritageStoryChronicle({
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
  const [idx, setIdx] = React.useState(0);
  const safeIdx = Math.min(idx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];

  const selectIndex = (next: number) => {
    const bounded = (next + milestones.length) % milestones.length;
    if (bounded === safeIdx) return;
    playInteractionSfx("book-page-turn", { muted: sfxMuted });
    setIdx(bounded);
  };

  return (
    <div className="text-center">
      {milestones.length > 1 && (
        <div
          className={cn(
            "mb-5",
            milestones.length <= 4
              ? "grid gap-1.5"
              : "flex flex-wrap justify-center gap-1.5",
          )}
          style={
            milestones.length <= 4
              ? {
                  gridTemplateColumns: `repeat(${milestones.length}, minmax(0, 1fr))`,
                }
              : undefined
          }
        >
          {milestones.map((item, i) => {
            const isActive = i === safeIdx;
            const label =
              item.year?.trim() || `Chặng ${String(i + 1).padStart(2, "0")}`;
            return (
              <button
                key={`${item.title}-${i}`}
                type="button"
                onClick={() => selectIndex(i)}
                className={cn(
                  "min-h-[46px] cursor-pointer truncate border px-2 text-[15px] font-medium transition focus:outline-none sm:px-3 sm:text-base",
                  isActive
                    ? "border-[#7A141E] bg-[#7A141E] text-[#FAF5E8]"
                    : "border-[#C5983E]/75 bg-white text-[#241412] hover:border-[#7A141E]",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="border border-[#C5983E]/60 bg-white/75 px-4 py-6 sm:px-6">
        <p
          className="text-sm font-semibold tracking-[0.12em] uppercase"
          style={{ color: IMPERIAL_GOLD }}
        >
          Chặng {String(safeIdx + 1).padStart(2, "0")} /{" "}
          {String(milestones.length).padStart(2, "0")}
          {current.year?.trim() ? ` · Năm ${current.year.trim()}` : ""}
        </p>

        <h3
          className="mt-2.5 text-3xl font-normal leading-snug break-words"
          style={{
            fontFamily: DISPLAY_FONT,
            fontSynthesis: "none",
            color: ROYAL_CRIMSON,
          }}
        >
          {current.title || "Ngày Chung Đôi"}
        </h3>

        {current.imageUrl?.trim() && (
          <div className="mx-auto mt-4 max-w-[340px] border border-[#C5983E]/65 bg-white p-1.5">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img
                src={current.imageUrl.trim()}
                alt={current.title || "Kỷ niệm"}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          </div>
        )}

        {current.content?.trim() && (
          <p
            className="mx-auto mt-3.5 max-w-[380px] text-base leading-[1.8] break-words sm:text-[17px]"
            style={{ color: DEEP_INK }}
          >
            {current.content}
          </p>
        )}

        {milestones.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => selectIndex(safeIdx - 1)}
              className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 border border-[#C5983E] bg-white px-5 text-base font-medium transition hover:bg-[#FAF5E8]"
              style={{ color: DEEP_INK }}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => selectIndex(safeIdx + 1)}
              className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 bg-[#7A141E] px-5 text-base font-medium text-[#FAF5E8] transition hover:bg-[#5E0F17]"
            >
              <span>Tiếp</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Hộp Sơn Mài Đỏ Khóa Ấn Song Hỷ căn giữa tuyệt đối 0px.
 */
function LacquerSongHyGiftBox({
  giftStage,
  isGiftOpening,
  onGiftClick,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[348px]">
      <button
        type="button"
        onClick={onGiftClick}
        aria-label="Mở hộp sơn mài mừng hỷ sự"
        className="group relative mx-auto block w-full cursor-pointer appearance-none border-2 border-[#C5983E] p-1 text-center shadow-[0_14px_30px_-12px_rgba(75,10,17,0.5)] transition hover:brightness-105 focus:outline-none"
        style={{ backgroundColor: LACQUER_RED }}
      >
        <div
          className="relative border border-[#C5983E]/55 px-5 pt-11 pb-6"
          style={{
            backgroundImage: `url(${ASSET_BASE}/bg-velvet-red.webp)`,
            backgroundSize: "cover",
          }}
        >
          {/* Nắp hộp sơn mài nhấc nhẹ khi mở */}
          <m.div
            animate={isGiftOpening ? { y: -7 } : { y: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-11 border-b border-[#C5983E]/70 bg-[#5E0F17]/90"
          />

          {/* Ấn Song Hỷ vàng kim căn giữa tuyệt đối 0px */}
          <m.div
            animate={
              isGiftOpening
                ? { scale: 1.08, rotate: 24 }
                : { scale: 1, rotate: 0 }
            }
            transition={{ duration: 0.32 }}
            className="pointer-events-none absolute top-4 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border border-[#FCE9B8]/70 bg-[#6E131B] p-1 shadow-[0_6px_16px_rgba(0,0,0,0.4)]"
          >
            <img
              src={`${ASSET_BASE}/song-hy-gold-seal.webp`}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </m.div>

          <h2
            className="mt-10 text-3xl font-normal"
            style={{
              fontFamily: DISPLAY_FONT,
              fontSynthesis: "none",
              color: BRIGHT_GOLD,
            }}
          >
            Mừng Hỷ Sự
          </h2>
          <p
            className="mt-2 text-base"
            style={{ color: WARM_IVORY }}
          >
            {giftStage === "open"
              ? "Đang mở thông tin mừng cưới..."
              : "Chạm ấn Song Hỷ để gửi lời chúc"}
          </p>
        </div>
      </button>
    </div>
  );
}

export function HySacSonVangTemplate({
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
    coverSfx: "crimson-brocade-trifold",
    finishMs: 1640,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("lacquer-red-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Nhà Hàng Tiệc Cưới Hoàng Gia",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr =
    targetEvent?.startsAt || data.date || "2027-04-24T17:30:00+07:00";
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

  const groomName = data.couple?.groomName?.trim() || "Thành Đạt";
  const brideName = data.couple?.brideName?.trim() || "Ngọc Mai";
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
    defaultYmd: { year: 2027, month: 3, day: 24 },
  });

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    const evLunar = formatLunarDateClean(ev.lunarDate) || lunarText;
    return {
      dayText: String(activeDayInView).padStart(2, "0"),
      monthText: calGrid.monthText,
      yearText: calGrid.yearText,
      lunarText: evLunar,
      title: ev.title || "Lễ Thành Hôn",
      time: parts.time || dateParts.time || "17:30",
    };
  }, [
    calActiveEvent,
    targetEvent,
    eventDateStr,
    lunarText,
    activeDayInView,
    calGrid.monthText,
    calGrid.yearText,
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
  const rawHeroUrl = data.photos?.heroUrl?.trim() || "";
  const customHeroUrl =
    rawHeroUrl && (mode !== "demo" || !rawHeroUrl.includes("/demo/"))
      ? rawHeroUrl
      : null;

  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);
  const brocadeLeftRef = React.useRef<HTMLDivElement | null>(null);
  const brocadeRightRef = React.useRef<HTMLDivElement | null>(null);
  const lightSlitCoreRef = React.useRef<HTMLDivElement | null>(null);
  const lightSlitHaloRef = React.useRef<HTMLDivElement | null>(null);
  const crimsonBeltLeftRef = React.useRef<HTMLDivElement | null>(null);
  const crimsonBeltRightRef = React.useRef<HTMLDivElement | null>(null);
  const shimmerSweepRef = React.useRef<HTMLImageElement | null>(null);
  const sparkleRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const coverSealGroupRef = React.useRef<HTMLDivElement | null>(null);
  const coverUpperTextRef = React.useRef<HTMLDivElement | null>(null);
  const coverLowerGroupRef = React.useRef<HTMLDivElement | null>(null);
  const coverSealBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const sealPulseRingRef = React.useRef<HTMLSpanElement | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const handleCrimsonOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [coverGone, isOpening, contained, handleOpenCover]);

  React.useEffect(() => {
    if (!isOpening) {
      coverStartedAtRef.current = null;
      return;
    }
    const bodyEl = scrollBodyRef.current;
    if (reduce) {
      if (bodyEl) bodyEl.style.transform = "none";
      return;
    }

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startedAt = coverStartedAtRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      const leftDoor = brocadeLeftRef.current;
      const rightDoor = brocadeRightRef.current;
      const slitCore = lightSlitCoreRef.current;
      const slitHalo = lightSlitHaloRef.current;
      const beltL = crimsonBeltLeftRef.current;
      const beltR = crimsonBeltRightRef.current;
      const shimmerEl = shimmerSweepRef.current;
      const sealGroupEl = coverSealGroupRef.current;
      const upperEl = coverUpperTextRef.current;
      const lowerEl = coverLowerGroupRef.current;
      const sealBtnEl = coverSealBtnRef.current;
      const pulseEl = sealPulseRingRef.current;

      // Pha 1 (0ms -> 380ms): Ấn Song Hỷ xoay +90° mở khóa, chữ bìa tan nhẹ & đai vàng rút sang 2 bên
      const sealU = clamp01(elapsed / 300);
      const sealEase = 1 - Math.pow(1 - sealU, 3);
      if (sealBtnEl) {
        const sealFade = 1 - clamp01((elapsed - 200) / 150);
        sealBtnEl.style.transform = `rotate(${(90 * sealEase).toFixed(2)}deg) scale(${(1 + 0.14 * sealEase).toFixed(3)})`;
        sealBtnEl.style.opacity = sealFade.toFixed(3);
      }
      if (pulseEl) {
        const pU = clamp01(elapsed / 380);
        const pEase = 1 - Math.pow(1 - pU, 2);
        pulseEl.style.transform = `scale(${(1 + 1.4 * pEase).toFixed(3)})`;
        pulseEl.style.opacity = ((1 - pU) * 0.85).toFixed(3);
      }
      const coverTextFade = 1 - clamp01((elapsed - 80) / 200);
      if (upperEl) upperEl.style.opacity = coverTextFade.toFixed(3);
      if (lowerEl) lowerEl.style.opacity = coverTextFade.toFixed(3);
      if (sealGroupEl && elapsed >= 360) {
        sealGroupEl.style.opacity = "0";
      }

      // Đai vàng tách đôi rút dứt khoát sang 2 bên (110ms -> 480ms)
      const beltU = clamp01((elapsed - 110) / 370);
      const beltEase = 1 - Math.pow(1 - beltU, 3);
      const beltFade = 1 - clamp01((elapsed - 310) / 180);
      if (beltL) {
        beltL.style.transform = `translate3d(-${(115 * beltEase).toFixed(2)}%, 0px, 10px)`;
        beltL.style.opacity = beltFade.toFixed(3);
      }
      if (beltR) {
        beltR.style.transform = `translate3d(${(115 * beltEase).toFixed(2)}%, 0px, 10px)`;
        beltR.style.opacity = beltFade.toFixed(3);
      }

      // Pha 2 (200ms -> 780ms): Khe sáng vàng kim xuất hiện từ tâm, lan dọc & bừng sáng từ từ trước khi cửa mở
      const slitGrowU = clamp01((elapsed - 200) / 520);
      const slitGrowEase =
        slitGrowU < 0.5
          ? 2 * slitGrowU * slitGrowU
          : 1 - Math.pow(-2 * slitGrowU + 2, 2) / 2;
      const slitPeakU = clamp01((elapsed - 440) / 320);
      const slitWidenU = clamp01((elapsed - 700) / 260);
      const slitFadeOut = 1 - clamp01((elapsed - 740) / 260);
      if (slitCore) {
        const sy = 0.06 + 0.94 * slitGrowEase;
        const sx = 0.35 + 0.9 * slitPeakU + 1.8 * slitWidenU;
        const op = Math.min(1, slitGrowEase * 1.15) * slitFadeOut;
        slitCore.style.transform = `translate3d(0px, 0px, 12px) scaleX(${sx.toFixed(3)}) scaleY(${sy.toFixed(3)})`;
        slitCore.style.opacity = op.toFixed(3);
      }
      if (slitHalo) {
        const sy = 0.14 + 0.86 * slitGrowEase;
        const sx = 0.4 + 0.95 * slitPeakU + 1.3 * slitWidenU;
        const op = slitGrowEase * 0.92 * slitFadeOut;
        slitHalo.style.transform = `translate3d(0px, 0px, 11px) scaleX(${sx.toFixed(3)}) scaleY(${sy.toFixed(3)})`;
        slitHalo.style.opacity = op.toFixed(3);
      }

      if (shimmerEl) {
        const shU = clamp01((elapsed - 180) / 560);
        const shift = -110 + 220 * shU;
        const shOpacity = Math.sin(shU * Math.PI) * 0.48;
        shimmerEl.style.transform = `translate3d(${shift.toFixed(1)}%, ${(shift * 0.45).toFixed(1)}%, 14px)`;
        shimmerEl.style.opacity = shOpacity.toFixed(3);
      }

      // Pha 3 (720ms -> 1560ms): Đôi cánh nhung son toàn khung mở 3D trực tiếp để lộ 1:1 trang thiếp thật
      const doorU = clamp01((elapsed - 720) / 840);
      const doorEase = 1 - Math.pow(1 - doorU, 3);
      const doorDeg = 104 * doorEase;
      const doorFade = 1 - clamp01((elapsed - 1220) / 340);
      if (leftDoor) {
        leftDoor.style.transform = `translate3d(0px, 0px, 8px) rotateY(-${doorDeg.toFixed(2)}deg)`;
        leftDoor.style.opacity = doorFade.toFixed(3);
      }
      if (rightDoor) {
        rightDoor.style.transform = `translate3d(0px, 0px, 8px) rotateY(${doorDeg.toFixed(2)}deg)`;
        rightDoor.style.opacity = doorFade.toFixed(3);
      }

      // Trang thiếp thật bên dưới tiến nhẹ từ scale(0.968) -> 1.0 (0px giật khung, 0 viền lồng nhau)
      if (bodyEl) {
        const bU = clamp01((elapsed - 720) / 760);
        const bEase = 1 - Math.pow(1 - bU, 3);
        if (bU >= 1) {
          bodyEl.style.transform = "none";
        } else {
          const s = 0.968 + 0.032 * bEase;
          bodyEl.style.transform = `scale(${s.toFixed(4)})`;
        }
      }

      const spU = clamp01((elapsed - 580) / 880);
      for (let i = 0; i < SPARKLE_VECTORS.length; i += 1) {
        const spEl = sparkleRefs.current[i];
        if (!spEl) continue;
        if (spU <= 0 || spU >= 1) {
          spEl.style.opacity = "0";
          continue;
        }
        const vec = SPARKLE_VECTORS[i];
        const spEase = 1 - Math.pow(1 - spU, 2);
        const arcLift = -22 * Math.sin(spU * Math.PI);
        const sx = vec.dx * spEase;
        const sy = vec.dy * spEase + arcLift;
        const sOp = Math.sin(spU * Math.PI) * 0.9;
        const sSc = 0.7 + 0.55 * Math.sin(spU * Math.PI);
        spEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 18px) scale(${sSc.toFixed(2)})`;
        spEl.style.opacity = sOp.toFixed(3);
      }

      if (elapsed < 1600) {
        rafId = requestAnimationFrame(tick);
      } else if (bodyEl) {
        bodyEl.style.transform = "none";
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce]);

  const familyCols = isBrideFirst
    ? [
        {
          label: "Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
        },
        {
          label: "Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
        },
      ]
    : [
        {
          label: "Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
        },
        {
          label: "Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
        },
      ];

  return (
    <div
      data-template-id="hy-sac-son-vang"
      className={cn(
        "relative w-full antialiased selection:bg-[#7A141E] selection:text-[#FAF5E8]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: WARM_IVORY,
        color: DEEP_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Nền giấy kem ngà ấm nhẹ nhàng */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-60"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-warm-cream.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Hỷ Sắc Son Vàng"}
          visible={coverGone}
          tone="sunset"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY ĐẦU: XOAY ẤN SONG HỶ -> KHE SÁNG TỪ TÂM -> CỬA NHUNG TOÀN KHUNG MỞ 1:1
          ============================================================ */}
      {!coverGone && (
        <m.div
          className={cn(
            "absolute inset-0 z-50 overflow-hidden select-none",
            isOpening && "pointer-events-none",
          )}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* HAI CÁNH GẤM NHUNG ĐỎ TOÀN KHUNG 3D BẢN LỀ NGOÀI (z-30) — mở trực tiếp ra trang thiếp thật */}
          <div
            aria-hidden={isOpening}
            className="pointer-events-none absolute inset-0 flex"
            style={{
              zIndex: 30,
              isolation: "isolate",
              perspective: "1500px",
              WebkitPerspective: "1500px",
              ...WEBKIT_3D_PRESERVE,
            }}
          >
            {/* Cánh Trái toàn chiều cao — liền mạch không đường kẻ giữa */}
            <div
              ref={brocadeLeftRef}
              className="relative -mr-[1px] h-full w-[calc(50%+1px)] origin-left overflow-hidden"
              style={{
                ...WEBKIT_BACKFACE_HIDDEN,
                willChange: "transform, opacity",
                backgroundColor: VELVET_DARK,
                backgroundImage: `url(${ASSET_BASE}/bg-velvet-red.webp)`,
                backgroundSize: "200% 100%",
                backgroundPosition: "left center",
                transform: "translate3d(0px, 0px, 8px)",
              }}
            >
              {/* Nửa trái khung viền vàng đôi căn giữa đồng bộ */}
              <div
                className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 border-y-2 border-l-2 border-r-0 border-[#C5983E]"
                style={{
                  width: "min(calc(100% - 18px), 174px)",
                  height: "min(calc(100% - 36px), 516px)",
                  backgroundColor: "rgba(94, 15, 23, 0.34)",
                }}
              >
                <div className="pointer-events-none absolute top-1.5 right-0 bottom-1.5 left-1.5 border border-r-0 border-[#C5983E]/55" />
                <img
                  src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-3 h-9 w-9 object-contain opacity-90"
                />
                <img
                  src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 h-9 w-9 -scale-y-100 object-contain opacity-90"
                />
              </div>
            </div>

            {/* Cánh Phải toàn chiều cao — liền mạch không đường kẻ giữa */}
            <div
              ref={brocadeRightRef}
              className="relative -ml-[1px] h-full w-[calc(50%+1px)] origin-right overflow-hidden"
              style={{
                ...WEBKIT_BACKFACE_HIDDEN,
                willChange: "transform, opacity",
                backgroundColor: VELVET_DARK,
                backgroundImage: `url(${ASSET_BASE}/bg-velvet-red.webp)`,
                backgroundSize: "200% 100%",
                backgroundPosition: "right center",
                transform: "translate3d(0px, 0px, 8px)",
              }}
            >
              {/* Nửa phải khung viền vàng đôi căn giữa đồng bộ */}
              <div
                className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 border-y-2 border-r-2 border-l-0 border-[#C5983E]"
                style={{
                  width: "min(calc(100% - 18px), 174px)",
                  height: "min(calc(100% - 36px), 516px)",
                  backgroundColor: "rgba(94, 15, 23, 0.34)",
                }}
              >
                <div className="pointer-events-none absolute top-1.5 right-1.5 bottom-1.5 left-0 border border-l-0 border-[#C5983E]/55" />
                <img
                  src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 h-9 w-9 -scale-x-100 object-contain opacity-90"
                />
                <img
                  src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-3 h-9 w-9 -scale-x-100 -scale-y-100 object-contain opacity-90"
                />
              </div>
            </div>
          </div>

          {/* KHE SÁNG VÀNG KIM BỪNG LÊN TỪ TÂM TRƯỚC KHI MỞ CỬA (z-35, ẩn hoàn toàn khi chưa bấm) */}
          {!reduce && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ zIndex: 35 }}
            >
              <div
                ref={lightSlitHaloRef}
                className="absolute inset-y-4 left-1/2 w-[124px] -ml-[62px] origin-center opacity-0"
                style={{
                  willChange: "transform, opacity",
                  background:
                    "radial-gradient(ellipse at 50% 50%, rgba(255,250,232,0.9) 0%, rgba(252,233,184,0.44) 34%, rgba(252,233,184,0) 72%)",
                }}
              />
              <div
                ref={lightSlitCoreRef}
                className="absolute inset-y-2 left-1/2 w-[4px] -ml-[2px] origin-center opacity-0 shadow-[0_0_24px_rgba(255,244,205,0.95)]"
                style={{
                  willChange: "transform, opacity",
                  background:
                    "linear-gradient(180deg, rgba(252,233,184,0) 2%, rgba(252,233,184,0.94) 18%, #FFFDF5 50%, rgba(252,233,184,0.94) 82%, rgba(252,233,184,0) 98%)",
                }}
              />
            </div>
          )}

          {/* ĐAI LỤA VÀNG ĐỒNG TÁCH ĐÔI NGANG GIỮA BÌA (z-34) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
            style={{
              zIndex: 34,
              width: "min(calc(100% - 36px), 348px)",
              height: "36px",
            }}
          >
            <div
              ref={crimsonBeltLeftRef}
              className="absolute top-0.5 left-0 h-8 w-[calc(50%+1px)] border-y border-[#FCE9B8]/70 shadow-sm"
              style={{
                willChange: "transform, opacity",
                background:
                  "linear-gradient(180deg, #DFC079 0%, #B8872E 52%, #E5CA87 100%)",
              }}
            />
            <div
              ref={crimsonBeltRightRef}
              className="absolute top-0.5 right-0 h-8 w-[calc(50%+1px)] border-y border-[#FCE9B8]/70 shadow-sm"
              style={{
                willChange: "transform, opacity",
                background:
                  "linear-gradient(180deg, #DFC079 0%, #B8872E 52%, #E5CA87 100%)",
              }}
            />
          </div>

          {/* DẢI KIM QUANG LƯỚT CHÉO & 8 HẠT BỤI VÀNG BAY TẢN (z-36..38) */}
          {!reduce && (
            <>
              <img
                ref={shimmerSweepRef}
                src={`${ASSET_BASE}/shimmer-light-overlay.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0"
                style={{
                  zIndex: 36,
                  willChange: "transform, opacity",
                  transform: "translate3d(-110%, -50%, 14px)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ zIndex: 38 }}
              >
                {SPARKLE_VECTORS.map((vec, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      sparkleRefs.current[i] = el;
                    }}
                    className="absolute rounded-full bg-[#FCE9B8] opacity-0 shadow-[0_0_8px_rgba(252,233,184,0.9)]"
                    style={{
                      width: `${vec.size}px`,
                      height: `${vec.size}px`,
                      willChange: "transform, opacity",
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {/* LỚP NỘI DUNG BÌA + ẤN SONG HỶ XOAY MỞ KHÓA Ở CHÍNH GIỮA (z-40) */}
          <div
            ref={coverSealGroupRef}
            onClick={handleCrimsonOpen}
            className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-between px-6 py-7 text-center touch-manipulation"
            style={{
              zIndex: 40,
              willChange: "opacity",
              width: "min(calc(100% - 36px), 348px)",
              height: "min(calc(100% - 36px), 516px)",
            }}
          >
            {/* Nửa trên: Eyebrow + Tên 3 hàng Viaoda Libre + Ngày */}
            <div
              ref={coverUpperTextRef}
              className="flex flex-1 flex-col items-center justify-center pb-2"
              style={{ willChange: "opacity" }}
            >
              <p
                className="text-[11px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: BRIGHT_GOLD }}
              >
                {coverEyebrow}
              </p>

              <h1
                className="mt-2.5 px-2 font-normal leading-[1.25]"
                style={{
                  fontFamily: COUPLE_FONT,
                  fontSynthesis: "none",
                  color: WARM_IVORY,
                }}
              >
                <span
                  className="block leading-[1.08] break-words"
                  style={{ fontSize: "clamp(1.65rem, 6.8vw, 2.18rem)" }}
                >
                  {groomName}
                </span>
                <span
                  className="my-0.5 block text-lg italic"
                  style={{ fontFamily: SERIF_FONT, color: BRIGHT_GOLD }}
                >
                  &amp;
                </span>
                <span
                  className="block leading-[1.08] break-words"
                  style={{ fontSize: "clamp(1.65rem, 6.8vw, 2.18rem)" }}
                >
                  {brideName}
                </span>
              </h1>

              <p
                className="mt-2 text-xs font-medium tracking-[0.2em]"
                style={{ fontFamily: SERIF_FONT, color: BRIGHT_GOLD }}
              >
                {dateParts.dotDate}
              </p>
            </div>

            {/* Tâm khóa: Ấn Song Hỷ vàng kim 0px lệch tâm + Vòng sóng hào quang */}
            <div className="relative my-1 flex shrink-0 items-center justify-center">
              {!reduce && (
                <span
                  ref={sealPulseRingRef}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-0 rounded-full border border-[#FCE9B8]/70",
                    !isOpening && "animate-ping opacity-25",
                  )}
                  style={{ willChange: "transform, opacity" }}
                />
              )}

              <button
                ref={coverSealBtnRef}
                type="button"
                data-cover-open="true"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCrimsonOpen();
                }}
                aria-label="Chạm ấn Song Hỷ để mở thiếp hồng"
                className="relative flex h-[86px] w-[86px] cursor-pointer items-center justify-center rounded-full border-2 border-[#E5CA87] p-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)] focus:outline-none"
                style={{
                  backgroundColor: LACQUER_RED,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/song-hy-gold-seal.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain"
                />
              </button>
            </div>

            {/* Nửa dưới: Kính mời + Nút chạm cỡ lớn 48px cho ông bà */}
            <div
              ref={coverLowerGroupRef}
              className="flex flex-1 flex-col items-center justify-center gap-3 pt-2"
              style={{ willChange: "opacity" }}
            >
              <p
                className="line-clamp-2 text-sm leading-snug break-words"
                style={{ color: WARM_IVORY }}
              >
                <span className="opacity-85">Kính mời: </span>
                <span className="font-semibold text-[#FCE9B8]">
                  {displayGuest}
                </span>
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCrimsonOpen();
                }}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center border border-[#E5CA87] bg-[#C5983E] px-6 text-sm font-semibold tracking-[0.14em] uppercase shadow-md transition hover:bg-[#DFC079] focus:outline-none"
                style={{ color: DEEP_INK }}
              >
                Chạm Mở Thiếp Hồng
              </button>
            </div>
          </div>
        </m.div>
      )}

      {/* ============================================================
          RUỘT THIỆP: 1 KHUNG THIẾP HỒNG ĐÔI LIÊN TỤC VIỀN VÀNG ĐỒNG (CHUẨN AAA)
          ============================================================ */}
      <div
        ref={scrollBodyRef}
        className="relative z-10 mx-auto max-w-[540px] origin-[50%_28%] px-2.5 py-3 sm:px-3 sm:py-5"
        style={{
          willChange: !coverGone ? "transform" : undefined,
          transform: !coverGone && !reduce ? "scale(0.968)" : undefined,
        }}
      >
        <div
          className="border-2 border-[#C5983E] p-1.5 shadow-[0_18px_40px_-20px_rgba(94,15,23,0.22)]"
          style={{ backgroundColor: WARM_IVORY }}
        >
          <div
            className="relative flex flex-col border border-[#C5983E]/55"
            style={{
              backgroundImage: `url(${ASSET_BASE}/bg-warm-cream.webp)`,
              backgroundRepeat: "repeat",
              backgroundSize: "420px auto",
            }}
          >
            {/* 1. HERO (`order: -1`) */}
            <section style={{ order: -1 }} className="pb-4">
              <ImperialHeroScroll
                coverEyebrow={coverEyebrow}
                groomName={groomName}
                brideName={brideName}
                coupleDisplay={coupleDisplay}
                weekday={dateParts.weekday}
                dotDate={dateParts.dotDate}
                timeText={dateParts.time || "17:30"}
                lunarText={lunarText}
                displayGuest={displayGuest}
                customHeroUrl={customHeroUrl}
                useHeading={coverGone}
                highPriority={coverGone}
              />

              <div className="px-4 sm:px-6">
                {data.quote?.trim() && (
                  <p
                    className="mx-auto mt-2 max-w-[400px] text-center text-[17px] italic leading-[1.8] break-words"
                    style={{ fontFamily: SERIF_FONT, color: DEEP_INK }}
                  >
                    “{data.quote.trim()}”
                  </p>
                )}

                <ImperialCountdown eventDateStr={eventDateStr} />

                <GoldKnotDivider />
              </div>
            </section>

            {/* CHỈ RENDER CÁC SECTION SAU KHI BÌA ĐÃ MỞ XONG */}
            {coverGone && (
              <>
                {/* 2. FAMILY: CÁO THỊ GIA TỘC CỠ LỚN (`orderOf("family")`) */}
                {!hiddenSections.has("family") && (
                  <section
                    style={{ order: orderOf("family") }}
                    className="px-4 py-4 sm:px-6"
                  >
                    <StandardReveal>
                      <div className="grid grid-cols-1 gap-6 text-center sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-[#C5983E]/55">
                        {familyCols.map((col, idx) => (
                          <div
                            key={col.label}
                            className={cn(
                              "min-w-0",
                              idx === 0 ? "sm:pr-4" : "sm:pl-4",
                            )}
                          >
                            <p
                              className="text-sm font-semibold tracking-[0.16em] uppercase"
                              style={{ color: IMPERIAL_GOLD }}
                            >
                              {col.label}
                            </p>

                            {col.parents.length > 0 && (
                              <div
                                className="mt-2.5 space-y-1 text-base leading-[1.7] sm:text-[17px]"
                                style={{ color: DEEP_INK }}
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
                                className="mt-3 text-sm font-medium tracking-[0.08em] uppercase"
                                style={{ color: WARM_BROWN }}
                              >
                                {col.title}
                              </p>
                            )}

                            <p
                              className={cn(
                                "text-[28px] font-normal leading-tight break-words",
                                col.title ? "mt-1" : "mt-3",
                              )}
                              style={{
                                fontFamily: DISPLAY_FONT,
                                fontSynthesis: "none",
                                color: ROYAL_CRIMSON,
                              }}
                            >
                              {col.name}
                            </p>
                          </div>
                        ))}
                      </div>

                      <GoldKnotDivider />
                    </StandardReveal>
                  </section>
                )}

                {/* 3. MAP & EVENTS + TIMELINE CHI TIẾT (`orderOf("map")`) */}
                {!hiddenSections.has("map") &&
                  (visibleEvents.length > 0 || timelineItems.length > 0) && (
                    <section
                      style={{ order: orderOf("map") }}
                      className="px-4 py-4 text-center sm:px-6"
                    >
                      <StandardReveal>
                        <h2
                          className="text-3xl font-normal"
                          style={{
                            fontFamily: DISPLAY_FONT,
                            fontSynthesis: "none",
                            color: ROYAL_CRIMSON,
                          }}
                        >
                          {data.ui?.eventsTitle?.trim() || "Lịch Trình Hôn Lễ"}
                        </h2>

                        {visibleEvents.length > 0 && (
                          <div className="mt-5 space-y-6">
                            {visibleEvents.map((ev, idx) => {
                              const evParts = formatWeddingDateParts(
                                ev.startsAt || eventDateStr,
                              );
                              const evLunar = formatLunarDateClean(ev.lunarDate);
                              const dirUrl = getEventDirectionsUrl(ev);
                              return (
                                <div
                                  key={ev.id || `${ev.title}-${idx}`}
                                  className="border border-[#C5983E]/65 bg-white/75 pb-5"
                                >
                                  <div
                                    className="px-4 py-3 text-center"
                                    style={{ backgroundColor: ROYAL_CRIMSON }}
                                  >
                                    <p
                                      className="text-base font-semibold tracking-[0.04em]"
                                      style={{ color: WARM_IVORY }}
                                    >
                                      {evParts.time || "17:30"} · {evParts.dotDate}
                                    </p>
                                    {evLunar && (
                                      <p
                                        className="mt-0.5 text-sm font-medium"
                                        style={{ color: BRIGHT_GOLD }}
                                      >
                                        Tức {evLunar}
                                      </p>
                                    )}
                                  </div>

                                  <div className="px-4 pt-4">
                                    <h3
                                      className="text-[26px] font-normal leading-snug break-words"
                                      style={{
                                        fontFamily: DISPLAY_FONT,
                                        fontSynthesis: "none",
                                        color: ROYAL_CRIMSON,
                                      }}
                                    >
                                      {ev.title}
                                    </h3>

                                    {ev.venueName && (
                                      <p
                                        className="mt-1.5 text-base font-semibold break-words sm:text-[17px]"
                                        style={{ color: DEEP_INK }}
                                      >
                                        {ev.venueName}
                                      </p>
                                    )}

                                    {ev.venueAddress && (
                                      <p
                                        className="mt-1 text-base leading-[1.7] break-words"
                                        style={{ color: WARM_BROWN }}
                                      >
                                        {ev.venueAddress}
                                      </p>
                                    )}

                                    {dirUrl && (
                                      <a
                                        href={dirUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 border-2 border-[#7A141E] bg-white px-5 text-base font-semibold text-[#7A141E] transition hover:bg-[#7A141E] hover:text-[#FAF5E8]"
                                      >
                                        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>Xem Bản Đồ Chỉ Đường</span>
                                      </a>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Khối Nghi Thức Trong Ngày (tự động hiện khi khách nhập data.timeline) */}
                        {timelineItems.length > 0 && (
                          <div className="mt-6 border border-[#C5983E]/60 bg-white/75 px-4 py-5 text-left">
                            <p
                              className="mb-4 text-center text-base font-semibold tracking-[0.12em] uppercase"
                              style={{ color: ROYAL_CRIMSON }}
                            >
                              Nghi Thức Trong Ngày
                            </p>
                            <div className="divide-y divide-[#C5983E]/30">
                              {timelineItems.map((item, i) => (
                                <div
                                  key={item.id || `${item.time}-${i}`}
                                  className="flex items-baseline gap-4 py-2.5 text-base"
                                >
                                  <span
                                    className="shrink-0 font-semibold tabular-nums"
                                    style={{
                                      fontFamily: SERIF_FONT,
                                      color: ROYAL_CRIMSON,
                                    }}
                                  >
                                    {item.time?.trim() || "--:--"}
                                  </span>
                                  <span
                                    className="min-w-0 flex-1 leading-relaxed break-words"
                                    style={{ color: DEEP_INK }}
                                  >
                                    {item.label?.trim()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <GoldKnotDivider />
                      </StandardReveal>
                    </section>
                  )}

                {/* 4. STORY: HỒI ỨC CHUYỆN CHÚNG MÌNH (`orderOf("story")`) */}
                {isStoryVisible && (
                  <section
                    style={{ order: orderOf("story") }}
                    className="px-4 py-4 sm:px-6"
                  >
                    <StandardReveal>
                      <h2
                        className="mb-5 text-center text-3xl font-normal"
                        style={{
                          fontFamily: DISPLAY_FONT,
                          fontSynthesis: "none",
                          color: ROYAL_CRIMSON,
                        }}
                      >
                        Chuyện Chúng Mình
                      </h2>
                      <HeritageStoryChronicle
                        milestones={storyMilestones}
                        sfxMuted={sfxMuted}
                      />
                      <GoldKnotDivider />
                    </StandardReveal>
                  </section>
                )}

                {/* 5. DRESSCODE: DẢI HUY CHƯƠNG TRÒN VIỀN KÉP (`orderOf("dresscode")`) */}
                {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
                  <section
                    style={{ order: orderOf("dresscode") }}
                    className="px-4 py-4 text-center sm:px-6"
                  >
                    <StandardReveal>
                      <h2
                        className="text-3xl font-normal"
                        style={{
                          fontFamily: DISPLAY_FONT,
                          fontSynthesis: "none",
                          color: ROYAL_CRIMSON,
                        }}
                      >
                        Trang Phục Dự Tiệc
                      </h2>

                      <div
                        className={cn(
                          "mt-5 flex items-center justify-center",
                          dressColors.length >= 6
                            ? "gap-1.5 sm:gap-3"
                            : "gap-2.5 sm:gap-3.5",
                        )}
                      >
                        {dressColors.map((hex, i) => (
                          <div
                            key={`${hex}-${i}`}
                            className="shrink-0 rounded-full border border-[#C5983E] p-[3px]"
                          >
                            <span
                              aria-label={hex}
                              className={cn(
                                "block rounded-full border border-[#241412]/15",
                                dressColors.length >= 6
                                  ? "h-9 w-9 sm:h-11 sm:w-11"
                                  : "h-10 w-10 sm:h-11 sm:w-11",
                              )}
                              style={{ backgroundColor: hex }}
                            />
                          </div>
                        ))}
                      </div>

                      <GoldKnotDivider />
                    </StandardReveal>
                  </section>
                )}

                {/* 6. CALENDAR: LỊCH ÂM – DƯƠNG SONG HÀNH (`orderOf("calendar")`) */}
                {!hiddenSections.has("calendar") && (
                  <section
                    style={{ order: orderOf("calendar") }}
                    className="px-4 py-4 text-center sm:px-6"
                  >
                    <StandardReveal>
                      <h2
                        className="text-3xl font-normal"
                        style={{
                          fontFamily: DISPLAY_FONT,
                          fontSynthesis: "none",
                          color: ROYAL_CRIMSON,
                        }}
                      >
                        Tháng {calGrid.monthText} Năm {calGrid.yearText}
                      </h2>

                      <CalendarMonthTabs
                        eventMonths={eventMonths}
                        activeMonthKey={activeMonthKey}
                        onSelectMonth={selectMonth}
                        activeClassName="border border-[#C5983E] bg-[#7A141E] text-[#FCE9B8]"
                        inactiveClassName="border border-[#C5983E]/55 bg-white/80 text-[#7A141E] hover:bg-[#FAF5E8]"
                        sfxMuted={sfxMuted}
                      />

                      <div className="mt-5 border border-[#C5983E]/65 bg-white/80 p-4">
                        <div className="grid grid-cols-7 gap-1 text-center">
                          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                            <div
                              key={d}
                              className="py-1.5 text-sm font-semibold"
                              style={{ color: ROYAL_CRIMSON }}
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
                                  className="flex h-11 items-center justify-center text-base font-medium"
                                  style={{ color: DEEP_INK }}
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
                                  playInteractionSfx("book-page-turn", {
                                    muted: sfxMuted,
                                  });
                                  setSelectedCalDay(dayNumCell);
                                }}
                                className={cn(
                                  "flex h-11 cursor-pointer items-center justify-center rounded-full border-2 border-[#C5983E] text-base font-bold transition focus:outline-none",
                                  isSelected && "scale-105 ring-2 ring-[#7A141E]/35",
                                )}
                                style={{
                                  backgroundColor: ROYAL_CRIMSON,
                                  color: BRIGHT_GOLD,
                                }}
                              >
                                {dayNumCell}
                              </button>
                            );
                          })}
                        </div>

                        {activeCalendarSummary && (
                          <div className="mt-4 border-t border-[#C5983E]/45 pt-3 text-base leading-relaxed">
                            <p className="font-semibold" style={{ color: ROYAL_CRIMSON }}>
                              Ngày {activeCalendarSummary.dayText}/
                              {activeCalendarSummary.monthText}/
                              {activeCalendarSummary.yearText} ·{" "}
                              {activeCalendarSummary.title} ({activeCalendarSummary.time})
                            </p>
                            <p className="mt-0.5 text-base" style={{ color: WARM_BROWN }}>
                              Âm lịch: {activeCalendarSummary.lunarText}
                            </p>
                          </div>
                        )}

                        <div className="mt-4">
                          <a
                            href={googleCalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 bg-[#7A141E] px-5 text-base font-semibold text-[#FAF5E8] transition hover:bg-[#5E0F17]"
                          >
                            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Lưu Vào Lịch Điện Thoại</span>
                          </a>
                        </div>
                      </div>

                      <GoldKnotDivider />
                    </StandardReveal>
                  </section>
                )}

                {/* 7. GIFT: HỘP SƠN MÀI ĐỎ KHÓA ẤN SONG HỶ (`orderOf("gift")`) */}
                {!hiddenSections.has("gift") && (
                  <section
                    style={{ order: orderOf("gift") }}
                    className="px-4 py-4 sm:px-6"
                  >
                    <StandardReveal>
                      <LacquerSongHyGiftBox
                        giftStage={giftStage}
                        isGiftOpening={isGiftOpening}
                        onGiftClick={handleGiftClick}
                      />
                      <GoldKnotDivider />
                    </StandardReveal>
                  </section>
                )}

                {/* 8. RSVP (`orderOf("rsvp")`) */}
                {!hiddenSections.has("rsvp") && (
                  <section
                    style={{ order: orderOf("rsvp") }}
                    className="px-3 py-4 sm:px-5"
                  >
                    <StandardReveal>
                      <TemplateRsvpSection
                        data={data}
                        mode={mode}
                        tone="sunset"
                        customTheme={ROYAL_RSVP_THEME}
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

                {/* 9. ALBUM: ẨN TRÊN DEMO, TỰ HIỆN NẾU KHÁCH BẬT & TẢI ẢNH (`orderOf("album")`) */}
                {!hiddenSections.has("album") && galleryItems.length > 0 && (
                  <section
                    data-section-key="album"
                    style={{ order: orderOf("album") }}
                    className="px-4 py-6 sm:px-6"
                  >
                    <StandardReveal>
                      <GoldKnotDivider />
                      <h2
                        className="mb-5 text-center text-3xl font-normal"
                        style={{
                          fontFamily: DISPLAY_FONT,
                          fontSynthesis: "none",
                          color: ROYAL_CRIMSON,
                        }}
                      >
                        {data.ui?.galleryTitle?.trim() || "Khoảnh Khắc Kỷ Niệm"}
                      </h2>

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
                                "group relative cursor-pointer border-2 border-[#C5983E] bg-white p-1.5 text-left",
                                isOddLead && "col-span-2",
                              )}
                            >
                              <div
                                className={cn(
                                  "w-full overflow-hidden bg-[#F3E9D2]",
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
                              <div className="mt-1.5 flex items-center justify-between text-xs text-[#593E36]">
                                <span>#{String(idx + 1).padStart(2, "0")}</span>
                                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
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
                  <section
                    style={{ order: orderOf("albumQr") }}
                    className="px-4 py-6 sm:px-6"
                  >
                    <GuestAlbumQr
                      slug={effectiveWeddingSlug}
                      accentColor={ROYAL_CRIMSON}
                      textColor={DEEP_INK}
                      mutedColor={WARM_BROWN}
                    />
                  </section>
                )}

                {/* FOOTER ĐÁY KHUNG THIẾP ĐÔI (`order: 999`) */}
                <footer
                  style={{ order: 999 }}
                  className="relative px-4 pt-6 pb-12 text-center sm:px-6"
                >
                  <img
                    src={`${ASSET_BASE}/divider-traditional-gold.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="mx-auto h-7 w-auto object-contain opacity-95"
                  />
                  <p
                    className="mt-4 text-3xl font-normal break-words"
                    style={{
                      fontFamily: DISPLAY_FONT,
                      fontSynthesis: "none",
                      color: ROYAL_CRIMSON,
                    }}
                  >
                    {coupleDisplay}
                  </p>
                  <p
                    className="mt-1.5 text-base"
                    style={{ color: WARM_BROWN }}
                  >
                    {dateParts.dotDate} · Trân trọng cảm ơn
                  </p>

                  {/* Hồi văn vàng đồng 2 góc dưới hoàn thiện 1 tờ thiếp liên tục */}
                  <img
                    src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute bottom-2.5 left-2.5 h-9 w-9 -scale-y-100 object-contain opacity-90"
                  />
                  <img
                    src={`${ASSET_BASE}/corner-ornament-gold.webp`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute right-2.5 bottom-2.5 h-9 w-9 -scale-x-100 -scale-y-100 object-contain opacity-90"
                  />
                </footer>
              </>
            )}
          </div>
        </div>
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
        tone="red"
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

export default HySacSonVangTemplate;
