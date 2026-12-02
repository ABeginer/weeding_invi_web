import type { TemplateData } from "../../lib/wedding-types";

export const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Lọc bảng màu Dress Code hợp lệ từ dữ liệu thiệp; nếu trống thì dùng bảng màu mặc định của mẫu.
 */
export function resolveDressColors(
  data: TemplateData,
  fallback: readonly string[],
  max = 3,
): string[] {
  const source = data.dressCode?.filter((color) => HEX_COLOR_RE.test(color));
  return source && source.length > 0 ? source.slice(0, max) : [...fallback];
}

/**
 * Lọc danh sách lịch trình hợp lệ từ dữ liệu thiệp; nếu trống thì dùng lịch trình mặc định của mẫu.
 */
export function resolveTimeline<T extends { time: string; label: string }>(
  data: TemplateData,
  fallback: readonly T[],
): Array<{ id?: string; time: string; label: string }> {
  const items = data.timeline?.filter(
    (item) => item.time?.trim() || item.label?.trim(),
  );
  return items && items.length > 0 ? items : [...fallback];
}

/**
 * Chuẩn hóa dòng tên phụ huynh (bỏ tiền tố "Thân sinh:", "Cha mẹ:", "Song thân:").
 */
export function cleanParentLine(line: string): string {
  return line.replace(/^(thân sinh|cha mẹ|song thân)\s*[:：]\s*/i, "").trim();
}

/**
 * Tách chuỗi tên phụ huynh (phân cách bằng `&` hoặc xuống dòng) thành mảng sạch.
 */
export function splitParentNames(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\s*&\s*|\r?\n/)
    .map((s) => cleanParentLine(s))
    .filter(Boolean);
}

/**
 * Tìm phần tử cha có thanh cuộn dọc thực tế (hỗ trợ cả `MobilePreviewFrame` iframe lẫn trang thật).
 */
export function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let curr = el?.parentElement ?? null;
  const view = el?.ownerDocument?.defaultView ?? (typeof window !== "undefined" ? window : null);
  while (curr && curr !== el?.ownerDocument?.body && curr !== el?.ownerDocument?.documentElement) {
    if (view) {
      const style = view.getComputedStyle(curr);
      if (/(auto|scroll|overlay)/.test(style.overflowY)) {
        return curr;
      }
    }
    curr = curr.parentElement;
  }
  return null;
}

/**
 * Tạo mảng ô ngày của lịch tháng (null là ô trống đầu tháng).
 * @param year Năm dương lịch (vd: 2026)
 * @param monthIndex0 Tháng 0-based (0 = Tháng 1 .. 11 = Tháng 12)
 * @param mondayFirst true = tuần bắt đầu từ Thứ 2 (T2..CN), false = Chủ Nhật (CN..T7)
 */
export function buildMonthCalendarCells(
  year: number,
  monthIndex0: number,
  mondayFirst = true,
): Array<number | null> {
  const firstDayRaw = new Date(year, monthIndex0, 1).getDay(); // 0=CN..6=T7
  const leadingBlanks = mondayFirst ? (firstDayRaw + 6) % 7 : firstDayRaw;
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  return cells;
}

function formatGcalUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Sinh URL thêm sự kiện vào Google Calendar từ ISO timestamp.
 */
export function buildGoogleCalendarLink(params: {
  title: string;
  startIso: string;
  durationHours?: number;
  location?: string;
  details?: string;
}): string {
  const start = new Date(params.startIso);
  if (Number.isNaN(start.getTime())) {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE";
  }
  const end = new Date(start.getTime() + (params.durationHours ?? 3) * 60 * 60 * 1000);
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: params.title,
    dates: `${formatGcalUtc(start)}/${formatGcalUtc(end)}`,
  });
  if (params.location) query.set("location", params.location);
  if (params.details) query.set("details", params.details);
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

/**
 * Tạo hàm tra cứu thứ tự CSS flex `order` cho các khối thiệp theo `data.sectionOrder`.
 */
export function createSectionOrderLookup(
  sectionOrder?: readonly string[] | null,
  canonical: readonly string[] = [],
): (sectionId: string) => number {
  const orderList =
    sectionOrder && sectionOrder.length > 0 ? sectionOrder : canonical;
  return (sectionId: string) => {
    const idx = orderList.indexOf(sectionId);
    return idx === -1 ? 99 : idx;
  };
}
