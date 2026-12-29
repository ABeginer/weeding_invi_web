import { getGuestLimitMessage, getPlanLimits } from "@/config/plans";
import { db } from "@/lib/server/supabase";
import { fail, json, readBody, route, SLUG_RE, text } from "@/lib/server/http";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { verifyTurnstileToken } from "@/lib/server/turnstile";
import { isWeddingSuspendedRow } from "@/lib/server/weddings";
import {
  getWeddingTrialState,
  TRIAL_GUEST_LIMIT_MESSAGE,
  TRIAL_MAX_GUESTS,
} from "@/lib/server/trial";
import { scheduleRsvpNotification } from "@/lib/server/rsvp-notify";
import { normalizeAuthorKey, saveWishOnce } from "@/lib/server/wishes";
import { parseDiet, parsePlusOnes, sanitizeSongRequest } from "@/lib/rsvp-input";
import type { WeddingPlan } from "@/lib/types";
import { validateWeddingSlug } from "@/lib/wedding-slug";

const GUEST_SELECT = "id, slug, wedding_id, name";

function hasColumnIssue(error: unknown, columns: string[]): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; message?: unknown };
  const code = typeof err.code === "string" ? err.code : "";
  const message = typeof err.message === "string" ? err.message : "";
  if (code === "42703" || code === "PGRST204") return true;
  return columns.some((column) => new RegExp(`\\b${column}\\b`, "i").test(message));
}

function isMissingV4GuestColumns(error: unknown): boolean {
  return hasColumnIssue(error, ["plus_ones", "diet"]);
}

function isMissingGuestPreferenceColumns(error: unknown): boolean {
  return hasColumnIssue(error, ["song_request", "ride_needed"]);
}

export const POST = route(async (req: Request) => {
  // Chặn burst trước khi gọi Turnstile để không đốt quota và tránh spam DB.
  const limited = rateLimit(req, "rsvp", 10, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const body = await readBody(req);

  // Honeypot anti-spam check (website hoặc website_url)
  if (
    (typeof body?.website === "string" && body.website.trim() !== "") ||
    (typeof body?.website_url === "string" && body.website_url.trim() !== "")
  ) {
    return json({ ok: true, success: true });
  }

  // Timing check: Chặn spam submit dưới 1200ms từ lúc mở form
  const formLoadedAt = typeof body?.formLoadedAt === "number" ? body.formLoadedAt : null;
  if (formLoadedAt && Date.now() - formLoadedAt < 1200) {
    return json({ ok: true, success: true });
  }

  const captcha = await verifyTurnstileToken(req, body?.turnstileToken, {
    expectedAction: "rsvp-wish",
  });
  if (!captcha.ok) {
    return fail(
      captcha.error ?? "Xác thực chống spam không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
      400,
    );
  }

  const rawSlug =
    typeof body?.slug === "string" && body.slug.trim() !== "" ? body.slug.trim() : null;
  const status = body?.status;

  if (status !== "accepted" && status !== "declined") {
    return fail("Lựa chọn không hợp lệ.");
  }

  const plusOnesResult = parsePlusOnes(body?.plusOnes);
  if (!plusOnesResult.ok) {
    return fail(plusOnesResult.error);
  }

  const dietResult = parseDiet(body?.diet);
  if (!dietResult.ok) {
    return fail(dietResult.error);
  }

  const resolvedPlusOnes = status === "accepted" ? plusOnesResult.value : 0;
  const resolvedDiet = status === "accepted" ? dietResult.value : null;
  const songRequest = status === "accepted" ? sanitizeSongRequest(body?.songRequest) : null;
  const rideNeeded = status === "accepted" && body?.rideNeeded === true;
  const wishMessage = text(body?.wish, 500);
  const authorKeyInput = normalizeAuthorKey(body?.authorKey);
  const respondedAt = new Date().toISOString();

  const client = db();

  // ---- Cập nhật theo link khách cá nhân ----
  if (rawSlug) {
    if (!SLUG_RE.test(rawSlug)) return fail("Link không hợp lệ.", 404);

    const { data: guestLookup, error: guestLookupError } = await client
      .from("guests")
      .select("id, wedding_id")
      .eq("slug", rawSlug)
      .maybeSingle();

    if (guestLookupError) throw guestLookupError;
    if (!guestLookup) return fail("Link không hợp lệ.", 404);

    // Gộp kiểm tra suspended + ẩn mục RSVP + thiệp phụ + trial + owner_id trong 1 truy vấn duy nhất
    let { data: guestWeddingRow, error: guestWeddingErr } = await client
      .from("weddings")
      .select("owner_id, slug, plan, parent_wedding_id, trial_plan, trial_expires_at, public_view_count, suspended, content")
      .eq("id", guestLookup.wedding_id)
      .maybeSingle();

    if (
      guestWeddingErr &&
      (guestWeddingErr.code === "42703" ||
        guestWeddingErr.code === "PGRST204" ||
        /\btrial_plan\b|\btrial_expires_at\b|\bpublic_view_count\b|\bparent_wedding_id\b|\bsuspended\b/i.test(
          guestWeddingErr.message ?? "",
        ))
    ) {
      const fallback = await client
        .from("weddings")
        .select("owner_id, slug, plan, content")
        .eq("id", guestLookup.wedding_id)
        .maybeSingle();
      guestWeddingRow = fallback.data as typeof guestWeddingRow;
      guestWeddingErr = fallback.error;
    }
    if (guestWeddingErr) throw guestWeddingErr;
    if (!guestWeddingRow) return fail("Link không hợp lệ.", 404);

    const guestWeddingRecord = guestWeddingRow as Record<string, unknown>;
    if (isWeddingSuspendedRow(guestWeddingRecord)) {
      return fail("Thiệp cưới này đang tạm khoá.", 403);
    }
    const guestWeddingContent =
      guestWeddingRecord.content && typeof guestWeddingRecord.content === "object"
        ? (guestWeddingRecord.content as Record<string, unknown>)
        : {};
    const guestHiddenSections = Array.isArray(guestWeddingContent.hiddenSections)
      ? (guestWeddingContent.hiddenSections as string[])
      : [];
    if (guestHiddenSections.includes("rsvp")) {
      return fail("Thiệp cưới này đã tắt mục xác nhận tham dự.", 403);
    }
    if (guestWeddingRecord.parent_wedding_id && guestWeddingRecord.plan === "free") {
      return fail("Thiệp phụ chưa được kích hoạt thanh toán.", 403);
    }
    const guestTrialState = getWeddingTrialState({
      plan: typeof guestWeddingRecord.plan === "string" ? guestWeddingRecord.plan : "free",
      trial_plan: typeof guestWeddingRecord.trial_plan === "string" ? guestWeddingRecord.trial_plan : null,
      trial_expires_at:
        typeof guestWeddingRecord.trial_expires_at === "string"
          ? guestWeddingRecord.trial_expires_at
          : null,
      public_view_count:
        typeof guestWeddingRecord.public_view_count === "number"
          ? guestWeddingRecord.public_view_count
          : 0,
    });
    if (guestTrialState.isLocked) {
      return fail("Thiệp dùng thử đã hết hạn hoặc đạt giới hạn lượt xem.", 403);
    }

    const fullUpdate = {
      status,
      plus_ones: resolvedPlusOnes,
      diet: resolvedDiet,
      song_request: songRequest,
      ride_needed: rideNeeded,
      responded_at: respondedAt,
    };
    const v4Update = {
      status,
      plus_ones: resolvedPlusOnes,
      diet: resolvedDiet,
      responded_at: respondedAt,
    };
    const baseUpdate = { status, responded_at: respondedAt };

    let res = await client
      .from("guests")
      .update(fullUpdate)
      .eq("slug", rawSlug)
      .select(GUEST_SELECT)
      .maybeSingle();

    if (res.error && isMissingGuestPreferenceColumns(res.error)) {
      res = await client
        .from("guests")
        .update(v4Update)
        .eq("slug", rawSlug)
        .select(GUEST_SELECT)
        .maybeSingle();
    }

    if (
      res.error &&
      isMissingV4GuestColumns(res.error) &&
      resolvedPlusOnes === 0 &&
      resolvedDiet === null
    ) {
      res = await client
        .from("guests")
        .update(baseUpdate)
        .eq("slug", rawSlug)
        .select(GUEST_SELECT)
        .maybeSingle();
    }

    if (res.error) throw res.error;
    if (!res.data) return fail("Link không hợp lệ.", 404);

    const data = res.data;
    let wishSaved = false;
    if (wishMessage) {
      const saved = await saveWishOnce(client, {
        weddingId: data.wedding_id,
        guestId: data.id,
        authorKey: `guest:${data.id}`,
        name: data.name,
        message: wishMessage,
        autoApprove: guestWeddingContent.wishApprovalMode === "auto",
      }).catch(() => null);
      wishSaved = saved?.saved === true;
    }

    scheduleRsvpNotification({
      weddingId: data.wedding_id,
      guestName: data.name,
      status,
      plusOnes: resolvedPlusOnes,
      wishMessage,
      prefetchedOwnerId:
        typeof guestWeddingRecord.owner_id === "string"
          ? guestWeddingRecord.owner_id
          : null,
      prefetchedNotifyEnabled: guestWeddingContent.notifyRsvpEmail === true,
      prefetchedNotifyEmailTo:
        typeof guestWeddingContent.notifyRsvpEmailTo === "string"
          ? guestWeddingContent.notifyRsvpEmailTo
          : null,
      prefetchedWeddingSlug:
        typeof guestWeddingRecord.slug === "string" ? guestWeddingRecord.slug : null,
      prefetchedSharePinEnabled: guestWeddingContent.sharePinEnabled === true,
    });

    return json({ ok: true, slug: data.slug, wishSaved });
  }

  // ---- Khách tự xác nhận từ thiệp chung ----
  const weddingSlugCheck = validateWeddingSlug(body?.weddingSlug);
  if (!weddingSlugCheck.valid) {
    return fail("Thiếu thông tin thiệp mời.");
  }

  const { data: weddingRow, error: weddingError } = await client
    .from("weddings")
    .select("id, owner_id, plan, suspended, content, trial_plan, trial_expires_at, public_view_count, parent_wedding_id")
    .eq("slug", weddingSlugCheck.slug)
    .maybeSingle();

  if (weddingError) throw weddingError;
  if (!weddingRow) return fail("Không tìm thấy thiệp cưới.", 404);
  if (isWeddingSuspendedRow(weddingRow)) {
    return fail("Thiệp cưới này đang tạm khoá.", 403);
  }

  const weddingContent = (weddingRow.content ?? {}) as Record<string, unknown>;
  const hiddenSections = Array.isArray(weddingContent.hiddenSections)
    ? (weddingContent.hiddenSections as string[])
    : [];
  if (hiddenSections.includes("rsvp")) {
    return fail("Chủ thiệp đã tắt tính năng xác nhận tham dự.", 403);
  }
  if (weddingContent.allowPublicRsvp !== true) {
    return fail("Chủ thiệp chưa bật tính năng xác nhận tham dự trên link chung.", 403);
  }

  const plan = ((weddingRow.plan as WeddingPlan | null) ?? "free") satisfies WeddingPlan;
  if (weddingRow.parent_wedding_id && plan === "free") {
    return fail("Thiệp cưới này chưa được kích hoạt.", 403);
  }

  const trialState = getWeddingTrialState(weddingRow);
  if (trialState.isLocked) {
    return fail("Thiệp cưới này đã hết thời gian dùng thử.", 403);
  }
  if (plan === "free" && !trialState.isTrial) {
    return fail("Link thiệp chung chỉ hỗ trợ từ gói Standard trở lên.", 403);
  }

  const maxGuests = trialState.isTrial
    ? TRIAL_MAX_GUESTS
    : getPlanLimits(plan).guests;
  if (maxGuests !== null) {
    const { count, error: countError } = await client
      .from("guests")
      .select("id", { count: "exact", head: true })
      .eq("wedding_id", weddingRow.id);

    if (countError) throw countError;
    if ((count ?? 0) >= maxGuests) {
      return fail(
        trialState.isTrial ? TRIAL_GUEST_LIMIT_MESSAGE : getGuestLimitMessage(plan),
        403,
      );
    }
  }

  const name = text(body?.name, 100);
  if (!name) return fail("Vui lòng nhập tên của bạn (tối đa 100 ký tự).");

  const fullInsert = {
    wedding_id: weddingRow.id,
    name,
    status,
    plus_ones: resolvedPlusOnes,
    diet: resolvedDiet,
    song_request: songRequest,
    ride_needed: rideNeeded,
    responded_at: respondedAt,
  };
  const v4Insert = {
    wedding_id: weddingRow.id,
    name,
    status,
    plus_ones: resolvedPlusOnes,
    diet: resolvedDiet,
    responded_at: respondedAt,
  };
  const baseInsert = {
    wedding_id: weddingRow.id,
    name,
    status,
    responded_at: respondedAt,
  };

  let res = await client.from("guests").insert(fullInsert).select("id, slug").single();

  if (res.error && isMissingGuestPreferenceColumns(res.error)) {
    res = await client.from("guests").insert(v4Insert).select("id, slug").single();
  }

  if (
    res.error &&
    isMissingV4GuestColumns(res.error) &&
    resolvedPlusOnes === 0 &&
    resolvedDiet === null
  ) {
    res = await client.from("guests").insert(baseInsert).select("id, slug").single();
  }

  if (res.error) {
    if (res.error.code === "P0001") {
      return fail(
        trialState.isTrial ? TRIAL_GUEST_LIMIT_MESSAGE : getGuestLimitMessage(plan),
        403,
      );
    }
    throw res.error;
  }
  if (!res.data) return fail("Không thể lưu xác nhận tham dự.", 500);

  const data = res.data;
  let wishSaved = false;
  if (wishMessage) {
    const saved = await saveWishOnce(client, {
      weddingId: weddingRow.id,
      guestId: data.id,
      authorKey: authorKeyInput ?? `guest:${data.id}`,
      name,
      message: wishMessage,
      autoApprove: weddingContent.wishApprovalMode === "auto",
    }).catch(() => null);
    wishSaved = saved?.saved === true;
  }

  scheduleRsvpNotification({
    weddingId: weddingRow.id,
    guestName: name,
    status,
    plusOnes: resolvedPlusOnes,
    wishMessage,
    prefetchedOwnerId: String(weddingRow.owner_id ?? ""),
    prefetchedNotifyEnabled: weddingContent.notifyRsvpEmail === true,
    prefetchedNotifyEmailTo:
      typeof weddingContent.notifyRsvpEmailTo === "string"
        ? weddingContent.notifyRsvpEmailTo
        : null,
    prefetchedWeddingSlug: weddingSlugCheck.slug,
    prefetchedSharePinEnabled: weddingContent.sharePinEnabled === true,
  });

  return json({ ok: true, slug: data.slug, wishSaved }, 201);
});
