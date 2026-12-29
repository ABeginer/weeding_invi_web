"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  Expand,
  MapPin,
  RotateCw,
} from "lucide-react";
import { m } from "motion/react";
import type { GiftBoxStage } from "@/hooks/useGiftBoxInteraction";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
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
  getDressColors,
  renderCatholicPersonName,
  renderCatholicText,
  splitParents,
  StandardReveal,
  stripSaintAsterisks,
  useMultiMonthCalendar,
  useStandardCoverLifecycle,
  useStandardGiftBox,
  WEBKIT_3D_PRESERVE,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/anh-sang-thanh-duong";
const CATHEDRAL_DARK = "#181E28";
const CATHEDRAL_STONE = "#1D2430";
const CATHEDRAL_INK = "#232A36";
const SANCTUARY_GOLD = "#B58E3E";
const GOLD_LIGHT = "#D8BE7A";
const GOLD_SAINT_LIGHT = "#E7C878";
const IVORY_LINEN = "#FBF8F1";
const ASH_MUTED = "#5E6674";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const PROSE_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_STORY: Array<{ year?: string; title: string; content: string }> = [
  {
    year: "2021",
    title: "Gặp Nhau Trong Ca Đoàn",
    content: "Từ những buổi tập hát cuối tuần nơi góc giáo đường bình yên, hai trái tim lặng lẽ tìm thấy sự đồng điệu.",
  },
  {
    year: "2023",
    title: "Cùng Bước Trong Đức Tin",
    content: "Chia sẻ với nhau từng lời cầu nguyện, nâng đỡ nhau qua bao thử thách để tình yêu ngày càng vững bền.",
  },
  {
    year: "2025",
    title: "Lời Thưa Trước Bàn Thờ",
    content: "Dưới ánh nắng rọi qua khung kính màu thánh đường, cả hai trao nhau lời hứa thủy chung suốt đời.",
  },
  {
    year: "2027",
    title: "Thánh Lễ",
    content: "Hân hạnh kính mời quý Cha, quý Tu sĩ cùng gia đình và bạn bè đến hiệp dâng Thánh lễ cầu nguyện cho đôi tân hôn.",
  },
];

const SANCTUARY_MOTES = Array.from({ length: 12 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 19) % 86 + 7}%`,
  size: (idx % 3) + 2,
  duration: 6.6 + (idx % 4) * 1.6,
  delay: (idx * 0.45) % 3.2,
  yDrift: 290 + (idx % 4) * 38,
}));

const CATHEDRAL_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border border-[#B58E3E]/70 bg-white/95 px-5 py-7 shadow-sm",
  eyebrow: "text-[#B58E3E]",
  heading: "text-[#232A36] font-normal italic",
  subtext: "text-[#5E6674]",
  card: "border border-[#D8BE7A]/70 bg-[#FBF8F1]",
  input:
    "border border-[#D8BE7A] bg-white text-[#232A36] placeholder:text-[#5E6674]/60 focus:border-[#B58E3E]",
  primaryBtn:
    "bg-[#1D2430] text-[#FBF8F1] hover:bg-[#323E52] border border-[#B58E3E] tracking-[0.14em] uppercase text-xs font-semibold",
  outlineBtn:
    "border border-[#B58E3E] text-[#232A36] hover:bg-[#B58E3E] hover:text-white",
  alert: "border border-[#B58E3E]/60 bg-[#FAF3E1] text-[#232A36]",
  badge: "bg-[#B58E3E] text-white",
  optionBg: "#FFFFFF",
  optionColor: "#232A36",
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

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Bụi ánh sáng vàng cổ dịu nhẹ trong thánh đường (tắt tự động khi useReducedMotion).
 */
function SanctuaryDust({ reduce }: { reduce: boolean }) {
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {SANCTUARY_MOTES.map((mote) => (
        <m.div
          key={mote.id}
          className="absolute rounded-full"
          style={{
            left: mote.left,
            bottom: "-12px",
            width: mote.size,
            height: mote.size,
            background: "radial-gradient(circle, #FFF6DC 18%, #D8BE7A 72%, transparent 100%)",
            boxShadow: "0 0 8px 1px rgba(216,190,122,0.42)",
          }}
          animate={{
            y: [0, -mote.yDrift],
            x: [0, (mote.id % 2 === 0 ? 1 : -1) * 14, 0],
            opacity: [0, 0.68, 0.84, 0.2, 0],
            scale: [0.65, 1.15, 0.95, 0.5],
          }}
          transition={{
            duration: mote.duration,
            delay: mote.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Component Hero dùng chung giữa Thẻ bay FLIP và Hero thật để khớp tọa độ 1:1.
 */
function CathedralHeroFrame({
  coverEyebrow,
  groomName,
  brideName,
  groomSaintName,
  brideSaintName,
  couplePlain,
  heroPhotoUrl,
  useHeading,
  highPriority,
}: {
  coverEyebrow: string;
  groomName: string;
  brideName: string;
  groomSaintName?: string;
  brideSaintName?: string;
  couplePlain: string;
  heroPhotoUrl: string;
  useHeading: boolean;
  highPriority: boolean;
}) {
  const nameClassName = "mt-3 px-2 text-[40px] font-normal leading-[1.25] sm:text-[48px]";
  const nameStyle: React.CSSProperties = {
    fontFamily: 'var(--font-great-vibes), "Great Vibes", cursive',
    color: CATHEDRAL_INK,
    fontSynthesis: "none",
  };

  return (
    <div className="relative px-5 pt-9 text-center">
      <img
        src={`${ASSET_BASE}/rose-window-watermark.webp`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none mx-auto h-36 w-36 object-contain opacity-15"
      />

      <div className="relative -mt-24">
        <img
          src={`${ASSET_BASE}/cross-gold-emblem.webp`}
          alt=""
          aria-hidden="true"
          className="mx-auto mb-2.5 h-11 w-11 object-contain"
        />

        <p
          className="text-[11px] font-medium tracking-[0.24em] uppercase"
          style={{ color: SANCTUARY_GOLD }}
        >
          {coverEyebrow}
        </p>

        {useHeading ? (
          <h1 className={nameClassName} style={nameStyle}>
            <span className="block">{renderCatholicPersonName(groomName, groomSaintName, SANCTUARY_GOLD)}</span>
            <span className="my-0.5 block text-2xl font-normal not-italic" style={{ color: GOLD_LIGHT }}>
              &amp;
            </span>
            <span className="block">{renderCatholicPersonName(brideName, brideSaintName, SANCTUARY_GOLD)}</span>
          </h1>
        ) : (
          <p className={nameClassName} style={nameStyle}>
            <span className="block">{renderCatholicPersonName(groomName, groomSaintName, SANCTUARY_GOLD)}</span>
            <span className="my-0.5 block text-2xl font-normal not-italic" style={{ color: GOLD_LIGHT }}>
              &amp;
            </span>
            <span className="block">{renderCatholicPersonName(brideName, brideSaintName, SANCTUARY_GOLD)}</span>
          </p>
        )}

        {heroPhotoUrl && (
          <div className="relative mx-auto mt-6 w-full max-w-[300px]" style={{ aspectRatio: "720 / 920" }}>
            <div
              className="absolute top-[6%] right-[14.5%] bottom-[6.5%] left-[14.5%] overflow-hidden bg-[#EAE2D3]"
              style={{
                borderTopLeftRadius: "50% 42%",
                borderTopRightRadius: "50% 42%",
              }}
            >
              <img
                src={heroPhotoUrl}
                alt={couplePlain}
                loading="eager"
                fetchPriority={highPriority ? "high" : undefined}
                className="h-full w-full object-cover"
              />
            </div>
            <img
              src={`${ASSET_BASE}/gothic-arch-frame.webp`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none relative z-10 h-full w-full object-contain"
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Tách đồng hồ đếm ngược thành component con riêng để tick mỗi 1s không
 * làm re-render component cha trong suốt animation mở thiệp.
 */
function CathedralCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  return (
    <div className="mx-auto mt-6 grid max-w-[330px] grid-cols-4 gap-2 text-center">
      {[
        { label: "Ngày", val: countdown.days },
        { label: "Giờ", val: countdown.hours },
        { label: "Phút", val: countdown.minutes },
        { label: "Giây", val: countdown.seconds },
      ].map((u) => (
        <div
          key={u.label}
          className="border border-[#D8BE7A]/80 bg-white/85 py-2.5 shadow-[0_4px_12px_-6px_rgba(35,42,54,0.16)]"
        >
          <p
            className="text-2xl font-normal tabular-nums leading-none"
            style={{ fontFamily: TITLE_FONT, color: SANCTUARY_GOLD }}
          >
            {String(u.val).padStart(2, "0")}
          </p>
          <p className="mt-1.5 text-[10px] tracking-[0.15em] uppercase" style={{ color: ASH_MUTED }}>
            {u.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * Trang Sách Lễ lật 3D WebKit hai mặt cho phần Chuyện Chúng Mình,
 * dùng nút chọn năm cỡ chữ lớn text-xl sắc nét.
 */
function CathedralLectionaryStory({
  milestones,
  sfxMuted,
}: {
  milestones: Array<{ year?: string; title: string; content: string }>;
  sfxMuted: boolean;
}) {
  const [idx, setIdx] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);

  const safeIdx = Math.min(idx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];

  const selectYear = (nextIdx: number) => {
    if (nextIdx === safeIdx) return;
    playInteractionSfx("bell-chime-soft", { muted: sfxMuted });
    setFlipped(false);
    setIdx(nextIdx);
  };

  return (
    <div className="mx-auto w-full max-w-[376px]">
      {milestones.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center justify-center gap-4 border-b border-[#D8BE7A]/60 pb-2 sm:gap-5">
          {milestones.map((item, i) => {
            const active = i === safeIdx;
            return (
              <button
                key={`${item.year || i}-${item.title}`}
                type="button"
                onClick={() => selectYear(i)}
                className={cn(
                  "min-h-[44px] cursor-pointer appearance-none border-b-2 bg-transparent px-3 pb-1.5 text-xl italic transition focus:outline-none",
                  active
                    ? "border-[#B58E3E] font-medium text-[#232A36]"
                    : "border-transparent font-normal text-[#5E6674] hover:text-[#B58E3E]",
                )}
                style={{ fontFamily: TITLE_FONT }}
              >
                {item.year || `#${i + 1}`}
              </button>
            );
          })}
        </div>
      )}

      <div style={{ perspective: "1050px", WebkitPerspective: "1050px" }}>
        <button
          type="button"
          onClick={() => {
            playInteractionSfx("bell-chime-soft", { muted: sfxMuted });
            setFlipped((f) => !f);
          }}
          aria-label="Lật trang sách lễ kỷ niệm"
          className="relative block min-h-[252px] w-full cursor-pointer appearance-none bg-transparent p-0 text-left focus:outline-none"
          style={{
            ...WEBKIT_3D_PRESERVE,
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Mặt trước */}
          <div
            className={cn(
              "relative z-10 flex min-h-[252px] flex-col justify-between border border-[#B58E3E]/70 border-l-4 border-l-[#B58E3E] bg-[#FFFDF8] p-6 shadow-[0_14px_30px_-14px_rgba(35,42,54,0.22)]",
              flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              backgroundImage: `url(${ASSET_BASE}/bg-ivory-linen.webp)`,
              backgroundSize: "cover",
              transform: "rotateY(0deg) translateZ(1px)",
            }}
          >
            <div className="flex items-center justify-between" style={{ color: SANCTUARY_GOLD }}>
              <span className="text-xl font-medium italic tracking-wide" style={{ fontFamily: TITLE_FONT }}>
                {current.year || "2027"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs" style={{ color: ASH_MUTED }}>
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Chạm để lật
              </span>
            </div>

            <div className="my-4 border-y border-[#D8BE7A]/65 py-4 text-center">
              <h3 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                {current.title}
              </h3>
            </div>

            <div className="flex items-center justify-center">
              <img
                src={`${ASSET_BASE}/divider-lily-gold.webp`}
                alt=""
                aria-hidden="true"
                className="h-6 w-auto object-contain opacity-90"
              />
            </div>
          </div>

          {/* Mặt sau */}
          <div
            className={cn(
              "absolute inset-0 flex min-h-[252px] flex-col items-center justify-center border border-[#B58E3E] bg-[#1D2430] p-6 text-center shadow-[0_14px_30px_-14px_rgba(24,30,40,0.4)]",
              !flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              transform: "rotateY(180deg) translateZ(1px)",
            }}
          >
            <p className="text-base italic leading-[1.78] text-[#FBF8F1]" style={{ fontFamily: PROSE_FONT }}>
              “{current.content}”
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#D8BE7A]">
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              Chạm lật mặt trước
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}

/**
 * Tráp lễ đá thánh đường viền chỉ vàng kim & huy hiệu Thánh Giá căn giữa tuyệt đối 0px.
 */
function CathedralGiftBox({
  giftStage,
  isGiftOpening,
  onGiftClick,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
}) {
  return (
    <div
      className="mx-auto flex w-full max-w-[344px] flex-col items-center border border-[#B58E3E]/70 px-5 py-7 text-center shadow-lg"
      style={{
        backgroundColor: IVORY_LINEN,
        backgroundImage: `url(${ASSET_BASE}/bg-ivory-linen.webp)`,
        backgroundSize: "cover",
      }}
    >
      <button
        type="button"
        onClick={onGiftClick}
        aria-label="Mở hộp mừng hỷ sự Thánh Đường"
        className="group relative mx-auto block h-40 w-[228px] cursor-pointer appearance-none border-0 bg-transparent p-0 focus:outline-none"
      >
        {/* Thân hộp đá thánh đường căn giữa tuyệt đối */}
        <div className="absolute inset-x-3 bottom-1.5 h-24 overflow-hidden border border-[#B58E3E]/85 bg-[#1D2430] shadow-md">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 border-x border-[#D8BE7A]/65 bg-gradient-to-b from-[#D8BE7A]/35 via-[#B58E3E]/30 to-[#D8BE7A]/20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1.5 border border-[#B58E3E]/35"
          />
        </div>

        {/* Nắp hộp trượt nhẹ lên khi mở */}
        <m.div
          animate={
            giftStage !== "normal"
              ? { y: -16, rotate: -1.5 }
              : { y: 0, rotate: 0 }
          }
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-0 top-4 h-14 border border-[#D8BE7A] bg-[#232A36] shadow-[0_8px_18px_rgba(16,20,28,0.42)]"
        >
          {/* Dải lụa vàng kim ngang căn đối xứng 2 bên tâm */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 inset-x-0 h-5 -translate-y-1/2 border-y border-[#F7E3B0]/55 bg-gradient-to-r from-[#8F6D2B] via-[#E2C275] to-[#8F6D2B]"
          />

          <m.div
            animate={isGiftOpening ? { scale: 1.16 } : { scale: 1 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#D8BE7A] bg-[#181E28] shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
          >
            <img
              src={`${ASSET_BASE}/cross-gold-emblem.webp`}
              alt=""
              aria-hidden="true"
              className="h-9 w-9 object-contain"
            />
          </m.div>
        </m.div>
      </button>

      <button
        type="button"
        onClick={onGiftClick}
        className="mt-4 inline-flex min-h-[42px] cursor-pointer appearance-none items-center justify-center whitespace-nowrap border border-[#B58E3E] bg-[#1D2430] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF8F1] transition hover:bg-[#B58E3E]"
      >
        {giftStage === "open" ? "Đang Mở Quà..." : "Gửi Lời Chúc & Mừng Cưới"}
      </button>
    </div>
  );
}

export function AnhSangThanhDuongTemplate({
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
    coverSfx: "gothic-cathedral-doors",
    finishMs: 2150,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("cathedral-casket-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: "Thánh Lễ",
        venueName: "Nhà Thờ Tân Định",
        venueAddress: "289 Hai Bà Trưng, Quận 3, TP. Hồ Chí Minh",
      }),
    [data.events, data.date],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr = targetEvent?.startsAt || data.date || "2027-05-15T09:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  // Giữ nguyên trạng thái contained trong suốt pha đang mở thiệp để tránh giật 62px trên mobile
  const [openingContained, setOpeningContained] = React.useState<boolean | null>(null);
  const effectiveContained =
    !coverGone && isOpening && openingContained !== null ? openingContained : contained;

  const lunarText = React.useMemo(
    () => formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const groomName = data.couple?.groomName || "Minh Quân";
  const brideName = data.couple?.brideName || "Thảo Vy";
  const groomSaintName = data.couple?.groomSaintName?.trim() || undefined;
  const brideSaintName = data.couple?.brideSaintName?.trim() || undefined;
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const couplePlain = stripSaintAsterisks(`${groomName} & ${brideName}`);
  const dressColors = React.useMemo(
    () => getDressColors(data, ["#1D2430", "#B58E3E", "#D8BE7A", "#EDE4D2", "#FFFFFF"]),
    [data],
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
    setSelectedCalDay,
    activeDayInView,
    activeEvent: calActiveEvent,
  } = useMultiMonthCalendar({
    visibleEvents,
    eventDateStr,
    fallbackDate: data.date,
    defaultYmd: { year: 2027, month: 4, day: 15 },
  });

  const calendarExportEvent = calActiveEvent ?? targetEvent;
  const googleCalUrl = React.useMemo(
    () =>
      buildGoogleCalendarUrl({
        title: `Thánh Lễ ${couplePlain}`,
        eventDateStr: calendarExportEvent?.startsAt || eventDateStr,
        details: data.quote,
        location: calendarExportEvent?.venueName
          ? `${calendarExportEvent.venueName} - ${calendarExportEvent.venueAddress ?? ""}`
          : "",
      }),
    [couplePlain, eventDateStr, data.quote, calendarExportEvent],
  );

  const plan: WeddingPlan = (data.plan as WeddingPlan) || "pro";
  const isFree = plan === "free";
  const hiddenSections = React.useMemo(
    () => new Set(data.hiddenSections ?? []),
    [data.hiddenSections],
  );
  const sectionOrder = React.useMemo(
    () => (data.sectionOrder?.length ? data.sectionOrder : CANONICAL_SECTION_ORDER),
    [data.sectionOrder],
  );
  const orderOf = React.useCallback(
    (key: string) => {
      const idx = sectionOrder.indexOf(key);
      return idx === -1 ? 99 : idx;
    },
    [sectionOrder],
  );

  const isStoryVisible = !isFree && !hiddenSections.has("story") && !hiddenSections.has("loveStory");
  const rawStory = data.story;
  const storyMilestones = React.useMemo(() => {
    const filtered = rawStory?.filter((item) => item.title?.trim() || item.content?.trim());
    return filtered && filtered.length > 0 ? filtered : DEFAULT_STORY;
  }, [rawStory]);

  const coverEyebrow = data.ui?.eyebrow?.trim() || "Thiệp mời tham dự lễ cưới";
  const effectiveWeddingSlug = weddingSlug || data.weddingSlug;
  const displayGuest = guestName?.trim() || data.ui?.defaultGuestName || "Quý Khách Quý Mến";
  const heroPhotoUrl = data.photos?.heroUrl?.trim() || galleryItems[0]?.url || "";

  const liturgyEvent = visibleEvents[0];
  const receptionEvents = visibleEvents.slice(1);

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? liturgyEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    return {
      day: activeDayInView,
      title: ev.title || "Thánh Lễ",
      time: parts.time || "09:00",
    };
  }, [calActiveEvent, liturgyEvent, targetEvent, eventDateStr, activeDayInView]);

  const heroMeasureRef = React.useRef<HTMLDivElement | null>(null);
  const heroTailRef = React.useRef<HTMLDivElement | null>(null);
  const gateStageRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const leftDoorRef = React.useRef<HTMLDivElement | null>(null);
  const rightDoorRef = React.useRef<HTMLDivElement | null>(null);
  const sunbeam0Ref = React.useRef<HTMLDivElement | null>(null);
  const sunbeam1Ref = React.useRef<HTMLDivElement | null>(null);
  const sunbeam2Ref = React.useRef<HTMLDivElement | null>(null);
  const sealWrapRef = React.useRef<HTMLButtonElement | null>(null);
  const promptBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const coverFrontTextRef = React.useRef<HTMLDivElement | null>(null);
  const flyingCardRef = React.useRef<HTMLDivElement | null>(null);
  const flyingFrameRef = React.useRef<HTMLDivElement | null>(null);
  const flipGeomRef = React.useRef<FlipGeom | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const measureFlipGeom = React.useCallback((): FlipGeom | null => {
    const stageEl = gateStageRef.current;
    const heroEl = heroMeasureRef.current;
    if (!stageEl || !heroEl) return null;
    const sRect = stageEl.getBoundingClientRect();
    const hRect = heroEl.getBoundingClientRect();
    if (sRect.width < 10 || hRect.width < 10 || hRect.height < 10) return null;
    const cardInsideW = Math.max(220, sRect.width - 16);
    const fromScale = cardInsideW / hRect.width;
    return {
      fromX: 8,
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
      // Pre-mount sẵn thẻ bay ở opacity 1 phía sau 2 cánh cửa Gothic để ảnh decode sẵn (0% flash)
      const cEl = flyingCardRef.current;
      if (cEl) {
        cEl.style.width = `${g.targetW}px`;
        cEl.style.transform = `translate3d(${g.fromX}px, ${g.fromY}px, 0) scale(${g.fromScale})`;
        const cardH = cEl.offsetHeight || g.targetH;
        const maxLocalH = (g.stageH - 6 - g.fromY) / Math.max(0.25, g.fromScale);
        const cut = Math.max(0, Math.ceil(cardH - maxLocalH));
        const clipVal = cut > 0 ? `inset(0px 0px ${cut}px 0px)` : "none";
        cEl.style.clipPath = clipVal;
        (cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = clipVal;
        cEl.style.opacity = "1";
      }
    };
    update();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (ro && gateStageRef.current) ro.observe(gateStageRef.current);
    if (ro && heroMeasureRef.current) ro.observe(heroMeasureRef.current);
    window.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [coverGone, isOpening, measureFlipGeom]);

  const handleSealOpen = React.useCallback(() => {
    setOpeningContained(contained);
    const g = measureFlipGeom();
    if (g) flipGeomRef.current = g;
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [contained, measureFlipGeom, handleOpenCover]);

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
    const cardTotalH = cardEl?.offsetHeight || geom?.targetH || 680;
    if (heroMeasureRef.current) heroMeasureRef.current.style.opacity = "0";
    if (heroTailRef.current) heroTailRef.current.style.opacity = "0";

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startedAt = coverStartedAtRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      // Cập nhật lại đích (toX, toY) trong 180ms đầu nếu container cha (TemplateDemoViewer) đổi chiều cao sau onOpenedChange(true)
      if (elapsed < 180) {
        const fresh = measureFlipGeom();
        if (fresh) {
          geom = geom
            ? { ...geom, toX: fresh.toX, toY: fresh.toY, targetW: fresh.targetW, targetH: fresh.targetH }
            : fresh;
          flipGeomRef.current = geom;
        }
      }
      const cEl = flyingCardRef.current;
      const frameEl = flyingFrameRef.current;
      const backdropEl = coverBackdropRef.current;
      const leftDoorEl = leftDoorRef.current;
      const rightDoorEl = rightDoorRef.current;
      const sealEl = sealWrapRef.current;
      const promptEl = promptBtnRef.current;
      const frontTextEl = coverFrontTextRef.current;
      const beams = [sunbeam0Ref.current, sunbeam1Ref.current, sunbeam2Ref.current];

      // 1. Huy hiệu Thánh Giá + chữ bìa + gợi ý mờ tan sạch TRƯỚC khi 2 cánh cửa mở (0ms -> 150ms)
      const sealT = clamp01(elapsed / 150);
      const sealEase = 1 - Math.pow(1 - sealT, 2);
      if (sealEl) {
        sealEl.style.transform = `translate3d(-50%, -50%, 0) scale(${(1 + 0.14 * sealEase).toFixed(3)}) rotate(${(6 * sealEase).toFixed(2)}deg)`;
        sealEl.style.opacity = (1 - sealEase).toFixed(3);
      }
      if (promptEl) {
        promptEl.style.opacity = (1 - clamp01(elapsed / 130)).toFixed(3);
      }
      if (frontTextEl) {
        frontTextEl.style.opacity = (1 - clamp01(elapsed / 140)).toFixed(3);
      }

      // 2. Hai cánh cửa Gothic xoay mở 3D đối xứng SAU khi chữ đã tắt hẳn (160ms -> 860ms)
      const doorT = clamp01((elapsed - 160) / 700);
      const doorEase = 1 - Math.pow(1 - doorT, 3);
      const angle = 104 * doorEase;
      const doorFade = 1 - clamp01((elapsed - 640) / 260);
      if (leftDoorEl) {
        leftDoorEl.style.transform = `rotateY(-${angle.toFixed(2)}deg)`;
        leftDoorEl.style.opacity = doorFade.toFixed(3);
      }
      if (rightDoorEl) {
        rightDoorEl.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
        rightDoorEl.style.opacity = doorFade.toFixed(3);
      }

      // 3. Ba luồng nắng mai vàng ấm lướt dịu trong khe cửa (200ms -> 1080ms, không mix-blend-screen)
      beams.forEach((bEl, idx) => {
        if (!bEl) return;
        const bt = clamp01((elapsed - (200 + idx * 70)) / 740);
        const envelope = bt <= 0 || bt >= 1 ? 0 : Math.sin(bt * Math.PI);
        const scaleY = 0.78 + 0.22 * bt;
        bEl.style.opacity = (0.68 * envelope).toFixed(3);
        bEl.style.transform = `rotate(18deg) scaleY(${scaleY.toFixed(3)})`;
      });

      // 4. Thẻ bay Hero giữ opacity 100%, FLIP mượt C¹ về khớp Hero thật (360ms -> 1580ms)
      const u = clamp01((elapsed - 360) / 1220);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const x = geom.fromX + (geom.toX - geom.fromX) * p;
        const y = geom.fromY + (geom.toY - geom.fromY) * p;
        const s = geom.fromScale + (1 - geom.fromScale) * p;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

        // Nội suy mượt cạnh đáy clip về 0px (không bật tắt đột ngột)
        const stageBottom = geom.stageH - 6;
        const maxLocalH = (stageBottom - y) / Math.max(0.25, s);
        const rawCut = Math.max(0, cardTotalH - maxLocalH);
        const unclipT = clamp01((u - 0.1) / 0.42);
        const unclipEase = unclipT * unclipT * (3 - 2 * unclipT);
        const smoothCut = rawCut * (1 - unclipEase);
        if (smoothCut > 0.5) {
          const clipVal = `inset(0px 0px ${smoothCut.toFixed(1)}px 0px)`;
          cEl.style.clipPath = clipVal;
          (cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = clipVal;
        } else {
          cEl.style.clipPath = "none";
          (cEl.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = "none";
        }

        const handedOff = elapsed >= 1820;
        cEl.style.opacity = handedOff ? "0" : "1";

        if (heroMeasureRef.current) {
          heroMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        if (frameEl) {
          // Giữ nền giấy ngà đặc 100% (không hạ alpha nền khi backdrop tối còn phía sau để tránh bóng xám mờ)
          const shellU = clamp01((elapsed - 900) / 580);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(181, 142, 62, ${(0.72 * shellAlpha).toFixed(3)})`;
          frameEl.style.boxShadow = `0 18px 36px rgba(18, 22, 30, ${(0.32 * shellAlpha).toFixed(3)})`;
        }
      }

      // 5. Lớp nền tối thánh đường hòa tan liên tục về nền giấy ngà (1050ms -> 1740ms)
      if (backdropEl) {
        const bgU = clamp01((elapsed - 1050) / 690);
        const bgAlpha = 1 - bgU * (2 - bgU);
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 6. Phần Lời Chúa, ngày lễ & đếm ngược dưới Hero hiện dịu nhẹ (1640ms -> 2040ms)
      if (heroTailRef.current) {
        const tu = clamp01((elapsed - 1640) / 400);
        heroTailRef.current.style.opacity = (tu * (2 - tu)).toFixed(3);
      }

      if (elapsed < 2140) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce, measureFlipGeom]);

  return (
    <div
      data-template-id="anh-sang-thanh-duong"
      className={cn(
        "relative w-full antialiased selection:bg-[#B58E3E]/25 selection:text-[#232A36]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: IVORY_LINEN,
        color: CATHEDRAL_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Nền giấy lanh ngà ấm */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-75"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-ivory-linen.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Ánh Sáng Thánh Đường"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY ĐẦU: HAI CÁNH CỔNG GOTHIC 3D · 3 LUỒNG NẮNG · PHÓNG TO FLIP 1:1 HERO
          ============================================================ */}
      {!coverGone && (
        <m.div
          className={cn(
            "absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-4 py-6 select-none",
            isOpening && "pointer-events-none",
          )}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* Backdrop đá thánh đường sâu tách riêng để làm mờ liên tục về giấy ngà */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: CATHEDRAL_DARK,
              backgroundImage:
                "radial-gradient(circle at 50% 40%, rgba(181,142,62,0.22) 0%, rgba(24,30,40,0.98) 76%)",
            }}
          >
            <SanctuaryDust reduce={Boolean(reduce)} />
          </div>

          {/* Bộ cổng thánh đường Gothic (không gắn border/shadow cố định ở stage để tránh bóng khung khi mở) */}
          <div
            ref={gateStageRef}
            className="relative z-10 h-[440px] w-full max-w-[332px]"
          >
            {/* LỚP THẺ BAY FLIP (z-15): pre-mount ở opacity 1 ngay sau cửa để 0% flash lúc mở */}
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
                  className="border border-[#B58E3E]/70 pb-6"
                  style={{
                    backgroundColor: IVORY_LINEN,
                    backgroundImage: `url(${ASSET_BASE}/bg-ivory-linen.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 18px 36px rgba(18, 22, 30, 0.32)",
                  }}
                >
                  <CathedralHeroFrame
                    coverEyebrow={coverEyebrow}
                    groomName={groomName}
                    brideName={brideName}
                    groomSaintName={groomSaintName}
                    brideSaintName={brideSaintName}
                    couplePlain={couplePlain}
                    heroPhotoUrl={heroPhotoUrl}
                    useHeading={false}
                    highPriority={false}
                  />
                </div>
              </div>
            )}

            {/* LỚP CÁNH CỬA GOTHIC 3D (z-30): xoay đối xứng quanh bản lề ngoài */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                zIndex: 30,
                isolation: "isolate",
                perspective: "1200px",
                WebkitPerspective: "1200px",
              }}
            >
              <div
                ref={leftDoorRef}
                className="absolute inset-y-0 left-0 w-1/2 origin-left overflow-hidden border-y border-l border-[#B58E3E]/70 border-r border-r-[#B58E3E]/55 shadow-[0_24px_48px_-14px_rgba(8,10,16,0.72)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/gothic-door-left.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
              </div>

              <div
                ref={rightDoorRef}
                className="absolute inset-y-0 right-0 w-1/2 origin-right overflow-hidden border-y border-r border-[#B58E3E]/70 border-l border-l-[#B58E3E]/55 shadow-[0_24px_48px_-14px_rgba(8,10,16,0.72)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={`${ASSET_BASE}/gothic-door-right.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* LỚP 3 LUỒNG NẮNG MAI VÀNG ẤM (z-32): đồng bộ 1 RAF, không dùng mix-blend-screen */}
            {!reduce && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ zIndex: 32 }}
              >
                <div
                  ref={sunbeam0Ref}
                  className="absolute -top-8 -left-[16%] h-[125%] w-24 origin-top"
                  style={{
                    opacity: 0,
                    transform: "rotate(18deg) scaleY(0.8)",
                    willChange: "transform, opacity",
                    background:
                      "linear-gradient(180deg, rgba(247,227,176,0.34) 0%, rgba(247,227,176,0.10) 58%, rgba(247,227,176,0) 100%)",
                  }}
                />
                <div
                  ref={sunbeam1Ref}
                  className="absolute -top-8 left-[22%] h-[125%] w-28 origin-top"
                  style={{
                    opacity: 0,
                    transform: "rotate(18deg) scaleY(0.8)",
                    willChange: "transform, opacity",
                    background:
                      "linear-gradient(180deg, rgba(247,227,176,0.36) 0%, rgba(247,227,176,0.12) 60%, rgba(247,227,176,0) 100%)",
                  }}
                />
                <div
                  ref={sunbeam2Ref}
                  className="absolute -top-8 left-[58%] h-[125%] w-24 origin-top"
                  style={{
                    opacity: 0,
                    transform: "rotate(18deg) scaleY(0.8)",
                    willChange: "transform, opacity",
                    background:
                      "linear-gradient(180deg, rgba(247,227,176,0.30) 0%, rgba(247,227,176,0.08) 56%, rgba(247,227,176,0) 100%)",
                  }}
                />
              </div>
            )}

            {/* LỚP MỰC CHỮ MẶT CỬA GOTHIC (z-35): đồng bộ 3 hàng tên với Hero & cover.webp */}
            <div
              ref={coverFrontTextRef}
              aria-hidden={isOpening}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between pt-6 pb-6 text-center"
              style={{
                zIndex: 35,
                isolation: "isolate",
                background:
                  "linear-gradient(180deg, rgba(16,20,28,0.82) 0%, rgba(16,20,28,0.42) 48%, rgba(16,20,28,0.78) 100%)",
              }}
            >
              <div className="w-full px-4">
                <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#F7E3B0]">
                  {coverEyebrow}
                </p>
                <h1
                  className="mt-2 text-[26px] font-normal italic leading-[1.08] text-[#FBF8F1]"
                  style={{ fontFamily: TITLE_FONT }}
                >
                  <span className="block whitespace-nowrap">
                    {renderCatholicPersonName(groomName, groomSaintName, GOLD_SAINT_LIGHT)}
                  </span>
                  <span className="my-0.5 block text-[15px] font-normal not-italic text-[#D8BE7A]">
                    &amp;
                  </span>
                  <span className="block whitespace-nowrap">
                    {renderCatholicPersonName(brideName, brideSaintName, GOLD_SAINT_LIGHT)}
                  </span>
                </h1>
                <p className="mt-2 text-[10px] font-medium tracking-[0.22em] text-[#D8BE7A]">
                  {dateParts.dotDate}
                </p>
              </div>

              <div className="w-full px-5">
                <p className="text-[10px] font-medium tracking-[0.24em] uppercase text-[#D8BE7A]">
                  Trân Trọng Kính Mời
                </p>
                <p className="mt-1 text-lg italic text-[#FBF8F1]" style={{ fontFamily: TITLE_FONT }}>
                  {displayGuest}
                </p>
              </div>
            </div>

            {/* LỚP HUY HIỆU THÁNH GIÁ VÀNG KIM MỞ CỔNG (z-60) */}
            <button
              ref={sealWrapRef}
              type="button"
              data-cover-open="true"
              onClick={handleSealOpen}
              aria-label="Chạm Thánh Giá để mở cổng thánh đường"
              className="group absolute top-[57%] left-1/2 flex h-24 w-24 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
              style={{
                zIndex: 60,
                transform: "translate3d(-50%, -50%, 0)",
                willChange: "transform, opacity",
              }}
            >
              {!reduce && !isOpening && (
                <m.span
                  aria-hidden="true"
                  animate={{ scale: [0.92, 1.14, 0.92], opacity: [0.35, 0.68, 0.35] }}
                  transition={{ duration: 2.6, repeat: Infinity }}
                  className="pointer-events-none absolute h-24 w-24 rounded-full"
                  style={{
                    background: "radial-gradient(circle, rgba(247,227,176,0.75) 0%, rgba(181,142,62,0) 70%)",
                  }}
                />
              )}
              <span className="relative z-10 flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[#D8BE7A]/85 bg-[#181E28]/90 shadow-[0_10px_24px_rgba(8,10,16,0.68)] transition-transform duration-300 group-hover:scale-105">
                <img
                  src={`${ASSET_BASE}/cross-gold-emblem.webp`}
                  alt="Huy hiệu Thánh Giá vàng kim"
                  className="h-12 w-12 object-contain"
                />
              </span>
            </button>
          </div>

          <button
            ref={promptBtnRef}
            type="button"
            onClick={handleSealOpen}
            className="relative z-10 mt-6 cursor-pointer appearance-none border-0 bg-transparent px-4 py-2 text-xs italic tracking-[0.16em] text-[#F7E3B0]/90 transition hover:text-white focus:outline-none"
            style={{ fontFamily: TITLE_FONT, willChange: "opacity" }}
          >
            Chạm Thánh Giá để mở cổng thánh đường
          </button>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: KIẾN TRÚC GOTHIC & NGHI THỨC CÔNG GIÁO
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[540px] flex-col">
        {/* 1. HERO THÁNH ĐƯỜNG (`order: -1`) */}
        <section style={{ order: -1 }} className="relative text-center">
          {coverGone && <SanctuaryDust reduce={Boolean(reduce)} />}

          <div
            ref={heroMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <CathedralHeroFrame
              coverEyebrow={coverEyebrow}
              groomName={groomName}
              brideName={brideName}
              groomSaintName={groomSaintName}
              brideSaintName={brideSaintName}
              couplePlain={couplePlain}
              heroPhotoUrl={heroPhotoUrl}
              useHeading={coverGone}
              highPriority={coverGone}
            />
          </div>

          <div
            ref={heroTailRef}
            className={cn("px-5 pb-8", !coverGone && "pointer-events-none", !coverGone && !isOpening && "opacity-0")}
          >
            {data.quote && (
              <p
                className="mx-auto mt-6 max-w-[380px] border-y border-[#D8BE7A]/75 py-4 text-base italic leading-[1.78]"
                style={{ fontFamily: PROSE_FONT, color: CATHEDRAL_INK }}
              >
                {data.quote}
              </p>
            )}

            <p className="mt-5 text-base font-medium" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
              {dateParts.weekday}, {dateParts.dotDate}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: ASH_MUTED }}>
              ({lunarText})
            </p>

            <CathedralCountdown eventDateStr={eventDateStr} />

            <img
              src={`${ASSET_BASE}/divider-lily-gold.webp`}
              alt=""
              aria-hidden="true"
              className="mx-auto mt-7 h-7 w-auto object-contain opacity-90"
            />
          </div>
        </section>

        {coverGone && (
          <>
            {/* 2. FAMILY: HAI HỌ CÔNG GIÁO (IN NGHIÊNG TÊN THÁNH) */}
            {!hiddenSections.has("family") && (
              <section style={{ order: orderOf("family") }} className="px-5 py-6">
                <StandardReveal>
                  <div className="border-2 border-[#B58E3E]/60 bg-white/90 p-1.5 shadow-xs">
                    <div className="border border-[#D8BE7A]/70 px-4 py-6">
                      <div className="grid grid-cols-1 gap-6 divide-y divide-[#D8BE7A]/60 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-y-0">
                        {[
                          isBrideFirst
                            ? { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName }
                            : { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName },
                          isBrideFirst
                            ? { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName }
                            : { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName },
                        ].map((col, idx) => (
                          <div key={col.side} className={cn("text-center", idx === 1 ? "pt-5 sm:pt-0 sm:pl-4" : "sm:pr-4")}>
                            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase" style={{ color: SANCTUARY_GOLD }}>
                              {col.side}
                            </p>
                            <div className="mt-2.5 space-y-1 text-sm" style={{ fontFamily: PROSE_FONT, color: ASH_MUTED }}>
                              {col.parents.map((p, i) => (
                                <p key={i}>{renderCatholicText(p, SANCTUARY_GOLD)}</p>
                              ))}
                            </div>
                            <p className="mt-3 text-xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                              {renderCatholicPersonName(col.name, col.saintName, SANCTUARY_GOLD)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 3. MAP & LITURGY SPLIT: ĐÁ TỐI THÁNH LỄ ↔ NGÀ ẤM TIỆC MỪNG */}
            {!hiddenSections.has("map") && visibleEvents.length > 0 && (
              <section style={{ order: orderOf("map") }} className="px-5 py-7">
                <StandardReveal className="space-y-5">
                  {/* PHẦN I: THÁNH LỄ (NỀN ĐÁ THÁNH ĐƯỜNG TỐI TRANG NGHIÊM) */}
                  {liturgyEvent && (
                    <div
                      className="border border-[#B58E3E]/75 p-2 shadow-md"
                      style={{
                        backgroundColor: CATHEDRAL_STONE,
                        backgroundImage:
                          "radial-gradient(circle at 50% 20%, rgba(181,142,62,0.18) 0%, rgba(29,36,48,0.98) 76%)",
                      }}
                    >
                      <div className="border border-[#B58E3E]/45 px-5 py-6 text-center">
                        <img
                          src={`${ASSET_BASE}/church-line-gold.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="mx-auto mb-3 h-16 w-auto object-contain opacity-95"
                        />
                        <p className="text-[10px] font-semibold tracking-[0.26em] uppercase text-[#D8BE7A]">
                          Phần I · Nghi Thức Thánh Đường
                        </p>
                        <h2 className="mt-1.5 text-3xl font-normal italic text-[#FBF8F1]" style={{ fontFamily: TITLE_FONT }}>
                          {liturgyEvent.title || "Thánh Lễ"}
                        </h2>
                        <p className="mt-2.5 inline-flex items-center gap-1.5 text-base font-medium text-[#E7C878]">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).time || "09:00"} ·{" "}
                            {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).dotDate}
                          </span>
                        </p>
                        {liturgyEvent.venueName && (
                          <p className="mt-2 text-base font-semibold text-[#FBF8F1]">
                            {liturgyEvent.venueName}
                          </p>
                        )}
                        {liturgyEvent.venueAddress && (
                          <p className="mt-1 text-xs leading-relaxed text-[#D9D4C8]/85">
                            {liturgyEvent.venueAddress}
                          </p>
                        )}
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                          {getEventDirectionsUrl(liturgyEvent) && (
                            <a
                              href={getEventDirectionsUrl(liturgyEvent) || undefined}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#B58E3E] bg-[#B58E3E] px-4 text-xs font-semibold text-[#181E28] transition hover:bg-[#D8BE7A]"
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Chỉ Đường Đến Nhà Thờ</span>
                            </a>
                          )}
                          <a
                            href={googleCalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D8BE7A]/70 px-4 text-xs font-medium text-[#FBF8F1] transition hover:bg-white/10"
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lưu Vào Lịch</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {liturgyEvent && receptionEvents.length > 0 && (
                    <img
                      src={`${ASSET_BASE}/divider-lily-gold.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="mx-auto h-6 w-auto object-contain opacity-90"
                    />
                  )}

                  {/* PHẦN II: TIỆC MỪNG CƯỚI (NỀN NGÀ ẤM SÁNG) */}
                  {receptionEvents.map((ev, idx) => {
                    const evParts = formatWeddingDateParts(ev.startsAt || eventDateStr);
                    const dirUrl = getEventDirectionsUrl(ev);
                    const recCalUrl = buildGoogleCalendarUrl({
                      title: `${ev.title || "Tiệc Mừng Cưới"} ${couplePlain}`,
                      eventDateStr: ev.startsAt || eventDateStr,
                      details: data.quote,
                      location: ev.venueName ? `${ev.venueName} - ${ev.venueAddress ?? ""}` : "",
                    });
                    return (
                      <div
                        key={ev.id || `rec-${idx}`}
                        className="border border-[#D8BE7A] bg-[#FFFDF8] p-6 text-center shadow-xs"
                      >
                        <p className="text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ color: ASH_MUTED }}>
                          Phần II · Tiệc Chung Vui
                        </p>
                        <h3 className="mt-1.5 text-2xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                          {ev.title || "Tiệc Mừng Cưới"}
                        </h3>
                        <p className="mt-1.5 text-sm font-medium" style={{ color: SANCTUARY_GOLD }}>
                          {evParts.time || "18:00"} · {evParts.dotDate}
                        </p>
                        {ev.venueName && (
                          <p className="mt-2 text-sm font-semibold" style={{ color: CATHEDRAL_INK }}>
                            {ev.venueName}
                          </p>
                        )}
                        {ev.venueAddress && (
                          <p className="mt-1 text-xs leading-relaxed" style={{ color: ASH_MUTED }}>
                            {ev.venueAddress}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                          {dirUrl && (
                            <a
                              href={dirUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#232A36] px-4 text-xs font-medium text-[#232A36] transition hover:bg-[#232A36] hover:text-white"
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Xem Đường Đi Tiệc Cưới</span>
                            </a>
                          )}
                          <a
                            href={recCalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D8BE7A] px-4 text-xs font-medium text-[#5E6674] transition hover:border-[#B58E3E] hover:text-[#232A36]"
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lưu Vào Lịch</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </StandardReveal>
              </section>
            )}

            {/* 4. STORY: TRANG SÁCH LỄ LẬT 3D */}
            {isStoryVisible && (
              <section style={{ order: orderOf("story") }} className="px-5 py-7">
                <StandardReveal>
                  <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                    Chuyện Chúng Mình
                  </h2>
                  <CathedralLectionaryStory milestones={storyMilestones} sfxMuted={sfxMuted} />
                </StandardReveal>
              </section>
            )}

            {/* 5. DRESSCODE: 5 DẢI VẢI LỤA VÒM GOTHIC */}
            {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
              <section style={{ order: orderOf("dresscode") }} className="px-5 py-6 text-center">
                <StandardReveal>
                  <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                    Sắc Màu Trang Phục
                  </h2>
                  <div className="mt-5 flex flex-wrap items-end justify-center gap-3.5">
                    {dressColors.map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        aria-label={hex}
                        className="h-16 w-10 rounded-t-full border border-[#B58E3E]/85 shadow-[0_6px_14px_-4px_rgba(35,42,54,0.28)]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 6. CALENDAR: KHUNG CHỈ VÀNG KIM & VÒM NGÀY CƯỚI */}
            {!hiddenSections.has("calendar") && (
              <section style={{ order: orderOf("calendar") }} className="px-5 py-7">
                <StandardReveal>
                  <div className="border border-[#B58E3E]/70 bg-[#FFFDF8] p-5 text-center shadow-xs">
                    <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                      Tháng {calGrid.monthText} · {calGrid.yearText}
                    </h2>
                    <CalendarMonthTabs
                      eventMonths={eventMonths}
                      activeMonthKey={activeMonthKey}
                      onSelectMonth={selectMonth}
                      activeClassName="border border-[#B58E3E] bg-[#1D2430] text-[#F7E3B0]"
                      inactiveClassName="border border-[#D8BE7A] bg-[#FAF3E1] text-[#B58E3E] hover:border-[#B58E3E]"
                      sfxMuted={sfxMuted}
                    />
                    <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs" style={{ color: ASH_MUTED }}>
                      {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                        <div key={d} className="py-1 font-semibold tracking-wider" style={{ color: SANCTUARY_GOLD }}>
                          {d}
                        </div>
                      ))}
                      {calGrid.cells.map((cell, idx) => {
                        if (!cell.day) return <div key={`empty-${idx}`} />;
                        const isEvent = cell.events.length > 0 || cell.isPrimary;
                        const isSelected = activeDayInView === cell.day;
                        return (
                          <button
                            key={`day-${cell.day}`}
                            type="button"
                            disabled={!isEvent}
                            onClick={() => isEvent && cell.day && setSelectedCalDay(cell.day)}
                            className={cn(
                              "flex h-9 items-center justify-center text-sm focus:outline-none",
                              isEvent
                                ? cn(
                                    "cursor-pointer rounded-t-full border font-semibold transition",
                                    isSelected
                                      ? "border-[#B58E3E] bg-[#1D2430] text-[#F7E3B0]"
                                      : "border-[#D8BE7A] bg-[#FAF3E1] text-[#B58E3E]",
                                  )
                                : "text-[#232A36]",
                            )}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>

                    {activeCalendarSummary && (
                      <p className="mt-4 border-t border-[#D8BE7A]/55 pt-3 text-xs italic" style={{ fontFamily: PROSE_FONT, color: SANCTUARY_GOLD }}>
                        Ngày {String(activeCalendarSummary.day).padStart(2, "0")}/{calGrid.monthText}:{" "}
                        {activeCalendarSummary.title} ({activeCalendarSummary.time})
                      </p>
                    )}

                    <div className="mt-4">
                      <a
                        href={googleCalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 border border-[#B58E3E] bg-[#1D2430] px-6 text-xs font-semibold tracking-[0.12em] uppercase text-[#FBF8F1] transition hover:bg-[#B58E3E]"
                      >
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lưu Ngày Lễ Vào Lịch</span>
                      </a>
                    </div>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 7. GIFT: TRÁP LỄ ĐÁ THÁNH ĐƯỜNG CĂN GIỮA TUYỆT ĐỐI 0PX */}
            {!hiddenSections.has("gift") && (
              <section style={{ order: orderOf("gift") }} className="px-5 py-7 text-center">
                <StandardReveal>
                  <h2 className="mb-4 text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                    Mừng Hỷ Sự
                  </h2>
                  <CathedralGiftBox
                    giftStage={giftStage}
                    isGiftOpening={isGiftOpening}
                    onGiftClick={handleGiftClick}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 8. RSVP */}
            {!hiddenSections.has("rsvp") && (
              <section style={{ order: orderOf("rsvp") }} className="px-5 py-7">
                <StandardReveal>
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="minimal"
                    customTheme={CATHEDRAL_RSVP_THEME}
                    contained={contained}
                    inviteSlug={inviteSlug}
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

            {/* 9. ALBUM */}
            {!hiddenSections.has("album") && galleryItems.length > 0 && (
              <section data-section-key="album" style={{ order: orderOf("album") }} className="px-5 py-7">
                <StandardReveal>
                  <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                    {data.ui?.galleryTitle || "Khoảnh Khắc Hồng Ân"}
                  </h2>
                  <div className="grid grid-cols-2 gap-3.5">
                    {galleryItems.map((item, idx) => (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className={cn(
                          "group cursor-pointer border border-[#D8BE7A] bg-white p-1.5 text-left transition hover:border-[#B58E3E]",
                          idx === 0 && "col-span-2",
                        )}
                      >
                        <div
                          className={cn(
                            "w-full overflow-hidden",
                            idx === 0 ? "aspect-[4/5] rounded-t-[110px]" : "aspect-[3/4] rounded-t-[72px]",
                          )}
                        >
                          <img
                            src={item.url}
                            alt={item.alt || `Ảnh cưới ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px]" style={{ color: ASH_MUTED }}>
                          <span>#{String(idx + 1).padStart(2, "0")}</span>
                          <Expand className="h-3 w-3" aria-hidden="true" />
                        </div>
                      </button>
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 10. ALBUM QR */}
            {!isFree && !hiddenSections.has("albumQr") && (
              <section style={{ order: orderOf("albumQr") }} className="px-5 py-7">
                <GuestAlbumQr
                  slug={effectiveWeddingSlug}
                  accentColor={SANCTUARY_GOLD}
                  textColor={CATHEDRAL_INK}
                  mutedColor={ASH_MUTED}
                />
              </section>
            )}

            {/* FOOTER (`order: 999`) */}
            <footer style={{ order: 999 }} className="px-6 pt-6 pb-12 text-center">
              <img
                src={`${ASSET_BASE}/divider-lily-gold.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mx-auto mb-4 h-7 w-auto object-contain opacity-90"
              />
              <p className="text-2xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: CATHEDRAL_INK }}>
                {renderCatholicPersonName(groomName, groomSaintName, SANCTUARY_GOLD)}{" "}
                <span className="not-italic" style={{ color: GOLD_LIGHT }}>&amp;</span>{" "}
                {renderCatholicPersonName(brideName, brideSaintName, SANCTUARY_GOLD)}
              </p>
              <p className="mt-1.5 text-xs tracking-[0.2em]" style={{ color: SANCTUARY_GOLD }}>
                {dateParts.dotDate}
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
        coupleName={couplePlain}
        guestName={displayGuest}
        tone="sunset"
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

export default AnhSangThanhDuongTemplate;
