const VERIFIED_EMAIL_PROVIDER_PREFIXES = ["google-oauth2|", "email|"] as const;

export interface LinkedUserCandidate {
  id: string;
  email: string | null;
  created_at?: string | null;
}

export function isVerifiedEmailProviderId(userId: string): boolean {
  return VERIFIED_EMAIL_PROVIDER_PREFIXES.some((prefix) =>
    userId.startsWith(prefix),
  );
}

export function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Chọn `owner_id` chính (canonical) khi cùng 1 địa chỉ email đã xác minh tồn tại
 * ở nhiều provider xác minh email bắt buộc (`google-oauth2|` và `email|`).
 * Không bao giờ gộp tài khoản `auth0|` (username/password).
 */
export function pickCanonicalUserId(
  rawSub: string,
  cleanEmail: string,
  candidates: LinkedUserCandidate[],
  existingWeddingOwnerId?: string | null,
): string {
  const valid = candidates.filter(
    (row) =>
      typeof row.id === "string" &&
      isVerifiedEmailProviderId(row.id) &&
      typeof row.email === "string" &&
      row.email.trim().toLowerCase() === cleanEmail,
  );

  if (valid.length === 0) return rawSub;
  if (valid.length === 1) return valid[0].id;

  if (
    existingWeddingOwnerId &&
    valid.some((row) => row.id === existingWeddingOwnerId)
  ) {
    return existingWeddingOwnerId;
  }

  const googleRow = valid.find((row) => row.id.startsWith("google-oauth2|"));
  return googleRow ? googleRow.id : valid[0].id;
}
