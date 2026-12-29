"use client";

import * as React from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  Heart,
  MapPin,
  RotateCw,
} from "lucide-react";
import { m } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import type { GiftBoxStage } from "@/hooks/useGiftBoxInteraction";
import {
  getEventDirectionsUrl,
  getNearestUpcomingEvent,
  getVisibleEventsForGuest,
} from "@/lib/events";
import { playInteractionSfx } from "@/lib/sfx";
import {
  cn,
  formatLunarDateClean,
  formatWeddingDateParts,
} from "@/lib/utils";
import type {
  TemplatePhotoItem,
  WeddingEvent,
  WeddingPlan,
} from "@/lib/wedding-types";
import { useWeddingCountdown } from "@/templates/shared/useCountdown";
import type { WeddingTemplateProps } from "../types";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import {
  TemplateRsvpSection,
  type TemplateRsvpCustomTheme,
} from "../shared/TemplateRsvpSection";
import {
  buildGoogleCalendarUrl,
  CalendarMonthTabs,
  getDressColors,
  splitParents,
  StandardReveal,
  useMultiMonthCalendar,
  useStandardCoverLifecycle,
  useStandardGiftBox,
  WEBKIT_3D_PRESERVE,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/net-ve-chung-doi";
const CREAM_PAPER = "#FDFBF7";
const ROSE_ACCENT = "#C86B74";
const ROSE_SOFT = "#FCEEEF";
const SAGE_LEAF = "#688270";
const SAGE_SOFT = "#EEF4EF";
const COCOA_INK = "#3E3028";
const COCOA_MUTED = "#78675E";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const SERIF_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const HAND_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_DRESS_COLORS = [
  "#D97D86",
  "#688270",
  "#F7E7CE",
  "#D9C3B0",
  "#FFFFFF",
];

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
  {
    year: "2022",
    title: "Lần Đầu Gặp Gỡ",
    content:
      "Chiều mưa bên hiên tiệm sách cũ, chiếc ô nhỏ nghiêng qua lại bỗng trở thành lý do cho một lời chào.",
  },
  {
    year: "2024",
    title: "Chuyến Đi Đà Lạt",
    content:
      "Cùng nhau lạc giữa rừng thông sương sớm, chợt nhận ra nơi nào có bạn cũng là nhà.",
  },
  {
    year: "2026",
    title: "Lời Cầu Hôn Nhỏ",
    content:
      "Không pháo hoa ồn ào, chỉ có một nhành hoa dại và lời hứa nắm tay qua mọi mùa nắng mưa.",
  },
  {
    year: "2027",
    title: "Về Chung Một Nhà",
    content:
      "Viết tiếp quyển nhật ký thanh xuân bằng một lễ cưới ấm áp cùng gia đình và những người thương.",
  },
];

const CHIBI_EVENT_STICKERS = [
  `${ASSET_BASE}/chibi-welcome.webp`,
  `${ASSET_BASE}/chibi-ring.webp`,
  `${ASSET_BASE}/chibi-toast.webp`,
];

const STORYBOOK_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "rounded-[28px] bg-white/90 px-4 py-7 shadow-[0_14px_30px_-14px_rgba(62,48,40,0.14)] sm:px-5",
  eyebrow: "text-[#C86B74]",
  heading: "text-[#3E3028] font-bold",
  subtext: "text-[#78675E]",
  card: "rounded-2xl border border-[#F4C2C2] bg-[#FDFBF7]",
  input:
    "rounded-xl border border-[#E5D6D2] bg-white text-[#3E3028] placeholder:text-[#78675E]/60 focus:border-[#C86B74]",
  primaryBtn:
    "rounded-full bg-[#C86B74] text-white hover:opacity-90 font-semibold shadow-sm min-h-[46px]",
  outlineBtn:
    "rounded-full border border-[#688270] text-[#688270] hover:bg-[#688270] hover:text-white min-h-[46px]",
  alert: "rounded-2xl border border-[#F4C2C2] bg-[#FCEEEF] text-[#3E3028]",
  badge: "bg-[#FCEEEF] text-[#C86B74]",
  optionBg: "#FFFFFF",
  optionColor: "#3E3028",
};

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Dò ancestor cuộn gần nhất (tương thích ?embed=1 và trang /mau/...). */
function findNearestScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = el?.parentElement ?? null;
  const view = el?.ownerDocument.defaultView ?? window;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = view.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/** Thanh tiến độ màu hồng đất mảnh ở mép trên khi đọc nhật ký (0 React setState, hủy RAF khi unmount). */
function StorybookHeartBar({
  contained,
  reduce,
}: {
  contained: boolean;
  reduce: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const barRef = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    const hostEl = hostRef.current;
    const barEl = barRef.current;
    if (!hostEl || !barEl) return;

    const scrollRoot = findNearestScrollParent(hostEl);
    let rafId = 0;

    const syncBar = () => {
      rafId = 0;
      let progress = 0;
      if (scrollRoot) {
        const max = scrollRoot.scrollHeight - scrollRoot.clientHeight;
        progress = max > 4 ? clamp01(scrollRoot.scrollTop / max) : 0;
      } else {
        const doc = hostEl.ownerDocument;
        const win = doc.defaultView ?? window;
        const max =
          doc.documentElement.scrollHeight -
          (win.innerHeight || doc.documentElement.clientHeight);
        const top = win.scrollY || doc.documentElement.scrollTop || 0;
        progress = max > 4 ? clamp01(top / max) : 0;
      }
      barEl.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const scheduleSync = () => {
      if (reduce) {
        syncBar();
        return;
      }
      if (rafId) return;
      rafId = requestAnimationFrame(syncBar);
    };

    syncBar();
    const target = scrollRoot ?? (hostEl.ownerDocument.defaultView ?? window);
    target.addEventListener("scroll", scheduleSync, { passive: true });
    target.addEventListener("resize", scheduleSync, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      target.removeEventListener("scroll", scheduleSync);
      target.removeEventListener("resize", scheduleSync);
    };
  }, [contained, reduce]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none z-30 h-[2.5px] bg-[#C86B74]/15",
        contained
          ? "sticky top-0 w-full"
          : "fixed top-0 left-1/2 w-full max-w-[540px] -translate-x-1/2",
      )}
    >
      <span
        ref={barRef}
        className="block h-full w-full origin-left bg-[#C86B74]"
        style={{
          transform: "scaleX(0)",
          willChange: reduce ? undefined : "transform",
        }}
      />
    </div>
  );
}

/** Đếm ngược 4 sticker nghiêng tách riêng để không re-render vòng RAF mở phong bì. */
function StickerCountdown({
  eventDateStr,
  coverGone,
  reduce,
}: {
  eventDateStr: string;
  coverGone: boolean;
  reduce: boolean;
}) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const stickers = [
    { label: "Ngày", val: countdown.days, bg: ROSE_SOFT, rot: "-rotate-2" },
    { label: "Giờ", val: countdown.hours, bg: SAGE_SOFT, rot: "rotate-2" },
    { label: "Phút", val: countdown.minutes, bg: ROSE_SOFT, rot: "-rotate-1" },
    { label: "Giây", val: countdown.seconds, bg: SAGE_SOFT, rot: "rotate-2" },
  ];

  return (
    <div className="mx-auto mt-6 grid max-w-[330px] grid-cols-4 gap-2.5">
      {stickers.map((item, idx) => {
        const padded = String(item.val).padStart(2, "0");
        return (
          <m.div
            key={item.label}
            initial={
              coverGone && !reduce
                ? { scale: 0.88, opacity: 0.5, y: 8 }
                : false
            }
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{
              duration: 0.42,
              delay: coverGone ? idx * 0.05 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn(
              "rounded-2xl py-2.5 shadow-[0_6px_14px_rgba(62,48,40,0.08)]",
              item.rot,
            )}
            style={{ backgroundColor: item.bg }}
          >
            <m.p
              key={padded}
              initial={reduce ? false : { y: -4, scale: 1.06, opacity: 0.6 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="text-2xl font-bold tabular-nums"
              style={{ fontFamily: HAND_FONT, color: COCOA_INK }}
            >
              {padded}
            </m.p>
            <p className="text-[11px] font-medium" style={{ color: COCOA_MUTED }}>
              {item.label}
            </p>
          </m.div>
        );
      })}
    </div>
  );
}

/** Thẻ Polaroid lật 3D WebKit-safe (tab 1 hàng, hỗ trợ ảnh riêng từng mốc, mặt sau viết tay). */
function PolaroidStoryDeck({
  milestones,
  sfxMuted,
  reduce,
}: {
  milestones: Array<{
    year?: string;
    title: string;
    content: string;
    imageUrl?: string;
  }>;
  sfxMuted: boolean;
  reduce: boolean;
}) {
  const [idx, setIdx] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);

  const safeIdx = Math.min(idx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];

  const stepTo = (next: number) => {
    const bounded = (next + milestones.length) % milestones.length;
    if (bounded === safeIdx) return;
    playInteractionSfx("polaroid-flip", { muted: sfxMuted });
    setFlipped(false);
    setIdx(bounded);
  };

  return (
    <div className="mx-auto w-full max-w-[345px]">
      {milestones.length > 1 && (
        <div
          className={cn(
            "mb-4",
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
            const yearLabel =
              item.year?.trim() || `Kỷ niệm ${String(i + 1).padStart(2, "0")}`;
            return (
              <button
                key={`${item.title}-${i}`}
                type="button"
                onClick={() => stepTo(i)}
                className={cn(
                  "min-h-[38px] cursor-pointer truncate rounded-full px-2 text-xs font-semibold transition focus:outline-none",
                  isActive
                    ? "bg-[#C86B74] text-white shadow-xs"
                    : "border border-[#E5D6D2] bg-white/85 text-[#78675E] hover:text-[#3E3028]",
                )}
                style={{ fontFamily: HAND_FONT }}
              >
                {yearLabel}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          playInteractionSfx("polaroid-flip", { muted: sfxMuted });
          setFlipped((f) => !f);
        }}
        aria-label="Lật thẻ Polaroid kỷ niệm"
        className="block w-full cursor-pointer text-left focus:outline-none"
        style={{ perspective: "1050px", WebkitPerspective: "1050px" }}
      >
        {/* Inner <div> bắt buộc thay cho <button> để iOS/macOS WebKit không làm phẳng transform-style: preserve-3d */}
        <div
          className="relative min-h-[272px] w-full"
          style={{
            ...WEBKIT_3D_PRESERVE,
            transform: reduce
              ? flipped
                ? "rotateY(180deg)"
                : "rotateY(0deg)"
              : flipped
                ? "rotateY(180deg)"
                : "rotateY(0deg) rotate(-1deg)",
            transition: reduce
              ? "transform 0.2s ease-out"
              : "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Mặt trước: Khung ảnh Polaroid viết tay */}
          <div
            className={cn(
              "relative flex min-h-[272px] flex-col justify-between bg-white p-4 pb-6 shadow-[0_14px_30px_-10px_rgba(62,48,40,0.16)]",
              flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              transform: "rotateY(0deg) translateZ(1px)",
              zIndex: flipped ? 0 : 2,
            }}
          >
            <div
              className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-lg p-4"
              style={{
                backgroundColor: safeIdx % 2 === 0 ? ROSE_SOFT : SAGE_SOFT,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-block max-w-[140px] truncate rounded-full bg-white/90 px-3 py-0.5 text-sm font-semibold"
                  style={{ fontFamily: HAND_FONT, color: ROSE_ACCENT }}
                >
                  {current.year?.trim() || "2027"}
                </span>
                <span
                  className="inline-flex shrink-0 items-center gap-1 text-xs"
                  style={{ fontFamily: HAND_FONT, color: COCOA_MUTED }}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Lật mặt sau
                </span>
              </div>

              {current.imageUrl?.trim() && (
                <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-md border border-white/80 bg-white">
                  <img
                    src={current.imageUrl.trim()}
                    alt={current.title || "Kỷ niệm"}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_18%]"
                  />
                </div>
              )}

              <div className="mt-3 flex items-end justify-between gap-2">
                <h3
                  className="min-w-0 flex-1 text-xl font-bold leading-snug break-words sm:text-2xl"
                  style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                >
                  {current.title || "Trang Viết Chung Đôi"}
                </h3>
                <img
                  src={
                    CHIBI_EVENT_STICKERS[safeIdx % CHIBI_EVENT_STICKERS.length]
                  }
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none h-11 w-11 shrink-0 object-contain opacity-95"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between px-1">
              <span
                className="text-base"
                style={{ fontFamily: HAND_FONT, color: COCOA_INK }}
              >
                Trang nhật ký số {String(safeIdx + 1).padStart(2, "0")}
              </span>
              <Heart
                className="h-4 w-4"
                style={{ color: ROSE_ACCENT }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Mặt sau: Lời thủ thỉ viết tay */}
          <div
            className={cn(
              "absolute inset-0 flex min-h-[272px] flex-col items-center justify-center bg-[#FFF9F5] p-6 text-center shadow-[0_14px_30px_-10px_rgba(62,48,40,0.16)]",
              !flipped && "pointer-events-none",
            )}
            style={{
              ...WEBKIT_BACKFACE_HIDDEN,
              transform: "rotateY(180deg) translateZ(1px)",
              zIndex: flipped ? 2 : 0,
            }}
          >
            <img
              src={`${ASSET_BASE}/divider-olive-bow.webp`}
              alt=""
              aria-hidden="true"
              className="mb-3 h-7 w-auto object-contain"
            />
            <p
              className="text-base italic leading-relaxed break-words sm:text-lg"
              style={{ fontFamily: SERIF_FONT, color: COCOA_INK }}
            >
              “{current.content}”
            </p>
            <span
              className="mt-4 inline-flex items-center gap-1.5 text-sm"
              style={{ fontFamily: HAND_FONT, color: ROSE_ACCENT }}
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Chạm để lật lại ảnh
            </span>
          </div>
        </div>
      </button>

      {milestones.length > 1 && (
        <div className="mt-4 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => stepTo(safeIdx - 1)}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 rounded-full bg-white px-4 text-sm font-medium shadow-sm transition hover:bg-[#FCEEEF]"
            style={{ fontFamily: HAND_FONT, color: COCOA_INK }}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Trang trước</span>
          </button>
          <span
            className="text-sm font-medium"
            style={{ fontFamily: HAND_FONT, color: COCOA_MUTED }}
          >
            {safeIdx + 1} / {milestones.length}
          </span>
          <button
            type="button"
            onClick={() => stepTo(safeIdx + 1)}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 rounded-full bg-[#C86B74] px-4 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
            style={{ fontFamily: HAND_FONT }}
          >
            <span>Trang tiếp</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

/** Trái tim màu nước SVG đóng dấu ngày được chọn trên Lịch. */
function HeartStampSvg({
  day,
  selected,
  reduce,
}: {
  day: number;
  selected: boolean;
  reduce: boolean;
}) {
  return (
    <m.svg
      key={selected ? `heart-active-${day}` : `heart-${day}`}
      viewBox="0 0 40 40"
      aria-hidden="true"
      initial={selected && !reduce ? { scale: 1.28, opacity: 0.5 } : false}
      animate={{ scale: selected ? 1.06 : 0.94, opacity: selected ? 1 : 0.72 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute inset-0 m-auto h-9 w-9"
    >
      <path
        d="M20 33 C9 25 6 17 10 11 C13 7 18 8 20 13 C22 8 27 7 30 11 C34 17 31 25 20 33 Z"
        fill={selected ? ROSE_SOFT : "#FFF8F8"}
        stroke={ROSE_ACCENT}
        strokeWidth={selected ? "1.9" : "1.4"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </m.svg>
  );
}

/** Hộp quà nơ pastel (divider-olive-bow.webp + heart-wax-seal.webp) nhún nhẹ mời chạm. */
function ChibiRibbonGift({
  giftStage,
  isGiftOpening,
  onGiftClick,
  reduce,
}: {
  giftStage: GiftBoxStage;
  isGiftOpening: boolean;
  onGiftClick: () => void;
  reduce: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [nudgePlayed, setNudgePlayed] = React.useState(false);

  React.useEffect(() => {
    if (reduce) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const scrollRoot = findNearestScrollParent(el);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNudgePlayed(true);
          io.disconnect();
        }
      },
      { root: scrollRoot, threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  return (
    <div ref={hostRef} className="text-center">
      <h2
        className="text-3xl font-bold"
        style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
      >
        Mừng Hỷ Sự
      </h2>

      <div className="mt-5">
        <button
          type="button"
          onClick={onGiftClick}
          aria-label="Mở hộp quà nơ pastel mừng cưới"
          className="relative mx-auto flex w-full max-w-[300px] cursor-pointer flex-col items-center rounded-[28px] border border-[#F4C2C2] bg-[#FCEEEF] px-6 pt-8 pb-7 shadow-[0_14px_30px_-14px_rgba(200,107,116,0.3)] transition hover:scale-[1.02] focus:outline-none"
        >
          <img
            src={`${ASSET_BASE}/divider-olive-bow.webp`}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 left-1/2 h-8 w-auto -translate-x-1/2 object-contain"
          />

          <m.div
            animate={
              reduce
                ? { scale: 1 }
                : isGiftOpening
                  ? { rotate: [0, -8, 8, 0], scale: [1, 1.12, 1] }
                  : nudgePlayed
                    ? { scale: [1, 1.07, 1], rotate: [0, -3, 0] }
                    : { scale: 1 }
            }
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm"
          >
            <img
              src={`${ASSET_BASE}/heart-wax-seal.webp`}
              alt=""
              aria-hidden="true"
              className="h-12 w-12 object-contain"
            />
          </m.div>

          <span
            className="mt-3.5 text-base font-bold"
            style={{ fontFamily: TITLE_FONT, color: ROSE_ACCENT }}
          >
            {giftStage === "glow"
              ? "Đang Mở Nơ Hộp Quà..."
              : giftStage === "open"
                ? "Xem Thông Tin Mừng Cưới"
                : "Chạm Mở Hộp Mừng Cưới"}
          </span>
        </button>
      </div>
    </div>
  );
}

/** Tấm ảnh Polaroid treo tường đung đưa nhẹ khi vào khung + fallback đáy trang (0 kẹt opacity: 0). */
function PolaroidPhotoTile({
  idx,
  reduce,
  isLead,
  children,
}: {
  idx: number;
  reduce: boolean;
  isLead: boolean;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = React.useState(reduce);

  React.useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShown(true), 0);
      return () => window.clearTimeout(id);
    }
    const scrollRoot = findNearestScrollParent(el);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { root: scrollRoot, rootMargin: "0px 0px -22% 0px", threshold: 0.05 },
    );
    io.observe(el);

    let lastCheck = 0;
    let trailingTimer: number | null = null;
    const evaluateVisibility = () => {
      const rect = el.getBoundingClientRect();
      const viewH = scrollRoot
        ? scrollRoot.clientHeight
        : el.ownerDocument.defaultView?.innerHeight ||
          el.ownerDocument.documentElement.clientHeight;
      const nearBottom = scrollRoot
        ? scrollRoot.scrollTop + scrollRoot.clientHeight >=
          scrollRoot.scrollHeight - 80
        : (el.ownerDocument.defaultView?.innerHeight ||
            el.ownerDocument.documentElement.clientHeight) +
            (el.ownerDocument.defaultView?.scrollY ||
              el.ownerDocument.documentElement.scrollTop ||
              0) >=
          el.ownerDocument.documentElement.scrollHeight - 80;

      if (nearBottom || rect.top <= viewH * 0.92) {
        setShown(true);
        io.disconnect();
      }
    };

    const checkNearBottom = () => {
      const now = Date.now();
      const elapsed = now - lastCheck;
      if (elapsed >= 160) {
        lastCheck = now;
        if (trailingTimer !== null) {
          window.clearTimeout(trailingTimer);
          trailingTimer = null;
        }
        evaluateVisibility();
      } else if (trailingTimer === null) {
        trailingTimer = window.setTimeout(() => {
          trailingTimer = null;
          lastCheck = Date.now();
          evaluateVisibility();
        }, 160 - elapsed);
      }
    };

    const target = scrollRoot ?? (el.ownerDocument.defaultView ?? window);
    target.addEventListener("scroll", checkNearBottom, { passive: true });
    return () => {
      io.disconnect();
      if (trailingTimer !== null) window.clearTimeout(trailingTimer);
      target.removeEventListener("scroll", checkNearBottom);
    };
  }, [reduce]);

  const initialTilt = idx % 2 === 0 ? -3.5 : 3.5;
  const finalTilt = idx % 2 === 0 ? -1.4 : 1.4;
  const visible = reduce || shown;

  return (
    <div
      ref={ref}
      className={cn(isLead && "col-span-2")}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? `translate3d(0px, ${idx % 2 === 1 && !isLead ? 6 : 0}px, 0px) rotate(${isLead ? 0 : finalTilt}deg)`
          : `translate3d(0px, 18px, 0px) rotate(${isLead ? 0 : initialTilt}deg)`,
        transition: reduce
          ? "none"
          : `transform 580ms cubic-bezier(0.22, 1, 0.36, 1) ${(idx % 3) * 70}ms, opacity 500ms ease-out ${(idx % 3) * 70}ms`,
        willChange: visible ? undefined : "transform, opacity",
      }}
    >
      {children}
    </div>
  );
}

/** Footer Chibi bóng bay lơ lửng siêu nhẹ (0% CPU ngoài màn hình, tắt khi reduce). */
function FloatingBalloonFooter({
  coupleDisplay,
  reduce,
}: {
  coupleDisplay: string;
  reduce: boolean;
}) {
  const hostRef = React.useRef<HTMLElement | null>(null);
  const balloonRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    if (reduce) return;
    const hostEl = hostRef.current;
    const balEl = balloonRef.current;
    if (!hostEl || !balEl) return;

    let inView = false;
    let rafId = 0;
    const started = performance.now();
    const scrollRoot = findNearestScrollParent(hostEl);

    const stepFloat = (now: number) => {
      if (!inView) return;
      const t = (now - started) / 1000;
      const dy = Math.sin(t * 1.9) * 3.2;
      const rot = Math.sin(t * 1.3) * 1.2;
      balEl.style.transform = `translate3d(0px, ${dy.toFixed(2)}px, 0px) rotate(${rot.toFixed(2)}deg)`;
      rafId = requestAnimationFrame(stepFloat);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((e) => e.isIntersecting);
              if (visible && !inView) {
                inView = true;
                rafId = requestAnimationFrame(stepFloat);
              } else if (!visible && inView) {
                inView = false;
                cancelAnimationFrame(rafId);
              }
            },
            { root: scrollRoot, threshold: 0.05 },
          )
        : null;

    io?.observe(hostEl);
    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [reduce]);

  return (
    <footer
      ref={hostRef}
      style={{ order: 999 }}
      className="px-5 pt-6 pb-12 text-center"
    >
      <img
        ref={balloonRef}
        src={`${ASSET_BASE}/chibi-footer-balloons.webp`}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="mx-auto h-28 w-auto object-contain"
        style={{ willChange: reduce ? undefined : "transform" }}
      />
      <p
        className="mt-3 text-xl font-bold break-words"
        style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
      >
        {coupleDisplay}
      </p>
      <p
        className="mt-1 text-sm"
        style={{ fontFamily: HAND_FONT, color: COCOA_MUTED }}
      >
        Cảm ơn vì đã là một mảnh ghép dịu dàng trong ngày vui của tụi mình!
      </p>
    </footer>
  );
}

export function NetVeChungDoiTemplate({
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
    coverSfx: "pastel-chibi-envelope",
    finishMs: 1620,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("chibi-ribbon-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Khu Vườn Mây Nhỏ",
        venueAddress: "TP. Hồ Chí Minh",
      }),
    [data.events, data.date, data.ui?.eventsTitle],
  );
  const targetEvent = React.useMemo(
    () => getNearestUpcomingEvent(visibleEvents, data.date),
    [visibleEvents, data.date],
  );
  const eventDateStr =
    targetEvent?.startsAt || data.date || "2027-05-18T11:00:00+07:00";
  const dateParts = formatWeddingDateParts(eventDateStr);

  const lunarText = React.useMemo(
    () =>
      formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const [openingContained, setOpeningContained] = React.useState<boolean | null>(
    null,
  );
  const effectiveContained =
    !coverGone && isOpening && openingContained !== null
      ? openingContained
      : contained;

  const groomName = data.couple?.groomName?.trim() || "Minh Hoàng";
  const brideName = data.couple?.brideName?.trim() || "Thảo Nhi";
  const groomTitle = data.couple?.groomTitle?.trim() || "";
  const brideTitle = data.couple?.brideTitle?.trim() || "";
  const groomFullName = data.couple?.groomFullName?.trim() || groomName;
  const brideFullName = data.couple?.brideFullName?.trim() || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const dressColors = React.useMemo(
    () => getDressColors(data, DEFAULT_DRESS_COLORS),
    [data],
  );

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
    setSelectedCalDay,
    activeDayInView,
    activeEvent: calActiveEvent,
  } = useMultiMonthCalendar({
    visibleEvents,
    eventDateStr,
    fallbackDate: data.date,
    defaultYmd: { year: 2027, month: 4, day: 18 },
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
      time: parts.time || dateParts.time || "11:00",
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
  const coverEyebrow =
    data.ui?.eyebrow?.trim() || "Thiệp mời tham dự lễ cưới";
  const effectiveWeddingSlug = weddingSlug || data.weddingSlug;
  const displayGuest =
    guestName?.trim() || data.ui?.defaultGuestName || "Quý Khách Quý Mến";

  // Demo luôn giữ minh họa cặp đôi Chibi màu nước (`hero: false`), khách thật vẫn hiển thị nếu tải ảnh riêng
  const rawHero = data.photos?.heroUrl?.trim() || "";
  const isCustomHero = Boolean(rawHero && !rawHero.includes("/demo/"));
  const heroPhotoSrc = isCustomHero
    ? rawHero
    : `${ASSET_BASE}/chibi-couple-hero.webp`;

  const coverRootRef = React.useRef<HTMLDivElement | null>(null);
  const envelopeShellRef = React.useRef<HTMLDivElement | null>(null);
  const envelopeBackRef = React.useRef<HTMLImageElement | null>(null);
  const envelopePocketRef = React.useRef<HTMLDivElement | null>(null);
  const flapInnerWrapRef = React.useRef<HTMLDivElement | null>(null);
  const insertCardRef = React.useRef<HTMLDivElement | null>(null);
  const flapFrontRef = React.useRef<HTMLDivElement | null>(null);
  const flapInnerRef = React.useRef<HTMLDivElement | null>(null);
  const sealWrapRef = React.useRef<HTMLDivElement | null>(null);
  const waxHeartImgRef = React.useRef<HTMLImageElement | null>(null);
  const guestCaptionRef = React.useRef<HTMLParagraphElement | null>(null);
  const ambientRefs = React.useRef<Array<SVGSVGElement | null>>([]);
  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);
  const coverTouchStartY = React.useRef<number | null>(null);

  const triggerOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [coverGone, isOpening, contained, handleOpenCover]);

  // Vòng lặp nhịp tim sáp hồng & 3 họa tiết màu nước bay nhẹ (0% CPU ngoài màn hình, tắt khi reduce)
  React.useEffect(() => {
    if (coverGone || isOpening || reduce) return;
    const rootEl = coverRootRef.current;
    if (!rootEl) return;

    let inView = true;
    let rafId = 0;
    const started = performance.now();

    const stepAmbient = (now: number) => {
      if (!inView) return;
      const t = (now - started) / 1000;

      const waxEl = waxHeartImgRef.current;
      if (waxEl) {
        const pulse = 1 + Math.sin(t * 3.1) * 0.045;
        waxEl.style.transform = `scale(${pulse.toFixed(3)})`;
      }

      ambientRefs.current.forEach((svgEl, idx) => {
        if (!svgEl) return;
        const dy = Math.sin(t * (1.2 + idx * 0.25) + idx * 1.4) * 6;
        const rot = Math.sin(t * (0.9 + idx * 0.2) + idx) * 6;
        svgEl.style.transform = `translate3d(0px, ${dy.toFixed(2)}px, 0px) rotate(${rot.toFixed(2)}deg)`;
      });

      rafId = requestAnimationFrame(stepAmbient);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((e) => e.isIntersecting);
              if (visible && !inView) {
                inView = true;
                rafId = requestAnimationFrame(stepAmbient);
              } else if (!visible && inView) {
                inView = false;
                cancelAnimationFrame(rafId);
              }
            },
            { threshold: 0.05 },
          )
        : null;

    io?.observe(rootEl);
    rafId = requestAnimationFrame(stepAmbient);
    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [coverGone, isOpening, reduce]);

  // Chuỗi mở 1-RAF: Mở dấu sáp -> Nắp 2 pha (sau thiệp) -> Rút thiệp Chibi -> Hạ & tắt hẳn vỏ bìa -> Lộ Hero sạch
  React.useEffect(() => {
    if (!isOpening) {
      coverStartedAtRef.current = null;
      return;
    }
    const bodyEl = scrollBodyRef.current;
    if (reduce) {
      if (bodyEl) {
        bodyEl.style.opacity = "1";
        bodyEl.style.transform = "none";
      }
      return;
    }

    if (coverStartedAtRef.current === null) {
      coverStartedAtRef.current = performance.now();
    }
    const startedAt = coverStartedAtRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const rootEl = coverRootRef.current;
      const backEl = envelopeBackRef.current;
      const pocketEl = envelopePocketRef.current;
      const innerWrapEl = flapInnerWrapRef.current;
      const cardEl = insertCardRef.current;
      const frontFlap = flapFrontRef.current;
      const innerFlap = flapInnerRef.current;
      const sealEl = sealWrapRef.current;
      const guestEl = guestCaptionRef.current;

      // Pha 1 (0ms -> 240ms): Dấu sáp tim + nút bật tách mở
      const p1 = clamp01(elapsed / 240);
      if (sealEl) {
        const sc =
          p1 < 0.35 ? 1 + (p1 / 0.35) * 0.08 : 1.08 - ((p1 - 0.35) / 0.65) * 0.32;
        sealEl.style.transform = `translate3d(0px, -50%, 0px) scale(${sc.toFixed(3)})`;
        sealEl.style.opacity = (1 - p1).toFixed(3);
      }

      // Pha 2a (140ms -> 380ms): Nắp ngoài xoay dương 0 -> +90deg và biến mất đúng 90deg
      const p2a = clamp01((elapsed - 140) / 240);
      if (frontFlap) {
        const deg = 90 * p2a;
        frontFlap.style.transform = `rotateX(${deg.toFixed(2)}deg)`;
        frontFlap.style.opacity = p2a >= 1 ? "0" : "1";
      }

      // Pha 2b (380ms -> 620ms): Mặt lót nắp (z-5, nằm SAU thẻ) mở ngửa -90 -> 0deg
      const p2b = clamp01((elapsed - 380) / 240);
      const p2bEase = 1 - Math.pow(1 - p2b, 2);
      if (innerFlap) {
        if (elapsed < 380) {
          innerFlap.style.opacity = "0";
          innerFlap.style.transform = "rotateX(-90deg)";
        } else {
          const deg = -90 * (1 - p2bEase);
          innerFlap.style.opacity = "1";
          innerFlap.style.transform = `rotateX(${deg.toFixed(2)}deg)`;
        }
      }

      // Pha 3 (440ms -> 1080ms): Lá thiệp (z-15) rút cao khỏi miệng túi; toàn bộ vỏ bìa + nắp mở trượt xuống & tắt hẳn trước khi Hero hiện
      const p3 = clamp01((elapsed - 440) / 580);
      const p3Ease = 1 - Math.pow(1 - p3, 3);
      const pPocketExit = clamp01((elapsed - 740) / 340);
      const pPocketEase = pPocketExit * pPocketExit;

      const py = 72 * pPocketEase;
      const pocketTransform = `translate3d(0px, ${py.toFixed(2)}px, 0px)`;
      const pocketOpacity = (1 - pPocketEase).toFixed(3);
      for (const el of [backEl, pocketEl, innerWrapEl]) {
        if (!el) continue;
        el.style.transform = pocketTransform;
        el.style.opacity = pocketOpacity;
      }
      if (guestEl) {
        guestEl.style.opacity = (1 - pPocketExit).toFixed(3);
      }

      // Pha 4 (1080ms -> 1560ms): Lá thiệp zoom tan nhẹ + màn nền kem rút dần để Hero lộ ra sạch (không bị vỏ phong bì che chồng)
      const p4 = clamp01((elapsed - 1080) / 480);
      const p4Ease = 1 - Math.pow(1 - p4, 3);

      if (cardEl) {
        const revealAlpha = clamp01((elapsed - 220) / 160);
        const ty = -88 * p3Ease - 24 * p4Ease;
        const sc = 1 + 0.08 * p3Ease + 0.1 * p4Ease;
        const cardOpacity =
          p4 > 0 ? Math.max(0, 1 - clamp01(p4 * 1.25)) : revealAlpha;
        cardEl.style.transform = `translate3d(0px, ${ty.toFixed(2)}px, 0px) scale(${sc.toFixed(4)})`;
        cardEl.style.opacity = cardOpacity.toFixed(3);
      }

      if (rootEl) {
        rootEl.style.opacity = (1 - p4Ease).toFixed(3);
      }
      if (bodyEl) {
        if (elapsed < 1080) {
          bodyEl.style.opacity = "0";
          bodyEl.style.transform = "scale(0.96)";
        } else if (p4 >= 1) {
          bodyEl.style.opacity = "1";
          bodyEl.style.transform = "none";
        } else {
          const bScale = 0.96 + 0.04 * p4Ease;
          bodyEl.style.opacity = p4Ease.toFixed(3);
          bodyEl.style.transform = `scale(${bScale.toFixed(4)})`;
        }
      }

      if (elapsed < 1600) {
        rafId = requestAnimationFrame(tick);
      } else if (bodyEl) {
        bodyEl.style.opacity = "1";
        bodyEl.style.transform = "none";
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce]);

  const familyCols = isBrideFirst
    ? [
        {
          side: "Gia Đình Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
          bg: ROSE_SOFT,
          accent: ROSE_ACCENT,
        },
        {
          side: "Gia Đình Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
          bg: SAGE_SOFT,
          accent: SAGE_LEAF,
        },
      ]
    : [
        {
          side: "Gia Đình Nhà Trai",
          parents: groomParents,
          title: groomTitle,
          name: groomFullName,
          bg: SAGE_SOFT,
          accent: SAGE_LEAF,
        },
        {
          side: "Gia Đình Nhà Gái",
          parents: brideParents,
          title: brideTitle,
          name: brideFullName,
          bg: ROSE_SOFT,
          accent: ROSE_ACCENT,
        },
      ];

  return (
    <div
      data-template-id="net-ve-chung-doi"
      className={cn(
        "relative w-full antialiased selection:bg-[#C86B74]/20 selection:text-[#3E3028]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-clip"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-clip",
      )}
      style={{
        backgroundColor: CREAM_PAPER,
        color: COCOA_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Giấy màu nước ấm nền thiệp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-60"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-cream-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai Điệu Ngày Chung Đôi"}
          visible={coverGone}
          tone="flowery"
        />
      )}

      {coverGone && (
        <StorybookHeartBar contained={effectiveContained} reduce={reduce} />
      )}

      {/* ============================================================
          BÌA PHONG BÌ STORYBOOK 4 LỚP -> RÚT THIỆP CHIBI (1-RAF WEBKIT-SAFE)
          ============================================================ */}
      {!coverGone && (
        <m.div
          ref={coverRootRef}
          onClick={triggerOpen}
          onTouchStart={(e) => {
            coverTouchStartY.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchMove={(e) => {
            if (coverTouchStartY.current === null) return;
            const dy = coverTouchStartY.current - (e.touches[0]?.clientY ?? 0);
            if (dy > 26) {
              coverTouchStartY.current = null;
              triggerOpen();
            }
          }}
          onTouchEnd={() => {
            coverTouchStartY.current = null;
          }}
          className={cn(
            "absolute inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden px-4 py-6 select-none touch-manipulation",
            isOpening && "pointer-events-none",
          )}
          style={{
            backgroundColor: "#FAF3EE",
            backgroundImage: `url(${ASSET_BASE}/bg-cream-paper.webp)`,
            backgroundSize: "cover",
            willChange: "opacity",
          }}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* 3 họa tiết tim/lá pastel trôi dịu (0% CPU ngoài màn hình) */}
          {!reduce && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {[
                { cls: "top-[10%] left-[8%]", color: "#C86B74", op: 0.25 },
                { cls: "top-[14%] right-[9%]", color: "#688270", op: 0.24 },
                { cls: "bottom-[12%] left-[12%]", color: "#C86B74", op: 0.22 },
              ].map((item, i) => (
                <svg
                  key={i}
                  ref={(el) => {
                    ambientRefs.current[i] = el;
                  }}
                  viewBox="0 0 24 24"
                  className={cn("absolute h-5 w-5", item.cls)}
                  style={{ opacity: item.op, willChange: "transform" }}
                >
                  <path
                    d="M12 20 C6 15 4 10 6.5 6.8 C8.5 4.4 11 5.2 12 7.8 C13 5.2 15.5 4.4 17.5 6.8 C20 10 18 15 12 20 Z"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="1.6"
                  />
                </svg>
              ))}
            </div>
          )}

          <div
            ref={envelopeShellRef}
            className="relative z-10 w-full max-w-[335px] pt-12"
            style={{ willChange: "transform" }}
          >
            <div className="relative mx-auto w-full">
              <img
                ref={envelopeBackRef}
                src={`${ASSET_BASE}/envelope-body.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none relative z-[1] w-full select-none object-contain"
                style={{ willChange: "transform, opacity" }}
              />

              {/* Thiệp Chibi bên trong: vừa khít lòng túi khi đóng, trồi lên trước mặt nắp mở (`z-15` > `z-5`) */}
              <div
                ref={insertCardRef}
                className="absolute inset-x-5 top-[15%] bottom-[13%] z-[15] flex flex-col items-center justify-center overflow-hidden rounded-xl bg-white px-3 py-2.5 text-center opacity-0 shadow-lg"
                style={{
                  transform: "translate3d(0px, 0px, 0px) scale(1)",
                  willChange: "transform, opacity",
                }}
              >
                <p
                  className="text-[10px] font-medium tracking-[0.14em] uppercase"
                  style={{ fontFamily: HAND_FONT, color: ROSE_ACCENT }}
                >
                  {coverEyebrow}
                </p>
                <h1
                  className="mt-0.5 text-lg leading-tight font-bold break-words"
                  style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                >
                  {coupleDisplay}
                </h1>
                <img
                  src={heroPhotoSrc}
                  alt={coupleDisplay}
                  className="mx-auto mt-1.5 h-16 w-auto object-contain"
                />
                <p
                  className="mt-1 text-xs"
                  style={{ fontFamily: HAND_FONT, color: COCOA_MUTED }}
                >
                  {dateParts.dotDate}
                </p>
              </div>

              <div
                ref={envelopePocketRef}
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[20]"
                style={{ willChange: "transform, opacity" }}
              >
                <img
                  src={`${ASSET_BASE}/envelope-front.webp`}
                  alt=""
                  aria-hidden="true"
                  className="w-full object-contain"
                />
              </div>

              {/* Nắp trước đóng kín (`z-30`) & mặt lót mở ngửa ra sau lá thiệp (`z-5` < `z-15`) */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-[30]"
                style={{ perspective: "900px", WebkitPerspective: "900px" }}
              >
                <div
                  ref={flapFrontRef}
                  className="w-full origin-top"
                  style={{
                    willChange: "transform, opacity",
                    ...WEBKIT_BACKFACE_HIDDEN,
                  }}
                >
                  <img
                    src={`${ASSET_BASE}/envelope-flap.webp`}
                    alt=""
                    aria-hidden="true"
                    className="w-full object-contain"
                  />
                </div>
              </div>

              {isOpening && !reduce && (
                <div
                  ref={flapInnerWrapRef}
                  className="pointer-events-none absolute inset-x-0 bottom-full z-[5]"
                  style={{
                    perspective: "900px",
                    WebkitPerspective: "900px",
                    willChange: "transform, opacity",
                  }}
                >
                  <div
                    ref={flapInnerRef}
                    className="w-full origin-bottom opacity-0"
                    style={{
                      willChange: "transform, opacity",
                      ...WEBKIT_BACKFACE_HIDDEN,
                    }}
                  >
                    <img
                      src={`${ASSET_BASE}/envelope-flap.webp`}
                      alt=""
                      aria-hidden="true"
                      className="w-full -scale-y-100 object-contain opacity-85"
                    />
                  </div>
                </div>
              )}

              <div
                ref={sealWrapRef}
                className="absolute inset-x-0 top-[44%] z-[40] flex flex-col items-center"
                style={{
                  transform: "translate3d(0px, -50%, 0px)",
                  willChange: "transform, opacity",
                }}
              >
                <button
                  type="button"
                  data-cover-open="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerOpen();
                  }}
                  className="group flex cursor-pointer flex-col items-center focus:outline-none"
                >
                  <img
                    ref={waxHeartImgRef}
                    src={`${ASSET_BASE}/heart-wax-seal.webp`}
                    alt="Chạm mở thiệp"
                    className="h-16 w-16 object-contain drop-shadow-md"
                    style={{ willChange: reduce ? undefined : "transform" }}
                  />
                  <span
                    className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C86B74] px-6 py-2 text-sm font-semibold text-white shadow-md transition group-hover:scale-105"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    <span>Chạm Mở Phong Bì</span>
                  </span>
                </button>
              </div>
            </div>

            <p
              ref={guestCaptionRef}
              className="mt-4 line-clamp-2 text-center text-sm break-words"
              style={{
                fontFamily: HAND_FONT,
                color: COCOA_MUTED,
                willChange: "opacity",
              }}
            >
              Thân gửi:{" "}
              <span className="font-semibold text-[#3E3028]">
                {displayGuest}
              </span>
            </p>
          </div>
        </m.div>
      )}

      {/* ============================================================
          THÂN THIỆP STORYBOOK 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER
          ============================================================ */}
      <div
        ref={scrollBodyRef}
        className="relative z-10 mx-auto max-w-[540px] origin-[50%_38%]"
        style={{
          willChange: !coverGone ? "transform, opacity" : undefined,
          opacity: !coverGone && !reduce ? 0 : undefined,
          transform: !coverGone && !reduce ? "scale(0.96)" : undefined,
        }}
      >
        <main className="flex flex-col">
          {/* 1. HERO VÒM HOA PASTEL + STICKER COUNTDOWN (`order: -1`) */}
          <section style={{ order: -1 }} className="px-5 pt-9 pb-8 text-center">
            <p
              className="text-xs font-medium tracking-[0.18em] uppercase sm:text-sm"
              style={{ fontFamily: HAND_FONT, color: ROSE_ACCENT }}
            >
              {coverEyebrow}
            </p>

            <h1
              className="mt-2 font-bold leading-tight break-words"
              style={{
                fontFamily: TITLE_FONT,
                fontSize: "clamp(2rem, 8.2vw, 2.85rem)",
                color: COCOA_INK,
              }}
            >
              <span className="inline-block">{groomName}</span>{" "}
              <span style={{ color: ROSE_ACCENT }}>&amp;</span>{" "}
              <span className="inline-block">{brideName}</span>
            </h1>

            {/* Khung vòm hoa pastel (`693x960`) bao quanh Chibi (căn giữa hai đầu) hoặc Ảnh cưới tùy chỉnh */}
            <div
              className="relative mx-auto mt-6 w-full max-w-[300px]"
              style={{ aspectRatio: "693 / 960" }}
            >
              <div
                className={cn(
                  "absolute top-[6.6%] right-[10.9%] bottom-[8.8%] left-[12.2%] overflow-hidden bg-[#FCEEEF]",
                  !isCustomHero && "flex items-end justify-center",
                )}
                style={{
                  borderTopLeftRadius: "50% 34%",
                  borderTopRightRadius: "50% 34%",
                }}
              >
                <img
                  src={heroPhotoSrc}
                  alt={coupleDisplay}
                  loading="eager"
                  fetchPriority={coverGone ? "high" : undefined}
                  className={cn(
                    isCustomHero
                      ? "h-full w-full object-cover object-[50%_18%]"
                      : "mb-[4%] h-[86%] w-auto max-w-none translate-x-[7.5%] object-contain",
                  )}
                />
              </div>
              <img
                src={`${ASSET_BASE}/arch-frame-pastel.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none relative z-10 h-full w-full object-contain"
              />
            </div>

            <p
              className="mt-4 text-lg font-medium"
              style={{ fontFamily: HAND_FONT, color: SAGE_LEAF }}
            >
              {dateParts.weekday} · {dateParts.dotDate}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: COCOA_MUTED }}>
              Âm lịch: {lunarText}
            </p>

            <StickerCountdown
              eventDateStr={eventDateStr}
              coverGone={coverGone}
              reduce={reduce}
            />

            {data.quote?.trim() && (
              <p
                className="mx-auto mt-7 max-w-[360px] text-base italic leading-relaxed break-words"
                style={{ fontFamily: SERIF_FONT, color: COCOA_INK }}
              >
                “{data.quote.trim()}”
              </p>
            )}

            <img
              src={`${ASSET_BASE}/divider-olive-bow.webp`}
              alt=""
              aria-hidden="true"
              className="mx-auto mt-6 h-8 w-auto object-contain opacity-90"
            />
          </section>

          {/* CHỈ RENDER CÁC SECTION DƯỚI KHI BÌA ĐÃ MỞ XONG */}
          {coverGone && (
            <>
              {/* 2. FAMILY: SÁCH ĐÔI GIA ĐÌNH (`orderOf("family")`) */}
              {!hiddenSections.has("family") && (
                <section
                  style={{ order: orderOf("family") }}
                  className="px-5 py-6"
                >
                  <StandardReveal>
                    <div className="relative overflow-hidden rounded-[28px] shadow-[0_12px_30px_-14px_rgba(62,48,40,0.14)]">
                      <div className="grid grid-cols-1 divide-y divide-dashed divide-[#D9C3B0] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                        {familyCols.map((col) => (
                          <div
                            key={col.side}
                            className="flex min-w-0 flex-col justify-between p-6 text-center"
                            style={{ backgroundColor: col.bg }}
                          >
                            <div>
                              <p
                                className="text-xs font-bold tracking-[0.2em] uppercase"
                                style={{
                                  fontFamily: HAND_FONT,
                                  color: col.accent,
                                }}
                              >
                                {col.side}
                              </p>
                              <div
                                className="mt-2 space-y-0.5 text-sm"
                                style={{ color: COCOA_MUTED }}
                              >
                                {col.parents.length > 0 ? (
                                  col.parents.map((p, i) => (
                                    <p key={i} className="break-words">
                                      {p}
                                    </p>
                                  ))
                                ) : (
                                  <p>Gia đình song thân</p>
                                )}
                              </div>
                            </div>
                            <div className="mt-3">
                              {col.title && (
                                <p
                                  className="text-xs"
                                  style={{
                                    fontFamily: HAND_FONT,
                                    color: col.accent,
                                  }}
                                >
                                  {col.title}
                                </p>
                              )}
                              <p
                                className={cn(
                                  "text-2xl font-bold break-words",
                                  col.title ? "mt-0.5" : "mt-2",
                                )}
                                style={{
                                  fontFamily: TITLE_FONT,
                                  color: COCOA_INK,
                                }}
                              >
                                {col.name}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 3. MAP & TIMELINE: CHIBI SPEECH BUBBLE (`orderOf("map")`) */}
              {!hiddenSections.has("map") &&
                (visibleEvents.length > 0 || timelineItems.length > 0) && (
                  <section
                    style={{ order: orderOf("map") }}
                    className="px-5 py-7"
                  >
                    <StandardReveal>
                      <h2
                        className="text-center text-3xl font-bold"
                        style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                      >
                        {data.ui?.eventsTitle?.trim() || "Lịch Trình Hôn Lễ"}
                      </h2>

                      {visibleEvents.length > 0 && (
                        <div className="mt-6 space-y-5">
                          {visibleEvents.map((ev, idx) => {
                            const evParts = formatWeddingDateParts(
                              ev.startsAt || eventDateStr,
                            );
                            const evLunar = formatLunarDateClean(ev.lunarDate);
                            const dirUrl = getEventDirectionsUrl(ev);
                            const sticker =
                              CHIBI_EVENT_STICKERS[
                                idx % CHIBI_EVENT_STICKERS.length
                              ];
                            const isEven = idx % 2 === 0;
                            return (
                              <div
                                key={ev.id || `${ev.title}-${idx}`}
                                className={cn(
                                  "flex items-center gap-3",
                                  !isEven && "flex-row-reverse",
                                )}
                              >
                                <m.img
                                  src={sticker}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  initial={
                                    reduce
                                      ? false
                                      : {
                                          rotate: isEven ? -8 : 8,
                                          scale: 0.9,
                                        }
                                  }
                                  whileInView={{ rotate: 0, scale: 1 }}
                                  viewport={{ once: true, amount: 0.3 }}
                                  transition={{
                                    duration: 0.45,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className="h-16 w-16 shrink-0 object-contain drop-shadow-sm"
                                />

                                <div
                                  className={cn(
                                    "relative min-w-0 flex-1 rounded-[24px] p-4 shadow-[0_10px_24px_-12px_rgba(62,48,40,0.14)]",
                                    isEven
                                      ? "rounded-tl-sm bg-white"
                                      : "rounded-tr-sm bg-[#FCF3F4]",
                                  )}
                                >
                                  <div
                                    className="flex flex-wrap items-center gap-2 text-xs font-medium"
                                    style={{ color: ROSE_ACCENT }}
                                  >
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEEEF] px-2.5 py-0.5 tabular-nums">
                                      <Clock
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      {evParts.time || "11:00"}
                                    </span>
                                    <span>{evParts.dotDate}</span>
                                  </div>

                                  {evLunar && (
                                    <p
                                      className="mt-1 text-xs"
                                      style={{ color: COCOA_MUTED }}
                                    >
                                      Âm lịch: {evLunar}
                                    </p>
                                  )}

                                  <h3
                                    className="mt-1.5 text-xl font-bold break-words"
                                    style={{
                                      fontFamily: TITLE_FONT,
                                      color: COCOA_INK,
                                    }}
                                  >
                                    {ev.title}
                                  </h3>

                                  {ev.venueName && (
                                    <p
                                      className="mt-1 text-sm font-medium break-words"
                                      style={{ color: COCOA_INK }}
                                    >
                                      {ev.venueName}
                                    </p>
                                  )}
                                  {ev.venueAddress && (
                                    <p
                                      className="mt-0.5 text-xs leading-relaxed break-words"
                                      style={{ color: COCOA_MUTED }}
                                    >
                                      {ev.venueAddress}
                                    </p>
                                  )}

                                  {dirUrl && (
                                    <a
                                      href={dirUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#688270] px-4 text-xs font-semibold text-white transition hover:opacity-90"
                                    >
                                      <MapPin
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>Xem Đường Đi</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {timelineItems.length > 0 && (
                        <div className="mt-6 rounded-[24px] border border-[#F4C2C2]/70 bg-white/90 p-5 shadow-xs">
                          <h3
                            className="mb-3 text-center text-base font-bold"
                            style={{ fontFamily: TITLE_FONT, color: ROSE_ACCENT }}
                          >
                            Nghi Thức Trong Ngày
                          </h3>
                          <div className="space-y-2.5">
                            {timelineItems.slice(0, 6).map((item, i) => (
                              <div
                                key={item.id || `${item.time}-${i}`}
                                className="flex items-baseline justify-between gap-3 border-b border-dashed border-[#E5D6D2] pb-2 text-sm last:border-b-0 last:pb-0"
                              >
                                <span
                                  className="shrink-0 font-bold tabular-nums"
                                  style={{
                                    fontFamily: HAND_FONT,
                                    color: SAGE_LEAF,
                                  }}
                                >
                                  {item.time?.trim() || "--:--"}
                                </span>
                                <span
                                  className="min-w-0 flex-1 text-right leading-relaxed break-words"
                                  style={{ color: COCOA_INK }}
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

              {/* 4. STORY: POLAROID KỶ NIỆM 3D LẬT MẶT SAU (`orderOf("story")`) */}
              {isStoryVisible && (
                <section
                  style={{ order: orderOf("story") }}
                  className="px-5 py-7"
                >
                  <StandardReveal>
                    <h2
                      className="mb-5 text-center text-3xl font-bold"
                      style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                    >
                      Chuyện Chúng Mình
                    </h2>
                    <PolaroidStoryDeck
                      milestones={storyMilestones}
                      sfxMuted={sfxMuted}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 5. DRESSCODE (`orderOf("dresscode")`) */}
              {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
                <section
                  style={{ order: orderOf("dresscode") }}
                  className="px-5 py-6 text-center"
                >
                  <StandardReveal>
                    <h2
                      className="text-2xl font-bold"
                      style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                    >
                      Trang Phục Dự Tiệc
                    </h2>
                    <div
                      className={cn(
                        "mt-4 flex items-center justify-center",
                        dressColors.length >= 6
                          ? "gap-2 sm:gap-3"
                          : "gap-3 sm:gap-3.5",
                      )}
                    >
                      {dressColors.map((hex, i) => (
                        <span
                          key={`${hex}-${i}`}
                          aria-label={hex}
                          className={cn(
                            "shrink-0 rounded-full border-2 border-white shadow-md",
                            dressColors.length >= 6 ? "h-9 w-9" : "h-10 w-10",
                          )}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 6. CALENDAR: VÒNG TRÁI TIM MÀU NƯỚC ĐA THÁNG (`orderOf("calendar")`) */}
              {!hiddenSections.has("calendar") && (
                <section
                  style={{ order: orderOf("calendar") }}
                  className="px-5 py-7"
                >
                  <StandardReveal>
                    <div className="rounded-[28px] bg-white/85 p-5 shadow-[0_14px_30px_-14px_rgba(62,48,40,0.14)]">
                      <div className="text-center">
                        <h2
                          className="text-2xl font-bold"
                          style={{ fontFamily: TITLE_FONT, color: ROSE_ACCENT }}
                        >
                          Tháng {calGrid.monthText} · {calGrid.yearText}
                        </h2>
                        <CalendarMonthTabs
                          eventMonths={eventMonths}
                          activeMonthKey={activeMonthKey}
                          onSelectMonth={selectMonth}
                          activeClassName="rounded-full bg-[#C86B74] text-white"
                          inactiveClassName="rounded-full border border-[#C86B74]/45 bg-[#FCEEEF] text-[#C86B74] hover:bg-[#F9DDE1]"
                          fontFamily={HAND_FONT}
                          sfxMuted={sfxMuted}
                        />
                      </div>

                      <div
                        className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-medium"
                        style={{ color: COCOA_MUTED }}
                      >
                        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                          <div key={d} className="py-1 font-semibold">
                            {d}
                          </div>
                        ))}
                        {calGrid.cells.map((cell, idx) => {
                          if (!cell.day) return <div key={`empty-${idx}`} />;
                          const dayNumCell = cell.day;
                          const isEvent =
                            cell.events.length > 0 || cell.isPrimary;
                          const isSelected =
                            isEvent && activeDayInView === dayNumCell;

                          if (!isEvent) {
                            return (
                              <div
                                key={`day-${dayNumCell}`}
                                className="flex h-9 items-center justify-center text-sm"
                                style={{
                                  fontFamily: BODY_FONT,
                                  color: COCOA_INK,
                                }}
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
                              className="relative flex h-9 cursor-pointer items-center justify-center text-sm font-bold focus:outline-none"
                              style={{
                                fontFamily: HAND_FONT,
                                color: ROSE_ACCENT,
                              }}
                            >
                              <HeartStampSvg
                                day={dayNumCell}
                                selected={isSelected}
                                reduce={reduce}
                              />
                              <span className="relative z-10">
                                {dayNumCell}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {activeCalendarSummary && (
                        <div className="mt-4 border-t border-dashed border-[#E5D6D2] pt-3 text-center text-xs leading-relaxed">
                          <p
                            className="font-semibold"
                            style={{ color: COCOA_INK }}
                          >
                            Ngày {activeCalendarSummary.dayText}/
                            {activeCalendarSummary.monthText}/
                            {activeCalendarSummary.yearText} ·{" "}
                            {activeCalendarSummary.title} (
                            {activeCalendarSummary.time})
                          </p>
                          <p
                            className="mt-0.5"
                            style={{ color: COCOA_MUTED }}
                          >
                            Âm lịch: {activeCalendarSummary.lunarText}
                          </p>
                        </div>
                      )}

                      <div className="mt-5 text-center">
                        <a
                          href={googleCalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C86B74] px-6 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                          style={{ fontFamily: TITLE_FONT }}
                        >
                          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Lưu Lịch Chung Đôi</span>
                        </a>
                      </div>
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 7. GIFT: HỘP QUÀ NƠ PASTEL (`orderOf("gift")`) */}
              {!hiddenSections.has("gift") && (
                <section
                  style={{ order: orderOf("gift") }}
                  className="px-5 py-7"
                >
                  <StandardReveal>
                    <ChibiRibbonGift
                      giftStage={giftStage}
                      isGiftOpening={isGiftOpening}
                      onGiftClick={handleGiftClick}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 8. RSVP (`orderOf("rsvp")`) */}
              {!hiddenSections.has("rsvp") && (
                <section
                  style={{ order: orderOf("rsvp") }}
                  className="px-5 py-7"
                >
                  <StandardReveal>
                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="flowery"
                      customTheme={STORYBOOK_RSVP_THEME}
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

              {/* 9. ALBUM: POLAROID TREO TƯỜNG ĐUNG ĐƯA (`orderOf("album")`) */}
              {!hiddenSections.has("album") && galleryItems.length > 0 && (
                <section
                  data-section-key="album"
                  style={{ order: orderOf("album") }}
                  className="px-5 py-7"
                >
                  <StandardReveal>
                    <h2
                      className="text-center text-3xl font-bold"
                      style={{ fontFamily: TITLE_FONT, color: COCOA_INK }}
                    >
                      {data.ui?.galleryTitle?.trim() || "Khoảnh Khắc Đáng Nhớ"}
                    </h2>
                  </StandardReveal>

                  <div className="mt-6 grid grid-cols-2 gap-4">
                    {galleryItems.map((item, idx) => {
                      const isLead =
                        galleryItems.length % 2 === 1 && idx === 0;
                      return (
                        <PolaroidPhotoTile
                          key={`${item.url}-${idx}`}
                          idx={idx}
                          reduce={reduce}
                          isLead={isLead}
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxIdx(idx)}
                            className="group relative w-full cursor-pointer bg-white p-2 pb-6 text-left shadow-[0_10px_24px_-10px_rgba(62,48,40,0.18)] transition hover:scale-[1.02] focus:outline-none"
                          >
                            {/* Đinh ghim tròn màu pastel ở đỉnh Polaroid */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-1.5 left-1/2 z-10 h-3 w-3 -translate-x-1/2 rounded-full border border-white shadow-xs"
                              style={{
                                backgroundColor:
                                  idx % 2 === 0 ? ROSE_ACCENT : SAGE_LEAF,
                              }}
                            />

                            <div
                              className={cn(
                                "w-full overflow-hidden bg-[#FCEEEF]",
                                isLead ? "aspect-[16/10]" : "aspect-[3/4]",
                              )}
                            >
                              <img
                                src={item.url}
                                alt={item.alt || `Ảnh cưới ${idx + 1}`}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_18%] transition duration-500 group-hover:scale-105"
                              />
                            </div>
                            <div className="mt-2 flex items-center justify-between px-1">
                              <span
                                className="text-sm"
                                style={{
                                  fontFamily: HAND_FONT,
                                  color: COCOA_MUTED,
                                }}
                              >
                                #{String(idx + 1).padStart(2, "0")}
                              </span>
                              <Expand
                                className="h-3.5 w-3.5 opacity-60"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        </PolaroidPhotoTile>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 10. ALBUM QR (`orderOf("albumQr")`) */}
              {!isFree && !hiddenSections.has("albumQr") && (
                <section
                  style={{ order: orderOf("albumQr") }}
                  className="px-5 py-7"
                >
                  <GuestAlbumQr
                    slug={effectiveWeddingSlug}
                    accentColor={ROSE_ACCENT}
                    textColor={COCOA_INK}
                    mutedColor={COCOA_MUTED}
                  />
                </section>
              )}

              {/* FOOTER CHIBI BÓNG BAY THUẦN VIỆT (`order: 999`) */}
              <FloatingBalloonFooter
                coupleDisplay={coupleDisplay}
                reduce={reduce}
              />
            </>
          )}
        </main>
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

export default NetVeChungDoiTemplate;
