// Custom Worker entry: giữ nguyên handler của OpenNext và thêm cron dọn dữ liệu
// hết hạn (gói free quá 30 ngày). Xem wrangler.jsonc -> triggers.crons.
// File này do Wrangler bundle (không thuộc build của Next) nên được loại khỏi
// tsconfig/eslint; kiểm tra bằng `wrangler deploy --dry-run`.
import openNextWorker from "./.open-next/worker.js";
import { purgeExpiredFreeWeddings } from "./lib/server/retention.ts";
import { sendTrialExpirationReminders } from "./lib/server/trial-reminders.ts";

export {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

const PRIVATE_NO_STORE_PREFIXES = [
  "/share/",
  "/led/",
  "/api/share/",
  "/dashboard",
  "/ops",
] as const;

function enforcePrivateNoStore(request: Request, response: Response): Response {
  const pathname = new URL(request.url).pathname;
  const isPrivate = PRIVATE_NO_STORE_PREFIXES.some(
    (prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
  );
  if (!isPrivate) return response;

  const headers = new Headers(response.headers);
  headers.set(
    "Cache-Control",
    "private, no-store, no-cache, max-age=0, must-revalidate",
  );
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Cloudflare-CDN-Cache-Control", "no-store");
  headers.set("Pragma", "no-cache");
  headers.set("Expires", "0");
  const existingVary = headers.get("Vary");
  if (!existingVary) {
    headers.set("Vary", "Cookie");
  } else if (!existingVary.toLowerCase().includes("cookie")) {
    headers.set("Vary", `${existingVary}, Cookie`);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env, ctx) {
    const response = await openNextWorker.fetch(request, env, ctx);
    return enforcePrivateNoStore(request, response);
  },

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      Promise.allSettled([
        purgeExpiredFreeWeddings({
          deleteObject: (key) => env.PHOTOS.delete(key),
        }).catch((error) => {
          console.error("[retention] purge failed", error);
        }),
        sendTrialExpirationReminders({
          apiKey: env?.RESEND_API_KEY,
          fromEmail: env?.RESEND_FROM_EMAIL,
        }).catch((error) => {
          console.error("[trial-reminders] send failed", error);
        }),
      ]),
    );
  },
};
