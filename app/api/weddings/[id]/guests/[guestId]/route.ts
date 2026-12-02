import { authRoute, fail, json, readBody, text, UUID_RE } from "@/lib/server/http";
import { toGuest, type GuestRow } from "@/lib/server/mappers";
import { db } from "@/lib/server/supabase";
import { getOwnedWedding } from "@/lib/server/weddings";

type Ctx = { params: Promise<{ id: string; guestId: string }> };

export const PATCH = authRoute<Ctx>(async (req, user, { params }) => {
  const { id, guestId } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);
  if (!UUID_RE.test(guestId)) return fail("Không tìm thấy khách mời.", 404);

  const body = await readBody(req);
  const patch: Record<string, unknown> = {};

  if (body?.name !== undefined) {
    const name = text(body.name, 100);
    if (!name) return fail("Tên không hợp lệ (tối đa 100 ký tự).");
    patch.name = name;
  }

  if (body?.relationshipGroup !== undefined) {
    const value = body.relationshipGroup;
    if (
      value !== null &&
      value !== "elder" &&
      value !== "peer_formal" &&
      value !== "close_friend" &&
      value !== "family"
    ) {
      return fail("Nhóm vai vế không hợp lệ.");
    }
    patch.relationship_group = value;
  }

  if (body?.customPronounHost !== undefined) {
    patch.custom_pronoun_host = text(body.customPronounHost, 60);
  }
  if (body?.customPronounGuest !== undefined) {
    patch.custom_pronoun_guest = text(body.customPronounGuest, 60);
  }
  if (body?.tableNumber !== undefined) {
    const rawTable = text(body.tableNumber, 40);
    if (rawTable !== null && wedding.plan !== "vip") {
      return fail("Tính năng xếp bàn và thẻ check-in chỉ khả dụng trên gói Pro.", 403);
    }
    patch.table_number = rawTable;
  }
  if (body?.dietaryPreference !== undefined) {
    const value = body.dietaryPreference;
    if (value !== null && value !== "standard" && value !== "vegetarian") {
      return fail("Chế độ ăn không hợp lệ.");
    }
    patch.dietary_preference = value;
    patch.diet = value === "vegetarian" ? "veg" : value === "standard" ? "meat" : null;
  }
  if (typeof body?.isSent === "boolean") {
    patch.is_sent = body.isSent;
    patch.sent_at = body.isSent ? new Date().toISOString() : null;
  }
  if (body?.side !== undefined) {
    const value = body.side;
    if (value !== null && value !== "groom" && value !== "bride" && value !== "both") {
      return fail("Bên mời không hợp lệ.");
    }
    patch.side = value;
  }
  if (body?.groupLabel !== undefined) {
    patch.group_label = text(body.groupLabel, 60);
  }
  if (body?.phone !== undefined) {
    patch.phone = text(body.phone, 30);
  }
  if (body?.note !== undefined) {
    patch.note = text(body.note, 300);
  }

  if (Object.keys(patch).length === 0) {
    return fail("Không có trường nào cần cập nhật.");
  }

  const { data, error } = await db()
    .from("guests")
    .update(patch)
    .eq("id", guestId)
    .eq("wedding_id", wedding.id)
    .select("*")
    .maybeSingle();

  if (error) {
    const code = (error as { code?: string }).code ?? "";
    if (code === "42703" || code === "PGRST204") {
      const legacyPatch = { ...patch };
      delete legacyPatch.is_sent;
      delete legacyPatch.sent_at;
      delete legacyPatch.side;
      delete legacyPatch.group_label;
      delete legacyPatch.phone;
      delete legacyPatch.note;
      if (Object.keys(legacyPatch).length === 0) {
        // DB chưa chạy migration 20261203: trả về bản ghi hiện tại để UI không lỗi
        const { data: current } = await db()
          .from("guests")
          .select("*")
          .eq("id", guestId)
          .eq("wedding_id", wedding.id)
          .maybeSingle();
        if (!current) return fail("Không tìm thấy khách mời.", 404);
        return json(toGuest(current as GuestRow));
      }
      const { data: fallbackData, error: fallbackError } = await db()
        .from("guests")
        .update(legacyPatch)
        .eq("id", guestId)
        .eq("wedding_id", wedding.id)
        .select("*")
        .maybeSingle();
      if (fallbackError) throw fallbackError;
      if (!fallbackData) return fail("Không tìm thấy khách mời.", 404);
      return json(toGuest(fallbackData as GuestRow));
    }
    throw error;
  }
  if (!data) return fail("Không tìm thấy khách mời.", 404);
  return json(toGuest(data as GuestRow));
});

export const DELETE = authRoute<Ctx>(async (_req, user, { params }) => {
  const { id, guestId } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);
  if (!UUID_RE.test(guestId)) return fail("Không tìm thấy khách mời.", 404);

  const { data, error } = await db()
    .from("guests")
    .delete()
    .eq("id", guestId)
    .eq("wedding_id", wedding.id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) return fail("Không tìm thấy khách mời.", 404);
  return json({ ok: true });
});

