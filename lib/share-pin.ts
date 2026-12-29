import { safeEqual } from "./safe-equal.ts";

/**
 * Quản lý xác thực mã PIN cho link chia sẻ trợ lý / người thân (/share/[slug])
 * Sử dụng HMAC-SHA256 chuẩn Web Crypto API (100% Edge / Cloudflare Workers safe).
 */
function getShareSecret(): string {
  const secret = process.env.SHARE_TOKEN_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SHARE_TOKEN_SECRET must be configured in production.");
    }
    return "dev-inviwedd-family-share-secret-2026";
  }
  return secret;
}

export { safeEqual };

export async function createShareCookieValue(slug: string, pin = ""): Promise<string> {
  const enc = new TextEncoder();
  const timestamp = Date.now().toString();
  const payload = `${slug}:${pin}:${timestamp}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getShareSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const hex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${timestamp}.${hex}`;
}

export async function verifyShareCookieValue(
  slug: string,
  cookieValue: string | null | undefined,
  pin = "",
): Promise<boolean> {
  if (!cookieValue || typeof cookieValue !== "string") return false;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return false;
  const [timestampStr, providedHex] = parts;
  const timestamp = Number(timestampStr);
  if (Number.isNaN(timestamp)) return false;

  // Hết hạn sau 7 ngày (7 * 24 * 60 * 60 * 1000)
  if (Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000) return false;

  const enc = new TextEncoder();
  const payload = `${slug}:${pin}:${timestampStr}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getShareSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const expectedHex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return safeEqual(expectedHex, providedHex);
}

/**
 * Đọc cookie PIN của cổng trợ lý an toàn (không dùng RegExp động, bắt lỗi URIError khi cookie bị hỏng).
 */
export function readShareCookieFromRequest(req: Request, slug: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  const targetName = `inviwedd_share_${slug}`;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name !== targetName) continue;
    const rawValue = part.slice(idx + 1).trim();
    if (!rawValue) return null;
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Ký & xác thực HMAC-SHA256 cho query params của `/api/og/invite`
 * (chống bot lạm dụng Satori/PNG CPU DoS & giả mạo ảnh thương hiệu).
 */
export async function signOgInviteParams(params: {
  couple: string;
  guest: string;
  date: string;
  style: string;
  prefix?: string;
}): Promise<string> {
  const enc = new TextEncoder();
  const base = `og:${params.couple}|${params.guest}|${params.date}|${params.style}`;
  const payload = params.prefix ? `${base}|${params.prefix}` : base;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getShareSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export async function verifyOgInviteParams(
  params: { couple: string; guest: string; date: string; style: string; prefix?: string },
  providedSig: string | null | undefined,
): Promise<boolean> {
  if (!providedSig || typeof providedSig !== "string") return false;
  const expected = await signOgInviteParams(params);
  return safeEqual(expected, providedSig.trim());
}
