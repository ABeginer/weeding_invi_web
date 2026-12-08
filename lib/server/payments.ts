export const PLAN_PRICES: Record<"pro" | "vip", number> = {
  pro: 159000,
  vip: 399000,
};

// Thiệp thứ 2 (Nhà Trai / Nhà Gái) được tặng miễn phí gói Standard ("pro") khi nhân bản từ thiệp cha pro/vip.
export const SECOND_WEDDING_ADDON_PRICE = 0;

// Phí Order Bump "Hỗ trợ làm hộ trọn gói" (+149.000đ) — luôn tính ở server.
export const CONCIERGE_ADDON_PRICE = 149000;

export function calculateOrderTotalAmount(
  baseAmount: number | null,
  options?: { includeConcierge?: boolean },
): { totalAmount: number; conciergeFee: number } | null {
  if (
    baseAmount === null ||
    !Number.isSafeInteger(baseAmount) ||
    baseAmount <= 0
  ) {
    return null;
  }
  const conciergeFee = options?.includeConcierge ? CONCIERGE_ADDON_PRICE : 0;
  return {
    totalAmount: baseAmount + conciergeFee,
    conciergeFee,
  };
}

export const PLAN_RANK: Record<"free" | "pro" | "vip", number> = {
  free: 0,
  pro: 1,
  vip: 2,
};

/**
 * Tính số tiền nâng cấp gói chính xác (VND).
 * - free -> pro: 159.000đ
 * - free -> vip: 399.000đ
 * - pro  -> vip: 240.000đ (chênh lệch giữa 399k và 159k)
 * Trả về null nếu không hợp lệ hoặc hạ cấp/trùng gói.
 */
export function calculateUpgradeAmount(
  currentPlan: "free" | "pro" | "vip",
  targetPlan: "pro" | "vip",
): number | null {
  if (PLAN_RANK[targetPlan] <= PLAN_RANK[currentPlan]) return null;
  if (currentPlan === "free" && targetPlan === "pro") return 159000;
  if (currentPlan === "free" && targetPlan === "vip") return 399000;
  if (currentPlan === "pro" && targetPlan === "vip") return 240000;
  return null;
}

/**
 * Tính giá cho thiệp thứ 2 (tách Nhà Trai / Nhà Gái):
 * - Chỉ áp dụng khi thiệp cha đang ở gói trả phí (`pro` hoặc `vip`) và không phải thiệp con.
 * - Thiệp thứ 2 được tặng miễn phí lên `pro` (Standard) ngay lúc nhân bản nên trả về `null` (không tạo đơn thu phí).
 * - Thiệp thứ 2 nâng tiếp từ `pro` lên `vip` (Pro): chênh lệch chuẩn `240.000đ`.
 */
export function calculateSecondWeddingAmount(
  parentPlan: "free" | "pro" | "vip" | null | undefined,
  childCurrentPlan: "free" | "pro" | "vip",
  targetPlan: "pro" | "vip",
  options?: { parentIsChild?: boolean },
): number | null {
  if (options?.parentIsChild) return null;
  if (parentPlan !== "pro" && parentPlan !== "vip") return null;
  if (childCurrentPlan === "free" && targetPlan === "pro") {
    return null;
  }
  if (childCurrentPlan === "pro" && targetPlan === "vip") {
    return 240000;
  }
  return null;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newOrderCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const b of bytes) suffix += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `INV-${suffix}`;
}

export function findOrderCode(description: string): string | null {
  const match = description.toUpperCase().match(/INV\s*-?\s*([A-Z0-9]{6})/);
  return match ? `INV-${match[1]}` : null;
}

export { safeEqual } from "../safe-equal.ts";
