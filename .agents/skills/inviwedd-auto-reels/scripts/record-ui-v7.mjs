/**
 * Quay UI thật từ codebase Next.js cho Pipeline v7:
 * - Shot 1: Mẫu "Hổ Phách Mật Thư" -> mở thiệp (~1.8s+) -> smoothScrollToElement (rAF easeInOutCubic 1400ms) -> điền RSVP (Tham dự + Chay + Gửi, chặn POST /api/rsvp).
 * - Shot 2: Dashboard quản lý khách mời (/dashboard/weddings/...) có số nhảy realtime (48 khách / 06 suất chay -> 49 khách / 07 suất chay + dòng khách mới).
 *
 * Lưu ý bảo mật:
 * - Tuyệt đối không bypass Auth0 ở server. Nếu /dashboard chuyển hướng về /auth/login, truyền INVIWEDD_STORAGE_STATE=<file.json> đã đăng nhập thật.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "output", "reels", "chot-mam-tiec-v7");
const UI_DIR = path.join(OUT_DIR, "ui");
const TIMINGS_PATH = path.join(OUT_DIR, "timings.json");
const BASE_URL = (process.env.INVIWEDD_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const STORAGE_STATE =
  process.env.INVIWEDD_STORAGE_STATE ||
  (fs.existsSync(path.join(ROOT, "output", ".cache", "auth-state.json"))
    ? path.join(ROOT, "output", ".cache", "auth-state.json")
    : "");

fs.mkdirSync(UI_DIR, { recursive: true });

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith("--") && i + 1 < argv.length) {
      args[k.slice(2)] = argv[++i];
    }
  }
  return args;
}

async function launchChromium() {
  const launchArgs = ["--disable-blink-features=AutomationControlled"];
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

async function newMobileContext(browser, storageStatePath) {
  const opts = {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: UI_DIR, size: { width: 780, height: 1688 } },
    locale: "vi-VN",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  };
  if (storageStatePath && fs.existsSync(storageStatePath)) {
    opts.storageState = storageStatePath;
  }
  return await browser.newContext(opts);
}

async function injectPrepCurtainAndSyncMarker(page) {
  await page.evaluate(() => {
    let curtain = document.getElementById("v7-prep-curtain");
    if (!curtain) {
      curtain = document.createElement("div");
      curtain.id = "v7-prep-curtain";
      curtain.style.cssText =
        "position:fixed;inset:0;background:#FAF7F2;z-index:2147483645;pointer-events:none;";
      document.documentElement.appendChild(curtain);
    }
    let marker = document.getElementById("v7-sync-marker");
    if (!marker) {
      marker = document.createElement("div");
      marker.id = "v7-sync-marker";
      marker.style.cssText =
        "position:fixed;left:0;top:0;width:36px;height:36px;background:#00FF00;z-index:2147483647;pointer-events:none;";
      document.documentElement.appendChild(marker);
    }
  });
}

async function revealRecordingFrame(page) {
  await page.evaluate(() => {
    document.getElementById("v7-prep-curtain")?.remove();
    document.getElementById("v7-sync-marker")?.remove();
  });
}

async function prepareMediaAndFonts(page) {
  await page.evaluate(async () => {
    // Ẩn devtools & thanh nổi không liên quan
    const cleanStyle = document.createElement("style");
    cleanStyle.textContent = `
      * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
      *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      nextjs-portal, #__next-build-watcher, [data-next-badge-root], [data-nextjs-toast] {
        display: none !important; visibility: hidden !important; opacity: 0 !important;
      }
      .rsvp-choice-nudge, .rsvp-choice-nudge-delayed {
        animation: none !important;
      }
    `;
    document.head.appendChild(cleanStyle);

    // Ẩn nhãn phụ "Đây là bản xem thử" / "Chế độ xem thử" trong UI demo
    for (const el of Array.from(document.querySelectorAll("p, span, div"))) {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (txt === "Đây là bản xem thử" || txt === "Chế độ xem thử") {
          el.style.setProperty("display", "none", "important");
        }
      }
    }

    // Tắt loading="lazy" để toàn bộ ảnh tải trước khi quay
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
              setTimeout(done, 4000);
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

async function installTouchCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById("v7-cursor")) return;
    const st = document.createElement("style");
    st.textContent = `
      @keyframes v7TapRing {
        0% { transform: translate(-50%, -50%) scale(0.72); opacity: 0.92; }
        100% { transform: translate(-50%, -50%) scale(1.75); opacity: 0; }
      }
      #v7-cursor {
        position: fixed;
        width: 26px;
        height: 26px;
        border-radius: 9999px;
        border: 2.5px solid #8B1E24;
        background: rgba(139, 30, 36, 0.16);
        pointer-events: none;
        z-index: 2147483640;
        transform: translate(-50%, -50%) scale(1);
        transition: left 180ms cubic-bezier(0.22,1,0.36,1), top 180ms cubic-bezier(0.22,1,0.36,1), transform 110ms ease, opacity 140ms ease;
        opacity: 0;
      }
      #v7-cursor.pressed {
        transform: translate(-50%, -50%) scale(0.82);
        background: rgba(139, 30, 36, 0.34);
      }
      .v7-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 9999px;
        border: 2px solid #8B1E24;
        pointer-events: none;
        z-index: 2147483639;
        animation: v7TapRing 420ms cubic-bezier(0.22,1,0.36,1) forwards;
      }
    `;
    document.head.appendChild(st);
    const cur = document.createElement("div");
    cur.id = "v7-cursor";
    document.body.appendChild(cur);
  });
}

async function moveAndTap(page, x, y, doClick = true) {
  await page.evaluate(
    ({ tx, ty }) => {
      const cur = document.getElementById("v7-cursor");
      if (!cur) return;
      cur.style.left = `${tx}px`;
      cur.style.top = `${ty}px`;
      cur.style.opacity = "1";
    },
    { tx: x, ty: y },
  );
  await page.waitForTimeout(160);
  await page.evaluate(
    ({ tx, ty }) => {
      const cur = document.getElementById("v7-cursor");
      if (cur) cur.classList.add("pressed");
      const r = document.createElement("div");
      r.className = "v7-ripple";
      r.style.left = `${tx}px`;
      r.style.top = `${ty}px`;
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 460);
    },
    { tx: x, ty: y },
  );
  if (doClick) {
    await page.mouse.click(x, y);
  }
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const cur = document.getElementById("v7-cursor");
    if (cur) {
      cur.classList.remove("pressed");
      cur.style.opacity = "0";
    }
  });
}

/**
 * Cuộn mượt dùng requestAnimationFrame + easeInOutCubic (1400ms mặc định) tới phần tử đích.
 * Tự tìm đúng scroll container của trang Next.js (kể cả div overflow-y-auto bên trong qa-runner / template).
 */
async function smoothScrollToElement(page, selector, durationMs = 1400) {
  return await page.evaluate(
    async ({ sel, dur }) => {
      const target = document.querySelector(sel);
      if (!target) return { ok: false, reason: `Missing ${sel}` };

      // Dò scroll container thực tế chứa phần tử
      let scroller = null;
      let cur = target.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        const canScrollY =
          (cs.overflowY === "auto" || cs.overflowY === "scroll") &&
          cur.scrollHeight > cur.clientHeight + 20;
        if (canScrollY) {
          scroller = cur;
          break;
        }
        cur = cur.parentElement;
      }

      const isWindow = !scroller;
      const startY = isWindow ? window.scrollY : scroller.scrollTop;
      const scrollerRect = isWindow ? { top: 0, height: window.innerHeight } : scroller.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const rawDelta = targetRect.top - scrollerRect.top - 90;
      const maxScroll = isWindow
        ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        : Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const endY = Math.max(0, Math.min(maxScroll, startY + rawDelta));

      if (!isWindow) scroller.style.scrollBehavior = "auto";
      else document.documentElement.style.scrollBehavior = "auto";

      const easeInOutCubic = (p) =>
        p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

      await new Promise((resolve) => {
        const t0 = performance.now();
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const y = startY + (endY - startY) * easeInOutCubic(p);
          if (isWindow) window.scrollTo(0, y);
          else scroller.scrollTop = y;
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });

      return { ok: true, startY: Math.round(startY), endY: Math.round(endY), isWindow };
    },
    { sel: selector, dur: durationMs },
  );
}

async function recordShot1HoPhachAndRsvp(browser) {
  const context = await newMobileContext(browser);
  const page = await context.newPage();
  const vid = page.video();
  const tPageOpen = Date.now();

  // Chặn mọi POST /api/rsvp về Supabase -> trả về giả lập thành công, không ghi rác DB
  await page.route("**/api/rsvp", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, success: true, slug: "minh-hoang-v7", wishSaved: false }),
    });
  });

  const liveSlug = (process.env.INVIWEDD_LIVE_WEDDING_SLUG || "").trim();
  const cfgB64 = Buffer.from(JSON.stringify({ mealMode: "both", plan: "pro" }), "utf-8").toString("base64");
  const url = liveSlug
    ? `${BASE_URL}/w/${encodeURIComponent(liveSlug)}`
    : `${BASE_URL}/qa/ho-phach-mat-thu?contained=0&opened=0&mode=preview&config=${encodeURIComponent(cfgB64)}`;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 35000 });
  await page.waitForLoadState("load", { timeout: 15000 }).catch(() => {});

  await injectPrepCurtainAndSyncMarker(page);
  await page.waitForTimeout(600);
  await prepareMediaAndFonts(page);
  await installTouchCursor(page);

  // Bảo đảm scrollY = 0 trước khi mở thiệp
  await page.evaluate(() => window.scrollTo(0, 0));
  const coverBtn = page.locator('[aria-label*="mở mật thư" i], [data-cover-open="true"]').first();
  await coverBtn.waitFor({ state: "visible", timeout: 15000 });
  const coverBox = await coverBtn.boundingBox();

  await revealRecordingFrame(page);
  const tStartWall = Date.now();
  const tapOffsetsSec = {};

  // 1. Bắt đầu ở scrollY = 0, bấm dấu sáp mở mật thư -> quay trọn hiệu ứng mở thiệp (~2.2s)
  await page.waitForTimeout(160);
  tapOffsetsSec.cover = Number(((Date.now() - tStartWall) / 1000 + 0.16).toFixed(3));
  await moveAndTap(
    page,
    coverBox ? coverBox.x + coverBox.width * 0.5 : 195,
    coverBox ? coverBox.y + coverBox.height * 0.58 : 440,
    true,
  );
  // Hổ Phách Mật Thư mở nắp phong thư + hiện Hero (chờ mở xong ~3.6s -> dừng ngắm ảnh cặp đôi & tên 1.8s)
  await page.locator("#rsvp").waitFor({ state: "attached", timeout: 8000 });
  // Ẩn nhãn "Đây là bản xem thử" / "Chế độ xem thử" và bỏ margin thừa trên #rsvp vừa mount
  await page.evaluate(() => {
    const rsvp = document.getElementById("rsvp");
    if (!rsvp) return;
    for (const el of Array.from(rsvp.querySelectorAll("p, span, div"))) {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (txt === "Đây là bản xem thử" || txt === "Chế độ xem thử") {
          el.style.setProperty("display", "none", "important");
        }
      }
    }
    const ta = rsvp.querySelector("textarea");
    if (ta) {
      const wrap = ta.closest("div");
      if (wrap) wrap.style.setProperty("display", "none", "important");
    }
  });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(UI_DIR, "debug-shot1-hero.png") });

  // 2. Cuộn mượt 2000ms (requestAnimationFrame + easeInOutCubic) xuống khung #rsvp
  const scrollInfo = await smoothScrollToElement(page, "#rsvp", 2000);
  console.log("[SHOT 1 SMOOTH SCROLL]", JSON.stringify(scrollInfo));
  await page.waitForTimeout(260);

  // 3. Điền form RSVP rõ ràng (~3.0s): nhập tên nếu trống, chọn "Tôi sẽ tham dự", chọn "Chay", bấm "Gửi xác nhận"
  const nameInp = page.locator('#rsvp input[id^="tpl-name-input"]').first();
  if (await nameInp.isVisible().catch(() => false)) {
    const curVal = await nameInp.inputValue();
    if (!curVal.trim() || curVal.includes("Quý Khách")) {
      await nameInp.fill("Anh Minh Hoàng");
    }
  }

  const attendBtn = page.locator('#rsvp button:has-text("Tôi sẽ tham dự")').first();
  await attendBtn.waitFor({ state: "visible", timeout: 8000 });
  const bAttend = await attendBtn.boundingBox();
  if (!bAttend) throw new Error("Không lấy được boundingBox nút Tôi sẽ tham dự");
  tapOffsetsSec.attend = Number(((Date.now() - tStartWall) / 1000 + 0.16).toFixed(3));
  await moveAndTap(page, bAttend.x + bAttend.width * 0.72, bAttend.y + bAttend.height * 0.5, true);
  await page.waitForTimeout(480);

  const vegBtn = page.locator('#rsvp button:has-text("Chay")').first();
  await vegBtn.waitFor({ state: "visible", timeout: 5000 });
  const bVeg = await vegBtn.boundingBox();
  if (!bVeg) throw new Error("Không lấy được boundingBox nút Chay");
  tapOffsetsSec.veg = Number(((Date.now() - tStartWall) / 1000 + 0.16).toFixed(3));
  await moveAndTap(page, bVeg.x + bVeg.width * 0.68, bVeg.y + bVeg.height * 0.5, true);
  await page.waitForTimeout(520);

  // Bấm nút Gửi xác nhận (kèm visual ripple + kích hoạt submit thật)
  const submitBtn = page.locator('#rsvp button[type="submit"]').first();
  const bSubmit = await submitBtn.boundingBox();
  console.log("[SHOT 1 SUBMIT BOX]", JSON.stringify(bSubmit));
  if (bSubmit) {
    tapOffsetsSec.submit = Number(((Date.now() - tStartWall) / 1000 + 0.16).toFixed(3));
    await moveAndTap(page, bSubmit.x + bSubmit.width * 0.7, bSubmit.y + bSubmit.height * 0.5, false);
  }
  await submitBtn.click({ force: true });

  if (liveSlug) {
    await page
      .locator('#rsvp button:has-text("Thay đổi lựa chọn")')
      .first()
      .waitFor({ state: "visible", timeout: 5000 });
  } else {
    await page.waitForTimeout(850);
  }
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(UI_DIR, "debug-shot1-rsvp-done.png") });

  await context.close();
  const rawVid = await vid.path();
  const outPath = path.join(UI_DIR, "shot1-ho-phach-rsvp.webm");
  fs.renameSync(rawVid, outPath);

  return {
    videoPath: outPath,
    startGuessSec: Number(((tStartWall - tPageOpen) / 1000).toFixed(3)),
    tapOffsetsSec,
    totalAvailSec: Number(((Date.now() - tStartWall) / 1000).toFixed(3)),
    scrollInfo,
  };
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
    {
      id: "g-4",
      weddingId: "v7-demo-wedding",
      name: "Gia đình Bác Hùng",
      slug: "gia-dinh-bac-hung",
      phone: "0909333444",
      relationshipGroup: "family",
      side: "groom",
      status: "accepted",
      plusOnes: 2,
      diet: "veg",
      isSent: true,
      viewCount: 4,
      createdAt: "2026-12-16T07:40:00Z",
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
          createdAt: "2026-12-17T03:00:00Z",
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

async function recordShot2DashboardRealtime(browser) {
  const context = await newMobileContext(browser, STORAGE_STATE);
  const page = await context.newPage();
  const vid = page.video();
  const tPageOpen = Date.now();
  let updatedState = false;

  // Mock Auth0 profile + access-token + API Dashboard tiếng Việt thực tế
  await page.route("**/auth/profile", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        sub: "auth0|v7-demo",
        email: "admin@gmail.com",
        name: "Huy Hoàng & Thùy Dung",
      }),
    });
  });

  await page.route("**/auth/access-token*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        token: "mock-v7-access-token",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      }),
    });
  });

  await page.route("**/api/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "user-v7", email: "couple@inviwedd.date", role: "user" }),
    });
  });

  await page.route("**/api/weddings/v7-demo-wedding", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "v7-demo-wedding",
        slug: "huy-hoang-thuy-dung",
        ownerId: "user-v7",
        templateId: "ho-phach-mat-thu",
        plan: "pro",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-16T08:00:00Z",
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
          quote: "",
          heroPhotoId: null,
          groomPhotoId: null,
          bridePhotoId: null,
          mealMode: "both",
          gift: {
            groomBankName: "",
            groomAccountName: "",
            groomAccountNumber: "",
            brideBankName: "",
            brideAccountName: "",
            brideAccountNumber: "",
          },
        },
      }),
    });
  });

  await page.route("**/api/weddings/v7-demo-wedding/stats", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        updatedState
          ? {
              total: 65,
              accepted: 49,
              declined: 4,
              pending: 12,
              wishes: 19,
              acceptedHeadcount: 68,
              meatCount: 42,
              vegCount: 7,
              eventCounts: [],
            }
          : {
              total: 64,
              accepted: 48,
              declined: 4,
              pending: 12,
              wishes: 18,
              acceptedHeadcount: 66,
              meatCount: 42,
              vegCount: 6,
              eventCounts: [],
            },
      ),
    });
  });

  await page.route("**/api/weddings/v7-demo-wedding/guests*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(buildMockGuests(updatedState)),
    });
  });

  const targetUrl = `${BASE_URL}/dashboard/weddings/v7-demo-wedding`;
  await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page.waitForTimeout(800);

  if (!page.url().startsWith(`${BASE_URL}/dashboard`)) {
    const redirectedTo = page.url();
    await context.close();
    throw new Error(
      `[BLOCKED AUTH0] Truy cập ${targetUrl} bị server (proxy.ts + app/dashboard/layout.tsx) chuyển hướng sang ${redirectedTo}. ` +
        `Cần đăng nhập thật trước và truyền INVIWEDD_STORAGE_STATE=<duong-dan-storageState.json> để quay Shot 2 Dashboard.`,
    );
  }

  await injectPrepCurtainAndSyncMarker(page);
  await prepareMediaAndFonts(page);
  await installTouchCursor(page);

  // Mở tab Khách mời để hiển thị KPI (48 -> 49 khách, 6 -> 7 Chay) + danh sách khách
  const guestsTabBtn = page.locator('button:has-text("Khách mời")').first();
  await guestsTabBtn.waitFor({ state: "visible", timeout: 15000 });
  await guestsTabBtn.click();

  await page.locator('h2:has-text("Quản lý khách mời")').waitFor({ state: "visible", timeout: 15000 });
  await page.locator('p:has-text("Chị Lan Phương") >> visible=true').first().waitFor({ state: "visible", timeout: 10000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const h2 = Array.from(document.querySelectorAll("h2")).find((el) =>
      (el.textContent || "").includes("Quản lý khách mời"),
    );
    if (h2) {
      const top = h2.getBoundingClientRect().top + window.scrollY - 68;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    }
  });
  await page.waitForTimeout(250);

  await revealRecordingFrame(page);
  const tStartWall = Date.now();
  await page.screenshot({ path: path.join(UI_DIR, "debug-shot2-before.png") });

  // 1. Giữ màn hình tổng quan ~2.0s để người xem đọc kịp 4 thẻ thống kê (48 khách, 6 Chay)
  await page.waitForTimeout(2000);

  // 2. Nhảy số realtime (48 -> 49 khách, 6 -> 7 Chay) + hiện dòng khách mới "Anh Minh Hoàng", giữ ~3.0s
  updatedState = true;
  await page.evaluate(() => {
    const inp = document.querySelector('input[type="search"]');
    if (inp) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setter?.call(inp, "a");
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(() => {
        setter?.call(inp, "");
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      }, 280);
    }
  });
  const jumpOffsetSec = Number(((Date.now() - tStartWall) / 1000 + 0.30).toFixed(3));
  await page.locator('p:has-text("Anh Minh Hoàng") >> visible=true').first().waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(2900);

  // 3. Bấm bộ lọc chậm rãi, giữ ~2.8s để thấy rõ danh sách đã lọc rồi chuyển màn kết
  const filterOffsetSec = Number(((Date.now() - tStartWall) / 1000 + 0.16).toFixed(3));
  const filterToggle = page.locator('button:has-text("Bộ lọc") >> visible=true').first();
  if (await filterToggle.isVisible().catch(() => false)) {
    const bf = await filterToggle.boundingBox();
    if (bf) await moveAndTap(page, bf.x + bf.width * 0.5, bf.y + bf.height * 0.5, true);
    else await filterToggle.click();
    await page.waitForTimeout(600);
  }
  const confirmedPill = page.locator('button:has-text("Đã xác nhận") >> visible=true').first();
  if (await confirmedPill.isVisible().catch(() => false)) {
    const bc = await confirmedPill.boundingBox();
    if (bc) await moveAndTap(page, bc.x + bc.width * 0.5, bc.y + bc.height * 0.5, true);
    else await confirmedPill.click();
    await page.waitForTimeout(550);
  }
  if (await filterToggle.isVisible().catch(() => false)) {
    await filterToggle.click();
  }
  await page.waitForTimeout(1700);

  await page.screenshot({ path: path.join(UI_DIR, "debug-shot2-after.png") });
  await context.close();
  const rawVid = await vid.path();
  const outPath = path.join(UI_DIR, "shot2-dashboard-realtime.webm");
  fs.renameSync(rawVid, outPath);

  return {
    videoPath: outPath,
    startGuessSec: Number(((tStartWall - tPageOpen) / 1000).toFixed(3)),
    jumpOffsetSec,
    filterOffsetSec,
    totalAvailSec: Number(((Date.now() - tStartWall) / 1000).toFixed(3)),
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const shotArg = args.shot || "all";

  if (!fs.existsSync(TIMINGS_PATH)) {
    throw new Error(`Chưa có timings.json tại ${TIMINGS_PATH}. Hãy chạy generate-voice-v7.py trước.`);
  }

  const browser = await launchChromium();
  const metaPath = path.join(OUT_DIR, "ui-meta.json");
  const prevMeta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, "utf-8")) : {};

  try {
    let shot1 = prevMeta.shot1 || null;
    let shot2 = prevMeta.shot2 || null;

    if (shotArg === "all" || shotArg === "1") {
      console.log("1/2 Recording Shot 1: Hổ Phách Mật Thư + RSVP...");
      shot1 = await recordShot1HoPhachAndRsvp(browser);
    }

    if (shotArg === "all" || shotArg === "2") {
      console.log("2/2 Recording Shot 2: Dashboard Realtime...");
      shot2 = await recordShot2DashboardRealtime(browser);
    }

    const meta = {
      version: "v7",
      recordedAt: new Date().toISOString(),
      shot1,
      shot2,
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");
    console.log("UI_RECORD_V7_OK", metaPath);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
