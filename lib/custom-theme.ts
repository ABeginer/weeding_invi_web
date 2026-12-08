export interface WeddingCustomTheme {
  /** Mã màu chủ đạo theo dresscode (#RRGGBB hoặc #RGB). */
  primaryColor?: string;
  /** Mã màu nhấn (#RRGGBB hoặc #RGB). */
  accentColor?: string;
  /** Mã màu nền tùy chỉnh (#RRGGBB hoặc #RGB). */
  bgColor?: string;
  /** Tên font tùy chỉnh (nếu có). */
  fontFamily?: string;
  /** URL ảnh dấu ấn tên riêng (monogram) của cặp đôi (HTTPS hoặc /media/...). */
  monogramUrl?: string;
}

export const CUSTOM_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function sanitizeCustomHexColor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return CUSTOM_HEX_COLOR_RE.test(trimmed) ? trimmed : undefined;
}

export function sanitizeCustomFontFamily(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value
    .trim()
    .slice(0, 80)
    .replace(/[^a-zA-Z0-9\s,\-_']/g, "")
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

export function isSafeMonogramUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  if (trimmed.includes("..") || trimmed.includes("\\")) return false;
  if (/^(?:data:|javascript:|vbscript:)/i.test(trimmed)) return false;
  return (
    trimmed.startsWith("/media/") ||
    trimmed.startsWith("/templates/") ||
    /^https:\/\//i.test(trimmed)
  );
}

export function sanitizeMonogramUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return isSafeMonogramUrl(trimmed) ? trimmed : undefined;
}

export function normalizeCustomTheme(
  raw: unknown,
): WeddingCustomTheme | undefined {
  if (!isRecord(raw)) return undefined;
  const primaryColor = sanitizeCustomHexColor(raw.primaryColor);
  const accentColor = sanitizeCustomHexColor(raw.accentColor);
  const bgColor = sanitizeCustomHexColor(raw.bgColor);
  const fontFamily = sanitizeCustomFontFamily(raw.fontFamily);
  const monogramUrl = sanitizeMonogramUrl(raw.monogramUrl);

  if (!primaryColor && !accentColor && !bgColor && !fontFamily && !monogramUrl) {
    return undefined;
  }
  return {
    ...(primaryColor ? { primaryColor } : {}),
    ...(accentColor ? { accentColor } : {}),
    ...(bgColor ? { bgColor } : {}),
    ...(fontFamily ? { fontFamily } : {}),
    ...(monogramUrl ? { monogramUrl } : {}),
  };
}

/** Lọc danh sách mẫu công khai (ẩn hoàn toàn mẫu thiết kế độc quyền `isPrivate`). */
export function filterPublicTemplates<T extends { isPrivate?: boolean }>(
  templates: readonly T[],
): T[] {
  return templates.filter((tpl) => !tpl.isPrivate);
}
