import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeReferralCode,
  readReferralCodeFromCookieHeader,
  readReferralCodeFromRequest,
} from "../lib/server/referral.ts";
import {
  RETENTION_DAYS,
  RETENTION_DAYS_BY_PLAN,
  collectRetentionStorageKeys,
} from "../lib/server/storage-cleanup.ts";
import {
  isEmbeddedInAppBrowser,
  isInAppBrowserOrIos,
} from "../lib/export-boarding-pass.ts";
import { PLAN_LIMITS } from "../config/plans.ts";

describe("Fix-Bug Hardening & Regression Suite", () => {
  describe("08. B2B Referral Sanitization & Cookie Parsing", () => {
    it("chuẩn hóa mã ref hợp lệ về chữ thường và từ chối ký tự độc hại", () => {
      assert.equal(sanitizeReferralCode("Studio_Mimosa-01"), "studio_mimosa-01");
      assert.equal(sanitizeReferralCode("  AB  "), "ab");
      assert.equal(sanitizeReferralCode("a"), null);
      assert.equal(sanitizeReferralCode("bad/path"), null);
      assert.equal(sanitizeReferralCode("xss<script>"), null);
      assert.equal(sanitizeReferralCode("x".repeat(33)), null);
      assert.equal(sanitizeReferralCode(null), null);
    });

    it("đọc được mã giới thiệu từ Cookie header / Request", () => {
      assert.equal(
        readReferralCodeFromCookieHeader("foo=1; inviwedd_ref=Studio_HCM%2D9; bar=2"),
        "studio_hcm-9",
      );
      assert.equal(readReferralCodeFromCookieHeader("foo=1; inviwedd_ref=bad*val"), null);
      const req = new Request("https://inviwedd.date/api/orders", {
        headers: { cookie: "inviwedd_ref=Partner_2026" },
      });
      assert.equal(readReferralCodeFromRequest(req), "partner_2026");
    });
  });

  describe("05. Retention Plan Policy & IDOR-Guarded Storage Key Collection", () => {
    it("khai báo đúng thời hạn lưu trữ theo gói + ân hạn", () => {
      assert.equal(RETENTION_DAYS, 180);
      assert.equal(RETENTION_DAYS_BY_PLAN.free, 180);
      assert.equal(RETENTION_DAYS_BY_PLAN.pro, 760);
      assert.equal(RETENTION_DAYS_BY_PLAN.vip, 1125);
    });

    it("gom khóa R2 hợp lệ thuộc đúng wedding_id và chặn cross-tenant / demo asset", () => {
      const targetWeddingId = "11111111-1111-4111-8111-111111111111";
      const otherWeddingId = "99999999-9999-4999-8999-999999999999";
      const musicFileId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      const bgm2FileId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
      const storyFileId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
      const albumFileId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
      const stolenFileId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

      const keys = collectRetentionStorageKeys(
        [
          {
            id: targetWeddingId,
            content: {
              musicUrl: `/media/weddings/${targetWeddingId}/music/${musicFileId}.mp3`,
              music: {
                src: `/media/weddings/${targetWeddingId}/music/${bgm2FileId}.mp3`,
              },
              story: [
                {
                  imageUrl: `/media/weddings/${targetWeddingId}/story/${storyFileId}.webp`,
                },
                {
                  // Cross-tenant URL không thuộc targetWeddingId phải bị chặn (IDOR guard)
                  imageUrl: `/media/weddings/${otherWeddingId}/story/${stolenFileId}.webp`,
                },
              ],
              heroPhotoUrl: "/demo/vuon-o-liu/01_hero.webp",
            },
          },
        ],
        [
          {
            wedding_id: targetWeddingId,
            storage_key: `weddings/${targetWeddingId}/album/${albumFileId}.webp`,
          },
          {
            wedding_id: targetWeddingId,
            storage_key: `weddings/${otherWeddingId}/album/${stolenFileId}.webp`,
          },
        ],
      );

      assert.deepEqual(
        keys.sort(),
        [
          `weddings/${targetWeddingId}/album/${albumFileId}.webp`,
          `weddings/${targetWeddingId}/music/${musicFileId}.mp3`,
          `weddings/${targetWeddingId}/music/${bgm2FileId}.mp3`,
          `weddings/${targetWeddingId}/story/${storyFileId}.webp`,
        ],
      );
    });
  });

  describe("07. Embedded WebView Detection (Zalo / Facebook) vs Safari/Chrome", () => {
    it("chỉ cảnh báo Google OAuth trong in-app WebView, không chặn nhầm iOS Safari hoặc Desktop Chrome", () => {
      const zaloIosUa =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo/240501";
      const fbIosUa =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 [FBAN/FBIOS;FBAV/460.0.0.40.109]";
      const safariIosUa =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
      const desktopChromeUa =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

      assert.equal(isEmbeddedInAppBrowser(zaloIosUa), true);
      assert.equal(isEmbeddedInAppBrowser(fbIosUa), true);
      assert.equal(isEmbeddedInAppBrowser(safariIosUa), false);
      assert.equal(isEmbeddedInAppBrowser(desktopChromeUa), false);

      // isInAppBrowserOrIos vẫn giữ nguyên hành vi gồm cả iOS Safari (cho fallback <a download>)
      assert.equal(isInAppBrowserOrIos(safariIosUa), true);
    });
  });

  describe("01 & 02. Plan Labels & Album Photo Quotas (Free / Standard / Pro)", () => {
    it("khớp nhãn Standard / Pro và hạn mức Album QR (0 / 30 / 300)", () => {
      assert.equal(PLAN_LIMITS.free.label, "Miễn phí");
      assert.equal(PLAN_LIMITS.free.guests, 20);
      assert.equal(PLAN_LIMITS.free.photos.album, 0);

      assert.equal(PLAN_LIMITS.pro.label, "Standard");
      assert.equal(PLAN_LIMITS.pro.photos.album, 30);

      assert.equal(PLAN_LIMITS.vip.label, "Pro");
      assert.equal(PLAN_LIMITS.vip.photos.album, 300);
    });
  });
});
