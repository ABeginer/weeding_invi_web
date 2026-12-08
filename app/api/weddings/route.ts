import {
  getPlanLimits,
  getTemplateLockedMessage,
  getWeddingLimitMessage,
  isTemplateAllowedForPlan,
} from "@/config/plans";
import { authRoute, fail, json, readBody, text } from "@/lib/server/http";
import { toWedding, type WeddingRow } from "@/lib/server/mappers";
import { db } from "@/lib/server/supabase";
import { buildTrialExpirationIso } from "@/lib/server/trial";
import { ensureUserRecord, listCollaboratorWeddingIds } from "@/lib/server/weddings";
import { createDefaultWeddingContent } from "@/lib/wedding-data";
import { validateWeddingSlug } from "@/lib/wedding-slug";
import {
  toIsoPlus07,
  weddingContentInputSchema,
  type WeddingContent,
} from "@/lib/wedding-types";
import { getTemplateMeta } from "@/templates/registry";

const TEMPLATE_ID_RE = /^[a-z0-9-]{2,40}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeInitialContent(
  rawContent: unknown,
): { ok: true; content: WeddingContent } | { ok: false; error: string } {
  const defaults = createDefaultWeddingContent();
  if (rawContent === undefined) {
    return { ok: true, content: defaults };
  }
  if (!isRecord(rawContent)) {
    return { ok: false, error: "Nội dung thiệp khởi tạo không hợp lệ." };
  }

  const rawCouple = isRecord(rawContent.couple) ? rawContent.couple : {};
  const rawDate = typeof rawContent.date === "string" ? rawContent.date : defaults.date;
  const isoDate = toIsoPlus07(rawDate) || rawDate;

  const candidate = {
    couple: {
      groomName:
        typeof rawCouple.groomName === "string"
          ? rawCouple.groomName
          : defaults.couple.groomName,
      brideName:
        typeof rawCouple.brideName === "string"
          ? rawCouple.brideName
          : defaults.couple.brideName,
      groomFullName:
        typeof rawCouple.groomFullName === "string"
          ? rawCouple.groomFullName
          : defaults.couple.groomFullName,
      brideFullName:
        typeof rawCouple.brideFullName === "string"
          ? rawCouple.brideFullName
          : defaults.couple.brideFullName,
      groomParents:
        typeof rawCouple.groomParents === "string"
          ? rawCouple.groomParents
          : defaults.couple.groomParents,
      brideParents:
        typeof rawCouple.brideParents === "string"
          ? rawCouple.brideParents
          : defaults.couple.brideParents,
    },
    date: isoDate,
    quote:
      typeof rawContent.quote === "string" ? rawContent.quote : defaults.quote,
    heroPhotoId: null,
    groomPhotoId: null,
    bridePhotoId: null,
    gift: isRecord(rawContent.gift) ? rawContent.gift : defaults.gift,
  };

  const parsed = weddingContentInputSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Nội dung thiệp không hợp lệ.",
    };
  }

  return { ok: true, content: parsed.data };
}

export const GET = authRoute(async (_req, user) => {
  const client = db();
  const ownerIds =
    user.linkedOwnerIds && user.linkedOwnerIds.length > 0
      ? user.linkedOwnerIds
      : [user.id];
  const [ownedRes, sharedIds] = await Promise.all([
    client
      .from("weddings")
      .select("*")
      .in("owner_id", ownerIds)
      .order("created_at", { ascending: false }),
    listCollaboratorWeddingIds(user.email, user.emailVerified),
  ]);

  if (ownedRes.error) throw ownedRes.error;
  const ownedRows = (ownedRes.data ?? []) as WeddingRow[];
  const ownedIds = new Set(ownedRows.map((w) => w.id));
  const extraIds = sharedIds.filter((id) => !ownedIds.has(id));

  if (extraIds.length > 0) {
    const { data: sharedRows, error: sharedError } = await client
      .from("weddings")
      .select("*")
      .in("id", extraIds)
      .order("created_at", { ascending: false });
    if (sharedError) throw sharedError;
    const redactedShared = ((sharedRows ?? []) as WeddingRow[]).map((row) => {
      const mapped = toWedding(row);
      return {
        ...mapped,
        content: { ...mapped.content, sharePin: undefined },
      };
    });
    return json([...ownedRows.map(toWedding), ...redactedShared]);
  }

  return json(ownedRows.map(toWedding));
});

export const POST = authRoute(async (req, user) => {
  const body = await readBody(req);
  const slugCheck = validateWeddingSlug(body?.slug);
  if (!slugCheck.valid) {
    return fail(slugCheck.error ?? "Đường dẫn thiệp không hợp lệ.");
  }

  let templateId = "vuon-o-liu";
  let startStandardTrial = false;
  if (body?.templateId !== undefined) {
    const parsed = text(body.templateId, 40);
    if (!parsed || !TEMPLATE_ID_RE.test(parsed)) {
      return fail("Mẫu thiệp không hợp lệ.");
    }
    const meta = getTemplateMeta(parsed);
    if (!meta || meta.isPlaceholder || meta.isPrivate) {
      return fail("Mẫu thiệp này chưa sẵn sàng hoặc không tồn tại.");
    }
    if (meta.plan === "pro") {
      // Cho phép tạo thẳng mẫu Standard với chế độ dùng thử 5 ngày (tối đa 10 khách, 50 lượt xem link chung)
      startStandardTrial = true;
    } else if (!isTemplateAllowedForPlan("free", meta.plan)) {
      return fail(getTemplateLockedMessage("free", meta.plan), 403);
    }
    templateId = meta.id;
  }

  const contentResult = mergeInitialContent(body?.content);
  if (!contentResult.ok) {
    return fail(contentResult.error);
  }

  const client = db();
  const ownerIds =
    user.linkedOwnerIds && user.linkedOwnerIds.length > 0
      ? user.linkedOwnerIds
      : [user.id];
  const [, { data: existing, error: countError }, userTrialRes] = await Promise.all([
    ensureUserRecord(user),
    client.from("weddings").select("id, plan, trial_plan").in("owner_id", ownerIds),
    client
      .from("users")
      .select("standard_trial_used_at")
      .in("id", ownerIds),
  ]);

  if (countError) throw countError;

  const weddingsList = existing ?? [];
  const freeMaxWeddings = getPlanLimits("free").weddings ?? 1;
  const freeWeddingsCount = weddingsList.filter((w) => w.plan === "free").length;
  const hasPaidPlan = weddingsList.some((w) => w.plan === "pro" || w.plan === "vip");
  const maxAllowedUnpaidFree = hasPaidPlan ? Math.max(2, freeMaxWeddings) : freeMaxWeddings;
  if (freeWeddingsCount >= maxAllowedUnpaidFree) {
    return fail(
      hasPaidPlan
        ? `Mỗi tài khoản chỉ được giữ tối đa ${maxAllowedUnpaidFree} thiệp đang ở gói Miễn phí chưa nâng cấp. Vui lòng nâng cấp hoặc xóa bớt thiệp Miễn phí cũ.`
        : getWeddingLimitMessage("free"),
      403,
    );
  }

  // Mỗi tài khoản chỉ được kích hoạt bản dùng thử Standard 5 ngày tối đa 1 lần (chống xóa thiệp tạo lại để reset 5 ngày)
  if (startStandardTrial) {
    const trialUserRows = Array.isArray(userTrialRes.data) ? userTrialRes.data : [];
    const alreadyUsedTrialOnUser = Boolean(
      !userTrialRes.error &&
        trialUserRows.some(
          (row) =>
            typeof (row as { standard_trial_used_at?: unknown }).standard_trial_used_at === "string" &&
            Boolean((row as { standard_trial_used_at?: string }).standard_trial_used_at),
        ),
    );
    const alreadyHasTrialWedding = weddingsList.some(
      (w) => (w as { trial_plan?: string | null }).trial_plan === "pro",
    );
    if (alreadyUsedTrialOnUser || alreadyHasTrialWedding) {
      return fail(
        "Tài khoản của bạn đã sử dụng lượt dùng thử 5 ngày gói Standard. Vui lòng chọn mẫu Miễn phí hoặc nâng cấp gói Standard để tiếp tục.",
        403,
      );
    }
  }

  const insertPayload: Record<string, unknown> = {
    owner_id: user.id,
    slug: slugCheck.slug,
    template_id: templateId,
    plan: "free",
    content: contentResult.content,
    ...(startStandardTrial
      ? {
          trial_plan: "pro",
          trial_expires_at: buildTrialExpirationIso(),
        }
      : {}),
  };

  let { data, error } = await client
    .from("weddings")
    .insert(insertPayload)
    .select("*")
    .single();

  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      /\btrial_plan\b|\btrial_expires_at\b/i.test(error.message ?? ""))
  ) {
    delete insertPayload.trial_plan;
    delete insertPayload.trial_expires_at;
    const retry = await client
      .from("weddings")
      .insert(insertPayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (error.code === "23505") {
      return fail("Đường dẫn thiệp này đã được sử dụng, vui lòng chọn tên khác.", 409);
    }
    throw error;
  }

  if (startStandardTrial && data) {
    // Ghi nhận tài khoản đã dùng lượt dùng thử Standard (phải await vì PostgrestBuilder là lazy PromiseLike)
    try {
      await client
        .from("users")
        .update({ standard_trial_used_at: new Date().toISOString() })
        .eq("id", user.id)
        .is("standard_trial_used_at", null);
    } catch {
      // Bỏ qua nếu DB chưa chạy migration thêm cột standard_trial_used_at
    }
  }

  return json(toWedding(data as WeddingRow), 201);
});
