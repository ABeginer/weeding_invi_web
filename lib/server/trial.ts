export const TRIAL_DURATION_DAYS = 5;
export const TRIAL_MAX_GUESTS = 10;
export const TRIAL_MAX_LIFETIME_GUESTS = 12;
export const TRIAL_PUBLIC_VIEW_LIMIT = 50;

const CRAWLER_RE =
  /bot|crawler|spider|facebookexternalhit|zalopc-preview|zalo-preview|zalobot|telegrambot|whatsapp|slack|discord|google-inspectiontool|bingpreview/i;

export function isLikelyCrawler(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && CRAWLER_RE.test(userAgent));
}

export const TRIAL_GUEST_LIMIT_MESSAGE =
  "Gói trải nghiệm Standard chỉ hỗ trợ tối đa 10 khách mời. Nâng cấp gói Standard (159.000đ) để mở khóa không giới hạn khách mời.";

export const TRIAL_GUEST_LIFETIME_MESSAGE =
  "Gói trải nghiệm Standard đã dùng hết lượt tạo khách mời dùng thử (tối đa 10 khách). Nâng cấp gói Standard (159.000đ) để mở khóa không giới hạn khách mời.";

export type WeddingTrialMode =
  | "none"
  | "trial_active"
  | "trial_expired_time"
  | "trial_expired_views";

export interface WeddingTrialInput {
  plan?: "free" | "pro" | "vip" | string | null;
  trial_plan?: string | null;
  trialPlan?: string | null;
  trial_expires_at?: string | null;
  trialExpiresAt?: string | null;
  public_view_count?: number | null;
  publicViewCount?: number | null;
}

export interface WeddingTrialState {
  mode: WeddingTrialMode;
  isTrial: boolean;
  isLocked: boolean;
  daysRemaining: number;
  publicViewsUsed: number;
  publicViewsLimit: number;
  effectivePlan: "free" | "pro" | "vip";
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function buildTrialExpirationIso(nowMs = Date.now()): string {
  return new Date(nowMs + TRIAL_DURATION_DAYS * MS_PER_DAY).toISOString();
}

/**
 * Chuẩn hóa trạng thái dùng thử 5 ngày của mẫu Standard (159k).
 * Pure function không import runtime để dùng chung cả Server, Client và Unit Test.
 */
export function getWeddingTrialState(
  wedding: WeddingTrialInput | null | undefined,
  nowMs = Date.now(),
): WeddingTrialState {
  const rawPlan = wedding?.plan;
  const plan: "free" | "pro" | "vip" =
    rawPlan === "vip" ? "vip" : rawPlan === "pro" ? "pro" : "free";
  const publicViewsUsed = Math.max(
    0,
    Number(wedding?.public_view_count ?? wedding?.publicViewCount ?? 0) || 0,
  );

  // Đã thanh toán Standard/Pro thì thoát khỏi chế độ dùng thử hoàn toàn
  if (plan === "pro" || plan === "vip") {
    return {
      mode: "none",
      isTrial: false,
      isLocked: false,
      daysRemaining: 0,
      publicViewsUsed,
      publicViewsLimit: TRIAL_PUBLIC_VIEW_LIMIT,
      effectivePlan: plan,
    };
  }

  const trialPlan = wedding?.trial_plan ?? wedding?.trialPlan ?? null;
  if (trialPlan !== "pro") {
    return {
      mode: "none",
      isTrial: false,
      isLocked: false,
      daysRemaining: 0,
      publicViewsUsed,
      publicViewsLimit: TRIAL_PUBLIC_VIEW_LIMIT,
      effectivePlan: "free",
    };
  }

  const expiresStr = wedding?.trial_expires_at ?? wedding?.trialExpiresAt ?? null;
  const expiresAtMs = expiresStr ? Date.parse(expiresStr) : NaN;

  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
    return {
      mode: "trial_expired_time",
      isTrial: true,
      isLocked: true,
      daysRemaining: 0,
      publicViewsUsed,
      publicViewsLimit: TRIAL_PUBLIC_VIEW_LIMIT,
      effectivePlan: "free",
    };
  }

  const daysRemaining = Math.max(1, Math.ceil((expiresAtMs - nowMs) / MS_PER_DAY));

  if (publicViewsUsed >= TRIAL_PUBLIC_VIEW_LIMIT) {
    return {
      mode: "trial_expired_views",
      isTrial: true,
      isLocked: true,
      daysRemaining,
      publicViewsUsed,
      publicViewsLimit: TRIAL_PUBLIC_VIEW_LIMIT,
      effectivePlan: "free",
    };
  }

  return {
    mode: "trial_active",
    isTrial: true,
    isLocked: false,
    daysRemaining,
    publicViewsUsed,
    publicViewsLimit: TRIAL_PUBLIC_VIEW_LIMIT,
    effectivePlan: "pro",
  };
}
