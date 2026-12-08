import { getTemplateLockedMessage, isTemplateAllowedForPlan } from "@/config/plans";
import { authRoute, fail, json, readBody } from "@/lib/server/http";
import { toWedding, type WeddingRow } from "@/lib/server/mappers";
import {
  diffOrphanedStorageKeys,
  safeDeleteUnreferencedStorageKeys,
} from "@/lib/server/storage-cleanup";
import { db } from "@/lib/server/supabase";
import { getWeddingTrialState } from "@/lib/server/trial";
import { getOwnedWedding } from "@/lib/server/weddings";
import { normalizeWeddingContent } from "@/lib/wedding-data";
import { weddingContentPatchSchema } from "@/lib/wedding-types";
import { getTemplateMeta } from "@/templates/registry";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const body = await readBody(req);
  if (!body) return fail("Dữ liệu cập nhật không hợp lệ.");

  const parsed = weddingContentPatchSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return json(
      {
        error: issue?.message ?? "Nội dung thiệp không hợp lệ.",
        field: issue?.path?.join(".") || undefined,
      },
      400,
    );
  }

  const { templateId, content } = parsed.data;
  const previousContent = normalizeWeddingContent(wedding.content);
  const previous = previousContent.couple;
  const next = content.couple;
  const groomChanged =
    previous.groomName.trim() !== next.groomName.trim() ||
    previous.groomFullName.trim() !== next.groomFullName.trim();
  const brideChanged =
    previous.brideName.trim() !== next.brideName.trim() ||
    previous.brideFullName.trim() !== next.brideFullName.trim();

  const lockSupported =
    typeof (wedding as WeddingRow & { groom_name_changes?: unknown })
      .groom_name_changes === "number";
  let groomNameChanges = 0;
  let brideNameChanges = 0;
  let shouldLockNameChange = false;
  if (lockSupported && (groomChanged || brideChanged)) {
    const current = wedding as WeddingRow & {
      groom_name_changes?: number | null;
      bride_name_changes?: number | null;
      names_locked_at?: string | null;
    };
    groomNameChanges = current.groom_name_changes ?? 0;
    brideNameChanges = current.bride_name_changes ?? 0;
    const alreadyLocked =
      Boolean(current.names_locked_at) || groomNameChanges > 0 || brideNameChanges > 0;

    let guestCount = 0;
    if (!alreadyLocked) {
      const client = db();
      const { count, error: guestCountError } = await client
        .from("guests")
        .select("id", { count: "exact", head: true })
        .eq("wedding_id", wedding.id);
      if (guestCountError) throw guestCountError;
      guestCount = count ?? 0;
    }

    if (alreadyLocked || guestCount >= 3) {
      shouldLockNameChange = true;
      if (groomChanged && groomNameChanges >= 1) {
        return fail(
          "Tên chú rể chỉ được thay đổi 1 lần sau khi đã có 3 link khách. Vui lòng liên hệ hỗ trợ.",
          409,
        );
      }
      if (brideChanged && brideNameChanges >= 1) {
        return fail(
          "Tên cô dâu chỉ được thay đổi 1 lần sau khi đã có 3 link khách. Vui lòng liên hệ hỗ trợ.",
          409,
        );
      }
    }
  }

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (shouldLockNameChange) {
    patch.groom_name_changes =
      groomNameChanges + (groomChanged ? 1 : 0);
    patch.bride_name_changes =
      brideNameChanges + (brideChanged ? 1 : 0);
    patch.names_locked_at = new Date().toISOString();
  }

  if (templateId !== undefined) {
    const meta = getTemplateMeta(templateId);
    const keepingAssignedTemplate = Boolean(meta && meta.id === wedding.template_id);
    if (!meta || meta.isPlaceholder || (meta.isPrivate && !keepingAssignedTemplate)) {
      return fail("Mẫu thiệp không tồn tại hoặc chưa mở sử dụng.");
    }
    const effectivePlan = getWeddingTrialState(wedding).effectivePlan;
    if (!keepingAssignedTemplate && !isTemplateAllowedForPlan(effectivePlan, meta.plan)) {
      return fail(getTemplateLockedMessage(effectivePlan, meta.plan), 403);
    }
    patch.template_id = meta.id;
  }

  // Kiểm tra các photoId đính kèm thực sự thuộc về thiệp hiện tại
  const referencedIds = [
    content.heroPhotoId,
    content.groomPhotoId,
    content.bridePhotoId,
  ].filter((val): val is string => Boolean(val));

  const client = db();
  if (referencedIds.length > 0) {
    const { data: ownedPhotos, error: photoError } = await client
      .from("photos")
      .select("id")
      .eq("wedding_id", wedding.id)
      .in("id", referencedIds);

    if (photoError) throw photoError;
    const validIds = new Set((ownedPhotos ?? []).map((p) => String(p.id)));
    if (referencedIds.some((photoId) => !validIds.has(photoId))) {
      return fail("Ảnh được chọn không tồn tại trong thiệp này.", 400);
    }
  }

  // Chống Cross-Tenant IDOR media: chuẩn hóa URL/pathname (chặn path traversal `..` & full-origin `/media/...`)
  const allowedMediaPrefixes = [`/media/weddings/${wedding.id}/`];
  if (wedding.parent_wedding_id) {
    allowedMediaPrefixes.push(`/media/weddings/${wedding.parent_wedding_id}/`);
  }
  const isOwnedMediaUrl = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return true;
    let parsed: URL;
    try {
      parsed = new URL(trimmed, "https://inviwedd.invalid");
    } catch {
      return false;
    }
    let decodedPath = parsed.pathname;
    try {
      decodedPath = decodeURIComponent(parsed.pathname);
    } catch {
      return false;
    }
    if (decodedPath.includes("..") || decodedPath.includes("\\")) {
      return false;
    }
    if (!decodedPath.startsWith("/media/")) {
      return parsed.origin !== "https://inviwedd.invalid" && parsed.protocol === "https:";
    }
    return allowedMediaPrefixes.some((prefix) => decodedPath.startsWith(prefix));
  };

  if (content.musicUrl && !isOwnedMediaUrl(content.musicUrl)) {
    return fail("Đường dẫn file nhạc không thuộc thiệp cưới này.", 403);
  }
  if (Array.isArray(content.story)) {
    for (const item of content.story) {
      if (item.imageUrl && !isOwnedMediaUrl(item.imageUrl)) {
        return fail("Đường dẫn ảnh kỷ niệm không thuộc thiệp cưới này.", 403);
      }
    }
  }

  // Kiểm tra quyền gói cước cho các trường nâng cao (cho phép nhạc riêng trong 5 ngày dùng thử)
  if (getWeddingTrialState(wedding).effectivePlan === "free") {
    const musicPresetSwitchedToCustom =
      content.musicPreset === "custom" && previousContent.musicPreset !== "custom";
    const musicUrlChanged =
      Boolean(content.musicUrl) && content.musicUrl !== previousContent.musicUrl;
    if (musicPresetSwitchedToCustom || musicUrlChanged) {
      return fail("Tải hoặc gắn nhạc nền tùy chỉnh chỉ dành cho gói Standard và gói Pro.", 403);
    }
  }

  if (wedding.plan !== "vip") {
    if (content.photoApprovalMode === "auto" || content.sharePinEnabled === true) {
      return fail("Tính năng Live Photo Wall & Cổng trợ lý mã PIN chỉ dành cho gói Pro.", 403);
    }
  }

  // Bảo toàn các trường do server quản lý (suspended fallback, photoModeration, sharePin cooldown)
  const rawPrevContent =
    wedding.content && typeof wedding.content === "object"
      ? (wedding.content as Record<string, unknown>)
      : {};
  const mergedContent: Record<string, unknown> = {
    ...content,
  };
  delete mergedContent.photoModeration;
  delete mergedContent.customTheme;
  delete mergedContent.suspended;
  delete mergedContent.sharePinFailCount;
  delete mergedContent.sharePinLockedUntil;

  if (previousContent.photoModeration) {
    mergedContent.photoModeration = previousContent.photoModeration;
  }
  if (previousContent.customTheme) {
    mergedContent.customTheme = previousContent.customTheme;
  }
  if (typeof rawPrevContent.suspended === "boolean") {
    mergedContent.suspended = rawPrevContent.suspended;
  }
  if (typeof rawPrevContent.sharePinFailCount === "number") {
    mergedContent.sharePinFailCount = rawPrevContent.sharePinFailCount;
  }
  if (typeof rawPrevContent.sharePinLockedUntil === "string") {
    mergedContent.sharePinLockedUntil = rawPrevContent.sharePinLockedUntil;
  }
  if (typeof rawPrevContent.trialReminder1dSentAt === "string") {
    mergedContent.trialReminder1dSentAt = rawPrevContent.trialReminder1dSentAt;
  }
  if (typeof rawPrevContent.trialExpiredEmailSentAt === "string") {
    mergedContent.trialExpiredEmailSentAt = rawPrevContent.trialExpiredEmailSentAt;
  }
  if (typeof rawPrevContent.trialReminder1dSentAt === "string") {
    mergedContent.trialReminder1dSentAt = rawPrevContent.trialReminder1dSentAt;
  }
  if (typeof rawPrevContent.trialExpiredEmailSentAt === "string") {
    mergedContent.trialExpiredEmailSentAt = rawPrevContent.trialExpiredEmailSentAt;
  }

  patch.content = mergedContent;

  const { data, error } = await client
    .from("weddings")
    .update(patch)
    .eq("id", wedding.id)
    .eq("owner_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (!data) return fail("Không tìm thấy thiệp cưới.", 404);

  // Storage Hygiene: Tự động dọn dẹp các ảnh bị xóa/thay thế (không xóa nếu thiệp khác dùng chung)
  const orphanedKeys = diffOrphanedStorageKeys(previousContent, content, wedding.id);
  if (orphanedKeys.length > 0) {
    const parentId = (wedding as WeddingRow & { parent_wedding_id?: string | null }).parent_wedding_id;
    void safeDeleteUnreferencedStorageKeys(orphanedKeys, {
      excludeWeddingId: wedding.id,
      linkedWeddingIds: parentId ? [parentId] : undefined,
    }).catch((cleanupErr) => {
      console.warn("[Storage Hygiene] Lỗi dọn dẹp ảnh mồ côi:", cleanupErr);
    });
  }

  return json(toWedding(data as WeddingRow));
});

