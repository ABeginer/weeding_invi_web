import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CONCIERGE_ADDON_PRICE,
  calculateOrderTotalAmount,
  calculateUpgradeAmount,
} from "../lib/server/payments.ts";

describe("Prompt 03 — Order Bump Hỗ trợ làm hộ (+149.000đ)", () => {
  it("cộng đúng +149.000đ cho các luồng nâng cấp hợp lệ", () => {
    assert.equal(CONCIERGE_ADDON_PRICE, 149000);

    // free -> pro (159k)
    const proBase = calculateUpgradeAmount("free", "pro");
    assert.deepEqual(calculateOrderTotalAmount(proBase, { includeConcierge: false }), {
      totalAmount: 159000,
      conciergeFee: 0,
    });
    assert.deepEqual(calculateOrderTotalAmount(proBase, { includeConcierge: true }), {
      totalAmount: 308000,
      conciergeFee: 149000,
    });

    // free -> vip (399k)
    const vipBase = calculateUpgradeAmount("free", "vip");
    assert.deepEqual(calculateOrderTotalAmount(vipBase, { includeConcierge: false }), {
      totalAmount: 399000,
      conciergeFee: 0,
    });
    assert.deepEqual(calculateOrderTotalAmount(vipBase, { includeConcierge: true }), {
      totalAmount: 548000,
      conciergeFee: 149000,
    });

    // pro -> vip (240k)
    const upgradeDiff = calculateUpgradeAmount("pro", "vip");
    assert.deepEqual(calculateOrderTotalAmount(upgradeDiff, { includeConcierge: false }), {
      totalAmount: 240000,
      conciergeFee: 0,
    });
    assert.deepEqual(calculateOrderTotalAmount(upgradeDiff, { includeConcierge: true }), {
      totalAmount: 389000,
      conciergeFee: 149000,
    });
  });

  it("từ chối khi baseAmount không hợp lệ (null, <= 0, số thập phân)", () => {
    assert.equal(calculateOrderTotalAmount(null, { includeConcierge: true }), null);
    assert.equal(calculateOrderTotalAmount(0, { includeConcierge: true }), null);
    assert.equal(calculateOrderTotalAmount(-1000, { includeConcierge: true }), null);
    assert.equal(calculateOrderTotalAmount(159000.5, { includeConcierge: true }), null);
  });
});
