import test from "node:test";
import assert from "node:assert/strict";
import { buildVietQrImageUrl, resolveVietnamBankName } from "../lib/banks.ts";
import { canExportInvitationVideo } from "../lib/video/video-plan.ts";
import { resolveMusicSrcForVideo } from "../lib/video/invitation-video-exporter.ts";

test("Xuất video thiệp 9:16 — chỉ mở ở gói Standard (pro) & Pro (vip) đã thanh toán", () => {
  assert.equal(canExportInvitationVideo("free"), false);
  assert.equal(canExportInvitationVideo("pro"), true);
  assert.equal(canExportInvitationVideo("vip"), true);
});

test("resolveMusicSrcForVideo chọn đúng nhạc custom hoặc preset mặc định", () => {
  assert.equal(
    resolveMusicSrcForVideo("custom", "https://cdn.example.com/song.mp3"),
    "https://cdn.example.com/song.mp3",
  );
  assert.equal(resolveMusicSrcForVideo("moonlight", null), "/media/moonlight.mp3");
  assert.equal(resolveMusicSrcForVideo(undefined, null), "/media/priority1.mp3");
});

test("resolveVietnamBankName chuyển mã BIN 6 số sang tên ngân hàng thân thiện", () => {
  assert.equal(resolveVietnamBankName("970422"), "MB Bank");
  assert.equal(resolveVietnamBankName("970436"), "Vietcombank");
  assert.equal(resolveVietnamBankName("970407"), "Techcombank");
  assert.equal(resolveVietnamBankName(""), "VietQR (payOS)");
  assert.equal(resolveVietnamBankName(null), "VietQR (payOS)");
  assert.equal(resolveVietnamBankName("Custom Bank"), "Custom Bank");
});

test("buildVietQrImageUrl tự động sinh URL VietQR từ tên ngân hàng và STK", () => {
  const url = buildVietQrImageUrl("Vietcombank", "0123456789", "NGUYEN VAN A");
  assert.equal(
    url,
    "https://img.vietqr.io/image/970436-0123456789-compact2.png?accountName=NGUYEN+VAN+A",
  );
  assert.equal(buildVietQrImageUrl("Unknown Bank", "0123456789"), null);
  assert.equal(buildVietQrImageUrl("MB Bank", "12"), null);
});
