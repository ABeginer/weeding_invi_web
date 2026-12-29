"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  Expand,
  MapPin,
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
  WEBKIT_BACKFACE_HIDDEN,
} from "../shared/standard-new-utils";

const ASSET_BASE = "/templates/thanh-an-tinh-khoi";
const MUSEUM_LIMESTONE = "#ECEAE4";
const PURE_COTTON = "#FFFFFF";
const WARM_RECESS = "#F6F5F1";
const GALLERY_INK = "#1E1E1C";
const SAND_GOLD = "#B39B74";
const NUMERAL_LIGHT = "#D9D2C5";
const MUTED_GRAY = "#6C6A64";

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const GALLERY_SANS = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';

const DEFAULT_STORY: Array<{ year?: string; title: string; content: string }> = [
  {
    year: "2022",
    title: "Khởi Đầu Tinh Khôi",
    content: "Một buổi sáng Chúa Nhật nắng nhẹ nơi sân nhà thờ, câu chào đơn sơ trở thành điểm khởi đầu cho cả hành trình.",
  },
  {
    year: "2024",
    title: "Giản Đơn Mà Sâu Sắc",
    content: "Không cần những lời hoa mỹ, hai đứa học cách lắng nghe và trân trọng từng phút giây bình yên bên nhau.",
  },
  {
    year: "2026",
    title: "Lời Thề Trọn Đời",
    content: "Chọn sự thanh khiết của sắc trắng làm dấu ấn cho ngày đôi ta chính thức bước vào đời sống hôn nhân.",
  },
  {
    year: "2027",
    title: "Tạ Ơn Hồng Ân",
    content: "Trân trọng kính mời quý khách đến tham dự Thánh lễ và nâng ly chúc mừng cùng hai gia đình.",
  },
];

const COTTON_RSVP_THEME: TemplateRsvpCustomTheme = {
  isDark: false,
  wrap: "rounded-none border border-[#E0DDD5] bg-white px-5 py-7",
  eyebrow: "text-[#B39B74]",
  heading: "text-[#1E1E1C] font-light italic",
  subtext: "text-[#6C6A64]",
  card: "rounded-none border border-[#E0DDD5] bg-[#F6F5F1]",
  input:
    "rounded-none border border-[#E0DDD5] bg-white text-[#1E1E1C] placeholder:text-[#6C6A64]/60 focus:border-[#1E1E1C]",
  primaryBtn:
    "rounded-none bg-[#1E1E1C] text-white hover:bg-[#3A3A36] tracking-[0.18em] uppercase text-xs font-semibold",
  outlineBtn:
    "rounded-none border border-[#1E1E1C] text-[#1E1E1C] hover:bg-[#1E1E1C] hover:text-white",
  alert: "rounded-none border border-[#B39B74] bg-[#F6F5F1] text-[#1E1E1C]",
  badge: "rounded-none bg-[#1E1E1C] text-white",
  optionBg: "#FFFFFF",
  optionColor: "#1E1E1C",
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
 * Component Hero dùng chung giữa trang trong Bìa Sách FLIP và Hero thật (khớp 1:1).
 * Thiết kế bất đối xứng kiểu tạp chí Kinfolk, 100% thuần chữ trên Demo.
 */
function CottonHeroFrame({
  coverEyebrow,
  dotDate,
  dayNum,
  monthNum,
  groomName,
  brideName,
  groomSaintName,
  brideSaintName,
  couplePlain,
  customHeroUrl,
  useHeading,
  highPriority,
}: {
  coverEyebrow: string;
  dotDate: string;
  dayNum: string;
  monthNum: string;
  groomName: string;
  brideName: string;
  groomSaintName?: string;
  brideSaintName?: string;
  couplePlain: string;
  customHeroUrl: string | null;
  useHeading: boolean;
  highPriority: boolean;
}) {
  const nameClassName =
    "mt-5 px-2 text-[40px] font-normal leading-[1.25] sm:text-[48px]";
  const nameStyle: React.CSSProperties = {
    fontFamily: 'var(--font-great-vibes), "Great Vibes", cursive',
    color: GALLERY_INK,
    fontSynthesis: "none",
  };

  return (
    <div className="px-6 pt-10 text-left">
      <div className="flex items-center justify-between border-b border-[#E0DDD5] pb-4">
        <img
          src={`${ASSET_BASE}/minimal-cross-emblem.webp`}
          alt=""
          aria-hidden="true"
          className="h-8 w-8 object-contain opacity-90"
        />
        <span
          className="text-[11px] font-medium tracking-[0.26em]"
          style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
        >
          {dotDate}
        </span>
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <span
          aria-hidden="true"
          className="text-[52px] font-light leading-none tracking-[-0.03em]"
          style={{ fontFamily: TITLE_FONT, color: NUMERAL_LIGHT }}
        >
          {dayNum}.{monthNum}
        </span>
        <p
          className="text-right text-[10px] font-medium tracking-[0.24em] uppercase"
          style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
        >
          {coverEyebrow}
        </p>
      </div>

      {useHeading ? (
        <h1 className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, SAND_GOLD)}</span>
          <span className="my-1 block text-2xl font-light not-italic" style={{ color: SAND_GOLD }}>
            &amp;
          </span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, SAND_GOLD)}</span>
        </h1>
      ) : (
        <p className={nameClassName} style={nameStyle}>
          <span className="block">{renderCatholicPersonName(groomName, groomSaintName, SAND_GOLD)}</span>
          <span className="my-1 block text-2xl font-light not-italic" style={{ color: SAND_GOLD }}>
            &amp;
          </span>
          <span className="block">{renderCatholicPersonName(brideName, brideSaintName, SAND_GOLD)}</span>
        </p>
      )}

      {customHeroUrl && (
        <div className="mt-7 border border-[#E0DDD5] bg-white p-2.5">
          <div className="aspect-[4/5] w-full overflow-hidden">
            <img
              src={customHeroUrl}
              alt={couplePlain}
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
 * Bộ đếm ngược 1 dòng Typographic siêu mảnh ngăn bằng dấu gạch chéo (tách riêng tránh re-render RAF).
 */
function CottonCountdown({ eventDateStr }: { eventDateStr: string }) {
  const countdown = useWeddingCountdown(eventDateStr) ?? {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    finished: false,
  };

  const units = [
    { val: countdown.days, label: "Ngày" },
    { val: countdown.hours, label: "Giờ" },
    { val: countdown.minutes, label: "Phút" },
    { val: countdown.seconds, label: "Giây" },
  ];

  return (
    <div className="mt-7 flex items-baseline justify-between gap-x-1 border-y border-[#E0DDD5] py-3.5 text-left sm:justify-start sm:gap-x-2.5">
      {units.map((u, idx) => (
        <React.Fragment key={u.label}>
          {idx > 0 && (
            <span className="text-base font-light sm:text-lg" style={{ color: SAND_GOLD }}>
              /
            </span>
          )}
          <span className="inline-flex shrink-0 items-baseline gap-1 sm:gap-1.5">
            <span
              className="text-[21px] font-light tabular-nums leading-none sm:text-2xl"
              style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}
            >
              {String(u.val).padStart(2, "0")}
            </span>
            <span
              className="text-[9px] font-medium tracking-[0.1em] uppercase sm:text-[10px] sm:tracking-[0.18em]"
              style={{ fontFamily: GALLERY_SANS, color: MUTED_GRAY }}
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
 * Mục lục chương sách Accordion cho Chuyện Chúng Mình (khác hẳn thẻ lật 3D).
 */
function CottonChapterAccordion({
  milestones,
  sfxMuted,
}: {
  milestones: Array<{ year?: string; title: string; content: string }>;
  sfxMuted: boolean;
}) {
  const [openIdx, setOpenIdx] = React.useState<number>(0);

  const toggle = (i: number) => {
    playInteractionSfx("book-page-turn", { muted: sfxMuted });
    setOpenIdx((prev) => (prev === i ? -1 : i));
  };

  return (
    <div className="divide-y divide-[#E0DDD5] border-y border-[#E0DDD5]">
      {milestones.map((item, i) => {
        const isOpen = openIdx === i;
        return (
          <div key={`${item.year || i}-${item.title}`}>
            <button
              type="button"
              onClick={() => toggle(i)}
              aria-expanded={isOpen}
              className="flex min-h-[56px] w-full cursor-pointer items-baseline justify-between gap-4 bg-transparent py-4 text-left focus:outline-none"
            >
              <div className="flex items-baseline gap-4">
                <span
                  className="min-w-[54px] text-2xl font-light italic transition-colors"
                  style={{
                    fontFamily: TITLE_FONT,
                    color: isOpen ? SAND_GOLD : MUTED_GRAY,
                  }}
                >
                  {item.year || `0${i + 1}`}
                </span>
                <span
                  className="text-xl font-normal transition-colors"
                  style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}
                >
                  {item.title}
                </span>
              </div>
              <span
                className="shrink-0 text-lg font-light"
                style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
              >
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <div className="pb-5 pl-[70px] pr-3">
                <p
                  className="border-l border-[#B39B74] pl-4 text-sm font-light leading-[1.85]"
                  style={{ color: "#57554F" }}
                >
                  {item.content}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Tấm Thiệp Gấp Cotton cài ấn vòng tròn cát căn giữa 0px (thay cho mô-típ hộp quà).
 */
function CottonFoldingGiftCard({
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
        aria-label="Mở thiệp mừng hỷ sự Cotton"
        className="group relative mx-auto block w-full cursor-pointer appearance-none border border-[#E0DDD5] bg-white p-6 text-center transition hover:border-[#B39B74] focus:outline-none"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-pure-cotton.webp)`,
          backgroundSize: "cover",
        }}
      >
        {/* Đường gấp V mảnh ở nửa trên thiệp */}
        <div className="relative h-28 w-full border border-[#EAE6DD] bg-[#FAF9F6]">
          <svg
            viewBox="0 0 300 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polyline
              points="0,0 150,74 300,0"
              fill="none"
              stroke="#DED9CE"
              strokeWidth="1.2"
            />
          </svg>

          {/* Ấn vòng tròn cát & Thánh Giá căn giữa tuyệt đối 0px */}
          <m.div
            animate={isGiftOpening ? { scale: 1.12 } : { scale: 1 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute top-[62%] left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_6px_16px_-6px_rgba(30,30,28,0.18)]"
          >
            <img
              src={`${ASSET_BASE}/minimal-circle-sand.webp`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />
            <img
              src={`${ASSET_BASE}/minimal-cross-emblem.webp`}
              alt=""
              aria-hidden="true"
              className="relative z-10 h-6 w-6 object-contain"
            />
          </m.div>
        </div>

        <span
          className="mt-7 inline-flex min-h-[42px] items-center justify-center border border-[#1E1E1C] bg-[#1E1E1C] px-6 text-[11px] font-medium tracking-[0.18em] text-white uppercase transition group-hover:bg-[#3A3A36]"
          style={{ fontFamily: GALLERY_SANS }}
        >
          {giftStage === "open" ? "Đang Mở Thiệp..." : "Gửi Lời Chúc & Mừng Cưới"}
        </span>
      </button>
    </div>
  );
}

export function ThanhAnTinhKhoiTemplate({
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
    coverSfx: "cotton-book-unfold",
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
  } = useStandardGiftBox("cotton-minimal-gift", sfxMuted);

  const visibleEvents = React.useMemo<WeddingEvent[]>(
    () =>
      getVisibleEventsForGuest(data.events, null, {
        date: data.date,
        title: "Thánh Lễ",
        venueName: "Nhà Thờ Chính Tòa",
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

  // Khóa effectiveContained bằng state suốt pha mở để tránh giật 62px trên mobile
  const [openingContained, setOpeningContained] = React.useState<boolean | null>(null);
  const effectiveContained =
    !coverGone && isOpening && openingContained !== null ? openingContained : contained;

  const lunarText = React.useMemo(
    () => formatLunarDateClean(targetEvent?.lunarDate) || "Ngày Lành Tháng Tốt",
    [targetEvent?.lunarDate],
  );

  const groomName = data.couple?.groomName || "Gia Huy";
  const brideName = data.couple?.brideName || "Minh Anh";
  const groomSaintName = data.couple?.groomSaintName?.trim() || undefined;
  const brideSaintName = data.couple?.brideSaintName?.trim() || undefined;
  const groomFullName = data.couple?.groomFullName || groomName;
  const brideFullName = data.couple?.brideFullName || brideName;
  const groomParents = splitParents(data.couple?.groomParents);
  const brideParents = splitParents(data.couple?.brideParents);
  const isBrideFirst = data.hostFirst === "bride";

  const couplePlain = stripSaintAsterisks(`${groomName} & ${brideName}`);
  const dressColors = React.useMemo(
    () => getDressColors(data, ["#1E1E1C", "#5E5B55", "#B39B74", "#E6E2D8", "#FFFFFF"]),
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
  const rawHeroUrl = data.photos?.heroUrl?.trim() || "";
  const customHeroUrl = rawHeroUrl && !rawHeroUrl.includes("/demo/") ? rawHeroUrl : null;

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
  const bookStageRef = React.useRef<HTMLDivElement | null>(null);
  const coverBackdropRef = React.useRef<HTMLDivElement | null>(null);
  const bookCoverLeafRef = React.useRef<HTMLDivElement | null>(null);
  const spineShadowRef = React.useRef<HTMLDivElement | null>(null);
  const promptBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const flyingCardRef = React.useRef<HTMLDivElement | null>(null);
  const flyingFrameRef = React.useRef<HTMLDivElement | null>(null);
  const flipGeomRef = React.useRef<FlipGeom | null>(null);
  const coverStartedAtRef = React.useRef<number | null>(null);

  const measureFlipGeom = React.useCallback((): FlipGeom | null => {
    const stageEl = bookStageRef.current;
    const heroEl = heroMeasureRef.current;
    if (!stageEl || !heroEl) return null;
    const sRect = stageEl.getBoundingClientRect();
    const hRect = heroEl.getBoundingClientRect();
    if (sRect.width < 10 || hRect.width < 10 || hRect.height < 10) return null;
    const cardInsideW = Math.max(220, sRect.width - 14);
    const fromScale = cardInsideW / hRect.width;
    return {
      fromX: 7,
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
      // Pre-mount sẵn trang trong ở opacity 1 ngay sau tờ bìa để 0% flash lúc lật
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
    if (ro && bookStageRef.current) ro.observe(bookStageRef.current);
    if (ro && heroMeasureRef.current) ro.observe(heroMeasureRef.current);
    window.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [coverGone, isOpening, measureFlipGeom]);

  const handleBookOpen = React.useCallback(() => {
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
    const cardTotalH = cardEl?.offsetHeight || geom?.targetH || 560;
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
      const leafEl = bookCoverLeafRef.current;
      const spineEl = spineShadowRef.current;
      const promptEl = promptBtnRef.current;

      // 1. Dòng gợi ý dưới sách mờ tan sạch (0ms -> 140ms)
      if (promptEl) {
        promptEl.style.opacity = (1 - clamp01(elapsed / 140)).toFixed(3);
      }

      // 2. Lật bìa sách 3D sang trái quanh gáy (80ms -> 920ms) + bóng gáy sách quét qua trang trong
      const bookT = clamp01((elapsed - 80) / 840);
      const bookEase = 1 - Math.pow(1 - bookT, 3);
      const leafFade = 1 - clamp01((elapsed - 680) / 260);
      if (leafEl) {
        const deg = 115 * bookEase;
        leafEl.style.transform = `rotateY(-${deg.toFixed(2)}deg)`;
        leafEl.style.opacity = leafFade.toFixed(3);
      }
      if (spineEl) {
        const wave = Math.sin(bookT * Math.PI);
        spineEl.style.opacity = (0.9 * wave * leafFade).toFixed(3);
      }

      // 3. Trang trong giữ 100% nền trắng đặc, FLIP mượt C¹ khớp 1:1 với Hero thật (380ms -> 1520ms)
      const u = clamp01((elapsed - 380) / 1140);
      const p = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      if (geom && cEl) {
        const x = geom.fromX + (geom.toX - geom.fromX) * p;
        const y = geom.fromY + (geom.toY - geom.fromY) * p;
        const s = geom.fromScale + (1 - geom.fromScale) * p;

        cEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;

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

        const handedOff = elapsed >= 1780;
        cEl.style.opacity = handedOff ? "0" : "1";

        if (heroMeasureRef.current) {
          heroMeasureRef.current.style.opacity = handedOff ? "1" : "0";
        }

        if (frameEl) {
          // Chỉ hạ viền & bóng ngoài, giữ nguyên nền trắng cotton đặc 100% để tránh bóng xám mờ
          const shellU = clamp01((elapsed - 860) / 600);
          const shellAlpha = 1 - shellU * (2 - shellU);
          frameEl.style.borderColor = `rgba(221, 216, 206, ${shellAlpha.toFixed(3)})`;
          frameEl.style.boxShadow = `0 18px 38px rgba(30, 30, 28, ${(0.14 * shellAlpha).toFixed(3)})`;
        }
      }

      // 4. Bàn đá vôi gallery #ECEAE4 hòa tan liên tục về nền giấy trắng #FFFFFF (980ms -> 1680ms)
      if (backdropEl) {
        const bgU = clamp01((elapsed - 980) / 700);
        const bgAlpha = 1 - bgU * (2 - bgU);
        backdropEl.style.opacity = bgAlpha.toFixed(3);
      }

      // 5. Lời Chúa, ngày lễ & đếm ngược dưới Hero hiện dịu nhẹ (1580ms -> 1960ms)
      if (heroTailRef.current) {
        const tu = clamp01((elapsed - 1580) / 380);
        heroTailRef.current.style.opacity = (tu * (2 - tu)).toFixed(3);
      }

      if (elapsed < 2040) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpening, reduce, measureFlipGeom]);

  return (
    <div
      data-template-id="thanh-an-tinh-khoi"
      className={cn(
        "relative w-full antialiased selection:bg-[#1E1E1C] selection:text-white",
        effectiveContained
          ? !coverGone
            ? "h-full overflow-hidden"
            : "min-h-full overflow-x-hidden"
          : !coverGone
            ? "h-screen-dvh max-h-full overflow-hidden"
            : "min-h-screen-dvh overflow-x-hidden",
      )}
      style={{
        backgroundColor: PURE_COTTON,
        color: GALLERY_INK,
        fontFamily: BODY_FONT,
      }}
    >
      {/* Vân giấy cotton 600gsm tinh khiết */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-50"
        style={{
          backgroundImage: `url(${ASSET_BASE}/bg-pure-cotton.webp)`,
          backgroundRepeat: "repeat",
          backgroundSize: "420px auto",
        }}
      />

      {!externalMusicControl && !hiddenSections.has("music") && data.music?.src && (
        <LiveMusicFloatingButton
          src={data.music.src}
          title={data.music.title || "Thánh Ân Tinh Khôi"}
          visible={coverGone}
          tone="minimal"
        />
      )}

      {/* ============================================================
          BÌA 3 GIÂY ĐẦU: SÁCH COTTON GÁY TRÁI LẬT 3D → FLIP 1:1 HERO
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
          {/* Bàn đá vôi gallery sáng tách riêng để hòa tan liên tục về #FFFFFF */}
          <div
            ref={coverBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: "opacity",
              backgroundColor: MUSEUM_LIMESTONE,
              backgroundImage:
                "radial-gradient(circle at 50% 38%, rgba(255,255,255,0.65) 0%, rgba(236,234,228,0.98) 76%)",
            }}
          />

          {/* Stage sách cotton (cấm border/shadow cố định ở đây để tránh bóng khung lúc mở) */}
          <div
            ref={bookStageRef}
            className="relative z-10 h-[452px] w-full max-w-[332px]"
          >
            {/* LỚP TRANG TRONG FLIP (z-15): pre-mount ở opacity 1 với nền trắng đặc 100% */}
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
                  className="border border-[#DDD8CE] pb-6"
                  style={{
                    backgroundColor: PURE_COTTON,
                    backgroundImage: `url(${ASSET_BASE}/bg-pure-cotton.webp)`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px auto",
                    boxShadow: "0 18px 38px rgba(30, 30, 28, 0.14)",
                  }}
                >
                  <CottonHeroFrame
                    coverEyebrow={coverEyebrow}
                    dotDate={dateParts.dotDate}
                    dayNum={dateParts.day || "15"}
                    monthNum={dateParts.month || "05"}
                    groomName={groomName}
                    brideName={brideName}
                    groomSaintName={groomSaintName}
                    brideSaintName={brideSaintName}
                    couplePlain={couplePlain}
                    customHeroUrl={customHeroUrl}
                    useHeading={false}
                    highPriority={false}
                  />
                </div>
              </div>
            )}

            {/* LỚP BÓNG GÁY SÁCH QUÉT QUA TRANG TRONG (z-20) */}
            {!reduce && (
              <div
                ref={spineShadowRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-2 w-24"
                style={{
                  zIndex: 20,
                  opacity: 0,
                  willChange: "opacity",
                  background:
                    "linear-gradient(90deg, rgba(30,30,28,0.16) 0%, rgba(30,30,28,0.05) 45%, rgba(30,30,28,0) 100%)",
                }}
              />
            )}

            {/* LỚP TỜ BÌA SÁCH COTTON CỨNG 3D (z-30): lật sang trái quanh gáy */}
            <div
              aria-hidden={isOpening}
              className="absolute inset-0"
              style={{
                zIndex: 30,
                isolation: "isolate",
                perspective: "1400px",
                WebkitPerspective: "1400px",
              }}
            >
              <div
                ref={bookCoverLeafRef}
                role="button"
                tabIndex={0}
                onClick={handleBookOpen}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleBookOpen();
                  }
                }}
                aria-label="Lật mở bìa sách Thánh Ân Tinh Khôi"
                className="relative flex h-full w-full origin-left cursor-pointer flex-col justify-between border border-[#DDD8CE] bg-white pt-7 pr-6 pb-7 pl-11 text-left shadow-[10px_22px_44px_-14px_rgba(30,30,28,0.22)] focus:outline-none"
                style={{
                  ...WEBKIT_BACKFACE_HIDDEN,
                  willChange: "transform, opacity",
                  backgroundImage: `url(${ASSET_BASE}/bg-pure-cotton.webp)`,
                  backgroundSize: "cover",
                }}
              >
                {/* Rãnh gáy sách ép dọc bên trái */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-7 border-r border-[#E5E1D8] bg-gradient-to-r from-[#EAE6DD]/85 via-[#F7F5F0]/60 to-transparent"
                />

                {/* Bookmark dải lụa cát nhỏ thò ở mép dưới bìa */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 left-11 h-5 w-2.5 bg-[#B39B74]"
                  style={{
                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)",
                    WebkitClipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)",
                  }}
                />

                {/* Hàng đầu mặt bìa */}
                <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-4">
                  <img
                    src={`${ASSET_BASE}/minimal-cross-emblem.webp`}
                    alt=""
                    aria-hidden="true"
                    className="h-9 w-9 object-contain opacity-90"
                  />
                  <span
                    className="text-[10px] font-medium tracking-[0.24em] uppercase"
                    style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                  >
                    {coverEyebrow}
                  </span>
                </div>

                {/* Khối tên chính 3 hàng đồng bộ 100% với Hero & cover.webp */}
                <div>
                  <h1
                    className="text-[30px] font-light italic leading-[1.08]"
                    style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}
                  >
                    <span className="block whitespace-nowrap">
                      {renderCatholicPersonName(groomName, groomSaintName, SAND_GOLD)}
                    </span>
                    <span className="my-1 block text-lg font-light not-italic" style={{ color: SAND_GOLD }}>
                      &amp;
                    </span>
                    <span className="block whitespace-nowrap">
                      {renderCatholicPersonName(brideName, brideSaintName, SAND_GOLD)}
                    </span>
                  </h1>
                  <p
                    className="mt-4 text-[11px] font-medium tracking-[0.24em]"
                    style={{ fontFamily: GALLERY_SANS, color: MUTED_GRAY }}
                  >
                    {dateParts.dotDate}
                  </p>
                </div>

                {/* Chân bìa: Kính mời trái + Nút vòng tròn cát mở bìa phải */}
                <div className="flex items-end justify-between gap-2 border-t border-[#E8E4DC] pt-4">
                  <div>
                    <p
                      className="text-[9px] font-medium tracking-[0.24em] uppercase"
                      style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                    >
                      Trân Trọng Kính Mời
                    </p>
                    <p className="mt-1 text-lg font-normal italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                      {displayGuest}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-cover-open="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBookOpen();
                    }}
                    aria-label="Mở trang sách thiệp"
                    className="group relative flex h-14 w-14 shrink-0 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
                  >
                    {!reduce && !isOpening ? (
                      <m.img
                        src={`${ASSET_BASE}/minimal-circle-sand.webp`}
                        alt=""
                        aria-hidden="true"
                        animate={{ scale: [0.96, 1.06, 0.96], opacity: [0.85, 1, 0.85] }}
                        transition={{ duration: 2.8, repeat: Infinity }}
                        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                      />
                    ) : (
                      <img
                        src={`${ASSET_BASE}/minimal-circle-sand.webp`}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                      />
                    )}
                    <span
                      className="relative z-10 text-[10px] font-medium tracking-[0.18em] uppercase transition-transform group-hover:scale-105"
                      style={{ fontFamily: GALLERY_SANS, color: GALLERY_INK }}
                    >
                      Mở
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            ref={promptBtnRef}
            type="button"
            onClick={handleBookOpen}
            className="relative z-10 mt-7 cursor-pointer appearance-none border-0 bg-transparent px-4 py-2 text-xs italic tracking-[0.18em] transition hover:opacity-100 focus:outline-none"
            style={{ fontFamily: TITLE_FONT, color: MUTED_GRAY, willChange: "opacity" }}
          >
            Chạm bìa sách để lật trang thiệp
          </button>
        </m.div>
      )}

      {/* ============================================================
          NỘI DUNG CHÍNH: MONOGRAPH THUẦN COTTON & ARCHITECTURAL LEDGER
          ============================================================ */}
      <div className="relative z-10 mx-auto flex max-w-[520px] flex-col">
        {/* 1. HERO PURE WHITE GALLERY (`order: -1`) */}
        <section style={{ order: -1 }} className="relative">
          <div
            ref={heroMeasureRef}
            className={cn(!coverGone && !isOpening && "pointer-events-none opacity-0")}
          >
            <CottonHeroFrame
              coverEyebrow={coverEyebrow}
              dotDate={dateParts.dotDate}
              dayNum={dateParts.day || "15"}
              monthNum={dateParts.month || "05"}
              groomName={groomName}
              brideName={brideName}
              groomSaintName={groomSaintName}
              brideSaintName={brideSaintName}
              couplePlain={couplePlain}
              customHeroUrl={customHeroUrl}
              useHeading={coverGone}
              highPriority={coverGone}
            />
          </div>

          <div
            ref={heroTailRef}
            className={cn("px-6 pb-8", !coverGone && "pointer-events-none", !coverGone && !isOpening && "opacity-0")}
          >
            {data.quote && (
              <p
                className="mt-7 border-l-2 border-[#B39B74] pl-4 text-left text-lg italic leading-[1.78]"
                style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}
              >
                {data.quote}
              </p>
            )}

            <p className="mt-6 text-left text-base font-normal" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
              {dateParts.weekday}, {dateParts.dotDate}
              <span className="ml-2 text-xs font-light" style={{ fontFamily: BODY_FONT, color: MUTED_GRAY }}>
                ({lunarText})
              </span>
            </p>

            <CottonCountdown eventDateStr={eventDateStr} />

            <img
              src={`${ASSET_BASE}/divider-cross-line.webp`}
              alt=""
              aria-hidden="true"
              className="mx-auto mt-7 h-5 w-auto object-contain opacity-85"
            />
          </div>
        </section>

        {coverGone && (
          <>
            {/* 2. FAMILY: BORDERLESS EDITORIAL CREDITS */}
            {!hiddenSections.has("family") && (
              <section style={{ order: orderOf("family") }} className="px-6 py-7">
                <StandardReveal>
                  <div className="divide-y divide-[#E0DDD5] border-y border-[#E0DDD5]">
                    {[
                      isBrideFirst
                        ? { num: "01", side: "Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName }
                        : { num: "01", side: "Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName },
                      isBrideFirst
                        ? { num: "02", side: "Nhà Trai", parents: groomParents, name: groomFullName, saintName: groomSaintName }
                        : { num: "02", side: "Nhà Gái", parents: brideParents, name: brideFullName, saintName: brideSaintName },
                    ].map((col) => (
                      <div
                        key={col.side}
                        className="grid grid-cols-[96px_1fr] items-start gap-4 py-6 text-left"
                      >
                        <div>
                          <span
                            className="block text-[10px] font-medium tracking-[0.22em] uppercase"
                            style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                          >
                            {col.num} / {col.side}
                          </span>
                        </div>
                        <div>
                          <div className="space-y-1 text-sm font-light" style={{ color: MUTED_GRAY }}>
                            {col.parents.map((p, i) => (
                              <p key={i}>{renderCatholicText(p, SAND_GOLD)}</p>
                            ))}
                          </div>
                          <p
                            className="mt-2.5 text-2xl font-light italic"
                            style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}
                          >
                            {renderCatholicPersonName(col.name, col.saintName, SAND_GOLD)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 3. MAP & LITURGY SPLIT: ARCHITECTURAL HAIRLINE LEDGER 01 / 02 */}
            {!hiddenSections.has("map") && visibleEvents.length > 0 && (
              <section style={{ order: orderOf("map") }} className="px-6 py-8">
                <StandardReveal className="space-y-7">
                  {/* 01 — THÁNH LỄ */}
                  {liturgyEvent && (
                    <div className="border-t-2 border-[#1E1E1C] pt-5 text-left">
                      <div className="flex items-start justify-between gap-4">
                        <span
                          className="text-4xl font-light leading-none"
                          style={{ fontFamily: TITLE_FONT, color: SAND_GOLD }}
                        >
                          01
                        </span>
                        <img
                          src={`${ASSET_BASE}/minimal-chapel-icon.webp`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="h-9 w-9 object-contain opacity-90"
                        />
                      </div>

                      <h2 className="mt-3 text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                        {liturgyEvent.title || "Thánh Lễ"}
                      </h2>

                      <p
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em]"
                        style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).time || "09:00"} ·{" "}
                          {formatWeddingDateParts(liturgyEvent.startsAt || eventDateStr).dotDate}
                        </span>
                      </p>

                      {liturgyEvent.venueName && (
                        <p className="mt-2.5 text-sm font-medium" style={{ color: GALLERY_INK }}>
                          {liturgyEvent.venueName}
                        </p>
                      )}
                      {liturgyEvent.venueAddress && (
                        <p className="mt-1 text-xs font-light leading-relaxed" style={{ color: MUTED_GRAY }}>
                          {liturgyEvent.venueAddress}
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {getEventDirectionsUrl(liturgyEvent) && (
                          <a
                            href={getEventDirectionsUrl(liturgyEvent) || undefined}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#1E1E1C] px-4 text-[11px] font-medium tracking-[0.16em] text-white uppercase transition hover:bg-[#3A3A36]"
                            style={{ fontFamily: GALLERY_SANS }}
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Chỉ đường</span>
                          </a>
                        )}
                        <a
                          href={googleCalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E0DDD5] px-4 text-[11px] font-medium tracking-[0.14em] uppercase transition hover:border-[#1E1E1C]"
                          style={{ fontFamily: GALLERY_SANS, color: GALLERY_INK }}
                        >
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lưu vào lịch</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* 02 — TIỆC MỪNG CƯỚI */}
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
                        className="border-t border-[#E0DDD5] p-6 text-left"
                        style={{ backgroundColor: WARM_RECESS }}
                      >
                        <span
                          className="text-4xl font-light leading-none"
                          style={{ fontFamily: TITLE_FONT, color: SAND_GOLD }}
                        >
                          {String(idx + 2).padStart(2, "0")}
                        </span>

                        <h3 className="mt-2.5 text-2xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                          {ev.title || "Tiệc Mừng Cưới"}
                        </h3>

                        <p
                          className="mt-1.5 text-xs font-medium tracking-[0.12em]"
                          style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                        >
                          {evParts.time || "18:00"} · {evParts.dotDate}
                        </p>

                        {ev.venueName && (
                          <p className="mt-2 text-sm font-medium" style={{ color: GALLERY_INK }}>
                            {ev.venueName}
                          </p>
                        )}
                        {ev.venueAddress && (
                          <p className="mt-1 text-xs font-light leading-relaxed" style={{ color: MUTED_GRAY }}>
                            {ev.venueAddress}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2.5">
                          {dirUrl && (
                            <a
                              href={dirUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#1E1E1C] px-4 text-[11px] font-medium tracking-[0.14em] uppercase transition hover:bg-[#1E1E1C] hover:text-white"
                              style={{ fontFamily: GALLERY_SANS }}
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Xem đường đi</span>
                            </a>
                          )}
                          <a
                            href={recCalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E0DDD5] bg-white px-4 text-[11px] font-medium tracking-[0.14em] uppercase transition hover:border-[#1E1E1C]"
                            style={{ fontFamily: GALLERY_SANS, color: MUTED_GRAY }}
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lưu vào lịch</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </StandardReveal>
              </section>
            )}

            {/* 4. STORY: MỤC LỤC CHƯƠNG SÁCH ACCORDION */}
            {isStoryVisible && (
              <section style={{ order: orderOf("story") }} className="px-6 py-7">
                <StandardReveal>
                  <h2 className="mb-5 text-left text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                    Chuyện Chúng Mình
                  </h2>
                  <CottonChapterAccordion milestones={storyMilestones} sfxMuted={sfxMuted} />
                </StandardReveal>
              </section>
            )}

            {/* 5. DRESSCODE: MUSEUM PANTONE COLOR BAR */}
            {!hiddenSections.has("dresscode") && dressColors.length > 0 && (
              <section style={{ order: orderOf("dresscode") }} className="px-6 py-7 text-left">
                <StandardReveal>
                  <h2 className="text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                    Sắc Màu Chung Vui
                  </h2>
                  <div className="mt-4 grid h-12 w-full grid-cols-5 divide-x divide-white/70 border border-[#E0DDD5]">
                    {dressColors.slice(0, 5).map((hex, i) => (
                      <div
                        key={`${hex}-${i}`}
                        aria-label={hex}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 6. CALENDAR: BỐ CỤC BẤT ĐỐI XỨNG KHÔNG VIỀN HỘP & VÒNG TRÒN CÁT */}
            {!hiddenSections.has("calendar") && (
              <section style={{ order: orderOf("calendar") }} className="px-6 py-8">
                <StandardReveal>
                  <div className="flex items-baseline justify-between border-b border-[#E0DDD5] pb-3">
                    <h2 className="text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                      Tháng {calGrid.monthText}
                    </h2>
                    <span
                      className="text-sm font-light tracking-[0.22em]"
                      style={{ fontFamily: GALLERY_SANS, color: SAND_GOLD }}
                    >
                      {calGrid.yearText}
                    </span>
                  </div>

                  <CalendarMonthTabs
                    eventMonths={eventMonths}
                    activeMonthKey={activeMonthKey}
                    onSelectMonth={selectMonth}
                    activeClassName="border-b-2 border-[#1E1E1C] text-[#1E1E1C]"
                    inactiveClassName="border-b-2 border-transparent text-[#6C6A64] hover:text-[#1E1E1C]"
                    containerClassName="justify-start"
                    fontFamily={GALLERY_SANS}
                    sfxMuted={sfxMuted}
                  />

                  <div className="mt-5 grid grid-cols-7 gap-y-2 text-center text-xs" style={{ color: MUTED_GRAY }}>
                    {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                      <div key={d} className="py-1 font-medium tracking-wider" style={{ fontFamily: GALLERY_SANS, color: GALLERY_INK }}>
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
                            "relative flex h-10 items-center justify-center text-sm focus:outline-none",
                            isEvent ? "cursor-pointer font-semibold text-[#1E1E1C]" : "font-light text-[#6C6A64]",
                          )}
                        >
                          {isEvent && (
                            <img
                              src={`${ASSET_BASE}/minimal-circle-sand.webp`}
                              alt=""
                              aria-hidden="true"
                              className={cn(
                                "pointer-events-none absolute inset-0 m-auto h-10 w-10 object-contain transition-transform",
                                isSelected ? "scale-105 opacity-100" : "scale-90 opacity-60",
                              )}
                            />
                          )}
                          <span className="relative z-10">{cell.day}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeCalendarSummary && (
                    <p
                      className="mt-5 border-t border-[#E0DDD5] pt-3.5 text-left text-xs italic"
                      style={{ fontFamily: TITLE_FONT, color: SAND_GOLD }}
                    >
                      Ngày {String(activeCalendarSummary.day).padStart(2, "0")}/{calGrid.monthText} ·{" "}
                      {activeCalendarSummary.title} ({activeCalendarSummary.time})
                    </p>
                  )}

                  <div className="mt-4 text-left">
                    <a
                      href={googleCalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 border border-[#1E1E1C] px-6 text-[11px] font-medium tracking-[0.16em] uppercase transition hover:bg-[#1E1E1C] hover:text-white"
                      style={{ fontFamily: GALLERY_SANS }}
                    >
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lưu vào lịch</span>
                    </a>
                  </div>
                </StandardReveal>
              </section>
            )}

            {/* 7. GIFT: TẤM THIỆP GẤP COTTON CÀI ẤN VÒNG TRÒN CÁT */}
            {!hiddenSections.has("gift") && (
              <section style={{ order: orderOf("gift") }} className="px-6 py-8 text-center">
                <StandardReveal>
                  <h2 className="mb-5 text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                    Mừng Hỷ Sự
                  </h2>
                  <CottonFoldingGiftCard
                    giftStage={giftStage}
                    isGiftOpening={isGiftOpening}
                    onGiftClick={handleGiftClick}
                  />
                </StandardReveal>
              </section>
            )}

            {/* 8. RSVP */}
            {!hiddenSections.has("rsvp") && (
              <section style={{ order: orderOf("rsvp") }} className="px-6 py-8">
                <StandardReveal>
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="minimal"
                    customTheme={COTTON_RSVP_THEME}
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

            {/* 9. ALBUM: ẨN TRÊN DEMO THUẦN CHỮ, HIỆN PASSE-PARTOUT NẾU KHÁCH THÊM ẢNH */}
            {!hiddenSections.has("album") && galleryItems.length > 0 && (
              <section data-section-key="album" style={{ order: orderOf("album") }} className="px-6 py-8">
                <StandardReveal>
                  <h2 className="mb-5 text-left text-3xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                    {data.ui?.galleryTitle || "Khoảnh Khắc Tinh Khôi"}
                  </h2>
                  <div className="grid grid-cols-2 gap-3.5">
                    {galleryItems.map((item, idx) => (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className={cn(
                          "group cursor-pointer border border-[#E0DDD5] bg-white p-2.5 text-left transition hover:border-[#B39B74]",
                          idx === 0 && "col-span-2",
                        )}
                      >
                        <div className={cn("w-full overflow-hidden", idx === 0 ? "aspect-[4/5]" : "aspect-[3/4]")}>
                          <img
                            src={item.url}
                            alt={item.alt || `Ảnh cưới ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px]" style={{ fontFamily: GALLERY_SANS, color: MUTED_GRAY }}>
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
              <section style={{ order: orderOf("albumQr") }} className="px-6 py-8">
                <GuestAlbumQr
                  slug={effectiveWeddingSlug}
                  accentColor={GALLERY_INK}
                  textColor={GALLERY_INK}
                  mutedColor={MUTED_GRAY}
                />
              </section>
            )}

            {/* FOOTER (`order: 999`) */}
            <footer style={{ order: 999 }} className="px-6 pt-8 pb-14 text-center">
              <img
                src={`${ASSET_BASE}/divider-cross-line.webp`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mx-auto mb-5 h-5 w-auto object-contain opacity-85"
              />
              <p className="text-2xl font-light italic" style={{ fontFamily: TITLE_FONT, color: GALLERY_INK }}>
                {renderCatholicPersonName(groomName, groomSaintName, SAND_GOLD)}{" "}
                <span className="not-italic" style={{ color: SAND_GOLD }}>&amp;</span>{" "}
                {renderCatholicPersonName(brideName, brideSaintName, SAND_GOLD)}
              </p>
              <p className="mt-2 text-[11px] tracking-[0.24em]" style={{ fontFamily: GALLERY_SANS, color: MUTED_GRAY }}>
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

export default ThanhAnTinhKhoiTemplate;
