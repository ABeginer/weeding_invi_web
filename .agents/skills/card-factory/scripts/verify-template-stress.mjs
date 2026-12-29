import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("c:\\Users\\thuan.ton\\Desktop\\wedding_invi_web\\package.json");
const { webkit } = require("playwright");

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

async function main() {
  const args = parseArgs(process.argv);
  const templateId = args.id;
  if (!templateId) {
    console.error("Usage: node verify-template-stress.mjs --id <template-id> [--base-url http://localhost:3000] [--out <dir>] [--photo /photos/hero2.webp]");
    process.exit(1);
  }

  const baseUrl = (args["base-url"] || "http://localhost:3000").replace(/\/+$/, "");
  const samplePhoto = args.photo || "/photos/hero2.webp";
  const outDir = path.resolve(args.out || path.join(process.cwd(), "scratch", `stress_${templateId}`));
  fs.mkdirSync(outDir, { recursive: true });

  const stressConfig = {
    hostFirst: "bride",
    couple: {
      groomName: "Minh Khang",
      brideName: "Như Quỳnh",
      groomFullName: "Trần Hoàng Minh Khang",
      brideFullName: "Nguyễn Thị Như Quỳnh",
      groomParents: "Ông Trần Quốc Tuấn & Bà Lê Thị Hương",
      brideParents: "Ông Nguyễn Minh Đức & Bà Phạm Hồng Nhung",
    },
    events: [
      {
        id: "ev-no-map",
        title: "Lễ Thành Hôn",
        startsAt: "2027-06-15T10:00:00+07:00",
        lunarDate: "11 tháng 05 năm Đinh Mùi",
        venueName: "Nhà hàng Hoa Viên",
        venueAddress: "12 Đường Hoa Giấy, Quận 3, TP. Hồ Chí Minh",
        mapEmbedUrl: null,
        mapDirectionsUrl: null,
        position: 0,
      },
    ],
    story: [
      {
        year: "2019",
        title: "Buổi gặp đầu tiên",
        content: "Kiểm tra ảnh lỗi 404 từ SSR phải tự rơi về tranh minh họa dự phòng.",
        imageUrl: `/templates/${templateId}/khong-ton-tai.webp`,
      },
      {
        year: "2022",
        title: "Kỷ niệm chiều mưa",
        content: "Cùng nhau đi qua những buổi chiều mưa nhỏ thật bình yên.",
        imageUrl: null,
      },
      {
        year: "2026",
        title: "Về chung một nhà",
        content: "Lời hẹn ước trọn đời trước hai gia đình.",
        imageUrl: null,
      },
    ],
    photos: {
      heroUrl: samplePhoto,
      groomUrl: samplePhoto,
      brideUrl: samplePhoto,
      gallery: Array.from({ length: 10 }, (_, i) => ({
        id: `stress-g-${i}`,
        url: samplePhoto,
        alt: `Ảnh cưới ${i + 1}`,
      })),
    },
  };

  const b64 = Buffer.from(JSON.stringify(stressConfig), "utf-8").toString("base64");
  const browser = await webkit.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto(
    `${baseUrl}/qa/${encodeURIComponent(templateId)}?opened=1&contained=0&config=${encodeURIComponent(b64)}`,
    { waitUntil: "networkidle", timeout: 60000 },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);

  const selectors = [
    "#family",
    "#map",
    "#story",
    "#dresscode",
    "#calendar",
    "#gift",
    '[data-section="rsvp"], #rsvp',
    "#album",
    "#albumQr",
    "#closing",
  ];
  for (const sel of selectors) {
    await page.evaluate((s) => {
      document.querySelector(s)?.scrollIntoView({ behavior: "instant", block: "start" });
      window.dispatchEvent(new Event("scroll"));
    }, sel);
    await page.waitForTimeout(550);
  }

  const dom = await page.evaluate(() => {
    const familyHeaders = Array.from(document.querySelectorAll("#family p"))
      .map((p) => p.textContent?.trim())
      .filter((t) => t === "Nhà Gái" || t === "Nhà Trai");
    const mapBtnCount = document.querySelectorAll('#map a[href*="maps"]').length;
    const albumImgs = document.querySelectorAll("#album img").length;
    const albumPlus =
      Array.from(document.querySelectorAll("#album span"))
        .map((s) => s.textContent?.trim())
        .find((t) => t && /^\+\d+$/.test(t)) || null;
    const rsvpCount = document.querySelectorAll("#rsvp").length;
    const albumQrEl = document.getElementById("albumQr");
    const closingEl = document.getElementById("closing");
    const stuckH2 = Array.from(document.querySelectorAll("main h2, h2"))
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
    const order = Array.from(
      document.querySelectorAll(
        '#family, #map, #story, #dresscode, #calendar, #gift, [data-section="rsvp"], #album, #albumQr, #closing',
      ),
    ).map((el) => ({
      id: el.id || el.getAttribute("data-section"),
      order: getComputedStyle(el).order,
    }));
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return {
      familyHeaders,
      mapBtnCount,
      albumImgs,
      albumPlus,
      rsvpCount,
      hasClosingId: Boolean(closingEl),
      albumQrInsideFooter: albumQrEl && closingEl ? closingEl.contains(albumQrEl) : null,
      stuckH2,
      brokenImgs,
      order,
      overflow,
    };
  });

  // Capture stress screenshots for mandatory visual inspection
  for (const [sel, file] of [
    ["#family", "stress_family.png"],
    ["#map", "stress_map.png"],
    ["#story", "stress_story.png"],
    ["#album", "stress_album.png"],
  ]) {
    const exists = await page.locator(sel).count();
    if (exists > 0) {
      await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: "instant", block: "start" }), sel);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(outDir, file) });
    }
  }

  // Gift modal interaction (1600ms accommodates 700ms gift animation + modal fade)
  let giftModalOpened = null;
  if ((await page.locator("#gift button").count()) > 0) {
    await page.evaluate(() => document.querySelector("#gift")?.scrollIntoView({ behavior: "instant", block: "start" }));
    await page.waitForTimeout(250);
    await page.locator("#gift button").first().click({ force: true });
    await page.waitForTimeout(1600);
    giftModalOpened = await page.locator('[role="dialog"]').first().isVisible().catch(() => false);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }

  // Album Lightbox open & Escape close
  let lightboxOpened = null;
  let lightboxClosed = null;
  if ((await page.locator("#album button").count()) > 0) {
    await page.evaluate(() => document.querySelector("#album")?.scrollIntoView({ behavior: "instant", block: "start" }));
    await page.waitForTimeout(250);
    await page.locator("#album button").first().click({ force: true });
    await page.waitForTimeout(450);
    lightboxOpened = await page.locator('button[aria-label*="Đóng"]').first().isVisible().catch(() => false);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    lightboxClosed = !(await page.locator('button[aria-label*="Đóng"]').first().isVisible().catch(() => false));
  }

  // Catalog check (/thiep-cuoi)
  await page.goto(`${baseUrl}/thiep-cuoi`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(500);
  const catalog = await page.evaluate((tid) => ({
    hasCard: Boolean(document.querySelector(`img[src*="/templates/${tid}/cover"]`)),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }), templateId);

  // Builder check (/tao-thiep?template=<id>)
  await page.goto(`${baseUrl}/tao-thiep?template=${encodeURIComponent(templateId)}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(400);
  const builder = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));

  console.log("=== BESPOKE TEMPLATE STRESS QA REPORT ===");
  console.log(
    JSON.stringify(
      {
        templateId,
        ...dom,
        giftModalOpened,
        lightboxOpened,
        lightboxClosed,
        catalog,
        builder,
        pageErrors,
      },
      null,
      2,
    ),
  );

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
