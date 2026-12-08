const DEFAULT_FALLBACK_RETURN_TO = "/dashboard";

export function isEmailOtpEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH0_EMAIL_OTP_ENABLED !== "false";
}

/**
 * Chống Open Redirect: chỉ cho phép relative path bắt đầu bằng `/` đơn,
 * không chấp nhận protocol (`https://`), `//evil.com`, hay `/\evil.com`.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback = DEFAULT_FALLBACK_RETURN_TO,
): string {
  const safeFallback =
    typeof fallback === "string" && fallback.startsWith("/") && !fallback.startsWith("//")
      ? fallback
      : "/";

  if (!raw || typeof raw !== "string") return safeFallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return safeFallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return safeFallback;
  if (/[\r\n\0]/.test(trimmed)) return safeFallback;

  try {
    const parsed = new URL(trimmed, "https://inviwedd.local");
    if (parsed.origin !== "https://inviwedd.local") return safeFallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return safeFallback;
  }
}

export interface BuildLoginHrefOptions {
  inAppBrowser?: boolean;
  preferEmailOtp?: boolean;
  fallback?: string;
}

/**
 * Tạo đường dẫn đăng nhập Auth0 thông minh:
 * - Trong Zalo / Facebook / Messenger / TikTok WebView khi đã bật cờ
 *   `NEXT_PUBLIC_AUTH0_EMAIL_OTP_ENABLED=true`: điều hướng thẳng sang
 *   `connection=email` (OTP 6 số qua Email) để né Google `403 disallowed_useragent`.
 * - Trên Chrome / Safari thường: giữ nguyên luồng `/auth/login?returnTo=...`.
 */
export function buildLoginHref(
  returnTo?: string | null,
  options?: BuildLoginHrefOptions,
): string {
  const safeReturnTo = sanitizeReturnTo(returnTo, options?.fallback);
  const otpEnabled = options?.preferEmailOtp ?? isEmailOtpEnabled();
  const useEmailOtp = Boolean(options?.inAppBrowser && otpEnabled);

  if (useEmailOtp) {
    return `/auth/login?connection=email&returnTo=${encodeURIComponent(safeReturnTo)}`;
  }

  return `/auth/login?returnTo=${encodeURIComponent(safeReturnTo)}`;
}

export function isAndroidUserAgent(customUa?: string): boolean {
  const ua =
    customUa !== undefined
      ? customUa
      : typeof navigator !== "undefined"
        ? navigator.userAgent
        : "";
  return /android/i.test(ua);
}

/**
 * Tạo URL `intent://` để mở trang hiện tại bằng Chrome trên Android với 1 chạm.
 */
export function buildAndroidChromeIntentUrl(currentHref: string): string | null {
  if (!currentHref || typeof currentHref !== "string") return null;
  try {
    const parsed = new URL(currentHref);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const scheme = parsed.protocol.slice(0, -1);
    return `intent://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}#Intent;scheme=${scheme};package=com.android.chrome;end`;
  } catch {
    return null;
  }
}
