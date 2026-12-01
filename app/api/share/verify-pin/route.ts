import { NextResponse } from "next/server";
import { createShareCookieValue } from "@/lib/share-pin";
import { db } from "@/lib/server/supabase";
import { fail, readBody, route } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { safeEqual } from "@/lib/server/payments";
import { verifyTurnstileToken } from "@/lib/server/turnstile";
import { isWeddingSuspendedRow } from "@/lib/server/weddings";
import { normalizeWeddingContent } from "@/lib/wedding-data";
import { validateWeddingSlug } from "@/lib/wedding-slug";

const MAX_FAILED_PIN_ATTEMPTS = 5;
const PIN_COOLDOWN_MS = 15 * 60 * 1000; // Khóa 15 phút sau 5 lần nhập sai liên tiếp trên mỗi IP + thiệp
const PIN_FAIL_STATE = new Map<string, { fails: number; lockedUntil: number }>();
const PIN_FAIL_MAX_KEYS = 2000;

export const POST = route(async (req: Request) => {
  // Giới hạn tần suất theo IP TRƯỚC khi đọc body & gọi Turnstile (không nhét slug chưa kiểm tra vào namespace toàn cục)
  const limited = rateLimit(req, "verify-pin", 10, 900_000);
  if (!limited.ok) {
    return new Response(
      JSON.stringify({
        error: `Bạn đã nhập mã PIN sai quá nhiều lần. Vui lòng thử lại sau ${limited.retryAfterSec} giây.`,
        code: "RATE_LIMITED",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(limited.retryAfterSec),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const body = await readBody(req, 8 * 1024);
  if (!body) return fail("Dữ liệu không hợp lệ.");

  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";

  const slugCheck = validateWeddingSlug(slug);
  if (!slugCheck.valid) {
    return fail("Đường dẫn thiệp cưới không hợp lệ.", 400);
  }

  if (!/^\d{4}$/.test(pin)) {
    return fail("Mã PIN phải gồm đúng 4 chữ số.", 400);
  }

  const captcha = await verifyTurnstileToken(req, body.turnstileToken, {
    expectedAction: "verify-pin",
  });
  if (!captcha.ok) {
    return fail(
      captcha.error ?? "Xác thực chống spam không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
      400,
    );
  }

  const client = db();
  const { data: wedding, error } = await client
    .from("weddings")
    .select("id, slug, plan, content, suspended")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  if (!wedding || isWeddingSuspendedRow(wedding)) {
    return fail("Không tìm thấy thiệp cưới.", 404);
  }

  if (wedding.plan !== "vip") {
    return fail("Tính năng chỉ dành cho gói Pro.", 403);
  }

  const content = normalizeWeddingContent(wedding.content);

  if (!content.sharePinEnabled || !content.sharePin) {
    return fail("Tính năng truy cập bằng mã PIN chưa được kích hoạt cho thiệp này.", 403);
  }

  // Khóa sai PIN theo (wedding.id + IP) để bot không thể khóa phá cổng lễ tân của cả đám cưới
  const pinStateKey = `${wedding.id}:${clientIp(req)}`;
  const nowMs = Date.now();
  const existingState = PIN_FAIL_STATE.get(pinStateKey);
  if (existingState && existingState.lockedUntil > nowMs) {
    const retryAfterSec = Math.max(1, Math.ceil((existingState.lockedUntil - nowMs) / 1000));
    const mins = Math.ceil(retryAfterSec / 60);
    return new Response(
      JSON.stringify({
        error: `Bạn đã nhập sai mã PIN quá nhiều lần. Vui lòng thử lại sau khoảng ${mins} phút.`,
        code: "PIN_COOLDOWN",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(retryAfterSec),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (!safeEqual(content.sharePin, pin)) {
    const prevFails =
      existingState && existingState.lockedUntil <= nowMs ? existingState.fails : 0;
    const nextFails = prevFails + 1;
    const shouldLock = nextFails >= MAX_FAILED_PIN_ATTEMPTS;

    if (PIN_FAIL_STATE.size >= PIN_FAIL_MAX_KEYS) {
      const oldest = PIN_FAIL_STATE.keys().next().value;
      if (oldest !== undefined) PIN_FAIL_STATE.delete(oldest);
    }
    PIN_FAIL_STATE.set(pinStateKey, {
      fails: shouldLock ? 0 : nextFails,
      lockedUntil: shouldLock ? nowMs + PIN_COOLDOWN_MS : 0,
    });

    if (shouldLock) {
      return new Response(
        JSON.stringify({
          error: "Bạn đã nhập sai mã PIN 5 lần liên tiếp. Vui lòng thử lại sau 15 phút.",
          code: "PIN_COOLDOWN",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(Math.ceil(PIN_COOLDOWN_MS / 1000)),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const remaining = MAX_FAILED_PIN_ATTEMPTS - nextFails;
    return fail(`Mã PIN không chính xác (còn ${remaining} lần thử trước khi tạm khóa 15 phút).`, 401);
  }

  // Đăng nhập đúng PIN → xóa trạng thái đếm sai của IP này
  PIN_FAIL_STATE.delete(pinStateKey);

  const token = await createShareCookieValue(slug, content.sharePin);

  const response = NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );

  response.cookies.set({
    name: `inviwedd_share_${slug}`,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 ngày
  });

  return response;
});
