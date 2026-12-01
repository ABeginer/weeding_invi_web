import { readBody, route, json, fail } from "@/lib/server/http";
import { db, env } from "@/lib/server/supabase";
import { findOrderCode, PLAN_RANK, safeEqual } from "@/lib/server/payments";

export const POST = route(async (req: Request) => {
  const expected = env("BANK_WEBHOOK_SECRET");
  const given = req.headers.get("x-webhook-secret") ?? "";
  if (!safeEqual(given, expected)) return fail("Unauthorized", 401);

  const body = await readBody(req);
  const ref = typeof body?.ref === "string" ? body.ref.trim() : "";
  const amount = body?.amountVnd;
  const description = typeof body?.description === "string" ? body.description.slice(0, 500) : "";
  const receivedAt =
    typeof body?.receivedAt === "string" && !Number.isNaN(Date.parse(body.receivedAt))
      ? new Date(body.receivedAt).toISOString()
      : null;

  if (!ref || ref.length > 200) return fail("Invalid ref", 400);
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
    return fail("Invalid amount", 400);
  }
  if (!receivedAt) return fail("Invalid receivedAt", 400);

  const client = db();

  // Ghi nhận giao dịch nguyên tử TRƯỚC để chống race condition trùng ref đồng thời
  const { data: insertedTx, error: insertError } = await client
    .from("bank_transactions")
    .insert({
      ref,
      amount_vnd: amount,
      description,
      received_at: receivedAt,
      matched_order_id: null,
    })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return json({ ok: true, duplicate: true });
    }
    throw insertError;
  }

  let matchedOrderId: string | null = null;
  const code = findOrderCode(description);

  if (code) {
    const { data: order, error: orderError } = await client
      .from("orders")
      .select("id, wedding_id, plan, amount_vnd, status")
      .eq("code", code)
      .maybeSingle();
    if (orderError) throw orderError;

    const expectedAmount = Number(order?.amount_vnd);
    if (
      order &&
      order.status === "pending" &&
      Number.isSafeInteger(expectedAmount) &&
      expectedAmount > 0 &&
      amount >= expectedAmount
    ) {
      // Khóa/claim đơn hàng nguyên tử TRƯỚC khi nâng gói
      const { data: marked, error: markError } = await client
        .from("orders")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (markError) throw markError;

      if (marked) {
        matchedOrderId = order.id as string;

        // Chỉ nâng gói khi bậc gói mới cao hơn gói hiện tại (chống hạ gói từ vip xuống pro)
        const { data: currentWedding, error: weddingReadError } = await client
          .from("weddings")
          .select("plan")
          .eq("id", order.wedding_id)
          .maybeSingle();
        if (weddingReadError) throw weddingReadError;

        const currentPlan = (currentWedding?.plan as "free" | "pro" | "vip" | undefined) ?? "free";
        const targetPlan = order.plan as "pro" | "vip";
        if ((PLAN_RANK[targetPlan] ?? 0) > (PLAN_RANK[currentPlan] ?? 0)) {
          let { error: planError } = await client
            .from("weddings")
            .update({
              plan: targetPlan,
              trial_plan: null,
              trial_expires_at: null,
            })
            .eq("id", order.wedding_id);

          if (
            planError &&
            (planError.code === "42703" ||
              planError.code === "PGRST204" ||
              /\btrial_plan\b|\btrial_expires_at\b/i.test(planError.message ?? ""))
          ) {
            const retry = await client
              .from("weddings")
              .update({ plan: targetPlan })
              .eq("id", order.wedding_id);
            planError = retry.error;
          }

          if (planError) throw planError;
        }
      }
    }
  }

  if (matchedOrderId && insertedTx?.id) {
    const { error: linkError } = await client
      .from("bank_transactions")
      .update({ matched_order_id: matchedOrderId })
      .eq("id", insertedTx.id);
    if (linkError) throw linkError;
  }

  return json({ ok: true, matched: matchedOrderId !== null });
});
