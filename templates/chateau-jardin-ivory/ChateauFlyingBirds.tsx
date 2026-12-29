"use client";

import * as React from "react";

const ASSET_BASE = "/templates/chateau-jardin-ivory";
const BIRD_VER = "2";
const birdAsset = (name: string) => `${ASSET_BASE}/${name}?v=${BIRD_VER}`;

interface ChateauFlyingBirdsProps {
  isActive: boolean;
  isCompleted: boolean;
  prefersReduced: boolean;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

interface BirdFlightConfig {
  id: string;
  direction: "right" | "left";
  farWingSrc: string;
  bodySrc: string;
  nearWingSrc: string;
  nearShoulderOrigin: string;
  farShoulderOrigin: string;
  p0: Pt;
  p1: Pt;
  p2: Pt;
  p3: Pt;
  delayMs: number;
  durationMs: number;
  baseSizePx: number;
  baseScale: number;
  flapHz: number;
  phaseOffset: number;
  settledAngle: number;
  settledNearWing: number;
  settledFarWing: number;
}

const BIRDS: readonly BirdFlightConfig[] = [
  {
    // Chim 1: bay từ TRÁI -> PHẢI, hướng mặt sang phải
    id: "lead",
    direction: "right",
    farWingSrc: birdAsset("bird-wing-far.webp"),
    bodySrc: birdAsset("bird-body.webp"),
    nearWingSrc: birdAsset("bird-wing-near.webp"),
    nearShoulderOrigin: "54.9% 45.1%",
    farShoulderOrigin: "59.6% 36.0%",
    p0: { x: -8, y: 22 },
    p1: { x: 18, y: 14 },
    p2: { x: 44, y: 7.4 },
    p3: { x: 63.5, y: 8.6 },
    delayMs: 720,
    durationMs: 3750,
    baseSizePx: 62,
    baseScale: 0.88,
    flapHz: 4.8,
    phaseOffset: 0,
    settledAngle: -6,
    settledNearWing: -14,
    settledFarWing: -8,
  },
  {
    // Chim 2: bay ngược chiều từ PHẢI -> TRÁI, hướng mặt sang trái đối diện Chim 1
    id: "companion",
    direction: "left",
    farWingSrc: birdAsset("bird2-wing-far.webp"),
    bodySrc: birdAsset("bird2-body.webp"),
    nearWingSrc: birdAsset("bird2-wing-near.webp"),
    nearShoulderOrigin: "41.5% 45.5%",
    farShoulderOrigin: "30.5% 43.3%",
    p0: { x: 108, y: 18 },
    p1: { x: 94, y: 13 },
    p2: { x: 85, y: 6.8 },
    p3: { x: 76.5, y: 8.2 },
    delayMs: 960,
    durationMs: 3620,
    baseSizePx: 62,
    baseScale: 0.84,
    flapHz: 5.1,
    phaseOffset: 1.9,
    settledAngle: 7,
    settledNearWing: 12,
    settledFarWing: 8,
  },
];

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function cubicBezierDeriv(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

function easeOutDreamy(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3.2);
}

function ArticulatedWatercolorBird({
  config,
  isActive,
  isCompleted,
  prefersReduced,
}: {
  config: BirdFlightConfig;
  isActive: boolean;
  isCompleted: boolean;
  prefersReduced: boolean;
}) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const nearWingRef = React.useRef<HTMLImageElement | null>(null);
  const farWingRef = React.useRef<HTMLImageElement | null>(null);
  const startedAtRef = React.useRef<number | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const hasFinishedRef = React.useRef(false);

  const applySettled = React.useCallback(() => {
    const el = rootRef.current;
    const nw = nearWingRef.current;
    const fw = farWingRef.current;
    if (el) {
      const parent = el.offsetParent as HTMLElement | null;
      if (parent && parent.clientWidth > 0 && parent.clientHeight > 0) {
        const px = (config.p3.x / 100) * parent.clientWidth;
        const py = (config.p3.y / 100) * parent.clientHeight;
        el.style.left = "0px";
        el.style.top = "0px";
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${config.baseScale}) rotate(${config.settledAngle}deg)`;
      } else {
        el.style.left = `${config.p3.x}%`;
        el.style.top = `${config.p3.y}%`;
        el.style.transform = `translate3d(0,0,0) translate(-50%, -50%) scale(${config.baseScale}) rotate(${config.settledAngle}deg)`;
      }
      el.style.opacity = "1";
      el.dataset.birdState = "settled";
    }
    if (nw) {
      nw.style.transform = `rotate(${config.settledNearWing}deg) scaleY(0.95) skewX(0deg)`;
      nw.dataset.wingDeg = String(config.settledNearWing);
      nw.dataset.wingScaleY = "0.95";
    }
    if (fw) {
      fw.style.transform = `rotate(${config.settledFarWing}deg) scaleY(0.92) skewX(0deg)`;
    }
  }, [
    config.baseScale,
    config.p3.x,
    config.p3.y,
    config.settledAngle,
    config.settledFarWing,
    config.settledNearWing,
  ]);

  React.useEffect(() => {
    if (!isActive || hasFinishedRef.current) return;

    if (isCompleted || prefersReduced) {
      hasFinishedRef.current = true;
      applySettled();
      return;
    }

    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now();
    }

    if (rootRef.current) {
      rootRef.current.dataset.birdState = "flying";
    }

    const totalEndMs = config.delayMs + config.durationMs;
    const dirSign = config.direction === "left" ? -1 : 1;
    // Anchor once at 0,0 and animate pure GPU translate3d (zero layout/reflow per frame!)
    const parentEl = rootRef.current?.offsetParent as HTMLElement | null;
    const parentW = parentEl?.clientWidth || 390;
    const parentH = parentEl?.clientHeight || 840;
    if (rootRef.current) {
      rootRef.current.style.left = "0px";
      rootRef.current.style.top = "0px";
    }

    const tick = (now: number) => {
      const elapsed = now - (startedAtRef.current ?? now);
      const el = rootRef.current;
      const nw = nearWingRef.current;
      const fw = farWingRef.current;

      const localMs = elapsed - config.delayMs;
      if (localMs <= 0) {
        if (el) el.style.opacity = "0";
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const rawT = Math.min(1, localMs / config.durationMs);
      const t = easeOutDreamy(rawT);

      const x = cubicBezier(config.p0.x, config.p1.x, config.p2.x, config.p3.x, t);
      const y = cubicBezier(config.p0.y, config.p1.y, config.p2.y, config.p3.y, t);

      const dx = cubicBezierDeriv(config.p0.x, config.p1.x, config.p2.x, config.p3.x, t);
      const dy = cubicBezierDeriv(config.p0.y, config.p1.y, config.p2.y, config.p3.y, t);
      // Invert tangent vector for left-facing bird so body never flips upside down
      const rawAngle =
        config.direction === "left"
          ? (Math.atan2(-dy, -dx) * 180) / Math.PI
          : (Math.atan2(dy, dx) * 180) / Math.PI;
      const clampedAngle = Math.max(-16, Math.min(16, rawAngle));

      const settleMix = rawT > 0.72 ? (rawT - 0.72) / 0.28 : 0;
      const angle = clampedAngle * (1 - settleMix) + config.settledAngle * settleMix;

      // Powerful asymmetric 3-phase wingbeat:
      // 0..0.54: Power Flap -> 0.54..0.74: Graceful Glide -> 0.74..1.0: Braking Flutter to perch
      const sec = localMs / 1000;
      const basePhase = sec * Math.PI * 2 * config.flapHz + config.phaseOffset;
      // Phase-warp makes the downstroke (~40%) noticeably crisper & stronger than the upstroke (~60%)
      const warpedPhase = basePhase + 0.36 * Math.sin(basePhase);
      const strokeNear = Math.sin(warpedPhase);
      const strokeFar = Math.sin(warpedPhase + 0.32);

      let envelope: number;
      if (rawT < 0.54) {
        envelope = 1.0;
      } else if (rawT < 0.74) {
        const u = (rawT - 0.54) / 0.2;
        envelope = 1.0 - 0.76 * (0.5 - 0.5 * Math.cos(u * Math.PI));
      } else {
        const u = (rawT - 0.74) / 0.26;
        const brakePulse = Math.sin(u * Math.PI) * 0.42;
        envelope = Math.max(0, 0.24 * (1 - u) + brakePulse * (1 - u * 0.65));
      }

      // Strong lift bounce & subtle pitch pulse counter-phased with downstroke
      const bobPx = -strokeNear * 5.2 * envelope;
      const pitchPulse = -strokeNear * 3.8 * dirSign * envelope;
      const scale = config.baseScale * (0.78 + 0.22 * t);
      const opacity = Math.min(1, rawT * 5.2);

      if (el) {
        const px = (x / 100) * parentW;
        const py = (y / 100) * parentH + bobPx;
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${(angle + pitchPulse).toFixed(1)}deg)`;
      }

      if (nw) {
        const nearDeg =
          (-2 + strokeNear * 44) * dirSign * envelope +
          config.settledNearWing * (1 - envelope);
        // 3D foreshortening: long wing on upstroke (~1.08), compressed on powerful downstroke (~0.48)
        const nearScaleY =
          (0.78 - 0.3 * strokeNear) * envelope + 0.95 * (1 - envelope);
        const nearSkewX = strokeNear * 11 * dirSign * envelope;
        nw.style.transform = `rotate(${nearDeg.toFixed(1)}deg) scaleY(${nearScaleY.toFixed(3)}) skewX(${nearSkewX.toFixed(1)}deg)`;
        nw.dataset.wingDeg = nearDeg.toFixed(1);
        nw.dataset.wingScaleY = nearScaleY.toFixed(3);
      }

      if (fw) {
        const farDeg =
          (-2 + strokeFar * 38) * dirSign * envelope +
          config.settledFarWing * (1 - envelope);
        const farScaleY =
          (0.76 - 0.28 * strokeFar) * envelope + 0.92 * (1 - envelope);
        const farSkewX = strokeFar * 8 * dirSign * envelope;
        fw.style.transform = `rotate(${farDeg.toFixed(1)}deg) scaleY(${farScaleY.toFixed(3)}) skewX(${farSkewX.toFixed(1)}deg)`;
      }

      if (elapsed < totalEndMs) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        hasFinishedRef.current = true;
        applySettled();
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isActive, isCompleted, prefersReduced, applySettled, config]);

  return (
    <div
      ref={rootRef}
      data-bird={config.id}
      data-bird-state={isCompleted ? "settled" : isActive ? "flying" : "idle"}
      className="pointer-events-none absolute aspect-square opacity-0 will-change-transform"
      style={{
        width: `${config.baseSizePx}px`,
        left: `${config.p0.x}%`,
        top: `${config.p0.y}%`,
        transform: `translate(-50%, -50%) scale(${config.baseScale})`,
      }}
    >
      <img
        ref={farWingRef}
        src={config.farWingSrc}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-transform"
        style={{
          transformOrigin: config.farShoulderOrigin,
          WebkitTransformOrigin: config.farShoulderOrigin,
        }}
      />
      <img
        src={config.bodySrc}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
      />
      <img
        ref={nearWingRef}
        src={config.nearWingSrc}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-transform"
        style={{
          transformOrigin: config.nearShoulderOrigin,
          WebkitTransformOrigin: config.nearShoulderOrigin,
        }}
      />
    </div>
  );
}

export function ChateauFlyingBirds({
  isActive,
  isCompleted,
  prefersReduced,
  className,
}: ChateauFlyingBirdsProps) {
  return (
    <div
      data-birds-state={isCompleted ? "settled" : isActive ? "flying" : "idle"}
      className={className}
      aria-hidden="true"
    >
      {BIRDS.map((b) => (
        <ArticulatedWatercolorBird
          key={b.id}
          config={b}
          isActive={isActive}
          isCompleted={isCompleted}
          prefersReduced={prefersReduced}
        />
      ))}
    </div>
  );
}
