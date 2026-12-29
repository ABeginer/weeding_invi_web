"use client";

import * as React from "react";

interface ChateauCurtainCanvasProps {
  leftSrc: string;
  rightSrc: string;
  isOpening: boolean;
  isOpened: boolean;
  prefersReduced: boolean;
  className?: string;
}

const STRIPS = 64;
const OPEN_DURATION_MS = 3800;

// Precomputed per-strip geometry LUT (zero trig inside the 60/120fps render loop)
const V_LUT = new Float32Array(STRIPS);
const LAG_LUT = new Float32Array(STRIPS);
const INV_ONE_MINUS_LAG_LUT = new Float32Array(STRIPS);
const SETTLED_WIDTH_LUT = new Float32Array(STRIPS);
const CONCAVE_LUT = new Float32Array(STRIPS);
const BILLOW_LUT = new Float32Array(STRIPS);

for (let i = 0; i < STRIPS; i += 1) {
  const v = i / (STRIPS - 1);
  const lag = (1 - v) * 0.12;
  V_LUT[i] = v;
  LAG_LUT[i] = lag;
  INV_ONE_MINUS_LAG_LUT[i] = 1 / (1 - lag);
  SETTLED_WIDTH_LUT[i] = 0.45 * Math.pow(Math.cos(v * Math.PI * 0.5), 1.38);
  CONCAVE_LUT[i] = Math.pow(v, 1.15) * 0.2;
  BILLOW_LUT[i] = Math.sin(v * Math.PI);
}

/** Quintic smootherstep: zero velocity AND zero acceleration at start & end for ultra-silky cloth glide */
function easeInOutSilk(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Silky 60/120fps GPU-friendly theater-curtain parting canvas:
 * - Pre-rasterizes both curtains ONCE on resize into compact offscreen canvases (1:1 DPR match),
 *   so animation blits never resample giant source WebPs per frame.
 * - Uses 64 strips + precomputed trig LUT + zero `source-atop` readback on iOS WebKit.
 */
export function ChateauCurtainCanvas({
  leftSrc,
  rightSrc,
  isOpening,
  isOpened,
  prefersReduced,
  className,
}: ChateauCurtainCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const leftImgRef = React.useRef<HTMLImageElement | null>(null);
  const rightImgRef = React.useRef<HTMLImageElement | null>(null);
  // 1:1 pre-scaled offscreen buffers matching exact canvas pixel dimensions
  const leftBufRef = React.useRef<HTMLCanvasElement | null>(null);
  const rightBufRef = React.useRef<HTMLCanvasElement | null>(null);
  const dimsRef = React.useRef<{ w: number; h: number; dpr: number; halfW: number }>({
    w: 0,
    h: 0,
    dpr: 1,
    halfW: 0,
  });

  const startedAtRef = React.useRef<number | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const hasFinishedRef = React.useRef(false);
  const rafCountRef = React.useRef<number>(0);

  const [imagesReady, setImagesReady] = React.useState(false);

  const stateRef = React.useRef({ isOpening, isOpened, prefersReduced });
  React.useEffect(() => {
    stateRef.current = { isOpening, isOpened, prefersReduced };
  }, [isOpening, isOpened, prefersReduced]);

  React.useEffect(() => {
    let cancelled = false;
    let loaded = 0;

    const markLoaded = () => {
      loaded += 1;
      if (!cancelled && loaded >= 2) {
        setImagesReady(true);
      }
    };

    const li = new Image();
    li.decoding = "async";
    li.onload = markLoaded;
    li.onerror = markLoaded;
    li.src = leftSrc;
    leftImgRef.current = li;

    const ri = new Image();
    ri.decoding = "async";
    ri.onload = markLoaded;
    ri.onerror = markLoaded;
    ri.src = rightSrc;
    rightImgRef.current = ri;

    return () => {
      cancelled = true;
    };
  }, [leftSrc, rightSrc]);

  const rebuildBuffers = React.useCallback((cssW: number, cssH: number, dpr: number) => {
    const leftImg = leftImgRef.current;
    const rightImg = rightImgRef.current;
    if (
      !leftImg ||
      !rightImg ||
      !leftImg.complete ||
      !rightImg.complete ||
      leftImg.naturalWidth === 0 ||
      rightImg.naturalWidth === 0
    ) {
      return;
    }

    const bufW = Math.max(1, Math.round(cssW * 0.528 * dpr));
    const bufH = Math.max(1, Math.round(cssH * dpr));

    const buildOne = (img: HTMLImageElement, alignRight: boolean) => {
      const c = document.createElement("canvas");
      c.width = bufW;
      c.height = bufH;
      const bctx = c.getContext("2d");
      if (!bctx) return c;
      bctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingQuality = "high";

      // Emulate object-cover anchored at top + left/right edge for seamless lace trim
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = bufW / bufH;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      let sx = 0;
      const sy = 0;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = alignRight ? img.naturalWidth - sw : 0;
      } else {
        sh = img.naturalWidth / boxAspect;
      }
      bctx.drawImage(img, sx, sy, sw, sh, 0, 0, bufW, bufH);
      return c;
    };

    leftBufRef.current = buildOne(leftImg, true);
    rightBufRef.current = buildOne(rightImg, false);
    dimsRef.current = { w: cssW, h: cssH, dpr, halfW: cssW * 0.528 };
  }, []);

  const drawFrame = React.useCallback((rawT: number, highQuality = false) => {
    const canvas = canvasRef.current;
    const leftBuf = leftBufRef.current;
    const rightBuf = rightBufRef.current;
    if (!canvas || !leftBuf || !rightBuf) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { w, h, dpr, halfW } = dimsRef.current;
    if (w <= 0 || h <= 0) return;

    const clampedT = rawT < 0 ? 0 : rawT > 1 ? 1 : rawT;
    const openEased = easeInOutSilk(clampedT);
    const verticalReach = 1 - 0.35 * openEased;
    const activeH = h * verticalReach;
    const stripDstH = activeH / STRIPS;
    const dstH = stripDstH + 1.6;

    const bufW = leftBuf.width;
    const bufH = leftBuf.height;
    const stripSrcH = bufH / STRIPS;
    const srcHPad = stripSrcH + 0.8;

    const archWave = Math.sin(openEased * Math.PI);
    const moveEnv = Math.sin(clampedT * Math.PI) * (1 - clampedT * 0.42);
    const settlePhase = clampedT > 0.78 ? (clampedT - 0.78) / 0.22 : 0;
    const settleAmp =
      settlePhase > 0
        ? Math.sin(settlePhase * Math.PI * 1.15) * (1 - settlePhase) * 0.008
        : 0;

    // Operate directly in physical pixel coords (zero setTransform matrix overhead per frame)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = highQuality ? "high" : "low";

    const fullW = canvas.width;
    const halfWpx = halfW * dpr;
    const dstHpx = dstH * dpr;
    const stripDstHpx = stripDstH * dpr;

    for (let i = 0; i < STRIPS; i += 1) {
      const lag = LAG_LUT[i];
      const laggedRaw = (clampedT - lag) * INV_ONE_MINUS_LAG_LUT[i];
      const p = easeInOutSilk(laggedRaw);

      const widthRatio = Math.max(
        0,
        1 -
          p +
          SETTLED_WIDTH_LUT[i] * p -
          CONCAVE_LUT[i] * archWave +
          BILLOW_LUT[i] * (0.024 * moveEnv + settleAmp),
      );

      if (widthRatio <= 0.003) continue;
      const drawWpx = halfWpx * widthRatio;
      if (drawWpx <= 0.75) continue;

      if (widthRatio < 0.045) {
        ctx.globalAlpha = widthRatio / 0.045;
      } else if (ctx.globalAlpha !== 1) {
        ctx.globalAlpha = 1;
      }

      // Gentle max 24% horizontal gather so silk folds remain plump & natural
      const compressFactor = 1 - 0.24 * (1 - widthRatio);
      const srcW = Math.min(bufW, (drawWpx / (halfWpx * compressFactor)) * bufW);
      const srcXL = bufW - srcW;
      const sy = i * stripSrcH;
      const dy = i * stripDstHpx;

      ctx.drawImage(leftBuf, srcXL, sy, srcW, srcHPad, 0, dy, drawWpx, dstHpx);
      ctx.drawImage(rightBuf, 0, sy, srcW, srcHPad, fullW - drawWpx, dy, drawWpx, dstHpx);
    }

    if (ctx.globalAlpha !== 1) ctx.globalAlpha = 1;
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !imagesReady) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      // Cap DPR cleanly at 2 for crisp Retina lace without exploding fill-rate
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const nextW = Math.max(1, Math.round(cssW * dpr));
      const nextH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH || !leftBufRef.current) {
        canvas.width = nextW;
        canvas.height = nextH;
        rebuildBuffers(cssW, cssH, dpr);
        const { isOpened: openedNow, isOpening: openingNow } = stateRef.current;
        if (openedNow || hasFinishedRef.current) {
          drawFrame(1, true);
        } else if (!openingNow) {
          drawFrame(0, true);
        }
      }
    };

    resize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [drawFrame, rebuildBuffers, imagesReady]);

  // Initial closed / pre-opened paint — NEVER re-paints when handoff completes (zero flash!)
  React.useEffect(() => {
    if (!imagesReady || hasFinishedRef.current || !leftBufRef.current) return;
    if (isOpened) {
      hasFinishedRef.current = true;
      drawFrame(1, true);
      if (canvasRef.current) {
        canvasRef.current.dataset.curtainState = "opened";
      }
    } else if (!isOpening) {
      drawFrame(0, true);
    }
  }, [imagesReady, isOpened, isOpening, drawFrame]);

  React.useEffect(() => {
    if (!imagesReady || !isOpening || hasFinishedRef.current) return;

    if (stateRef.current.prefersReduced) {
      hasFinishedRef.current = true;
      drawFrame(1, true);
      return;
    }

    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now();
    }

    const tick = (now: number) => {
      const started = startedAtRef.current ?? now;
      const rawT = Math.min(1, (now - started) / OPEN_DURATION_MS);
      rafCountRef.current += 1;
      drawFrame(rawT, rawT >= 1);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        hasFinishedRef.current = true;
        rafRef.current = null;
        // Free offscreen DPR buffers after final frame is drawn to ease iOS GPU memory pressure
        leftBufRef.current = null;
        rightBufRef.current = null;
        if (canvasRef.current) {
          canvasRef.current.dataset.curtainState = "opened";
          canvasRef.current.dataset.rafTicks = String(rafCountRef.current);
        }
      }
    };

    if (canvasRef.current) {
      canvasRef.current.dataset.curtainState = "opening";
    }
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [imagesReady, isOpening, drawFrame]);

  const dataState = isOpened ? "opened" : isOpening ? "opening" : "closed";

  return (
    <div ref={containerRef} className={className}>
      {!imagesReady && !isOpened && (
        <div className="pointer-events-none absolute inset-0">
          <img
            src={leftSrc}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="absolute inset-y-0 left-0 h-full w-[52.8%] object-cover object-right-top"
          />
          <img
            src={rightSrc}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="absolute inset-y-0 right-0 h-full w-[52.8%] object-cover object-left-top"
          />
        </div>
      )}

      <canvas
        ref={canvasRef}
        data-curtain-canvas="true"
        data-curtain-state={dataState}
        style={
          isOpened
            ? undefined
            : { transform: "translate3d(0,0,0)", willChange: "transform" }
        }
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
    </div>
  );
}
