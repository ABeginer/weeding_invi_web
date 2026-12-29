import type { WeddingPlan } from "./types.ts";

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

export function parseManualGuestPatch(
  body: Record<string, unknown> | null,
  plan: WeddingPlan,
): { ok: true; patch: Record<string, unknown> } | { ok: false; error: string; status: number } {
  const patch: Record<string, unknown> = {};

  if (body?.name !== undefined) {
    const name = cleanText(body.name, 100);
    if (!name) return { ok: false, error: "Tên không hợp lệ (tối đa 100 ký tự).", status: 400 };
    patch.name = name;
  }

  if (body?.status !== undefined) {
    const raw = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
    const normalized = raw === "attending" ? "accepted" : raw;
    if (normalized !== "pending" && normalized !== "accepted" && normalized !== "declined") {
      return { ok: false, error: "Trạng thái xác nhận tham dự không hợp lệ.", status: 400 };
    }
    patch.status = normalized;
    if (normalized === "pending") {
      patch.responded_at = null;
    } else {
      patch.responded_at = new Date().toISOString();
    }
    if (normalized === "declined" && body?.plusOnes === undefined) {
      patch.plus_ones = 0;
    }
  }

  if (body?.plusOnes !== undefined) {
    const n = Number(body.plusOnes);
    if (!Number.isInteger(n) || n < 0 || n > 20) {
      return { ok: false, error: "Số người đi cùng không hợp lệ (0–20).", status: 400 };
    }
    patch.plus_ones = n;
  }

  if (body?.relationshipGroup !== undefined) {
    if (body.relationshipGroup === null || body.relationshipGroup === "") {
      patch.relationship_group = null;
    } else if (
      body.relationshipGroup === "elder" ||
      body.relationshipGroup === "peer_formal" ||
      body.relationshipGroup === "close_friend" ||
      body.relationshipGroup === "family"
    ) {
      patch.relationship_group = body.relationshipGroup;
    } else {
      return { ok: false, error: "Nhóm vai vế không hợp lệ.", status: 400 };
    }
  }

  if (body?.customPronounHost !== undefined) {
    patch.custom_pronoun_host =
      body.customPronounHost === null || body.customPronounHost === ""
        ? null
        : cleanText(body.customPronounHost, 32);
  }

  if (body?.customPronounGuest !== undefined) {
    patch.custom_pronoun_guest =
      body.customPronounGuest === null || body.customPronounGuest === ""
        ? null
        : cleanText(body.customPronounGuest, 32);
  }

  if (body?.tableNumber !== undefined) {
    const val =
      body.tableNumber === null || body.tableNumber === ""
        ? null
        : cleanText(body.tableNumber, 40);
    if (val !== null && plan !== "vip") {
      return {
        ok: false,
        error: "Tính năng xếp bàn & mã QR đón tiếp chỉ khả dụng ở gói Pro.",
        status: 403,
      };
    }
    patch.table_number = val;
  }

  if (body?.dietaryPreference !== undefined) {
    if (body.dietaryPreference === null || body.dietaryPreference === "") {
      patch.dietary_preference = null;
      patch.diet = null;
    } else if (
      body.dietaryPreference === "standard" ||
      body.dietaryPreference === "vegetarian"
    ) {
      patch.dietary_preference = body.dietaryPreference;
      patch.diet = body.dietaryPreference === "vegetarian" ? "veg" : "meat";
    } else {
      return { ok: false, error: "Lựa chọn thực đơn không hợp lệ.", status: 400 };
    }
  }

  if (body?.side !== undefined) {
    if (body.side === null || body.side === "") {
      patch.side = null;
    } else if (body.side === "groom" || body.side === "bride" || body.side === "both") {
      patch.side = body.side;
    } else {
      return { ok: false, error: "Bên mời không hợp lệ.", status: 400 };
    }
  }

  if (body?.groupLabel !== undefined) {
    patch.group_label =
      body.groupLabel === null || body.groupLabel === ""
        ? null
        : cleanText(body.groupLabel, 40);
  }

  if (body?.phone !== undefined) {
    patch.phone =
      body.phone === null || body.phone === ""
        ? null
        : cleanText(body.phone, 24);
  }

  if (body?.isSent !== undefined) {
    const isSent = body.isSent === true;
    patch.is_sent = isSent;
    patch.sent_at = isSent ? new Date().toISOString() : null;
  }

  if (body?.note !== undefined) {
    patch.note =
      body.note === null || body.note === ""
        ? null
        : cleanText(body.note, 300);
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "Không có trường nào cần cập nhật.", status: 400 };
  }

  return { ok: true, patch };
}
