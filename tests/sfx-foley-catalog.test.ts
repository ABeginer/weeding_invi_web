import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COVER_SFX_MAP, GIFT_SFX_MAP } from "../lib/sfx.ts";

const NEW_10_COVER_IDS = [
  "boarding-pass-tear",
  "newspaper-broadsheet-unfold",
  "pastel-chibi-envelope",
  "swiss-calendar-tear",
  "vellum-sketch-reveal",
  "crimson-brocade-trifold",
  "gothic-cathedral-doors",
  "lily-silk-ribbon",
  "chapel-candle-unfold",
  "cotton-book-unfold",
] as const;

const NEW_10_GIFT_IDS = [
  "aviation-pouch-gift",
  "press-parcel-gift",
  "chibi-ribbon-gift",
  "editorial-box-gift",
  "vellum-envelope-gift",
  "lacquer-red-gift",
  "cathedral-casket-gift",
  "lily-satin-gift",
  "wood-wax-gift",
  "cotton-minimal-gift",
] as const;

describe("lib/sfx.ts — đăng ký đầy đủ 10 Cover Foley & 10 Gift Foley mới", () => {
  it("đăng ký đủ 10 Cover Foley ID trong COVER_SFX_MAP", () => {
    for (const id of NEW_10_COVER_IDS) {
      assert.ok(COVER_SFX_MAP[id], `Thiếu ${id} trong COVER_SFX_MAP`);
    }
  });

  it("đăng ký đủ 10 Gift Foley ID trong GIFT_SFX_MAP", () => {
    for (const id of NEW_10_GIFT_IDS) {
      assert.ok(GIFT_SFX_MAP[id], `Thiếu ${id} trong GIFT_SFX_MAP`);
    }
  });
});
