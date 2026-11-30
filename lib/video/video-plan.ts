import type { WeddingPlan } from "@/lib/types";

/**
 * Chỉ mở khóa tính năng xuất 1 bản video thiệp chung cho gói Standard (`pro`)
 * và Pro (`vip`) ĐÃ THANH TOÁN. Tài khoản `free` (kể cả đang `standard trial`)
 * bắt buộc nâng cấp mới được dùng.
 */
export function canExportInvitationVideo(plan: WeddingPlan): boolean {
  return plan === "pro" || plan === "vip";
}
