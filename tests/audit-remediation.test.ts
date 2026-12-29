import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  buildInviteShareMessage,
  buildZaloDirectUrl,
  normalizeVietnameseZaloPhone,
} from "../config/share-templates.ts";
import { parseBulkGuestInput } from "../lib/guest-import.ts";
import { parseManualGuestPatch } from "../lib/guest-patch.ts";
import {
  createOgFontLoader,
  isSocialPreviewCrawler,
} from "../lib/og-fonts.ts";
import {
  signOgInviteParams,
  verifyOgInviteParams,
} from "../lib/share-pin.ts";
import {
  canWriteWedding,
  resolveWeddingAccessLevel,
} from "../lib/wedding-access.ts";

describe("Audit Remediation — 1.2 Zalo salutation & direct phone link", () => {
  it("buildInviteShareMessage generates etiquette-accurate text across all 4 RelationshipGroups", () => {
    const link = "https://inviwedd.date/m/abc123";

    const elder = buildInviteShareMessage("Chú Bảy", link, { relationshipGroup: "elder" });
    assert.match(elder, /Kính gửi Chú cùng Gia đình/);
    assert.ok(!elder.includes("vợ chồng mình"), "Must not use casual 'vợ chồng mình' for elder");
    assert.ok(elder.includes(link));

    const family = buildInviteShareMessage("Bác Ba", link, { relationshipGroup: "family" });
    assert.match(family, /Kính mời/);
    assert.ok(family.includes(link));

    const closeFriend = buildInviteShareMessage("Tuấn Anh", link, { relationshipGroup: "close_friend" });
    assert.ok(closeFriend.includes("Tuấn Anh"));
    assert.ok(closeFriend.includes(link));

    const peer = buildInviteShareMessage("Anh Hoàng", link, { relationshipGroup: "peer_formal" });
    assert.match(peer, /trân trọng/i);
    assert.ok(peer.includes(link));
  });

  it("buildInviteShareMessage honors custom host/guest pronouns", () => {
    const msg = buildInviteShareMessage("Cậu Tư", "https://inviwedd.date/m/xyz", {
      relationshipGroup: "elder",
      customPronounHost: "con",
      customPronounGuest: "Cậu Tư",
    });
    assert.ok(msg.includes("Cậu Tư"));
    assert.ok(msg.includes("con"));
  });

  it("normalizes Vietnamese mobile numbers strictly (^0[35789]\\d{8}$) and builds https://zalo.me/ URLs", () => {
    assert.equal(normalizeVietnameseZaloPhone("0912 345 678"), "0912345678");
    assert.equal(normalizeVietnameseZaloPhone("+84 912-345-678"), "0912345678");
    assert.equal(normalizeVietnameseZaloPhone("84912345678"), "0912345678");
    assert.equal(normalizeVietnameseZaloPhone("0388.123.456"), "0388123456");
    // Reject invalid prefixes, landlines, wrong lengths
    assert.equal(normalizeVietnameseZaloPhone("0281234567"), null);
    assert.equal(normalizeVietnameseZaloPhone("0123456789"), null);
    assert.equal(normalizeVietnameseZaloPhone("091234567"), null);
    assert.equal(normalizeVietnameseZaloPhone("09123456789"), null);
    assert.equal(normalizeVietnameseZaloPhone("12345"), null);
    assert.equal(normalizeVietnameseZaloPhone(null), null);

    assert.equal(buildZaloDirectUrl("+84 901 234 567"), "https://zalo.me/0901234567");
    assert.equal(buildZaloDirectUrl("02838221234"), null);
    assert.equal(buildZaloDirectUrl("invalid"), null);
  });

  it("parseBulkGuestInput detects Vietnamese duplicates across NFC and NFD Unicode forms", () => {
    const nfcExisting = ["Nguyễn Minh Quân".normalize("NFC")];
    const nfdInput = "Nguyễn Minh Quân".normalize("NFD");
    const result = parseBulkGuestInput(nfdInput, nfcExisting);
    assert.equal(result.duplicateExistingSkipped, 1);
    assert.equal(result.validItems.length, 0);
  });
});

describe("Audit Remediation — 1.1 Wedding Access & Editor/Ops permissions", () => {
  it("grants write access to owner, verified editor, and verified ops admin", () => {
    const owner = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "u1",
    });
    assert.equal(owner, "owner");
    assert.equal(canWriteWedding(owner), true);

    const editor = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "u2",
      emailVerified: true,
      collaboratorRole: "editor",
    });
    assert.equal(editor, "editor");
    assert.equal(canWriteWedding(editor), true);

    const opsAdmin = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "ops-1",
      emailVerified: true,
      opsRole: "admin",
    });
    assert.equal(opsAdmin, "editor");
    assert.equal(canWriteWedding(opsAdmin), true);
  });

  it("denies write access to viewer, unverified collaborator/ops, and strangers", () => {
    const viewer = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "u3",
      emailVerified: true,
      collaboratorRole: "viewer",
    });
    assert.equal(viewer, "viewer");
    assert.equal(canWriteWedding(viewer), false);

    const unverifiedEditor = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "u2",
      emailVerified: false,
      collaboratorRole: "editor",
    });
    assert.equal(unverifiedEditor, null);
    assert.equal(canWriteWedding(unverifiedEditor), false);

    const stranger = resolveWeddingAccessLevel({
      weddingOwnerId: "u1",
      userId: "u999",
      emailVerified: true,
    });
    assert.equal(stranger, null);
    assert.equal(canWriteWedding(stranger), false);
  });
});

describe("Audit Remediation — 1.4 Manual Guest RSVP status & plusOnes patch", () => {
  it("accepts valid statuses (including attending alias) and plusOnes 0..20", () => {
    const res1 = parseManualGuestPatch({ status: "accepted", plusOnes: 2 }, "pro");
    assert.equal(res1.ok, true);
    if (res1.ok) {
      assert.equal(res1.patch.status, "accepted");
      assert.equal(res1.patch.plus_ones, 2);
      assert.ok(typeof res1.patch.responded_at === "string");
    }

    const resAlias = parseManualGuestPatch({ status: "attending", plusOnes: 0 }, "free");
    assert.equal(resAlias.ok, true);
    if (resAlias.ok) {
      assert.equal(resAlias.patch.status, "accepted");
      assert.equal(resAlias.patch.plus_ones, 0);
    }

    const resPending = parseManualGuestPatch({ status: "pending" }, "free");
    assert.equal(resPending.ok, true);
    if (resPending.ok) {
      assert.equal(resPending.patch.status, "pending");
      assert.equal(resPending.patch.responded_at, null);
    }

    const resDeclined = parseManualGuestPatch({ status: "declined" }, "pro");
    assert.equal(resDeclined.ok, true);
    if (resDeclined.ok) {
      assert.equal(resDeclined.patch.status, "declined");
      assert.equal(resDeclined.patch.plus_ones, 0);
      assert.ok(typeof resDeclined.patch.responded_at === "string");
    }
  });

  it("rejects invalid status, out-of-range plusOnes, and non-VIP table assignment", () => {
    const badStatus = parseManualGuestPatch({ status: "maybe" }, "vip");
    assert.equal(badStatus.ok, false);

    const badPlusOnes = parseManualGuestPatch({ plusOnes: 25 }, "vip");
    assert.equal(badPlusOnes.ok, false);

    const negPlusOnes = parseManualGuestPatch({ plusOnes: -1 }, "vip");
    assert.equal(negPlusOnes.ok, false);

    const nonVipTable = parseManualGuestPatch({ tableNumber: "Bàn 08" }, "pro");
    assert.equal(nonVipTable.ok, false);
    if (!nonVipTable.ok) {
      assert.equal(nonVipTable.status, 403);
    }
  });
});

describe("Audit Remediation — Group 2 OG font retry cache, crawler detection & SEO routes", () => {
  it("does NOT cache failed/null font fetches and retries until both succeed", async () => {
    let calls = 0;
    const loader = createOgFontLoader(async () => {
      calls += 1;
      // First two calls (attempt 1) fail
      if (calls <= 2) return null;
      return new ArrayBuffer(8);
    });

    const first = await loader();
    assert.equal(first.serif, null);
    assert.equal(first.sans, null);
    assert.equal(calls, 2);

    // Second invocation MUST retry instead of returning cached nulls
    const second = await loader();
    assert.ok(second.serif instanceof ArrayBuffer);
    assert.ok(second.sans instanceof ArrayBuffer);
    assert.equal(calls, 4);

    // Third invocation uses cache (no more fetcher calls)
    const third = await loader();
    assert.equal(third, second);
    assert.equal(calls, 4);
  });

  it("identifies Zalo & major social preview crawlers", () => {
    assert.equal(isSocialPreviewCrawler("ZaloPC-win32-24v1"), true);
    assert.equal(isSocialPreviewCrawler("facebookexternalhit/1.1"), true);
    assert.equal(isSocialPreviewCrawler("TelegramBot (like TwitterBot)"), true);
    assert.equal(isSocialPreviewCrawler("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)"), false);
    assert.equal(isSocialPreviewCrawler(null), false);
  });

  it("signs and verifies OG invite params with optional salutation prefix and preserves legacy HMAC compatibility", async () => {
    const legacyParams = {
      couple: "Minh Quân & Khánh Vân",
      guest: "Chú Bảy",
      date: "20.03.2027",
      style: "olive",
    };
    const legacySig = await signOgInviteParams(legacyParams);
    assert.equal(await verifyOgInviteParams(legacyParams, legacySig), true);
    assert.equal(await verifyOgInviteParams({ ...legacyParams, prefix: undefined }, legacySig), true);

    const paramsWithPrefix = {
      ...legacyParams,
      style: "burgundy",
      prefix: "Trân trọng kính mời",
    };
    const sig = await signOgInviteParams(paramsWithPrefix);
    assert.equal(await verifyOgInviteParams(paramsWithPrefix, sig), true);
    assert.equal(
      await verifyOgInviteParams({ ...paramsWithPrefix, prefix: "Thân mời" }, sig),
      false,
    );
  });

  it("clone-second route preserves parent owner_id and copies events & wedding_collaborators", () => {
    const cloneSrc = fs.readFileSync(
      path.join(process.cwd(), "app/api/weddings/[id]/clone-second/route.ts"),
      "utf8",
    );
    assert.ok(cloneSrc.includes("owner_id: parent.owner_id"));
    assert.ok(cloneSrc.includes('.from("events")'));
    assert.ok(cloneSrc.includes('.from("wedding_collaborators")'));
  });

  it("robots.ts allows /api/og/ and /media/, and sitemap.ts excludes /mau-thiep and /mau/", () => {
    const robotsSrc = fs.readFileSync(path.join(process.cwd(), "app/robots.ts"), "utf8");
    assert.ok(robotsSrc.includes('"/api/og/"'), "robots.ts must allow /api/og/");
    assert.ok(robotsSrc.includes('"/media/"'), "robots.ts must allow /media/");
    // /media/ must only appear inside allow, not disallow
    const disallowIdx = robotsSrc.indexOf("disallow:");
    assert.equal(robotsSrc.indexOf('"/media/"', disallowIdx), -1, "/media/ must not be in disallow");

    const sitemapSrc = fs.readFileSync(path.join(process.cwd(), "app/sitemap.ts"), "utf8");
    assert.ok(!sitemapSrc.includes('"/mau-thiep"'), "sitemap.ts must not include 307 redirect /mau-thiep");
    assert.ok(!sitemapSrc.includes("/mau/${"), "sitemap.ts must not include noindex /mau/[templateId]");
  });
});
