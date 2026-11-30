import { toIsoPlus07 } from "@/lib/types";

/**
 * Chuyển chuỗi ISO (+07:00 hoặc Z) sang giá trị `YYYY-MM-DDTHH:mm` giờ Việt Nam
 * cho `<input type="datetime-local">`.
 * Tách riêng khỏi `WeddingInfoEditor.tsx` để không kéo 2.400+ dòng Dashboard Editor
 * vào `/tao-thiep` và `EventsManager`.
 */
export function toDatetimeLocalVn(isoString: string): string {
  const iso = toIsoPlus07(isoString);
  const directMatch = iso.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return directMatch ? directMatch[1] : "";
}
