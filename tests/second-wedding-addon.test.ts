import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SECOND_WEDDING_ADDON_PRICE,
  calculateSecondWeddingAmount,
} from "../lib/server/payments.ts";
import { filterDeletableStorageKeys } from "../lib/server/storage-cleanup.ts";

describe("Prompt 01 — Free Second Wedding (159k / 2 thiệp) & Shared R2 Protection", () => {
  it("miễn phí thiệp thứ 2 lên Standard (trả null, không tạo đơn thu 39k) và vẫn tính 240k khi nâng thiệp thứ 2 lên Pro", () => {
    assert.equal(SECOND_WEDDING_ADDON_PRICE, 0);
    assert.equal(calculateSecondWeddingAmount("pro", "free", "pro"), null);
    assert.equal(calculateSecondWeddingAmount("vip", "free", "pro"), null);
    assert.equal(calculateSecondWeddingAmount("pro", "pro", "vip"), 240000);
    assert.equal(calculateSecondWeddingAmount("vip", "pro", "vip"), 240000);
  });

  it("từ chối ưu đãi nếu thiệp cha là free hoặc nhân bản dây chuyền từ thiệp phụ", () => {
    assert.equal(calculateSecondWeddingAmount("free", "free", "pro"), null);
    assert.equal(calculateSecondWeddingAmount(null, "free", "pro"), null);
    assert.equal(
      calculateSecondWeddingAmount("pro", "free", "pro", { parentIsChild: true }),
      null,
    );
    assert.equal(calculateSecondWeddingAmount("pro", "vip", "pro"), null);
  });

  it("bảo vệ file R2 khi vẫn còn thiệp gốc hoặc thiệp phụ tham chiếu cùng storage_key", () => {
    const sharedKey1 = "weddings/11111111-1111-4111-8111-111111111111/gallery/aaaa.webp";
    const sharedKey2 = "weddings/11111111-1111-4111-8111-111111111111/banner/bbbb.webp";
    const unreferencedKey = "weddings/11111111-1111-4111-8111-111111111111/album/cccc.webp";

    const deletable = filterDeletableStorageKeys(
      [sharedKey1, sharedKey2, unreferencedKey, sharedKey1],
      [sharedKey1, sharedKey2],
    );

    assert.deepEqual(deletable, [unreferencedKey]);
  });
});
