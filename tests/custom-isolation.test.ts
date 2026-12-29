import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { filterPublicTemplates, normalizeCustomTheme } from "../lib/custom-theme.ts";

describe("Prompt 05 — Exclusive Custom Template Isolation & CustomTheme Sanitization", () => {
  it("filterPublicTemplates loại bỏ hoàn toàn mẫu có isPrivate: true", () => {
    const mockTemplates = [
      { id: "vuon-o-liu", isPrivate: false },
      { id: "custom-couple-private-test", isPrivate: true },
      { id: "ho-phach-mat-thu" },
    ];
    const publicOnly = filterPublicTemplates(mockTemplates);

    assert.deepEqual(
      publicOnly.map((t) => t.id),
      ["vuon-o-liu", "ho-phach-mat-thu"],
    );
  });

  it("các route công khai và sitemap đều lọc bỏ mẫu isPrivate", () => {
    const mauPageSrc = fs.readFileSync(
      path.resolve("app/mau/[templateId]/page.tsx"),
      "utf8",
    );
    const sitemapSrc = fs.readFileSync(path.resolve("app/sitemap.ts"), "utf8");
    const registrySrc = fs.readFileSync(
      path.resolve("templates/registry.ts"),
      "utf8",
    );
    const createWeddingSrc = fs.readFileSync(
      path.resolve("app/api/weddings/route.ts"),
      "utf8",
    );
    const patchContentSrc = fs.readFileSync(
      path.resolve("app/api/weddings/[id]/content/route.ts"),
      "utf8",
    );

    assert.match(mauPageSrc, /!t\.isPrivate/);
    assert.match(mauPageSrc, /tpl\.isPrivate/);
    assert.equal(sitemapSrc.includes("/mau/"), false);
    assert.match(registrySrc, /filterPublicTemplates/);
    assert.match(createWeddingSrc, /meta\.isPrivate/);
    assert.match(patchContentSrc, /delete mergedContent\.customTheme/);
  });

  it("normalizeCustomTheme chấp nhận hex color & URL an toàn, chặn data:image/svg+xml & javascript:", () => {
    const valid = normalizeCustomTheme({
      primaryColor: " #7A1C24 ",
      accentColor: "#B89B72",
      bgColor: "#fff",
      fontFamily: "Cormorant Garamond, serif",
      monogramUrl: "https://cdn.inviwedd.date/custom/monogram.webp",
    });

    assert.deepEqual(valid, {
      primaryColor: "#7A1C24",
      accentColor: "#B89B72",
      bgColor: "#fff",
      fontFamily: "Cormorant Garamond, serif",
      monogramUrl: "https://cdn.inviwedd.date/custom/monogram.webp",
    });

    const malicious = normalizeCustomTheme({
      primaryColor: "expression(alert(1))",
      accentColor: "#12345",
      bgColor: "red",
      fontFamily: "Arial;}</style><script>",
      monogramUrl: "data:image/svg+xml;utf8,<svg onload=alert(1)>",
    });

    assert.deepEqual(malicious, {
      fontFamily: "Arialstylescript",
    });

    assert.equal(
      normalizeCustomTheme({ monogramUrl: "javascript:alert(1)" }),
      undefined,
    );
    assert.equal(
      normalizeCustomTheme({ monogramUrl: "/media/../secret.png" }),
      undefined,
    );
  });
});
