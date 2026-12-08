"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { useInvitationExperience } from "@/components/invitation/InvitationExperienceProvider";
import { useGiftBoxInteraction } from "@/hooks/useGiftBoxInteraction";
import {
  playCoverSfx,
  playInteractionSfx,
  type CoverSfxType,
  type GiftSfxType,
} from "@/lib/sfx";
import {
  buildMonthCalendar,
  computeEventMonths,
  extractHcmYmd,
  type CalendarDayCell,
  type EventMonthEntry,
} from "@/lib/calendar-months";
import { cn } from "@/lib/utils";
import type { TemplateData, WeddingEvent } from "@/lib/wedding-types";

export {
  buildMonthCalendar,
  computeEventMonths,
  extractHcmYmd,
  type CalendarDayCell,
  type EventMonthEntry,
};

export function splitParents(text?: string | null): string[] {
  if (!text) return [];
  return text
    .split(/&|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatDateLine(parts: {
  weekday: string;
  day: string;
  month: string;
  year: string;
  dotDate: string;
}): string {
  const dateDisplay = `${parts.day || "20"}/${parts.month || "03"}/${parts.year || "2027"}`;
  return parts.weekday ? `${parts.weekday}, ${dateDisplay}` : dateDisplay;
}

export function getDressColors(
  data: TemplateData,
  fallback: readonly string[],
): string[] {
  const valid = data.dressCode?.filter((color) =>
    /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim()),
  );
  return valid && valid.length > 0 ? valid.slice(0, 5) : [...fallback];
}

/** Quản lý lịch tự động đa tháng: ẩn nút chuyển nếu cùng tháng, tự hiện tab tháng nếu sự kiện trải qua nhiều tháng. */
export function useMultiMonthCalendar({
  visibleEvents,
  eventDateStr,
  fallbackDate,
  defaultYmd = { year: 2027, month: 2, day: 20 },
}: {
  visibleEvents: WeddingEvent[];
  eventDateStr: string;
  fallbackDate?: string;
  defaultYmd?: { year: number; month: number; day: number };
}) {
  const fallbackYear = defaultYmd.year;
  const fallbackMonth = defaultYmd.month;
  const fallbackDay = defaultYmd.day;

  const primaryYmd = React.useMemo(
    () =>
      extractHcmYmd(eventDateStr) ?? {
        year: fallbackYear,
        month: fallbackMonth,
        day: fallbackDay,
      },
    [eventDateStr, fallbackYear, fallbackMonth, fallbackDay],
  );

  const eventMonths = React.useMemo<EventMonthEntry[]>(
    () => computeEventMonths(visibleEvents, primaryYmd, fallbackDate, eventDateStr),
    [primaryYmd, visibleEvents, fallbackDate, eventDateStr],
  );

  const [selectedMonthKey, setSelectedMonthKey] = React.useState<string | null>(
    null,
  );
  const [selectedCalDay, setSelectedCalDay] = React.useState<number | null>(
    null,
  );

  const activeMonthEntry = React.useMemo(() => {
    if (selectedMonthKey) {
      const matched = eventMonths.find((m) => m.key === selectedMonthKey);
      if (matched) return matched;
    }
    return (
      eventMonths.find(
        (m) => m.year === primaryYmd.year && m.month === primaryYmd.month,
      ) ?? eventMonths[0]
    );
  }, [eventMonths, selectedMonthKey, primaryYmd.year, primaryYmd.month]);

  const selectMonth = React.useCallback((year: number, month: number) => {
    setSelectedMonthKey(`${year}-${month}`);
    setSelectedCalDay(null);
  }, []);

  const calGrid = React.useMemo(
    () =>
      buildMonthCalendar(
        activeMonthEntry.year,
        activeMonthEntry.month,
        visibleEvents,
        eventDateStr,
      ),
    [activeMonthEntry.year, activeMonthEntry.month, visibleEvents, eventDateStr],
  );

  const activeDayInView = React.useMemo(() => {
    const eventCells = calGrid.cells.filter(
      (c) => c.day !== null && (c.events.length > 0 || c.isPrimary),
    );
    if (
      selectedCalDay !== null &&
      eventCells.some((c) => c.day === selectedCalDay)
    ) {
      return selectedCalDay;
    }
    const primaryInView = eventCells.find((c) => c.isPrimary)?.day;
    return primaryInView ?? eventCells[0]?.day ?? primaryYmd.day;
  }, [calGrid.cells, selectedCalDay, primaryYmd.day]);

  const activeEvent = React.useMemo(() => {
    const matched = calGrid.cells.find(
      (c) => c.day === activeDayInView && (c.events.length > 0 || c.isPrimary),
    );
    return matched?.events[0] ?? visibleEvents[0] ?? null;
  }, [calGrid.cells, activeDayInView, visibleEvents]);

  return {
    primaryYmd,
    eventMonths,
    activeMonthKey: activeMonthEntry.key,
    selectMonth,
    calGrid,
    selectedCalDay,
    setSelectedCalDay,
    activeDayInView,
    activeEvent,
  };
}

/** Thanh chuyển tháng gọn chỉ xuất hiện khi các sự kiện nằm ở >= 2 tháng khác nhau. */
export function CalendarMonthTabs({
  eventMonths,
  activeMonthKey,
  onSelectMonth,
  activeClassName,
  inactiveClassName,
  containerClassName,
  fontFamily,
  sfxMuted = false,
}: {
  eventMonths: EventMonthEntry[];
  activeMonthKey: string;
  onSelectMonth: (year: number, month: number) => void;
  activeClassName: string;
  inactiveClassName: string;
  containerClassName?: string;
  fontFamily?: string;
  sfxMuted?: boolean;
}) {
  if (eventMonths.length <= 1) return null;
  return (
    <div
      className={cn(
        "mt-3 flex flex-wrap items-center justify-center gap-2",
        containerClassName,
      )}
    >
      {eventMonths.map((m) => {
        const isActive = m.key === activeMonthKey;
        return (
          <button
            key={m.key}
            type="button"
            onClick={() => {
              if (!isActive) {
                playInteractionSfx("book-page-turn", { muted: sfxMuted });
                onSelectMonth(m.year, m.month);
              }
            }}
            className={cn(
              "min-h-[36px] cursor-pointer px-3.5 text-[11px] font-medium tracking-[0.14em] uppercase transition focus:outline-none",
              isActive ? activeClassName : inactiveClassName,
            )}
            style={fontFamily ? { fontFamily } : undefined}
          >
            {m.shortLabel}
          </button>
        );
      })}
    </div>
  );
}

export function buildGoogleCalendarUrl(opts: {
  title: string;
  eventDateStr: string;
  details: string;
  location: string;
}): string {
  const parsedMs = Date.parse(opts.eventDateStr);
  let dates: string;
  if (!Number.isNaN(parsedMs)) {
    const startUtc = new Date(parsedMs).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const endUtc = new Date(parsedMs + 4 * 3600 * 1000)
      .toISOString()
      .replace(/[-:]|\.\d{3}/g, "");
    dates = `${startUtc}/${endUtc}`;
  } else {
    const dateDigits = opts.eventDateStr.replace(/-|:|\./g, "").slice(0, 8);
    const fallbackDay = /^\d{8}$/.test(dateDigits) ? dateDigits : "20270320";
    dates = `${fallbackDay}T030000Z/${fallbackDay}T070000Z`;
  }
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    opts.title,
  )}&dates=${dates}&details=${encodeURIComponent(opts.details)}&location=${encodeURIComponent(
    opts.location,
  )}`;
}

function findNearestScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node: HTMLElement | null = el?.parentElement ?? null;
  while (node && node !== document.body && node !== document.documentElement) {
    const view = el?.ownerDocument.defaultView ?? window;
    const style = view.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

export function StandardReveal({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    if (reduce) {
      const id = window.setTimeout(() => setShown(true), 0);
      return () => window.clearTimeout(id);
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShown(true), 0);
      return () => window.clearTimeout(id);
    }

    const scrollRoot = findNearestScrollParent(el);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      {
        root: scrollRoot,
        rootMargin: "0px 0px -33% 0px",
        threshold: 0.01,
      },
    );
    observer.observe(el);

    let lastCheck = 0;
    const checkNearBottom = () => {
      const now = Date.now();
      if (now - lastCheck < 160) return;
      lastCheck = now;
      if (scrollRoot) {
        if (scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 80) {
          setShown(true);
          observer.disconnect();
        }
      } else if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        setShown(true);
        observer.disconnect();
      }
    };

    const target = scrollRoot ?? window;
    target.addEventListener("scroll", checkNearBottom, { passive: true });
    return () => {
      observer.disconnect();
      target.removeEventListener("scroll", checkNearBottom);
    };
  }, [reduce]);

  return (
    <div
      ref={ref}
      className={cn(
        "transition-all duration-700 ease-out will-change-[transform,opacity]",
        shown || reduce ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
        className,
      )}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

export function useStandardCoverLifecycle(opts: {
  isOpened: boolean;
  onOpenedChange?: (opened: boolean) => void;
  coverSfx: CoverSfxType;
  finishMs: number;
  contained: boolean;
}) {
  const { isOpened, onOpenedChange, coverSfx, finishMs, contained } = opts;
  const reduce = Boolean(useReducedMotion());
  const exp = useInvitationExperience();
  // Theo AGENTS.md §1.4: SFX tương tác / Foley bìa tách biệt nhạc nền, luôn phát khi chạm
  const sfxMuted = false;

  const [isOpening, setIsOpening] = React.useState(false);
  const [coverGone, setCoverGone] = React.useState(isOpened);
  const coverOpeningRef = React.useRef(false);
  const finishTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const parentOpenedRef = React.useRef(isOpened);
  const onOpenedChangeRef = React.useRef(onOpenedChange);

  React.useEffect(() => {
    onOpenedChangeRef.current = onOpenedChange;
  }, [onOpenedChange]);

  React.useEffect(() => {
    let syncTimer: ReturnType<typeof setTimeout> | undefined;
    if (isOpened && !coverGone && !coverOpeningRef.current) {
      syncTimer = setTimeout(() => {
        setCoverGone(true);
        setIsOpening(false);
      }, 0);
    } else if (!isOpened && parentOpenedRef.current && (coverGone || isOpening)) {
      coverOpeningRef.current = false;
      syncTimer = setTimeout(() => {
        setCoverGone(false);
        setIsOpening(false);
      }, 0);
    }
    parentOpenedRef.current = isOpened;
    return () => {
      if (syncTimer !== undefined) clearTimeout(syncTimer);
    };
  }, [isOpened, coverGone, isOpening]);

  React.useEffect(() => {
    return () => {
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, []);

  const handleOpenCover = React.useCallback(() => {
    if (coverGone || coverOpeningRef.current) return;
    coverOpeningRef.current = true;
    setIsOpening(true);

    // Gọi playCoverSfx TRƯỚC dispatch inviwedd:open-envelope để chặn phát đúp MP3 cũ (AGENTS.md §1.4)
    playCoverSfx(coverSfx, { muted: sfxMuted });
    exp?.triggerInvitationOpened?.();
    onOpenedChangeRef.current?.(true);

    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch {
      // Bỏ qua trong sandbox không hỗ trợ CustomEvent
    }

    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    const delay = reduce ? 180 : finishMs;
    finishTimerRef.current = setTimeout(() => {
      setCoverGone(true);
      setIsOpening(false);
      coverOpeningRef.current = false;
      if (!contained && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      finishTimerRef.current = null;
    }, delay);
  }, [coverGone, coverSfx, sfxMuted, exp, reduce, finishMs, contained]);

  return {
    reduce,
    sfxMuted,
    isOpening,
    coverGone,
    handleOpenCover,
  };
}

export function useStandardGiftBox(giftSfx: GiftSfxType, sfxMuted: boolean) {
  return useGiftBoxInteraction({
    sfxType: giftSfx,
    muted: sfxMuted,
    delayMs: 700,
    reducedMotionDelayMs: 150,
  });
}

export const WEBKIT_3D_PRESERVE: React.CSSProperties = {
  transformStyle: "preserve-3d",
  WebkitTransformStyle: "preserve-3d",
};

export const WEBKIT_BACKFACE_HIDDEN: React.CSSProperties = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

/**
 * Hiển thị tên Công Giáo với Tên Thánh bọc dấu `*...*` in nghiêng sắc nhấn.
 */
export function renderCatholicText(
  text: string,
  accentColor: string,
  saintFontFamily?: string,
): React.ReactNode {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em
          key={idx}
          className="font-normal italic"
          style={{
            color: accentColor,
            ...(saintFontFamily ? { fontFamily: saintFontFamily } : {}),
          }}
        >
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function stripSaintAsterisks(text: string): string {
  return text.replace(/\*/g, "");
}

/**
 * Hiển thị tên cô dâu/chú rể Công Giáo ưu tiên field `saintName` riêng;
 * nếu chưa nhập field riêng thì vẫn tương thích ngược với cú pháp `*Tên Thánh*` cũ.
 */
export function renderCatholicPersonName(
  name: string,
  saintName: string | undefined,
  accentColor: string,
  saintFontFamily?: string,
): React.ReactNode {
  const cleanSaint = saintName?.trim();
  if (cleanSaint) {
    const cleanName = stripSaintAsterisks(name).trim();
    return (
      <>
        <em
          className="font-normal italic"
          style={{
            color: accentColor,
            ...(saintFontFamily ? { fontFamily: saintFontFamily } : {}),
          }}
        >
          {cleanSaint}
        </em>
        {cleanName ? ` ${cleanName}` : ""}
      </>
    );
  }
  return renderCatholicText(name, accentColor, saintFontFamily);
}
