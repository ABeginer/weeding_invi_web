import { json, readBody } from "@/lib/server/http";
import { opsRoute, recordAuditLog } from "@/lib/server/ops";
import { coded } from "@/lib/server/owner";
import { purgeExpiredWeddings } from "@/lib/server/retention";
import { deletePhotoObject } from "@/lib/server/storage";

/**
 * Chạy job xoá dữ liệu hết hạn (gói free quá 180 ngày, Standard quá 760 ngày, Pro quá 1125 ngày).
 * `dryRun: true` chỉ liệt kê ứng viên, không xoá gì.
 */
export const POST = opsRoute(async (req, admin) => {
  const body = await readBody(req);
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5 || reason.length > 300) {
    return coded(
      "Lý do phải có ít nhất 5 ký tự và tối đa 300 ký tự.",
      "VALIDATION",
      400,
    );
  }

  const rawPlan = body?.plan;
  const plan =
    rawPlan === "free" || rawPlan === "pro" || rawPlan === "vip" ? rawPlan : "free";

  const dryRun = body?.dryRun === true;
  const result = await purgeExpiredWeddings({
    plan,
    dryRun,
    deleteObject: dryRun ? undefined : deletePhotoObject,
  });

  await recordAuditLog({
    adminEmail: admin.email || "admin",
    action: dryRun ? "RETENTION_DRY_RUN" : "RETENTION_PURGE",
    targetType: "wedding",
    targetId: "batch",
    reason: `${dryRun ? "Kiểm tra" : "Xoá"} dữ liệu hết hạn gói ${plan} (${result.candidates.length} thiệp, ${result.r2Deleted} tệp R2, cutoff ${result.cutoff}): ${reason}`,
  });

  return json(result);
});
