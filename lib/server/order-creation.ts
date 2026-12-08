import { resolveAppBaseUrl } from "@/config/site";
import { getUser } from "@/lib/server/auth";
import { fail, json, readBody } from "@/lib/server/http";
import { coded, ownedWedding } from "@/lib/server/owner";
import {
  calculateOrderTotalAmount,
  calculateUpgradeAmount,
  newOrderCode,
} from "@/lib/server/payments";
import {
  createPayosPaymentLink,
  getPayosPaymentLink,
  type PayosPaymentLinkData,
} from "@/lib/server/payos";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { readReferralCodeFromRequest } from "@/lib/server/referral";
import { db } from "@/lib/server/supabase";
import { isUuid } from "@/lib/server/validate";

const PENDING_REUSE_WINDOW_MS = 15 * 60_000;
const MAX_PENDING_ORDERS_PER_HOUR = 8;

type OrderInsertResult = {
  id: string;
  code: string;
  plan: "pro" | "vip";
  amount_vnd: number;
  payos_order_code?: number | null;
  include_concierge?: boolean | null;
  concierge_fee_vnd?: number | null;
};

function buildOrderResponse(
  order: {
    id: string;
    code: string;
    plan: "pro" | "vip";
    includeConcierge: boolean;
    conciergeFee: number;
  },
  paymentData: PayosPaymentLinkData,
  legacyFields: boolean,
) {
  const payosPayload = {
    orderId: order.id,
    orderCode: paymentData.orderCode,
    amount: paymentData.amount,
    checkoutUrl: paymentData.checkoutUrl,
    qrCode: paymentData.qrCode,
    accountName: paymentData.accountName,
    accountNumber: paymentData.accountNumber,
    bin: paymentData.bin,
    description: paymentData.description,
    includeConcierge: order.includeConcierge,
    conciergeFee: order.conciergeFee,
  };

  if (!legacyFields) return payosPayload;

  return {
    id: order.id,
    code: order.code,
    plan: order.plan,
    amountVnd: paymentData.amount,
    bank: {
      name: paymentData.bin || "VietQR (payOS)",
      accountNo: paymentData.accountNumber,
      accountName: paymentData.accountName,
    },
    transferContent: paymentData.description,
    qrPayload: paymentData.qrCode,
    ...payosPayload,
  };
}

/**
 * Handler dùng chung cho `/api/orders` và `/api/orders/payos`:
 * - Chống spam tạo đơn `pending` qua truy vấn DB thực tế (tối đa 8 đơn/giờ/user).
 * - Tái sử dụng đơn `pending` còn hiệu lực trong 15 phút cùng `(wedding_id, plan, amount_vnd)`.
 * - Ghi nhận mã giới thiệu B2B (`referral_code`) từ cookie `inviwedd_ref`.
 */
export async function handleCreateOrReusePayosOrder(
  req: Request,
  options: { rateKeyPrefix: string; includeLegacyFields: boolean },
): Promise<Response> {
  const user = await getUser(req);
  if (!user) return coded("Bạn cần đăng nhập.", "UNAUTHORIZED", 401);

  const limited = rateLimit(req, `${options.rateKeyPrefix}:${user.id}`, 10, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const body = await readBody(req);
  if (!body || !isUuid(body.weddingId)) {
    return coded("Thiệp không hợp lệ.", "VALIDATION", 400);
  }
  if (body.plan !== "pro" && body.plan !== "vip") {
    return coded("Gói không hợp lệ.", "VALIDATION", 400);
  }

  const wedding = await ownedWedding(user.id, body.weddingId);
  if (!wedding) return coded("Không tìm thấy thiệp.", "NOT_FOUND", 404);

  const targetPlan = body.plan;
  const includeConcierge = body.includeConcierge === true;
  const client = db();

  const orderType = "upgrade" as const;

  if (wedding.parent_wedding_id && wedding.plan === "free" && targetPlan === "pro") {
    const { data: parentWedding, error: parentErr } = await client
      .from("weddings")
      .select("id, owner_id, plan, parent_wedding_id")
      .eq("id", wedding.parent_wedding_id)
      .maybeSingle();

    if (
      !parentErr &&
      parentWedding &&
      parentWedding.owner_id === user.id &&
      !parentWedding.parent_wedding_id &&
      (parentWedding.plan === "pro" || parentWedding.plan === "vip")
    ) {
      return coded(
        "Thiệp thứ 2 đã được tặng miễn phí trong gói Standard của bạn — hãy mở lại nút nhân bản ở thiệp chính hoặc liên hệ hỗ trợ để kích hoạt miễn phí.",
        "VALIDATION",
        400,
      );
    }
  }

  const baseAmount = calculateUpgradeAmount(wedding.plan, targetPlan);
  const totalSpec = calculateOrderTotalAmount(baseAmount, { includeConcierge });

  if (!totalSpec) {
    return coded("Thiệp đã ở gói này hoặc cao hơn.", "VALIDATION", 400);
  }
  const { totalAmount: amount, conciergeFee } = totalSpec;
  const reuseCutoffIso = new Date(Date.now() - PENDING_REUSE_WINDOW_MS).toISOString();
  const hourAgoIso = new Date(Date.now() - 60 * 60_000).toISOString();

  // 1. Thử tái sử dụng đơn pending còn mới trong 15 phút để tránh tạo rác DB & payOS
  const { data: reusableRows } = await client
    .from("orders")
    .select("id, code, plan, amount_vnd, payos_order_code")
    .eq("user_id", user.id)
    .eq("wedding_id", wedding.id)
    .eq("plan", targetPlan)
    .eq("amount_vnd", amount)
    .eq("status", "pending")
    .gte("created_at", reuseCutoffIso)
    .not("payos_order_code", "is", null)
    .order("created_at", { ascending: false })
    .limit(1);

  const existingOrder = (reusableRows?.[0] ?? null) as OrderInsertResult | null;
  if (existingOrder?.payos_order_code) {
    const existingLink = await getPayosPaymentLink(Number(existingOrder.payos_order_code));
    if (
      existingLink &&
      existingLink.status === "PENDING" &&
      existingLink.qrCode &&
      existingLink.checkoutUrl
    ) {
      return json(
        buildOrderResponse(
          {
            id: existingOrder.id,
            code: existingOrder.code,
            plan: targetPlan,
            includeConcierge,
            conciergeFee,
          },
          existingLink,
          options.includeLegacyFields,
        ),
        200,
      );
    }
  }

  // 2. Chặn spam ở tầng DB bền vững giữa mọi isolate Worker (tối đa 8 đơn pending/giờ)
  const { count: hourlyPendingCount, error: pendingCountError } = await client
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "pending")
    .gte("created_at", hourAgoIso);

  if (!pendingCountError && (hourlyPendingCount ?? 0) >= MAX_PENDING_ORDERS_PER_HOUR) {
    return fail(
      "Bạn đã tạo quá nhiều đơn hàng chờ thanh toán trong giờ qua. Vui lòng hoàn tất đơn cũ hoặc thử lại sau.",
      429,
    );
  }

  const referralCode = readReferralCodeFromRequest(req);

  // 3. Sinh mã code INV-[A-Z0-9]{6} & payos orderCode với retry nếu trùng (Postgres 23505)
  let order: OrderInsertResult | null = null;
  let orderCode = 0;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newOrderCode();
    orderCode = Number(
      `${Math.floor(Date.now() / 1000)}${Math.floor(100 + Math.random() * 900)}`,
    );
    const insertPayload: Record<string, unknown> = {
      code,
      user_id: user.id,
      wedding_id: wedding.id,
      plan: targetPlan,
      amount_vnd: amount,
      status: "pending",
      order_type: orderType,
      include_concierge: includeConcierge,
      concierge_fee_vnd: conciergeFee,
      payos_order_code: orderCode,
      ...(referralCode ? { referral_code: referralCode } : {}),
    };

    let { data: inserted, error: insertError } = await client
      .from("orders")
      .insert(insertPayload)
      .select("id, code, plan, amount_vnd")
      .single();

    // Tương thích ngược nếu DB chưa chạy migration cột mới
    if (
      insertError &&
      (insertError.code === "42703" || insertError.code === "PGRST204")
    ) {
      if (insertError.message?.includes("payos_order_code")) {
        delete insertPayload.payos_order_code;
      }
      if (insertError.message?.includes("referral_code")) {
        delete insertPayload.referral_code;
      }
      if (insertError.message?.includes("order_type")) {
        delete insertPayload.order_type;
      }
      if (
        !insertError.message ||
        /include_concierge|concierge_fee_vnd/i.test(insertError.message)
      ) {
        delete insertPayload.include_concierge;
        delete insertPayload.concierge_fee_vnd;
      }
      const fallbackInsert = await client
        .from("orders")
        .insert(insertPayload)
        .select("id, code, plan, amount_vnd")
        .single();
      inserted = fallbackInsert.data;
      insertError = fallbackInsert.error;
    }

    if (insertError && insertError.code === "23505") {
      continue;
    }

    if (insertError || !inserted) {
      throw insertError || new Error("Không thể khởi tạo bản ghi đơn hàng.");
    }

    order = inserted as unknown as OrderInsertResult;
    break;
  }

  if (!order) {
    return fail("Không thể sinh mã đơn hàng không trùng sau nhiều lần thử.", 500);
  }

  const baseUrl = resolveAppBaseUrl();
  const returnUrl = `${baseUrl}/dashboard/weddings/${wedding.id}?payment=success`;
  const cancelUrl = `${baseUrl}/dashboard/weddings/${wedding.id}?payment=cancelled`;

  try {
    const paymentData = await createPayosPaymentLink({
      orderCode,
      amount,
      description: order.code,
      returnUrl,
      cancelUrl,
    });

    return json(
      buildOrderResponse(
        {
          id: order.id,
          code: order.code,
          plan: targetPlan,
          includeConcierge,
          conciergeFee,
        },
        paymentData,
        options.includeLegacyFields,
      ),
      201,
    );
  } catch (err: unknown) {
    await client.from("orders").delete().eq("id", order.id);
    console.error("[Orders PayOS Error]", err);
    return fail(
      "Không thể khởi tạo liên kết thanh toán lúc này. Vui lòng thử lại sau ít phút.",
      502,
    );
  }
}
