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

const ASSET_BASE = "/templates/thien-thanh-hoa-hue";
const MARIAN_DARK = "#17324F";
const MARIAN_DEEP = "#1A3656";
const MARIAN_BLUE = "#245485";
const SAPPHIRE_INK = "#192C44";
const WATERCOLOR_BG = "#F4F8FC";
const SLATE_MUTED = "#5A6D84";
const SILVER_BLUE = "#9BB8D4";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const PROSE_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_STORY: Array<{ year?: string; title: string; content: string }> = [
  {
    year: "2022",
    title: "Ánh Sáng Đêm Thánh Ca",
    content: "Lần đầu đứng cạnh nhau trong ca đoàn giáo xứ, chung lời ca ngợi bình an và dịu dàng.",
  },
  {
    year: "2024",
    title: "Đồng Hành Giữa Sóng Gió",
    content: "Những chuyến thiện nguyện xa cùng nhau giúp cả hai hiểu thế nào là yêu thương vô vị lợi.",
  },
  {
    year: "2026",
    title: "Lời Xin Vâng Trọn Đời",
    content: "Cúi đầu tạ ơn vì món quà kỳ diệu nhất là tìm thấy người đồng hành trọn kiếp.",
  },
  {
    year: "2027",
    title: "Hiệp Dâng Thánh Lễ",
    content: "Trước bàn thờ hoa huệ trắng tinh khôi, tụi mình chính thức nên duyên vợ chồng.",
  },
];

const PEARL_DUST_PARTICLES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 17) % 90 + 5}%`,
  size: (idx % 3) + 2,
  duration: 6.4 + (idx % 4) * 1.7,
  delay: (idx * 0.42) % 3.4,
  yDrift: 310 + (idx % 4) * 42,
}));

const PETAL_BURST_MOTES = [
  { id: "m1", left: "18%", delay: 0.24, dx: -38, dy: -96, size: 5 },
  { id: "m2", left: "32%", delay: 0.28, dx: -18, dy: -128, size: 4 },
  { id: "m3", left: "44%", delay: 0.22, dx: 6, dy: -112, size: 3 },
  { id: "m4", left: "54%", delay: 0.3, dx: 22, dy: -136, size: 5 },
  { id: "m5", left: "66%", delay: 0.26, dx: 38, dy: -102, size: 4 },
  { id: "m6", left: "78%", delay: 0.32, dx: 26, dy: -120, size: 3 },
  { id: "m7", left: "26%", delay: 0.34, dx: -26, dy: -140, size: 4 },
  { id: "m8", left: "60%", delay: 0.36, dx: 14, dy: -144, size: 3 },
];

const MARIAN_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border border-[#9BB8D4]/55 bg-[#FAFDFE] px-5 py-7 shadow-sm",
  eyebrow: "text-[#245485]",
  heading: "text-[#192C44] font-normal italic",
  subtext: "text-[#5A6D84]",
  card: "border border-[#C7DCEF] bg-white",
  input:
    "border border-[#C7DCEF] bg-white text-[#192C44] placeholder:text-[#5A6D84]/60 focus:border-[#245485]",
  primaryBtn:
    "bg-[#1A3656] text-[#F4F8FC] hover:bg-[#245485] tracking-[0.14em] uppercase text-xs font-medium",
  outlineBtn:
    "border border-[#245485] text-[#245485] hover:bg-[#245485] hover:text-white",
  alert: "border border-[#9BB8D4]/50 bg-[#E5EFF8] text-[#192C44]",
  badge: "bg-[#245485] text-white",
  optionBg: "#FFFFFF",
  optionColor: "#192C44",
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
 * Bụi ánh sáng ngọc trai bay nhẹ (tự tắt khi useReducedMotion).
 */
function PearlescentDust({ reduce }: { reduce: boolean }) {
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {PEARL_DUST_PARTICLES.map((p) => (
        <m.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: "-12px",
            width: p.size,
            height: p.size,
            background: "radial-gradient(circle, #FFFFFF 25%, #A7CBEF 75%, transparent 100%)",
            boxShadow: "0 0 8px 1px rgba(167,203,239,0.5)",
          }}
          animate={{
            y: [0, -p.yDrift],
            x: [0, (p.id % 2 === 0 ? 1 : -1) * 14, 0],
            opacity: [0, 0.72, 0.88, 0.25, 0],
            scale: [0.6, 1.15, 1, 0.5],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Khối Hero dùng chung cho tấm thiệp FLIP và Hero thật trên trang để đảm bảo khớp 1:1 pixel.
 */
function MarianHeroFrame({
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
    color: SAPPHIRE_INK,
    fontSynthesis: "none",
  };

  return (
    <div className="px-5 pt-10 text-center">
      <div className="relative mx-auto inline-flex items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-32 w-32 rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(199,220,239,0.58) 0%, rgba(244,248,252,0) 72%)",
          }}
        />
        <img
          src={`${ASSET_BASE}/church-watercolor-blue.webp`}
          alt=""
          aria-hidden="true"
          className="relative z-10 h-20 w-auto object-contain opacity-95"
        />
      </div>

      <p className="mt-3 text-[11px] font-medium tracking-[0.24em] uppercase" style={{ color: MARIAN_BLUE }}>
        {coverEyebrow}
      </p>

      {useHeading ? (
        <h1 className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, MARIAN_BLUE)}</span>
          <span className="my-0.5 block text-2xl font-normal not-italic text-[#7FA6CC]">&amp;</span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, MARIAN_BLUE)}</span>
        </h1>
      ) : (
        <p className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, MARIAN_BLUE)}</span>
          <span className="my-0.5 block text-2xl font-normal not-italic text-[#7FA6CC]">&amp;</span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, MARIAN_BLUE)}</span>
        </p>
      )}

      {heroPhotoUrl && (
        <div className="relative mx-auto mt-6 w-full max-w-[310px]" style={{ aspectRatio: "3 / 4" }}>
          <div className="absolute top-[10.2%] right-[13.5%] bottom-[9.8%] left-[12.2%] overflow-hidden rounded-[14px] bg-[#E5EFF8]">
            <img
              src={heroPhotoUrl}
              alt={couplePlain}
              loading="eager"
              fetchPriority={highPriority ? "high" : undefined}
              className="h-full w-full object-cover"
            />
          </div>
          <img
            src={`${ASSET_BASE}/lily-floral-frame.webp`}
            alt=""
            aria-hidden="true"
            className="pointer-events-none relative z-10 h-full w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

/**
 * Tách đồng hồ đếm ngược thành component con riêng để nhịp tick mỗi 1s không bao giờ
 * gây re-render component cha trong suốt animation mở thiệp.
 */
function MarianCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  return (
    <div className="mx-auto mt-6 grid max-w-[330px] grid-cols-4 divide-x divide-[#245485]/20 border-y border-[#9BB8D4]/55 py-3 text-center">
      {[
        { label: "Ngày", val: countdown.days },
        { label: "Giờ", val: countdown.hours },
        { label: "Phút", val: countdown.minutes },
        { label: "Giây", val: countdown.seconds },
      ].map((u) => (
        <div key={u.label}>
          <p className="text-3xl font-medium tabular-nums leading-none" style={{ fontFamily: TITLE_FONT, color: MARIAN_BLUE }}>
            {String(u.val).padStart(2, "0")}
          </p>
          <p className="mt-1.5 text-[10px] tracking-[0.16em] uppercase" style={{ color: SLATE_MUTED }}>
            {u.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * Bưu thiếp màu nước lật 3D WebKit hai mặt, chọn mốc trực tiếp qua thanh năm mảnh.
 */
function WatercolorPostcardStory({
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
    <div className="mx-auto w-full max-w-[370px]">
      {milestones.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center justify-center gap-5 border-b border-[#9BB8D4]/45 pb-2 sm:gap-6">
          {milestones.map((item, i) => {
            const active = i === safeIdx;
            return (
              <button
                key={`${item.year || i}-${item.title}`}
                type="button"
                onClick={() => selectYear(i)}
                className={cn(
                  "min-h-[40px] cursor-pointer appearance-none border-b-2 bg-transparent px-2 pb-1.5 text-xl italic transition focus:outline-none",
                  active
                    ? "border-[#245485] font-medium text-[#192C44]"
                    : "border-transparent font-normal text-[#4E647D] hover:text-[#245485]",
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
          aria-label="Lật bưu thiếp kỷ niệm"
          className="relative block min-h-[248px] w-full cursor-pointer appearance-none bg-transparent p-0 text-left focus:outline-none"
          style={{
            ...WEBKIT_3D_PRESERVE,
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Mặt trước */}
          <div
            className={cn(
              "relative z-10 flex min-h-[248px] flex-col justify-between border border-[#9BB8D4]/75 bg-[#FAFDFE] p-6 shadow-[0_14px_30px_-14px_rgba(23,50,79,0.22)]",
              flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
              backgroundSize: "cover",
              transform: "rotateY(0deg) translateZ(1px)",
            }}
          >
            <div className="flex items-center justify-between" style={{ color: MARIAN_BLUE }}>
              <span
                className="text-xl font-medium italic tracking-wide"
                style={{ fontFamily: TITLE_FONT }}
              >
                {current.year || "2027"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs" style={{ color: SLATE_MUTED }}>
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Chạm để lật
              </span>
            </div>

            <div className="my-4 border-y border-[#9BB8D4]/45 py-4 text-center">
              <h3 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                {current.title}
              </h3>
            </div>

            <div className="flex items-center justify-center">
              <img
                src={`${ASSET_BASE}/divider-lily-cross.webp`}
                alt=""
                aria-hidden="true"
                className="h-6 w-auto object-contain opacity-90"
              />
            </div>
          </div>

          {/* Mặt sau */}
          <div
            className={cn(
              "absolute inset-0 flex min-h-[248px] flex-col items-center justify-center border border-[#9BB8D4]/75 bg-[#E7F0F9] p-6 text-center shadow-[0_14px_30px_-14px_rgba(23,50,79,0.22)]",
              !flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              transform: "rotateY(180deg) translateZ(1px)",
            }}
          >
            <p className="text-base italic leading-[1.78]" style={{ fontFamily: PROSE_FONT, color: SAPPHIRE_INK }}>
              “{current.content}”
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium" style={{ color: MARIAN_BLUE }}>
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
 * Hộp quà lụa xanh thiên thanh thắt nơ satin ngang & con dấu ngọc trai.
 */
function SatinLilyGiftBox({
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
      className="mx-auto flex w-full max-w-[340px] flex-col items-center border border-[#9BB8D4]/55 px-5 py-7 text-center shadow-lg"
      style={{
        backgroundColor: MARIAN_DEEP,
        backgroundImage:
          "radial-gradient(circle at 50% 24%, rgba(126,178,228,0.28) 0%, rgba(23,50,79,0.98) 76%)",
      }}
    >
      <button
        type="button"
        onClick={onGiftClick}
        aria-label="Mở hộp quà lụa xanh thiên thanh"
        className="group relative mx-auto block h-40 w-[224px] cursor-pointer appearance-none border-0 bg-transparent p-0 focus:outline-none"
      >
        {/* Thân hộp giấy ngọc trai xanh nhạt căn giữa tuyệt đối */}
        <div
          className="absolute inset-x-3 bottom-1.5 h-24 overflow-hidden border border-[#9BB8D4]/80 bg-[#EDF5FC] shadow-md"
          style={{
            backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
            backgroundSize: "cover",
          }}
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 border-x border-[#9BB8D4]/55 bg-[#9BB8D4]/20"
          />
        </div>

        {/* Nắp hộp trượt nhẹ lên khi mở */}
        <m.div
          animate={
            giftStage !== "normal"
              ? { y: -16, rotate: -2 }
              : { y: 0, rotate: 0 }
          }
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-0 top-4 h-14 border border-[#9BB8D4] bg-[#F5FAFF] shadow-[0_6px_14px_rgba(10,24,42,0.28)]"
          style={{
            backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
            backgroundSize: "cover",
          }}
        >
          {/* Hai dải lụa satin xanh ngang căn đối xứng qua tâm */}
          <div className="pointer-events-none absolute top-1/2 inset-x-0 flex h-9 -translate-y-1/2 items-center overflow-hidden">
            <m.img
              src={`${ASSET_BASE}/silk-ribbon-left.webp`}
              alt=""
              aria-hidden="true"
              animate={isGiftOpening ? { x: -24, opacity: 0.25 } : { x: 0, opacity: 0.96 }}
              transition={{ duration: 0.4 }}
              className="h-full w-1/2 object-cover object-right"
            />
            <m.img
              src={`${ASSET_BASE}/silk-ribbon-right.webp`}
              alt=""
              aria-hidden="true"
              animate={isGiftOpening ? { x: 24, opacity: 0.25 } : { x: 0, opacity: 0.96 }}
              transition={{ duration: 0.4 }}
              className="h-full w-1/2 object-cover object-left"
            />
          </div>

          <m.img
            src={`${ASSET_BASE}/wax-seal-cross-white.webp`}
            alt=""
            aria-hidden="true"
            animate={isGiftOpening ? { scale: 1.18 } : { scale: 1 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-12 w-12 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_4px_10px_rgba(16,38,66,0.38)]"
          />
        </m.div>
      </button>

      <button
        type="button"
        onClick={onGiftClick}
        className="mt-4 inline-flex min-h-[42px] cursor-pointer appearance-none items-center justify-center whitespace-nowrap border border-[#C7DCEF]/80 bg-[#142C47] px-6 text-xs font-medium tracking-[0.14em] uppercase text-[#F4F8FC] transition hover:bg-[#F4F8FC] hover:text-[#17324F]"
      >
        {giftStage === "open" ? "Đang Mở Quà..." : "Gửi Lời Chúc & Mừng Cưới"}
      </button>
    </div>
  );
}

export function ThienThanhHoaHueTemplate({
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
    coverSfx: "lily-silk-ribbon",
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
  } = useStandardGiftBox("lily-satin-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: "Thánh Lễ",
        venueName: "Nhà Thờ Đức Bà",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr = targetEvent?.startsAt || data.date || "2027-05-15T09:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  // Giữ nguyên trạng thái contained trong suốt pha đang mở thiệp để cha đổi contained không làm giật chiều cao khung
  const [openingContained, setOpeningContained] = React.useState<boolean | null>(null);
  const effectiveContained = !coverGone && isOpening && openingContained !== null ? openingContained : contained;

  const lunarText = React.useMemo(
    () => formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const groomName = data.couple?.groomName || "Hoàng Nam";
  const brideName = data.couple?.brideName || "Bảo Ngọc";
  const groomSaintName = data.couple?.groomSaintName?.trim() || undefined;
  const brideSaintName = data.couple?.brideSaintName?.trim() || undefined;
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const couplePlain = stripSaintAsterisks(`${groomName} & ${brideName}`);
  const dressColors = React.useMemo(
    () => getDressColors(data, ["#1B3D63", "#5B8EC2", "#B8D4EC", "#E8F1F9", "#FFFFFF"]),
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
  const leftRibbonRef = React.useRef<HTMLDivElement | null>(null);
  const rightRibbonRef = React.useRef<HTMLDivElement | null>(null);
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
    const cardInsideW = Math.max(220, sRect.width - 20);
    const fromScale = cardInsideW / hRect.width;
    return {
      fromX: 10,
      fromY: 14,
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
      // Pre-layout sẵn thẻ bay ở opacity 1 bên dưới 2 cánh cửa để ảnh decode sẵn và 0% flash lúc mở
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
      // Đồng bộ lại đích (toX, toY) trong 180ms đầu sau khi container cha ổn định chiều cao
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
      const leftRibEl = leftRibbonRef.current;
      const rightRibEl = rightRibbonRef.current;
      const sealEl = sealWrapRef.current;
      const promptEl = promptBtnRef.current;
      const frontTextEl = coverFrontTextRef.current;

      // 1. Dấu sáp + chữ bìa + dòng mời tắt gọn TRƯỚC khi cửa mở (0ms -> 200ms)
      const sealT = clamp01(elapsed / 200);
      const sealEase = 1 - Math.pow(1 - sealT, 2);
      if (sealEl) {
        sealEl.style.transform = `translate3d(-50%, -50%, 0) scale(${(1 + 0.14 * sealEase).toFixed(3)}) rotate(${(8 * sealEase).toFixed(2)}deg)`;
        sealEl.style.opacity = (1 - sealEase).toFixed(3);
      }
      if (promptEl) {
        promptEl.style.opacity = (1 - clamp01(elapsed / 160)).toFixed(3);
      }
      if (frontTextEl) {
        frontTextEl.style.opacity = (1 - clamp01(elapsed / 180)).toFixed(3);
      }

      // 2. Hai dải lụa satin ngang tuột nhẹ và tan gọn trong lòng thiệp (30ms -> 220ms, max ±48%)
      const ribT = clamp01((elapsed - 30) / 220);
      const ribEase = 1 - Math.pow(1 - ribT, 3);
      const ribAlpha = 1 - clamp01((elapsed - 60) / 160);
      if (leftRibEl) {
        leftRibEl.style.transform = `translate3d(${(-48 * ribEase).toFixed(2)}%, 0, 0) rotate(${(-2 * ribEase).toFixed(2)}deg)`;
        leftRibEl.style.opacity = (0.98 * ribAlpha).toFixed(3);
      }
      if (rightRibEl) {
        rightRibEl.style.transform = `translate3d(${(48 * ribEase).toFixed(2)}%, 0, 0) rotate(${(2 * ribEase).toFixed(2)}deg)`;
        rightRibEl.style.opacity = (0.98 * ribAlpha).toFixed(3);
      }

      // 3. Hai cánh cửa vellum xoay mở mượt lộ ngay tấm thiệp đã sẵn sàng bên trong (200ms -> 860ms)
      const doorT = clamp01((elapsed - 200) / 660);
      const doorEase = 1 - Math.pow(1 - doorT, 3);
      const angle = 110 * doorEase;
      const doorFade = 1 - clamp01((elapsed - 620) / 360);
      if (leftDoorEl) {
        leftDoorEl.style.transform = `rotateY(-${angle.toFixed(2)}deg)`;
        leftDoorEl.style.opacity = doorFade.toFixed(3);
      }
      if (rightDoorEl) {
        rightDoorEl.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
        rightDoorEl.style.opacity = doorFade.toFixed(3);
      }

      // 4. Thẻ Hero dùng chung giữ 100% opacity, tiến thẳng C1 mượt về khớp 1:1 Hero thật (380ms -> 1820ms)
      const u = clamp01((elapsed - 380) / 1440);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const x = geom.fromX + (geom.toX - geom.fromX) * p;
        const y = geom.fromY + (geom.toY - geom.fromY) * p;
        const s = geom.fromScale + (1 - geom.fromScale) * p;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

        // Nội suy mượt cạnh đáy clip về 0px khi cánh cửa mở ra
        const stageBottom = geom.stageH - 6;
        const maxLocalH = (stageBottom - y) / Math.max(0.25, s);
        const rawCut = Math.max(0, cardTotalH - maxLocalH);
        const unclipT = clamp01((u - 0.08) / 0.4);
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

        const handedOff = elapsed >= 1860;
        cEl.style.opacity = handedOff ? "0" : "1";

        if (heroMeasureRef.current) {
          heroMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        if (frameEl) {
          // Giữ nền giấy màu nước đặc 100% (không hạ alpha nền khi backdrop tối còn phía sau để tránh bóng xám mờ)
          const shellU = clamp01((elapsed - 920) / 560);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(155, 184, 212, ${(0.75 * shellAlpha).toFixed(3)})`;
          frameEl.style.boxShadow = `0 18px 36px rgba(16, 38, 66, ${(0.32 * shellAlpha).toFixed(3)})`;
        }
      }

      // 5. Lớp nền xanh Marian trầm sâu tan mượt sang giấy màu nước #F4F8FC (1080ms -> 1780ms)
      if (backdropEl) {
        const bgU = clamp01((elapsed - 1080) / 700);
        const bgAlpha = 1 - bgU * (2 - bgU);
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 6. Phần trích dẫn, ngày lễ & đếm ngược dưới Hero hiện mượt sau khi thiệp đáp (1720ms -> 2060ms)
      if (heroTailRef.current) {
        const tu = clamp01((elapsed - 1720) / 340);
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
      data-template-id="thien-thanh-hoa-hue"
      className={cn(
        "relative w-full antialiased selection:bg-[#245485]/20 selection:text-[#192C44]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: WATERCOLOR_BG,
        color: SAPPHIRE_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Giấy màu nước thiên thanh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-80"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Thiên Thanh Hoa Huệ"}
          visible={coverGone}
          tone="flowery"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY GATEFOLD: THÁO LỤA SATIN · MỞ CÁNH VELLUM 3D · PHÓNG TO FLIP 1:1 HERO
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
          {/* Backdrop xanh Marian trầm sâu tách riêng để làm mờ dần cuối pha bàn giao */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: MARIAN_DARK,
              backgroundImage:
                "radial-gradient(circle at 50% 42%, rgba(88,144,202,0.34) 0%, rgba(23,50,79,0.98) 76%)",
            }}
          >
            <PearlescentDust reduce={Boolean(reduce)} />
          </div>

          {/* Bộ thiệp cổng hai cánh lụa thiên thanh */}
          <div ref={gateStageRef} className="relative z-10 h-[440px] w-full max-w-[332px]">
            {/* LỚP THẺ BAY FLIP (z-15): luôn mount sẵn ở opacity 1 sau cánh cửa, ảnh đã decode sẵn (0% flash!) */}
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
                  className="border border-[#9BB8D4]/80 pb-6"
                  style={{
                    backgroundColor: WATERCOLOR_BG,
                    backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 18px 36px rgba(16, 38, 66, 0.32)",
                  }}
                >
                  <MarianHeroFrame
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

            {/* LỚP CÁNH CỬA VELLUM 3D (z-30): hai cánh mở xoay đối xứng đồng bộ trong RAF */}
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
              {/* Cánh trái */}
              <div
                ref={leftDoorRef}
                className="absolute inset-y-0 left-0 w-1/2 origin-left border-y border-l border-[#9BB8D4]/80 border-r border-r-[#9BB8D4]/45 shadow-[0_24px_48px_-14px_rgba(10,24,42,0.65)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundColor: "#F5F9FD",
                  backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
                  backgroundSize: "cover",
                }}
              />
              {/* Cánh phải */}
              <div
                ref={rightDoorRef}
                className="absolute inset-y-0 right-0 w-1/2 origin-right border-y border-r border-[#9BB8D4]/80 border-l border-l-[#9BB8D4]/45 shadow-[0_24px_48px_-14px_rgba(10,24,42,0.65)]"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundColor: "#F5F9FD",
                  backgroundImage: `url(${ASSET_BASE}/bg-watercolor-blue-paper.webp)`,
                  backgroundSize: "cover",
                }}
              />
            </div>

            {/* LỚP MỰC CHỮ BÌA TRƯỚC (z-35): đồng bộ 3 hàng tên với Hero & cover.webp */}
            <div
              ref={coverFrontTextRef}
              aria-hidden={isOpening}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between border border-[#9BB8D4]/55 pt-6 pb-7 text-center"
              style={{ zIndex: 35, isolation: "isolate" }}
            >
              <div className="w-full px-4">
                <img
                  src={`${ASSET_BASE}/church-watercolor-blue.webp`}
                  alt=""
                  aria-hidden="true"
                  className="mx-auto h-11 w-auto object-contain opacity-95"
                />
                <p
                  className="mt-2 text-[10px] font-medium tracking-[0.22em] uppercase"
                  style={{ color: MARIAN_BLUE }}
                >
                  {coverEyebrow}
                </p>
                <h1
                  className="mt-2 text-[26px] font-medium italic leading-[1.08]"
                  style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}
                >
                  <span className="block whitespace-nowrap">
                    {renderCatholicPersonName(groomName, groomSaintName, MARIAN_BLUE)}
                  </span>
                  <span className="my-0.5 block text-[15px] font-normal not-italic text-[#7FA6CC]">
                    &amp;
                  </span>
                  <span className="block whitespace-nowrap">
                    {renderCatholicPersonName(brideName, brideSaintName, MARIAN_BLUE)}
                  </span>
                </h1>
                <p
                  className="mt-2 text-[10px] font-medium tracking-[0.22em]"
                  style={{ color: SLATE_MUTED }}
                >
                  {dateParts.dotDate}
                </p>
              </div>

              <div className="w-full px-5">
                <p
                  className="text-[10px] font-medium tracking-[0.24em] uppercase"
                  style={{ color: MARIAN_BLUE }}
                >
                  Trân Trọng Kính Mời
                </p>
                <p
                  className="mt-1 text-lg italic"
                  style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}
                >
                  {displayGuest}
                </p>
              </div>
            </div>

            {/* LỚP HẠT NGỌC TRAI DỊU NHẸ KHI MỞ CỬA (z-40) */}
            {isOpening && !reduce && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-12 z-40 h-56 overflow-visible"
              >
                {PETAL_BURST_MOTES.map((mote) => (
                  <m.span
                    key={mote.id}
                    initial={{ opacity: 0, x: 0, y: 165, scale: 0.6 }}
                    animate={{
                      opacity: [0, 0.65, 0],
                      x: mote.dx,
                      y: 165 + mote.dy,
                      scale: [0.6, 1.1, 0.5],
                    }}
                    transition={{ duration: 0.9, delay: mote.delay, ease: "easeOut" }}
                    className="absolute rounded-full bg-[#E8F4FF] shadow-[0_0_6px_#9DC8F0]"
                    style={{ left: mote.left, width: mote.size, height: mote.size }}
                  />
                ))}
              </div>
            )}

            {/* LỚP DẢI LỤA SATIN NẰM NGANG (z-50) — đồng bộ 1 RAF */}
            <div
              className="pointer-events-none absolute top-[58%] -inset-x-2 flex h-[56px] -translate-y-1/2 items-center"
              style={{ zIndex: 50 }}
            >
              <div
                ref={leftRibbonRef}
                className="h-full w-1/2"
                style={{ opacity: 0.98, willChange: "transform, opacity" }}
              >
                <img
                  src={`${ASSET_BASE}/silk-ribbon-left.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain object-right drop-shadow-[0_6px_12px_rgba(23,50,79,0.34)]"
                />
              </div>
              <div
                ref={rightRibbonRef}
                className="h-full w-1/2"
                style={{ opacity: 0.98, willChange: "transform, opacity" }}
              >
                <img
                  src={`${ASSET_BASE}/silk-ribbon-right.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain object-left drop-shadow-[0_6px_12px_rgba(23,50,79,0.34)]"
                />
              </div>
            </div>

            {/* LỚP CON DẤU SÁP NGỌC TRAI THÁNH GIÁ (z-60) */}
            <button
              ref={sealWrapRef}
              type="button"
              data-cover-open="true"
              onClick={handleSealOpen}
              aria-label="Chạm dấu sáp ngọc trai để mở thiệp"
              className="group absolute top-[58%] left-1/2 flex h-24 w-24 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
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
                    background: "radial-gradient(circle, rgba(220,236,252,0.85) 0%, rgba(155,184,212,0) 70%)",
                  }}
                />
              )}
              <img
                src={`${ASSET_BASE}/wax-seal-cross-white.webp`}
                alt="Con dấu sáp ngọc trai"
                className="relative z-10 h-[84px] w-[84px] object-contain drop-shadow-[0_8px_16px_rgba(16,38,66,0.45)] transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          </div>

          <button
            ref={promptBtnRef}
            type="button"
            onClick={handleSealOpen}
            className="relative z-10 mt-6 cursor-pointer appearance-none border-0 bg-transparent px-4 py-2 text-xs italic tracking-[0.16em] text-[#DCEAF8]/90 transition hover:text-white focus:outline-none"
            style={{ fontFamily: TITLE_FONT, willChange: "opacity" }}
          >
            Chạm dấu sáp ngọc trai để mở thiệp
          </button>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: MÀU NƯỚC THIÊN THANH & HOA HUỆ TRẮNG
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[540px] flex-col">
        {/* 1. HERO THIÊN THANH (`order: -1`) */}
        <section style={{ order: -1 }} className="relative text-center">
          {coverGone && <PearlescentDust reduce={Boolean(reduce)} />}

          <div
            ref={heroMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <MarianHeroFrame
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
                className="mx-auto mt-6 max-w-[380px] border-y border-[#9BB8D4]/55 py-4 text-base italic leading-[1.78]"
                style={{ fontFamily: PROSE_FONT, color: SAPPHIRE_INK }}
              >
                {data.quote}
              </p>
            )}

            <p className="mt-5 text-xl font-medium italic" style={{ fontFamily: TITLE_FONT, color: MARIAN_BLUE }}>
              {dateParts.weekday}, {dateParts.dotDate}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: SLATE_MUTED }}>
              ({lunarText})
            </p>

            <MarianCountdown eventDateStr={eventDateStr} />

            <img
              src={`${ASSET_BASE}/divider-lily-cross.webp`}
              alt=""
              aria-hidden="true"
              className="mx-auto mt-7 h-7 w-auto object-contain opacity-90"
            />
          </div>
        </section>

        {coverGone && (
          <>
            {/* 2. FAMILY: TRANG SÁCH LỄ HAI HỌ */}
            {!hiddenSections.has("family") && (
              <section style={{ order: orderOf("family") }} className="px-5 py-6">
                <StandardReveal>
                  <div className="border-y border-[#9BB8D4]/55 py-7">
                    <div className="grid grid-cols-1 gap-6 divide-y divide-[#9BB8D4]/35 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-y-0">
                      {[
                        isBrideFirst
                          ? { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName }
                          : { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName },
                        isBrideFirst
                          ? { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName }
                          : { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName },
                      ].map((col, idx) => (
                        <div key={col.side} className={cn("text-center", idx === 1 ? "pt-5 sm:pt-0 sm:pl-4" : "sm:pr-4")}>
                          <p className="text-[11px] font-medium tracking-[0.22em] uppercase" style={{ color: MARIAN_BLUE }}>
                            {col.side}
                          </p>
                          <div className="mt-2.5 space-y-1 text-sm" style={{ fontFamily: PROSE_FONT, color: SLATE_MUTED }}>
                            {col.parents.map((p, i) => (
                              <p key={i}>{renderCatholicText(p, MARIAN_BLUE)}</p>
                            ))}
                          </div>
                          <p className="mt-3 text-2xl font-medium italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                            {renderCatholicPersonName(col.name, col.saintName, MARIAN_BLUE)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 3. MAP & LITURGY SPLIT: TƯƠNG PHẢN XANH MARIAN ĐẬM - GIẤY SÁNG */}
            {!hiddenSections.has("map") && visibleEvents.length > 0 && (
              <section style={{ order: orderOf("map") }} className="px-5 py-7">
                <StandardReveal>
                  <div className="overflow-hidden border border-[#9BB8D4]/70 shadow-md">
                    {liturgyEvent && (
                      <div
                        className="p-4 pb-6"
                        style={{
                          backgroundColor: MARIAN_DEEP,
                          backgroundImage:
                            "radial-gradient(circle at 50% 25%, rgba(126,178,228,0.28) 0%, rgba(23,50,79,0.98) 78%)",
                        }}
                      >
                        <div className="rounded-t-[140px] border border-[#C7DCEF]/40 px-5 pt-7 pb-6 text-center">
                          <img
                            src={`${ASSET_BASE}/church-watercolor-blue.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            className="mx-auto mb-3 h-14 w-auto object-contain opacity-95 drop-shadow-[0_4px_12px_rgba(199,220,239,0.35)]"
                          />
                          <p className="text-[10px] font-medium tracking-[0.26em] uppercase text-[#C7DCEF]">
                            Phần I · Nghi Thức Thánh Đường
                          </p>
                          <h2 className="mt-2 text-3xl font-normal italic text-[#F4F8FC]" style={{ fontFamily: TITLE_FONT }}>
                            {liturgyEvent.title || "Thánh Lễ"}
                          </h2>
                          <p className="mt-2.5 inline-flex items-center gap-1.5 text-sm text-[#C7DCEF]">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).time || "09:00"} ·{" "}
                              {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).dotDate}
                            </span>
                          </p>
                          {liturgyEvent.venueName && (
                            <p className="mt-2.5 text-base font-medium text-[#F4F8FC]">{liturgyEvent.venueName}</p>
                          )}
                          {liturgyEvent.venueAddress && (
                            <p className="mt-1 text-xs leading-relaxed text-[#DCEAF8]/80">
                              {liturgyEvent.venueAddress}
                            </p>
                          )}
                          {getEventDirectionsUrl(liturgyEvent) && (
                            <a
                              href={getEventDirectionsUrl(liturgyEvent) || undefined}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 border border-[#C7DCEF] px-5 text-xs font-medium tracking-[0.12em] uppercase text-[#F4F8FC] transition hover:bg-[#F4F8FC] hover:text-[#17324F]"
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Chỉ Đường Đến Nhà Thờ</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {liturgyEvent && receptionEvents.length > 0 && (
                      <div className="bg-[#E7F0F9] py-2">
                        <img
                          src={`${ASSET_BASE}/divider-lily-cross.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="mx-auto h-6 w-auto object-contain opacity-90"
                        />
                      </div>
                    )}

                    {receptionEvents.map((ev, idx) => {
                      const evParts = formatWeddingDateParts(ev.startsAt || eventDateStr);
                      const dirUrl = getEventDirectionsUrl(ev);
                      return (
                        <div
                          key={ev.id || `rec-${idx}`}
                          className={cn(
                            "bg-[#FAFDFE] px-6 py-6 text-center",
                            idx > 0 && "border-t border-[#9BB8D4]/40",
                          )}
                        >
                          <p className="text-[10px] font-medium tracking-[0.24em] uppercase" style={{ color: SLATE_MUTED }}>
                            Phần II · Tiệc Chung Vui
                          </p>
                          <h3 className="mt-2 text-2xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                            {ev.title || "Tiệc Mừng Cưới"}
                          </h3>
                          <p className="mt-1.5 text-sm font-medium" style={{ color: MARIAN_BLUE }}>
                            {evParts.time || "18:00"} · {evParts.dotDate}
                          </p>
                          {ev.venueName && (
                            <p className="mt-2 text-sm font-medium" style={{ color: SAPPHIRE_INK }}>{ev.venueName}</p>
                          )}
                          {ev.venueAddress && (
                            <p className="mt-1 text-xs leading-relaxed" style={{ color: SLATE_MUTED }}>
                              {ev.venueAddress}
                            </p>
                          )}
                          {dirUrl && (
                            <a
                              href={dirUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 border border-[#245485] px-5 text-xs font-medium text-[#245485] transition hover:bg-[#245485] hover:text-white"
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Xem Đường Đi Tiệc Cưới</span>
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 4. STORY: BƯU THIẾP MÀU NƯỚC LẬT 3D */}
            {isStoryVisible && (
              <section style={{ order: orderOf("story") }} className="px-5 py-7">
                <StandardReveal>
                  <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                    Chuyện Chúng Mình
                  </h2>
                  <WatercolorPostcardStory milestones={storyMilestones} sfxMuted={sfxMuted} />
                </StandardReveal>
              </section>
            )}

            {/* 5. DRESSCODE: 5 DẢI LỤA CẮT ĐUÔI ÉN */}
            {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
              <section style={{ order: orderOf("dresscode") }} className="px-5 py-6 text-center">
                <StandardReveal>
                  <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                    Sắc Màu Trang Phục
                  </h2>
                  <div className="mx-auto mt-5 flex max-w-[300px] items-start justify-center gap-3.5 border-t border-[#9BB8D4]/75 pt-0">
                    {dressColors.map((hex, i) => (
                      <div key={`${hex}-${i}`} className="flex flex-col items-center">
                        <span
                          aria-label={hex}
                          className="block h-14 w-10 shadow-[0_6px_12px_-4px_rgba(23,50,79,0.28)]"
                          style={{
                            backgroundColor: hex,
                            border: hex.toUpperCase() === "#FFFFFF" ? "1px solid #C7DCEF" : undefined,
                            clipPath: "polygon(0 0, 100% 0, 100% 82%, 50% 100%, 0 82%)",
                            WebkitClipPath: "polygon(0 0, 100% 0, 100% 82%, 50% 100%, 0 82%)",
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 6. CALENDAR: VÒNG CỌ MÀU NƯỚC HỮU CƠ & CHỌN NGÀY XEM GIỜ */}
            {!hiddenSections.has("calendar") && (
              <section style={{ order: orderOf("calendar") }} className="px-5 py-7">
                <StandardReveal>
                  <div className="border border-[#9BB8D4]/65 bg-[#FAFDFE] p-5 text-center shadow-sm">
                    <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: MARIAN_BLUE }}>
                      Tháng {calGrid.monthText} · {calGrid.yearText}
                    </h2>
                    <CalendarMonthTabs
                      eventMonths={eventMonths}
                      activeMonthKey={activeMonthKey}
                      onSelectMonth={selectMonth}
                      activeClassName="border border-[#1A3656] bg-[#1A3656] text-[#F4F8FC]"
                      inactiveClassName="border border-[#9BB8D4] bg-[#EEF5FC] text-[#1A3656] hover:border-[#1A3656]"
                      sfxMuted={sfxMuted}
                    />
                    <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs" style={{ color: SLATE_MUTED }}>
                      {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                        <div key={d} className="py-1 font-medium tracking-wider">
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
                              "relative flex h-9 items-center justify-center text-sm focus:outline-none",
                              isEvent ? "cursor-pointer font-semibold text-[#192C44]" : "text-[#5A6D84]",
                            )}
                          >
                            {isEvent && (
                              <svg viewBox="0 0 40 40" aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto h-9 w-9">
                                <circle cx="20" cy="20" r="14" fill={isSelected ? "#DCECFB" : "#EEF5FC"} />
                                <ellipse
                                  cx="20"
                                  cy="20"
                                  rx="15.5"
                                  ry="13.5"
                                  transform="rotate(-14 20 20)"
                                  fill="none"
                                  stroke={MARIAN_BLUE}
                                  strokeWidth="1.5"
                                />
                                <ellipse
                                  cx="20.5"
                                  cy="19.5"
                                  rx="13.8"
                                  ry="15.2"
                                  transform="rotate(22 20.5 19.5)"
                                  fill="none"
                                  stroke={SILVER_BLUE}
                                  strokeWidth="1.1"
                                  strokeOpacity="0.85"
                                />
                              </svg>
                            )}
                            <span className="relative z-10">{cell.day}</span>
                          </button>
                        );
                      })}
                    </div>

                    {activeCalendarSummary && (
                      <p className="mt-4 border-t border-[#9BB8D4]/45 pt-3 text-xs italic" style={{ fontFamily: PROSE_FONT, color: MARIAN_BLUE }}>
                        Ngày {String(activeCalendarSummary.day).padStart(2, "0")}/{calGrid.monthText}: {activeCalendarSummary.title} ({activeCalendarSummary.time})
                      </p>
                    )}

                    <div className="mt-4">
                      <a
                        href={googleCalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 bg-[#1A3656] px-6 text-xs font-medium tracking-[0.12em] uppercase text-[#F4F8FC] transition hover:bg-[#245485]"
                      >
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lưu Ngày Lễ Vào Lịch</span>
                      </a>
                    </div>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 7. GIFT: HỘP QUÀ LỤA XANH THIÊN THANH & DẤU SÁP NGỌC TRAI */}
            {!hiddenSections.has("gift") && (
              <section style={{ order: orderOf("gift") }} className="px-5 py-7 text-center">
                <StandardReveal>
                  <h2 className="mb-4 text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                    Mừng Hỷ Sự
                  </h2>
                  <SatinLilyGiftBox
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
                    tone="flowery"
                    customTheme={MARIAN_RSVP_THEME}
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
                  <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: SAPPHIRE_INK }}>
                    {data.ui?.galleryTitle || "Khoảnh Khắc Bình An"}
                  </h2>
                  <div className="grid grid-cols-2 gap-3.5">
                    {galleryItems.map((item, idx) => (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="group cursor-pointer border border-[#9BB8D4]/55 bg-[#FAFDFE] p-1.5 text-left shadow-sm transition hover:border-[#245485]"
                      >
                        <div className={cn("w-full overflow-hidden", idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/5]")}>
                          <img
                            src={item.url}
                            alt={item.alt || `Ảnh cưới ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px]" style={{ color: SLATE_MUTED }}>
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
                  accentColor={MARIAN_BLUE}
                  textColor={SAPPHIRE_INK}
                  mutedColor={SLATE_MUTED}
                />
              </section>
            )}

            {/* FOOTER (`order: 999`) */}
            <footer style={{ order: 999 }} className="px-6 pt-6 pb-12 text-center">
              <img
                src={`${ASSET_BASE}/divider-lily-cross.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mx-auto mb-4 h-7 w-auto object-contain opacity-90"
              />
              <p className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: MARIAN_BLUE }}>
                {couplePlain}
              </p>
              <p className="mt-1.5 text-xs" style={{ color: SLATE_MUTED }}>
                Nguyện xin ân sủng và bình an luôn đồng hành cùng quý gia đình!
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
        tone="flowery"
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

export default ThienThanhHoaHueTemplate;
