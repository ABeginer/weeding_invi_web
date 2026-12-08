import { resolveEventIso } from "./utils.ts";
import type { WeddingEvent } from "./wedding-types.ts";

const HCM_YMD_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function extractHcmYmd(
  dateInput: string,
): { year: number; month: number; day: number } | null {
  if (!dateInput) return null;
  const iso = resolveEventIso(dateInput);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = HCM_YMD_FORMATTER.formatToParts(d);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value) - 1;
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return { year, month, day };
}

export interface CalendarDayCell {
  day: number | null;
  events: WeddingEvent[];
  isPrimary: boolean;
}

export function buildMonthCalendar(
  year: number,
  month: number,
  visibleEvents: WeddingEvent[],
  primaryDateStr: string,
): {
  monthText: string;
  yearText: string;
  cells: CalendarDayCell[];
} {
  const primary = extractHcmYmd(primaryDateStr);
  const eventsByDay = new Map<number, WeddingEvent[]>();

  visibleEvents.forEach((evt) => {
    const evtYmd = extractHcmYmd(evt.startsAt || primaryDateStr);
    if (evtYmd && evtYmd.year === year && evtYmd.month === month) {
      const existing = eventsByDay.get(evtYmd.day) ?? [];
      existing.push(evt);
      eventsByDay.set(evtYmd.day, existing);
    }
  });

  const firstDayIndex = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < firstDayIndex; i += 1) {
    cells.push({ day: null, events: [], isPrimary: false });
  }
  for (let day = 1; day <= totalDays; day += 1) {
    const events = eventsByDay.get(day) ?? [];
    const isPrimary = Boolean(
      primary && primary.year === year && primary.month === month && primary.day === day,
    );
    cells.push({ day, events, isPrimary });
  }

  return {
    monthText: String(month + 1).padStart(2, "0"),
    yearText: String(year),
    cells,
  };
}

export interface EventMonthEntry {
  year: number;
  month: number;
  monthText: string;
  yearText: string;
  key: string;
  shortLabel: string;
  fullLabel: string;
}

/** Trích xuất danh sách tháng duy nhất đã sắp xếp từ các sự kiện (tự kèm năm nếu trải qua >= 2 năm). */
export function computeEventMonths(
  visibleEvents: WeddingEvent[],
  primaryYmd: { year: number; month: number },
  fallbackDate?: string,
  eventDateStr?: string,
): EventMonthEntry[] {
  const map = new Map<string, { year: number; month: number }>();
  map.set(`${primaryYmd.year}-${primaryYmd.month}`, {
    year: primaryYmd.year,
    month: primaryYmd.month,
  });
  visibleEvents.forEach((evt) => {
    const ymd = extractHcmYmd(evt.startsAt || fallbackDate || eventDateStr || "");
    if (ymd) {
      map.set(`${ymd.year}-${ymd.month}`, {
        year: ymd.year,
        month: ymd.month,
      });
    }
  });
  const sorted = Array.from(map.values()).sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month,
  );
  const spansYears =
    sorted.length > 1 && sorted.some((m) => m.year !== sorted[0].year);
  return sorted.map((m) => {
    const monthText = String(m.month + 1).padStart(2, "0");
    const yearText = String(m.year);
    return {
      ...m,
      monthText,
      yearText,
      key: `${m.year}-${m.month}`,
      shortLabel: spansYears ? `T${monthText}/${yearText.slice(-2)}` : `Tháng ${monthText}`,
      fullLabel: `Tháng ${monthText} · ${yearText}`,
    };
  });
}
