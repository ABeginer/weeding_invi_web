/**
 * Quay UI FULL MÀN HÌNH 9:16 30fps CFR ĐỒNG BỘ CLOCK (`page.clock.install()` + `fastForward(1000/30)`):
 * - Viewport 540x960 @ --force-device-scale-factor=2 => 1080x1920, isMobile: true, hasTouch: true (0 dính :hover).
 * - Khóa CSS `scroll-behavior: auto !important;`, gọi `page.mouse.move(0, 0)` trước mỗi chặng cuộn.
 * - Cuộn `easeInOutSine` tốc độ đều 400 px/s (350-450 px/s, tối thiểu 1100ms/chặng).
 * - Đồng hồ đếm ngược chạy chuẩn xác từng 1.000 giây (0 nhảy cóc, 0 flickering).
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const ROOT = process.cwd();
const SKILL_DIR = path.join(ROOT, ".agents", "skills", "inviwedd-auto-reels");
const DEFAULT_AD_PHOTOS_ROOT = path.join(SKILL_DIR, "assets", "ad-photos");
const FPS = 30;
const FRAME_MS = 1000 / FPS;
const PX_PER_SEC = 400; // Nằm gọn trong dải 350-450 px/s
const MIN_SCROLL_MS = 1100;

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith("--")) {
      const key = k.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    }
  }
  return args;
}

function resolveBinary(name) {
  const envKey = name === "ffmpeg" ? "FFMPEG_PATH" : "FFPROBE_PATH";
  if (process.env[envKey] && fs.existsSync(process.env[envKey])) return process.env[envKey];
  const which = spawnSync("where.exe", [name], { encoding: "utf-8" });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim().split(/\r?\n/)[0];
  const localApp = process.env.LOCALAPPDATA || "";
  const pkgRoot = path.join(localApp, "Microsoft", "WinGet", "Packages");
  if (fs.existsSync(pkgRoot)) {
    const stack = [pkgRoot];
    while (stack.length > 0) {
      const cur = stack.pop();
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.name.toLowerCase() === `${name}.exe`) return full;
      }
    }
  }
  throw new Error(`Không tìm thấy ${name}.exe`);
}

function loadTemplateMetaFromRegistry(slugArg, nameArg) {
  const regPath = path.join(ROOT, "templates", "registry.ts");
  if (!fs.existsSync(regPath)) {
    throw new Error(`Không tìm thấy templates/registry.ts tại ${regPath}`);
  }
  const src = fs.readFileSync(regPath, "utf-8");
  const blockRegex = /\{\s*id:\s*"([^"]+)"[\s\S]*?(?=\n\s*\},\s*\n\s*\{|\n\s*\},?\s*\n\];)/g;
  const entries = [];
  for (const m of src.matchAll(blockRegex)) {
    const block = m[0];
    const id = m[1];
    const nameMatch = block.match(/name:\s*"([^"]+)"/);
    const subMatch = block.match(/subtitle:\s*"([^"]+)"/);
    entries.push({ id, name: nameMatch?.[1] || id, subtitle: subMatch?.[1] || "" });
  }

  let found = null;
  if (slugArg) {
    const normalized = slugArg.trim().toLowerCase().replace(/_/g, "-");
    found = entries.find((e) => e.id === normalized);
  }
  if (!found && nameArg) {
    const normName = nameArg.trim().toLowerCase();
    found = entries.find((e) => e.name.toLowerCase() === normName);
  }
  if (!found) {
    throw new Error(`Không tìm thấy mẫu (${slugArg || nameArg || "rỗng"}) trong templates/registry.ts`);
  }
  return found;
}

function resolveTemplateRoute(slug, liveSlug) {
  const qaPage = path.join(ROOT, "app", "qa", "[slug]", "page.tsx");
  const wPage = path.join(ROOT, "app", "w", "[slug]", "page.tsx");
  const mauPage = path.join(ROOT, "app", "mau", "[templateId]", "page.tsx");

  if (liveSlug) {
    if (!fs.existsSync(wPage)) throw new Error(`Không tìm thấy route ${wPage}`);
    return { kind: "live", routePattern: "/w/[slug]", path: `/w/${encodeURIComponent(liveSlug)}` };
  }
  if (fs.existsSync(qaPage)) {
    return { kind: "qa", routePattern: "/qa/[slug]", path: `/qa/${encodeURIComponent(slug)}` };
  }
  if (fs.existsSync(mauPage)) {
    return { kind: "mau", routePattern: "/mau/[templateId]", path: `/mau/${encodeURIComponent(slug)}` };
  }
  throw new Error("Không tìm thấy route Next.js (/qa/[slug] hoặc /mau/[templateId]) trong codebase.");
}

function discoverAdPhotos(slug, customDir) {
  const dirs = [];
  if (customDir) dirs.push(path.resolve(ROOT, customDir));
  dirs.push(path.join(DEFAULT_AD_PHOTOS_ROOT, slug));
  dirs.push(DEFAULT_AD_PHOTOS_ROOT);

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
      .sort((a, b) => a.localeCompare(b));
    if (files.length > 0) {
      return files.map((f) => ({ fileName: f, absPath: path.join(dir, f) }));
    }
  }
  return [];
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".webp") return "image/webp";
  if (ext === ".png") return "image/png";
  return "image/jpeg";
}

async function launchChromium2x() {
  const launchArgs = [
    "--disable-blink-features=AutomationControlled",
    "--force-device-scale-factor=2",
  ];
  const candidates = [
    { headless: true, args: launchArgs },
    { headless: true, channel: "chrome", args: launchArgs },
    { headless: true, channel: "msedge", args: launchArgs },
  ];
  let lastErr;
  for (const opts of candidates) {
    try {
      return await chromium.launch(opts);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

/**
 * Bộ ghi 30fps đồng bộ tuyệt đối với page.clock:
 * Mỗi frame tua đúng 1000/30 ms trước khi chụp PNG 1080x1920 -> 0 lệch đồng hồ, 0 flickering, chuẩn yuv420p.
 */
class ClockLocked30FpsRecorder {
  constructor(ffmpegBin, page, cdp, outMp4Path) {
    this.page = page;
    this.cdp = cdp;
    this.outMp4Path = outMp4Path;
    this.framesWritten = 0;

    this.ff = spawn(
      ffmpegBin,
      [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-r",
        String(FPS),
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-pix_fmt",
        "yuv420p",
        outMp4Path,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    this.ffErr = "";
    this.ff.stderr.on("data", (d) => (this.ffErr += d.toString()));
    this.ffDone = new Promise((resolve, reject) =>
      this.ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(this.ffErr)))),
    );
  }

  currentTimeSec() {
    return Number((this.framesWritten / FPS).toFixed(3));
  }

  async stepFrame() {
    await this.page.clock.fastForward(FRAME_MS);
    await this.page.evaluate((dt) => {
      for (const anim of document.getAnimations()) {
        if (
          (anim.playState === "running" || anim.playState === "paused") &&
          typeof anim.currentTime === "number"
        ) {
          anim.currentTime += dt;
        }
      }
    }, FRAME_MS);
    const res = await this.cdp.send("Page.captureScreenshot", { format: "png" });
    const buf = Buffer.from(res.data, "base64");
    this.framesWritten += 1;
    if (!this.ff.stdin.write(buf)) {
      await new Promise((res) => this.ff.stdin.once("drain", res));
    }
  }

  async stepDurationMs(durMs) {
    const frames = Math.max(1, Math.round((durMs / 1000) * FPS));
    for (let i = 0; i < frames; i++) {
      await this.stepFrame();
    }
  }

  async close() {
    this.ff.stdin.end();
    await this.ffDone;
  }
}

async function prepareMediaAndFonts(page) {
  await page.evaluate(async () => {
    const cleanStyle = document.createElement("style");
    cleanStyle.textContent = `
      html, body, #qa-runner-root, * {
        scroll-behavior: auto !important;
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
      }
      *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      nextjs-portal, #__next-build-watcher, [data-next-badge-root], [data-nextjs-toast] {
        display: none !important; visibility: hidden !important; opacity: 0 !important;
      }
    `;
    document.head.appendChild(cleanStyle);

    for (const el of Array.from(document.querySelectorAll("p, span, div"))) {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (txt === "Đây là bản xem thử" || txt === "Chế độ xem thử") {
          el.style.setProperty("display", "none", "important");
        }
      }
    }

    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.removeAttribute("loading");
      img.loading = "eager";
    }
    await Promise.all(
      imgs.map(async (img) => {
        try {
          if (!img.complete) {
            await new Promise((resolve) => {
              const done = () => resolve();
              img.addEventListener("load", done, { once: true });
              img.addEventListener("error", done, { once: true });
              setTimeout(done, 4500);
            });
          }
          if (typeof img.decode === "function") {
            await img.decode().catch(() => {});
          }
        } catch {}
      }),
    );

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });
}

async function decodeNewlyMountedImages(page) {
  // Không dùng setTimeout ở đây vì page.clock đang tạm dừng
  await page.evaluate(async () => {
    for (const el of Array.from(document.querySelectorAll("p, span, div"))) {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (txt === "Đây là bản xem thử" || txt === "Chế độ xem thử") {
          el.style.setProperty("display", "none", "important");
        }
      }
    }
    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.removeAttribute("loading");
      img.loading = "eager";
    }
    await Promise.all(
      imgs.map(async (img) => {
        try {
          if (typeof img.decode === "function") {
            await img.decode().catch(() => {});
          }
        } catch {}
      }),
    );
  });
}

async function installTouchIndicator(page) {
  await page.evaluate(() => {
    if (document.getElementById("ios-touch-dot")) return;
    const st = document.createElement("style");
    st.id = "ios-touch-style";
    st.textContent = `
      @keyframes iosTouchRipple {
        0% { transform: translate(-50%, -50%) scale(0.75); opacity: 0.72; }
        100% { transform: translate(-50%, -50%) scale(1.65); opacity: 0; }
      }
      #ios-touch-dot {
        position: fixed;
        width: 30px;
        height: 30px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.8);
        border: 1.8px solid rgba(10, 21, 32, 0.28);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22), inset 0 0 0 1px rgba(255, 255, 255, 0.65);
        pointer-events: none;
        z-index: 2147483644;
        transform: translate(-50%, -50%) scale(1);
        opacity: 0;
        visibility: hidden;
      }
      #ios-touch-dot.active { opacity: 1; visibility: visible; }
      #ios-touch-dot.pressed { transform: translate(-50%, -50%) scale(0.78); background: rgba(255, 255, 255, 0.94); }
      .ios-touch-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 9999px;
        border: 1.8px solid rgba(255, 255, 255, 0.86);
        box-shadow: 0 0 0 1px rgba(10, 21, 32, 0.16);
        pointer-events: none;
        z-index: 2147483643;
        animation: iosTouchRipple 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
    `;
    document.head.appendChild(st);
    const dot = document.createElement("div");
    dot.id = "ios-touch-dot";
    document.body.appendChild(dot);
  });
}

async function removeTouchIndicator(page) {
  await page.evaluate(() => {
    document.getElementById("ios-touch-dot")?.remove();
    document.querySelectorAll(".ios-touch-ripple").forEach((el) => el.remove());
  });
}

async function tapWithTouchDot(page, recorder, locator, opts = {}) {
  const { xRatio = 0.5, yRatio = 0.5, afterHoldMs = 0 } = opts;
  const box = await locator.boundingBox();
  if (!box) return false;
  const x = box.x + box.width * xRatio;
  const y = box.y + box.height * yRatio;

  await page.evaluate(
    ({ tx, ty }) => {
      const dot = document.getElementById("ios-touch-dot");
      if (!dot) return;
      dot.style.left = `${tx}px`;
      dot.style.top = `${ty}px`;
      dot.classList.remove("pressed");
      dot.classList.add("active");
    },
    { tx: x, ty: y },
  );
  await recorder.stepDurationMs(135);

  await page.evaluate(
    ({ tx, ty }) => {
      const dot = document.getElementById("ios-touch-dot");
      if (dot) dot.classList.add("pressed");
      const r = document.createElement("div");
      r.className = "ios-touch-ripple";
      r.style.left = `${tx}px`;
      r.style.top = `${ty}px`;
      document.body.appendChild(r);
    },
    { tx: x, ty: y },
  );

  // Dùng touchscreen.tap để mô phỏng chạm cảm ứng thật, không kích hoạt :hover
  await page.touchscreen.tap(x, y);
  await recorder.stepDurationMs(135);

  await page.evaluate(() => {
    const dot = document.getElementById("ios-touch-dot");
    if (dot) dot.classList.remove("pressed", "active");
    document.querySelectorAll(".ios-touch-ripple").forEach((el) => el.remove());
  });

  if (afterHoldMs > 0) {
    await recorder.stepDurationMs(afterHoldMs);
  }
  return true;
}

/**
 * Cuộn mượt easeInOutSine đồng bộ 30fps với page.clock.fastForward(1000/30).
 * Trước khi cuộn luôn đưa con trỏ về (0, 0) tránh dính :hover.
 */
async function scrollClockLocked(page, recorder, { locator = null, targetY = null, padTopPx = 48 }) {
  await page.mouse.move(0, 0);

  const plan = await page.evaluate(
    ({ hasLoc, toY, pad }) => {
      const findScroller = (anchor) => {
        if (anchor) {
          let cur = anchor.parentElement;
          while (cur && cur !== document.body && cur !== document.documentElement) {
            const cs = window.getComputedStyle(cur);
            if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && cur.scrollHeight > cur.clientHeight + 20) {
              return cur;
            }
            cur = cur.parentElement;
          }
        }
        const rootDiv = document.getElementById("qa-runner-root");
        if (rootDiv && rootDiv.scrollHeight > rootDiv.clientHeight + 20) {
          const cs = window.getComputedStyle(rootDiv);
          if (cs.overflowY === "auto" || cs.overflowY === "scroll") return rootDiv;
        }
        for (const el of Array.from(document.querySelectorAll("div"))) {
          const cs = window.getComputedStyle(el);
          if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 40) {
            return el;
          }
        }
        return null;
      };

      const anchor = hasLoc ? window.__scrollAnchorEl : null;
      const scroller = findScroller(anchor);
      const isWindow = !scroller;
      const startY = isWindow ? window.scrollY : scroller.scrollTop;
      const maxScroll = isWindow
        ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        : Math.max(0, scroller.scrollHeight - scroller.clientHeight);

      let endY = startY;
      if (anchor) {
        const scrollerTop = isWindow ? 0 : scroller.getBoundingClientRect().top;
        const rect = anchor.getBoundingClientRect();
        endY = startY + (rect.top - scrollerTop) - pad;
      } else if (toY !== null) {
        endY = toY;
      }
      endY = Math.max(0, Math.min(maxScroll, endY));

      window.__activeReelScroller = scroller;
      window.__activeReelIsWindow = isWindow;
      return { startY, endY, isWindow };
    },
    { hasLoc: Boolean(locator), toY: targetY, pad: padTopPx },
  );

  const dist = Math.abs(plan.endY - plan.startY);
  if (dist < 4) return { ...plan, dist: 0, frames: 0 };

  const durMs = Math.max(MIN_SCROLL_MS, Math.round((dist / PX_PER_SEC) * 1000));
  const totalFrames = Math.max(Math.round((MIN_SCROLL_MS / 1000) * FPS), Math.round((durMs / 1000) * FPS));
  const easeInOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;

  for (let f = 1; f <= totalFrames; f++) {
    const p = f / totalFrames;
    const y = plan.startY + (plan.endY - plan.startY) * easeInOutSine(p);
    await page.evaluate((yPos) => {
      if (window.__activeReelIsWindow) {
        window.scrollTo(0, yPos);
      } else if (window.__activeReelScroller) {
        window.__activeReelScroller.scrollTop = yPos;
      }
    }, y);
    await recorder.stepFrame();
  }

  return {
    startY: Math.round(plan.startY),
    endY: Math.round(plan.endY),
    dist: Math.round(dist),
    durMs,
    frames: totalFrames,
  };
}

async function scrollToLocator(page, recorder, locator, padTopPx = 48) {
  const attached = await locator.waitFor({ state: "attached", timeout: 4000 }).then(() => true).catch(() => false);
  if (!attached) return { ok: false };
  await locator.evaluate((el) => {
    window.__scrollAnchorEl = el;
  });
  const info = await scrollClockLocked(page, recorder, { locator, padTopPx });
  await page.evaluate(() => {
    window.__scrollAnchorEl = null;
  });
  return { ok: true, ...info };
}

async function main() {
  const args = parseArgs(process.argv);
  const meta = loadTemplateMetaFromRegistry(args.slug, args.name);
  const slug = meta.id;
  const name = args.name || meta.name;
  const baseUrl = (args["base-url"] || process.env.INVIWEDD_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const liveSlug = (args["live-slug"] || process.env.INVIWEDD_LIVE_WEDDING_SLUG || "").trim();

  const outDir = path.join(ROOT, "output", "reels", slug);
  const uiDir = path.join(outDir, "ui");
  fs.mkdirSync(uiDir, { recursive: true });

  const routeInfo = resolveTemplateRoute(slug, liveSlug);
  const adPhotos = discoverAdPhotos(slug, args["ad-photos-dir"]);

  const cfgPayload = { mealMode: "both", plan: "pro" };
  if (adPhotos.length > 0) {
    const heroFile = adPhotos.find((p) => /hero/i.test(p.fileName)) || adPhotos[0];
    cfgPayload.photos = {
      heroUrl: `/__ad_photos/${encodeURIComponent(heroFile.fileName)}`,
      gallery: adPhotos.map((p, idx) => ({
        url: `/__ad_photos/${encodeURIComponent(p.fileName)}`,
        alt: `${name} ${idx + 1}`,
      })),
    };
  }

  const cfgB64 = Buffer.from(JSON.stringify(cfgPayload), "utf-8").toString("base64");
  const targetUrl =
    routeInfo.kind === "live"
      ? `${baseUrl}${routeInfo.path}`
      : routeInfo.kind === "qa"
        ? `${baseUrl}${routeInfo.path}?contained=0&opened=0&mode=preview&config=${encodeURIComponent(cfgB64)}`
        : `${baseUrl}${routeInfo.path}?embed=1&externalAudio=1`;

  console.log(`[TEMPLATE 30FPS CLOCK SHOWCASE] Route=${routeInfo.routePattern} -> ${targetUrl}`);

  const ffmpeg = resolveBinary("ffmpeg");
  const browser = await launchChromium2x();
  try {
    // Bật isMobile: true, hasTouch: true để giả lập cảm ứng thật, triệt lỗi :hover
    const context = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "no-preference",
      locale: "vi-VN",
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Animation.enable");

    // BẮT BUỘC cài clock trước goto để đồng bộ 100% Date.now(), rAF và setTimeout
    await page.clock.install({ time: Date.now() });

    if (adPhotos.length > 0) {
      await page.route("**/__ad_photos/*", async (route) => {
        const reqUrl = new URL(route.request().url());
        const fname = decodeURIComponent(path.basename(reqUrl.pathname));
        const match = adPhotos.find((p) => p.fileName === fname);
        if (!match) return route.abort();
        await route.fulfill({
          status: 200,
          contentType: getMimeType(match.absPath),
          body: fs.readFileSync(match.absPath),
        });
      });
    }

    let rsvpPostMocked = 0;
    await page.route("**/api/rsvp", async (route) => {
      rsvpPostMocked += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, success: true, slug: `khach-${slug}`, wishSaved: false }),
      });
    });

    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 40000 });
    await page.waitForLoadState("load", { timeout: 15000 }).catch(() => {});
    await prepareMediaAndFonts(page);
    await installTouchIndicator(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);

    // Khóa clock + đóng băng CSS/WAAPI DocumentTimeline đúng điểm bắt đầu ghi:
    // từ đây mọi rAF, Date.now(), CSS transition & WAAPI đều tiến chính xác 1000/30 ms mỗi frame
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

    const rawMp4 = path.join(uiDir, `shot-${slug}-30fps.mp4`);
    const recorder = new ClockLocked30FpsRecorder(ffmpeg, page, cdp, rawMp4);
async function mockRsvpConfirmedState(page, recorder, slug, milestones) {
  const rsvpSec = page.locator("#rsvp").first();
  if (!(await rsvpSec.count())) return;

  await scrollToLocator(page, recorder, rsvpSec, 44);
  await recorder.stepDurationMs(550);
  milestones.rsvp_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

  const nameInp = page.locator('#rsvp input[id^="tpl-name-input"]').first();
  if (await nameInp.isVisible().catch(() => false)) {
    const curVal = await nameInp.inputValue();
    if (!curVal.trim() || curVal.includes("Quý Khách")) {
      await nameInp.fill("Anh Minh Hoàng");
    }
  }

  const attendBtn = page.locator('#rsvp button:has-text("Tôi sẽ tham dự")').first();
  if (await attendBtn.isVisible().catch(() => false)) {
    await tapWithTouchDot(page, recorder, attendBtn, { xRatio: 0.62, yRatio: 0.5, afterHoldMs: 320 });
  }

  const vegBtn = page.locator('#rsvp button:has-text("Chay")').first();
  if (await vegBtn.isVisible().catch(() => false)) {
    await tapWithTouchDot(page, recorder, vegBtn, { xRatio: 0.58, yRatio: 0.5, afterHoldMs: 300 });
  }

  const submitBtn = page.locator('#rsvp button[type="submit"]').first();
  if (await submitBtn.isVisible().catch(() => false)) {
    await tapWithTouchDot(page, recorder, submitBtn, { xRatio: 0.6, yRatio: 0.5, afterHoldMs: 220 });
  }

  const hasNativeSummary = await page
    .locator('#rsvp :text("Bạn đã xác nhận sẽ tham dự")')
    .isVisible()
    .catch(() => false);

  if (!hasNativeSummary) {
    const mockRes = await page.evaluate(async (tplSlug) => {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weddingSlug: `demo-${tplSlug}`,
          name: "Anh Minh Hoàng",
          status: "accepted",
          plusOnes: 0,
          diet: "veg",
        }),
      });
      return await res.json();
    }, slug);

    if (mockRes?.ok) {
      await page.evaluate(() => {
        const rsvp = document.getElementById("rsvp");
        const form = rsvp?.querySelector("form");
        if (!rsvp || !form) return;
        const dietChoice = form.querySelectorAll('div button[aria-pressed="true"]')[1];
        const dietText = (dietChoice?.textContent || "Mặn").trim();
        const primaryBtn = form.querySelector('button[type="submit"]');
        const primaryStyle = primaryBtn ? window.getComputedStyle(primaryBtn) : null;
        const formWrap = form.closest('[class*="rounded"]') || form.parentElement;
        const wrapStyle = formWrap ? window.getComputedStyle(formWrap) : null;
        const h2 = rsvp.querySelector("h2");
        const h2Style = h2 ? window.getComputedStyle(h2) : null;
        const card = document.createElement("div");
        card.setAttribute("data-reel-rsvp-confirmed", "true");
        const cardBg =
          wrapStyle?.backgroundColor && wrapStyle.backgroundColor !== "rgba(0, 0, 0, 0)"
            ? wrapStyle.backgroundColor
            : "#FBF8F1";
        const cardBorder =
          wrapStyle?.borderColor && wrapStyle.borderColor !== "rgba(0, 0, 0, 0)"
            ? wrapStyle.borderColor
            : "rgba(184,147,82,0.42)";
        card.style.cssText =
          "margin-top:20px;border-radius:16px;padding:24px 20px;text-align:center;" +
          `border:1px solid ${cardBorder};background:${cardBg};`;
        const titleColor = h2Style?.color || "#0A1520";
        const badgeBg = primaryStyle?.backgroundColor || "#0A1520";
        const badgeFg = primaryStyle?.color || "#DFC99B";
        card.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:15px;color:${titleColor};">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            <span>Bạn đã xác nhận sẽ tham dự</span>
          </div>
          <p style="margin-top:10px;font-size:13.5px;line-height:1.6;color:#5C6773;">
            Cảm ơn Anh Minh Hoàng đã nhận lời! Chúng mình rất mong chờ được đón tiếp bạn trong ngày vui.
          </p>
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;font-size:12px;">
            <span style="border-radius:9999px;padding:5px 12px;font-weight:500;background:${badgeBg};color:${badgeFg};">
              Chế độ ăn: ${dietText}
            </span>
          </div>
          <div style="margin-top:14px;">
            <span style="display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 16px;border-radius:9999px;border:1px solid ${titleColor};font-size:12px;font-weight:500;color:${titleColor};">
              Thay đổi lựa chọn hoặc gửi thêm lời chúc
            </span>
          </div>
        `;
        form.replaceWith(card);
      });
    }
  }

  await recorder.stepDurationMs(1850);
  milestones.rsvp_confirmed = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
}

async function runAlbumAndLightboxShowcase(page, recorder, scrollLogs, milestones) {
  const albumSec = page
    .locator('[data-section-key="album"], section:has(h2:has-text("Album Ảnh Cưới")), section:has(h2:has-text("Album"))')
    .first();
  if (!(await albumSec.count())) return;

  scrollLogs.push({ step: "album", ...(await scrollToLocator(page, recorder, albumSec, 40)) });
  await decodeNewlyMountedImages(page);
  await recorder.stepDurationMs(1400);
  milestones.album_grid = Number((recorder.currentTimeSec() - 0.3).toFixed(3));

  const firstPhotoBtn = albumSec
    .locator('button[aria-label*="Phóng to" i], button:has(img)')
    .first();
  if (await firstPhotoBtn.isVisible().catch(() => false)) {
    await tapWithTouchDot(page, recorder, firstPhotoBtn, { xRatio: 0.5, yRatio: 0.45, afterHoldMs: 1450 });
    milestones.lightbox_photo1 = Number((recorder.currentTimeSec() - 0.35).toFixed(3));

    const nextPhotoBtn = page.locator('[aria-label="Ảnh tiếp theo"]').first();
    if (await nextPhotoBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, nextPhotoBtn, { afterHoldMs: 1750 });
      milestones.lightbox_photo2 = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
    }

    const closeLbBtn = page.locator('[aria-label="Đóng trình xem ảnh"]').first();
    if (await closeLbBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, closeLbBtn, { afterHoldMs: 650 });
    }
  }
}

async function runNhungNgayMinhCoNhauShowcase({ page, recorder, milestones, scrollLogs, slug }) {
  const coverBtn = page.locator('[data-cover-open="true"]').first();
  const hasCover = await coverBtn.isVisible().catch(() => false);

  // 1. Bìa Nhật Ký Polaroid gáy sổ còng -> Mở trang bìa 4 pha -> Hạ cánh Trang 01
  if (hasCover) {
    await recorder.stepDurationMs(850);
    milestones.cover_before = Math.max(0.1, Number((recorder.currentTimeSec() - 0.3).toFixed(3)));
    const coverTapAt = recorder.currentTimeSec();
    await tapWithTouchDot(page, recorder, coverBtn, { xRatio: 0.5, yRatio: 0.5, afterHoldMs: 1700 });
    milestones.cover_mid_turn = Number((coverTapAt + 1.05).toFixed(3));
    await page.locator("#rsvp").waitFor({ state: "attached", timeout: 6000 }).catch(() => {});
    await decodeNewlyMountedImages(page);
    milestones.hero_opened = Number(recorder.currentTimeSec().toFixed(3));
    await recorder.stepDurationMs(1050);
  }

  // 2. Trang 01: Chạm lật mặt sau Polaroid 3D đọc thư tay -> Lật lại mặt ảnh
  const flipBtn = page.locator('[data-hero-flip-btn="true"]').first();
  if (await flipBtn.isVisible().catch(() => false)) {
    const flipTapAt = recorder.currentTimeSec();
    await tapWithTouchDot(page, recorder, flipBtn, { xRatio: 0.5, yRatio: 0.5, afterHoldMs: 2100 });
    milestones.hero_flip_mid = Number((flipTapAt + 0.36).toFixed(3));
    milestones.hero_letter_back = Number((recorder.currentTimeSec() - 0.45).toFixed(3));
    await tapWithTouchDot(page, recorder, flipBtn, { xRatio: 0.5, yRatio: 0.5, afterHoldMs: 1050 });
  }

  // 3. Trang 02 & Trang 03: Gia Đình Hai Bên & Thời Gian / Địa Điểm (Vé đục lỗ + Bản đồ)
  const familyHeading = page.locator('h2:has-text("Gia Đình Hai Bên")').first();
  if (await familyHeading.count()) {
    scrollLogs.push({ step: "family", ...(await scrollToLocator(page, recorder, familyHeading, 42)) });
    await decodeNewlyMountedImages(page);
    await recorder.stepDurationMs(1250);
    milestones.family_notes = Number((recorder.currentTimeSec() - 0.3).toFixed(3));
  }

  const mapHeading = page.locator('h2:has-text("Thời Gian")').first();
  if (await mapHeading.count()) {
    scrollLogs.push({ step: "time_map", ...(await scrollToLocator(page, recorder, mapHeading, 42)) });
    await recorder.stepDurationMs(1650);
    milestones.time_location_ticket = Number((recorder.currentTimeSec() - 0.35).toFixed(3));
  }

  // 4. Trang 04: Chuyện Chúng Mình — Bấm chuyển xấp Polaroid & tờ note kỷ niệm
  const storyHeading = page.locator('h2:has-text("Chuyện Chúng Mình")').first();
  if (await storyHeading.count()) {
    scrollLogs.push({ step: "story", ...(await scrollToLocator(page, recorder, storyHeading, 38)) });
    await decodeNewlyMountedImages(page);
    await recorder.stepDurationMs(650);
    milestones.story_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    const deckNextBtn = page.locator('[data-story-deck-next="true"]').first();
    if (await deckNextBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, deckNextBtn, { afterHoldMs: 1450 });
      milestones.story_flipped_1 = Number((recorder.currentTimeSec() - 0.35).toFixed(3));
      await tapWithTouchDot(page, recorder, deckNextBtn, { afterHoldMs: 1550 });
      milestones.story_flipped_2 = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
    }
  }

  // 5. Trang 05: Trang Phục Tham Dự — Chạm bóc góc dải băng keo Washi màu
  const dressHeading = page.locator('h2:has-text("Trang Phục Tham Dự")').first();
  if (await dressHeading.count()) {
    scrollLogs.push({ step: "dresscode", ...(await scrollToLocator(page, recorder, dressHeading, 76)) });
    await recorder.stepDurationMs(550);
    const swatchBtn = page.locator('button[aria-label="Dải màu trang phục 3"]').first();
    if (await swatchBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, swatchBtn, { afterHoldMs: 1150 });
      milestones.dresscode_washi = Number((recorder.currentTimeSec() - 0.3).toFixed(3));
    }
  }

  // 6. Trang 06: Lịch Ngày Vui — Chạm khoanh tròn ngày cưới bằng bút chì + Ngắm 4 sticker đếm ngược
  const calHeading = page.locator('h2:has-text("Lịch Ngày Vui")').first();
  if (await calHeading.count()) {
    scrollLogs.push({ step: "calendar", ...(await scrollToLocator(page, recorder, calHeading, 38)) });
    await recorder.stepDurationMs(550);
    milestones.calendar_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    const pencilBtn = page.locator('button[aria-label^="Khoanh bút chì ngày cưới"]').first();
    if (await pencilBtn.isVisible().catch(() => false)) {
      const pencilTapAt = recorder.currentTimeSec();
      await tapWithTouchDot(page, recorder, pencilBtn, { afterHoldMs: 1000 });
      milestones.pencil_mid_draw = Number((pencilTapAt + 0.45).toFixed(3));
      milestones.calendar_circled = Number((recorder.currentTimeSec() - 0.25).toFixed(3));
    }

    // Giữ khung Lịch + 4 sticker đếm ngược trong cùng khuôn hình ~2.2s để số giây giảm đều 1s/lần
    milestones.countdown_start = Number(recorder.currentTimeSec().toFixed(3));
    await recorder.stepDurationMs(2200);
    milestones.countdown_end = Number((recorder.currentTimeSec() - 0.2).toFixed(3));
  }

  // 7. Trang 07: Hộp Quà Mừng Cưới Kraft dây cotton -> Mở -> Ngắm QR -> Đóng
  const giftBtn = page.locator('button[aria-label="Mở hộp quà mừng cưới"]').first();
  if (await giftBtn.count()) {
    scrollLogs.push({ step: "gift", ...(await scrollToLocator(page, recorder, giftBtn, 95)) });
    await decodeNewlyMountedImages(page);
    await recorder.stepDurationMs(700);
    milestones.gift_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    await tapWithTouchDot(page, recorder, giftBtn, { xRatio: 0.5, yRatio: 0.55, afterHoldMs: 2150 });
    milestones.gift_modal_open = Number((recorder.currentTimeSec() - 0.4).toFixed(3));

    const closeGiftBtn = page.locator('[aria-label="Đóng hộp quà mừng"], button:has-text("Đóng")').first();
    if (await closeGiftBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, closeGiftBtn, { afterHoldMs: 450 });
    }
  }

  // 8. Trang 08: Xác nhận tham dự (RSVP)
  await mockRsvpConfirmedState(page, recorder, slug, milestones);

  // 9. Trang 09: Album Ảnh Cưới Polaroid & Lightbox
  await runAlbumAndLightboxShowcase(page, recorder, scrollLogs, milestones);
}

async function runChuyenBayTramNamShowcase({ page, recorder, milestones, scrollLogs, slug }) {
  const coverBtn = page.locator('[data-cover-open="true"], [aria-label*="mở" i]').first();
  const hasCover = await coverBtn.isVisible().catch(() => false);

  // 1. Bìa khoang máy bay -> Bấm mở cửa sổ + Ngắm Hero & Split-Flap
  if (hasCover) {
    await recorder.stepDurationMs(800);
    milestones.cover_before = Math.max(0.1, recorder.currentTimeSec() - 0.3);
    await tapWithTouchDot(page, recorder, coverBtn, { xRatio: 0.5, yRatio: 0.55, afterHoldMs: 1850 });
    await page.locator("#rsvp").waitFor({ state: "attached", timeout: 6000 }).catch(() => {});
    await decodeNewlyMountedImages(page);
    milestones.hero_opened = recorder.currentTimeSec();
    await recorder.stepDurationMs(2200);
  }

  scrollLogs.push({ step: "hero_bp", ...(await scrollClockLocked(page, recorder, { targetY: 230 })) });
  await recorder.stepDurationMs(1300);
  milestones.hero_boarding_pass = Number((recorder.currentTimeSec() - 0.4).toFixed(3));

  // 2. Nhà Trai / Nhà Gái & Lịch trình chuyến bay
  const mapHeading = page
    .locator('section:has(a:has-text("Xem Bản Đồ")) h2, section:has(a[href*="maps"]) h2, h2:has-text("Lịch Trình"), h2:has-text("Sự Kiện")')
    .first();
  if (await mapHeading.count()) {
    scrollLogs.push({ step: "map", ...(await scrollToLocator(page, recorder, mapHeading, 46)) });
    await recorder.stepDurationMs(1500);
    milestones.flight_schedule_map = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
  }

  // 3. Sổ Hộ Chiếu Kỷ Niệm
  const storyHeading = page.locator('h2:has-text("Sổ Hộ Chiếu Kỷ Niệm")').first();
  if (await storyHeading.count()) {
    scrollLogs.push({ step: "passport", ...(await scrollToLocator(page, recorder, storyHeading, 42)) });
    await recorder.stepDurationMs(650);
    milestones.passport_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    const tab2024 = page.locator('section:has(h2:has-text("Sổ Hộ Chiếu Kỷ Niệm")) button:has-text("2024")').first();
    const nextStoryBtn = page.locator('section:has(h2:has-text("Sổ Hộ Chiếu Kỷ Niệm")) button:has-text("Tiếp")').first();
    if (await tab2024.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, tab2024, { afterHoldMs: 1850 });
    } else if (await nextStoryBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, nextStoryBtn, { afterHoldMs: 1850 });
    }
    milestones.passport_stamped = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
  }

  // 4. Trang phục & Lịch khởi hành Interactive
  const calHeading = page.locator('section:has(a:has-text("Lưu Vào Lịch")) h2').first();
  if (await calHeading.count()) {
    scrollLogs.push({ step: "calendar", ...(await scrollToLocator(page, recorder, calHeading, 40)) });
    await recorder.stepDurationMs(650);
    milestones.calendar_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    const day19Btn = page.locator('section:has(a:has-text("Lưu Vào Lịch")) button:has-text("19")').first();
    if (await day19Btn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, day19Btn, { afterHoldMs: 1800 });
      milestones.calendar_switched = Number((recorder.currentTimeSec() - 0.4).toFixed(3));
    }
  }

  // 5. Thẻ hành lý da vát góc 45° — Mừng Hỷ Sự
  const giftBtn = page.locator('button[aria-label*="Mở thẻ hành lý" i], button[aria-label*="mừng" i]').first();
  if (await giftBtn.count()) {
    scrollLogs.push({ step: "gift", ...(await scrollToLocator(page, recorder, giftBtn, 90)) });
    await recorder.stepDurationMs(750);
    milestones.gift_tag_before = Number((recorder.currentTimeSec() - 0.2).toFixed(3));

    await tapWithTouchDot(page, recorder, giftBtn, { xRatio: 0.5, yRatio: 0.58, afterHoldMs: 2050 });
    milestones.gift_modal_open = Number((recorder.currentTimeSec() - 0.4).toFixed(3));

    const closeGiftBtn = page.locator('[aria-label="Đóng hộp quà mừng"], button:has-text("Đóng")').first();
    if (await closeGiftBtn.isVisible().catch(() => false)) {
      await tapWithTouchDot(page, recorder, closeGiftBtn, { afterHoldMs: 450 });
    }
  }

  // 6. RSVP + Album Lookbook & Lightbox
  await mockRsvpConfirmedState(page, recorder, slug, milestones);
  await runAlbumAndLightboxShowcase(page, recorder, scrollLogs, milestones);
}

    const milestones = {};
    const scrollLogs = [];

    if (slug === "nhung-ngay-minh-co-nhau") {
      await runNhungNgayMinhCoNhauShowcase({ page, recorder, milestones, scrollLogs, slug });
    } else {
      await runChuyenBayTramNamShowcase({ page, recorder, milestones, scrollLogs, slug });
    }

    await removeTouchIndicator(page);
    await recorder.stepDurationMs(350);
    const totalAvailSec = recorder.currentTimeSec();
    await recorder.close();
    await context.close();

    const uiMeta = {
      version: "template-reel-30fps-clock-v4",
      slug,
      name,
      fps: FPS,
      viewport: "540x960@2x",
      route: targetUrl,
      recordedAt: new Date().toISOString(),
      videoPath: rawMp4,
      totalAvailSec,
      rsvpPostMocked,
      adPhotosUsed: adPhotos.map((p) => p.fileName),
      scrollLogs,
      milestones,
    };

    const metaPath = path.join(outDir, "ui-meta.json");
    fs.writeFileSync(metaPath, JSON.stringify(uiMeta, null, 2), "utf-8");
    console.log("TEMPLATE_CLOCK_30FPS_RECORD_OK", { metaPath, totalAvailSec, scrollLegs: scrollLogs.length, milestones });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
