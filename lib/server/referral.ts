export const REFERRAL_COOKIE_NAME = "inviwedd_ref";
export const REFERRAL_CODE_RE = /^[a-zA-Z0-9_-]{2,32}$/;

/**
 * Chuẩn hóa & kiểm tra mã giới thiệu đối tác B2B (?ref=...).
 * Trả null nếu rỗng hoặc chứa ký tự không hợp lệ.
 */
export function sanitizeReferralCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!REFERRAL_CODE_RE.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

export function readReferralCodeFromCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key !== REFERRAL_COOKIE_NAME) continue;
    try {
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      return sanitizeReferralCode(val);
    } catch {
      return null;
    }
  }
  return null;
}

export function readReferralCodeFromRequest(req: Request): string | null {
  return readReferralCodeFromCookieHeader(req.headers.get("cookie"));
}
