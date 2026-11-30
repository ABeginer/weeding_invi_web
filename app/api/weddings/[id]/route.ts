import { getTemplateLockedMessage, isTemplateAllowedForPlan } from "@/config/plans";
import { generateLedToken } from "@/lib/led-token";
import { authRoute, fail, json, readBody, text } from "@/lib/server/http";
import { getWeddingDesignerTemplateInfo, getPinnedDesignerTemplate } from "@/lib/server/designer";
import { toWedding, type WeddingRow } from "@/lib/server/mappers";
import { buildTrialExpirationIso, getWeddingTrialState } from "@/lib/server/trial";
import {
  collectMediaUrlsFromContent,
  extractStoragePath,
  safeDeleteUnreferencedStorageKeys,
} from "@/lib/server/storage-cleanup";
import { db } from "@/lib/server/supabase";
import {
  getOwnedWedding,
  listWeddingEvents,
  listWeddingPhotos,
} from "@/lib/server/weddings";
import { normalizeWeddingContent } from "@/lib/wedding-data";
import { validateWeddingSlug } from "@/lib/wedding-slug";
import { getTemplateMeta } from "@/templates/registry";

type Ctx = { params: Promise<{ id: string }> };

const TEMPLATE_ID_RE = /^[a-z0-9-]{2,40}$/;

export const GET = authRoute<Ctx>(async (_req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id, user.email);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const [events, photos, designerTemplate, ledToken, childResult, designer] = await Promise.all([
    listWeddingEvents(wedding.id),
    listWeddingPhotos(wedding.id),
    getWeddingDesignerTemplateInfo(wedding),
    generateLedToken(wedding.slug),
    db()
      .from("weddings")
      .select("id, slug, plan")
      .eq("parent_wedding_id", wedding.id)
      .maybeSingle(),
    getPinnedDesignerTemplate({
      designerTemplateId: wedding.designer_template_id,
      designerTemplateVersion: wedding.designer_template_version,
    }),
  ]);

  const childWedding =
    !childResult.error && childResult.data
      ? {
          id: String(childResult.data.id),
          slug: String(childResult.data.slug),
          plan: childResult.data.plan as "free" | "pro" | "vip",
        }
      : null;

  return json({
    ...toWedding(wedding),
    events,
    photos,
    childWedding,
    designerTemplate,
    designerCanvas: designer?.canvas ?? null,
    ledToken,
  });
});

export const PATCH = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const body = await readBody(req);
  if (!body) return fail("Dữ liệu cập nhật không hợp lệ.");

  const patch: Record<string, unknown> = {};

  if (body.templateId !== undefined) {
    const templateId = text(body.templateId, 40);
    if (!templateId || !TEMPLATE_ID_RE.test(templateId)) {
      return fail("Mẫu thiệp không hợp lệ.");
    }
    const meta = getTemplateMeta(templateId);
    if (!meta || meta.isPlaceholder) {
      return fail("Mẫu thiệp này chưa sẵn sàng hoặc không tồn tại.");
    }
    const trialState = getWeddingTrialState(wedding);
    if (
      wedding.plan === "free" &&
      !wedding.trial_plan &&
      meta.plan === "pro"
    ) {
      patch.trial_plan = "pro";
      patch.trial_expires_at = buildTrialExpirationIso();
    } else if (!isTemplateAllowedForPlan(trialState.effectivePlan, meta.plan)) {
      return fail(getTemplateLockedMessage(trialState.effectivePlan, meta.plan), 403);
    }
    patch.template_id = meta.id;
  }

  if (body.slug !== undefined) {
    const slugCheck = validateWeddingSlug(String(body.slug ?? ""));
    if (!slugCheck.valid) {
      return fail(slugCheck.error ?? "Đường dẫn thiệp không hợp lệ.", 400);
    }
    if (slugCheck.slug !== wedding.slug) {
      patch.slug = slugCheck.slug;
    }
  }

  if (body.content !== undefined) {
    return fail(
      "Vui lòng cập nhật nội dung thiệp qua endpoint /api/weddings/[id]/content.",
      400,
    );
  }

  if (Object.keys(patch).length === 0) {
    return fail("Không có dữ liệu cần cập nhật.");
  }

  patch.updated_at = new Date().toISOString();

  const client = db();
  let { data, error } = await client
    .from("weddings")
    .update(patch)
    .eq("id", wedding.id)
    .eq("owner_id", user.id)
    .select("*")
    .maybeSingle();

  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      /\btrial_plan\b|\btrial_expires_at\b/i.test(error.message ?? ""))
  ) {
    delete patch.trial_plan;
    delete patch.trial_expires_at;
    const retry = await client
      .from("weddings")
      .update(patch)
      .eq("id", wedding.id)
      .eq("owner_id", user.id)
      .select("*")
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (error.code === "23505") {
      return fail("Đường dẫn thiệp này đã có người dùng. Vui lòng chọn tên khác.", 409);
    }
    throw error;
  }
  if (!data) return fail("Không tìm thấy thiệp cưới.", 404);

  const ledToken = await generateLedToken((data as WeddingRow).slug);
  return json({
    ...toWedding(data as WeddingRow),
    ledToken,
  });
});

export const DELETE = authRoute<Ctx>(async (_req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const client = db();
  const [{ data: photoRows }, { data: childRows }] = await Promise.all([
    client.from("photos").select("storage_key").eq("wedding_id", wedding.id),
    client.from("weddings").select("id").eq("parent_wedding_id", wedding.id),
  ]);

  const linkedWeddingIds: string[] = [];
  const parentId = (wedding as WeddingRow & { parent_wedding_id?: string | null }).parent_wedding_id;
  if (parentId) linkedWeddingIds.push(parentId);
  for (const child of childRows ?? []) {
    if (child.id) linkedWeddingIds.push(String(child.id));
  }

  // Xóa bản ghi wedding trước (cascade xóa `photos` của thiệp này), sau đó mới
  // dọn R2 cho những key không còn thiệp cha/con nào khác tham chiếu.
  const { error } = await client
    .from("weddings")
    .delete()
    .eq("id", wedding.id)
    .eq("owner_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return fail("Đường dẫn thiệp này đã có người dùng. Vui lòng chọn tên khác.", 409);
    }
    throw error;
  }

  const candidateKeys: string[] = [];
  for (const row of photoRows ?? []) {
    if (row.storage_key) candidateKeys.push(String(row.storage_key));
  }
  const mediaUrls = collectMediaUrlsFromContent(normalizeWeddingContent(wedding.content));
  for (const url of mediaUrls) {
    const key = extractStoragePath(url);
    if (key) candidateKeys.push(key);
  }

  if (candidateKeys.length > 0) {
    await safeDeleteUnreferencedStorageKeys(candidateKeys, {
      excludeWeddingId: wedding.id,
      linkedWeddingIds: linkedWeddingIds.length > 0 ? linkedWeddingIds : undefined,
    }).catch(() => undefined);
  }

  return json({ ok: true });
});
