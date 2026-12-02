import { authRoute, fail, json, readBody, text, UUID_RE } from "@/lib/server/http";
import { db } from "@/lib/server/supabase";
import { getOwnedWedding } from "@/lib/server/weddings";

type Ctx = { params: Promise<{ id: string }> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_COLLABORATORS = 3;

export const GET = authRoute<Ctx>(async (_req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const { data, error } = await db()
    .from("wedding_collaborators")
    .select("id, email, role, created_at")
    .eq("wedding_id", wedding.id)
    .order("created_at", { ascending: true });

  if (error) {
    if (error.code === "42P01") {
      return json({ items: [] });
    }
    throw error;
  }

  return json({
    items: (data ?? []).map((row) => ({
      id: String(row.id),
      email: String(row.email),
      role: row.role === "viewer" ? "viewer" : "editor",
      createdAt: String(row.created_at),
    })),
  });
});

export const POST = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Chỉ chủ sở hữu thiệp mới có thể mời người đồng quản lý.", 404);

  if (wedding.plan === "free") {
    return fail(
      "Tính năng đồng quản lý (Cô dâu / Chú rể / Gia đình) dành cho gói Standard và Pro.",
      403,
    );
  }

  const body = await readBody(req);
  const rawEmail = text(body?.email, 254)?.toLowerCase() ?? "";
  if (!EMAIL_RE.test(rawEmail)) {
    return fail("Email không hợp lệ.");
  }
  if (user.email && rawEmail === user.email.toLowerCase()) {
    return fail("Bạn đã là chủ sở hữu của thiệp này.");
  }

  const client = db();
  const { count, error: countError } = await client
    .from("wedding_collaborators")
    .select("id", { count: "exact", head: true })
    .eq("wedding_id", wedding.id);

  if (countError) {
    if (countError.code === "42P01") {
      return fail(
        "Cơ sở dữ liệu chưa chạy migration 20261204_wedding_collaborators.sql.",
        409,
      );
    }
    throw countError;
  }

  if ((count ?? 0) >= MAX_COLLABORATORS) {
    return fail(`Mỗi thiệp hỗ trợ tối đa ${MAX_COLLABORATORS} người đồng quản lý.`, 400);
  }

  const { data, error } = await client
    .from("wedding_collaborators")
    .upsert(
      {
        wedding_id: wedding.id,
        email: rawEmail,
        role: "editor",
        invited_by: user.email ?? user.id,
      },
      { onConflict: "wedding_id,email" },
    )
    .select("id, email, role, created_at")
    .single();

  if (error) throw error;

  return json(
    {
      id: String(data.id),
      email: String(data.email),
      role: data.role === "viewer" ? "viewer" : "editor",
      createdAt: String(data.created_at),
    },
    201,
  );
});

export const DELETE = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id);
  if (!wedding) return fail("Chỉ chủ sở hữu thiệp mới có thể xóa người đồng quản lý.", 404);

  const body = await readBody(req);
  const collaboratorId = text(body?.collaboratorId, 60);
  if (!collaboratorId || !UUID_RE.test(collaboratorId)) {
    return fail("Thiếu mã người đồng quản lý.");
  }

  const { error } = await db()
    .from("wedding_collaborators")
    .delete()
    .eq("id", collaboratorId)
    .eq("wedding_id", wedding.id);

  if (error && error.code !== "42P01") throw error;
  return json({ ok: true });
});
