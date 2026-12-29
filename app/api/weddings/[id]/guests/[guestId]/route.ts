import { authRoute, fail, json, readBody, UUID_RE } from "@/lib/server/http";
import { toGuest, type GuestRow } from "@/lib/server/mappers";
import { db } from "@/lib/server/supabase";
import { getEditableWedding } from "@/lib/server/weddings";
import { parseManualGuestPatch } from "@/lib/guest-patch";

type Ctx = { params: Promise<{ id: string; guestId: string }> };

export const PATCH = authRoute<Ctx>(async (req, user, { params }) => {
  const { id, guestId } = await params;
  const wedding = await getEditableWedding(id, user);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);
  if (!UUID_RE.test(guestId)) return fail("Không tìm thấy khách mời.", 404);

  const body = await readBody(req);
  const parsed = parseManualGuestPatch(body, wedding.plan);
  if (!parsed.ok) return fail(parsed.error, parsed.status);
  const { patch } = parsed;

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
  const wedding = await getEditableWedding(id, user);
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

