import { getCloudflareContext } from "@opennextjs/cloudflare";
import { resolveAppBaseUrl, SUPPORT_EMAIL } from "@/config/site";
import { readBody, route, json, fail } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/ops";
import { db } from "@/lib/server/supabase";
import {
  verifyPayosWebhook,
  type PayosWebhookPayload,
} from "@/lib/server/payos";
import { findOrderCode, PLAN_RANK } from "@/lib/server/payments";

type OrderRecord = {
  id: string;
  code?: string | null;
  wedding_id: string;
  user_id?: string | null;
  plan: "pro" | "vip";
  amount_vnd: number;
  status: string;
  include_concierge?: boolean | null;
  concierge_fee_vnd?: number | null;
};

async function findOrderByField(
  client: ReturnType<typeof db>,
  field: "payos_order_code" | "code",
  value: string | number,
): Promise<OrderRecord | null> {
  const { data, error } = await client
    .from("orders")
    .select(
      "id, code, wedding_id, user_id, plan, amount_vnd, status, include_concierge, concierge_fee_vnd",
    )
    .eq(field, value)
    .maybeSingle();

  if (!error) return (data as OrderRecord | null) ?? null;
  if (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /include_concierge|concierge_fee_vnd|payos_order_code/i.test(error.message ?? "")
  ) {
    if (field === "payos_order_code" && /payos_order_code/i.test(error.message ?? "")) {
      return null;
    }
    const fallback = await client
      .from("orders")
      .select("id, code, wedding_id, user_id, plan, amount_vnd, status")
      .eq(field, value)
      .maybeSingle();
    return !fallback.error ? ((fallback.data as OrderRecord | null) ?? null) : null;
  }
  return null;
}

async function sendConciergeAdminNotification(order: OrderRecord): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = SUPPORT_EMAIL?.trim();
  if (!apiKey || !toEmail) return;

  try {
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || "Inviwedd <noreply@inviwedd.date>";
    const opsUrl = `${resolveAppBaseUrl()}/ops/orders`;
    const orderCode = order.code || order.id;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; color: #1F1D1A;">
        <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A1C24; font-weight: 600;">Inviwedd · Đơn Kèm Làm Hộ (+149k)</p>
        <h2 style="margin: 8px 0 12px; font-size: 18px;">Đơn <strong>${orderCode}</strong> vừa thanh toán thành công</h2>
        <div style="background: #FAF8F5; border: 1px solid #E8E2D9; border-radius: 12px; padding: 14px 16px; font-size: 14px;">
          <p style="margin: 0 0 6px;"><strong>Gói nâng cấp:</strong> ${order.plan}</p>
          <p style="margin: 0 0 6px;"><strong>Tổng tiền:</strong> ${Number(order.amount_vnd).toLocaleString("vi-VN")} đ</p>
          <p style="margin: 0;"><strong>Wedding ID:</strong> ${order.wedding_id}</p>
        </div>
        <p style="margin-top: 14px; font-size: 13px;">
          Mở danh sách đơn hàng tại <a href="${opsUrl}" style="color: #7A1C24; font-weight: 600;">${opsUrl}</a>
        </p>
      </div>
    `;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(3000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `[Inviwedd] Đơn ${orderCode} kèm Hỗ trợ làm hộ (+149k) đã thanh toán`,
        html,
      }),
    });
  } catch {
    // Best-effort — không làm fail webhook
  }
}

export const POST = route(async (req: Request) => {
  const body = (await readBody(req)) as unknown as PayosWebhookPayload;
  if (!body) return fail("Missing request body", 400);

  const { isValid, data } = await verifyPayosWebhook(body);
  if (!isValid) {
    return fail("Invalid signature", 400);
  }

  // payOS gửi webhook kiểm tra (ping test khi thiết lập webhook trong dashboard)
  // hoặc các mã trạng thái không phải giao dịch thành công ("00") — chỉ tin data.code đã ký HMAC
  if (!data || data.code !== "00") {
    return json({ success: true, message: "Webhook ping received" });
  }

  const client = db();

  let order: OrderRecord | null = null;

  // 1. Tìm đơn bằng payos_order_code (nếu cột đã tồn tại trên DB và data.orderCode hợp lệ)
  if (data.orderCode) {
    order = await findOrderByField(client, "payos_order_code", data.orderCode);
  }

  // 2. Nếu chưa tìm thấy, tìm bằng mã code trích xuất từ description (INV-XXXXXX)
  if (!order && data.description) {
    const parsedCode = findOrderCode(data.description);
    if (parsedCode) {
      order = await findOrderByField(client, "code", parsedCode);
    }
  }

  // 3. Fallback cho các đơn cũ nếu từng lưu orderCode thẳng vào code
  if (!order && data.orderCode) {
    order = await findOrderByField(client, "code", String(data.orderCode));
  }

  // Nếu không tìm thấy đơn (ví dụ đơn test ping của payOS hoặc orderCode mẫu)
  if (!order) {
    return json({
      success: true,
      message: "Order not found or test webhook ping acknowledged",
    });
  }

  // Idempotency: nếu đơn đã được đánh dấu là paid trước đó
  if (order.status === "paid") {
    return json({ success: true, duplicate: true });
  }

  // Tuyệt đối không kích hoạt lại đơn hàng đã hủy hoặc không ở trạng thái pending
  if (order.status !== "pending") {
    return json({ success: true, ignored: true, reason: "Order is not pending" });
  }

  // Kiểm tra kiểu số nguyên hợp lệ & số tiền thực nhận có đủ theo số tiền đơn hàng (chống NaN/undefined lọt qua toán tử <)
  const expectedAmount = Number(order.amount_vnd);
  if (
    typeof data.amount !== "number" ||
    !Number.isSafeInteger(data.amount) ||
    !Number.isSafeInteger(expectedAmount) ||
    expectedAmount <= 0 ||
    data.amount < expectedAmount
  ) {
    return fail("Insufficient payment amount", 400);
  }

  // 1. Khóa/claim đơn hàng nguyên tử TRƯỚC khi nâng gói (chống race condition & kích hoạt lại đơn đã hủy)
  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    status: "paid",
    paid_at: now,
  };
  if (data.orderCode) {
    updatePayload.payos_order_code = data.orderCode;
  }

  let { data: claimedOrder, error: markError } = await client
    .from("orders")
    .update(updatePayload)
    .eq("id", order.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  // Nếu DB chưa có cột payos_order_code, cập nhật không kèm payos_order_code
  if (markError && (markError.code === "42703" || markError.message?.includes("payos_order_code"))) {
    delete updatePayload.payos_order_code;
    const retryUpdate = await client
      .from("orders")
      .update(updatePayload)
      .eq("id", order.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    claimedOrder = retryUpdate.data;
    markError = retryUpdate.error;
  }

  if (markError) throw markError;
  if (!claimedOrder) {
    return json({ success: true, duplicate: true });
  }

  // 2. Nâng cấp gói dịch vụ cho thiệp cưới (chống hạ gói khi webhook đơn cũ đến trễ)
  const { data: currentWedding, error: weddingReadError } = await client
    .from("weddings")
    .select("plan")
    .eq("id", order.wedding_id)
    .maybeSingle();

  if (weddingReadError) throw weddingReadError;

  const currentPlan = (currentWedding?.plan as "free" | "pro" | "vip" | undefined) ?? "free";
  if ((PLAN_RANK[order.plan] ?? 0) > (PLAN_RANK[currentPlan] ?? 0)) {
    let { error: weddingError } = await client
      .from("weddings")
      .update({
        plan: order.plan,
        trial_plan: null,
        trial_expires_at: null,
      })
      .eq("id", order.wedding_id);

    if (
      weddingError &&
      (weddingError.code === "42703" ||
        weddingError.code === "PGRST204" ||
        /\btrial_plan\b|\btrial_expires_at\b/i.test(weddingError.message ?? ""))
    ) {
      const retry = await client
        .from("weddings")
        .update({ plan: order.plan })
        .eq("id", order.wedding_id);
      weddingError = retry.error;
    }

    if (weddingError) throw weddingError;
  }

  // 3. Ghi nhận lịch sử giao dịch vào bank_transactions để đối soát tài chính
  const ref = `payos_${data.reference || data.paymentLinkId || data.orderCode}`;
  const receivedAt =
    data.transactionDateTime && !Number.isNaN(Date.parse(data.transactionDateTime))
      ? new Date(data.transactionDateTime).toISOString()
      : now;

  const { error: txError } = await client.from("bank_transactions").upsert(
    {
      ref,
      amount_vnd: data.amount,
      description: data.description || "payOS VietQR",
      received_at: receivedAt,
      matched_order_id: order.id,
    },
    { onConflict: "ref", ignoreDuplicates: true },
  );

  if (txError) {
    console.error("Lỗi khi ghi nhận bank_transaction từ payOS:", txError);
  }

  // 4. Nếu đơn có kèm gói Hỗ trợ làm hộ (+149k), ghi audit log + gửi thông báo admin (best-effort)
  if (order.include_concierge === true) {
    await recordAuditLog({
      adminEmail: "system:payos-webhook",
      action: "order_paid_concierge",
      targetType: "order",
      targetId: order.id,
      reason: `Đơn ${order.code ?? order.id} kèm Hỗ trợ làm hộ (+149.000đ) · weddingId=${order.wedding_id} · amount=${order.amount_vnd}`,
    });

    const emailPromise = sendConciergeAdminNotification(order);
    try {
      const cf = getCloudflareContext();
      if (cf?.ctx?.waitUntil) {
        cf.ctx.waitUntil(emailPromise);
      } else {
        await emailPromise;
      }
    } catch {
      await emailPromise;
    }
  }

  return json({
    success: true,
    orderId: order.id,
    plan: order.plan,
  });
});
