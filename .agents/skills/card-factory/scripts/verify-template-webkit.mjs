import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("c:\\Users\\thuan.ton\\Desktop\\wedding_invi_web\\package.json");
const { webkit } = require("playwright");
const sharp = require("sharp");

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key.startsWith("--")) {
      const name = key.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[name] = val;
    }
  }
  return args;
}

async function waitForImages(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
          setTimeout(res, 5000);
        });
      }),
    );
  });
}

async function hideOuterChrome(page) {
  await page.addStyleTag({
    content: `
      header,
      nextjs-portal,
      [data-nextjs-toast],
      [data-nextjs-dialog-overlay],
      .fixed.bottom-0,
      .sticky.top-0,
      div.fixed.z-40,
      div.fixed.z-50 {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    `,
  });
  await page.evaluate(() => {
    document.querySelectorAll("button, a").forEach((el) => {
      const txt = (el.textContent || "").trim();
      if (
        txt.includes("Quay lại mẫu") ||
        txt.includes("Dùng thử mẫu") ||
        txt.includes("Tự cuộn") ||
        txt.includes("Tạm dừng")
      ) {
        let p = el;
        while (p && p.parentElement && p.parentElement.tagName !== "BODY") {
          const cls = String(p.className || "");
          if (cls.includes("fixed") || cls.includes("sticky")) {
            p.style.display = "none";
            break;
          }
          p = p.parentElement;
        }
        el.style.display = "none";
      }
    });
  });
}

async function run() {
  const args = parseArgs(process.argv);
  const templateId = args.id;
  if (!templateId) {
    console.error("Usage: node verify-template-webkit.mjs --id <template-id> [--open-ms 2500] [--base-url http://localhost:3000] [--out <dir>] [--skip-cover]");
    process.exit(1);
  }

  const baseUrl = (args["base-url"] || "http://localhost:3000").replace(/\/+$/, "");
  const openMs = Number(args["open-ms"] || 2500);
  const outDir = path.resolve(args.out || path.join(process.cwd(), "scratch", `qa_${templateId}`));
  const publicDir = path.join("c:\\Users\\thuan.ton\\Desktop\\wedding_invi_web\\public\\templates", templateId);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await webkit.launch({ headless: true });
  const report = {
    templateId,
    profiles: {},
    pauseCheck: null,
    domAudit: null,
    interactions: {},
    homeOverflow: null,
    consoleErrors: [],
    failedReqs: [],
  };

  // =========================================================================
  // 1. TEST 4 REAL IPHONE & PREVIEW PROFILES (WITH URL-BAR RESIZE SIMULATION)
  // =========================================================================
  const profiles = [
    { name: "phoneframe_375x760", w: 375, h: 760, resizeToH: 760, url: `${baseUrl}/mau/${templateId}?embed=1` },
    { name: "safari_664", w: 390, h: 664, resizeToH: 760, url: `${baseUrl}/mau/${templateId}?embed=1` },
    { name: "messenger_680", w: 390, h: 680, resizeToH: 790, url: `${baseUrl}/mau/${templateId}?embed=1` },
    { name: "promax_830", w: 430, h: 830, resizeToH: 910, url: `${baseUrl}/mau/${templateId}?embed=1` },
  ];

  for (const p of profiles) {
    const ctx = await browser.newContext({
      viewport: { width: p.w, height: p.h },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error") report.consoleErrors.push(`${p.name}: ${m.text()}`); });
    page.on("pageerror", (e) => report.consoleErrors.push(`${p.name}: ${e.message}`));
    page.on("response", (r) => {
      if (r.status() >= 400 && !r.url().includes("_next/static/chunks/")) {
        report.failedReqs.push(`${p.name}: ${r.status()} ${r.url()}`);
      }
    });

    await page.goto(p.url, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForSelector('[data-cover-open="true"]', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await waitForImages(page);
    await page.waitForTimeout(300);

    const closed = await page.evaluate(() => {
      const hero = document.getElementById("hero");
      const btn = document.querySelector('[data-cover-open="true"]');
      return {
        vpH: window.innerHeight,
        heroH: Math.round(hero?.getBoundingClientRect().height || 0),
        btnBottom: Math.round(btn?.getBoundingClientRect().bottom || 0),
        btnInViewport: (btn?.getBoundingClientRect().bottom || 9999) <= window.innerHeight - 16,
      };
    });
    await page.screenshot({ path: path.join(outDir, `${p.name}_closed.png`) });

    const start = Date.now();
    await page.locator('[data-cover-open="true"]').click();

    // Capture mid-open frame on safari_664
    if (p.name === "safari_664") {
      await page.waitForTimeout(Math.max(0, Math.round(openMs * 0.4) - (Date.now() - start)));
      await page.screenshot({ path: path.join(outDir, `${p.name}_mid_open.png`) });
    }

    await page.waitForTimeout(Math.max(0, openMs + 120 - (Date.now() - start)));
    const openedPre = await page.evaluate(() => ({
      heroH: Math.round(document.getElementById("hero")?.getBoundingClientRect().height || 0),
    }));
    await page.screenshot({ path: path.join(outDir, `${p.name}_opened.png`) });

    // Simulate iOS Safari / Messenger URL bar collapsing on scroll
    if (p.resizeToH !== p.h) {
      await page.setViewportSize({ width: p.w, height: p.resizeToH });
      await page.waitForTimeout(250);
    }
    const openedPost = await page.evaluate(() => ({
      vpH: window.innerHeight,
      heroH: Math.round(document.getElementById("hero")?.getBoundingClientRect().height || 0),
    }));

    report.profiles[p.name] = {
      closed,
      deltaHandoff: openedPre.heroH - closed.heroH,
      heroShiftOnUrlBarResize: openedPost.heroH - openedPre.heroH,
    };

    await ctx.close();
  }

  // =========================================================================
  // 2. FULL FUNCTIONAL, 0.5s PAUSE, 10-SECTION AUDIT & CLEAN COVER.WEBP (390x844)
  // =========================================================================
  const ctxMain = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctxMain.newPage();
  page.on("console", (m) => { if (m.type() === "error") report.consoleErrors.push(`main: ${m.text()}`); });
  page.on("pageerror", (e) => report.consoleErrors.push(`main: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("_next/static/chunks/")) {
      report.failedReqs.push(`main: ${r.status()} ${r.url()}`);
    }
  });

  await page.goto(`${baseUrl}/mau/${templateId}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector('[data-cover-open="true"]', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await waitForImages(page);
  await page.waitForTimeout(350);

  const openStart = Date.now();
  await page.locator('[data-cover-open="true"]').click();

  // Check exact 0.5s pause before auto-scroll
  await page.waitForTimeout(Math.max(0, openMs + 50 - (Date.now() - openStart)));
  const yAfterOpen = await page.evaluate(() => Math.round(window.scrollY || 0));
  await page.waitForTimeout(Math.max(0, openMs + 380 - (Date.now() - openStart)));
  const yDuringPause = await page.evaluate(() => Math.round(window.scrollY || 0));
  await page.waitForTimeout(Math.max(0, openMs + 950 - (Date.now() - openStart)));
  const yAfterPause = await page.evaluate(() => Math.round(window.scrollY || 0));
  report.pauseCheck = { yAfterOpen, yDuringPause, yAfterPause };

  // Stop auto-scroll cleanly
  await page.touchscreen.tap(195, 420);
  await page.waitForTimeout(200);

  // Capture clean cover.webp & cover-sm.webp
  if (!args["skip-cover"]) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await hideOuterChrome(page);
    await page.waitForTimeout(250);
    const cleanHeroPath = path.join(outDir, "hero_clean_for_cover.png");
    await page.locator("#hero").screenshot({ path: cleanHeroPath, animations: "disabled" });
    fs.mkdirSync(publicDir, { recursive: true });
    await sharp(cleanHeroPath)
      .resize(600, null, { withoutEnlargement: true })
      .webp({ quality: 86 })
      .toFile(path.join(publicDir, "cover.webp"));
    await sharp(cleanHeroPath)
      .resize(360, null, { withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(publicDir, "cover-sm.webp"));
  }

  // Visit every canonical section & capture key screenshots
  const visit = async (sel, file) => {
    if ((await page.locator(sel).count()) === 0) return false;
    await page.evaluate((s) => {
      document.querySelector(s)?.scrollIntoView({ behavior: "instant", block: "start" });
      window.dispatchEvent(new Event("scroll"));
    }, sel);
    await page.waitForTimeout(950);
    await waitForImages(page);
    if (file) await page.screenshot({ path: path.join(outDir, file) });
    return true;
  };

  await visit("#family", "sec_family.png");
  await visit("#map", null);
  await visit("#story", null);
  await visit("#dresscode", "sec_dresscode.png");
  await visit("#calendar", null);

  // Gift modal interaction
  const hasGift = await visit("#gift", null);
  if (hasGift) {
    const giftBtn = page.locator('#gift button').first();
    if (await giftBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await giftBtn.click({ force: true });
      await page.waitForTimeout(1600);
      report.interactions.giftModalOpened = await page.locator('[role="dialog"]').first().isVisible({ timeout: 1500 }).catch(() => false);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
    }
  }

  await visit('[data-section="rsvp"], #rsvp', null);
  const hasAlbum = await visit("#album", "sec_album.png");
  if (hasAlbum) {
    const photoBtn = page.locator('#album button[aria-label*="Xem ảnh"]').first();
    if (await photoBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await photoBtn.click({ force: true });
      await page.waitForTimeout(450);
      report.interactions.lightboxOpened = await page.locator('[role="dialog"], button[aria-label*="Đóng"]').first().isVisible({ timeout: 1500 }).catch(() => false);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
    }
  }

  await visit("#albumQr", null);
  await visit("#closing", "sec_closing.png");

  report.domAudit = await page.evaluate(() => {
    const h2s = Array.from(document.querySelectorAll("main h2"));
    const stuckH2 = h2s
      .filter((h) => {
        let el = h;
        while (el && el !== document.body) {
          if (parseFloat(getComputedStyle(el).opacity) < 0.9) return true;
          el = el.parentElement;
        }
        return false;
      })
      .map((h) => h.textContent?.trim());
    const brokenImgs = Array.from(document.querySelectorAll("img"))
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute("src"));
    const rsvpCount = document.querySelectorAll("#rsvp").length;
    const albumQrEl = document.getElementById("albumQr");
    const closingEl = document.getElementById("closing");
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return {
      totalH2: h2s.length,
      stuckH2,
      rsvpCount,
      albumQrInsideFooter: albumQrEl && closingEl ? closingEl.contains(albumQrEl) : null,
      overflow,
      brokenImgs,
    };
  });

  // Home Coverflow overflow check
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(600);
  report.homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  console.log("=== BESPOKE TEMPLATE WEBKIT QA REPORT ===");
  console.log(JSON.stringify(report, null, 2));

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
