import {
  collectRetentionStorageKeys,
  filterDeletableStorageKeys,
  RETENTION_DAYS,
  RETENTION_DAYS_BY_PLAN,
} from "./storage-cleanup";
import { db } from "./supabase";

export {
  collectRetentionStorageKeys,
  RETENTION_DAYS,
  RETENTION_DAYS_BY_PLAN,
};

const MAX_BATCH = 50;

export interface RetentionCandidate {
  id: string;
  slug: string;
  plan: "free" | "pro" | "vip";
  createdAt: string;
}

export interface RetentionResult {
  plan: "free" | "pro" | "vip";
  cutoff: string;
  dryRun: boolean;
  candidates: RetentionCandidate[];
  r2Deleted: number;
  deleted: number;
  failed: number;
}

interface RetentionOptions {
  plan?: "free" | "pro" | "vip";
  dryRun?: boolean;
  /** Xoá object R2 tương ứng; bỏ trống thì chỉ xoá dữ liệu DB. */
  deleteObject?: (storageKey: string) => Promise<void>;
}

/**
 * Xóa các thiệp đã quá hạn lưu trữ theo từng gói (`free` = 180 ngày,
 * `pro` = 760 ngày, `vip` = 1125 ngày). Chạy theo lô 50 thiệp/lần (không N+1).
 */
export async function purgeExpiredWeddings(
  options: RetentionOptions = {},
): Promise<RetentionResult> {
  const plan = options.plan ?? "free";
  const retentionDays = RETENTION_DAYS_BY_PLAN[plan] ?? RETENTION_DAYS;
  const cutoff = new Date(
    Date.now() - retentionDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  const client = db();
  const { data, error } = await client
    .from("weddings")
    .select("id, slug, plan, content, created_at")
    .eq("plan", plan)
    .lt("created_at", cutoff)
    .order("created_at", { ascending: true })
    .limit(MAX_BATCH);

  if (error) throw error;

  const rows = (data ?? []) as Array<{
    id: string;
    slug: string;
    plan: "free" | "pro" | "vip";
    content: unknown;
    created_at: string;
  }>;
  const candidates: RetentionCandidate[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    plan: row.plan ?? plan,
    createdAt: row.created_at,
  }));

  if (options.dryRun) {
    return {
      plan,
      cutoff,
      dryRun: true,
      candidates,
      r2Deleted: 0,
      deleted: 0,
      failed: 0,
    };
  }

  let deleted = 0;
  let failed = 0;
  let r2Deleted = 0;

  if (rows.length === 0) {
    return { plan, cutoff, dryRun: false, candidates, r2Deleted, deleted, failed };
  }

  const weddingIds = rows.map((row) => row.id);

  // Tải toàn bộ storage_key của lô trong 1 truy vấn duy nhất + trích xuất R2 keys từ content
  if (options.deleteObject) {
    const { data: photos } = await client
      .from("photos")
      .select("wedding_id, storage_key")
      .in("wedding_id", weddingIds);

    const candidateKeys = collectRetentionStorageKeys(rows, photos ?? []);
    let keysToDelete = candidateKeys;

    if (candidateKeys.length > 0) {
      const { data: sharedRefs } = await client
        .from("photos")
        .select("wedding_id, storage_key")
        .in("storage_key", candidateKeys);

      const deletingSet = new Set(weddingIds);
      const stillReferencedElsewhere = (sharedRefs ?? [])
        .filter((ref) => ref.wedding_id && !deletingSet.has(String(ref.wedding_id)))
        .map((ref) => String(ref.storage_key));

      keysToDelete = filterDeletableStorageKeys(candidateKeys, stillReferencedElsewhere);
    }

    const settled = await Promise.allSettled(
      keysToDelete.map((key) => options.deleteObject!(key)),
    );
    r2Deleted = settled.filter((r) => r.status === "fulfilled").length;
  }

  // Xóa theo lô 1 lần; chỉ fallback từng dòng nếu lô gặp lỗi ràng buộc
  const { error: batchDeleteError } = await client
    .from("weddings")
    .delete()
    .in("id", weddingIds);

  if (!batchDeleteError) {
    deleted = weddingIds.length;
  } else {
    for (const row of rows) {
      const { error: deleteError } = await client
        .from("weddings")
        .delete()
        .eq("id", row.id);

      if (deleteError) {
        failed += 1;
      } else {
        deleted += 1;
      }
    }
  }

  return { plan, cutoff, dryRun: false, candidates, r2Deleted, deleted, failed };
}

/** Giữ alias tương thích cho caller cũ. */
export async function purgeExpiredFreeWeddings(
  options: Omit<RetentionOptions, "plan"> = {},
): Promise<RetentionResult> {
  return purgeExpiredWeddings({ ...options, plan: "free" });
}
