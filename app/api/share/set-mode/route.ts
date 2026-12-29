import { getUser } from "@/lib/server/auth";
import { fail, json, readBody, route } from "@/lib/server/http";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { db } from "@/lib/server/supabase";
import { isWeddingSuspendedRow } from "@/lib/server/weddings";
import { canUseFeature } from "@/lib/plans";
import { readShareCookieFromRequest, verifyShareCookieValue } from "@/lib/share-pin";
import { normalizeWeddingContent, resolveShareFeatures } from "@/lib/wedding-data";
import { validateWeddingSlug } from "@/lib/wedding-slug";

export const POST = route(async (req: Request) => {
  const limited = rateLimit(req, "share-set-mode", 30, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const body = await readBody(req);
  if (!body) return fail("Dữ liệu không hợp lệ.");

  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const mode = body.mode;

  const slugCheck = validateWeddingSlug(slug);
  if (!slugCheck.valid) {
    return fail("Đường dẫn thiệp cưới không hợp lệ.", 400);
  }

  if (mode !== "manual" && mode !== "auto") {
    return fail("Chế độ duyệt không hợp lệ.", 400);
  }

  const client = db();
  const { data: wedding, error } = await client
    .from("weddings")
    .select("id, slug, owner_id, plan, content, suspended")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  if (!wedding || isWeddingSuspendedRow(wedding)) {
    return fail("Không tìm thấy thiệp cưới.", 404);
  }

  if (wedding.plan !== "vip") {
    return fail("Tính năng chỉ dành cho gói Pro.", 403);
  }

  const rawPrevContent =
    wedding.content && typeof wedding.content === "object"
      ? (wedding.content as Record<string, unknown>)
      : {};
  const content = normalizeWeddingContent(wedding.content);

  // Kiểm tra quyền: Cookie mã PIN hợp lệ (khi đang bật và khớp PIN hiện tại) HOẶC chủ sở hữu đã đăng nhập Auth0
  let isAuthorized = false;
  let isOwner = false;

  const shareCookie = readShareCookieFromRequest(req, slug);

  if (
    shareCookie &&
    content.sharePinEnabled === true &&
    content.sharePin &&
    (await verifyShareCookieValue(slug, shareCookie, content.sharePin))
  ) {
    isAuthorized = true;
  } else {
    const user = await getUser(req);
    if (user && user.id === wedding.owner_id) {
      isAuthorized = true;
      isOwner = true;
    }
  }

  if (!isAuthorized) {
    return fail("Bạn không có quyền thực hiện thao tác này.", 401);
  }

  if (!isOwner && !resolveShareFeatures(content.shareFeatures).photoWall) {
    return fail("Chủ tiệc đã tắt tính năng duyệt ảnh Photo Wall cho trợ lý.", 403);
  }

  if (mode === "auto" && !canUseFeature(wedding.plan, "livePhotoWall")) {
    return fail("Tính năng tự động duyệt ảnh chỉ khả dụng cho thiệp cưới gói Pro.", 403);
  }

  const nextContent: Record<string, unknown> = {
    ...content,
    photoApprovalMode: mode as "manual" | "auto",
    ...(typeof rawPrevContent.suspended === "boolean"
      ? { suspended: rawPrevContent.suspended }
      : {}),
    ...(typeof rawPrevContent.sharePinFailCount === "number"
      ? { sharePinFailCount: rawPrevContent.sharePinFailCount }
      : {}),
    ...(typeof rawPrevContent.sharePinLockedUntil === "string"
      ? { sharePinLockedUntil: rawPrevContent.sharePinLockedUntil }
      : {}),
  };

  const { error: updateError } = await client
    .from("weddings")
    .update({
      content: nextContent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", wedding.id);

  if (updateError) throw updateError;

  return json({
    ok: true,
    photoApprovalMode: mode,
  });
});
