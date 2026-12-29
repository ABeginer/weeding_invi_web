import { buildSalutation, type RelationshipGroup } from "../lib/salutation-engine.ts";

export const INVITE_SHARE_TEMPLATE =
  "Thân mời [tên khách] đến chung vui cùng vợ chồng mình. Xem thiệp mời và địa điểm tại đây: [link]";

export interface InviteShareSalutationOptions {
  relationshipGroup?: RelationshipGroup | null;
  customPronounHost?: string | null;
  customPronounGuest?: string | null;
}

/**
 * Sinh lời mời kèm link gửi Zalo theo đúng vai vế khách mời (buildSalutation).
 */
export function buildInviteShareMessage(
  guestName: string,
  link: string,
  options?: InviteShareSalutationOptions,
): string {
  const safeName = guestName.trim() || "Quý khách";
  const salutation = buildSalutation({
    guestName: safeName,
    relationshipGroup: options?.relationshipGroup ?? "peer_formal",
    customPronounHost: options?.customPronounHost ?? null,
    customPronounGuest: options?.customPronounGuest ?? null,
  });
  return `${salutation.zaloMessage}\nXem thiệp mời và địa điểm tại đây: ${link}`;
}

const VN_MOBILE_PHONE_RE = /^0[35789]\d{8}$/;

/**
 * Chuẩn hóa SĐT di động Việt Nam sang đúng 10 số dạng 0[35789]xxxxxxxx để mở https://zalo.me/{phone}.
 * Trả về null nếu không khớp chuẩn di động VN.
 */
export function normalizeVietnameseZaloPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.replace(/[^\d+]/g, "");
  let normalized = trimmed;
  if (normalized.startsWith("+84")) {
    normalized = `0${normalized.slice(3)}`;
  } else if (normalized.startsWith("84") && normalized.length === 11) {
    normalized = `0${normalized.slice(2)}`;
  }
  const cleanDigits = normalized.replace(/\D/g, "");
  if (!VN_MOBILE_PHONE_RE.test(cleanDigits)) return null;
  return cleanDigits;
}

export function buildZaloDirectUrl(phone?: string | null): string | null {
  const normalized = normalizeVietnameseZaloPhone(phone);
  return normalized ? `https://zalo.me/${normalized}` : null;
}


