import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PLAN_LIMITS } from "../config/plans.ts";
import {
  TRIAL_DURATION_DAYS,
  TRIAL_MAX_GUESTS,
  TRIAL_PUBLIC_VIEW_LIMIT,
  getWeddingTrialState,
  isLikelyCrawler,
} from "../lib/server/trial.ts";

describe("Prompt 13 — Standard 5-Day Trial & Soft-Lock Logic", () => {
  const NOW = Date.parse("2026-12-01T12:00:00.000Z");

  it("phân loại đúng 4 trạng thái trial (none, trial_active 1..5 ngày, trial_expired_time, trial_expired_views 49 vs 50)", () => {
    // 1. Free thường (none)
    const freeState = getWeddingTrialState({ plan: "free", trial_plan: null }, NOW);
    assert.equal(freeState.mode, "none");
    assert.equal(freeState.isTrial, false);
    assert.equal(freeState.effectivePlan, "free");

    // Đã thanh toán Standard (none)
    const paidState = getWeddingTrialState(
      {
        plan: "pro",
        trial_plan: "pro",
        trial_expires_at: new Date(NOW - 10_000).toISOString(),
        public_view_count: 99,
      },
      NOW,
    );
    assert.equal(paidState.mode, "none");
    assert.equal(paidState.isLocked, false);
    assert.equal(paidState.effectivePlan, "pro");

    // 2. Trial đang hoạt động ở mốc còn ~5 ngày và ở mốc 49 lượt xem (vẫn cho phép)
    const activeDay5 = getWeddingTrialState(
      {
        plan: "free",
        trial_plan: "pro",
        trial_expires_at: new Date(NOW + TRIAL_DURATION_DAYS * 86_400_000 - 1_000).toISOString(),
        public_view_count: 0,
      },
      NOW,
    );
    assert.equal(activeDay5.mode, "trial_active");
    assert.equal(activeDay5.daysRemaining, 5);
    assert.equal(activeDay5.effectivePlan, "pro");

    const activeDay1At49 = getWeddingTrialState(
      {
        plan: "free",
        trial_plan: "pro",
        trial_expires_at: new Date(NOW + 2 * 60 * 60 * 1000).toISOString(),
        public_view_count: 49,
      },
      NOW,
    );
    assert.equal(activeDay1At49.mode, "trial_active");
    assert.equal(activeDay1At49.daysRemaining, 1);
    assert.equal(activeDay1At49.publicViewsUsed, 49);
    assert.equal(activeDay1At49.isLocked, false);

    // 3. Chạm mốc 50 lượt xem -> khóa mềm theo views
    const lockedViews = getWeddingTrialState(
      {
        plan: "free",
        trial_plan: "pro",
        trial_expires_at: new Date(NOW + 2 * 86_400_000).toISOString(),
        public_view_count: TRIAL_PUBLIC_VIEW_LIMIT,
      },
      NOW,
    );
    assert.equal(lockedViews.mode, "trial_expired_views");
    assert.equal(lockedViews.isLocked, true);
    assert.equal(lockedViews.effectivePlan, "free");

    // 4. Hết hạn 5 ngày -> khóa mềm theo time
    const lockedTime = getWeddingTrialState(
      {
        plan: "free",
        trial_plan: "pro",
        trial_expires_at: new Date(NOW - 1).toISOString(),
        public_view_count: 10,
      },
      NOW,
    );
    assert.equal(lockedTime.mode, "trial_expired_time");
    assert.equal(lockedTime.isLocked, true);
    assert.equal(lockedTime.daysRemaining, 0);
  });

  it("không tính bot/crawler Zalo, Facebook, Googlebot vào lượt xem link chung", () => {
    assert.equal(
      isLikelyCrawler("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
      true,
    );
    assert.equal(
      isLikelyCrawler("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"),
      true,
    );
    assert.equal(isLikelyCrawler("ZaloPC-Preview/1.0"), true);
    assert.equal(isLikelyCrawler("ZaloBot/1.0"), true);

    assert.equal(
      isLikelyCrawler(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo/240501",
      ),
      false,
    );
  });

  it("tách biệt giới hạn 10 khách mời bản dùng thử Standard và 20 khách gói Free thường", () => {
    assert.equal(TRIAL_MAX_GUESTS, 10);
    assert.equal(PLAN_LIMITS.free.guests, 20);
  });
});
