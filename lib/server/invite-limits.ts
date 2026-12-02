import { db } from "./supabase";
import { isLikelyCrawler } from "./trial";

export const FREE_INVITE_VIEW_LIMIT = 30;
export { isLikelyCrawler };

/**
 * Cộng 1 lượt mở cho link thiệp cá nhân và trả về tổng số lượt.
 * Đếm MỌI lượt mở (không phân biệt thiết bị), đúng nghiệp vụ "30 lần xem".
 *
 * Trả null khi migration/RPC chưa có, để caller fail open thay vì làm sập thiệp.
 */
export async function trackGuestView(guestId: string): Promise<number | null> {
  if (!guestId) return null;
  const { data, error } = await db().rpc("track_guest_view_open", {
    p_guest_id: guestId,
  });
  if (error) {
    const message = error.message ?? "";
    if (
      error.code === "42883" ||
      /function .*track_guest_view_open|does not exist|schema cache/i.test(message)
    ) {
      return null;
    }
    throw error;
  }
  return typeof data === "number" ? data : null;
}

/**
 * Tăng 1 lượt xem link chung /w/[slug] một cách atomic dưới ngưỡng `limit`.
 * Fail open (trả `allowed: true`) nếu migration RPC chưa chạy trên DB.
 */
export async function trackPublicWeddingView(
  weddingId: string,
  limit: number,
): Promise<{ allowed: boolean; viewCount: number }> {
  if (!weddingId) return { allowed: true, viewCount: 0 };

  const { data, error } = await db().rpc("increment_wedding_public_view", {
    p_wedding_id: weddingId,
    p_limit: limit,
  });

  if (error) {
    const message = error.message ?? "";
    if (
      error.code === "42883" ||
      /function .*increment_wedding_public_view|does not exist|schema cache/i.test(message)
    ) {
      return { allowed: true, viewCount: 0 };
    }
    throw error;
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | { allowed?: boolean; view_count?: number }
    | null
    | undefined;

  return {
    allowed: row?.allowed !== false,
    viewCount: typeof row?.view_count === "number" ? row.view_count : 0,
  };
}
