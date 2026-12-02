import { authRoute, fail, json, UUID_RE } from "@/lib/server/http";
import type { PhotoRow } from "@/lib/server/mappers";
import { safeDeleteUnreferencedStorageKeys } from "@/lib/server/storage-cleanup";
import { db } from "@/lib/server/supabase";
import { getOwnedWedding } from "@/lib/server/weddings";
import { normalizeWeddingContent } from "@/lib/wedding-data";

type Ctx = { params: Promise<{ id: string; photoId: string }> };

export const DELETE = authRoute<Ctx>(async (_req, user, { params }) => {
  const { id, photoId } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);
  if (!UUID_RE.test(photoId)) return fail("Không tìm thấy ảnh.", 404);

  const client = db();
  const { data: photoRow, error: deleteError } = await client
    .from("photos")
    .delete()
    .eq("id", photoId)
    .eq("wedding_id", wedding.id)
    .select("*")
    .maybeSingle();

  if (deleteError) throw deleteError;
  if (!photoRow) return fail("Không tìm thấy ảnh.", 404);

  const deletedPhoto = photoRow as PhotoRow;
  const keysToClean: string[] = [deletedPhoto.storage_key];

  if (deletedPhoto.kind === "banner") {
    const { data: ogRows } = await client
      .from("photos")
      .delete()
      .eq("wedding_id", wedding.id)
      .eq("kind", "og")
      .select("storage_key");

    if (ogRows && ogRows.length > 0) {
      for (const row of ogRows) {
        if (row.storage_key) keysToClean.push(String(row.storage_key));
      }
    }
  }

  await safeDeleteUnreferencedStorageKeys(keysToClean);

  const currentContent = normalizeWeddingContent(wedding.content);
  const nextModeration = { ...(currentContent.photoModeration || {}) };
  const moderationChanged = Boolean(nextModeration[photoId]);
  if (moderationChanged) {
    delete nextModeration[photoId];
  }

  const nextContent = {
    ...currentContent,
    heroPhotoId:
      currentContent.heroPhotoId === photoId ? null : currentContent.heroPhotoId,
    groomPhotoId:
      currentContent.groomPhotoId === photoId ? null : currentContent.groomPhotoId,
    bridePhotoId:
      currentContent.bridePhotoId === photoId ? null : currentContent.bridePhotoId,
    ...(moderationChanged ? { photoModeration: nextModeration } : {}),
  };

  if (
    moderationChanged ||
    nextContent.heroPhotoId !== currentContent.heroPhotoId ||
    nextContent.groomPhotoId !== currentContent.groomPhotoId ||
    nextContent.bridePhotoId !== currentContent.bridePhotoId
  ) {
    const rawPrevContent =
      wedding.content && typeof wedding.content === "object"
        ? (wedding.content as Record<string, unknown>)
        : {};
    const mergedContent: Record<string, unknown> = {
      ...nextContent,
      ...(typeof rawPrevContent.suspended === "boolean"
        ? { suspended: rawPrevContent.suspended }
        : {}),
      ...(typeof rawPrevContent.sharePinFailCount === "number"
        ? { sharePinFailCount: rawPrevContent.sharePinFailCount }
        : {}),
      ...(typeof rawPrevContent.sharePinLockedUntil === "string"
        ? { sharePinLockedUntil: rawPrevContent.sharePinLockedUntil }
        : {}),
      ...(typeof rawPrevContent.trialReminder1dSentAt === "string"
        ? { trialReminder1dSentAt: rawPrevContent.trialReminder1dSentAt }
        : {}),
      ...(typeof rawPrevContent.trialExpiredEmailSentAt === "string"
        ? { trialExpiredEmailSentAt: rawPrevContent.trialExpiredEmailSentAt }
        : {}),
    };

    const { error: updateError } = await client
      .from("weddings")
      .update({
        content: mergedContent,
        updated_at: new Date().toISOString(),
      })
      .eq("id", wedding.id)
      .eq("owner_id", user.id);

    if (updateError) throw updateError;
  }

  return json({ ok: true, content: nextContent });
});

