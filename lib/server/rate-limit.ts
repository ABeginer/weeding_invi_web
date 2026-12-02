/**
 * Giới hạn tần suất trong bộ nhớ của Worker.
 *
 * Lưu ý: mỗi isolate Cloudflare có bộ đếm riêng và bộ đếm mất khi isolate bị
 * thu hồi, nên đây là lớp giảm tải "best effort" (chặn burst, bảo vệ Turnstile
 * và DB), không thay thế Cloudflare Rate Limiting rule ở tầng biên.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const namespaces = new Map<string, Map<string, Bucket>>();
const MAX_NAMESPACES = 100;
const MAX_KEYS_PER_NAMESPACE = 1000;

export interface RateLimitResult {
  ok: boolean;
  retryAfterSec: number;
}

export function clientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  if (process.env.NODE_ENV === "production") {
    return req.headers.get("x-real-ip")?.trim() || "unknown";
  }
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function rateLimit(
  req: Request,
  name: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  let buckets = namespaces.get(name);
  if (!buckets) {
    if (namespaces.size >= MAX_NAMESPACES) {
      const oldestNs = namespaces.keys().next().value;
      if (oldestNs !== undefined) namespaces.delete(oldestNs);
    }
    buckets = new Map<string, Bucket>();
    namespaces.set(name, buckets);
  }

  const key = clientIp(req);
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_KEYS_PER_NAMESPACE) {
      for (const [storedKey, stored] of buckets) {
        if (stored.resetAt <= now) buckets.delete(storedKey);
      }
      if (buckets.size >= MAX_KEYS_PER_NAMESPACE) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return { ok: true, retryAfterSec: 0 };
}

export function tooManyRequests(result: RateLimitResult): Response {
  return new Response(
    JSON.stringify({
      error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít giây.",
      code: "RATE_LIMITED",
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(result.retryAfterSec),
        "Cache-Control": "no-store",
      },
    },
  );
}
