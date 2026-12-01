import { fail, json, route } from "@/lib/server/http";
import { getPublicWeddingBySlug } from "@/lib/server/public-wedding";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { getWeddingTrialState } from "@/lib/server/trial";

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (req: Request, { params }: Ctx) => {
  const limited = rateLimit(req, "public-wedding", 120, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const { slug } = await params;
  const wedding = await getPublicWeddingBySlug(slug);
  if (!wedding) {
    return fail("Không tìm thấy thiệp cưới.", 404);
  }
  if (wedding.parentWeddingId && wedding.plan === "free") {
    return fail("Thiệp phụ chưa được kích hoạt thanh toán.", 403);
  }

  const trialState = getWeddingTrialState({
    plan: wedding.plan,
    trial_plan: wedding.trialPlan,
    trial_expires_at: wedding.trialExpiresAt,
    public_view_count: wedding.publicViewCount,
  });
  if (trialState.isLocked) {
    return fail("Thiệp dùng thử đã hết hạn hoặc đạt giới hạn lượt xem.", 403);
  }
  if (trialState.effectivePlan === "free") {
    return fail("Link công khai chỉ khả dụng từ gói Standard trở lên.", 403);
  }

  return json(
    {
      slug: wedding.slug,
      templateId: wedding.templateId,
      plan: wedding.plan,
      content: wedding.content,
      events: wedding.events,
      photos: wedding.photos,
    },
    200,
    {
      "Cache-Control": "private, no-store",
    },
  );
});

