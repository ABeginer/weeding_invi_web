/**
 * Quay 5-6 micro-clips ngắn (2.5s - 3.5s) từ trang mẫu thiệp InviWedd cho Mode 1 (TemplateShowcaseViral).
 * - Mặc định kiểm tra http://localhost:3000/mau/<slug> (KHÔNG tự ý quay production trừ khi truyền --prod).
 * - Viewport 540x960 @ --force-device-scale-factor=2 -> 1080x1920, isMobile: true, hasTouch: true.
 * - Đồng bộ tuyệt đối JS clock (page.clock) + CSS/WAAPI (CDP Animation.setPlaybackRate(0)) ở 30fps CFR.
 * - Lưu micro-clips vào video-studio/tmp/<slug>/ và đồng bộ bản dùng render vào video-studio/public/clips/<slug>/.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_DIR = path.resolve(__dirname, "..");
const ROOT_DIR = path.resolve(STUDIO_DIR, "..");

const require = createRequire(path.join(ROOT_DIR, "package.json"));
const { chromium } = require("playwright");

const FPS = 30;
const FRAME_MS = 1000 / FPS;

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      args[key] = next;
      i++;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function resolveBinary(name) {
  const envKey = name === "ffmpeg" ? "FFMPEG_PATH" : "FFPROBE_PATH";
  if (process.env[envKey] && fs.existsSync(process.env[envKey])) return process.env[envKey];
  const which = spawnSync("where.exe", [name], { encoding: "utf-8" });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim().split(/\r?\n/)[0];
  throw new Error(`Không tìm thấy ${name}.exe trong PATH.`);
}

async function assertServerReachable(url, isProd) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { method: "GET", signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} từ ${url}`);
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    if (!isProd) {
      throw new Error(
        `Không kết nối được dev server tại ${url} (${reason}).\n` +
          `Hãy bật Next.js dev server trước (chạy \`npm run dev\` ở thư mục gốc) rồi thử lại.\n` +
          `Lưu ý: Script KHÔNG tự động quay production trừ khi bạn truyền cờ --prod.`,
      );
    }
    throw new Error(`Không kết nối được URL production ${url} (${reason}).`);
  } finally {
    clearTimeout(timer);
  }
}

async function launchChromium(scaleFactor = 2) {
  const launchArgs = [
    "--disable-blink-features=AutomationControlled",
    `--force-device-scale-factor=${scaleFactor}`,
  ];
  const candidates = [
    { headless: true, channel: "chrome", args: launchArgs },
    { headless: true, channel: "msedge", args: launchArgs },
    { headless: true, args: launchArgs },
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

async function advanceClockAndAnimations(page, dtMs) {
  await page.clock.fastForward(dtMs);
  await page.evaluate((dt) => {
    for (const anim of document.getAnimations()) {
      if (anim.playState === "running" || anim.playState === "paused") {
        // Khi CDP Animation.setPlaybackRate(0) đóng băng DocumentTimeline,
        // WAAPI mới tạo bởi motion/react có thể nhận currentTime âm lớn (-3000ms..).
        // Đưa các animation bị lệch âm quá sâu về 0 để phát ngay theo đúng nhịp 30fps.
        const raw = typeof anim.currentTime === "number" ? anim.currentTime : 0;
        const cur = raw < -600 ? 0 : raw;
        anim.currentTime = cur + dt;
      }
    }
  }, dtMs);
}

async function advanceWithoutRecording(page, durMs) {
  const steps = Math.max(1, Math.round((durMs / 1000) * FPS));
  for (let i = 0; i < steps; i++) {
    await advanceClockAndAnimations(page, FRAME_MS);
  }
}

class MicroClipRecorder {
  constructor(ffmpegBin, page, cdp, outPath) {
    this.page = page;
    this.cdp = cdp;
    this.outPath = outPath;
    this.frames = 0;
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
        "14",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outPath,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    this.ffErr = "";
    this.ff.stderr.on("data", (d) => (this.ffErr += d.toString()));
    this.ffDone = new Promise((resolve, reject) =>
      this.ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(this.ffErr)))),
    );
  }

  async stepFrame() {
    await advanceClockAndAnimations(this.page, FRAME_MS);
    const shot = await this.cdp.send("Page.captureScreenshot", { format: "png" });
    const buf = Buffer.from(shot.data, "base64");
    this.frames += 1;
    if (!this.ff.stdin.write(buf)) {
      await new Promise((resolve) => this.ff.stdin.once("drain", resolve));
    }
  }

  async recordMs(durMs) {
    const count = Math.max(1, Math.round((durMs / 1000) * FPS));
    for (let i = 0; i < count; i++) {
      await this.stepFrame();
    }
  }

  async close() {
    this.ff.stdin.end();
    await this.ffDone;
    return {
      frames: this.frames,
      durationSec: Number((this.frames / FPS).toFixed(3)),
    };
  }
}

async function preparePage(page) {
  await page.evaluate(async () => {
    const style = document.createElement("style");
    style.id = "video-studio-clean-css";
    style.textContent = `
      html, body, * {
        scroll-behavior: auto !important;
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
      }
      *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      nextjs-portal, #__next-build-watcher, [data-next-badge-root], [data-nextjs-toast] {
        display: none !important; visibility: hidden !important; opacity: 0 !important;
      }
    `;
    document.head.appendChild(style);

    // Ẩn thanh preview bar / nút nổi điều hướng ngoài thiệp trên /mau/<slug> nếu có
    for (const el of Array.from(document.querySelectorAll("header, nav, [data-preview-bar], [data-floating-bar]"))) {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      if ((cs.position === "fixed" || cs.position === "sticky") && rect.height <= 90) {
        el.style.setProperty("display", "none", "important");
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

async function decodeMountedImages(page) {
  await page.evaluate(async () => {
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

async function installTouchDot(page) {
  await page.evaluate(() => {
    if (document.getElementById("vs-touch-dot")) return;
    const style = document.createElement("style");
    style.textContent = `
      @keyframes vsTouchRipple {
        0% { transform: translate(-50%, -50%) scale(0.75); opacity: 0.72; }
        100% { transform: translate(-50%, -50%) scale(1.65); opacity: 0; }
      }
      #vs-touch-dot {
        position: fixed;
        width: 30px;
        height: 30px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.84);
        border: 1.8px solid rgba(59, 44, 34, 0.34);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
        pointer-events: none;
        z-index: 2147483645;
        transform: translate(-50%, -50%) scale(1);
        opacity: 0;
        visibility: hidden;
      }
      #vs-touch-dot.active { opacity: 1; visibility: visible; }
      #vs-touch-dot.pressed { transform: translate(-50%, -50%) scale(0.8); }
      .vs-touch-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 9999px;
        border: 2px solid rgba(255, 255, 255, 0.88);
        pointer-events: none;
        z-index: 2147483644;
        animation: vsTouchRipple 320ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
    `;
    document.head.appendChild(style);
    const dot = document.createElement("div");
    dot.id = "vs-touch-dot";
    document.body.appendChild(dot);
  });
}

async function tapRecorded(page, rec, locator, { xRatio = 0.5, yRatio = 0.5, holdAfterMs = 0 } = {}) {
  await page.mouse.move(0, 0);
  const box = await locator.boundingBox();
  if (!box) return false;
  const x = box.x + box.width * xRatio;
  const y = box.y + box.height * yRatio;

  await page.evaluate(({ tx, ty }) => {
    const dot = document.getElementById("vs-touch-dot");
    if (!dot) return;
    dot.style.left = `${tx}px`;
    dot.style.top = `${ty}px`;
    dot.classList.remove("pressed");
    dot.classList.add("active");
  }, { tx: x, ty: y });
  await rec.recordMs(120);

  await page.evaluate(({ tx, ty }) => {
    const dot = document.getElementById("vs-touch-dot");
    if (dot) dot.classList.add("pressed");
    const r = document.createElement("div");
    r.className = "vs-touch-ripple";
    r.style.left = `${tx}px`;
    r.style.top = `${ty}px`;
    document.body.appendChild(r);
  }, { tx: x, ty: y });

  await page.touchscreen.tap(x, y);
  await rec.recordMs(120);

  await page.evaluate(() => {
    const dot = document.getElementById("vs-touch-dot");
    if (dot) dot.classList.remove("pressed", "active");
    document.querySelectorAll(".vs-touch-ripple").forEach((el) => el.remove());
  });

  if (holdAfterMs > 0) {
    await rec.recordMs(holdAfterMs);
  }
  return true;
}

async function stopTemplateAutoScroll(page) {
  // Dùng sự kiện wheel thật (isTrusted=true) để hủy vĩnh viễn vòng lặp auto-scroll của InvitationExperienceProvider
  await page.mouse.move(270, 480);
  await page.mouse.wheel(0, 8);
  await page.mouse.move(0, 0);
  const pauseBtn = page.locator('button[aria-label="Tạm dừng cuộn tự động"]').first();
  if (await pauseBtn.isVisible().catch(() => false)) {
    await pauseBtn.click().catch(() => {});
  }
}

async function jumpScrollNearLocator(page, locator, offsetAbovePx = 220) {
  await page.mouse.move(0, 0);
  await stopTemplateAutoScroll(page);
  const ok = await locator.waitFor({ state: "attached", timeout: 4000 }).then(() => true).catch(() => false);
  if (!ok) return false;
  await locator.evaluate((el, offset) => {
    const findScroller = (node) => {
      let cur = node?.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        if (
          (cs.overflowY === "auto" || cs.overflowY === "scroll" || cs.overflowY === "overlay") &&
          cur.scrollHeight > cur.clientHeight + 20
        ) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };
    const scroller = findScroller(el);
    const isWindow = !scroller;
    const startY = isWindow ? window.scrollY : scroller.scrollTop;
    const maxScroll = isWindow
      ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      : Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const scrollerTop = isWindow ? 0 : scroller.getBoundingClientRect().top;
    const rect = el.getBoundingClientRect();
    const targetY = Math.max(0, Math.min(maxScroll, startY + (rect.top - scrollerTop) - offset));
    if (isWindow) {
      window.scrollTo(0, targetY);
      window.dispatchEvent(new Event("scroll"));
    } else {
      scroller.scrollTop = targetY;
      scroller.dispatchEvent(new Event("scroll"));
    }
  }, offsetAbovePx);
  await advanceWithoutRecording(page, 450);
  return true;
}

async function smoothScrollRecorded(page, rec, locator, padTopPx = 120, durMs = 950) {
  await page.mouse.move(0, 0);
  await stopTemplateAutoScroll(page);
  const ok = await locator.waitFor({ state: "attached", timeout: 4000 }).then(() => true).catch(() => false);
  if (!ok) return false;

  const plan = await locator.evaluate((el, pad) => {
    const findScroller = (node) => {
      let cur = node?.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        if (
          (cs.overflowY === "auto" || cs.overflowY === "scroll" || cs.overflowY === "overlay") &&
          cur.scrollHeight > cur.clientHeight + 20
        ) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };
    const scroller = findScroller(el);
    const isWindow = !scroller;
    const startY = isWindow ? window.scrollY : scroller.scrollTop;
    const maxScroll = isWindow
      ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      : Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const scrollerTop = isWindow ? 0 : scroller.getBoundingClientRect().top;
    const endY = Math.max(0, Math.min(maxScroll, startY + (el.getBoundingClientRect().top - scrollerTop) - pad));
    window.__vsActiveScroller = scroller;
    window.__vsActiveIsWindow = isWindow;
    return { startY, endY };
  }, padTopPx);

  const totalFrames = Math.max(10, Math.round((durMs / 1000) * FPS));
  const easeInOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;

  for (let f = 1; f <= totalFrames; f++) {
    const y = plan.startY + (plan.endY - plan.startY) * easeInOutSine(f / totalFrames);
    await page.evaluate((yPos) => {
      if (window.__vsActiveIsWindow) {
        window.scrollTo(0, yPos);
        window.dispatchEvent(new Event("scroll"));
      } else if (window.__vsActiveScroller) {
        window.__vsActiveScroller.scrollTop = yPos;
        window.__vsActiveScroller.dispatchEvent(new Event("scroll"));
      }
    }, y);
    await rec.stepFrame();
  }
  return true;
}

async function captureNhatKyMuaYeu(page, cdp, ffmpegBin, outDir) {
  const clips = [];

  // 1. 01-hook.mp4 (~3.4s): Bìa Nhật Ký Mùa Yêu -> Chạm "MỞ THIỆP" -> Hiệu ứng mở thiệp 3D + cuộn gió + Hero
  {
    const file = "01-hook.mp4";
    const outPath = path.join(outDir, file);
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
    await rec.recordMs(420);
    const openBtn = page.locator('button:has-text("MỞ THIỆP"), [data-cover-open="true"]').first();
    await tapRecorded(page, rec, openBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 2800 });
    const stats = await rec.close();
    await advanceWithoutRecording(page, 650);
    await stopTemplateAutoScroll(page);
    await page.locator("#rsvp").waitFor({ state: "attached", timeout: 6000 }).catch(() => {});
    await decodeMountedImages(page);
    clips.push({
      id: "hook",
      file,
      label: "Mở bìa Nhật Ký Mùa Yêu",
      focalX: 50,
      focalY: 46,
      ...stats,
    });
  }

  // 2. 02-story-pull.mp4 (~3.2s): Chuyện Chúng Mình — Kéo góc tờ giấy Page-Curl Canvas 2D
  {
    const storyHeading = page.locator('h3:has-text("Chuyện Chúng Mình"), h2:has-text("Chuyện Chúng Mình")').first();
    if (await storyHeading.count()) {
      await jumpScrollNearLocator(page, storyHeading, 320);
      const file = "02-story-pull.mp4";
      const outPath = path.join(outDir, file);
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
      await smoothScrollRecorded(page, rec, storyHeading, 140, 720);
      await rec.recordMs(360);

      const canvas = page.locator('canvas[data-story-pull-canvas="true"]').first();
      const box = await canvas.boundingBox().catch(() => null);
      if (box) {
        const startX = box.x + box.width - 28;
        const startY = box.y + box.height - 28;
        const endX = box.x + box.width * 0.24;
        const endY = box.y + box.height * 0.16;

        await page.evaluate(({ tx, ty }) => {
          const dot = document.getElementById("vs-touch-dot");
          if (!dot) return;
          dot.style.left = `${tx}px`;
          dot.style.top = `${ty}px`;
          dot.classList.add("active", "pressed");
        }, { tx: startX, ty: startY });

        // Dispatch synthetic pointer drag trên canvas Page-Curl
        await page.evaluate(({ sx, sy }) => {
          const c = document.querySelector('canvas[data-story-pull-canvas="true"]');
          if (!c) return;
          c.dispatchEvent(new PointerEvent("pointerdown", { clientX: sx, clientY: sy, pointerId: 1, bubbles: true }));
        }, { sx: startX, sy: startY });

        const dragFrames = 22;
        for (let i = 1; i <= dragFrames; i++) {
          const t = i / dragFrames;
          const ease = -(Math.cos(Math.PI * t) - 1) / 2;
          const cx = startX + (endX - startX) * ease;
          const cy = startY + (endY - startY) * ease;
          await page.evaluate(({ x, y }) => {
            const dot = document.getElementById("vs-touch-dot");
            if (dot) {
              dot.style.left = `${x}px`;
              dot.style.top = `${y}px`;
            }
            const c = document.querySelector('canvas[data-story-pull-canvas="true"]');
            if (c) {
              c.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
            }
          }, { x: cx, y: cy });
          await rec.stepFrame();
        }

        await page.evaluate(({ ex, ey }) => {
          const c = document.querySelector('canvas[data-story-pull-canvas="true"]');
          if (c) {
            c.dispatchEvent(new PointerEvent("pointerup", { clientX: ex, clientY: ey, pointerId: 1, bubbles: true }));
          }
          const dot = document.getElementById("vs-touch-dot");
          if (dot) dot.classList.remove("active", "pressed");
        }, { ex: endX, ey: endY });

        await rec.recordMs(1250);
      } else {
        await rec.recordMs(1800);
      }

      const stats = await rec.close();
      clips.push({
        id: "story-pull",
        file,
        label: "Kéo lật trang Chuyện Chúng Mình",
        focalX: 50,
        focalY: 48,
        ...stats,
      });
    }
  }

  // 3. 03-calendar-washi.mp4 (~3.0s): Lịch Ngày Vui + băng dính Washi tự dán + Đếm ngược
  {
    const calHeading = page
      .locator('h3:has-text("Lịch Ngày Vui"), h2:has-text("Lịch Ngày Vui"), section:has(a:has-text("Thêm Vào Lịch")) h3')
      .first();
    if (await calHeading.count()) {
      await jumpScrollNearLocator(page, calHeading, 360);
      const file = "03-calendar-washi.mp4";
      const outPath = path.join(outDir, file);
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
      await smoothScrollRecorded(page, rec, calHeading, 110, 950);
      await rec.recordMs(2050);
      const stats = await rec.close();
      clips.push({
        id: "calendar-washi",
        file,
        label: "Lịch ngày vui & đếm ngược",
        focalX: 50,
        focalY: 50,
        ...stats,
      });
    }
  }

  // 4. 04-gift-kraft.mp4 (~3.2s): Gói Quà Giấy Kraft 3 trạng thái -> Bật Modal QR mừng cưới
  {
    const giftBtn = page.locator('button[aria-label="Mở gói quà giấy kraft mừng cưới"]').first();
    if (await giftBtn.count()) {
      await jumpScrollNearLocator(page, giftBtn, 460);
      const file = "04-gift-kraft.mp4";
      const outPath = path.join(outDir, file);
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
      await smoothScrollRecorded(page, rec, giftBtn, 190, 720);
      await rec.recordMs(320);
      await tapRecorded(page, rec, giftBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 1900 });
      const stats = await rec.close();

      // Đóng modal trước khi sang clip RSVP
      const closeGift = page.locator('[aria-label="Đóng hộp quà mừng"], button:has-text("Đóng")').first();
      if (await closeGift.isVisible().catch(() => false)) {
        const cb = await closeGift.boundingBox();
        if (cb) await page.touchscreen.tap(cb.x + cb.width / 2, cb.y + cb.height / 2);
        await advanceWithoutRecording(page, 350);
      }

      clips.push({
        id: "gift-kraft",
        file,
        label: "Mở gói quà mừng cưới QR",
        focalX: 50,
        focalY: 46,
        ...stats,
      });
    }
  }

  // 5. 05-rsvp.mp4 (~3.3s): Màn hình RSVP — Chọn tham dự + Chay + Gửi xác nhận
  {
    const rsvpSec = page.locator("#rsvp").first();
    if (await rsvpSec.count()) {
      await jumpScrollNearLocator(page, rsvpSec, 420);
      const file = "05-rsvp.mp4";
      const outPath = path.join(outDir, file);
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
      await smoothScrollRecorded(page, rec, rsvpSec, 56, 720);
      await rec.recordMs(260);

      const nameInp = page.locator('#rsvp input[id^="tpl-name-input"]').first();
      if (await nameInp.isVisible().catch(() => false)) {
        const cur = await nameInp.inputValue();
        if (!cur.trim() || cur.includes("Quý Khách")) {
          await nameInp.fill("Anh Minh Hoàng");
        }
      }

      const attendBtn = page.locator('#rsvp button:has-text("Tôi sẽ tham dự")').first();
      if (await attendBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, attendBtn, { xRatio: 0.6, yRatio: 0.5, holdAfterMs: 260 });
      }

      const vegBtn = page.locator('#rsvp button:has-text("Chay")').first();
      if (await vegBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, vegBtn, { xRatio: 0.56, yRatio: 0.5, holdAfterMs: 220 });
      }

      const submitBtn = page.locator('#rsvp button[type="submit"]').first();
      if (await submitBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, submitBtn, { xRatio: 0.58, yRatio: 0.5, holdAfterMs: 180 });
      }

      const hasNativeSummary = await page
        .locator('#rsvp :text("Bạn đã xác nhận sẽ tham dự")')
        .isVisible()
        .catch(() => false);
      if (!hasNativeSummary) {
        await page.evaluate(async () => {
          await fetch("/api/rsvp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ weddingSlug: "demo-nhat-ky-mua-yeu", status: "accepted", diet: "veg" }),
          });
          const rsvp = document.getElementById("rsvp");
          const form = rsvp?.querySelector("form");
          if (!rsvp || !form) return;
          const card = document.createElement("div");
          card.style.cssText =
            "margin-top:16px;border-radius:16px;padding:24px 20px;text-align:center;" +
            "border:1px solid rgba(196,154,108,0.45);background:#FCF9F2;";
          card.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:15px;color:#3B2C22;">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#B85042" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
              <span>Bạn đã xác nhận sẽ tham dự</span>
            </div>
            <p style="margin-top:10px;font-size:13.5px;line-height:1.6;color:#6F5D50;">
              Cảm ơn Anh Minh Hoàng đã nhận lời! Hẹn gặp bạn trong ngày vui của tụi mình.
            </p>
            <div style="margin-top:12px;">
              <span style="display:inline-block;border-radius:9999px;padding:5px 14px;font-size:12px;font-weight:600;background:#B85042;color:#FFFFFF;">
                Chế độ ăn: Chay
              </span>
            </div>
          `;
          form.replaceWith(card);
        });
      }

      await rec.recordMs(1050);
      const stats = await rec.close();
      clips.push({
        id: "rsvp",
        file,
        label: "Xác nhận tham dự chỉ 1 chạm",
        focalX: 50,
        focalY: 44,
        ...stats,
      });
    }
  }

  // 6. 06-album-lightbox.mp4 (~3.0s): Cuộn Film Album Ảnh Cưới + Băng dính Washi + Lightbox phóng to
  {
    const albumSec = page.locator('section:has(h3:has-text("Album Ảnh Cưới")), section:has(h2:has-text("Album"))').first();
    if (await albumSec.count()) {
      await jumpScrollNearLocator(page, albumSec, 440);
      await decodeMountedImages(page);
      const file = "06-album-lightbox.mp4";
      const outPath = path.join(outDir, file);
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, outPath);
      await smoothScrollRecorded(page, rec, albumSec, 62, 900);
      await rec.recordMs(700);
      const firstPhoto = albumSec.locator("button:has(img)").first();
      if (await firstPhoto.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, firstPhoto, { xRatio: 0.5, yRatio: 0.45, holdAfterMs: 1150 });
      } else {
        await rec.recordMs(1150);
      }
      const stats = await rec.close();
      clips.push({
        id: "album-lightbox",
        file,
        label: "Album kỷ niệm & Lightbox",
        focalX: 50,
        focalY: 48,
        ...stats,
      });
    }
  }

  return clips;
}

function buildMockGuests(updated = false) {
  const baseGuests = [
    {
      id: "g-1",
      weddingId: "v7-demo-wedding",
      name: "Chị Lan Phương",
      slug: "chi-lan-phuong",
      phone: "0903123456",
      relationshipGroup: "close_friend",
      side: "bride",
      status: "accepted",
      plusOnes: 1,
      diet: "veg",
      isSent: true,
      viewCount: 3,
      createdAt: "2026-12-16T08:10:00Z",
    },
    {
      id: "g-2",
      weddingId: "v7-demo-wedding",
      name: "Anh Đức Anh",
      slug: "anh-duc-anh",
      phone: "0918456789",
      relationshipGroup: "peer_formal",
      side: "groom",
      status: "accepted",
      plusOnes: 0,
      diet: "meat",
      isSent: true,
      viewCount: 2,
      createdAt: "2026-12-16T08:05:00Z",
    },
    {
      id: "g-3",
      weddingId: "v7-demo-wedding",
      name: "Cô Bích Hạnh",
      slug: "co-bich-hanh",
      phone: "0988777666",
      relationshipGroup: "elder",
      side: "bride",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 1,
      createdAt: "2026-12-16T07:55:00Z",
    },
  ];
  const items = updated
    ? [
        {
          id: "g-new",
          weddingId: "v7-demo-wedding",
          name: "Anh Minh Hoàng",
          slug: "anh-minh-hoang",
          phone: "0938222111",
          relationshipGroup: "peer_formal",
          side: "groom",
          status: "accepted",
          plusOnes: 0,
          diet: "veg",
          isSent: true,
          viewCount: 1,
          createdAt: "2026-12-18T03:00:00Z",
        },
        ...baseGuests,
      ]
    : baseGuests;
  const totalCount = updated ? 65 : 64;
  return {
    items,
    page: 1,
    pageSize: 50,
    total: totalCount,
    totalPages: 2,
    summary: {
      total: totalCount,
      unsent: 0,
      sent: totalCount,
      opened: updated ? 54 : 53,
      unopened: 11,
      accepted: updated ? 49 : 48,
      pending: 12,
      declined: 4,
      veg: updated ? 7 : 6,
      unassigned: totalCount,
      checkedIn: 0,
      byEvent: {},
    },
    allGuestNames: items.map((g) => g.name),
  };
}

async function capturePainPointMode({ browser, baseUrl, ffmpegBin, outDir, scaleFactor }) {
  const clips = [];
  const storageStatePath = path.join(ROOT_DIR, "output", ".cache", "auth-state.json");
  const hasAuth = fs.existsSync(storageStatePath);

  // 1 & 2. Quay nền mở thiệp + thao tác RSVP 1 chạm trên mẫu Nhật Ký Mùa Yêu
  {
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
    await page.clock.install({ time: Date.now() });

    await page.route("**/api/rsvp", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, success: true, slug: "khach-minh-hoang" }),
      });
    });

    await page.goto(`${baseUrl}/mau/nhat-ky-mua-yeu?embed=1&externalAudio=1`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
    await preparePage(page);
    await installTouchDot(page);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(250);
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

    // Clip 1: 01-hook-bg.mp4 (~3.0s) — Nền chuyển động cho Visual Hook (bìa mở ra nhẹ nhàng)
    {
      const file = "01-hook-bg.mp4";
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
      await rec.recordMs(300);
      const openBtn = page.locator('button:has-text("MỞ THIỆP"), [data-cover-open="true"]').first();
      await tapRecorded(page, rec, openBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 2500 });
      const stats = await rec.close();
      await advanceWithoutRecording(page, 800);
      await stopTemplateAutoScroll(page);
      await page.locator("#rsvp").waitFor({ state: "attached", timeout: 6000 }).catch(() => {});
      await decodeMountedImages(page);
      clips.push({ id: "hook-bg", file, label: "Nền chuyển động Hook", focalX: 50, focalY: 50, ...stats });
    }

    // Clip 2: 02-rsvp-tap.mp4 (~4.8s, hi-res) — Khách bấm 1 chạm RSVP + Chay + Gửi xác nhận
    {
      const rsvpSec = page.locator("#rsvp").first();
      await jumpScrollNearLocator(page, rsvpSec, 340);
      const file = "02-rsvp-tap.mp4";
      const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
      await smoothScrollRecorded(page, rec, rsvpSec, 110, 750);
      await rec.recordMs(280);

      const nameInp = page.locator('#rsvp input[id^="tpl-name-input"]').first();
      if (await nameInp.isVisible().catch(() => false)) {
        await nameInp.fill("Anh Minh Hoàng");
      }
      const attendBtn = page.locator('#rsvp button:has-text("Tôi sẽ tham dự")').first();
      if (await attendBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, attendBtn, { xRatio: 0.55, yRatio: 0.5, holdAfterMs: 360 });
      }
      const vegBtn = page.locator('#rsvp button:has-text("Chay")').first();
      if (await vegBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, vegBtn, { xRatio: 0.55, yRatio: 0.5, holdAfterMs: 320 });
      }
      const submitBtn = page.locator('#rsvp button[type="submit"]').first();
      if (await submitBtn.isVisible().catch(() => false)) {
        await tapRecorded(page, rec, submitBtn, { xRatio: 0.55, yRatio: 0.5, holdAfterMs: 240 });
      }

      await page.evaluate(async () => {
        await fetch("/api/rsvp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ weddingSlug: "demo-chot-mam", status: "accepted", diet: "veg" }),
        });
        const rsvp = document.getElementById("rsvp");
        const form = rsvp?.querySelector("form");
        if (!rsvp || !form) return;
        const card = document.createElement("div");
        card.style.cssText =
          "margin-top:16px;border-radius:16px;padding:24px 20px;text-align:center;" +
          "border:1px solid rgba(196,154,108,0.45);background:#FCF9F2;";
        card.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:15px;color:#3B2C22;">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#B85042" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            <span>Bạn đã xác nhận sẽ tham dự</span>
          </div>
          <p style="margin-top:10px;font-size:13.5px;line-height:1.6;color:#6F5D50;">
            Cảm ơn Anh Minh Hoàng đã nhận lời! Hẹn gặp bạn trong ngày vui của tụi mình.
          </p>
          <div style="margin-top:12px;">
            <span style="display:inline-block;border-radius:9999px;padding:5px 14px;font-size:12px;font-weight:600;background:#B85042;color:#FFFFFF;">
              Chế độ ăn: Chay
            </span>
          </div>
        `;
        form.replaceWith(card);
      });

      await rec.recordMs(1500);
      const stats = await rec.close();
      clips.push({
        id: "rsvp-tap",
        file,
        label: "Khách bấm xác nhận 1 chạm",
        focalX: 50,
        focalY: 46,
        scaleFactor,
        ...stats,
      });
    }

    await context.close();
  }

  // 3. 03-dashboard-stats.mp4 (~6.2s, hi-res 1620x2880) — Dashboard thật nhảy số realtime 48->49 khách & 6->7 suất chay
  {
    const ctxOpts = {
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "no-preference",
      locale: "vi-VN",
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    };
    if (hasAuth) {
      ctxOpts.storageState = storageStatePath;
    }
    const context = await browser.newContext(ctxOpts);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    let updatedState = false;

    await page.route("**/auth/profile", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ sub: "auth0|v7-demo", email: "admin@gmail.com", name: "Huy Hoàng & Thùy Dung" }),
      }),
    );
    await page.route("**/auth/access-token*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ token: "mock-token", expires_at: Math.floor(Date.now() / 1000) + 3600 }),
      }),
    );
    await page.route("**/api/me", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: "user-v7", email: "couple@inviwedd.date", role: "user" }),
      }),
    );
    await page.route("**/api/weddings/v7-demo-wedding", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "v7-demo-wedding",
          slug: "huy-hoang-thuy-dung",
          ownerId: "user-v7",
          templateId: "nhat-ky-mua-yeu",
          plan: "pro",
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-18T08:00:00Z",
          events: [
            {
              id: "evt-1",
              weddingId: "v7-demo-wedding",
              title: "Tiệc Cưới Nhà Trai",
              startsAt: "2027-03-20T18:00:00+07:00",
              lunarDate: "13 tháng 2 Đinh Mùi",
              venueName: "Trung tâm Tiệc cưới Lotus",
              venueAddress: "Quận 1, TP. Hồ Chí Minh",
              position: 0,
            },
          ],
          photos: [],
          content: {
            couple: {
              groomName: "Huy Hoàng",
              brideName: "Thùy Dung",
              groomFullName: "Vũ Huy Hoàng",
              brideFullName: "Trần Thùy Dung",
              groomParents: "Ông Vũ Minh Quân & Bà Trần Thu Hà",
              brideParents: "Ông Trần Hoàng Nam & Bà Phạm Ngọc Mai",
            },
            date: "2027-03-20T18:00:00+07:00",
            mealMode: "both",
          },
        }),
      }),
    );
    await page.route("**/api/weddings/v7-demo-wedding/stats", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          updatedState
            ? { total: 65, accepted: 49, declined: 4, pending: 12, wishes: 19, acceptedHeadcount: 68, meatCount: 42, vegCount: 7, eventCounts: [] }
            : { total: 64, accepted: 48, declined: 4, pending: 12, wishes: 18, acceptedHeadcount: 66, meatCount: 42, vegCount: 6, eventCounts: [] },
        ),
      }),
    );
    await page.route("**/api/weddings/v7-demo-wedding/guests*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockGuests(updatedState)),
      }),
    );

    await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding?tab=guests`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(800);

    // Xử lý màn hình Auth0 Consent ("Authorize App -> Accept") hoặc đăng nhập dev nếu phiên hết hạn
    for (let attempt = 0; attempt < 3; attempt++) {
      const curUrl = page.url();
      if (curUrl.startsWith(baseUrl) && curUrl.includes("/dashboard")) break;

      const acceptBtn = page.locator('button:has-text("Accept"), button[value="accept"]').first();
      if (await acceptBtn.isVisible().catch(() => false)) {
        console.log("[DASHBOARD AUTH] Clicking Auth0 Accept consent...");
        await acceptBtn.click();
        await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(1200);
        continue;
      }

      const emailInp = page.locator('input[name="username"], input[type="email"]').first();
      if (await emailInp.isVisible().catch(() => false)) {
        console.log("[DASHBOARD AUTH] Logging in with dev account...");
        await emailInp.fill("admin@gmail.com");
        const passInp = page.locator('input[name="password"], input[type="password"]').first();
        if (await passInp.isVisible().catch(() => false)) {
          await passInp.fill("Admin123$$$");
        }
        const submitAuth = page.locator('button[type="submit"], button:has-text("Continue")').first();
        if (await submitAuth.isVisible().catch(() => false)) {
          await submitAuth.click();
          await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
          await page.waitForTimeout(1500);
        }
        continue;
      }
      await page.waitForTimeout(800);
    }

    if (!page.url().includes("/dashboard/weddings/v7-demo-wedding")) {
      await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding?tab=guests`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }
    if (!page.url().includes("/dashboard")) {
      throw new Error(`Không vào được /dashboard (URL hiện tại: ${page.url()})`);
    }
    if (hasAuth) {
      await context.storageState({ path: storageStatePath }).catch(() => {});
    }
    await preparePage(page);

    // Chuyển sang clock-locked để ghi mượt 30fps
    await cdp.send("Animation.enable");
    await page.clock.install({ time: Date.now() });
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

    const file = "03-dashboard-stats.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(1500);

    // Kích hoạt nhảy số realtime 48 -> 49 khách, 6 -> 7 Chay
    updatedState = true;
    const searchInput = page.locator('input[placeholder*="Tìm" i] >> visible=true').first();
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill(" ");
      await rec.recordMs(350);
      await searchInput.fill("");
    }
    await rec.recordMs(4400);

    const stats = await rec.close();
    clips.push({
      id: "dashboard-stats",
      file,
      label: "Dashboard nhảy số khách & mặn/chay",
      focalX: 50,
      focalY: 36,
      scaleFactor,
      ...stats,
    });

    await context.close();
  }

  return clips;
}

function buildMockUnopenedGuests() {
  const guests = [
    {
      id: "g-u1",
      weddingId: "v7-demo-wedding",
      name: "Chị Minh Thư",
      slug: "chi-minh-thu",
      phone: "0908456123",
      relationshipGroup: "close_friend",
      side: "bride",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T09:10:00Z",
    },
    {
      id: "g-u2",
      weddingId: "v7-demo-wedding",
      name: "Anh Tuấn Kiệt",
      slug: "anh-tuan-kiet",
      phone: "0912789456",
      relationshipGroup: "peer_formal",
      side: "groom",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T09:05:00Z",
    },
    {
      id: "g-u3",
      weddingId: "v7-demo-wedding",
      name: "Gia đình Cô Lan",
      slug: "gia-dinh-co-lan",
      phone: "0983112233",
      relationshipGroup: "elder",
      side: "bride",
      status: "pending",
      plusOnes: 1,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T08:55:00Z",
    },
    {
      id: "g-o1",
      weddingId: "v7-demo-wedding",
      name: "Chị Lan Phương",
      slug: "chi-lan-phuong",
      phone: "0903123456",
      relationshipGroup: "close_friend",
      side: "bride",
      status: "accepted",
      plusOnes: 1,
      diet: "veg",
      isSent: true,
      viewCount: 3,
      createdAt: "2026-12-16T08:40:00Z",
    },
    {
      id: "g-u4",
      weddingId: "v7-demo-wedding",
      name: "Anh Hoàng Nam",
      slug: "anh-hoang-nam",
      phone: "0937654321",
      relationshipGroup: "colleague",
      side: "groom",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T08:30:00Z",
    },
    {
      id: "g-o2",
      weddingId: "v7-demo-wedding",
      name: "Anh Đức Anh",
      slug: "anh-duc-anh",
      phone: "0918456789",
      relationshipGroup: "peer_formal",
      side: "groom",
      status: "accepted",
      plusOnes: 0,
      diet: "meat",
      isSent: true,
      viewCount: 2,
      createdAt: "2026-12-16T08:20:00Z",
    },
    {
      id: "g-u5",
      weddingId: "v7-demo-wedding",
      name: "Bạn Khánh Linh",
      slug: "ban-khanh-linh",
      phone: "0975223344",
      relationshipGroup: "close_friend",
      side: "bride",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T08:10:00Z",
    },
  ];
  // Bổ sung đủ 38 khách chưa xem + 112 khách đã xem = 150 khách thật để dòng "Hiển thị 38 khách" khớp 100% chip "Chưa xem 38"
  const extraLastNames = ["Nguyễn", "Trần", "Lê", "Phạm", "Huỳnh", "Hoàng", "Vũ", "Đặng"];
  const extraFirstNames = ["Minh Anh", "Quốc Bảo", "Thảo Vy", "Gia Huy", "Ngọc Trâm", "Hữu Nghĩa", "Thanh Mai", "Bảo Long"];
  for (let i = 6; i <= 38; i++) {
    const ln = extraLastNames[i % extraLastNames.length];
    const fn = extraFirstNames[i % extraFirstNames.length];
    guests.push({
      id: `g-u${i}`,
      weddingId: "v7-demo-wedding",
      name: `${ln} ${fn} (${i})`,
      slug: `khach-chua-xem-${i}`,
      phone: `090${String(1000000 + i).slice(-7)}`,
      relationshipGroup: "peer_formal",
      side: i % 2 === 0 ? "groom" : "bride",
      status: "pending",
      plusOnes: 0,
      diet: null,
      isSent: true,
      viewCount: 0,
      createdAt: "2026-12-16T07:50:00Z",
    });
  }
  for (let i = 3; i <= 112; i++) {
    const ln = extraLastNames[i % extraLastNames.length];
    const fn = extraFirstNames[(i + 3) % extraFirstNames.length];
    guests.push({
      id: `g-o${i}`,
      weddingId: "v7-demo-wedding",
      name: `${ln} ${fn}`,
      slug: `khach-da-xem-${i}`,
      phone: `091${String(2000000 + i).slice(-7)}`,
      relationshipGroup: "peer_formal",
      side: i % 2 === 0 ? "bride" : "groom",
      status: i <= 86 ? "accepted" : i <= 106 ? "pending" : "declined",
      plusOnes: 0,
      diet: i <= 11 ? "veg" : "meat",
      isSent: true,
      viewCount: (i % 3) + 1,
      createdAt: "2026-12-16T07:00:00Z",
    });
  }
  return {
    items: guests,
    page: 1,
    pageSize: 200,
    total: 150,
    totalPages: 1,
    summary: {
      total: 150,
      unsent: 0,
      sent: 150,
      opened: 112,
      unopened: 38,
      accepted: 86,
      pending: 58,
      declined: 6,
      veg: 11,
      unassigned: 150,
      checkedIn: 0,
      byEvent: {},
    },
    allGuestNames: guests.map((g) => g.name),
  };
}

async function setupMockDashboardAuth(page, baseUrl) {
  await page.route("**/auth/profile", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ sub: "auth0|v7-demo", email: "admin@gmail.com", name: "Huy Hoàng & Thùy Dung" }),
    }),
  );
  await page.route("**/auth/access-token*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ token: "mock-token", expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    }),
  );
  await page.route("**/api/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "user-v7", email: "couple@inviwedd.date", role: "user" }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "v7-demo-wedding",
        slug: "huy-hoang-thuy-dung",
        ownerId: "user-v7",
        templateId: "nhat-ky-mua-yeu",
        plan: "pro",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-18T08:00:00Z",
        events: [
          {
            id: "evt-1",
            weddingId: "v7-demo-wedding",
            title: "Tiệc Cưới Nhà Trai",
            startsAt: "2027-03-20T18:00:00+07:00",
            lunarDate: "13 tháng 2 Đinh Mùi",
            venueName: "Trung tâm Tiệc cưới Lotus",
            venueAddress: "Quận 1, TP. Hồ Chí Minh",
            position: 0,
          },
        ],
        photos: [],
        content: {
          couple: {
            groomName: "Huy Hoàng",
            brideName: "Thùy Dung",
            groomFullName: "Vũ Huy Hoàng",
            brideFullName: "Trần Thùy Dung",
            groomParents: "Ông Vũ Minh Quân & Bà Trần Thu Hà",
            brideParents: "Ông Trần Hoàng Nam & Bà Phạm Ngọc Mai",
          },
          date: "2027-03-20T18:00:00+07:00",
          mealMode: "both",
        },
      }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding/stats", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        total: 150,
        accepted: 86,
        declined: 6,
        pending: 58,
        wishes: 24,
        acceptedHeadcount: 108,
        meatCount: 75,
        vegCount: 11,
        eventCounts: [],
      }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding/guests*", (route) => {
    const reqUrl = new URL(route.request().url());
    const data = buildMockUnopenedGuests();
    const isUnopenedQuery =
      reqUrl.searchParams.get("filter") === "unopened" ||
      reqUrl.searchParams.get("status") === "unopened" ||
      reqUrl.searchParams.get("view") === "unopened";
    if (isUnopenedQuery) {
      data.items = data.items.filter((g) => g.viewCount === 0);
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });

  // Ngăn việc mở tab Zalo ngoài khi kiểm thử nút Copy/Mở Zalo
  await page.addInitScript(() => {
    window.open = () => null;
  });

  // Helper điều hướng Auth0 nếu phiên dev hết hạn
  return async () => {
    await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding?tab=guests`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(800);

    for (let attempt = 0; attempt < 8; attempt++) {
      const curUrl = page.url();
      if (curUrl.startsWith(baseUrl) && curUrl.includes("/dashboard")) break;

      const acceptBtn = page.locator('button:has-text("Accept"), button[value="accept"]').first();
      if (await acceptBtn.isVisible().catch(() => false)) {
        console.log("[DASHBOARD AUTH] Clicking Auth0 Accept consent...");
        await acceptBtn.click();
        await page.waitForLoadState("load", { timeout: 25000 }).catch(() => {});
        await page.waitForTimeout(1500);
        continue;
      }

      const passInp = page.locator('input[name="password"], input[type="password"]').first();
      const emailInp = page.locator('input[name="username"], input[type="email"]').first();
      const hasPass = await passInp.isVisible().catch(() => false);
      const hasEmail = await emailInp.isVisible().catch(() => false);

      if (hasEmail || hasPass) {
        if (hasEmail) {
          console.log("[DASHBOARD AUTH] Filling email...");
          await emailInp.fill("admin@gmail.com");
        }
        if (hasPass) {
          console.log("[DASHBOARD AUTH] Filling password...");
          await passInp.fill("Admin123$$$");
        }
        const submitAuth = page
          .locator('button[type="submit"], button[name="action"][value="default"], button:has-text("Continue")')
          .first();
        if (await submitAuth.isVisible().catch(() => false)) {
          await submitAuth.click();
          await page.waitForLoadState("load", { timeout: 25000 }).catch(() => {});
          await page.waitForTimeout(1800);
        }
        continue;
      }

      await page.waitForTimeout(1000);
    }

    if (!page.url().includes("/dashboard/weddings/v7-demo-wedding")) {
      await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding?tab=guests`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }
    if (!page.url().includes("/dashboard")) {
      throw new Error(`Không vào được /dashboard (URL hiện tại: ${page.url()})`);
    }
  };
}

async function captureUnopenedTrackerMode({ browser, baseUrl, ffmpegBin, outDir, scaleFactor }) {
  const clips = [];
  const storageStatePath = path.join(ROOT_DIR, "output", ".cache", "auth-state.json");
  const hasAuth = fs.existsSync(storageStatePath);

  const ctxOpts = {
    viewport: { width: 540, height: 960 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
    locale: "vi-VN",
    permissions: ["clipboard-read", "clipboard-write"],
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  };
  if (hasAuth) {
    ctxOpts.storageState = storageStatePath;
  }

  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  const navigateDashboard = await setupMockDashboardAuth(page, baseUrl);
  await navigateDashboard();

  // Đợi GuestTable render danh sách khách mock ("Chị Minh Thư") — dùng visible=true tránh match bảng desktop bị ẩn
  await page.locator('text="Chị Minh Thư" >> visible=true').first().waitFor({ state: "visible", timeout: 15000 });
  fs.mkdirSync(path.dirname(storageStatePath), { recursive: true });
  await context.storageState({ path: storageStatePath }).catch(() => {});
  await preparePage(page);
  await installTouchDot(page);
  await page.mouse.move(0, 0);

  // Chuyển sang clock-locked để ghi mượt 30fps CFR
  await cdp.send("Animation.enable");
  await page.clock.install({ time: Date.now() });
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

  // 1. 01-hook-list.mp4 (~3.2s, 1620x2880): Danh sách khách rõ nét có nhãn "Chưa xem" ngay từ frame 0
  {
    const firstCard = page.locator('text="Chị Minh Thư" >> visible=true').first();
    await jumpScrollNearLocator(page, firstCard, 270);
    const file = "01-hook-list.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(3200);
    const stats = await rec.close();
    clips.push({
      id: "hook-list",
      file,
      label: "Danh sách khách có nhãn Chưa xem",
      focalX: 50,
      focalY: 45,
      scaleFactor,
      ...stats,
    });
  }

  // 2. 02-filter-unopened.mp4 (~5.2s, 1620x2880): Chạm "Bộ lọc" -> hiện chip "Chưa xem 38" -> chạm lọc
  {
    const filterBtn = page.locator('button:has-text("Bộ lọc") >> visible=true').first();
    await jumpScrollNearLocator(page, filterBtn, 160);
    const file = "02-filter-unopened.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(550);
    await tapRecorded(page, rec, filterBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 950 });

    const unopenedChip = page.locator('button:has-text("Chưa xem") >> visible=true').first();
    if (await unopenedChip.isVisible().catch(() => false)) {
      await tapRecorded(page, rec, unopenedChip, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 2800 });
    } else {
      await rec.recordMs(2800);
    }

    const stats = await rec.close();
    clips.push({
      id: "filter-unopened",
      file,
      label: "Mở Bộ lọc và chọn Chưa xem",
      focalX: 50,
      focalY: 36,
      scaleFactor,
      ...stats,
    });
  }

  // 3. 03-copy-open-zalo.mp4 (~5.2s, 1620x2880): Thẻ khách "Chưa xem" -> chạm "Copy lại (Zalo)" -> toast + nút "Mở Zalo"
  {
    const copyBtn = page.locator('button:has-text("Copy lại (Zalo)") >> visible=true').first();
    await jumpScrollNearLocator(page, copyBtn, 320);
    const file = "03-copy-open-zalo.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(900);
    if (await copyBtn.isVisible().catch(() => false)) {
      await tapRecorded(page, rec, copyBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 3600 });
    } else {
      await rec.recordMs(3600);
    }
    const stats = await rec.close();
    clips.push({
      id: "copy-open-zalo",
      file,
      label: "Copy lại lời mời và nút Mở Zalo",
      focalX: 50,
      focalY: 46,
      scaleFactor,
      ...stats,
    });
  }

  await context.close();
  return clips;
}

async function captureCloneSecondMode({ browser, baseUrl, ffmpegBin, outDir, scaleFactor }) {
  const clips = [];
  const storageStatePath = path.join(ROOT_DIR, "output", ".cache", "auth-state.json");
  const hasAuth = fs.existsSync(storageStatePath);

  const ctxOpts = {
    viewport: { width: 540, height: 960 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
    locale: "vi-VN",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  };
  if (hasAuth) {
    ctxOpts.storageState = storageStatePath;
  }

  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  const parentWedding = {
    id: "v7-demo-wedding",
    slug: "huy-hoang-thuy-dung",
    ownerId: "user-v7",
    templateId: "nhat-ky-mua-yeu",
    plan: "pro",
    parentWeddingId: null,
    childWedding: null,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-18T08:00:00Z",
    events: [
      {
        id: "evt-1",
        weddingId: "v7-demo-wedding",
        title: "Tiệc Cưới Nhà Trai",
        startsAt: "2027-01-18T10:30:00+07:00",
        lunarDate: "11 tháng 12 Bính Ngọ",
        venueName: "Sảnh Hoa Sen · Q.1",
        venueAddress: "123 Lê Duẩn, Quận 1, TP. HCM",
        position: 0,
      },
    ],
    photos: [],
    content: {
      couple: {
        groomName: "Huy Hoàng",
        brideName: "Thùy Dung",
        groomFullName: "Vũ Huy Hoàng",
        brideFullName: "Trần Thùy Dung",
        groomParents: "Ông Vũ Minh Quân & Bà Trần Thu Hà",
        brideParents: "Ông Trần Hoàng Nam & Bà Phạm Ngọc Mai",
      },
      hostFirst: "groom",
      date: "2027-01-18T10:30:00+07:00",
      mealMode: "both",
    },
  };

  const childWedding = {
    ...parentWedding,
    id: "v7-demo-wedding-2",
    slug: "huy-hoang-thuy-dung-nha-gai",
    parentWeddingId: "v7-demo-wedding",
    childWedding: null,
    events: [
      {
        id: "evt-2",
        weddingId: "v7-demo-wedding-2",
        title: "Tiệc Cưới Nhà Gái",
        startsAt: "2027-01-24T18:00:00+07:00",
        lunarDate: "17 tháng 12 Bính Ngọ",
        venueName: "Sảnh Ánh Dương · Q.7",
        venueAddress: "45 Nguyễn Hữu Thọ, Quận 7, TP. HCM",
        position: 0,
      },
    ],
    content: {
      ...parentWedding.content,
      hostFirst: "bride",
      date: "2027-01-24T18:00:00+07:00",
    },
  };

  await page.route("**/auth/profile", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ sub: "auth0|v7-demo", email: "admin@gmail.com", name: "Huy Hoàng & Thùy Dung" }),
    }),
  );
  await page.route("**/auth/access-token*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ token: "mock-token", expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    }),
  );
  await page.route("**/api/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "user-v7", email: "couple@inviwedd.date", role: "user" }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding/clone-second", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ wedding: childWedding, alreadyExists: false }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(parentWedding),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding/stats", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        total: 86,
        accepted: 64,
        declined: 4,
        pending: 18,
        wishes: 12,
        acceptedHeadcount: 78,
        meatCount: 54,
        vegCount: 10,
        eventCounts: [],
      }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding/guests*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(buildMockGuests(false)),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding-2", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(childWedding),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding-2/stats", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        total: 0,
        accepted: 0,
        declined: 0,
        pending: 0,
        wishes: 0,
        acceptedHeadcount: 0,
        meatCount: 0,
        vegCount: 0,
        eventCounts: [],
      }),
    }),
  );
  await page.route("**/api/weddings/v7-demo-wedding-2/guests*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [],
        page: 1,
        pageSize: 50,
        total: 0,
        totalPages: 1,
        summary: {
          total: 0,
          unsent: 0,
          sent: 0,
          opened: 0,
          unopened: 0,
          accepted: 0,
          pending: 0,
          declined: 0,
          veg: 0,
          unassigned: 0,
          checkedIn: 0,
          byEvent: {},
        },
        allGuestNames: [],
      }),
    }),
  );

  // Điều hướng vào trang chi tiết thiệp chính (có xử lý Auth0 2 bước nếu phiên hết hạn)
  await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding`, {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });
  await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);

  for (let attempt = 0; attempt < 8; attempt++) {
    const curUrl = page.url();
    if (curUrl.startsWith(baseUrl) && curUrl.includes("/dashboard")) break;

    const acceptBtn = page.locator('button:has-text("Accept"), button[value="accept"]').first();
    if (await acceptBtn.isVisible().catch(() => false)) {
      await acceptBtn.click();
      await page.waitForLoadState("load", { timeout: 25000 }).catch(() => {});
      await page.waitForTimeout(1500);
      continue;
    }

    const passInp = page.locator('input[name="password"], input[type="password"]').first();
    const emailInp = page.locator('input[name="username"], input[type="email"]').first();
    const hasPass = await passInp.isVisible().catch(() => false);
    const hasEmail = await emailInp.isVisible().catch(() => false);
    if (hasEmail || hasPass) {
      if (hasEmail) await emailInp.fill("admin@gmail.com");
      if (hasPass) await passInp.fill("Admin123$$$");
      const submitAuth = page
        .locator('button[type="submit"], button[name="action"][value="default"], button:has-text("Continue")')
        .first();
      if (await submitAuth.isVisible().catch(() => false)) {
        await submitAuth.click();
        await page.waitForLoadState("load", { timeout: 25000 }).catch(() => {});
        await page.waitForTimeout(1800);
      }
      continue;
    }
    await page.waitForTimeout(1000);
  }

  if (!page.url().includes("/dashboard/weddings/v7-demo-wedding")) {
    await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1000);
  }

  const bannerBtn = page.locator('button:has-text("Tạo thiệp thứ 2 miễn phí") >> visible=true').first();
  await bannerBtn.waitFor({ state: "visible", timeout: 15000 });
  fs.mkdirSync(path.dirname(storageStatePath), { recursive: true });
  await context.storageState({ path: storageStatePath }).catch(() => {});
  await preparePage(page);
  await installTouchDot(page);
  await page.mouse.move(0, 0);

  await cdp.send("Animation.enable");
  await page.clock.install({ time: Date.now() });
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

  // 1. 01-hook-banner.mp4 (~3.4s, 1620x2880): Hiện rõ banner "Tặng kèm miễn phí thiệp thứ 2" ngay frame 0
  {
    await page.evaluate(() => window.scrollTo(0, 0));
    await advanceWithoutRecording(page, 250);
    const file = "01-hook-banner.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(3400);
    const stats = await rec.close();
    clips.push({ id: "hook-banner", file, label: "Banner tặng thiệp thứ 2 miễn phí", scaleFactor, ...stats });
  }

  // 2. 02-clone-dialog.mp4 (~5.2s, 1620x2880): Chạm "Tạo thiệp thứ 2 miễn phí" -> Dialog 3 quyền lợi -> chạm "Tạo thiệp thứ 2 ngay"
  {
    const file = "02-clone-dialog.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(500);
    await tapRecorded(page, rec, bannerBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 2800 });

    const confirmBtn = page.locator('button:has-text("Tạo thiệp thứ 2 ngay") >> visible=true').first();
    if (await confirmBtn.isVisible().catch(() => false)) {
      await tapRecorded(page, rec, confirmBtn, { xRatio: 0.5, yRatio: 0.5, holdAfterMs: 1200 });
    } else {
      await rec.recordMs(1200);
    }

    const stats = await rec.close();
    clips.push({ id: "clone-dialog", file, label: "Hộp thoại tạo thiệp thứ 2", scaleFactor, ...stats });
  }

  // 3. 03-second-wedding-ready.mp4 (~5.5s, 1620x2880): Thiệp thứ 2 độc lập (slug -nha-gai + toast thành công + danh sách khách tách biệt)
  {
    await page.clock.fastForward(1500);
    await advanceWithoutRecording(page, 900);
    if (!page.url().includes("v7-demo-wedding-2")) {
      await page.goto(`${baseUrl}/dashboard/weddings/v7-demo-wedding-2`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await page.waitForLoadState("load", { timeout: 15000 }).catch(() => {});
      await preparePage(page);
    }
    await page.locator('text="huy-hoang-thuy-dung-nha-gai" >> visible=true').first().waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0));
    await advanceWithoutRecording(page, 350);

    const file = "03-second-wedding-ready.mp4";
    const rec = new MicroClipRecorder(ffmpegBin, page, cdp, path.join(outDir, file));
    await rec.recordMs(5400);
    const stats = await rec.close();
    clips.push({ id: "second-wedding-ready", file, label: "Thiệp thứ 2 link riêng & khách tách biệt", scaleFactor, ...stats });
  }

  await context.close();
  return clips;
}

async function main() {
  const args = parseArgs(process.argv);
  const mode = (args.mode || "showcase").trim().toLowerCase();
  const hiRes = args["hi-res"] === "true";
  const scaleFactor = hiRes ? 3 : 2;
  const slug = (
    args.slug ||
    (mode === "pain-point"
      ? "chot-mam-tiec"
      : mode === "unopened-tracker"
        ? "theo-doi-mo-thiep"
        : mode === "clone-second"
          ? "tach-thiep-nha-trai-nha-gai"
          : "nhat-ky-mua-yeu")
  )
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");
  const isProd = args.prod === "true";
  const baseUrl = (args["base-url"] || (isProd ? "https://inviwedd.date" : "http://localhost:3000")).replace(/\/+$/, "");
  const pageUrl = `${baseUrl}/mau/${encodeURIComponent(slug)}?embed=1&externalAudio=1`;
  const healthUrl =
    mode === "pain-point" || mode === "unopened-tracker" || mode === "clone-second"
      ? `${baseUrl}/mau/nhat-ky-mua-yeu`
      : `${baseUrl}/mau/${encodeURIComponent(slug)}`;

  console.log(
    `[VIDEO-STUDIO CAPTURE] mode=${mode}, slug=${slug}, scale=${scaleFactor}x (${540 * scaleFactor}x${960 * scaleFactor}), checking ${healthUrl}...`,
  );
  await assertServerReachable(healthUrl, isProd);

  const ffmpegBin = resolveBinary("ffmpeg");
  const tmpSlugDir = path.join(STUDIO_DIR, "tmp", slug);
  const publicClipsDir = path.join(STUDIO_DIR, "public", "clips", slug);
  fs.mkdirSync(tmpSlugDir, { recursive: true });
  fs.mkdirSync(publicClipsDir, { recursive: true });

  const browser = await launchChromium(scaleFactor);
  try {
    let clips;
    if (mode === "pain-point") {
      clips = await capturePainPointMode({
        browser,
        baseUrl,
        ffmpegBin,
        outDir: tmpSlugDir,
        scaleFactor,
      });
    } else if (mode === "unopened-tracker") {
      clips = await captureUnopenedTrackerMode({
        browser,
        baseUrl,
        ffmpegBin,
        outDir: tmpSlugDir,
        scaleFactor,
      });
    } else if (mode === "clone-second") {
      clips = await captureCloneSecondMode({
        browser,
        baseUrl,
        ffmpegBin,
        outDir: tmpSlugDir,
        scaleFactor,
      });
    } else {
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
      await page.clock.install({ time: Date.now() });

      await page.route("**/api/rsvp", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: true, success: true, slug: `khach-${slug}` }),
        });
      });

      await page.goto(pageUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});
      await preparePage(page);
      await installTouchDot(page);
      await page.mouse.move(0, 0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);

      await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 30));

      if (slug === "nhat-ky-mua-yeu") {
        clips = await captureNhatKyMuaYeu(page, cdp, ffmpegBin, tmpSlugDir);
      } else {
        throw new Error(`Chưa có kịch bản micro-clips cho mẫu "${slug}".`);
      }

      await context.close();
    }

    // Đồng bộ micro-clips sang public/clips/<slug>/ để Remotion staticFile() đọc sạch sẽ trên Windows
    for (const clip of clips) {
      fs.copyFileSync(path.join(tmpSlugDir, clip.file), path.join(publicClipsDir, clip.file));
    }

    const manifest = {
      mode,
      slug,
      url: healthUrl,
      fps: FPS,
      width: 540 * scaleFactor,
      height: 960 * scaleFactor,
      scaleFactor,
      capturedAt: new Date().toISOString(),
      clips,
    };
    const manifestPath = path.join(tmpSlugDir, "manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");

    console.log("MICRO_CLIPS_CAPTURE_OK", {
      mode,
      slug,
      resolution: `${540 * scaleFactor}x${960 * scaleFactor}`,
      count: clips.length,
      tmpDir: tmpSlugDir,
      clips: clips.map((c) => `${c.file} (${c.durationSec}s)`),
    });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("[VIDEO-STUDIO CAPTURE ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});
