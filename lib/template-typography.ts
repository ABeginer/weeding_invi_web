import type { CSSProperties } from "react";

/**
 * Hệ thống 5 font chuẩn thiệp cưới Việt Nam (100% hỗ trợ dấu tiếng Việt qua next/font/google):
 * 1. Great Vibes    (--font-great-vibes)   — Thư pháp cổ điển Pháp (mẫu chuẩn Vườn Thệ Ước)
 * 2. Pinyon Script  (--font-pinyon-script) — Thư pháp ngòi sắt nét thanh-đậm cung đình / dạ tiệc
 * 3. Alex Brush     (--font-alex-brush)    — Thư pháp cọ hiện đại gọn gàng, tối giản / K-Minimalist
 * 4. Playfair Display (--font-playfair)    — Serif tương phản thanh-đậm cho tiêu đề block
 * 5. Be Vietnam Pro (--font-be-vietnam)    — Sans-serif Việt hóa sắc nét cho nội dung còn lại
 *
 * Mỗi mẫu thiệp chỉ dùng 1 bộ phối (tối thiểu 2, tối đa 3 font).
 */

export const FONT_STACKS = {
  greatVibes: 'var(--font-great-vibes), "Great Vibes", cursive',
  pinyonScript: 'var(--font-pinyon-script), "Pinyon Script", cursive',
  alexBrush: 'var(--font-alex-brush), "Alex Brush", cursive',
  playfair: 'var(--font-playfair), "Playfair Display", Georgia, serif',
  beVietnam: 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif',
} as const;

export type TypographyPresetId =
  | "chateau-classic"
  | "imperial-heritage"
  | "editorial-minimal";

export interface TypographyPreset {
  id: TypographyPresetId;
  coupleFont: string;
  headingFont: string;
  bodyFont: string;
}

export const TYPOGRAPHY_PRESETS: Record<TypographyPresetId, TypographyPreset> = {
  /** Chuẩn Vườn Thệ Ước — Châu Âu / Hoa lá / Thánh đường / Dạ tiệc thanh lịch */
  "chateau-classic": {
    id: "chateau-classic",
    coupleFont: FONT_STACKS.greatVibes,
    headingFont: FONT_STACKS.playfair,
    bodyFont: FONT_STACKS.beVietnam,
  },
  /** Truyền thống Đỏ / Cung đình / Long Phụng / Hương Cảng / Dạ tiệc quyền quý */
  "imperial-heritage": {
    id: "imperial-heritage",
    coupleFont: FONT_STACKS.pinyonScript,
    headingFont: FONT_STACKS.playfair,
    bodyFont: FONT_STACKS.beVietnam,
  },
  /** Tối giản / K-Minimalist / Nhật ký / Báo chí / Vé bay */
  "editorial-minimal": {
    id: "editorial-minimal",
    coupleFont: FONT_STACKS.alexBrush,
    headingFont: FONT_STACKS.playfair,
    bodyFont: FONT_STACKS.beVietnam,
  },
};

/**
 * Chống lỗi synthetic faux-bold trên iOS Safari/WebKit cho font thư pháp đơn-weight (400).
 * Luôn đi kèm class `font-normal`.
 */
export const SCRIPT_SAFE_STYLE: CSSProperties = {
  fontWeight: 400,
  fontStyle: "normal",
  fontSynthesis: "none",
};

/**
 * Giảm nhẹ cỡ chữ tên cặp đôi khi tên có quá nhiều ký tự để giữ bố cục 3 hàng thanh thoát trên 390px.
 */
export function isLongCoupleName(groomName?: string, brideName?: string): boolean {
  const g = (groomName ?? "").trim().length;
  const b = (brideName ?? "").trim().length;
  return g > 16 || b > 16;
}
