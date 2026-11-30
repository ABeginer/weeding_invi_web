import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAndroidChromeIntentUrl,
  buildLoginHref,
  isAndroidUserAgent,
  sanitizeReturnTo,
} from "../lib/auth-url.ts";

describe("Prompt 14 — Smart Auth0 Login URL & Android Intent Builder", () => {
  it("chống Open Redirect với các giá trị returnTo độc hại", () => {
    assert.equal(sanitizeReturnTo("//evil.com/phish"), "/dashboard");
    assert.equal(sanitizeReturnTo("https://evil.com"), "/dashboard");
    assert.equal(sanitizeReturnTo("javascript:alert(1)"), "/dashboard");
    assert.equal(sanitizeReturnTo("/\\evil.com"), "/dashboard");
    assert.equal(sanitizeReturnTo("/tao-thiep/luu?step=1"), "/tao-thiep/luu?step=1");
  });

  it("chỉ thêm connection=email khi vừa ở trong in-app WebView vừa bật cờ OTP", () => {
    assert.equal(
      buildLoginHref("/tao-thiep/luu", {
        inAppBrowser: true,
        preferEmailOtp: true,
      }),
      "/auth/login?connection=email&returnTo=%2Ftao-thiep%2Fluu",
    );

    assert.equal(
      buildLoginHref("/tao-thiep/luu", {
        inAppBrowser: false,
        preferEmailOtp: true,
      }),
      "/auth/login?returnTo=%2Ftao-thiep%2Fluu",
    );

    assert.equal(
      buildLoginHref("/tao-thiep/luu", {
        inAppBrowser: true,
        preferEmailOtp: false,
      }),
      "/auth/login?returnTo=%2Ftao-thiep%2Fluu",
    );

    assert.equal(
      buildLoginHref("https://evil.com", {
        inAppBrowser: true,
        preferEmailOtp: true,
      }),
      "/auth/login?connection=email&returnTo=%2Fdashboard",
    );
  });

  it("tạo đúng chuẩn Android Chrome intent:// URL và từ chối scheme không hợp lệ", () => {
    assert.equal(
      buildAndroidChromeIntentUrl("https://inviwedd.date/tao-thiep?template=vuon-o-liu"),
      "intent://inviwedd.date/tao-thiep?template=vuon-o-liu#Intent;scheme=https;package=com.android.chrome;end",
    );
    assert.equal(
      buildAndroidChromeIntentUrl("javascript:alert(1)"),
      null,
    );
    assert.equal(buildAndroidChromeIntentUrl("not-a-url"), null);
  });

  it("nhận diện chính xác Android User-Agent so với iOS Safari", () => {
    assert.equal(
      isAndroidUserAgent(
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Mobile Safari/537.36 Zalo/240501",
      ),
      true,
    );
    assert.equal(
      isAndroidUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo/240501",
      ),
      false,
    );
  });
});
