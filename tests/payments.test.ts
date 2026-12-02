import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  findOrderCode,
  newOrderCode,
  safeEqual,
} from "../lib/server/payments.ts";

describe("lib/server/payments.ts", () => {
  it("sinh mã đơn đúng định dạng INV-XXXXXX", () => {
    for (let i = 0; i < 20; i += 1) {
      const code = newOrderCode();
      assert.match(code, /^INV-[A-HJ-NP-Z2-9]{6}$/);
    }
  });

  it("tìm mã đơn trong nội dung chuyển khoản", () => {
    assert.equal(findOrderCode("CK INV-7K2QPM cam on"), "INV-7K2QPM");
    assert.equal(findOrderCode("inv 7k2qpm"), "INV-7K2QPM");
    assert.equal(findOrderCode("INV-7K2QPM"), "INV-7K2QPM");
    assert.equal(findOrderCode("khong co ma"), null);
  });

  it("safeEqual so sánh đúng và sai độ dài", () => {
    assert.equal(safeEqual("abc", "abc"), true);
    assert.equal(safeEqual("abc", "abd"), false);
    assert.equal(safeEqual("abc", "ab"), false);
  });
});
