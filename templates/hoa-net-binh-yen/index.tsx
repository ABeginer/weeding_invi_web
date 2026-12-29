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
  WEBKIT_3D_PRESERVE,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/hoa-net-binh-yen";
const COTTON_BG = "#FAF9F6";
const VELLUM_BACKDROP = "#EFECE4";
const SOFT_PARCHMENT = "#F2EFE8";
const OLIVE_INK = "#2A3026";
const MOSS_MUTED = "#636B5D";
const CHAMPAGNE_GOLD = "#C2B08F";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_DRESS_COLORS = [
  "#FAF9F6",
  "#D6D1C4",
  "#8A947E",
  "#4A5243",
  "#C5B49A",
] as const;

const LINE_ICONS = [
  `${ASSET_BASE}/icon-line-welcome.webp`,
  `${ASSET_BASE}/icon-line-ring.webp`,
  `${ASSET_BASE}/icon-line-party.webp`,
] as const;

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
    {
      year: "2020",
      title: "Nét Chì Đầu Tiên",
      content:
        "Hai người bạn chung sở thích hội họa gặp nhau bên giá vẽ và những trang giấy mỹ thuật còn thơm mùi gỗ.",
    },
    {
      year: "2023",
      title: "Bình Yên Mỗi Ngày",
      content:
        "Không ồn ào phô trương, tình yêu lớn lên nhẹ nhàng như từng nét mực mảnh nối liền thành hình.",
    },
    {
      year: "2025",
      title: "Bức Chân Dung Trọn Vẹn",
      content:
        "Chiếc nhẫn giản đơn lồng vào tay trong căn phòng tràn ngập nắng sớm và hương trà nhài dịu nhẹ.",
    },
    {
      year: "2027",
      title: "Họa Nét Trăm Năm",
      content:
        "Rất hân hạnh được đón tiếp bạn đến chung vui trong ngày khởi đầu an yên của hai gia đình.",
    },
  ];

const MONOLINE_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border-y border-[#C2B08F]/45 bg-transparent px-4 py-8 sm:px-5",
  eyebrow: "text-[#636B5D]",
  heading: "text-[#2A3026] font-light italic",
  subtext: "text-[#636B5D]",
  card: "border border-[#C2B08F]/45 bg-[#FAF9F6]/90",
  input:
    "border border-[#C2B08F]/55 bg-white/85 text-[#2A3026] placeholder:text-[#636B5D]/60 focus:border-[#2A3026]",
  primaryBtn:
    "bg-[#2A3026] text-[#FAF9F6] hover:bg-[#434B3F] tracking-[0.18em] uppercase text-xs font-medium",
  outlineBtn:
    "border border-[#2A3026] text-[#2A3026] hover:bg-[#2A3026] hover:text-[#FAF9F6]",
  alert: "border border-[#C2B08F]/55 bg-[#F2EFE8] text-[#2A3026]",
  badge: "bg-[#2A3026] text-[#FAF9F6]",
  optionBg: "#FFFFFF",
  optionColor: "#2A3026",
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

function toRomanNumeral(num: number): string {
  const table: Array<[number, string]> = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = Math.max(1, num);
  let out = "";
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function getGivenInitial(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1] ?? "";
  const chars = Array.from(lastWord);
  return (chars[0] || "H").toUpperCase();
}

function ChampagneHairline() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto my-2 h-px w-20"
      style={{ backgroundColor: "rgba(194, 176, 143, 0.5)" }}
    />
  );
}

/**
 * Hero Kinfolk Fine-Art dùng chung cho trang lót FLIP (lúc bìa Vellum mở) và Hero thật.
 * Hỗ trợ `sketchRef` để chạy hiệu ứng vẽ nét dần `clip-path` khi hai cánh giấy can hé mở.
 */
function KinfolkHeroAtelier({
  coverEyebrow,
  groomName,
  brideName,
  coupleDisplay,
  weekday,
  dotDate,
  lunarText,
  displayGuest,
  customHeroUrl,
  useHeading,
  highPriority,
  sketchRef,
}: {
  coverEyebrow: string;
  groomName: string;
  brideName: string;
  coupleDisplay: string;
  weekday: string;
  dotDate: string;
  lunarText: string;
  displayGuest: string;
  customHeroUrl: string | null;
  useHeading: boolean;
  highPriority: boolean;
  sketchRef?: React.RefObject<HTMLImageElement | null>;
}) {
  const nameBlock = (
    <>
      <span
        className="block font-light leading-[1.06] break-words not-italic"
        style={{ fontSize: "clamp(2.25rem, 9.4vw, 3.45rem)" }}
      >
        {groomName}
      </span>

      <span className="relative my-2 inline-flex h-11 w-11 items-center justify-center">
        <img
          src={`${ASSET_BASE}/circle-handdrawn.webp`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-85"
        />
        <span
          className="relative text-xl font-light italic leading-none"
          style={{ color: MOSS_MUTED }}
        >
          &amp;
        </span>
      </span>

      <span
        className="block font-light leading-[1.06] break-words italic"
        style={{ fontSize: "clamp(2.25rem, 9.4vw, 3.45rem)" }}
      >
        {brideName}
      </span>
    </>
  );

  return (
    <div className="px-6 pt-8 pb-4 text-center">
      <img
        src={`${ASSET_BASE}/botanical-branch-top.webp`}
        alt=""
        aria-hidden="true"
        className="mx-auto h-14 w-auto object-contain opacity-90"
      />

      <p
        className="mt-4 text-[10.5px] font-medium tracking-[0.26em] uppercase"
        style={{ color: MOSS_MUTED }}
      >
        {coverEyebrow}
      </p>

      {useHeading ? (
        <h1
          className="mt-4 px-2 font-normal leading-[1.25]"
          style={{
            fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
            color: OLIVE_INK,
            fontSynthesis: "none",
          }}
        >
          {nameBlock}
        </h1>
      ) : (
        <p
          className="mt-4 px-2 font-normal leading-[1.25]"
          style={{
            fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
            color: OLIVE_INK,
            fontSynthesis: "none",
          }}
        >
          {nameBlock}
        </p>
      )}

      {/* Bức phác thảo cô dâu chú rể (hoặc ảnh cưới khách tự tải trong Dashboard) */}
      <div className="mx-auto mt-6 max-w-[258px]">
        {customHeroUrl ? (
          <div className="border border-[#C2B08F]/55 p-2">
            <div className="aspect-[3/4] w-full overflow-hidden bg-[#F2EFE8]">
              <img
                src={customHeroUrl}
                alt={coupleDisplay}
                loading="eager"
                fetchPriority={highPriority ? "high" : undefined}
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          </div>
        ) : (
          <img
            ref={sketchRef}
            src={`${ASSET_BASE}/lineart-couple-hero.webp`}
            alt={coupleDisplay}
            loading="eager"
            fetchPriority={highPriority ? "high" : undefined}
            className="mx-auto w-full translate-x-[10.5%] object-contain opacity-90"
            style={
              sketchRef
                ? {
                  willChange: "clip-path",
                  clipPath: "inset(0px 0px 100% 0px)",
                  WebkitClipPath: "inset(0px 0px 100% 0px)",
                }
                : undefined
            }
          />
        )}
      </div>

      <p
        className="mt-6 text-xl font-normal italic"
        style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
      >
        {weekday}, {dotDate}
      </p>
      <p
        className="mt-1 text-xs font-light tracking-[0.08em]"
        style={{ color: MOSS_MUTED }}
      >
        {lunarText}
      </p>

      <ChampagneHairline />

      <p
        className="mt-2 text-xs font-light leading-relaxed break-words"
        style={{ color: MOSS_MUTED }}
      >
        Trân trọng kính mời ·{" "}
        <span className="font-normal" style={{ color: OLIVE_INK }}>
          {displayGuest}
        </span>
      </p>
    </div>
  );
}

/**
 * Đếm ngược 1 dòng thơ mộng không đóng hộp, tách riêng để 1s tick không re-render RAF của cha.
 */
function KinfolkCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const units = [
    { val: countdown.days, label: "ngày" },
    { val: countdown.hours, label: "giờ" },
    { val: countdown.minutes, label: "phút" },
    { val: countdown.seconds, label: "giây" },
  ];

  return (
    <div
      className="mt-7 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-2 border-y py-4 text-center"
      style={{ borderColor: "rgba(194, 176, 143, 0.48)" }}
    >
      {units.map((u, idx) => (
        <React.Fragment key={u.label}>
          {idx > 0 && (
            <span
              aria-hidden="true"
              className="text-base font-light"
              style={{ color: CHAMPAGNE_GOLD }}
            >
              ·
            </span>
          )}
          <span className="inline-flex items-baseline gap-1">
            <span
              className="text-[26px] font-light italic tabular-nums leading-none sm:text-3xl"
              style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
            >
              {String(u.val).padStart(2, "0")}
            </span>
            <span
              className="text-[10px] font-normal tracking-[0.16em] uppercase"
              style={{ color: MOSS_MUTED }}
            >
              {u.label}
            </span>
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

/**
 * Sổ phác thảo đánh số La Mã với chấm tròn tối giản (hỗ trợ động 1..8+ mốc).
 */
function BotanicalSketchbookStory({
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
    <div
      className="border-y py-8 text-center"
      style={{ borderColor: "rgba(194, 176, 143, 0.45)" }}
    >
      {/* Hàng chấm tròn chỉ mục với vùng chạm 44px chuẩn WCAG */}
      {milestones.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center justify-center gap-0.5">
          {milestones.map((item, i) => {
            const isActive = i === safeIdx;
            return (
              <button
                key={`${item.title}-${i}`}
                type="button"
                aria-label={`Xem trang ${i + 1}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => selectIndex(i)}
                className="flex min-h-[44px] min-w-[44px] cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
              >
                <span
                  className={cn(
                    "block rounded-full transition-all",
                    isActive
                      ? "h-3 w-3 ring-1 ring-[#C2B08F] ring-offset-2 ring-offset-[#FAF9F6]"
                      : "h-1.5 w-1.5 opacity-45 hover:opacity-80",
                  )}
                  style={{
                    backgroundColor: isActive ? OLIVE_INK : CHAMPAGNE_GOLD,
                  }}
                />
              </button>
            );
          })}
        </div>
      )}

      <p
        className="text-xs tracking-[0.22em] uppercase"
        style={{ fontFamily: TITLE_FONT, color: MOSS_MUTED }}
      >
        Trang {toRomanNumeral(safeIdx + 1)} / {toRomanNumeral(milestones.length)}
        {current.year?.trim() ? ` · ${current.year.trim()}` : ""}
      </p>

      <h3
        className="mt-3 text-[28px] font-light italic leading-snug break-words"
        style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
      >
        {current.title || "Trang Nhớ Bình Yên"}
      </h3>

      {current.imageUrl?.trim() && (
        <div className="mx-auto mt-5 max-w-[340px] border border-[#C2B08F]/45 p-2">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2EFE8]">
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
          className="mx-auto mt-4 max-w-[360px] text-sm font-light leading-[1.9] break-words"
          style={{ color: MOSS_MUTED }}
        >
          {current.content}
        </p>
      )}

      {milestones.length > 1 && (
        <div className="mt-6 flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={() => selectIndex(safeIdx - 1)}
            className="inline-flex min-h-[44px] cursor-pointer appearance-none items-center gap-1.5 border-0 bg-transparent px-2 text-xs font-medium tracking-[0.14em] uppercase transition hover:opacity-65"
            style={{ color: OLIVE_INK }}
          >
            <span>← Trang trước</span>
          </button>
          <button
            type="button"
            onClick={() => selectIndex(safeIdx + 1)}
            className="inline-flex min-h-[44px] cursor-pointer appearance-none items-center gap-1.5 border-0 border-b border-[#C2B08F] bg-transparent px-2 text-xs font-medium tracking-[0.14em] uppercase transition hover:opacity-65"
            style={{ color: OLIVE_INK }}
          >
            <span>Trang sau →</span>
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Phong Thư Giấy Can Khóa Sáp Ngọc Trai căn giữa tuyệt đối 0px.
 */
function VellumGiftEnvelope({
  giftStage,
  isGiftOpening,
  onGiftClick,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[340px]">
      <button
        type="button"
        onClick={onGiftClick}
        aria-label="Mở phong thư mừng hỷ sự"
        className="group relative mx-auto block w-full cursor-pointer appearance-none border border-[#C2B08F]/55 px-6 py-7 text-center transition hover:border-[#2A3026]/45 focus:outline-none"
        style={{
          backgroundColor: SOFT_PARCHMENT,
          backgroundImage: `url(${ASSET_BASE}/bg-fineart-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "360px auto",
        }}
      >
        {/* Nắp tam giác nét chỉ champagne 0.9px + Dấu sáp ngọc trai căn giữa 0px */}
        <div className="relative h-24 w-full border border-[#C2B08F]/35 bg-[#FAF9F6]/75">
          <svg
            viewBox="0 0 300 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polyline
              points="0,0 150,74 300,0"
              fill="none"
              stroke="#C2B08F"
              strokeWidth="0.9"
            />
          </svg>

          <m.div
            animate={isGiftOpening ? { scale: 1.12 } : { scale: 1 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-none absolute top-[62%] left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <img
              src={`${ASSET_BASE}/wax-seal-pearl.webp`}
              alt=""
              aria-hidden="true"
              className="h-14 w-14 object-contain drop-shadow-sm transition group-hover:scale-105"
            />
          </m.div>
        </div>

        <h2
          className="mt-7 text-2xl font-light italic"
          style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
        >
          Mừng Hỷ Sự
        </h2>
        <p
          className="mt-1.5 text-xs font-light tracking-[0.04em]"
          style={{ color: MOSS_MUTED }}
        >
          {giftStage === "open"
            ? "Đang mở thông tin mừng cưới..."
            : "Chạm dấu sáp để gửi lời chúc"}
        </p>
      </button>
    </div>
  );
}

export function HoaNetBinhYenTemplate({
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
    coverSfx: "vellum-sketch-reveal",
    finishMs: 2100,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("vellum-envelope-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Vườn Hoa Thảo Điền",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr =
    targetEvent?.startsAt || data.date || "2027-07-10T10:30:00+07:00";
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

  const groomName = data.couple?.groomName?.trim() || "Nhật Huy";
  const brideName = data.couple?.brideName?.trim() || "An Nhiên";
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
    defaultYmd: { year: 2027, month: 6, day: 10 },
  });

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    return {
      dayText: String(activeDayInView).padStart(2, "0"),
      monthText: calGrid.monthText,
      title: ev.title || "Lễ Thành Hôn",
      time: parts.time || dateParts.time || "10:30",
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
  const rawHeroUrl = data.photos?.heroUrl?.trim() || "";
  const customHeroUrl =
    rawHeroUrl && (mode !== "demo" || !rawHeroUrl.includes("/demo/"))
      ? rawHeroUrl
      : null;

  const heroMeasureRef = React.useRef<HTMLDivElement | null>(null);
  const heroTailRef = React.useRef<HTMLDivElement | null>(null);
  const vellumStageRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const vellumLeftRef = React.useRef<HTMLDivElement | null>(null);
  const vellumRightRef = React.useRef<HTMLDivElement | null>(null);
  const coverSealOverlayRef = React.useRef<HTMLDivElement | null>(null);
  const flyingCardRef = React.useRef<HTMLDivElement | null>(null);
  const flyingFrameRef = React.useRef<HTMLDivElement | null>(null);
  const flyingSketchRef = React.useRef<HTMLImageElement | null>(null);
  const flipGeomRef = React.useRef<FlipGeom | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const measureFlipGeom = React.useCallback((): FlipGeom | null => {
    const stageEl = vellumStageRef.current;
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
      // Pre-mount sẵn trang lót ở opacity 1 ngay sau hai cánh giấy can để 0% flash lúc mở
      const cEl = flyingCardRef.current;
      if (cEl) {
        cEl.style.width = `${g.targetW}px`;
        cEl.style.transform = `translate3d(${g.fromX}px, ${g.fromY}px, 0) scale(${g.fromScale})`;
        const cardH = cEl.offsetHeight || g.targetH;
        const maxLocalH = (g.stageH - 6 - g.fromY) / Math.max(0.25, g.fromScale);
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
    if (ro && vellumStageRef.current) ro.observe(vellumStageRef.current);
    if (ro && heroMeasureRef.current) ro.observe(heroMeasureRef.current);
    if (ro && flyingCardRef.current) ro.observe(flyingCardRef.current);
    window.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [coverGone, isOpening, measureFlipGeom]);

  const handleVellumOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    const g = measureFlipGeom();
    if (g) flipGeomRef.current = g;
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [coverGone, isOpening, contained, measureFlipGeom, handleOpenCover]);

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

      // Đồng bộ lại đích (toX, toY) trong 180ms đầu sau khi TemplateDemoViewer ổn định chiều cao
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
      const leftEl = vellumLeftRef.current;
      const rightEl = vellumRightRef.current;
      const sealOverlayEl = coverSealOverlayRef.current;
      const sketchEl = flyingSketchRef.current;

      // 1. Lớp chữ & dấu sáp ngọc trai trên bìa nhấc nhẹ rồi tan (0ms -> 260ms)
      if (sealOverlayEl) {
        const su = clamp01(elapsed / 260);
        const sEase = su * (2 - su);
        sealOverlayEl.style.transform = `scale(${(1 + 0.06 * sEase).toFixed(3)})`;
        sealOverlayEl.style.opacity = (1 - sEase).toFixed(3);
      }

      // 2. Hai cánh giấy can xoay 3D bản lề ngoài trên +Z tránh giao cắt WebKit (120ms -> 1040ms)
      const doorU = clamp01((elapsed - 120) / 920);
      const doorEase = 1 - Math.pow(1 - doorU, 3);
      const doorDeg = 104 * doorEase;
      const doorFade = 1 - clamp01((elapsed - 760) / 280);
      if (leftEl) {
        leftEl.style.transform = `translate3d(0px, 0px, 8px) rotateY(-${doorDeg.toFixed(2)}deg)`;
        leftEl.style.opacity = doorFade.toFixed(3);
      }
      if (rightEl) {
        rightEl.style.transform = `translate3d(0px, 0px, 8px) rotateY(${doorDeg.toFixed(2)}deg)`;
        rightEl.style.opacity = doorFade.toFixed(3);
      }

      // 3. Bức phác thảo bên dưới chạy hiệu ứng vẽ nét dần từ trên xuống (280ms -> 1180ms)
      if (sketchEl) {
        const skU = clamp01((elapsed - 280) / 900);
        const skEase = skU < 0.5 ? 2 * skU * skU : 1 - Math.pow(-2 * skU + 2, 2) / 2;
        const cutPct = Math.max(0, 100 * (1 - skEase));
        const skClip =
          cutPct > 0.2 ? `inset(0px 0px ${cutPct.toFixed(1)}% 0px)` : "none";
        sketchEl.style.clipPath = skClip;
        (
          sketchEl.style as CSSStyleDeclaration & { webkitClipPath?: string }
        ).webkitClipPath = skClip;
      }

      // 4. Trang lót giữ 100% nền #FAF9F6 đặc, FLIP mượt C¹ khớp 1:1 Hero thật (440ms -> 1560ms)
      const u = clamp01((elapsed - 440) / 1120);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const x = geom.fromX + (geom.toX - geom.fromX) * p;
        const y = geom.fromY + (geom.toY - geom.fromY) * p;
        const s = geom.fromScale + (1 - geom.fromScale) * p;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

        const stageBottom = geom.stageH - 6;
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

        const handedOff = elapsed >= 1780;
        cEl.style.opacity = handedOff ? "0" : "1";

        if (heroMeasureRef.current) {
          heroMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        if (frameEl) {
          // Chỉ hạ viền & bóng ngoài, giữ nguyên nền giấy đặc 100% để tránh bóng xám mờ
          const shellU = clamp01((elapsed - 880) / 600);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(194, 176, 143, ${(0.5 * shellAlpha).toFixed(3)})`;
          frameEl.style.boxShadow = `0 22px 46px rgba(42, 48, 38, ${(0.12 * shellAlpha).toFixed(3)})`;
        }
      }

      // 5. Bàn backdrop #EFECE4 hòa tan mượt sang nền giấy #FAF9F6 (980ms -> 1680ms)
      if (backdropEl) {
        const bgU = clamp01((elapsed - 980) / 700);
        const bgAlpha = 1 - bgU * (2 - bgU);
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 6. Quote + Đếm ngược 1 dòng hiện dịu nhẹ (1580ms -> 1980ms)
      if (heroTailRef.current) {
        const tu = clamp01((elapsed - 1580) / 400);
        heroTailRef.current.style.opacity = (tu * (2 - tu)).toFixed(3);
      }

      if (elapsed < 2080) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce, measureFlipGeom]);

  const monogramText = `${getGivenInitial(groomName)} & ${getGivenInitial(brideName)}`;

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
      data-template-id="hoa-net-binh-yen"
      className={cn(
        "relative w-full antialiased selection:bg-[#2A3026] selection:text-[#FAF9F6]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: COTTON_BG,
        color: OLIVE_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Vân giấy mỹ thuật fine-art */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-55"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-fineart-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Họa Nét Bình Yên"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY ĐẦU: HAI CÁNH GIẤY CAN VELLUM 3D + DẤU SÁP NGỌC TRAI
          ============================================================ */}
      {!coverGone && (
        <m.div
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-5 select-none",
            isOpening && "pointer-events-none",
          )}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* Bàn backdrop #EFECE4 tách riêng để hòa tan mượt về #FAF9F6 */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: VELLUM_BACKDROP,
              backgroundImage: `url(${ASSET_BASE}/bg-fineart-paper.webp)`,
              backgroundRepeat: "repeat",
              backgroundSize: "420px auto",
            }}
          />

          {/* Stage thiệp Vellum (KHÔNG đặt border/shadow cố định ở đây) */}
          <div
            ref={vellumStageRef}
            className={cn(
              "relative z-10 h-[496px] w-full max-w-[336px]",
              !isOpening && "overflow-hidden",
            )}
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
                  className="border border-[#C2B08F]/50 pb-6"
                  style={{
                    backgroundColor: COTTON_BG,
                    backgroundImage: `url(${ASSET_BASE}/bg-fineart-paper.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 22px 46px rgba(42, 48, 38, 0.12)",
                  }}
                >
                  <KinfolkHeroAtelier
                    coverEyebrow={coverEyebrow}
                    groomName={groomName}
                    brideName={brideName}
                    coupleDisplay={coupleDisplay}
                    weekday={dateParts.weekday}
                    dotDate={dateParts.dotDate}
                    lunarText={lunarText}
                    displayGuest={displayGuest}
                    customHeroUrl={customHeroUrl}
                    useHeading={false}
                    highPriority={false}
                    sketchRef={flyingSketchRef}
                  />
                </div>
              </div>
            )}

            {/* HAI CÁNH GIẤY CAN 3D BẢN LỀ NGOÀI (z-30): nền giấy can mờ mịn che sạch chữ đúp */}
            <div
              aria-hidden={isOpening}
              className="pointer-events-none absolute inset-0 flex"
              style={{
                zIndex: 30,
                isolation: "isolate",
                perspective: "1400px",
                WebkitPerspective: "1400px",
                ...WEBKIT_3D_PRESERVE,
              }}
            >
              <div
                ref={vellumLeftRef}
                className="relative -mr-[0.5px] h-full w-[calc(50%+0.5px)] origin-left overflow-hidden border-y border-l border-r border-[#C2B08F]/65 shadow-[inset_-6px_0_18px_rgba(42,48,38,0.06)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundColor: "#F6F3EB",
                  transform: "translate3d(0px, 0px, 6px)",
                }}
              >
                <img
                  src={`${ASSET_BASE}/vellum-door-left.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover opacity-55"
                />
              </div>

              <div
                ref={vellumRightRef}
                className="relative -ml-[0.5px] h-full w-[calc(50%+0.5px)] origin-right overflow-hidden border-y border-r border-[#C2B08F]/65 shadow-[inset_6px_0_18px_rgba(42,48,38,0.06)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundColor: "#F6F3EB",
                  transform: "translate3d(0px, 0px, 6px)",
                }}
              >
                <img
                  src={`${ASSET_BASE}/vellum-door-right.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover opacity-55"
                />
              </div>
            </div>

            {/* LỚP CHỮ & CON DẤU SÁP NGỌC TRAI (z-35): không dùng nút hộp SaaS */}
            <div
              ref={coverSealOverlayRef}
              onClick={handleVellumOpen}
              className="absolute inset-0 flex cursor-pointer flex-col items-center justify-between px-6 py-8 text-center touch-manipulation"
              style={{ zIndex: 35, willChange: "transform, opacity" }}
            >
              <div className="flex flex-col items-center">
                <img
                  src={`${ASSET_BASE}/botanical-branch-top.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-11 w-auto object-contain opacity-90"
                />
                <p
                  className="mt-3 text-[10px] font-medium tracking-[0.26em] uppercase"
                  style={{ color: MOSS_MUTED }}
                >
                  {coverEyebrow}
                </p>

                <h1
                  className="mt-3 px-2 font-normal leading-[1.25]"
                  style={{
                    fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                    color: OLIVE_INK,
                    fontSynthesis: "none",
                  }}
                >
                  <span
                    className="block leading-[1.25] break-words"
                    style={{ fontSize: "clamp(2rem, 8.2vw, 2.5rem)" }}
                  >
                    {groomName}
                  </span>
                  <span
                    className="my-0.5 block text-[0.58em] font-normal leading-none"
                    style={{ color: MOSS_MUTED }}
                  >
                    &amp;
                  </span>
                  <span
                    className="block leading-[1.25] break-words"
                    style={{ fontSize: "clamp(2rem, 8.2vw, 2.5rem)" }}
                  >
                    {brideName}
                  </span>
                </h1>

                <p
                  className="mt-2.5 text-[11px] font-medium tracking-[0.22em]"
                  style={{ color: MOSS_MUTED }}
                >
                  {dateParts.dotDate}
                </p>
              </div>

              {/* Con dấu sáp ngọc trai căn giữa tuyệt đối 0px + Monogram cặp đôi */}
              <div className="flex w-full flex-col items-center">
                <button
                  type="button"
                  data-cover-open="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVellumOpen();
                  }}
                  aria-label="Chạm dấu sáp để mở cánh giấy can"
                  className="group relative mx-auto flex h-[76px] w-[76px] cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
                >
                  {!reduce && !isOpening ? (
                    <m.img
                      src={`${ASSET_BASE}/wax-seal-pearl.webp`}
                      alt=""
                      aria-hidden="true"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-sm"
                    />
                  ) : (
                    <img
                      src={`${ASSET_BASE}/wax-seal-pearl.webp`}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-sm"
                    />
                  )}
                  <span
                    className="relative z-10 text-base font-normal italic tracking-[0.04em]"
                    style={{ fontFamily: TITLE_FONT, color: "#4E5648" }}
                  >
                    {monogramText}
                  </span>
                </button>

                <span
                  className="mt-3 text-sm font-normal italic"
                  style={{ fontFamily: TITLE_FONT, color: MOSS_MUTED }}
                >
                  Chạm dấu sáp để mở cánh giấy can
                </span>

                <ChampagneHairline />

                <p
                  className="mt-1 line-clamp-2 text-xs font-light leading-relaxed break-words"
                  style={{ color: MOSS_MUTED }}
                >
                  Kính mời:{" "}
                  <span className="font-normal" style={{ color: OLIVE_INK }}>
                    {displayGuest}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: KINFOLK FINE-ART MONOLINE (0 KHUNG HỘP)
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[520px] flex-col">
        {/* 1. HERO HỌA NÉT (`order: -1`) */}
        <section style={{ order: -1 }} className="pb-8 text-center">
          <div
            ref={heroMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <KinfolkHeroAtelier
              coverEyebrow={coverEyebrow}
              groomName={groomName}
              brideName={brideName}
              coupleDisplay={coupleDisplay}
              weekday={dateParts.weekday}
              dotDate={dateParts.dotDate}
              lunarText={lunarText}
              displayGuest={displayGuest}
              customHeroUrl={customHeroUrl}
              useHeading={coverGone}
              highPriority={coverGone}
            />
          </div>

          <div
            ref={heroTailRef}
            className={cn(
              "px-6",
              !coverGone && "pointer-events-none",
              !coverGone && !isOpening && "opacity-0",
            )}
          >
            {data.quote?.trim() && (
              <p
                className="mx-auto mt-5 max-w-[340px] text-lg font-normal italic leading-[1.85] break-words"
                style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
              >
                <span style={{ color: CHAMPAGNE_GOLD }}>· </span>
                {data.quote.trim()}
                <span style={{ color: CHAMPAGNE_GOLD }}> ·</span>
              </p>
            )}

            <KinfolkCountdown eventDateStr={eventDateStr} />
          </div>
        </section>

        {/* CHỈ RENDER CÁC SECTION SAU KHI BÌA ĐÃ MỞ XONG (0% BÓNG MỜ) */}
        {coverGone && (
          <>
            {/* 2. FAMILY: HAI CỘT KHÔNG VIỀN BAO NGOÀI (`orderOf("family")`) */}
            {!hiddenSections.has("family") && (
              <section style={{ order: orderOf("family") }} className="px-6 py-10">
                <StandardReveal>
                  <div
                    className="grid grid-cols-2 divide-x text-center"
                    style={{ borderColor: "rgba(194, 176, 143, 0.55)" }}
                  >
                    {familyCols.map((col, idx) => (
                      <div
                        key={col.label}
                        className={cn("min-w-0", idx === 0 ? "pr-3 sm:pr-5" : "pl-3 sm:pl-5")}
                        style={{ borderColor: "rgba(194, 176, 143, 0.55)" }}
                      >
                        <p
                          className="text-[10.5px] font-medium tracking-[0.22em] uppercase"
                          style={{ color: MOSS_MUTED }}
                        >
                          {col.label}
                        </p>

                        {col.parents.length > 0 && (
                          <div
                            className="mt-3 space-y-1 text-xs font-light leading-relaxed sm:text-sm"
                            style={{ color: MOSS_MUTED }}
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
                            className="mt-3 text-[10.5px] font-light tracking-[0.16em] uppercase"
                            style={{ color: MOSS_MUTED }}
                          >
                            {col.title}
                          </p>
                        )}

                        <p
                          className={cn(
                            "text-[22px] font-normal italic leading-tight break-words sm:text-2xl",
                            col.title ? "mt-1" : "mt-3",
                          )}
                          style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                        >
                          {col.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 3. MAP & EVENTS + TIMELINE CHI TIẾT (`orderOf("map")`) */}
            {!hiddenSections.has("map") &&
              (visibleEvents.length > 0 || timelineItems.length > 0) && (
                <section
                  style={{ order: orderOf("map") }}
                  className="px-6 py-10 text-center"
                >
                  <StandardReveal>
                    <h2
                      className="text-3xl font-light italic"
                      style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                    >
                      {data.ui?.eventsTitle?.trim() || "Lịch Trình Hôn Lễ"}
                    </h2>
                    <ChampagneHairline />

                    {visibleEvents.length > 0 && (
                      <div className="mt-6 space-y-8">
                        {visibleEvents.map((ev, idx) => {
                          const evParts = formatWeddingDateParts(
                            ev.startsAt || eventDateStr,
                          );
                          const evLunar = formatLunarDateClean(ev.lunarDate);
                          const dirUrl = getEventDirectionsUrl(ev);
                          const lineIcon = LINE_ICONS[idx % LINE_ICONS.length];
                          return (
                            <div
                              key={ev.id || `${ev.title}-${idx}`}
                              className="py-2"
                            >
                              <img
                                src={lineIcon}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                className="mx-auto h-14 w-14 object-contain opacity-85"
                              />
                              <p
                                className="mt-3 text-2xl font-normal italic tabular-nums"
                                style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                              >
                                {evParts.time || "10:30"} · {evParts.dotDate}
                              </p>
                              {evLunar && (
                                <p
                                  className="mt-0.5 text-xs font-light"
                                  style={{ color: MOSS_MUTED }}
                                >
                                  {evLunar}
                                </p>
                              )}

                              <h3
                                className="mt-2.5 text-xl font-normal leading-snug break-words"
                                style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                              >
                                {ev.title}
                              </h3>
                              {ev.venueName && (
                                <p className="mt-1 text-sm font-medium break-words">
                                  {ev.venueName}
                                </p>
                              )}
                              {ev.venueAddress && (
                                <p
                                  className="mx-auto mt-1 max-w-[340px] text-xs font-light leading-relaxed break-words"
                                  style={{ color: MOSS_MUTED }}
                                >
                                  {ev.venueAddress}
                                </p>
                              )}

                              {dirUrl && (
                                <a
                                  href={dirUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-3 inline-flex min-h-[40px] items-center gap-1 border-b border-[#C2B08F] pb-0.5 text-xs font-medium tracking-[0.14em] uppercase transition hover:border-[#2A3026] hover:opacity-75"
                                  style={{ color: OLIVE_INK }}
                                >
                                  <span>Xem chỉ đường</span>
                                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Dòng Thời Gian Ngày Vui (hiện khi khách nhập data.timeline trong Dashboard) */}
                    {timelineItems.length > 0 && (
                      <div className="mx-auto mt-10 max-w-[340px] text-left">
                        <p
                          className="mb-5 text-center text-[11px] font-medium tracking-[0.22em] uppercase"
                          style={{ color: MOSS_MUTED }}
                        >
                          Dòng Thời Gian Ngày Vui
                        </p>
                        <div className="relative space-y-4 pl-6">
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 left-[5px] w-px bg-[#C2B08F]/55"
                          />
                          {timelineItems.map((item, i) => (
                            <div
                              key={item.id || `${item.time}-${i}`}
                              className="relative flex items-baseline gap-3"
                            >
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 -left-[21.5px] h-1.5 w-1.5 rounded-full bg-[#C2B08F]"
                              />
                              <span
                                className="shrink-0 text-sm font-normal italic tabular-nums"
                                style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                              >
                                {item.time?.trim() || "--:--"}
                              </span>
                              <span
                                className="min-w-0 flex-1 text-sm font-light leading-relaxed break-words"
                                style={{ color: MOSS_MUTED }}
                              >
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

            {/* 4. STORY: SỔ PHÁC THẢO ĐÁNH SỐ LA MÃ (`orderOf("story")`) */}
            {isStoryVisible && (
              <section style={{ order: orderOf("story") }} className="px-6 py-10">
                <StandardReveal>
                  <h2
                    className="mb-5 text-center text-3xl font-light italic"
                    style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                  >
                    Chuyện Chúng Mình
                  </h2>
                  <BotanicalSketchbookStory
                    milestones={storyMilestones}
                    sfxMuted={sfxMuted}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 5. DRESSCODE: GIỌT MÀU NƯỚC HỮU CƠ (`orderOf("dresscode")`) */}
            {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
              <section
                style={{ order: orderOf("dresscode") }}
                className="px-6 py-10 text-center"
              >
                <StandardReveal>
                  <h2
                    className="text-3xl font-light italic"
                    style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                  >
                    Trang Phục Dự Tiệc
                  </h2>
                  <ChampagneHairline />

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-5">
                    {dressColors.map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        aria-label={hex}
                        className="h-11 w-11 rounded-full border border-[#2A3026]/15 ring-1 ring-[#C2B08F]/45 ring-offset-4 ring-offset-[#FAF9F6]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 6. CALENDAR: LỊCH PHÁC THẢO NÉT CHÌ KHÔNG KHUNG (`orderOf("calendar")`) */}
            {!hiddenSections.has("calendar") && (
              <section
                style={{ order: orderOf("calendar") }}
                className="px-6 py-10 text-center"
              >
                <StandardReveal>
                  <h2
                    className="text-3xl font-light italic"
                    style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                  >
                    Tháng {calGrid.monthText} · {calGrid.yearText}
                  </h2>
                  <ChampagneHairline />
                  <CalendarMonthTabs
                    eventMonths={eventMonths}
                    activeMonthKey={activeMonthKey}
                    onSelectMonth={selectMonth}
                    activeClassName="border border-[#2A3026] bg-[#2A3026] text-[#FAF9F6]"
                    inactiveClassName="border border-[#C2B08F]/60 text-[#636B5D] hover:text-[#2A3026]"
                    sfxMuted={sfxMuted}
                  />

                  <div className="mx-auto mt-6 grid max-w-[340px] grid-cols-7 gap-1 text-xs">
                    {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                      <div
                        key={d}
                        className="py-1.5 text-[11px] font-medium tracking-[0.12em]"
                        style={{ color: MOSS_MUTED }}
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
                            className="flex h-10 items-center justify-center text-sm font-light"
                            style={{ color: OLIVE_INK }}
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
                            playInteractionSfx("book-page-turn", { muted: sfxMuted });
                            setSelectedCalDay(dayNumCell);
                          }}
                          className={cn(
                            "relative flex h-10 cursor-pointer items-center justify-center text-sm font-medium transition focus:outline-none",
                            isSelected && "scale-105",
                          )}
                          style={{ color: OLIVE_INK }}
                        >
                          <img
                            src={`${ASSET_BASE}/circle-handdrawn.webp`}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 m-auto h-11 w-11 object-contain"
                          />
                          <span className="relative z-10">{dayNumCell}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeCalendarSummary && (
                    <p
                      className="mt-5 text-xs font-light italic"
                      style={{ fontFamily: TITLE_FONT, color: MOSS_MUTED }}
                    >
                      Ngày {activeCalendarSummary.dayText}/{activeCalendarSummary.monthText} ·{" "}
                      {activeCalendarSummary.title} ({activeCalendarSummary.time})
                    </p>
                  )}

                  <div className="mt-6">
                    <a
                      href={googleCalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-[#2A3026]/40 pb-1 text-xs font-medium tracking-[0.16em] uppercase transition hover:border-[#2A3026] hover:opacity-75"
                      style={{ color: OLIVE_INK }}
                    >
                      <span>Lưu vào lịch của bạn</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 7. GIFT: PHONG THƯ GIẤY CAN KHÓA SÁP NGỌC TRAI (`orderOf("gift")`) */}
            {!hiddenSections.has("gift") && (
              <section style={{ order: orderOf("gift") }} className="px-6 py-10">
                <StandardReveal>
                  <VellumGiftEnvelope
                    giftStage={giftStage}
                    isGiftOpening={isGiftOpening}
                    onGiftClick={handleGiftClick}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 8. RSVP (`orderOf("rsvp")`) */}
            {!hiddenSections.has("rsvp") && (
              <section style={{ order: orderOf("rsvp") }} className="px-5 py-8 sm:px-6">
                <StandardReveal>
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="minimal"
                    customTheme={MONOLINE_RSVP_THEME}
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
                className="px-6 py-10"
              >
                <StandardReveal>
                  <h2
                    className="text-center text-3xl font-light italic"
                    style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
                  >
                    {data.ui?.galleryTitle?.trim() || "Khoảnh Khắc Kỷ Niệm"}
                  </h2>
                  <ChampagneHairline />

                  <div className="mt-6 grid grid-cols-2 gap-3.5">
                    {galleryItems.map((item, idx) => {
                      const isOddLead =
                        galleryItems.length % 2 === 1 && idx === 0;
                      return (
                        <button
                          key={`${item.url}-${idx}`}
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className={cn(
                            "group relative cursor-pointer border border-[#C2B08F]/45 bg-white p-1.5 text-left transition hover:border-[#2A3026]/50",
                            isOddLead && "col-span-2",
                          )}
                        >
                          <div
                            className={cn(
                              "w-full overflow-hidden bg-[#F2EFE8]",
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
                          <span className="mt-1.5 flex items-center justify-between text-[11px] font-light text-[#636B5D]">
                            <span>#{String(idx + 1).padStart(2, "0")}</span>
                            <Expand className="h-3 w-3" aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 10. ALBUM QR (`orderOf("albumQr")`) */}
            {!isFree && !hiddenSections.has("albumQr") && (
              <section style={{ order: orderOf("albumQr") }} className="px-6 py-8">
                <GuestAlbumQr
                  slug={effectiveWeddingSlug}
                  accentColor={CHAMPAGNE_GOLD}
                  textColor={OLIVE_INK}
                  mutedColor={MOSS_MUTED}
                />
              </section>
            )}

            {/* FOOTER LINE-ART ĐÔI BÀN TAY (`order: 999`) */}
            <footer
              style={{ order: 999, borderColor: "rgba(194, 176, 143, 0.45)" }}
              className="mt-4 border-t px-6 pt-10 pb-12 text-center"
            >
              <img
                src={`${ASSET_BASE}/lineart-hands-footer.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mx-auto h-28 w-auto object-contain opacity-85"
              />
              <p
                className="mt-4 text-xl font-normal italic break-words"
                style={{ fontFamily: TITLE_FONT, color: OLIVE_INK }}
              >
                {coupleDisplay}
              </p>
              <p
                className="mt-1 text-xs font-light tracking-[0.14em]"
                style={{ color: MOSS_MUTED }}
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
        tone="minimal"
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

export default HoaNetBinhYenTemplate;
