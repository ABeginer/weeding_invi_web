import { getUser } from "@/lib/server/auth";
import { route, json } from "@/lib/server/http";
import { coded } from "@/lib/server/owner";
import { db } from "@/lib/server/supabase";
import { isUuid } from "@/lib/server/validate";

export const GET = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await getUser(req);
  if (!user) return coded("Bạn cần đăng nhập.", "UNAUTHORIZED", 401);
  const { id } = await params;
  if (!isUuid(id)) return coded("Không tìm thấy đơn.", "NOT_FOUND", 404);

  type OrderStatusRow = {
    id: string;
    code: string;
    plan: string;
    status: string;
    paid_at: string | null;
    include_concierge?: boolean | null;
    concierge_fee_vnd?: number | null;
  };

  let { data, error } = await db()
    .from("orders")
    .select("id, code, plan, status, paid_at, include_concierge, concierge_fee_vnd")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      /include_concierge|concierge_fee_vnd/i.test(error.message ?? ""))
  ) {
    const fallback = await db()
      .from("orders")
      .select("id, code, plan, status, paid_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) throw error;
  if (!data) return coded("Không tìm thấy đơn.", "NOT_FOUND", 404);

  const row = data as OrderStatusRow;
  return json({
    id: row.id,
    code: row.code,
    plan: row.plan,
    status: row.status,
    paidAt: row.paid_at,
    includeConcierge: Boolean(row.include_concierge),
    conciergeFee: Number(row.concierge_fee_vnd ?? 0),
  });
});
