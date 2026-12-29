import { authRoute, fail, json, readBody } from "@/lib/server/http";
import { toWedding, type WeddingRow } from "@/lib/server/mappers";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { db } from "@/lib/server/supabase";
import { getEditableWedding } from "@/lib/server/weddings";
import { normalizeWeddingContent } from "@/lib/wedding-data";
import { validateWeddingSlug } from "@/lib/wedding-slug";

type Ctx = { params: Promise<{ id: string }> };

const CLONABLE_PHOTO_KINDS = ["banner", "couple", "gallery", "og", "gift"] as const;

function buildCandidateSlug(baseSlug: string, sideLabel: "nha-trai" | "nha-gai", attempt: number): string {
  const cleanBase = baseSlug.replace(/-(nha-trai|nha-gai)$/i, "").replace(/-+$/g, "");
  const suffix = attempt === 0 ? `-${sideLabel}` : `-${sideLabel}-${attempt + 1}`;
  const maxBaseLen = Math.max(3, 40 - suffix.length);
  const slicedBase = cleanBase.slice(0, maxBaseLen).replace(/-+$/g, "") || "thiep";
  return `${slicedBase}${suffix}`.slice(0, 40);
}

export const POST = authRoute<Ctx>(async (req, user, { params }) => {
  const limited = rateLimit(req, `clone-second:${user.id}`, 10, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const { id } = await params;
  const parent = await getEditableWedding(id, user);
  if (!parent) return fail("Không tìm thấy thiệp cưới.", 404);

  if (parent.plan !== "pro" && parent.plan !== "vip") {
    return fail(
      "Tính năng tặng kèm thiệp thứ 2 (Nhà Trai / Nhà Gái) áp dụng ngay khi thiệp gốc đã kích hoạt gói Standard hoặc Pro.",
      403,
    );
  }

  if (parent.parent_wedding_id) {
    return fail(
      "Không thể nhân bản tiếp từ thiệp phụ. Mỗi thiệp gốc chỉ tách được tối đa 1 thiệp thứ 2.",
      403,
    );
  }

  const client = db();

  // Kiểm tra idempotency: nếu đã tách thiệp thứ 2 từ thiệp này rồi thì trả về luôn
  const { data: existingChild, error: existingErr } = await client
    .from("weddings")
    .select("*")
    .eq("parent_wedding_id", parent.id)
    .maybeSingle();

  if (existingErr) throw existingErr;
  if (existingChild) {
    let resolvedChild = existingChild as WeddingRow;
    // Tự động kích hoạt miễn phí thiệp phụ cũ từng tạo ở gói free
    if (resolvedChild.plan === "free") {
      const { data: upgraded, error: upgradeErr } = await client
        .from("weddings")
        .update({ plan: "pro", updated_at: new Date().toISOString() })
        .eq("id", resolvedChild.id)
        .eq("plan", "free")
        .select("*")
        .maybeSingle();
      if (!upgradeErr && upgraded) {
        resolvedChild = upgraded as WeddingRow;
      }
    }
    return json({
      wedding: toWedding(resolvedChild),
      alreadyExists: true,
    });
  }

  const body = await readBody(req).catch(() => null);
  const sideLabel: "nha-trai" | "nha-gai" =
    body?.sideLabel === "nha-trai" ? "nha-trai" : "nha-gai";

  let explicitSlug: string | null = null;
  if (body?.slug !== undefined && body?.slug !== null && String(body.slug).trim() !== "") {
    const slugCheck = validateWeddingSlug(body.slug);
    if (!slugCheck.valid) {
      return fail(slugCheck.error ?? "Đường dẫn thiệp thứ 2 không hợp lệ.", 400);
    }
    explicitSlug = slugCheck.slug;
  }

  const parentContent = normalizeWeddingContent(parent.content);
  const nextHostFirst: "groom" | "bride" =
    body?.sideLabel === "nha-trai"
      ? "groom"
      : body?.sideLabel === "nha-gai"
        ? "bride"
        : parentContent.hostFirst === "bride"
          ? "groom"
          : "bride";

  const initialChildContent = {
    ...parentContent,
    hostFirst: nextHostFirst,
    heroPhotoId: null as string | null,
    groomPhotoId: null as string | null,
    bridePhotoId: null as string | null,
    photoModeration: undefined,
    sharePinEnabled: false,
    sharePin: undefined,
    photoApprovalMode: "manual" as const,
  };

  let createdChild: WeddingRow | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidateSlug = explicitSlug ?? buildCandidateSlug(parent.slug, sideLabel, attempt);
    const { data: inserted, error: insertError } = await client
      .from("weddings")
      .insert({
        owner_id: parent.owner_id,
        slug: candidateSlug,
        template_id: parent.template_id,
        plan: "pro",
        parent_wedding_id: parent.id,
        content: initialChildContent,
      })
      .select("*")
      .single();

    if (!insertError && inserted) {
      createdChild = inserted as WeddingRow;
      break;
    }

    if (insertError?.code === "23505") {
      // Kiểm tra xem có phải race condition cùng parent_wedding_id không
      const { data: racedChild } = await client
        .from("weddings")
        .select("*")
        .eq("parent_wedding_id", parent.id)
        .maybeSingle();

      if (racedChild) {
        let resolvedRaced = racedChild as WeddingRow;
        if (resolvedRaced.plan === "free") {
          const { data: upgraded, error: upgradeErr } = await client
            .from("weddings")
            .update({ plan: "pro", updated_at: new Date().toISOString() })
            .eq("id", resolvedRaced.id)
            .eq("plan", "free")
            .select("*")
            .maybeSingle();
          if (!upgradeErr && upgraded) {
            resolvedRaced = upgraded as WeddingRow;
          }
        }
        return json({
          wedding: toWedding(resolvedRaced),
          alreadyExists: true,
        });
      }

      if (explicitSlug) {
        return fail("Đường dẫn thiệp này đã được sử dụng, vui lòng chọn tên khác.", 409);
      }
      continue;
    }

    throw insertError ?? new Error("Không thể nhân bản thiệp thứ 2.");
  }

  if (!createdChild) {
    return fail("Không thể tạo đường dẫn trống cho thiệp thứ 2. Vui lòng thử lại.", 409);
  }

  const childId = createdChild.id;

  // Sao chép ảnh gốc (banner, couple, gallery, og, gift — KHÔNG copy album khách gửi cũ)
  const { data: parentPhotos, error: photoReadErr } = await client
    .from("photos")
    .select("id, kind, storage_key, position")
    .eq("wedding_id", parent.id)
    .in("kind", [...CLONABLE_PHOTO_KINDS])
    .order("position", { ascending: true });

  if (photoReadErr) throw photoReadErr;

  if (parentPhotos && parentPhotos.length > 0) {
    const idMap = new Map<string, string>();
    const insertRows = parentPhotos.map((p) => ({
      wedding_id: childId,
      kind: p.kind,
      storage_key: p.storage_key,
      position: p.position,
    }));

    const { data: clonedPhotos, error: photoInsertErr } = await client
      .from("photos")
      .insert(insertRows)
      .select("id, kind, storage_key, position");

    if (!photoInsertErr && clonedPhotos) {
      for (const orig of parentPhotos) {
        const match = clonedPhotos.find(
          (cp) =>
            cp.kind === orig.kind &&
            cp.storage_key === orig.storage_key &&
            Number(cp.position) === Number(orig.position),
        );
        if (match?.id) {
          idMap.set(String(orig.id), String(match.id));
        }
      }

      const remappedContent = {
        ...initialChildContent,
        heroPhotoId: parentContent.heroPhotoId ? (idMap.get(parentContent.heroPhotoId) ?? null) : null,
        groomPhotoId: parentContent.groomPhotoId ? (idMap.get(parentContent.groomPhotoId) ?? null) : null,
        bridePhotoId: parentContent.bridePhotoId ? (idMap.get(parentContent.bridePhotoId) ?? null) : null,
      };

      const { data: updatedChild, error: remapErr } = await client
        .from("weddings")
        .update({ content: remappedContent, updated_at: new Date().toISOString() })
        .eq("id", createdChild.id)
        .select("*")
        .maybeSingle();

      if (!remapErr && updatedChild) {
        createdChild = updatedChild as WeddingRow;
      }
    }
  }

  // Sao chép toàn bộ sự kiện lễ cưới từ thiệp gốc sang thiệp thứ 2
  const { data: parentEvents, error: eventsReadErr } = await client
    .from("events")
    .select("title, starts_at, lunar_date, venue_name, venue_address, map_embed_url, map_directions_url, position")
    .eq("wedding_id", parent.id)
    .order("position", { ascending: true });

  if (eventsReadErr) throw eventsReadErr;
  if (parentEvents && parentEvents.length > 0) {
    const clonedEvents = parentEvents.map((ev) => ({
      wedding_id: childId,
      title: ev.title,
      starts_at: ev.starts_at,
      lunar_date: ev.lunar_date ?? null,
      venue_name: ev.venue_name,
      venue_address: ev.venue_address,
      map_embed_url: ev.map_embed_url ?? null,
      map_directions_url: ev.map_directions_url ?? null,
      position: ev.position,
    }));
    const { error: eventsInsertErr } = await client.from("events").insert(clonedEvents);
    if (eventsInsertErr) throw eventsInsertErr;
  }

  // Sao chép danh sách đồng quản lý (wedding_collaborators) để editor vừa tạo thiệp thứ 2 không bị văng 403/404
  const { data: parentCollabs, error: collabReadErr } = await client
    .from("wedding_collaborators")
    .select("email, role, invited_by")
    .eq("wedding_id", parent.id);

  if (!collabReadErr && parentCollabs && parentCollabs.length > 0) {
    const clonedCollabs = parentCollabs.map((c) => ({
      wedding_id: childId,
      email: c.email,
      role: c.role,
      invited_by: c.invited_by ?? parent.owner_id,
    }));
    await client
      .from("wedding_collaborators")
      .upsert(clonedCollabs, { onConflict: "wedding_id,email", ignoreDuplicates: true });
  }

  return json(
    {
      wedding: toWedding(createdChild),
      alreadyExists: false,
    },
    201,
  );
});
