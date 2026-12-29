"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  Expand,
  MapPin,
} from "lucide-react";
import { m } from "motion/react";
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
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/am-ap-nguyen-duong";
const PARCHMENT_BG = "#F7F1E3";
const WALNUT_DARK = "#2B1D15";
const WALNUT_INK = "#3A281E";
const OLIVE_BRANCH = "#4E5E3A";
const BRONZE_GOLD = "#B38440";
const GOLD_BRIGHT = "#E5C687";
const MUTED_SAND = "#6E5A4C";

// Chữ thanh thoát sang trọng chuẩn Châu Âu & Công Giáo (loại bỏ Fraunces nặng thô)
const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const SERIF_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const PROSE_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_STORY: Array<{ year?: string; title: string; content: string }> = [
  {
    year: "2022",
    title: "Ánh Nến Nguyện Đường",
    content: "Gặp nhau trong giờ cầu nguyện buổi tối, giữa không gian tĩnh lặng mùi gỗ thông và ánh nến ấm.",
  },
  {
    year: "2024",
    title: "Đồng Hành Sẻ Chia",
    content: "Trở thành điểm tựa lặng lẽ nhưng vững chãi nhất của nhau sau bao bộn bề cuộc sống.",
  },
  {
    year: "2025",
    title: "Nhẫn Cưới Khắc Lời Nguyện",
    content: "Đôi nhẫn trao tay trước sự chứng giám của song thân hai họ trong buổi chiều tràn đầy ân sủng.",
  },
  {
    year: "2027",
    title: "Chung Một Đức Tin",
    content: "Rất hân hạnh được đón tiếp quý khách đến chung vui trong Thánh lễ và bữa tiệc thân mật.",
  },
];

const CANDLE_DUST_PARTICLES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 17) % 90 + 5}%`,
  size: (idx % 3) + 2,
  duration: 6.5 + (idx % 4) * 1.8,
  delay: (idx * 0.45) % 3.5,
  yDrift: 320 + (idx % 4) * 45,
}));

const CANDLE_EMBERS = [
  { id: "e1", left: "16%", delay: 0.48, dx: -22, dy: -105, size: 4 },
  { id: "e2", left: "28%", delay: 0.54, dx: -10, dy: -135, size: 5 },
  { id: "e3", left: "40%", delay: 0.44, dx: 8, dy: -115, size: 3 },
  { id: "e4", left: "50%", delay: 0.6, dx: -4, dy: -150, size: 5 },
  { id: "e5", left: "61%", delay: 0.5, dx: 14, dy: -122, size: 4 },
  { id: "e6", left: "72%", delay: 0.64, dx: 24, dy: -108, size: 4 },
  { id: "e7", left: "82%", delay: 0.56, dx: 18, dy: -134, size: 3 },
  { id: "e8", left: "34%", delay: 0.68, dx: -14, dy: -145, size: 3 },
];

const CHAPEL_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border border-[#B38440]/50 bg-[#FBF7EE] px-5 py-7 shadow-sm",
  eyebrow: "text-[#B38440]",
  heading: "text-[#3A281E] font-normal italic",
  subtext: "text-[#6E5A4C]",
  card: "border border-[#D5C3A5] bg-white",
  input:
    "border border-[#D5C3A5] bg-white text-[#3A281E] placeholder:text-[#6E5A4C]/60 focus:border-[#4E5E3A]",
  primaryBtn:
    "bg-[#2B1D15] text-[#F7F1E3] hover:bg-[#4E5E3A] tracking-[0.14em] uppercase text-xs font-medium",
  outlineBtn:
    "border border-[#3A281E] text-[#3A281E] hover:bg-[#2B1D15] hover:text-[#F7F1E3]",
  alert: "border border-[#B38440]/45 bg-[#EFE4CC] text-[#3A281E]",
  badge: "bg-[#4E5E3A] text-[#F7F1E3]",
  optionBg: "#FFFFFF",
  optionColor: "#3A281E",
};

/**
 * Hạt bụi ánh nến bay nhẹ chậm rãi (tắt tự động khi useReducedMotion).
 */
function CandlelightDustParticles({ reduce }: { reduce: boolean }) {
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {CANDLE_DUST_PARTICLES.map((p) => (
        <m.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: "-12px",
            width: p.size,
            height: p.size,
            background: "radial-gradient(circle, #FFF5D6 20%, #D99B4E 70%, transparent 100%)",
            boxShadow: "0 0 8px 1px rgba(217,155,78,0.55)",
          }}
          animate={{
            y: [0, -p.yDrift],
            x: [0, (p.id % 2 === 0 ? 1 : -1) * 16, 0],
            opacity: [0, 0.75, 0.9, 0.25, 0],
            scale: [0.6, 1.2, 1, 0.5],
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
 * Khối Hero dùng chung giữa tấm thiệp bay trong phong bì & Hero thật trên trang
 * để đảm bảo phép biến đổi FLIP khớp 1:1 từng pixel, không khựng cục lúc bàn giao.
 */
function ChapelHeroArch({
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
    color: WALNUT_INK,
    fontSynthesis: "none",
  };

  return (
    <div className="px-5 pt-10 text-center">
      <div className="relative mx-auto inline-flex items-center justify-center">
        <img
          src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute h-40 w-40 object-contain opacity-65"
        />
        <img
          src={`${ASSET_BASE}/chapel-engraving-brown.webp`}
          alt=""
          aria-hidden="true"
          className="relative z-10 h-20 w-auto object-contain opacity-95"
        />
      </div>

      <p className="mt-3 text-[11px] font-medium tracking-[0.24em] uppercase" style={{ color: OLIVE_BRANCH }}>
        {coverEyebrow}
      </p>

      {useHeading ? (
        <h1 className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, OLIVE_BRANCH)}</span>
          <span className="my-0.5 block text-2xl font-normal not-italic" style={{ color: BRONZE_GOLD }}>
            &amp;
          </span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, OLIVE_BRANCH)}</span>
        </h1>
      ) : (
        <p className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, OLIVE_BRANCH)}</span>
          <span className="my-0.5 block text-2xl font-normal not-italic" style={{ color: BRONZE_GOLD }}>
            &amp;
          </span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, OLIVE_BRANCH)}</span>
        </p>
      )}

      {heroPhotoUrl && (
        <div className="relative mx-auto mt-7 w-full max-w-[300px]" style={{ aspectRatio: "720 / 920" }}>
          <div
            className="absolute top-[4.8%] right-[12.5%] bottom-[6.2%] left-[12.5%] overflow-hidden bg-[#EDE2CB]"
            style={{
              borderTopLeftRadius: "50% 44%",
              borderTopRightRadius: "50% 44%",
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
            src={`${ASSET_BASE}/arch-frame-wood-olive.webp`}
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
 * Tách đồng hồ đếm ngược thành component con riêng để nhịp tick mỗi 1s không gây
 * re-render component cha trong suốt animation mở thiệp.
 */
function ChapelCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  return (
    <div className="mx-auto mt-6 grid max-w-[330px] grid-cols-4 divide-x divide-[#B38440]/35 border-y border-[#B38440]/40 py-3 text-center">
      {[
        { label: "Ngày", val: countdown.days },
        { label: "Giờ", val: countdown.hours },
        { label: "Phút", val: countdown.minutes },
        { label: "Giây", val: countdown.seconds },
      ].map((u) => (
        <div key={u.label}>
          <p
            className="text-3xl font-medium tabular-nums leading-none"
            style={{ fontFamily: TITLE_FONT, color: OLIVE_BRANCH }}
          >
            {String(u.val).padStart(2, "0")}
          </p>
          <p className="mt-1.5 text-[10px] tracking-[0.16em] uppercase" style={{ color: MUTED_SAND }}>
            {u.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * Nhật Ký Ánh Nến: Trục dọc các mốc năm nguyện đường không đóng hộp rập khuôn;
 * chỉ mốc đang đọc mới sáng quầng nến & nổi giấy mềm.
 */
function CandlelightTimelineStory({
  milestones,
  sfxMuted,
  reduce,
}: {
  milestones: Array<{ year?: string; title: string; content: string }>;
  sfxMuted: boolean;
  reduce: boolean;
}) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(0, milestones.length - 1));

  const handleSelect = (idx: number) => {
    if (idx === safeIdx) return;
    playInteractionSfx("candle-spark", { muted: sfxMuted });
    setActiveIdx(idx);
  };

  return (
    <div className="relative pl-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-3 bottom-3 left-[10px] w-px bg-gradient-to-b from-[#B38440]/20 via-[#B38440]/70 to-[#B38440]/20"
      />

      <div className="divide-y divide-[#B38440]/20">
        {milestones.map((item, idx) => {
          const isActive = idx === safeIdx;
          return (
            <div key={`${item.year || idx}-${item.title}`} className="relative py-2">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-5 -left-6 flex h-[20px] w-[20px] items-center justify-center rounded-full border transition-all duration-300",
                  isActive
                    ? "border-[#D99B4E] bg-[#FFF4D6] shadow-[0_0_12px_rgba(217,155,78,0.85)]"
                    : "border-[#B38440]/45 bg-[#F7F1E3]",
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors duration-300",
                    isActive ? "bg-[#C77D28]" : "bg-[#B38440]/45",
                  )}
                />
              </span>

              <button
                type="button"
                onClick={() => handleSelect(idx)}
                aria-expanded={isActive}
                className={cn(
                  "relative w-full cursor-pointer overflow-hidden text-left transition-all duration-300 focus:outline-none",
                  isActive
                    ? "border border-[#B38440]/60 bg-[#FBF7EE] p-5 shadow-[0_12px_28px_-14px_rgba(43,29,21,0.22)]"
                    : "px-2 py-2.5 opacity-80 hover:opacity-100",
                )}
              >
                {isActive && (
                  <img
                    src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 object-contain opacity-45"
                  />
                )}

                <div className="relative z-10 flex items-baseline justify-between gap-2">
                  <span
                    className="text-[11px] font-medium tracking-[0.2em] uppercase"
                    style={{ color: isActive ? BRONZE_GOLD : MUTED_SAND }}
                  >
                    {item.year || `Mốc ${idx + 1}`}
                  </span>
                  {!isActive && (
                    <span className="text-xs italic" style={{ fontFamily: SERIF_FONT, color: BRONZE_GOLD }}>
                      Chạm thắp nến
                    </span>
                  )}
                </div>

                <h3
                  className={cn(
                    "relative z-10 mt-1 italic transition-all",
                    isActive ? "text-2xl font-medium" : "text-lg font-normal",
                  )}
                  style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}
                >
                  {item.title}
                </h3>

                {isActive && (
                  <m.p
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28 }}
                    className="relative z-10 mt-2.5 text-sm leading-[1.8]"
                    style={{ fontFamily: PROSE_FONT, color: MUTED_SAND }}
                  >
                    {item.content}
                  </m.p>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Thẻ Vải May Đo xòe dáng vòm (Dresscode) — không hardcoded tên màu sai với dữ liệu khách.
 */
function TailoringFabricSwatches({ colors }: { colors: string[] }) {
  return (
    <div className="mt-6 flex items-end justify-center gap-2.5 sm:gap-3.5">
      {colors.slice(0, 5).map((hex, i) => {
        const count = Math.min(colors.length, 5);
        const centerOffset = Math.abs(i - Math.floor(count / 2));
        const liftPx = centerOffset === 0 ? -10 : centerOffset === 1 ? -4 : 0;
        const rotDeg = (i - (count - 1) / 2) * 2.5;
        return (
          <div
            key={`${hex}-${i}`}
            className="flex flex-col items-center"
            style={{ transform: `translateY(${liftPx}px) rotate(${rotDeg}deg)` }}
          >
            <div
              aria-label={`Sắc màu trang phục ${hex}`}
              className="relative flex h-[78px] w-[48px] flex-col items-center rounded-t-full rounded-b-[4px] border border-[#B38440]/60 pt-2.5 shadow-[0_8px_16px_-6px_rgba(43,29,21,0.28)] sm:h-[88px] sm:w-[56px]"
              style={{ backgroundColor: hex }}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-[#B38440] bg-[#F7F1E3] shadow-inner"
              />
              <span
                aria-hidden="true"
                className="mt-auto mb-2 h-px w-6 bg-white/35 mix-blend-overlay"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Phong Thư Niêm Sáp Đồng 3 Trạng Thái trên nền gỗ tối ấm (bỏ icon <Gift /> lucide).
 */
function BronzeWaxGiftParcel({
  stage,
  isOpening,
  reduce,
  onClick,
}: {
  stage: string;
  isOpening: boolean;
  reduce: boolean;
  onClick: () => void;
}) {
  const active = isOpening || stage !== "normal";
  return (
    <div
      className="relative overflow-hidden border border-[#B38440]/55 px-5 py-8 shadow-md"
      style={{
        backgroundColor: WALNUT_DARK,
        backgroundImage:
          "radial-gradient(circle at 50% 45%, rgba(179,132,64,0.2) 0%, rgba(43,29,21,0.98) 78%)",
      }}
    >
      <p
        className="mb-1.5 text-[10px] font-medium tracking-[0.26em] uppercase"
        style={{ color: GOLD_BRIGHT }}
      >
        Trao Gửi Tấm Lòng
      </p>
      <h2
        className="mb-6 text-3xl font-normal italic"
        style={{ fontFamily: TITLE_FONT, color: "#FAF3E4" }}
      >
        Mừng Hỷ Sự
      </h2>

      <button
        type="button"
        onClick={onClick}
        aria-label="Mở phong thư niêm sáp đồng mừng cưới"
        className="group relative mx-auto block w-full max-w-[290px] cursor-pointer text-center focus:outline-none"
      >
        <div
          className="relative overflow-hidden border border-[#B38440]/80 bg-[#F3E8D0] px-4 pt-9 pb-5 shadow-[0_18px_36px_-10px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:-translate-y-0.5"
          style={{
            backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
            backgroundSize: "cover",
          }}
        >
          <m.img
            src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
            alt=""
            aria-hidden="true"
            animate={
              active && !reduce
                ? { opacity: 0.85, scale: 1.3 }
                : { opacity: 0.2, scale: 0.9 }
            }
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0 m-auto h-48 w-48 object-contain"
          />

          {/* Nắp phong thư */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-12 border-b border-[#B38440]/40 bg-[#FAF4E6]/90"
            style={{
              clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              WebkitClipPath: "polygon(0 0, 100% 0, 50% 100%)",
            }}
          />

          {/* Đai gỗ ngang ôm sát 2 mép + Con dấu sáp đồng */}
          <div className="relative z-10 -mx-4 my-2 flex h-9 items-center justify-center">
            <m.img
              src={`${ASSET_BASE}/wood-band-left.webp`}
              alt=""
              aria-hidden="true"
              animate={active && !reduce ? { x: "-60%", opacity: 0 } : { x: "0%", opacity: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="h-8 w-1/2 object-cover shadow-sm"
            />
            <m.img
              src={`${ASSET_BASE}/wood-band-right.webp`}
              alt=""
              aria-hidden="true"
              animate={active && !reduce ? { x: "60%", opacity: 0 } : { x: "0%", opacity: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="h-8 w-1/2 object-cover shadow-sm"
            />

            <m.img
              src={`${ASSET_BASE}/wax-seal-bronze-cross.webp`}
              alt=""
              aria-hidden="true"
              animate={
                active && !reduce
                  ? { scale: 1.15, rotate: 10, y: -4 }
                  : { scale: 1, rotate: 0, y: 0 }
              }
              transition={{ duration: 0.35 }}
              className="pointer-events-none absolute h-12 w-12 object-contain drop-shadow-md"
            />
          </div>

          <p
            className="relative z-10 mt-4 text-sm italic tracking-wide"
            style={{ fontFamily: SERIF_FONT, color: WALNUT_INK }}
          >
            {stage === "glow"
              ? "Đang tháo niêm sáp..."
              : stage === "open"
                ? "Xem thông tin mừng cưới"
                : "Chạm dấu sáp mở phong thư mừng cưới"}
          </p>
        </div>
      </button>
    </div>
  );
}

export function AmApNguyenDuongTemplate({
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
    coverSfx: "chapel-candle-unfold",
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
  } = useStandardGiftBox("wood-wax-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: "Thánh Lễ",
        venueName: "Nguyện Đường Đá Cổ",
        venueAddress: "TP. Đà Lạt",
      }),
    [data.events, data.date],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr = targetEvent?.startsAt || data.date || "2027-05-15T15:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  // Giữ nguyên trạng thái contained trong suốt pha mở để cha đổi contained không làm nhảy chiều cao khung
  const [openingContained, setOpeningContained] = React.useState<boolean | null>(null);
  const effectiveContained = !coverGone && isOpening && openingContained !== null ? openingContained : contained;

  const lunarText = React.useMemo(
    () => formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const groomName = data.couple?.groomName || "Bảo Khang";
  const brideName = data.couple?.brideName || "Ngọc Hân";
  const groomSaintName = data.couple?.groomSaintName?.trim() || undefined;
  const brideSaintName = data.couple?.brideSaintName?.trim() || undefined;
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const couplePlain = stripSaintAsterisks(`${groomName} & ${brideName}`);
  const dressColors = React.useMemo(
    () => getDressColors(data, ["#3A281E", "#4E5E3A", "#B38440", "#E8DAC0", "#FFFFFF"]),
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
      time: parts.time || "15:00",
    };
  }, [calActiveEvent, liturgyEvent, targetEvent, eventDateStr, activeDayInView]);

  const heroArchMeasureRef = React.useRef<HTMLDivElement | null>(null);
  const heroTailRef = React.useRef<HTMLDivElement | null>(null);
  const envelopeStageRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const envBackRef = React.useRef<HTMLDivElement | null>(null);
  const envPocketRef = React.useRef<HTMLDivElement | null>(null);
  const envFlapRef = React.useRef<HTMLDivElement | null>(null);
  const frontFlapRef = React.useRef<HTMLDivElement | null>(null);
  const innerFlapRef = React.useRef<HTMLDivElement | null>(null);
  const leftBandRef = React.useRef<HTMLDivElement | null>(null);
  const rightBandRef = React.useRef<HTMLDivElement | null>(null);
  const sealWrapRef = React.useRef<HTMLButtonElement | null>(null);
  const promptBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const flyingCardRef = React.useRef<HTMLDivElement | null>(null);
  const flyingFrameRef = React.useRef<HTMLDivElement | null>(null);
  const flipGeomRef = React.useRef<FlipGeom | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const measureFlipGeom = React.useCallback((): FlipGeom | null => {
    const stageEl = envelopeStageRef.current;
    const heroEl = heroArchMeasureRef.current;
    if (!stageEl || !heroEl) return null;
    const sRect = stageEl.getBoundingClientRect();
    const hRect = heroEl.getBoundingClientRect();
    if (sRect.width < 10 || hRect.width < 10 || hRect.height < 10) return null;
    const pocketW = Math.max(220, sRect.width - 28);
    const fromScale = pocketW / hRect.width;
    return {
      fromX: 14,
      fromY: 20,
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
      // Pre-layout sẵn thẻ bay ở opacity 1 bên trong túi phong bì để ảnh decode sẵn và 0% flash lúc mở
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
    if (ro && envelopeStageRef.current) ro.observe(envelopeStageRef.current);
    if (ro && heroArchMeasureRef.current) ro.observe(heroArchMeasureRef.current);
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
      if (heroArchMeasureRef.current) heroArchMeasureRef.current.style.opacity = "1";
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
    if (heroArchMeasureRef.current) heroArchMeasureRef.current.style.opacity = "0";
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
      const frontFlapEl = frontFlapRef.current;
      const innerFlapEl = innerFlapRef.current;
      const leftBandEl = leftBandRef.current;
      const rightBandEl = rightBandRef.current;
      const sealEl = sealWrapRef.current;
      const promptEl = promptBtnRef.current;
      const envRefs = [envBackRef.current, envPocketRef.current, envFlapRef.current];

      // 1. Dấu sáp + dòng mời tan gọn 0ms -> 200ms
      const sealT = clamp01(elapsed / 200);
      const sealEase = 1 - Math.pow(1 - sealT, 2);
      if (sealEl) {
        sealEl.style.transform = `translate3d(-50%, -50%, 0) scale(${(1 + 0.14 * sealEase).toFixed(3)}) rotate(${(8 * sealEase).toFixed(2)}deg)`;
        sealEl.style.opacity = (1 - sealEase).toFixed(3);
      }
      if (promptEl) {
        promptEl.style.opacity = (1 - clamp01(elapsed / 160)).toFixed(3);
      }

      // 2. Hai dải đai gỗ óc chó tách mượt sang 2 bên và tan sạch trong 40ms -> 340ms
      const bandT = clamp01((elapsed - 40) / 300);
      const bandEase = 1 - Math.pow(1 - bandT, 3);
      const bandAlpha = 1 - clamp01((elapsed - 110) / 230);
      if (leftBandEl) {
        leftBandEl.style.transform = `translate3d(${(-82 * bandEase).toFixed(2)}%, 0, 0) rotate(${(-2.5 * bandEase).toFixed(2)}deg)`;
        leftBandEl.style.opacity = bandAlpha.toFixed(3);
      }
      if (rightBandEl) {
        rightBandEl.style.transform = `translate3d(${(82 * bandEase).toFixed(2)}%, 0, 0) rotate(${(2.5 * bandEase).toFixed(2)}deg)`;
        rightBandEl.style.opacity = bandAlpha.toFixed(3);
      }

      // 3. Lật nắp V 2 pha WebKit đơn mặt trong cùng RAF (200ms -> 780ms, 0ms đè chớp)
      if (elapsed < 490) {
        const f1 = clamp01((elapsed - 200) / 290);
        const f1Deg = 90 * (f1 * f1);
        if (frontFlapEl) {
          frontFlapEl.style.transform = `rotateX(${f1Deg.toFixed(2)}deg)`;
          frontFlapEl.style.opacity = "1";
        }
        if (innerFlapEl) {
          innerFlapEl.style.opacity = "0";
          innerFlapEl.style.transform = "rotateX(-90deg)";
        }
      } else {
        if (frontFlapEl) frontFlapEl.style.opacity = "0";
        const f2 = clamp01((elapsed - 490) / 290);
        const f2Ease = 1 - Math.pow(1 - f2, 3);
        const f2Deg = -90 * (1 - f2Ease);
        if (innerFlapEl) {
          innerFlapEl.style.transform = `rotateX(${f2Deg.toFixed(2)}deg)`;
          innerFlapEl.style.opacity = "1";
        }
      }

      // 4. Thân phong bì giữ vững tới 920ms rồi hạ êm xuống đáy (920ms -> 1540ms)
      const eu = clamp01((elapsed - 920) / 620);
      const ep = 1 - Math.pow(1 - eu, 3);
      const ey = 215 * ep;
      const eop = eu < 0.28 ? 1 : clamp01(1 - (eu - 0.28) / 0.72);
      for (const el of envRefs) {
        if (el) {
          el.style.transform = `translate3d(0px, ${ey.toFixed(2)}px, 0)`;
          el.style.opacity = eop.toFixed(3);
        }
      }

      // 5. Đường cong Quadratic Bezier C1 liên tục: rút thẳng khỏi túi -> zoom 1:1 vào Hero (360ms -> 1820ms)
      const u = clamp01((elapsed - 360) / 1460);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const p0x = geom.fromX;
        const p0y = geom.fromY;
        const p0s = geom.fromScale;

        const p1x = geom.fromX + (geom.toX - geom.fromX) * 0.35;
        const p1y = geom.fromY - 118;
        const p1s = geom.fromScale * 1.07;

        const p2x = geom.toX;
        const p2y = geom.toY;
        const p2s = 1;

        const cx = 2 * p1x - 0.5 * (p0x + p2x);
        const cy = 2 * p1y - 0.5 * (p0y + p2y);
        const cs = 2 * p1s - 0.5 * (p0s + p2s);

        const invP = 1 - p;
        const x = invP * invP * p0x + 2 * invP * p * cx + p * p * p2x;
        const y = invP * invP * p0y + 2 * invP * p * cy + p * p * p2y;
        const s = invP * invP * p0s + 2 * invP * p * cs + p * p * p2s;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

        // Nội suy mượt cạnh đáy clip về 0px khi thiệp rút khỏi túi (trì hoãn mở đáy để 0px thò dưới túi phong bì)
        const envBottom = geom.stageH - 6 + ey;
        const maxLocalH = (envBottom - y) / Math.max(0.25, s);
        const rawCut = Math.max(0, cardTotalH - maxLocalH);
        const unclipT = clamp01((u - 0.34) / 0.38);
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

        if (heroArchMeasureRef.current) {
          heroArchMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        // Giữ nền giấy kem đặc 100% (chỉ hạ viền & bóng ngoài để nền gỗ tối không loang bóng mờ qua thẻ)
        if (frameEl) {
          const shellU = clamp01((elapsed - 960) / 560);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(179, 132, 64, ${(0.8 * shellAlpha).toFixed(3)})`;
          frameEl.style.boxShadow = `0 18px 36px rgba(20, 12, 6, ${(0.44 * shellAlpha).toFixed(3)})`;
        }
      }

      // 6. Lớp bàn gỗ tối phía sau hòa mượt về 0 sang nền giấy #F7F1E3 (1080ms -> 1780ms)
      if (backdropEl) {
        const bgU = clamp01((elapsed - 1080) / 700);
        const bgAlpha = 1 - bgU * (2 - bgU);
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 7. Phần quote, ngày & đếm ngược dưới Hero hiện mượt sau khi thiệp đáp (1720ms -> 2060ms)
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
      data-template-id="am-ap-nguyen-duong"
      className={cn(
        "relative w-full antialiased selection:bg-[#B38440]/25 selection:text-[#3A281E]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: PARCHMENT_BG,
        color: WALNUT_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Nền giấy da ấm cổ điển */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-75"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Ấm Áp Nguyện Đường"}
          visible={coverGone}
          tone="minbrown"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY 4 PHA: THÁO ĐAI GỖ · LẬT NẮP · BỪNG ÁNH NẾN · RÚT & PHÓNG MƯỢT VÀO HERO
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
          {/* Lớp bàn gỗ óc chó tách riêng để làm mờ dần cuối pha bàn giao */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: WALNUT_DARK,
              backgroundImage:
                "radial-gradient(circle at 50% 44%, rgba(124,84,48,0.42) 0%, rgba(43,29,21,0.98) 74%)",
            }}
          >
            <CandlelightDustParticles reduce={Boolean(reduce)} />
            <m.img
              src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
              alt=""
              aria-hidden="true"
              animate={reduce ? undefined : { opacity: [0.18, 0.36, 0.18], scale: [0.98, 1.05, 0.98] }}
              transition={reduce ? undefined : { duration: 3.6, repeat: Infinity }}
              className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[340px] -translate-x-1/2 object-contain"
            />
          </div>

          {/* Bộ phong bì giấy da mật thư Châu Âu (7 lớp vật lý) */}
          <div ref={envelopeStageRef} className="relative z-10 h-[430px] w-full max-w-[330px]">
            {/* LỚP 1 (z-10): Thân sau phong bì + mặt lót nắp mở điều khiển trực tiếp trong RAF */}
            <div
              ref={envBackRef}
              aria-hidden="true"
              className="absolute inset-0 border border-[#B38440]/60"
              style={{
                zIndex: 10,
                isolation: "isolate",
                willChange: "transform, opacity",
                backgroundColor: "#E8DAC0",
                backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                backgroundSize: "cover",
                boxShadow:
                  "0 6px 14px rgba(10,6,4,0.5), 0 34px 68px -12px rgba(0,0,0,0.82)",
              }}
            >
              {!reduce && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[246px]"
                  style={{ perspective: "1100px", WebkitPerspective: "1100px" }}
                >
                  <div
                    ref={innerFlapRef}
                    className="absolute inset-x-0 bottom-full h-full w-full origin-bottom"
                    style={{
                      ...WEBKIT_BACKFACE_HIDDEN,
                      opacity: 0,
                      transform: "rotateX(-90deg)",
                      willChange: "transform, opacity",
                    }}
                  >
                    <div
                      className="h-full w-full"
                      style={{
                        backgroundColor: "#EADFC7",
                        backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                        backgroundSize: "cover",
                        clipPath: "polygon(0 100%, 0 31%, 50% 0, 100% 31%, 100% 100%)",
                        WebkitClipPath: "polygon(0 100%, 0 31%, 50% 0, 100% 31%, 100% 100%)",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỚP 2 (z-25): Chính Hero dùng chung pre-mount sẵn ở opacity 1 trong túi phong bì (0% flash!) */}
            {!reduce && (
              <div
                ref={flyingCardRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 origin-top-left"
                style={{
                  zIndex: 25,
                  isolation: "isolate",
                  willChange: "transform, opacity",
                }}
              >
                <div
                  ref={flyingFrameRef}
                  className="border border-[#B38440]/80 pb-6"
                  style={{
                    backgroundColor: "#F7F1E3",
                    backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 18px 36px rgba(20,12,6,0.44)",
                  }}
                >
                  <ChapelHeroArch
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

            {/* LỚP 3 (z-30): Túi trước mật thư kín khít dưới mép nắp V vát */}
            <div
              ref={envPocketRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ zIndex: 30, isolation: "isolate", willChange: "transform, opacity" }}
            >
              <div
                className="absolute inset-0 bg-[#EFE2C7]"
                style={{
                  backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                  backgroundSize: "cover",
                  clipPath: "polygon(0 39%, 52% 58%, 0 100%)",
                  WebkitClipPath: "polygon(0 39%, 52% 58%, 0 100%)",
                }}
              />
              <div
                className="absolute inset-0 bg-[#ECE0C4]"
                style={{
                  backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                  backgroundSize: "cover",
                  clipPath: "polygon(100% 39%, 48% 58%, 100% 100%)",
                  WebkitClipPath: "polygon(100% 39%, 48% 58%, 100% 100%)",
                }}
              />
              <div
                className="absolute inset-0 flex flex-col items-center justify-end pb-7 drop-shadow-[0_-4px_10px_rgba(32,20,12,0.14)]"
                style={{
                  backgroundColor: "#F5ECDA",
                  backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                  backgroundSize: "cover",
                  clipPath: "polygon(0 100%, 0 63%, 50% 53%, 100% 63%, 100% 100%)",
                  WebkitClipPath: "polygon(0 100%, 0 63%, 50% 53%, 100% 63%, 100% 100%)",
                }}
              >
                <p
                  className="text-[10px] font-medium tracking-[0.24em] uppercase"
                  style={{ color: BRONZE_GOLD }}
                >
                  Trân Trọng Kính Mời
                </p>
                <p
                  className="mt-1.5 px-6 text-center text-lg italic"
                  style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}
                >
                  {displayGuest}
                </p>
              </div>
            </div>

            {/* LỚP 4 (z-40): 8 đốm lửa nến ấm nhẹ từ khe miệng phong bì (bỏ mix-blend chớp mảng) */}
            {isOpening && !reduce && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-40 h-60 overflow-visible"
              >
                {CANDLE_EMBERS.map((ember) => (
                  <m.span
                    key={ember.id}
                    initial={{ opacity: 0, x: 0, y: 125, scale: 0.6 }}
                    animate={{
                      opacity: [0, 0.72, 0],
                      x: ember.dx,
                      y: 125 + ember.dy,
                      scale: [0.6, 1.1, 0.5],
                    }}
                    transition={{
                      duration: 0.95,
                      delay: ember.delay,
                      ease: "easeOut",
                    }}
                    className="absolute rounded-full bg-[#FFE29A] shadow-[0_0_6px_#F5B841]"
                    style={{
                      left: ember.left,
                      width: ember.size,
                      height: ember.size,
                    }}
                  />
                ))}
              </div>
            )}

            {/* LỚP 5 (z-50): Nắp mật thư hình thang V — xoay trực tiếp trong RAF */}
            <div
              ref={envFlapRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[246px]"
              style={{
                zIndex: 50,
                isolation: "isolate",
                perspective: "1100px",
                WebkitPerspective: "1100px",
                willChange: "transform, opacity",
              }}
            >
              <div
                ref={frontFlapRef}
                className="relative h-full w-full origin-top"
                style={{ ...WEBKIT_BACKFACE_HIDDEN, willChange: "transform, opacity" }}
              >
                <div
                  className="flex h-full w-full flex-col items-center pt-4 drop-shadow-[0_10px_14px_rgba(24,14,8,0.24)]"
                  style={{
                    backgroundColor: "#FAF3E4",
                    backgroundImage: `url(${ASSET_BASE}/bg-warm-parchment.webp)`,
                    backgroundSize: "cover",
                    clipPath: "polygon(0 0, 100% 0, 100% 69%, 50% 100%, 0 69%)",
                    WebkitClipPath: "polygon(0 0, 100% 0, 100% 69%, 50% 100%, 0 69%)",
                  }}
                >
                  <svg
                    viewBox="0 0 330 246"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <polyline
                      points="1,0 1,170 165,244 329,170 329,0"
                      fill="none"
                      stroke="#B38440"
                      strokeWidth="1.4"
                      strokeOpacity="0.65"
                    />
                  </svg>

                  <img
                    src={`${ASSET_BASE}/chapel-engraving-brown.webp`}
                    alt=""
                    aria-hidden="true"
                    className="h-10 w-auto object-contain opacity-90"
                  />
                  <h1
                    className="mt-1.5 px-4 text-center text-[25px] font-medium italic leading-[1.08]"
                    style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}
                  >
                    <span className="block whitespace-nowrap">
                      {renderCatholicPersonName(groomName, groomSaintName, OLIVE_BRANCH)}
                    </span>
                    <span className="my-0.5 block text-[15px] font-normal not-italic text-[#B38440]">
                      &amp;
                    </span>
                    <span className="block whitespace-nowrap">
                      {renderCatholicPersonName(brideName, brideSaintName, OLIVE_BRANCH)}
                    </span>
                  </h1>
                  <p className="mt-1.5 text-[10px] font-medium tracking-[0.22em] uppercase" style={{ color: BRONZE_GOLD }}>
                    {dateParts.dotDate}
                  </p>
                </div>
              </div>
            </div>

            {/* LỚP 6 (z-60): Đai gỗ óc chó NẰM NGANG — đồng bộ RAF */}
            <div className="pointer-events-none absolute top-[57%] -inset-x-1.5 z-60 flex h-[62px] -translate-y-1/2 items-center">
              <div
                ref={leftBandRef}
                className="relative h-full w-1/2 overflow-hidden shadow-[0_8px_16px_-4px_rgba(18,10,6,0.52)]"
                style={{ willChange: "transform, opacity" }}
              >
                <img
                  src={`${ASSET_BASE}/wood-band-left.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/55 to-transparent"
                />
              </div>

              <div
                ref={rightBandRef}
                className="relative h-full w-1/2 overflow-hidden shadow-[0_8px_16px_-4px_rgba(18,10,6,0.52)]"
                style={{ willChange: "transform, opacity" }}
              >
                <img
                  src={`${ASSET_BASE}/wood-band-right.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/55 to-transparent"
                />
              </div>
            </div>

            {/* LỚP 7 (z-70): Con dấu sáp đồng Thánh Giá ngay tâm đai gỗ & chóp nắp V */}
            <button
              ref={sealWrapRef}
              type="button"
              data-cover-open="true"
              onClick={handleSealOpen}
              aria-label="Chạm dấu sáp đồng để mở thiệp"
              className="group absolute top-[57%] left-1/2 z-70 flex h-24 w-24 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
              style={{
                transform: "translate3d(-50%, -50%, 0)",
                willChange: "transform, opacity",
              }}
            >
              {!reduce && !isOpening && (
                <m.img
                  src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
                  alt=""
                  aria-hidden="true"
                  animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.35, 0.72, 0.35] }}
                  transition={{ duration: 2.6, repeat: Infinity }}
                  className="pointer-events-none absolute h-28 w-28 object-contain"
                />
              )}
              <img
                src={`${ASSET_BASE}/wax-seal-bronze-cross.webp`}
                alt="Con dấu sáp đồng"
                className="relative z-10 h-[84px] w-[84px] object-contain drop-shadow-[0_6px_14px_rgba(15,8,4,0.62)] transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          </div>

          <button
            ref={promptBtnRef}
            type="button"
            onClick={handleSealOpen}
            className="relative z-10 mt-6 cursor-pointer appearance-none border-0 bg-transparent px-4 py-2 text-xs italic tracking-[0.16em] text-[#E6CFA3]/95 transition hover:text-[#FFF0CE] focus:outline-none"
            style={{ fontFamily: SERIF_FONT, willChange: "opacity" }}
          >
            Chạm dấu sáp đồng để mở thiệp
          </button>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: GIÁO ĐƯỜNG GỖ ẤM & ÁNH NẾN
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[540px] flex-col">
        {/* 1. HERO NGUYỆN ĐƯỜNG (`order: -1`) */}
        <section style={{ order: -1 }} className="relative text-center">
          {coverGone && <CandlelightDustParticles reduce={Boolean(reduce)} />}

          <div
            ref={heroArchMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <ChapelHeroArch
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
                className="mx-auto mt-6 max-w-[380px] border-y border-[#B38440]/40 py-4 text-base italic leading-[1.78]"
                style={{ fontFamily: SERIF_FONT, color: WALNUT_INK }}
              >
                {data.quote}
              </p>
            )}

            <p className="mt-5 text-xl font-medium italic" style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}>
              {dateParts.weekday}, {dateParts.dotDate}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: MUTED_SAND }}>
              ({lunarText})
            </p>

            <ChapelCountdown eventDateStr={eventDateStr} />

            <img
              src={`${ASSET_BASE}/divider-wheat-cross.webp`}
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
              <div className="border-y border-[#B38440]/40 py-7">
                <div className="grid grid-cols-1 gap-6 divide-y divide-[#B38440]/25 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-y-0">
                  {[
                    isBrideFirst
                      ? { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName }
                      : { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName },
                    isBrideFirst
                      ? { side: "Gia Đình Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName }
                      : { side: "Gia Đình Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName },
                  ].map((col, idx) => (
                    <div key={col.side} className={cn("text-center", idx === 1 ? "pt-5 sm:pt-0 sm:pl-4" : "sm:pr-4")}>
                      <p className="text-[11px] font-medium tracking-[0.22em] uppercase" style={{ color: OLIVE_BRANCH }}>
                        {col.side}
                      </p>
                      <div className="mt-2.5 space-y-1 text-sm" style={{ fontFamily: PROSE_FONT, color: MUTED_SAND }}>
                        {col.parents.map((p, i) => (
                          <p key={i}>{renderCatholicText(p, OLIVE_BRANCH)}</p>
                        ))}
                      </div>
                      <p className="mt-3 text-2xl font-medium italic" style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}>
                        {renderCatholicPersonName(col.name, col.saintName, OLIVE_BRANCH)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </StandardReveal>
          </section>
        )}

        {/* 3. MAP & LITURGY SHEET: TƯƠNG PHẢN GỖ ĐẬM THÁNH LỄ - GIẤY SÁNG TIỆC CƯỚI */}
        {!hiddenSections.has("map") && visibleEvents.length > 0 && (
          <section style={{ order: orderOf("map") }} className="px-5 py-7">
            <StandardReveal>
              <div className="overflow-hidden border border-[#B38440]/65 shadow-md">
                {/* PHẦN I: THÁNH LỄ TRÊN NỀN GỖ ÓC CHÓ TRẦM ẤM */}
                {liturgyEvent && (
                  <div
                    className="p-4 pb-6"
                    style={{
                      backgroundColor: WALNUT_DARK,
                      backgroundImage:
                        "radial-gradient(circle at 50% 25%, rgba(179,132,64,0.22) 0%, rgba(43,29,21,0.98) 78%)",
                    }}
                  >
                    <div className="rounded-t-[140px] border border-[#E5C687]/45 px-5 pt-7 pb-6 text-center">
                      <img
                        src={`${ASSET_BASE}/candlelight-glow-overlay.webp`}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none mx-auto -mb-12 h-24 w-24 object-contain opacity-65"
                      />
                      <p className="text-[10px] font-medium tracking-[0.26em] uppercase" style={{ color: GOLD_BRIGHT }}>
                        Phần I · Nghi Thức Thánh Đường
                      </p>
                      <h2 className="mt-2 text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: "#FAF3E4" }}>
                        {liturgyEvent.title || "Thánh Lễ"}
                      </h2>
                      <p className="mt-2.5 inline-flex items-center gap-1.5 text-sm" style={{ color: GOLD_BRIGHT }}>
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).time || "15:00"} ·{" "}
                          {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).dotDate}
                        </span>
                      </p>
                      {liturgyEvent.venueName && (
                        <p className="mt-2.5 text-base font-medium" style={{ color: "#FAF3E4" }}>
                          {liturgyEvent.venueName}
                        </p>
                      )}
                      {liturgyEvent.venueAddress && (
                        <p className="mt-1 text-xs leading-relaxed text-[#E8DAC0]/80">
                          {liturgyEvent.venueAddress}
                        </p>
                      )}
                      {getEventDirectionsUrl(liturgyEvent) && (
                        <a
                          href={getEventDirectionsUrl(liturgyEvent) || undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5C687] px-5 text-xs font-medium tracking-[0.12em] uppercase text-[#FAF3E4] transition hover:bg-[#E5C687] hover:text-[#2B1D15]"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Chỉ Đường Đến Nhà Thờ</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {liturgyEvent && receptionEvents.length > 0 && (
                  <div className="bg-[#EFE4CC] py-2">
                    <img
                      src={`${ASSET_BASE}/divider-wheat-cross.webp`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="mx-auto h-6 w-auto object-contain opacity-90"
                    />
                  </div>
                )}

                {/* PHẦN II: TIỆC CHUNG VUI NỐI LIỀN TRÊN NỀN GIẤY SÁNG */}
                {receptionEvents.map((ev, idx) => {
                  const evParts = formatWeddingDateParts(ev.startsAt || eventDateStr);
                  const dirUrl = getEventDirectionsUrl(ev);
                  return (
                    <div
                      key={ev.id || `rec-${idx}`}
                      className="bg-[#FBF7EE] px-5 py-6 text-center"
                    >
                      <p className="text-[10px] font-medium tracking-[0.24em] uppercase" style={{ color: OLIVE_BRANCH }}>
                        Phần II · Tiệc Chung Vui
                      </p>
                      <h3 className="mt-1.5 text-2xl font-medium italic" style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}>
                        {ev.title || "Tiệc Mừng Cưới"}
                      </h3>
                      <p className="mt-1 text-xs font-medium" style={{ color: BRONZE_GOLD }}>
                        {evParts.time || "18:00"} · {evParts.dotDate}
                      </p>
                      {ev.venueName && (
                        <p className="mt-2 text-sm font-medium">{ev.venueName}</p>
                      )}
                      {ev.venueAddress && (
                        <p className="mt-0.5 text-xs leading-relaxed" style={{ color: MUTED_SAND }}>
                          {ev.venueAddress}
                        </p>
                      )}
                      {dirUrl && (
                        <a
                          href={dirUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 border border-[#3A281E] px-4 text-xs font-medium transition hover:bg-[#2B1D15] hover:text-[#F7F1E3]"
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

        {/* 4. STORY: NHẬT KÝ ÁNH NẾN TRỤC DỌC */}
        {isStoryVisible && (
          <section style={{ order: orderOf("story") }} className="px-5 py-7">
            <StandardReveal>
              <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT }}>
                Nhật Ký Nguyện Đường
              </h2>
              <CandlelightTimelineStory
                milestones={storyMilestones}
                sfxMuted={sfxMuted}
                reduce={Boolean(reduce)}
              />
            </StandardReveal>
          </section>
        )}

        {/* 5. DRESSCODE: 5 THẺ MẪU VẢI MAY ĐO */}
        {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
          <section style={{ order: orderOf("dresscode") }} className="px-5 py-7 text-center">
            <StandardReveal>
              <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT }}>
                Sắc Màu Trang Phục
              </h2>
              <TailoringFabricSwatches colors={dressColors} />
            </StandardReveal>
          </section>
        )}

        {/* 6. CALENDAR: VÒNG NGUYỆT QUẾ SVG TƯƠNG TÁC */}
        {!hiddenSections.has("calendar") && (
          <section style={{ order: orderOf("calendar") }} className="px-5 py-7">
            <StandardReveal>
              <div className="border-y border-[#B38440]/45 bg-[#FBF7EE]/85 p-5 text-center">
                <h2 className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT }}>
                  Tháng {calGrid.monthText} · {calGrid.yearText}
                </h2>
                <CalendarMonthTabs
                  eventMonths={eventMonths}
                  activeMonthKey={activeMonthKey}
                  onSelectMonth={selectMonth}
                  activeClassName="border border-[#B38440] bg-[#4E5E3A] text-[#FBF7EE]"
                  inactiveClassName="border border-[#B38440]/45 bg-[#FBF7EE] text-[#4E5E3A] hover:bg-[#EFE7D5]"
                  sfxMuted={sfxMuted}
                />
                <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs" style={{ color: MUTED_SAND }}>
                  {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                    <div key={d} className="py-1 font-medium" style={{ color: OLIVE_BRANCH }}>
                      {d}
                    </div>
                  ))}
                  {calGrid.cells.map((cell, idx) => {
                    if (!cell.day) return <div key={`empty-${idx}`} />;
                    const dayNum = cell.day;
                    const isEvent = cell.events.length > 0 || cell.isPrimary;
                    const isSelected = activeDayInView === dayNum && isEvent;
                    return (
                      <button
                        key={`day-${dayNum}`}
                        type="button"
                        disabled={!isEvent}
                        onClick={() => {
                          if (!isEvent) return;
                          playInteractionSfx("candle-spark", { muted: sfxMuted });
                          setSelectedCalDay(dayNum);
                        }}
                        className={cn(
                          "relative flex h-10 items-center justify-center text-sm focus:outline-none",
                          isEvent ? "cursor-pointer font-semibold text-[#3A281E]" : "cursor-default text-[#3A281E]/80",
                        )}
                      >
                        {isEvent && (
                          <svg
                            viewBox="0 0 40 40"
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none absolute inset-0 m-auto h-10 w-10 transition-transform",
                              isSelected ? "scale-105" : "opacity-80",
                            )}
                          >
                            <circle
                              cx="20"
                              cy="20"
                              r="15"
                              fill={isSelected ? "rgba(78,94,58,0.12)" : "none"}
                              stroke={isSelected ? OLIVE_BRANCH : BRONZE_GOLD}
                              strokeWidth="1.7"
                              strokeDasharray="6 3"
                            />
                            <path
                              d="M11 30 C15 34, 25 34, 29 30"
                              fill="none"
                              stroke={OLIVE_BRANCH}
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        )}
                        <span className="relative z-10">{dayNum}</span>
                      </button>
                    );
                  })}
                </div>

                {activeCalendarSummary && (
                  <p className="mt-3 text-xs italic" style={{ fontFamily: SERIF_FONT, color: OLIVE_BRANCH }}>
                    Ngày {String(activeCalendarSummary.day).padStart(2, "0")}: {activeCalendarSummary.title} ({activeCalendarSummary.time})
                  </p>
                )}

                <div className="mt-4">
                  <a
                    href={googleCalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 bg-[#2B1D15] px-6 text-xs font-medium tracking-[0.12em] uppercase text-[#F7F1E3] transition hover:bg-[#4E5E3A]"
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Lưu Ngày Lễ Vào Lịch</span>
                  </a>
                </div>
              </div>
            </StandardReveal>
          </section>
        )}

        {/* 7. GIFT: PHONG THƯ NIÊM SÁP ĐỒNG TRÊN NỀN GỖ ẤM */}
        {!hiddenSections.has("gift") && (
          <section style={{ order: orderOf("gift") }} className="px-5 py-7 text-center">
            <StandardReveal>
              <BronzeWaxGiftParcel
                stage={giftStage}
                isOpening={isGiftOpening}
                reduce={Boolean(reduce)}
                onClick={handleGiftClick}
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
                tone="minbrown"
                customTheme={CHAPEL_RSVP_THEME}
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
              <h2 className="mb-5 text-center text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT }}>
                {data.ui?.galleryTitle || "Khoảnh Khắc Nguyện Đường"}
              </h2>
              <div className="grid grid-cols-2 gap-3.5">
                {galleryItems.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className={cn(
                      "group cursor-pointer border border-[#B38440]/65 bg-[#FBF7EE] p-1.5 text-left",
                      idx < 2 && "rounded-t-[76px]",
                    )}
                  >
                    <div
                      className={cn(
                        "aspect-[3/4] w-full overflow-hidden",
                        idx < 2 && "rounded-t-[70px]",
                      )}
                    >
                      <img
                        src={item.url}
                        alt={item.alt || `Ảnh cưới ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px]" style={{ color: MUTED_SAND }}>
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
              accentColor={OLIVE_BRANCH}
              textColor={WALNUT_INK}
              mutedColor={MUTED_SAND}
            />
          </section>
        )}

        {/* FOOTER (`order: 999`) */}
        <footer style={{ order: 999 }} className="px-6 pt-6 pb-12 text-center">
          <img
            src={`${ASSET_BASE}/divider-wheat-cross.webp`}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="mx-auto mb-4 h-7 w-auto object-contain opacity-90"
          />
          <p className="text-3xl font-normal italic" style={{ fontFamily: TITLE_FONT, color: WALNUT_INK }}>
            {couplePlain}
          </p>
          <p className="mt-1.5 text-xs" style={{ color: MUTED_SAND }}>
            Xin hiệp ý cầu nguyện và chung vui cùng gia đình chúng tôi!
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
        tone="minbrown"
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

export default AmApNguyenDuongTemplate;
