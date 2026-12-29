"use client";

import * as React from "react";
import { m } from "motion/react";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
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
  formatDateLine,
  getDressColors,
  splitParents,
  StandardReveal,
  useMultiMonthCalendar,
  useStandardCoverLifecycle,
  useStandardGiftBox,
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/nhat-bao-hy-su";
const NEWSPRINT_BG = "#F4EFE6";
const INK_BLACK = "#1C1B18";
const INK_MUTED = "#5A554C";
const PRESS_CRIMSON = "#8F1D22";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const COUPLE_FONT = 'var(--font-alex-brush), "Alex Brush", cursive';
const EDITORIAL_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const MONO_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_DRESS_COLORS = [
  "#1C1B18",
  "#5A554C",
  "#8F1D22",
  "#D8CFC0",
  "#FAF6ED",
];

const DEFAULT_STORY: Array<{
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
}> = [
    {
      year: "2021",
      title: "Bản Tin Đầu Tiên",
      content:
        "Buổi sáng cà phê bên sạp báo góc phố, anh mượn cây bút chì của em để giải ô chữ còn bỏ ngỏ.",
    },
    {
      year: "2023",
      title: "Những Trang Viết Chung",
      content:
        "Từ những mẩu tin nhắn hỏi thăm mỗi tối đến những chuyến dạo chơi cuối tuần qua từng con hẻm nhỏ.",
    },
    {
      year: "2025",
      title: "Lời Hẹn Trang Nhất",
      content:
        "Một cái gật đầu dịu dàng bên bàn trà quen, chính thức mở ra chuyên mục mới cho hai gia đình.",
    },
    {
      year: "2027",
      title: "Ấn Bản Ngày Cưới",
      content:
        "Hân hạnh gửi tới bạn số báo đặc biệt ghi dấu ngày tụi mình chính thức nên duyên vợ chồng.",
    },
  ];

const PRESS_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "border-2 border-dashed border-[#1C1B18] bg-[#FAF6ED] px-4 py-7 rounded-none sm:px-5",
  eyebrow: "text-[#8F1D22]",
  heading: "text-[#1C1B18] font-bold",
  subtext: "text-[#5A554C]",
  card: "border border-[#1C1B18]/40 bg-[#F4EFE6] rounded-none",
  input:
    "border-0 border-b border-[#1C1B18] bg-transparent rounded-none text-[#1C1B18] placeholder:text-[#5A554C]/65 focus:border-[#8F1D22]",
  primaryBtn:
    "rounded-none bg-[#1C1B18] text-[#F4EFE6] hover:bg-[#8F1D22] border border-[#1C1B18] tracking-[0.14em] uppercase text-xs font-semibold min-h-[46px]",
  outlineBtn:
    "rounded-none border border-[#1C1B18] text-[#1C1B18] hover:bg-[#1C1B18] hover:text-[#F4EFE6] min-h-[46px]",
  alert: "rounded-none border border-[#1C1B18]/40 bg-[#F4EFE6] text-[#1C1B18]",
  badge: "bg-[#1C1B18] text-[#F4EFE6]",
  optionBg: "#FAF6ED",
  optionColor: "#1C1B18",
};

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Dò ancestor cuộn gần nhất (tránh kẹt trên ?embed=1 hoặc khung contained). */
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

/** Thanh mực đỏ son 2px theo tiến độ đọc báo ở mép trên (0 React setState, hủy RAF khi unmount). */
function NewspaperReadingBar({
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
        "pointer-events-none z-30 h-[2.5px] bg-[#1C1B18]/10",
        contained
          ? "sticky top-0 w-full"
          : "fixed top-0 left-1/2 w-full max-w-[520px] -translate-x-1/2",
      )}
    >
      <span
        ref={barRef}
        className="block h-full w-full origin-left bg-[#8F1D22]"
        style={{
          transform: "scaleX(0)",
          willChange: reduce ? undefined : "transform",
        }}
      />
    </div>
  );
}

/** Hai đường kẻ ngang báo chí tự giãn mượt từ tâm khi trang nhất lộ diện. */
function DoubleEditorialRule({
  coverGone,
  reduce,
  className,
}: {
  coverGone: boolean;
  reduce: boolean;
  className?: string;
}) {
  const expanded = coverGone || reduce;
  return (
    <div aria-hidden="true" className={cn("space-y-[2.5px]", className)}>
      <m.div
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: expanded ? 1 : 0 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        className="h-[2.5px] w-full origin-center bg-[#1C1B18]"
      />
      <m.div
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: expanded ? 1 : 0 }}
        transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="h-[1px] w-full origin-center bg-[#1C1B18]/85"
      />
    </div>
  );
}

/** Ảnh Trang Nhất màu film báo chí ấm áp với fallback ấn bản cổ điển nếu lỗi tải. */
function FrontPagePhotoImage({
  heroPhotoUrl,
  coupleDisplay,
  highPriority,
}: {
  heroPhotoUrl: string;
  coupleDisplay: string;
  highPriority: boolean;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const showHero = Boolean(heroPhotoUrl && failedSrc !== heroPhotoUrl);

  if (showHero) {
    return (
      <img
        src={heroPhotoUrl}
        alt={coupleDisplay}
        loading="eager"
        fetchPriority={highPriority ? "high" : undefined}
        onError={() => setFailedSrc(heroPhotoUrl)}
        className="h-full w-full object-cover object-[50%_18%] saturate-[0.88] contrast-[1.04]"
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#EDE5D6] p-6 text-center">
      <img
        src={`${ASSET_BASE}/moc-buu-dien-chan-trang.webp`}
        alt=""
        aria-hidden="true"
        className="h-16 w-auto object-contain opacity-80"
      />
      <p
        className="mt-3 text-xs tracking-[0.2em] uppercase"
        style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
      >
        Ấn Bản Trang Nhất
      </p>
    </div>
  );
}

/** Ô số Đếm Ngược Chữ Chì (Letterpress): tách riêng component tránh re-render vòng RAF bìa. */
function LetterpressCountdown({
  eventDateStr,
  reduce,
}: {
  eventDateStr: string;
  reduce: boolean;
}) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const cells = [
    { label: "NGÀY", val: countdown.days },
    { label: "GIỜ", val: countdown.hours },
    { label: "PHÚT", val: countdown.minutes },
    { label: "GIÂY", val: countdown.seconds },
  ];

  return (
    <div className="grid grid-cols-4 border-y-2 border-[#1C1B18] bg-[#FAF6ED]/70 py-3 text-center">
      {cells.map((item, idx) => {
        const padded = String(item.val).padStart(2, "0");
        return (
          <div
            key={item.label}
            className={cn(
              "overflow-hidden px-1",
              idx > 0 && "border-l border-[#1C1B18]/30",
            )}
          >
            <m.div
              key={padded}
              initial={reduce ? false : { y: -6, opacity: 0.45 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="text-2xl font-bold tabular-nums"
              style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
            >
              {padded}
            </m.div>
            <div
              className="mt-0.5 text-[10px] font-semibold tracking-[0.16em]"
              style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
            >
              {item.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Phóng sự Chuyện Chúng Mình (tab 1 hàng gọn + lật trang có hướng + overflow-visible chống xén nét WebKit). */
function NewspaperSerialStory({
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
  const [navState, setNavState] = React.useState<{ idx: number; dir: 1 | -1 }>({
    idx: 0,
    dir: 1,
  });
  const safeIdx = Math.min(navState.idx, Math.max(0, milestones.length - 1));
  const current = milestones[safeIdx] ?? DEFAULT_STORY[0];

  const turnTo = (next: number, explicitDir?: 1 | -1) => {
    const bounded = (next + milestones.length) % milestones.length;
    if (bounded === safeIdx) return;
    const dir: 1 | -1 = explicitDir ?? (bounded > safeIdx ? 1 : -1);
    playInteractionSfx("book-page-turn", { muted: sfxMuted });
    setNavState({ idx: bounded, dir });
  };

  return (
    <div className="border-y-2 border-[#1C1B18] bg-[#FAF6ED] px-4 py-5">
      {milestones.length > 1 && (
        <div
          className={cn(
            "mb-4 border-b border-[#1C1B18]/25",
            milestones.length <= 4
              ? "grid gap-1"
              : "flex flex-wrap justify-center gap-2",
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
              item.year?.trim() || `KỲ ${String(i + 1).padStart(2, "0")}`;
            return (
              <button
                key={`${item.title}-${i}`}
                type="button"
                onClick={() => turnTo(i)}
                className={cn(
                  "-mb-px min-h-[40px] cursor-pointer truncate border-b-2 px-1 text-xs font-semibold tracking-[0.1em] transition focus:outline-none",
                  isActive
                    ? "border-[#8F1D22] text-[#8F1D22]"
                    : "border-transparent text-[#5A554C] hover:text-[#1C1B18]",
                )}
                style={{ fontFamily: MONO_FONT }}
              >
                {yearLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Dùng overflow-visible px-0.5 để không bao giờ xén nét bên trái font serif trên iOS WebKit */}
      <div className="relative overflow-visible px-0.5">
        <m.img
          key={`stamp-${safeIdx}`}
          src={`${ASSET_BASE}/tem-luu-ngay-chung-doi.webp`}
          alt=""
          aria-hidden="true"
          initial={reduce ? false : { scale: 1.18, rotate: 13, opacity: 0.5 }}
          animate={{ scale: 1, rotate: 6, opacity: 0.92 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute -top-1 right-0 h-14 w-auto object-contain"
        />

        <div
          className="flex items-center gap-3 pr-16 text-[10.5px] font-semibold tracking-[0.16em] uppercase"
          style={{ fontFamily: MONO_FONT }}
        >
          <span style={{ color: PRESS_CRIMSON }}>
            KỲ {String(safeIdx + 1).padStart(2, "0")} /{" "}
            {String(milestones.length).padStart(2, "0")}
          </span>
          {current.year?.trim() && (
            <span style={{ color: INK_MUTED }}>· {current.year.trim()}</span>
          )}
        </div>

        <m.div
          key={`story-page-${safeIdx}`}
          initial={reduce ? false : { x: navState.dir * 16, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="py-3"
        >
          <h3
            className="pr-16 text-2xl font-bold leading-snug break-words"
            style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
          >
            {current.title || "Trang Viết Chung Đôi"}
          </h3>

          {current.imageUrl?.trim() && (
            <div className="relative mt-4 border border-[#1C1B18]/45 bg-[#F4EFE6] p-1.5">
              <img
                src={`${ASSET_BASE}/bang-keo-giay-goc-anh.webp`}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 object-contain"
              />
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={current.imageUrl.trim()}
                  alt={current.title || "Ảnh kỷ niệm"}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%] saturate-[0.9] contrast-[1.04]"
                />
              </div>
            </div>
          )}

          {current.content?.trim() && (
            <p
              className="mt-3 text-[15px] leading-[1.8] break-words"
              style={{ fontFamily: EDITORIAL_FONT, color: INK_MUTED }}
            >
              {current.content}
            </p>
          )}
        </m.div>

        {milestones.length > 1 && (
          <div className="mt-2 flex items-center justify-between border-t border-[#1C1B18]/25 pt-3">
            <button
              type="button"
              onClick={() => turnTo(safeIdx - 1, -1)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 border border-[#1C1B18] px-3 text-xs font-semibold text-[#1C1B18] transition hover:bg-[#1C1B18] hover:text-[#F4EFE6]"
              style={{ fontFamily: MONO_FONT }}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KỲ TRƯỚC</span>
            </button>
            <button
              type="button"
              onClick={() => turnTo(safeIdx + 1, 1)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 border border-[#1C1B18] bg-[#1C1B18] px-3.5 text-xs font-semibold text-[#F4EFE6] transition hover:bg-[#8F1D22]"
              style={{ fontFamily: MONO_FONT }}
            >
              <span>ĐỌC KỲ TIẾP</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Dấu mộc bưu điện SVG tròn nhấn vào ngày được chọn trên Phụ trương Lịch. */
function PressPostmarkRing({
  day,
  reduce,
}: {
  day: number;
  reduce: boolean;
}) {
  return (
    <m.svg
      key={`postmark-${day}`}
      viewBox="0 0 40 40"
      aria-hidden="true"
      initial={reduce ? false : { scale: 1.32, rotate: -14, opacity: 0.4 }}
      animate={{ scale: 1, rotate: -6, opacity: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute inset-0 m-auto h-9 w-9"
    >
      <circle
        cx="20"
        cy="20"
        r="16.5"
        fill="rgba(143, 29, 34, 0.1)"
        stroke={PRESS_CRIMSON}
        strokeWidth="1.7"
      />
      <circle
        cx="20"
        cy="20"
        r="13"
        fill="none"
        stroke={PRESS_CRIMSON}
        strokeWidth="0.7"
        strokeDasharray="2 1.8"
      />
    </m.svg>
  );
}

/** Bưu kiện báo giấy cột dây gai chéo + dấu sáp đỏ mời chạm khi vào tầm nhìn. */
function PressParcelGift({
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

  const twineOpen = isGiftOpening;

  return (
    <div
      ref={hostRef}
      className="border-2 border-[#1C1B18] bg-[#FAF6ED] p-6 text-center"
    >
      <h2
        className="text-2xl font-bold uppercase"
        style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
      >
        Mừng Hỷ Sự
      </h2>

      <button
        type="button"
        onClick={onGiftClick}
        aria-label="Mở bưu kiện báo mừng cưới"
        className="group relative mx-auto mt-5 block w-full max-w-[300px] cursor-pointer overflow-hidden border border-[#1C1B18] bg-[#EFE7D8] px-5 pt-7 pb-6 transition hover:bg-[#EAE1CF] focus:outline-none"
      >
        {/* Hai sợi dây gai cột bưu phẩm chữ thập giao đúng tâm dấu sáp (pt-7 = 28px + 40px = 68px) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition duration-300"
          style={{
            opacity: twineOpen ? 0.35 : 0.85,
            transform: twineOpen ? "scale(1.04)" : "scale(1)",
          }}
        >
          <span className="absolute inset-x-0 top-[68px] h-[2.5px] -translate-y-1/2 bg-[#8B6F47] shadow-[0_2px_0_rgba(214,196,161,0.75)]" />
          <span className="absolute inset-y-0 left-1/2 w-[2.5px] -translate-x-1/2 bg-[#8B6F47] shadow-[2px_0_0_rgba(214,196,161,0.75)]" />
        </div>

        <m.div
          animate={
            reduce
              ? { scale: 1 }
              : twineOpen
                ? { scale: 1.12, rotate: -10 }
                : nudgePlayed
                  ? { scale: [1, 1.07, 1], rotate: [0, -3, 0] }
                  : { scale: 1 }
          }
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center"
        >
          <img
            src={`${ASSET_BASE}/dau-sap-niem-phong.webp`}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-contain drop-shadow-md"
          />
        </m.div>

        <span
          className="relative z-10 mt-3 inline-block border border-[#1C1B18] bg-[#FAF6ED] px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase"
          style={{ fontFamily: MONO_FONT, color: PRESS_CRIMSON }}
        >
          {giftStage === "glow"
            ? "Đang tháo dây bưu kiện..."
            : giftStage === "open"
              ? "Xem thông tin mừng cưới"
              : "Chạm mở bưu kiện mừng cưới"}
        </span>
      </button >
    </div >
  );
}

/** Ô ảnh Phóng Sự Cưới tự hiện theo nhịp báo chí kèm fallback đáy trang (0 kẹt opacity: 0). */
function PressPhotoTile({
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
        return true;
      }
      return false;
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

  const initialTilt = idx % 2 === 0 ? -0.8 : 0.8;
  const visible = reduce || shown;

  return (
    <div
      ref={ref}
      className={cn(isLead && "col-span-2")}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translate3d(0px, 0px, 0px) rotate(0deg)"
          : `translate3d(0px, 16px, 0px) rotate(${initialTilt}deg)`,
        transition: reduce
          ? "none"
          : `transform 540ms cubic-bezier(0.22, 1, 0.36, 1) ${(idx % 3) * 70}ms, opacity 480ms ease-out ${(idx % 3) * 70}ms`,
        willChange: visible ? undefined : "transform, opacity",
      }}
    >
      {children}
    </div>
  );
}

export function NhatBaoHySuTemplate({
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
    coverSfx: "newspaper-broadsheet-unfold",
    finishMs: 1560,
    contained,
  });

  const {
    stage: giftStage,
    setStage: setGiftStage,
    isOpening: isGiftOpening,
    isModalOpen: giftModalOpen,
    handleGiftClick,
    handleCloseModal: handleCloseGiftModal,
  } = useStandardGiftBox("press-parcel-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: data.ui?.eventsTitle || "Lễ Thành Hôn",
        venueName: "Nhà Hàng Tiệc Cưới",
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
  const primaryLunar =
    formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt";

  const [openingContained, setOpeningContained] = React.useState<boolean | null>(
    null,
  );
  const effectiveContained =
    !coverGone && isOpening && openingContained !== null
      ? openingContained
      : contained;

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
    defaultYmd: { year: 2027, month: 2, day: 20 },
  });

  const activeCalendarSummary = React.useMemo(() => {
    const ev = calActiveEvent ?? targetEvent;
    if (!ev) return null;
    const parts = formatWeddingDateParts(ev.startsAt || eventDateStr);
    const evLunar = formatLunarDateClean(ev.lunarDate) || primaryLunar;
    return {
      dayText: String(activeDayInView).padStart(2, "0"),
      monthText: calGrid.monthText,
      yearText: calGrid.yearText,
      lunarText: evLunar,
      title: ev.title || "Lễ Thành Hôn",
      time: parts.time || dateParts.time || "10:00",
    };
  }, [
    calActiveEvent,
    targetEvent,
    eventDateStr,
    primaryLunar,
    activeDayInView,
    calGrid.monthText,
    calGrid.yearText,
    dateParts.time,
  ]);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const groomName = data.couple?.groomName?.trim() || "Tuấn Kiệt";
  const brideName = data.couple?.brideName?.trim() || "Minh Thư";
  const groomTitle = data.couple?.groomTitle?.trim() || "";
  const brideTitle = data.couple?.brideTitle?.trim() || "";
  const groomFullName = data.couple?.groomFullName?.trim() || groomName;
  const brideFullName = data.couple?.brideFullName?.trim() || brideName;
  const coupleDisplayName = `${groomName} & ${brideName}`;
  const coverEyebrow =
    data.ui?.eyebrow?.trim() || "Thiệp mời tham dự lễ cưới";
  const effectiveWeddingSlug = weddingSlug || data.weddingSlug;
  const displayGuest =
    guestName?.trim() || data.ui?.defaultGuestName || "Quý Khách Quý Mến";

  const calendarExportEvent = calActiveEvent ?? targetEvent;
  const googleCalUrl = React.useMemo(
    () =>
      buildGoogleCalendarUrl({
        title: `Lễ cưới ${coupleDisplayName}`,
        eventDateStr: calendarExportEvent?.startsAt || eventDateStr,
        details: `Trân trọng kính mời tham dự lễ cưới ${coupleDisplayName}`,
        location:
          calendarExportEvent?.venueAddress ||
          calendarExportEvent?.venueName ||
          "TP. Hồ Chí Minh",
      }),
    [coupleDisplayName, calendarExportEvent, eventDateStr],
  );

  const heroPhotoUrl =
    data.photos?.heroUrl?.trim() || data.photos?.gallery?.[0]?.url || "";
  const plan: WeddingPlan = (data.plan as WeddingPlan) || "pro";
  const isFree = plan === "free";
  const galleryLimit = isFree ? 5 : plan === "pro" ? 30 : 50;
  const albumPhotos: TemplatePhotoItem[] = (data.photos?.gallery || []).slice(
    0,
    galleryLimit,
  );
  const dressColors = getDressColors(data, DEFAULT_DRESS_COLORS);

  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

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

  const quoteText =
    data.quote?.trim() ||
    "Giữa muôn ngàn ngã rẽ của cuộc đời, điều bình yên nhất là hai ta chọn đi cùng nhau tới suốt chặng đường sau.";
  const quoteFirstChar = quoteText.slice(0, 1);
  const quoteRest = quoteText.slice(1);

  const coverRootRef = React.useRef<HTMLDivElement | null>(null);
  const topFoldRef = React.useRef<HTMLDivElement | null>(null);
  const bottomFoldRef = React.useRef<HTMLDivElement | null>(null);
  const leftBandRef = React.useRef<HTMLDivElement | null>(null);
  const rightBandRef = React.useRef<HTMLDivElement | null>(null);
  const sealBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const cornerHintRef = React.useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);
  const coverTouchStartY = React.useRef<number | null>(null);

  const triggerOpen = React.useCallback(() => {
    if (coverGone || isOpening) return;
    setOpeningContained(contained);
    coverStartedAtRef.current = null;
    handleOpenCover();
  }, [coverGone, isOpening, contained, handleOpenCover]);

  // Góc báo khẽ nhúc nhích mời chạm mở (0% CPU ngoài màn hình)
  React.useEffect(() => {
    if (coverGone || isOpening || reduce) return;
    const rootEl = coverRootRef.current;
    const hintEl = cornerHintRef.current;
    if (!rootEl || !hintEl) return;

    let inView = true;
    let rafId = 0;
    const started = performance.now();

    const stepCorner = (now: number) => {
      if (!inView) return;
      const t = (now - started) / 1000;
      const lift = Math.sin(t * 2.1) * 2.5;
      const rot = Math.sin(t * 2.1) * 1.8;
      hintEl.style.transform = `translate3d(0px, ${lift.toFixed(2)}px, 0px) rotate(${rot.toFixed(2)}deg)`;
      rafId = requestAnimationFrame(stepCorner);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            if (visible && !inView) {
              inView = true;
              rafId = requestAnimationFrame(stepCorner);
            } else if (!visible && inView) {
              inView = false;
              cancelAnimationFrame(rafId);
            }
          },
          { threshold: 0.05 },
        )
        : null;

    io?.observe(rootEl);
    rafId = requestAnimationFrame(stepCorner);
    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [coverGone, isOpening, reduce]);

  // Chuỗi mở 1-RAF: Bật sáp + Rút đai giấy -> Trải mở tờ nhật báo gấp ngang 3D -> Báo thật tiến vào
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
      const topEl = topFoldRef.current;
      const botEl = bottomFoldRef.current;
      const lBand = leftBandRef.current;
      const rBand = rightBandRef.current;
      const sealEl = sealBtnRef.current;

      // Pha 1 (0ms -> 260ms): Dấu sáp đỏ bật tách & Hai đầu đai giấy rút sang hai bên
      const p1 = clamp01(elapsed / 260);
      const p1Ease = 1 - Math.pow(1 - p1, 3);
      if (sealEl) {
        const sc = p1 < 0.38 ? 1 + (p1 / 0.38) * 0.14 : 1.14 - ((p1 - 0.38) / 0.62) * 0.34;
        const op = p1 < 0.3 ? 1 : 1 - (p1 - 0.3) / 0.7;
        sealEl.style.transform = `translate3d(-50%, -50%, 0px) scale(${sc.toFixed(3)})`;
        sealEl.style.opacity = op.toFixed(3);
      }
      if (lBand) {
        lBand.style.transform = `translate3d(-${(115 * p1Ease).toFixed(1)}%, 0px, 0px)`;
        lBand.style.opacity = (1 - p1Ease).toFixed(3);
      }
      if (rBand) {
        rBand.style.transform = `translate3d(${(115 * p1Ease).toFixed(1)}%, 0px, 0px)`;
        rBand.style.opacity = (1 - p1Ease).toFixed(3);
      }

      // Pha 2 (220ms -> 1160ms): Trải mở tờ nhật báo gấp ngang đơn mặt WebKit-safe (rotateX ±88deg)
      const p2 = clamp01((elapsed - 220) / 940);
      const p2Ease =
        p2 < 0.5
          ? 4 * p2 * p2 * p2
          : 1 - Math.pow(-2 * p2 + 2, 3) / 2;
      const foldFade = 1 - clamp01((p2 - 0.68) / 0.32);

      if (topEl) {
        const deg = 88 * p2Ease;
        const ty = -14 * p2Ease;
        topEl.style.transform = `perspective(1200px) translate3d(0px, ${ty.toFixed(2)}%, 0px) rotateX(${deg.toFixed(2)}deg)`;
        topEl.style.opacity = foldFade.toFixed(3);
      }
      if (botEl) {
        const deg = -88 * p2Ease;
        const ty = 14 * p2Ease;
        botEl.style.transform = `perspective(1200px) translate3d(0px, ${ty.toFixed(2)}%, 0px) rotateX(${deg.toFixed(2)}deg)`;
        botEl.style.opacity = foldFade.toFixed(3);
      }

      // Pha 3 (520ms -> 1480ms): Thân báo thật tiến mượt vào scale(0.94 -> 1)
      if (bodyEl) {
        const p3 = clamp01((elapsed - 520) / 960);
        const p3Ease = 1 - Math.pow(1 - p3, 3);
        if (p3 >= 1) {
          bodyEl.style.transform = "none";
        } else {
          const s = 0.94 + 0.06 * p3Ease;
          bodyEl.style.transform = `scale(${s.toFixed(4)})`;
        }
      }

      if (elapsed < 1540) {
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
        side: "NHÀ GÁI",
        parents: brideParents,
        title: brideTitle,
        name: brideFullName,
        role: "Cô dâu",
      },
      {
        side: "NHÀ TRAI",
        parents: groomParents,
        title: groomTitle,
        name: groomFullName,
        role: "Chú rể",
      },
    ]
    : [
      {
        side: "NHÀ TRAI",
        parents: groomParents,
        title: groomTitle,
        name: groomFullName,
        role: "Chú rể",
      },
      {
        side: "NHÀ GÁI",
        parents: brideParents,
        title: brideTitle,
        name: brideFullName,
        role: "Cô dâu",
      },
    ];

  return (
    <div
      data-template-id="nhat-bao-hy-su"
      className={cn(
        "relative w-full antialiased selection:bg-[#8F1D22]/15 selection:text-[#1C1B18]",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-clip"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-clip",
      )}
      style={{
        backgroundColor: NEWSPRINT_BG,
        color: INK_BLACK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Vân giấy báo cổ mờ toàn trang */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-70"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-newsprint-paper.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Giai Điệu Báo Hỷ Cổ Điển"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {coverGone && (
        <NewspaperReadingBar contained={effectiveContained} reduce={reduce} />
      )}

      {/* ============================================================
          BÌA NHẬT BÁO GẤP NGANG 3D + ĐAI GIẤY + DẤU SÁP ĐỎ (1-RAF)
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
            const dy = Math.abs(
              (e.touches[0]?.clientY ?? 0) - coverTouchStartY.current,
            );
            if (dy > 26) {
              coverTouchStartY.current = null;
              triggerOpen();
            }
          }}
          onTouchEnd={() => {
            coverTouchStartY.current = null;
          }}
          className={cn(
            "absolute inset-0 z-50 cursor-pointer overflow-hidden select-none touch-manipulation",
            isOpening && "pointer-events-none",
          )}
          style={{
            perspective: "1200px",
            WebkitPerspective: "1200px",
          }}
          animate={reduce && isOpening ? { opacity: 0 } : { opacity: 1 }}
          transition={reduce ? { duration: 0.18 } : { duration: 0 }}
        >
          {/* Nửa Trên tờ báo gấp (origin-top) */}
          <div
            ref={topFoldRef}
            className="absolute inset-x-0 top-0 z-10 flex h-1/2 origin-top flex-col justify-between overflow-hidden px-5 pt-5 pb-11 text-center"
            style={{
              backgroundColor: NEWSPRINT_BG,
              backgroundImage: `url(${ASSET_BASE}/nen-giay-kem-co-dien.webp)`,
              backgroundSize: "cover",
              willChange: "transform, opacity",
              ...WEBKIT_BACKFACE_HIDDEN,
            }}
          >
            <div className="mx-auto w-full max-w-[360px]">
              <div
                className="flex items-center justify-between border-b border-[#1C1B18]/45 pb-1.5 text-[9.5px] font-semibold tracking-[0.18em] uppercase"
                style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
              >
                <span>SỐ ĐẶC BIỆT</span>
                <span>{dateParts.dotDate}</span>
              </div>

              <div className="mt-2 border-t-[2.5px] border-b border-[#1C1B18] py-1.5">
                <p
                  className="text-[10px] font-bold tracking-[0.2em] uppercase"
                  style={{ fontFamily: MONO_FONT, color: PRESS_CRIMSON }}
                >
                  {coverEyebrow}
                </p>
                <p
                  className="mt-0.5 text-lg font-bold tracking-[0.1em] uppercase"
                  style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                >
                  HỶ BÁO THÀNH HÔN
                </p>
              </div>
            </div>

            <div className="mx-auto my-auto w-full max-w-[360px]">
              <h1
                className="px-2 font-normal leading-[1.25] break-words"
                style={{
                  fontFamily: 'var(--font-alex-brush), "Alex Brush", cursive',
                  fontSize: "clamp(2.25rem, 9.2vw, 3rem)",
                  color: INK_BLACK,
                  fontSynthesis: "none",
                }}
              >
                <span className="block">{groomName}</span>
                <span
                  className="my-0.5 block text-[0.58em] leading-none"
                  style={{ color: PRESS_CRIMSON }}
                >
                  &amp;
                </span>
                <span className="block">{brideName}</span>
              </h1>
            </div>

            {/* Bóng rãnh nếp gấp báo phía đáy nửa trên */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
              style={{
                background:
                  "linear-gradient(to top, rgba(28,27,24,0.16), transparent)",
              }}
            />
          </div>

          {/* Nửa Dưới tờ báo gấp (origin-bottom) */}
          <div
            ref={bottomFoldRef}
            className="absolute inset-x-0 bottom-0 z-10 flex h-1/2 origin-bottom flex-col justify-between overflow-hidden px-5 pt-12 pb-6 text-center"
            style={{
              backgroundColor: NEWSPRINT_BG,
              backgroundImage: `url(${ASSET_BASE}/nen-giay-kem-co-dien.webp)`,
              backgroundSize: "cover",
              willChange: "transform, opacity",
              ...WEBKIT_BACKFACE_HIDDEN,
            }}
          >
            {/* Bóng nếp gấp ngang + vân rãnh báo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-9"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(28,27,24,0.18), transparent)",
              }}
            />
            <img
              src={`${ASSET_BASE}/newspaper-fold-line.webp`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-3 w-full object-cover opacity-75"
            />

            <div className="mx-auto my-auto w-full max-w-[340px] border border-[#1C1B18]/45 bg-[#FAF6ED]/88 px-4 py-3.5">
              <p
                className="text-[10px] font-semibold tracking-[0.18em] uppercase"
                style={{ fontFamily: MONO_FONT, color: PRESS_CRIMSON }}
              >
                Kính gửi bạn đọc danh dự
              </p>
              <p
                className="mt-1 line-clamp-2 text-base font-bold break-words"
                style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
              >
                {displayGuest}
              </p>
              <p
                className="mt-1 text-xs"
                style={{ fontFamily: EDITORIAL_FONT, color: INK_MUTED }}
              >
                {dateParts.weekday}, {dateParts.dotDate} ·{" "}
                {dateParts.time || "10:00"}
              </p>
            </div>

            <div className="mx-auto w-full max-w-[340px]">
              <button
                type="button"
                data-cover-open="true"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerOpen();
                }}
                className="inline-flex min-h-[44px] w-full max-w-[230px] cursor-pointer items-center justify-center border border-[#1C1B18] bg-[#1C1B18] px-5 text-[11px] font-semibold tracking-[0.18em] text-[#F4EFE6] uppercase transition hover:bg-[#8F1D22] focus:outline-none"
                style={{ fontFamily: MONO_FONT }}
              >
                Chạm Mở Ấn Bản
              </button>
            </div>

            {/* Góc giấy dưới bên phải khẽ phập phồng mời mở */}
            <div
              ref={cornerHintRef}
              aria-hidden="true"
              className="pointer-events-none absolute right-2 bottom-2 h-6 w-6 border-r-2 border-b-2 border-[#8F1D22]/45"
              style={{ willChange: reduce ? undefined : "transform" }}
            />
          </div>

          {/* Hai dải Đai Giấy Niêm Phong chạy ngang rãnh giữa */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex h-9 -translate-y-1/2 items-center"
          >
            <div
              ref={leftBandRef}
              className="h-full w-1/2 border-y border-[#1C1B18]/45 bg-[#EAE1D1]"
              style={{ willChange: "transform, opacity" }}
            />
            <div
              ref={rightBandRef}
              className="h-full w-1/2 border-y border-[#1C1B18]/45 bg-[#EAE1D1]"
              style={{ willChange: "transform, opacity" }}
            />
          </div>

          {/* Dấu Sáp Niêm Phong ở tâm rãnh gấp */}
          <button
            ref={sealBtnRef}
            type="button"
            data-cover-open="true"
            onClick={(e) => {
              e.stopPropagation();
              triggerOpen();
            }}
            aria-label="Chạm dấu sáp đỏ mở trang nhật báo"
            className="absolute top-1/2 left-1/2 z-30 flex h-20 w-20 cursor-pointer items-center justify-center rounded-full focus:outline-none"
            style={{
              transform: "translate3d(-50%, -50%, 0px)",
              willChange: "transform, opacity",
            }}
          >
            <img
              src={`${ASSET_BASE}/dau-sap-niem-phong.webp`}
              alt="Dấu sáp niêm phong"
              className="h-full w-full object-contain drop-shadow-md"
            />
          </button>
        </m.div>
      )}

      {/* ============================================================
          THÂN BÁO IN 10 PHẦN CHUẨN CANONICAL_SECTION_ORDER
          ============================================================ */}
      <div
        ref={scrollBodyRef}
        className="relative z-10 mx-auto max-w-[500px] origin-[50%_40%] px-4 py-6 sm:px-6 sm:py-8"
        style={{
          willChange: !coverGone ? "transform" : undefined,
          transform: !coverGone && !reduce ? "scale(0.94)" : undefined,
        }}
      >
        <main className="flex flex-col gap-8">
          {/* 1. HERO TRANG NHẤT + DROP CAP + ĐẾM NGƯỢC CHỮ CHÌ (`order: -1`) */}
          <section style={{ order: -1 }} className="space-y-5">
            <div>
              <div
                className="flex items-center justify-between gap-2 pb-1.5 text-[10px] font-semibold tracking-[0.16em] uppercase"
                style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
              >
                <span>SỐ ĐẶC BIỆT</span>
                <span>{dateParts.dotDate}</span>
              </div>

              <DoubleEditorialRule coverGone={coverGone} reduce={reduce} />

              <div className="py-2.5 text-center">
                <p
                  className="text-[10px] font-bold tracking-[0.2em] uppercase"
                  style={{ fontFamily: MONO_FONT, color: PRESS_CRIMSON }}
                >
                  {coverEyebrow}
                </p>
                <h2
                  className="mt-1 text-3xl font-bold tracking-[0.04em] uppercase sm:text-4xl"
                  style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                >
                  Hỷ Báo Thành Hôn
                </h2>
              </div>

              <DoubleEditorialRule coverGone={coverGone} reduce={reduce} />
            </div>

            <div className="text-center">
              <p
                className="text-[11px] font-semibold tracking-[0.16em] uppercase"
                style={{ fontFamily: MONO_FONT, color: PRESS_CRIMSON }}
              >
                Kính gửi bạn đọc danh dự:{" "}
                <span className="text-[#1C1B18]">{displayGuest}</span>
              </p>
              <p
                className="mt-2 font-bold leading-[1.08] break-words"
                style={{
                  fontFamily: TITLE_FONT,
                  fontSize: "clamp(2rem, 8.2vw, 2.75rem)",
                  color: INK_BLACK,
                }}
              >
                <span className="inline-block">{groomName}</span>{" "}
                <span className="italic" style={{ color: PRESS_CRIMSON }}>
                  &amp;
                </span>{" "}
                <span className="inline-block">{brideName}</span>
              </p>
            </div>

            <figure className="border border-[#1C1B18] bg-[#FAF6ED] p-1.5">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#EDE5D6]">
                <FrontPagePhotoImage
                  heroPhotoUrl={heroPhotoUrl}
                  coupleDisplay={coupleDisplayName}
                  highPriority={coverGone}
                />
              </div>
              <figcaption
                className="mt-1.5 flex items-center justify-between gap-2 text-[10px] tracking-[0.12em]"
                style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
              >
                <span className="min-w-0 truncate">
                  ẢNH TRANG NHẤT · {coupleDisplayName.toUpperCase()}
                </span>
                <span className="shrink-0">{dateParts.dotDate}</span>
              </figcaption>
            </figure>

              {/* Đoạn dẫn bài báo có Drop Cap đóng khung chữ chì (flow-root chống tràn float khi quote ngắn) */}
              <div className="flow-root border-t border-[#1C1B18]/35 pt-4">
                <p
                  className="text-[15.5px] leading-[1.8]"
                  style={{ fontFamily: EDITORIAL_FONT, color: INK_BLACK }}
                >
                  <m.span
                    key={coverGone ? "cap-shown" : "cap-idle"}
                    initial={
                      coverGone && !reduce ? { scale: 1.18, opacity: 0.6 } : false
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="float-left mt-1 mr-3 border border-[#1C1B18]/40 bg-[#FAF6ED] px-2.5 py-1.5 text-[44px] leading-[0.82] font-bold"
                    style={{ fontFamily: TITLE_FONT, color: PRESS_CRIMSON }}
                  >
                    {quoteFirstChar}
                  </m.span>
                  {quoteRest}
                </p>
              </div>

              <LetterpressCountdown eventDateStr={eventDateStr} reduce={reduce} />
          </section>

          {/* CHỈ RENDER CÁC SECTION DƯỚI KHI BÌA ĐÃ MỞ XONG */}
          {coverGone && (
            <>
              {/* 2. FAMILY: CÁO THỊ HAI GIA ĐÌNH (`orderOf("family")`) */}
              {!hiddenSections.has("family") && (
                <section style={{ order: orderOf("family") }}>
                  <StandardReveal>
                    <div className="border-y border-[#1C1B18] py-5">
                      <h2
                        className="border-b border-[#1C1B18]/35 pb-2.5 text-center text-xl font-bold tracking-[0.14em] uppercase"
                        style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                      >
                        Cáo Thị Hai Gia Đình
                      </h2>
                      <div className="relative mt-4 grid grid-cols-2 items-stretch">
                        {/* Đường kẻ dọc báo chí ngăn đôi chính giữa */}
                        <m.span
                          aria-hidden="true"
                          initial={reduce ? false : { scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                          className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 origin-top bg-[#1C1B18]/35"
                        />

                        {familyCols.map((col) => (
                          <div
                            key={col.side}
                            className="flex min-w-0 flex-col justify-between px-3 text-center"
                          >
                            <div>
                              <div
                                className="text-[11px] font-bold tracking-[0.18em]"
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: PRESS_CRIMSON,
                                }}
                              >
                                {col.side}
                              </div>
                              <div
                                className="mt-2 space-y-1 text-xs leading-relaxed"
                                style={{
                                  fontFamily: EDITORIAL_FONT,
                                  color: INK_MUTED,
                                }}
                              >
                                {col.parents.length > 0 ? (
                                  col.parents.map((p, pIdx) => (
                                    <p
                                      key={`${col.side}-${pIdx}`}
                                      className="break-words"
                                    >
                                      {p}
                                    </p>
                                  ))
                                ) : (
                                  <p>Gia đình song thân</p>
                                )}
                              </div>
                            </div>
                            <div className="mt-4 border-t border-dotted border-[#1C1B18]/35 pt-2.5">
                              <p
                                className="text-[10px] tracking-[0.14em] uppercase"
                                style={{
                                  fontFamily: MONO_FONT,
                                  color: INK_MUTED,
                                }}
                              >
                                {col.title || col.role}
                              </p>
                              <p
                                className="mt-0.5 text-lg font-bold break-words"
                                style={{
                                  fontFamily: TITLE_FONT,
                                  color: INK_BLACK,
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

              {/* 3. MAP & EVENTS: Ô TIN GIỜ LỄ & ĐỊA ĐIỂM (`orderOf("map")`) */}
              {!hiddenSections.has("map") && (
                <section style={{ order: orderOf("map") }}>
                  <StandardReveal className="space-y-4">
                    <img
                      src={`${ASSET_BASE}/vintage-divider-rule.webp`}
                      alt=""
                      aria-hidden="true"
                      className="mx-auto h-4 w-auto object-contain"
                    />
                    <h2
                      className="text-center text-xl font-bold tracking-[0.12em] uppercase"
                      style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                    >
                      {data.ui?.eventsTitle?.trim() || "Giờ Lễ & Địa Điểm"}
                    </h2>

                    <div className="space-y-3.5">
                      {visibleEvents.map((evt, idx) => {
                        const eDate = evt.startsAt || eventDateStr;
                        const eParts = formatWeddingDateParts(eDate);
                        const eLunar = evt.lunarDate
                          ? formatLunarDateClean(evt.lunarDate)
                          : "";
                        const mapHref = getEventDirectionsUrl(evt);

                        return (
                          <div
                            key={evt.id || `evt-${idx}`}
                            className="border border-[#1C1B18] bg-[#FAF6ED] px-4 py-5 text-center"
                          >
                            <p
                              className="text-[10.5px] font-bold tracking-[0.2em] uppercase"
                              style={{
                                fontFamily: MONO_FONT,
                                color: PRESS_CRIMSON,
                              }}
                            >
                              TIN {String(idx + 1).padStart(2, "0")} ·{" "}
                              {eParts.dotDate}
                            </p>

                            <p
                              className="mt-2 text-4xl font-bold leading-none tabular-nums"
                              style={{
                                fontFamily: MONO_FONT,
                                color: INK_BLACK,
                              }}
                            >
                              {eParts.time || "10:00"}
                            </p>

                            <p
                              className="mt-2 text-xs font-semibold"
                              style={{
                                fontFamily: MONO_FONT,
                                color: INK_MUTED,
                              }}
                            >
                              {formatDateLine(eParts)}
                            </p>

                            {eLunar && (
                              <p
                                className="mt-0.5 text-xs italic"
                                style={{
                                  fontFamily: EDITORIAL_FONT,
                                  color: INK_MUTED,
                                }}
                              >
                                Âm lịch: {eLunar}
                              </p>
                            )}

                            <h3
                              className="mt-3 text-xl font-bold break-words"
                              style={{
                                fontFamily: TITLE_FONT,
                                color: PRESS_CRIMSON,
                              }}
                            >
                              {evt.title}
                            </h3>

                            {evt.venueName && (
                              <p className="mt-1.5 text-sm font-bold break-words">
                                {evt.venueName}
                              </p>
                            )}
                            {evt.venueAddress && (
                              <p
                                className="mt-1 text-xs leading-relaxed break-words"
                                style={{
                                  fontFamily: EDITORIAL_FONT,
                                  color: INK_MUTED,
                                }}
                              >
                                {evt.venueAddress}
                              </p>
                            )}

                            {mapHref && (
                              <a
                                href={mapHref}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 border border-[#1C1B18] bg-[#1C1B18] px-5 text-xs font-semibold text-[#F4EFE6] transition hover:bg-[#8F1D22]"
                              >
                                <MapPin
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Xem Bản Đồ Chỉ Đường</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {data.timeline &&
                      data.timeline.length > 0 &&
                      !hiddenSections.has("timeline") && (
                        <div className="border border-[#1C1B18] bg-[#FAF6ED] p-4">
                          <h3
                            className="mb-3 text-center text-xs font-bold tracking-[0.2em] uppercase"
                            style={{ fontFamily: MONO_FONT }}
                          >
                            Chương Trình Trong Ngày
                          </h3>
                          <div className="space-y-2.5">
                            {data.timeline.slice(0, 6).map((item, idx) => (
                              <div
                                key={`${item.time}-${idx}`}
                                className="flex items-baseline justify-between gap-3 border-b border-dotted border-[#1C1B18]/30 pb-2 last:border-b-0 last:pb-0"
                              >
                                <span
                                  className="shrink-0 text-xs font-bold tabular-nums"
                                  style={{
                                    fontFamily: MONO_FONT,
                                    color: PRESS_CRIMSON,
                                  }}
                                >
                                  {item.time}
                                </span>
                                <span
                                  className="min-w-0 text-right text-sm break-words"
                                  style={{ fontFamily: EDITORIAL_FONT }}
                                >
                                  {item.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </StandardReveal>
                </section>
              )}

              {/* 4. STORY: PHÓNG SỰ CHUYỆN CHÚNG MÌNH (`orderOf("story")`) */}
              {isStoryVisible && (
                <section style={{ order: orderOf("story") }}>
                  <StandardReveal className="space-y-3">
                    <h2
                      className="text-center text-xl font-bold tracking-[0.12em] uppercase"
                      style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                    >
                      Chuyện Chúng Mình
                    </h2>
                    <NewspaperSerialStory
                      milestones={storyMilestones}
                      sfxMuted={sfxMuted}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 5. DRESS CODE: MẪU MỰC IN NHÀ BÁO (`orderOf("dresscode")`) */}
              {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
                <section style={{ order: orderOf("dresscode") }}>
                  <StandardReveal>
                    <div className="border-y border-[#1C1B18] py-5 text-center">
                      <h2
                        className="text-xl font-bold tracking-[0.12em] uppercase"
                        style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                      >
                        Trang Phục Dự Tiệc
                      </h2>
                      <div
                        className={cn(
                          "mt-4 flex items-center justify-center",
                          dressColors.length >= 6 ? "gap-2" : "gap-3",
                        )}
                      >
                        {dressColors.map((hex, i) => (
                          <div
                            key={`${hex}-${i}`}
                            aria-label={hex}
                            className={cn(
                              "relative shrink-0 rounded-[2px] border border-[#1C1B18]/45 p-[3px]",
                              dressColors.length >= 6
                                ? "h-9 w-9 sm:h-10 sm:w-10"
                                : "h-10 w-10 sm:h-11 sm:w-11",
                            )}
                            style={{ backgroundColor: hex }}
                          >
                            <span
                              aria-hidden="true"
                              className="block h-full w-full border border-[#FAF6ED]/55"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute right-1 bottom-1 h-1 w-1 rounded-full bg-[#1C1B18]/35"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 6. CALENDAR: PHỤ TRƯƠNG LỊCH THÁNG ĐÓNG MỘC ĐỎ ĐA THÁNG (`orderOf("calendar")`) */}
              {!hiddenSections.has("calendar") && (
                <section style={{ order: orderOf("calendar") }}>
                  <StandardReveal>
                    <div className="border border-[#1C1B18] bg-[#FAF6ED] p-5 text-center">
                      <h2
                        className="text-xl font-bold tracking-[0.12em] uppercase"
                        style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                      >
                        Tháng {calGrid.monthText} · {calGrid.yearText}
                      </h2>

                      <CalendarMonthTabs
                        eventMonths={eventMonths}
                        activeMonthKey={activeMonthKey}
                        onSelectMonth={selectMonth}
                        activeClassName="border border-[#1C1B18] bg-[#1C1B18] text-[#F4EFE6]"
                        inactiveClassName="border border-[#1C1B18]/40 bg-[#F4EFE6] text-[#1C1B18] hover:border-[#8F1D22]"
                        fontFamily={MONO_FONT}
                        sfxMuted={sfxMuted}
                      />

                      <div
                        className="mt-4 grid grid-cols-7 gap-1 border-t border-[#1C1B18]/30 pt-3 text-center text-[11px] font-bold"
                        style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
                      >
                        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                          <div key={d} className="py-1">
                            {d}
                          </div>
                        ))}
                      </div>

                      <div
                        className="mt-1 grid grid-cols-7 gap-1 text-center text-sm"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {calGrid.cells.map((cell, idx) => {
                          if (!cell.day)
                            return <div key={`empty-${idx}`} className="h-10" />;
                          const dayNumCell = cell.day;
                          const isEventDay =
                            cell.events.length > 0 || cell.isPrimary;
                          const isActiveStamped =
                            isEventDay && activeDayInView === dayNumCell;

                          if (!isEventDay) {
                            return (
                              <div
                                key={`day-${dayNumCell}`}
                                className="flex h-10 items-center justify-center"
                                style={{ color: INK_BLACK }}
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
                                playInteractionSfx("vintage-stamp", {
                                  muted: sfxMuted,
                                });
                                setSelectedCalDay(dayNumCell);
                              }}
                              className="relative flex h-10 cursor-pointer items-center justify-center font-bold text-[#8F1D22] focus:outline-none"
                            >
                              {isActiveStamped ? (
                                <PressPostmarkRing
                                  day={dayNumCell}
                                  reduce={reduce}
                                />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-1 rounded-full border border-[#8F1D22]/45 bg-[#8F1D22]/5"
                                />
                              )}
                              <span className="relative z-10">
                                {dayNumCell}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {activeCalendarSummary && (
                        <div className="mt-4 border-t border-[#1C1B18]/25 pt-3 text-xs leading-relaxed">
                          <p
                            className="font-semibold"
                            style={{ fontFamily: MONO_FONT, color: INK_BLACK }}
                          >
                            Ngày {activeCalendarSummary.dayText}/
                            {activeCalendarSummary.monthText}/
                            {activeCalendarSummary.yearText} ·{" "}
                            {activeCalendarSummary.title} (
                            {activeCalendarSummary.time})
                          </p>
                          <p
                            className="mt-0.5 italic"
                            style={{
                              fontFamily: EDITORIAL_FONT,
                              color: INK_MUTED,
                            }}
                          >
                            Âm lịch: {activeCalendarSummary.lunarText}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex justify-center">
                        <a
                          href={googleCalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 border border-[#1C1B18] bg-white px-5 text-xs font-semibold text-[#1C1B18] transition hover:bg-[#1C1B18] hover:text-[#F4EFE6]"
                        >
                          <CalendarPlus
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Lưu Vào Lịch Điện Thoại</span>
                        </a>
                      </div>
                    </div>
                  </StandardReveal>
                </section>
              )}

              {/* 7. GIFT: BƯU KIỆN BÁO GIẤY CỘT DÂY GAI (`orderOf("gift")`) */}
              {!hiddenSections.has("gift") && (
                <section style={{ order: orderOf("gift") }}>
                  <StandardReveal>
                    <PressParcelGift
                      giftStage={giftStage}
                      isGiftOpening={isGiftOpening}
                      onGiftClick={handleGiftClick}
                      reduce={reduce}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* 8. RSVP: PHIẾU CẮT GÓC BÁO (`orderOf("rsvp")`) */}
              {!hiddenSections.has("rsvp") && (
                <section style={{ order: orderOf("rsvp") }} className="relative">
                  <StandardReveal>
                    {/* Biểu tượng kéo nhỏ SVG đánh dấu mép phiếu cắt góc báo */}
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3 left-4 z-10 h-5 w-5 bg-[#F4EFE6] p-0.5 text-[#1C1B18]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="6" cy="6" r="2.5" />
                      <circle cx="6" cy="18" r="2.5" />
                      <line x1="20" y1="4" x2="8.12" y2="15.88" />
                      <line x1="14.47" y1="14.48" x2="20" y2="20" />
                      <line x1="8.12" y1="8.12" x2="12" y2="12" />
                    </svg>

                    <TemplateRsvpSection
                      data={data}
                      mode={mode}
                      tone="minimal"
                      customTheme={PRESS_RSVP_THEME}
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

              {/* 9. ALBUM: PHÓNG SỰ ẢNH DÁN BĂNG KEO GIẤY (`orderOf("album")`) */}
              {!hiddenSections.has("album") && albumPhotos.length > 0 && (
                <section
                  data-section-key="album"
                  style={{ order: orderOf("album") }}
                  className="space-y-4"
                >
                  <StandardReveal>
                    <h2
                      className="text-center text-xl font-bold tracking-[0.12em] uppercase"
                      style={{ fontFamily: TITLE_FONT, color: INK_BLACK }}
                    >
                      {data.ui?.galleryTitle?.trim() || "Phóng Sự Ảnh Cưới"}
                    </h2>
                  </StandardReveal>

                  <div className="grid grid-cols-2 gap-3.5">
                    {albumPhotos.map((photo, idx) => {
                      const isLead =
                        albumPhotos.length % 2 === 1 && idx === 0;
                      return (
                        <PressPhotoTile
                          key={`${photo.url}-${idx}`}
                          idx={idx}
                          reduce={reduce}
                          isLead={isLead}
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="group relative w-full cursor-pointer border border-[#1C1B18] bg-[#FAF6ED] p-1.5 text-left focus:outline-none"
                          >
                            <img
                              src={`${ASSET_BASE}/bang-keo-giay-goc-anh.webp`}
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-2 left-1/2 z-10 h-5 w-16 -translate-x-1/2 object-contain"
                            />
                            <div
                              className={cn(
                                "w-full overflow-hidden bg-[#EDE5D6]",
                                isLead ? "aspect-[16/10]" : "aspect-[3/4]",
                              )}
                            >
                              <img
                                src={photo.url}
                                alt={photo.alt || `Ảnh phóng sự ${idx + 1}`}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_18%] saturate-[0.9] contrast-[1.04] transition duration-500 group-hover:scale-[1.03] group-hover:saturate-100"
                              />
                            </div>
                            <span
                              className="mt-1.5 block text-[10px] tracking-[0.14em]"
                              style={{ fontFamily: MONO_FONT, color: INK_MUTED }}
                            >
                              ẢNH {String(idx + 1).padStart(2, "0")} /{" "}
                              {String(albumPhotos.length).padStart(2, "0")}
                            </span>
                          </button>
                        </PressPhotoTile>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 10. ALBUM QR KHÁCH MỜI (`orderOf("albumQr")`) */}
              {!isFree && !hiddenSections.has("albumQr") && (
                <section style={{ order: orderOf("albumQr") }}>
                  <StandardReveal>
                    <GuestAlbumQr
                      slug={effectiveWeddingSlug}
                      accentColor={INK_BLACK}
                      textColor={INK_BLACK}
                      mutedColor={INK_MUTED}
                    />
                  </StandardReveal>
                </section>
              )}

              {/* FOOTER (`order: 999`) đặt trong flex container */}
              <footer
                style={{ order: 999 }}
                className="border-t-2 border-[#1C1B18] bg-[#FAF6ED] px-5 py-7 text-center"
              >
                <div className="flex items-center justify-center gap-4">
                  <img
                    src={`${ASSET_BASE}/moc-buu-dien-chan-trang.webp`}
                    alt=""
                    aria-hidden="true"
                    className="h-12 w-auto object-contain opacity-85"
                  />
                  <img
                    src={`${ASSET_BASE}/newspaper-barcode-footer.webp`}
                    alt=""
                    aria-hidden="true"
                    className="h-9 w-auto object-contain opacity-85"
                  />
                </div>
                <p
                  className="mt-3 text-xl font-normal break-words"
                  style={{ fontFamily: COUPLE_FONT, fontSynthesis: "none", color: INK_BLACK }}
                >
                  <span>{groomName}</span>{" "}
                  <span className="italic" style={{ color: PRESS_CRIMSON }}>
                    &amp;
                  </span>{" "}
                  <span>{brideName}</span>
                </p>
                <p
                  className="mt-1 text-xs"
                  style={{ fontFamily: EDITORIAL_FONT, color: INK_MUTED }}
                >
                  {dateParts.dotDate} · Cảm ơn sự hiện diện của quý khách!
                </p>
              </footer>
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
        coupleName={coupleDisplayName}
        guestName={displayGuest}
        tone="minimal"
      />

      <TemplateLightboxModal
        photos={albumPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}

export default NhatBaoHySuTemplate;
