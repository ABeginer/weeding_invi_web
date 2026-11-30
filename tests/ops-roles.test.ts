import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getOpsHomePath,
  isOpsPathAllowed,
  isOpsRole,
  isValidOpsEmail,
  normalizeOpsEmail,
} from "../lib/ops-roles.ts";

describe("lib/ops-roles.ts", () => {
  it("chuẩn hoá email để so khớp role", () => {
    assert.equal(normalizeOpsEmail("  Admin@Example.COM "), "admin@example.com");
    assert.equal(normalizeOpsEmail(null), "");
    assert.equal(normalizeOpsEmail(undefined), "");
  });

  it("chỉ nhận email hợp lệ", () => {
    assert.equal(isValidOpsEmail("a@b.co"), true);
    assert.equal(isValidOpsEmail("  A@B.CO "), true);
    assert.equal(isValidOpsEmail("khong-phai-email"), false);
    assert.equal(isValidOpsEmail("@b.co"), false);
    assert.equal(isValidOpsEmail("a@b"), false);
    assert.equal(isValidOpsEmail(""), false);
  });

  it("chỉ nhận role admin", () => {
    assert.equal(isOpsRole("admin"), true);
    assert.equal(isOpsRole("designer"), false);
    assert.equal(isOpsRole("owner"), false);
    assert.equal(isOpsRole(null), false);
  });

  it("admin vào được mọi path ops", () => {
    assert.equal(isOpsPathAllowed("admin", "/ops"), true);
    assert.equal(isOpsPathAllowed("admin", "/ops/users"), true);
    assert.equal(isOpsPathAllowed("admin", "/ops/roles"), true);
    assert.equal(isOpsPathAllowed("admin", "/ops/weddings"), true);
  });

  it("trang mặc định theo role", () => {
    assert.equal(getOpsHomePath("admin"), "/ops");
  });
});
