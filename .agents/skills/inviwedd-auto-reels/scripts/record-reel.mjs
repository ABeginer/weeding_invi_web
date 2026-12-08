import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith("--") && i + 1 < argv.length) {
      args[key.slice(2)] = argv[++i];
    }
  }
  return args;
}

let cachedFontFaceCss = null;
function getEmbeddedLabelFontCss() {
  if (cachedFontFaceCss !== null) return cachedFontFaceCss;
  const candidates = [
    ["Plus Jakarta Sans Reel", ".agents/skills/inviwedd-auto-reels/assets/fonts/PlusJakartaSans-SemiBold.ttf"],
    ["Be Vietnam Pro Reel", ".agents/skills/inviwedd-auto-reels/assets/fonts/BeVietnamPro-SemiBold.ttf"],
  ];
  for (const [family, rel] of candidates) {
    const abs = path.resolve(rel);
    if (fs.existsSync(abs)) {
      const b64 = fs.readFileSync(abs).toString("base64");
      cachedFontFaceCss = `@font-face { font-family: "${family}"; src: url("data:font/ttf;base64,${b64}") format("truetype"); font-weight: 600; font-style: normal; }`;
      return cachedFontFaceCss;
    }
  }
  cachedFontFaceCss = "";
  return cachedFontFaceCss;
}

function getCleanCssText() {
  const fontFace = getEmbeddedLabelFontCss();
  return `
    ${fontFace}
    * { scrollbar-width: none !important; }
    *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    nextjs-portal { display: none !important; }
    #inviwedd-reel-cursor {
      position: fixed;
      left: -80px;
      top: -80px;
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: rgba(139, 30, 36, 0.12);
      border: 2px solid #8B1E24;
      box-shadow: none;
      transform: translate(-50%, -50%) scale(1);
      transition: left 240ms cubic-bezier(0.22, 1, 0.36, 1), top 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 130ms ease, opacity 160ms ease;
      pointer-events: none;
      z-index: 2147483647;
      opacity: 0;
    }
    #inviwedd-reel-cursor.active {
      opacity: 1;
    }
    #inviwedd-reel-cursor.pressed {
      transform: translate(-50%, -50%) scale(0.78);
    }
    .inviwedd-reel-ripple {
      position: fixed;
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      border: 2px solid #8B1E24;
      background: rgba(139, 30, 36, 0.10);
      transform: translate(-50%, -50%) scale(0.85);
      opacity: 0.9;
      pointer-events: none;
      z-index: 2147483646;
      animation: inviweddRipple 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes inviweddRipple {
      to {
        transform: translate(-50%, -50%) scale(2.0);
        opacity: 0;
      }
    }
    #inviwedd-reel-scene-label {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      padding: 60px 26px 8px;
      background: #FAF7F2;
      font-family: "Plus Jakarta Sans Reel", "Plus Jakarta Sans", "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #78716C;
      z-index: 2147483640;
      pointer-events: none;
    }
    #inviwedd-reel-scene-label::after {
      content: "";
      position: absolute;
      left: 26px;
      right: 26px;
      bottom: 0;
      height: 1px;
      background: #E7E0D6;
    }
  `;
}

function buildCursorInitScript() {
  const cssLiteral = JSON.stringify(getCleanCssText());
  return `(() => {
    const injectStyle = () => {
      if (document.getElementById("inviwedd-reel-clean-css")) return;
      const style = document.createElement("style");
      style.id = "inviwedd-reel-clean-css";
      style.textContent = ${cssLiteral};
      (document.head || document.documentElement).appendChild(style);
    };

    const ensureCursor = () => {
      injectStyle();
      if (!document.body || document.getElementById("inviwedd-reel-cursor")) return;
      const dot = document.createElement("div");
      dot.id = "inviwedd-reel-cursor";
      document.body.appendChild(dot);
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ensureCursor, { once: true });
    } else {
      ensureCursor();
    }
    window.addEventListener("load", ensureCursor);
  })();`;
}

async function ensureInjected(page) {
  const cssText = getCleanCssText();
  await page.evaluate((cleanCss) => {
    let style = document.getElementById("inviwedd-reel-clean-css");
    if (!style) {
      style = document.createElement("style");
      style.id = "inviwedd-reel-clean-css";
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = cleanCss;
    if (document.body && !document.getElementById("inviwedd-reel-cursor")) {
      const dot = document.createElement("div");
      dot.id = "inviwedd-reel-cursor";
      document.body.appendChild(dot);
    }
  }, cssText);
}

async function humanSmoothScroll(page, deltaY, durationMs = 900) {
  await page.evaluate(
    async ({ delta, duration }) => {
      const pickScrollHost = () => {
        const docEl = document.scrollingElement || document.documentElement;
        if (docEl.scrollHeight > window.innerHeight + 4) return null;
        for (const el of document.querySelectorAll("div, main, section")) {
          const st = window.getComputedStyle(el);
          if (
            (st.overflowY === "auto" || st.overflowY === "scroll" || st.overflowY === "overlay") &&
            el.scrollHeight > el.clientHeight + 10
          ) {
            return el;
          }
        }
        return null;
      };
      const host = pickScrollHost();
      const startY = host ? host.scrollTop : window.scrollY;
      await new Promise((resolve) => {
        const startTime = performance.now();
        const easeInOutCubic = (t) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const step = (now) => {
          const p = Math.min(1, (now - startTime) / Math.max(120, duration));
          const nextTop = startY + delta * easeInOutCubic(p);
          if (host) {
            host.scrollTop = nextTop;
          } else {
            window.scrollTo({ top: nextTop, behavior: "auto" });
          }
          if (p < 1) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    },
    { delta: deltaY, duration: durationMs },
  );
}

async function resolveTargetLocator(page, scene) {
  if (scene.selector) {
    return page.locator(scene.selector).first();
  }
  if (scene.text) {
    return page.getByRole("button", { name: scene.text }).first();
  }
  throw new Error(`Scene thiếu selector hoặc text: ${JSON.stringify(scene)}`);
}

async function scrollToLocatorSmooth(page, locator, durationMs = 750, offsetY = -120) {
  await locator.waitFor({ state: "visible", timeout: 15000 });
  const scrollPlan = await locator.evaluate((el, offset) => {
    let host = el.parentElement;
    while (host && host !== document.body && host !== document.documentElement) {
      const st = window.getComputedStyle(host);
      if (
        (st.overflowY === "auto" || st.overflowY === "scroll" || st.overflowY === "overlay") &&
        host.scrollHeight > host.clientHeight + 10
      ) {
        break;
      }
      host = host.parentElement;
    }
    const useWindow = !host || host === document.body || host === document.documentElement;
    const rect = el.getBoundingClientRect();
    const vh = useWindow ? window.innerHeight || 932 : host.clientHeight;
    const relTop = useWindow ? rect.top : rect.top - host.getBoundingClientRect().top;
    const relBottom = useWindow ? rect.bottom : rect.bottom - host.getBoundingClientRect().top;

    if (relTop >= vh * 0.14 && relBottom <= vh * 0.80) {
      return { deltaY: 0 };
    }
    return { deltaY: relTop + offset };
  }, offsetY);

  if (Math.abs(scrollPlan.deltaY) > 12) {
    await page.evaluate(
      async ({ elSelector, delta, duration, offset }) => {
        // Re-resolve scroll host via same logic
        void elSelector;
        void offset;
        const docEl = document.scrollingElement || document.documentElement;
        let host = null;
        if (docEl.scrollHeight <= window.innerHeight + 4) {
          for (const node of document.querySelectorAll("div, main, section")) {
            const st = window.getComputedStyle(node);
            if (
              (st.overflowY === "auto" || st.overflowY === "scroll" || st.overflowY === "overlay") &&
              node.scrollHeight > node.clientHeight + 10
            ) {
              host = node;
              break;
            }
          }
        }
        const startY = host ? host.scrollTop : window.scrollY;
        await new Promise((resolve) => {
          const startTime = performance.now();
          const easeInOutCubic = (t) =>
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const step = (now) => {
            const p = Math.min(1, (now - startTime) / Math.max(120, duration));
            const nextTop = startY + delta * easeInOutCubic(p);
            if (host) host.scrollTop = nextTop;
            else window.scrollTo({ top: nextTop, behavior: "auto" });
            if (p < 1) requestAnimationFrame(step);
            else resolve();
          };
          requestAnimationFrame(step);
        });
      },
      { elSelector: "", delta: scrollPlan.deltaY, duration: durationMs, offset: offsetY },
    );
  }
}

async function showCursorAndRipple(page, x, y, press = true) {
  await ensureInjected(page);
  await page.evaluate(
    ({ cx, cy, doPress }) => {
      const dot = document.getElementById("inviwedd-reel-cursor");
      if (!dot) return;
      const wasActive = dot.classList.contains("active");
      if (!wasActive) {
        dot.style.transition = "none";
        dot.style.left = `${cx}px`;
        dot.style.top = `${cy}px`;
        void dot.offsetWidth;
        dot.style.transition = "";
        dot.classList.add("active");
      } else {
        dot.classList.add("active");
        dot.style.left = `${cx}px`;
        dot.style.top = `${cy}px`;
      }
      if (doPress) {
        setTimeout(() => dot.classList.add("pressed"), 220);
        setTimeout(() => {
          dot.classList.remove("pressed");
          const r = document.createElement("div");
          r.className = "inviwedd-reel-ripple";
          r.style.left = `${cx}px`;
          r.style.top = `${cy}px`;
          document.body?.appendChild(r);
          setTimeout(() => r.remove(), 550);
        }, 330);
      }
    },
    { cx: x, cy: y, doPress: press },
  );
}

async function hideCursor(page) {
  await page.evaluate(() => {
    const dot = document.getElementById("inviwedd-reel-cursor");
    if (dot) {
      dot.classList.remove("active", "pressed");
    }
  });
}

async function humanTap(page, scene) {
  const locator = await resolveTargetLocator(page, scene);
  if (scene.noScroll !== true) {
    await scrollToLocatorSmooth(page, locator, 650, scene.offsetY ?? -180);
  }
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error(`Không đo được boundingBox cho nút: ${JSON.stringify(scene)}`);
  }
  const cx =
    scene.cursorAnchor === "right"
      ? box.x + Math.min(box.width - 18, Math.max(box.width * 0.84, box.width - 28))
      : box.x + box.width / 2;
  const cy = box.y + box.height * 0.52;
  const pauseBefore = scene.pauseBeforeMs ?? 380;
  await showCursorAndRipple(page, cx, cy, true);
  await page.waitForTimeout(Math.max(300, pauseBefore));
  await locator.click({ force: true });
  await page.waitForTimeout(260);
  await hideCursor(page);
  await page.waitForTimeout(Math.max(0, (scene.pauseAfterMs ?? 1500) - 260));
}

async function humanType(page, scene) {
  const locator = await resolveTargetLocator(page, scene);
  await scrollToLocatorSmooth(page, locator, 600, scene.offsetY ?? -220);
  const box = await locator.boundingBox();
  if (box) {
    await showCursorAndRipple(page, box.x + box.width / 2, box.y + box.height / 2, true);
    await page.waitForTimeout(380);
  }
  await locator.click();
  if (scene.clear !== false) {
    await locator.fill("");
  }
  await locator.pressSequentially(String(scene.text ?? ""), {
    delay: scene.delayMs ?? 45,
  });
  await page.waitForTimeout(scene.pauseAfterMs ?? 450);
}

async function humanSelect(page, scene) {
  const locator = await resolveTargetLocator(page, scene);
  if (scene.noScroll !== true) {
    await scrollToLocatorSmooth(page, locator, 650, scene.offsetY ?? -220);
  }
  const box = await locator.boundingBox();
  if (box) {
    const cx =
      scene.cursorAnchor === "right"
        ? box.x + Math.min(box.width - 24, box.width * 0.85)
        : box.x + box.width / 2;
    await showCursorAndRipple(page, cx, box.y + box.height / 2, true);
    await page.waitForTimeout(300);
  }
  await locator.selectOption(String(scene.value));
  await page.waitForTimeout(240);
  await hideCursor(page);
  await page.waitForTimeout(Math.max(0, (scene.pauseAfterMs ?? 900) - 240));
}

async function isolateCard(page, scene) {
  const locator = await resolveTargetLocator(page, scene);
  await locator.waitFor({ state: "attached", timeout: 15000 });
  const scale = Number(scene.scale ?? 1.0);
  const bg = String(scene.background ?? "#FAF7F2");
  const padding = String(scene.padding ?? "104px 20px 286px");
  const maxWidth = String(scene.maxWidth ?? "436px");
  const useShadow = scene.shadow !== false;
  const clearSelfBg = scene.clearSelfBg === true;
  const overflowHidden = scene.overflowHidden === true;
  const footerNote = scene.footerNote ? String(scene.footerNote) : "";
  await locator.evaluate(
    (el, { cardScale, stageBg, stagePadding, cardMaxWidth, keepShadow, clearBg, clipOverflow, noteText }) => {
      el.style.removeProperty("display");
      el.style.setProperty("display", "block", "important");
      let cur = el;
      while (cur && cur.parentElement) {
        const parent = cur.parentElement;
        for (const sib of Array.from(parent.children)) {
          if (sib === cur) continue;
          const tag = sib.tagName;
          if (
            tag === "SCRIPT" ||
            tag === "STYLE" ||
            sib.id === "inviwedd-reel-cursor" ||
            sib.id === "inviwedd-reel-scene-label"
          ) {
            continue;
          }
          sib.style.setProperty("display", "none", "important");
        }
        if (parent !== document.body && parent !== document.documentElement) {
          parent.style.setProperty("padding", "0", "important");
          parent.style.setProperty("margin", "0", "important");
          parent.style.setProperty("max-width", "none", "important");
          parent.style.setProperty("width", "100%", "important");
          parent.style.setProperty("min-height", "0", "important");
          parent.style.setProperty("height", "auto", "important");
          parent.style.setProperty("max-height", "none", "important");
          parent.style.setProperty("overflow", "visible", "important");
          parent.style.setProperty("background", "transparent", "important");
          parent.style.setProperty("border", "none", "important");
          parent.style.setProperty("box-shadow", "none", "important");
          parent.style.setProperty("display", "block", "important");
          parent.style.setProperty("opacity", "1", "important");
          parent.style.setProperty("transform", "none", "important");
          parent.style.setProperty("content-visibility", "visible", "important");
          parent.style.setProperty("contain-intrinsic-size", "none", "important");
        }
        cur = parent;
      }

      for (const floating of Array.from(document.querySelectorAll('a[href*="zalo.me"], button[aria-label*="Zalo"], [aria-label*="Zalo"]'))) {
        if (!el.contains(floating)) {
          floating.style.setProperty("display", "none", "important");
        }
      }

      el.style.setProperty("opacity", "1", "important");
      document.documentElement.style.setProperty("background", stageBg, "important");
      document.body.style.setProperty("background", stageBg, "important");
      document.body.style.setProperty("height", "960px", "important");
      document.body.style.setProperty("min-height", "960px", "important");
      document.body.style.setProperty("display", "flex", "important");
      document.body.style.setProperty("align-items", "center", "important");
      document.body.style.setProperty("justify-content", "center", "important");
      document.body.style.setProperty("padding", stagePadding, "important");
      document.body.style.setProperty("overflow", "hidden", "important");

      el.style.setProperty("width", "100%", "important");
      el.style.setProperty("max-width", cardMaxWidth, "important");
      el.style.setProperty("margin", "0 auto", "important");
      el.style.setProperty("transform", `scale(${cardScale})`, "important");
      el.style.setProperty("transform-origin", "center center", "important");
      if (clipOverflow) {
        el.style.setProperty("overflow", "hidden", "important");
        el.style.setProperty("position", "relative", "important");
      }
      if (clearBg) {
        el.style.setProperty("background", "transparent", "important");
        el.style.setProperty("padding", "0", "important");
      }
      if (keepShadow) {
        el.style.setProperty("box-shadow", "0 1px 0 rgba(28, 25, 23, 0.04)", "important");
      } else {
        el.style.setProperty("box-shadow", "none", "important");
      }

      if (noteText && !document.getElementById("inviwedd-reel-demo-note")) {
        const note = document.createElement("p");
        note.id = "inviwedd-reel-demo-note";
        note.textContent = noteText;
        note.style.cssText =
          "margin-top: 10px; text-align: right; font-size: 11px; font-weight: 500; color: #78716C; font-family: 'Plus Jakarta Sans Reel', 'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif;";
        el.appendChild(note);
      }

      window.scrollTo({ top: 0, behavior: "auto" });
    },
    {
      cardScale: scale,
      stageBg: bg,
      stagePadding: padding,
      cardMaxWidth: maxWidth,
      keepShadow: useShadow,
      clearBg: clearSelfBg,
      clipOverflow: overflowHidden,
      noteText: footerNote,
    },
  );
  await page.waitForTimeout(scene.pauseAfterMs ?? 500);
}

async function setSceneLabel(page, labelText) {
  await page.evaluate((txt) => {
    let el = document.getElementById("inviwedd-reel-scene-label");
    if (!txt) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = "inviwedd-reel-scene-label";
      document.body?.appendChild(el);
    }
    el.textContent = txt;
  }, String(labelText || ""));
}

async function cleanDemoUi(page, scene) {
  const guestName = String(scene.guestName || "Anh Minh Hoàng");
  const compactForm = scene.compactForm !== false;
  const hideHeroTail = scene.hideHeroTail === true;
  await page.evaluate(
    ({ replacementGuest, shrinkForm, stripHeroTail }) => {
      const removePatterns = [
        "Đây là bản xem thử",
        "Chế độ xem thử",
        "Thiệp đã cố định thực đơn này",
      ];
      for (const el of Array.from(document.querySelectorAll("p, span, div"))) {
        if (el.children.length === 0) {
          const t = (el.textContent || "").trim();
          if (removePatterns.some((pat) => t.includes(pat))) {
            el.style.setProperty("display", "none", "important");
          }
        }
      }
      const replaceNames = ["Quý Khách Quý Mến", "Bạn Minh Khang"];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue) continue;
        for (const fromName of replaceNames) {
          if (node.nodeValue.includes(fromName)) {
            node.nodeValue = node.nodeValue.split(fromName).join(replacementGuest);
          }
        }
      }
      for (const inp of Array.from(document.querySelectorAll("input"))) {
        const isRsvpName = inp.id && inp.id.startsWith("tpl-name-input");
        const matchesOld = replaceNames.some((n) => inp.value && inp.value.includes(n));
        if (matchesOld || (isRsvpName && !inp.value.trim())) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
          if (setter) setter.call(inp, replacementGuest);
          else inp.value = replacementGuest;
          inp.setAttribute("value", replacementGuest);
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      if (shrinkForm) {
        const ta = document.querySelector("#rsvp textarea");
        if (ta) {
          ta.style.setProperty("height", "44px", "important");
          ta.style.setProperty("min-height", "44px", "important");
        }
        const heading = document.querySelector("#rsvp h2");
        if (heading) {
          heading.style.setProperty("margin-bottom", "2px", "important");
        }
      }
      if (stripHeroTail) {
        const root =
          document.querySelector("[data-template-id]") ||
          document.querySelector("main") ||
          document.body;
        const heroSec = root.querySelector("section");
        if (heroSec) {
          for (const p of Array.from(heroSec.querySelectorAll("p, blockquote"))) {
            const txt = (p.textContent || "").trim();
            if (txt.includes("Giữa muôn ngàn ngã rẽ") || (txt.startsWith("“") && txt.length > 40)) {
              p.style.setProperty("display", "none", "important");
              if (p.nextElementSibling) {
                p.nextElementSibling.style.setProperty("display", "none", "important");
              }
            }
          }
        }
        for (const ft of Array.from(document.querySelectorAll("footer"))) {
          ft.style.setProperty("display", "none", "important");
        }
      }
    },
    { replacementGuest: guestName, shrinkForm: compactForm, stripHeroTail: hideHeroTail },
  );
}

async function frameOpenedHero(page, scene) {
  const scale = Number(scene.scale ?? 0.70);
  const topPx = Number(scene.topPx ?? 104);
  const clipHeight = Number(scene.clipHeight ?? 775);
  await page.evaluate(
    ({ heroScale, offsetTop, maxNaturalH }) => {
      const target =
        document.querySelector("[data-template-id]") ||
        document.querySelector("main") ||
        document.body;
      if (!target) return;
      document.documentElement.style.setProperty("background", "#FAF7F2", "important");
      document.body.style.setProperty("background", "#FAF7F2", "important");
      document.body.style.setProperty("overflow", "hidden", "important");
      document.body.style.setProperty("height", "960px", "important");
      const sections = Array.from(target.querySelectorAll("section"));
      sections.forEach((sec, idx) => {
        if (idx > 0) sec.style.setProperty("display", "none", "important");
      });
      if (sections[0]) {
        for (const p of Array.from(sections[0].querySelectorAll("p, blockquote"))) {
          const txt = (p.textContent || "").trim();
          if (txt.includes("Giữa muôn ngàn ngã rẽ") || (txt.startsWith("“") && txt.length > 40)) {
            p.style.setProperty("display", "none", "important");
            if (p.nextElementSibling) {
              p.nextElementSibling.style.setProperty("display", "none", "important");
            }
          }
        }
        sections[0].style.setProperty("padding-bottom", "20px", "important");
        sections[0].style.setProperty("min-height", "0", "important");
      }
      for (const ft of Array.from(target.querySelectorAll("footer"))) {
        ft.style.setProperty("display", "none", "important");
      }
      target.style.setProperty("transition", "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)", "important");
      target.style.setProperty("transform-origin", "top center", "important");
      target.style.setProperty("transform", `translateY(${offsetTop}px) scale(${heroScale})`, "important");
      target.style.setProperty("min-height", "0", "important");
      target.style.setProperty("height", `${maxNaturalH}px`, "important");
      target.style.setProperty("max-height", `${maxNaturalH}px`, "important");
      target.style.setProperty("overflow", "hidden", "important");
      target.style.setProperty("border", "1px solid #E7E0D6", "important");
      target.style.setProperty("background", "#FAF7F2", "important");
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    { heroScale: scale, offsetTop: topPx, maxNaturalH: clipHeight },
  );
  if (scene.pauseAfterMs) {
    await page.waitForTimeout(scene.pauseAfterMs);
  }
}

async function runStatsStep(page, scene) {
  const cardLoc = page
    .locator(scene.cardSelector || 'div:has(> div > h3:has-text("Quản lý phản hồi tức thì"))')
    .first();
  const hlLoc = page.locator(scene.highlightSelector).first();
  await cardLoc.waitFor({ state: "visible", timeout: 15000 });
  await hlLoc.waitFor({ state: "visible", timeout: 15000 });

  const zoomScale = Number(scene.zoomScale ?? 1.15);
  const zoomOrigin = String(scene.zoomOrigin ?? "50% 50%");
  const accent = String(scene.color ?? "#8B1E24");
  const durationMs = Number(scene.durationMs ?? 1600);

  await cardLoc.evaluate(
    (card, { zScale, zOrigin }) => {
      card.style.setProperty("transition", "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)", "important");
      card.style.setProperty("transform-origin", zOrigin, "important");
      card.style.setProperty("transform", `scale(${zScale})`, "important");
    },
    { zScale: zoomScale, zOrigin: zoomOrigin },
  );

  await hlLoc.evaluate(
    (el, { borderAccent }) => {
      el.dataset.prevBorder = el.style.border || "";
      el.dataset.prevRadius = el.style.borderRadius || "";
      el.dataset.prevPadding = el.style.padding || "";
      el.dataset.prevBg = el.style.backgroundColor || "";
      el.style.setProperty("transition", "border-color 220ms ease, background-color 220ms ease", "important");
      el.style.setProperty("border-radius", "12px", "important");
      if (parseFloat(window.getComputedStyle(el).paddingTop || "0") < 4) {
        el.style.setProperty("padding", "8px 10px", "important");
      }
      el.style.setProperty("border", `1.5px solid ${borderAccent}`, "important");
      el.style.setProperty("background-color", "#FFFFFF", "important");
    },
    { borderAccent: accent },
  );

  if (scene.incrementSelector && scene.newText) {
    await page.waitForTimeout(Number(scene.incrementDelayMs ?? 380));
    const incLoc = page.locator(scene.incrementSelector).first();
    await incLoc.evaluate(
      (el, { nextText, accentColor }) => {
        el.style.setProperty("display", "inline-block", "important");
        el.style.setProperty("transition", "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), color 220ms ease", "important");
        el.textContent = nextText;
        el.style.setProperty("color", accentColor, "important");
        el.style.setProperty("transform", "scale(1.16)", "important");
        window.setTimeout(() => {
          el.style.setProperty("transform", "scale(1.0)", "important");
        }, 260);
      },
      { nextText: String(scene.newText), accentColor: accent },
    );
    if (scene.barSelector && scene.newBarWidth) {
      await page.locator(scene.barSelector).first().evaluate((bar, w) => {
        bar.style.setProperty("transition", "width 300ms ease", "important");
        bar.style.setProperty("width", w, "important");
      }, String(scene.newBarWidth));
    }
    await page.waitForTimeout(Math.max(200, durationMs - Number(scene.incrementDelayMs ?? 380)));
  } else {
    await page.waitForTimeout(durationMs);
  }

  await hlLoc.evaluate((el) => {
    el.style.border = el.dataset.prevBorder || "";
    el.style.borderRadius = el.dataset.prevRadius || "";
    el.style.padding = el.dataset.prevPadding || "";
    el.style.backgroundColor = el.dataset.prevBg || "";
  });
}

async function enableDietToggle(page) {
  await page.evaluate(() => {
    const rsvp = document.getElementById("rsvp") || document.body;
    const labelSpan = Array.from(rsvp.querySelectorAll("span")).find(
      (s) => s.textContent?.trim() === "Thực đơn",
    );
    if (!labelSpan) return;
    const container = labelSpan.parentElement;
    if (!container) return;
    labelSpan.textContent = "Ăn chay / Ăn mặn";

    const grid = container.querySelector("div.grid");
    const meatBtn = grid?.querySelector("button");
    const declinedBtn = Array.from(rsvp.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Tiếc quá"),
    );
    if (!grid || !meatBtn) return;

    const primaryClass = meatBtn.className.replace(/\bcursor-default\b|\bopacity-90\b/g, "").trim();
    const outlineClass = declinedBtn
      ? declinedBtn.className
          .replace(/\bmin-h-11\b|\brounded-full\b|\bpx-4\b|\bpy-2\b|\btext-sm\b|\bshadow-sm\b/g, "")
          .trim() + " inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-colors"
      : primaryClass;

    grid.classList.remove("grid-cols-1");
    grid.classList.add("grid-cols-2");

    const vegBtn = document.createElement("button");
    vegBtn.type = "button";
    vegBtn.textContent = "Chay";
    vegBtn.className = outlineClass;
    vegBtn.setAttribute("aria-pressed", "false");

    meatBtn.disabled = false;
    meatBtn.className = primaryClass;
    meatBtn.setAttribute("aria-pressed", "true");

    const activate = (activeBtn, inactiveBtn) => {
      activeBtn.className = primaryClass;
      activeBtn.setAttribute("aria-pressed", "true");
      inactiveBtn.className = outlineClass;
      inactiveBtn.setAttribute("aria-pressed", "false");
    };
    meatBtn.addEventListener("click", () => activate(meatBtn, vegBtn));
    vegBtn.addEventListener("click", () => activate(vegBtn, meatBtn));

    grid.appendChild(vegBtn);
    const note = container.querySelector("p");
    if (note && note.textContent?.includes("cố định thực đơn")) {
      note.remove();
    }
  });
}

async function highlightLocator(page, scene) {
  const locator = await resolveTargetLocator(page, scene);
  await locator.waitFor({ state: "visible", timeout: 15000 });
  const color = String(scene.color ?? "#8B1E24");
  const scale = Number(scene.scale ?? 1.03);
  const durationMs = Number(scene.durationMs ?? 1500);
  const editorial = scene.editorial !== false;

  if (scene.showCursor === true) {
    const box = await locator.boundingBox();
    if (box) {
      await showCursorAndRipple(page, box.x + box.width * 0.78, box.y + box.height * 0.5, false);
    }
  }

  await locator.evaluate(
    (el, { accent, targetScale, isEditorial }) => {
      el.dataset.prevTransition = el.style.transition || "";
      el.dataset.prevTransform = el.style.transform || "";
      el.dataset.prevBoxShadow = el.style.boxShadow || "";
      el.dataset.prevBorderColor = el.style.borderColor || "";
      el.dataset.prevBorderRadius = el.style.borderRadius || "";
      el.dataset.prevPadding = el.style.padding || "";
      el.dataset.prevBg = el.style.backgroundColor || "";
      el.dataset.prevZ = el.style.zIndex || "";
      el.dataset.prevPos = el.style.position || "";

      el.style.setProperty("position", "relative", "important");
      el.style.setProperty("z-index", "30", "important");
      el.style.setProperty(
        "transition",
        "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 240ms ease, background-color 240ms ease",
        "important",
      );
      el.style.setProperty("border-radius", isEditorial ? "12px" : "16px", "important");
      if (parseFloat(window.getComputedStyle(el).paddingTop || "0") < 4) {
        el.style.setProperty("padding", "10px 12px", "important");
      }
      el.style.setProperty("border", `${isEditorial ? "1.5px" : "2px"} solid ${accent}`, "important");
      el.style.setProperty(
        "box-shadow",
        isEditorial ? "none" : `0 10px 28px rgba(31, 29, 26, 0.14), 0 0 0 4px ${accent}33`,
        "important",
      );
      el.style.setProperty("background-color", "#FFFFFF", "important");
      el.style.setProperty("transform", `scale(${targetScale})`, "important");
    },
    { accent: color, targetScale: scale, isEditorial: editorial },
  );

  await page.waitForTimeout(durationMs);

  await locator.evaluate((el) => {
    el.style.transform = el.dataset.prevTransform || "";
    el.style.boxShadow = el.dataset.prevBoxShadow || "";
    el.style.borderColor = el.dataset.prevBorderColor || "";
    el.style.border = "";
    el.style.borderRadius = el.dataset.prevBorderRadius || "";
    el.style.padding = el.dataset.prevPadding || "";
    el.style.backgroundColor = el.dataset.prevBg || "";
    el.style.zIndex = el.dataset.prevZ || "";
    el.style.position = el.dataset.prevPos || "";
  });
  await hideCursor(page);
}

async function renderCtaEndCard(browser, preset, outPath) {
  const htmlPath = preset.ctaHtml
    ? path.resolve(String(preset.ctaHtml))
    : path.resolve(".agents/skills/inviwedd-auto-reels/templates/cta-endcard.html");
  const ctx = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const cta = preset.cta ?? {};
  await page.evaluate((cfg) => {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };
    set("cta-eyebrow", cfg.eyebrow);
    set("cta-title-top", cfg.titleTop);
    set("cta-title-highlight", cfg.titleHighlight);
    set("cta-pill-url", cfg.pillUrl);
    set("cta-badges", cfg.badges);
  }, cta);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: outPath });
  await ctx.close();
}

async function launchChromium() {
  const candidates = [
    { headless: true },
    { headless: true, channel: "chrome" },
    { headless: true, channel: "msedge" },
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

async function recordHookVideo(browser, preset, outDir) {
  if (!preset.hookHtml) return null;
  const htmlPath = path.resolve(String(preset.hookHtml));
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Không tìm thấy hookHtml: ${htmlPath}`);
  }
  const hookDuration = Number(preset.hookDuration || 3.0);
  const hookWebmPath = path.join(outDir, "hook.webm");

  const ctx = await browser.newContext({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "vi-VN",
    recordVideo: {
      dir: outDir,
      size: { width: 430, height: 932 },
    },
  });

  const page = await ctx.newPage();
  const startedAt = performance.now();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const loadedElapsed = (performance.now() - startedAt) / 1000;
  // Cắt tối thiểu nếu có trễ load, giữ nguyên hiệu ứng pop-in 0.6s đầu ngay frame 0
  const hookTrimStartSec = Math.max(0, loadedElapsed - 0.05);
  await page.waitForTimeout(Math.round(hookDuration * 1000) + 450);

  const video = page.video();
  await page.close();
  const saved = await video.path();
  await ctx.close();

  if (fs.existsSync(hookWebmPath)) fs.unlinkSync(hookWebmPath);
  fs.renameSync(saved, hookWebmPath);

  return {
    hookWebmPath,
    hookDuration,
    hookTrimStartSec: Number(hookTrimStartSec.toFixed(3)),
  };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.preset || !args["out-dir"]) {
    throw new Error("Usage: node record-reel.mjs --preset <preset.json> --out-dir <dir> [--base-url <url>]");
  }

  const preset = JSON.parse(fs.readFileSync(args.preset, "utf8"));
  const outDir = path.resolve(args["out-dir"]);
  fs.mkdirSync(outDir, { recursive: true });

  const baseUrl = String(args["base-url"] || preset.baseUrl || "https://inviwedd.date").replace(/\/+$/, "");
  const ctaOutPath = path.join(outDir, "cta-endcard.png");
  const rawWebmPath = path.join(outDir, "raw.webm");
  const metaOutPath = path.join(outDir, "recording-meta.json");

  const browser = await launchChromium();
  try {
    await renderCtaEndCard(browser, preset, ctaOutPath);
    const hookInfo = await recordHookVideo(browser, preset, outDir);

    const openSegment = async () => {
      const segCtx = await browser.newContext({
        viewport: { width: 540, height: 960 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        locale: "vi-VN",
        recordVideo: {
          dir: outDir,
          size: { width: 540, height: 960 },
        },
      });
      await segCtx.addInitScript(buildCursorInitScript());
      const segPage = await segCtx.newPage();
      return { segCtx, segPage, segStartAt: performance.now() };
    };

    const clipSegments = [];
    const closeSegment = async (segState, segTrimStart) => {
      const video = segState.segPage.video();
      await segState.segPage.close();
      const savedPath = await video.path();
      await segState.segCtx.close();
      const segFile = path.join(outDir, `raw-seg-${clipSegments.length}.webm`);
      if (fs.existsSync(segFile)) fs.unlinkSync(segFile);
      fs.renameSync(savedPath, segFile);
      if (clipSegments.length === 0) {
        if (fs.existsSync(rawWebmPath)) fs.unlinkSync(rawWebmPath);
        fs.copyFileSync(segFile, rawWebmPath);
      }
      clipSegments.push({
        path: segFile,
        trimStartSec: Number(segTrimStart.toFixed(3)),
      });
    };

    let activeSeg = await openSegment();
    let page = activeSeg.segPage;
    let trimStartSec = 0;
    let firstNavRecorded = false;
    let pendingCutTrim = false;

    const latchCutTrimIfPending = () => {
      if (pendingCutTrim) {
        trimStartSec = Math.max(0, (performance.now() - activeSeg.segStartAt - 40) / 1000);
        pendingCutTrim = false;
      }
    };

    for (const scene of preset.scenes ?? []) {
      switch (scene.action) {
        case "goto": {
          const targetUrl = String(scene.path || "/").startsWith("http")
            ? scene.path
            : `${baseUrl}${scene.path.startsWith("/") ? "" : "/"}${scene.path}`;
          if (scene.cleanCut === true && firstNavRecorded) {
            await closeSegment(activeSeg, trimStartSec);
            activeSeg = await openSegment();
            page = activeSeg.segPage;
            trimStartSec = 0;
            pendingCutTrim = true;
          }
          await page.goto(targetUrl, {
            waitUntil: scene.waitUntil || (scene.cleanCut ? "load" : "networkidle"),
            timeout: 45000,
          });
          if (scene.waitForSelector) {
            await page.locator(scene.waitForSelector).first().waitFor({ state: "visible", timeout: 20000 });
          }
          if (scene.hydrationMs) {
            await page.waitForTimeout(Number(scene.hydrationMs));
          }
          await ensureInjected(page);
          if (scene.cleanCut !== true) {
            await page.waitForTimeout(scene.waitMs ?? 800);
          } else if (scene.waitMs) {
            await page.waitForTimeout(scene.waitMs);
          }
          if (!firstNavRecorded) {
            firstNavRecorded = true;
            // Cắt phần trắng lúc trình duyệt đang chờ tải trang đầu tiên
            trimStartSec = Math.max(0, (performance.now() - activeSeg.segStartAt - 550) / 1000);
          }
          break;
        }
        case "wait": {
          latchCutTrimIfPending();
          await page.waitForTimeout(scene.ms ?? 1000);
          break;
        }
        case "smoothScroll": {
          latchCutTrimIfPending();
          await page.evaluate(() => {
            document.documentElement.style.scrollBehavior = "auto";
            document.querySelectorAll('img[loading="lazy"]').forEach((img) => img.setAttribute("loading", "eager"));
          });
          await humanSmoothScroll(page, scene.deltaY ?? 360, scene.durationMs ?? 900);
          if (scene.pauseAfterMs) await page.waitForTimeout(scene.pauseAfterMs);
          break;
        }
        case "enableDietToggle": {
          await enableDietToggle(page);
          break;
        }
        case "cleanDemoUi": {
          await cleanDemoUi(page, scene);
          break;
        }
        case "frameOpenedHero": {
          latchCutTrimIfPending();
          await frameOpenedHero(page, scene);
          break;
        }
        case "setSceneLabel": {
          await setSceneLabel(page, scene.text);
          break;
        }
        case "statsStep": {
          latchCutTrimIfPending();
          await runStatsStep(page, scene);
          console.log("SCENE_STATS_STEP:", scene.highlightSelector, { elapsedSec: Number(((performance.now() - activeSeg.segStartAt) / 1000).toFixed(2)) });
          break;
        }
        case "scrollToSelector": {
          latchCutTrimIfPending();
          const loc = page.locator(scene.selector).first();
          await scrollToLocatorSmooth(page, loc, scene.durationMs ?? 800, scene.offsetY ?? -140);
          const curY = await page.evaluate(() => window.scrollY);
          console.log("SCENE_SCROLL_TO:", scene.selector, { elapsedSec: Number(((performance.now() - activeSeg.segStartAt) / 1000).toFixed(2)), scrollY: Math.round(curY) });
          if (scene.pauseAfterMs) await page.waitForTimeout(scene.pauseAfterMs);
          break;
        }
        case "tap": {
          latchCutTrimIfPending();
          await humanTap(page, scene);
          const curY = await page.evaluate(() => window.scrollY);
          console.log("SCENE_TAP:", scene.selector || scene.text, { elapsedSec: Number(((performance.now() - activeSeg.segStartAt) / 1000).toFixed(2)), scrollY: Math.round(curY) });
          break;
        }
        case "type": {
          latchCutTrimIfPending();
          await humanType(page, scene);
          break;
        }
        case "select": {
          latchCutTrimIfPending();
          await humanSelect(page, scene);
          break;
        }
        case "isolateCard": {
          const pauseMs = scene.pauseAfterMs ?? 500;
          await isolateCard(page, { ...scene, pauseAfterMs: 60 });
          latchCutTrimIfPending();
          if (pauseMs > 60) {
            await page.waitForTimeout(pauseMs - 60);
          }
          console.log("SCENE_ISOLATE_CARD:", scene.selector, { elapsedSec: Number(((performance.now() - activeSeg.segStartAt) / 1000).toFixed(2)), trimStartSec: Number(trimStartSec.toFixed(2)) });
          break;
        }
        case "highlight": {
          latchCutTrimIfPending();
          await highlightLocator(page, scene);
          console.log("SCENE_HIGHLIGHT:", scene.selector, { elapsedSec: Number(((performance.now() - activeSeg.segStartAt) / 1000).toFixed(2)) });
          break;
        }
        case "replaceText": {
          await page.evaluate(
            ({ from, to }) => {
              const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
              let node;
              while ((node = walker.nextNode())) {
                if (node.nodeValue && node.nodeValue.includes(from)) {
                  node.nodeValue = node.nodeValue.split(from).join(to);
                }
              }
            },
            { from: String(scene.from || ""), to: String(scene.to || "") },
          );
          break;
        }
        default:
          throw new Error(`Không hỗ trợ scene action: ${scene.action}`);
      }
    }

    const totalElapsedSec = (performance.now() - activeSeg.segStartAt) / 1000;
    await closeSegment(activeSeg, trimStartSec);

    fs.writeFileSync(
      metaOutPath,
      JSON.stringify(
        {
          baseUrl,
          rawWebmPath,
          clipSegments,
          ctaOutPath,
          trimStartSec: clipSegments[0]?.trimStartSec ?? 0,
          recordedElapsedSec: Number(totalElapsedSec.toFixed(3)),
          hookWebmPath: hookInfo?.hookWebmPath || null,
          hookDuration: hookInfo?.hookDuration || 0,
          hookTrimStartSec: hookInfo?.hookTrimStartSec || 0,
        },
        null,
        2,
      ),
      "utf8",
    );

    console.log("RECORD_OK", { rawWebmPath, ctaOutPath, trimStartSec: Number(trimStartSec.toFixed(2)) });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("RECORD_FAILED:", err);
  process.exit(1);
});
