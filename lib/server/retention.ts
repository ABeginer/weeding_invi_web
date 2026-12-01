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

  // Bước 1: Snapshot toàn bộ photos (phân trang tránh cắt 1000 dòng PostgREST) TRƯỚC khi xóa DB (vì photos ON DELETE CASCADE)
  const snapshottedPhotos: Array<{ wedding_id?: string | null; storage_key?: string | null }> = [];
  if (options.deleteObject) {
    const PAGE_SIZE = 500;
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data: photoPage, error: photoErr } = await client
        .from("photos")
        .select("wedding_id, storage_key")
        .in("wedding_id", weddingIds)
        .range(offset, offset + PAGE_SIZE - 1);
      if (photoErr) throw photoErr;
      const batch = photoPage ?? [];
      snapshottedPhotos.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
  }

  // Bước 2: Xóa bản ghi weddings trong DB TRƯỚC — chỉ xóa R2 cho những thiệp đã xóa DB thành công
  const deletedRows: typeof rows = [];
  const { error: batchDeleteError } = await client
    .from("weddings")
    .delete()
    .in("id", weddingIds);

  if (!batchDeleteError) {
    deleted = weddingIds.length;
    deletedRows.push(...rows);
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
        deletedRows.push(row);
      }
    }
  }

  // Bước 3: Chỉ dọn R2 cho các thiệp đã xóa thành công và không còn bị thiệp khác tham chiếu
  if (options.deleteObject && deletedRows.length > 0) {
    const deletedIdSet = new Set(deletedRows.map((r) => r.id));
    const deletedPhotos = snapshottedPhotos.filter(
      (p) => p.wedding_id && deletedIdSet.has(String(p.wedding_id)),
    );
    const candidateKeys = collectRetentionStorageKeys(deletedRows, deletedPhotos);
    let keysToDelete = candidateKeys;

    if (candidateKeys.length > 0) {
      const stillReferencedElsewhere: string[] = [];

      // Kiểm tra mọi bản ghi photos còn sống đang tham chiếu chung storage_key
      const KEY_CHUNK = 200;
      for (let i = 0; i < candidateKeys.length; i += KEY_CHUNK) {
        const chunk = candidateKeys.slice(i, i + KEY_CHUNK);
        const { data: sharedRefs } = await client
          .from("photos")
          .select("wedding_id, storage_key")
          .in("storage_key", chunk);

        for (const ref of sharedRefs ?? []) {
          if (ref.storage_key) {
            stillReferencedElsewhere.push(String(ref.storage_key));
          }
        }
      }

      // Kiểm tra các thiệp phụ còn sống (từng tách từ thiệp vừa xóa) có đang dùng chung media trong content không
      const deletedIds = Array.from(deletedIdSet);
      const { data: survivingChildren } = await client
        .from("weddings")
        .select("id, content")
        .in("parent_wedding_id", deletedIds);
      if (survivingChildren && survivingChildren.length > 0) {
        const childContentKeys = collectRetentionStorageKeys(
          survivingChildren as Array<{ id: string; content: unknown }>,
          [],
        );
        stillReferencedElsewhere.push(...childContentKeys);
      }

      keysToDelete = filterDeletableStorageKeys(candidateKeys, stillReferencedElsewhere);
    }

    const settled = await Promise.allSettled(
      keysToDelete.map((key) => options.deleteObject!(key)),
    );
    r2Deleted = settled.filter((r) => r.status === "fulfilled").length;
  }

  return { plan, cutoff, dryRun: false, candidates, r2Deleted, deleted, failed };
}

/** Giữ alias tương thích cho caller cũ. */
export async function purgeExpiredFreeWeddings(
  options: Omit<RetentionOptions, "plan"> = {},
): Promise<RetentionResult> {
  return purgeExpiredWeddings({ ...options, plan: "free" });
}
