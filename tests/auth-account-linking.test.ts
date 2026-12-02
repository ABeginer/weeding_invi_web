import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  escapeIlikePattern,
  isVerifiedEmailProviderId,
  pickCanonicalUserId,
} from "../lib/server/auth-linking.ts";

describe("auth account linking (google-oauth2 <-> email OTP)", () => {
  it("chỉ chấp nhận provider xác minh email bắt buộc", () => {
    assert.equal(isVerifiedEmailProviderId("google-oauth2|109395999538270912894"), true);
    assert.equal(isVerifiedEmailProviderId("email|6b0d93bfb5aced131b35b7ea"), true);
    assert.equal(isVerifiedEmailProviderId("auth0|65f123456789"), false);
    assert.equal(isVerifiedEmailProviderId("facebook|12345"), false);
  });

  it("escape ký tự wildcard trong pattern ilike", () => {
    assert.equal(escapeIlikePattern("a_b%c\\d@gmail.com"), "a\\_b\\%c\\\\d@gmail.com");
  });

  it("khi đăng nhập bằng email| sẽ ánh xạ về google-oauth2| đang giữ thiệp", () => {
    const id = pickCanonicalUserId(
      "email|6b0d93bfb5aced131b35b7ea",
      "longthuan2703@gmail.com",
      [
        { id: "google-oauth2|109395999538270912894", email: "LongThuan2703@gmail.com" },
        { id: "email|6b0d93bfb5aced131b35b7ea", email: "longthuan2703@gmail.com" },
      ],
      "google-oauth2|109395999538270912894",
    );
    assert.equal(id, "google-oauth2|109395999538270912894");
  });

  it("khi tạo thiệp lần đầu bằng email| trong Zalo rồi đăng nhập Google vẫn giữ đúng owner_id đang có thiệp", () => {
    const id = pickCanonicalUserId(
      "google-oauth2|99999",
      "guest@gmail.com",
      [
        { id: "email|aaa111", email: "guest@gmail.com" },
        { id: "google-oauth2|99999", email: "guest@gmail.com" },
      ],
      "email|aaa111",
    );
    assert.equal(id, "email|aaa111");
  });

  it("không bao giờ gộp tài khoản auth0| (username/password)", () => {
    const id = pickCanonicalUserId(
      "email|6b0d93bfb5aced131b35b7ea",
      "victim@gmail.com",
      [{ id: "auth0|attacker", email: "victim@gmail.com" }],
      "auth0|attacker",
    );
    assert.equal(id, "email|6b0d93bfb5aced131b35b7ea");
  });
});
