import { safeEqual } from "@/lib/safe-equal";
import { fail, json, route } from "@/lib/server/http";
import { purgeExpiredWeddings, type RetentionResult } from "@/lib/server/retention";
import { deletePhotoObject } from "@/lib/server/storage";

const MAX_BATCHES_PER_PLAN = 3;

function verifyCronSecret(req: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim() || "";
  if (!expected) return false;
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return false;
  return safeEqual(token, expected);
}

/**
 * Endpoint Cron tự động dọn dẹp dữ liệu quá hạn cho mọi gói (`free`, `pro`, `vip`),
 * xóa sạch cả ảnh `photos` lẫn tệp R2 custom music / story trong JSONB `content`.
 */
export const POST = route(async (req: Request) => {
  if (!verifyCronSecret(req)) {
    return fail("Unauthorized", 401);
  }

  const plans: Array<"free" | "pro" | "vip"> = ["free", "pro", "vip"];
  const summary: Record<string, { batches: number; deleted: number; r2Deleted: number; failed: number }> = {};

  for (const plan of plans) {
    let batches = 0;
    let deleted = 0;
    let r2Deleted = 0;
    let failed = 0;

    for (let i = 0; i < MAX_BATCHES_PER_PLAN; i++) {
      const res: RetentionResult = await purgeExpiredWeddings({
        plan,
        dryRun: false,
        deleteObject: deletePhotoObject,
      });
      batches += 1;
      deleted += res.deleted;
      r2Deleted += res.r2Deleted;
      failed += res.failed;
      if (res.candidates.length === 0 || res.deleted === 0) break;
    }

    summary[plan] = { batches, deleted, r2Deleted, failed };
  }

  return json({ ok: true, summary });
});
