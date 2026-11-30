/**
 * Vai trò nội bộ của ops. Chỉ hỗ trợ `admin` (quản trị toàn bộ `/ops`).
 */
export const OPS_ROLES = ["admin"] as const;

export type OpsRole = (typeof OPS_ROLES)[number];

export const OPS_ROLE_LABELS: Record<OpsRole, string> = {
  admin: "Quản trị viên",
};

export function isOpsRole(value: unknown): value is OpsRole {
  return typeof value === "string" && (OPS_ROLES as readonly string[]).includes(value);
}

/** Email role được lưu lowercase để so khớp ổn định với Auth0. */
export function normalizeOpsEmail(email: string | null | undefined): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidOpsEmail(email: string | null | undefined): boolean {
  const normalized = normalizeOpsEmail(email);
  return (
    normalized.length >= 3 &&
    normalized.length <= 254 &&
    EMAIL_RE.test(normalized)
  );
}

export function isOpsPathAllowed(role: OpsRole, pathname: string): boolean {
  return role === "admin" && pathname.startsWith("/ops");
}

/** Trang mặc định sau khi đăng nhập / khi bị chặn path. */
export function getOpsHomePath(role: OpsRole): string {
  return role === "admin" ? "/ops" : "/";
}

export function getOpsRoleLabel(role: OpsRole | null | undefined): string {
  return role ? OPS_ROLE_LABELS[role] : "Khách";
}
