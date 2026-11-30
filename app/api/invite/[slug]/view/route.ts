import { db } from "@/lib/server/supabase";
import { fail, json, route, SLUG_RE } from "@/lib/server/http";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { isLikelyCrawler, trackGuestView } from "@/lib/server/invite-limits";
import { isWeddingSuspendedRow } from "@/lib/server/weddings";

export const POST = route(
  async (req: Request, { params }: { params: Promise<{ slug: string }> }) => {
    const limited = rateLimit(req, "invite-view", 60, 60_000);
    if (!limited.ok) return tooManyRequests(limited);

    const userAgent = req.headers.get("user-agent");
    if (isLikelyCrawler(userAgent)) {
      return json({ ok: true, ignored: true });
    }

    const { slug } = await params;
    if (!SLUG_RE.test(slug)) return fail("Link không hợp lệ.", 404);

    const client = db();
    // Gộp lookup guests + weddings trong 1 truy vấn duy nhất (PostgREST inner join)
    const guestRes = await client
      .from("guests")
      .select("id, wedding_id, weddings!inner(plan, suspended, content)")
      .eq("slug", slug)
      .maybeSingle();

    if (!guestRes.data?.id) {
      return fail("Khách mời không tồn tại.", 404);
    }

    const rawWedding = (
      guestRes.data as unknown as {
        weddings?:
          | { plan?: string | null; suspended?: boolean | null; content?: unknown }
          | Array<{ plan?: string | null; suspended?: boolean | null; content?: unknown }>;
      }
    ).weddings;
    const weddingData = Array.isArray(rawWedding) ? rawWedding[0] : rawWedding;

    if (!weddingData || isWeddingSuspendedRow(weddingData)) {
      return fail("Link không hợp lệ.", 404);
    }

    if (weddingData.plan && weddingData.plan !== "free") {
      return json({ ok: true, skipped: true });
    }

    const viewCount = await trackGuestView(guestRes.data.id);
    return json({ ok: true, viewCount });
  },
);
