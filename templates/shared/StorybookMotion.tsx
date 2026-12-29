"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export const EASE_STORYBOOK: readonly [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

/**
 * Left-to-right calligraphic/editorial ink sweep with full WebKit clip-path support.
 * Generous vertical inset (-18%) guarantees Vietnamese diacritics & ascenders are never clipped.
 */
export function InkSweepReveal({
  children,
  active,
  delay = 0,
  duration = 0.85,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  delay?: number;
  duration?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  const [revealed, setRevealed] = React.useState(false);
  React.useEffect(() => {
    if (!active) return;
    const id = window.requestAnimationFrame(() => setRevealed(true));
    return () => window.cancelAnimationFrame(id);
  }, [active]);

  if (prefersReduced) {
    return <div className={cn("inline-block max-w-full", className)}>{children}</div>;
  }

  const clipVal = revealed
    ? "inset(-18% -12% -18% -10%)"
    : "inset(-18% 106% -18% -10%)";

  return (
    <div
      className={cn("inline-block max-w-full will-change-transform", className)}
      style={{
        opacity: revealed ? 1 : 0,
        transform: revealed ? "translate3d(0, 0px, 0)" : "translate3d(0, 8px, 0)",
        clipPath: clipVal,
        WebkitClipPath: clipVal,
        transition: [
          `opacity ${Math.min(0.38, duration * 0.45)}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
          `transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
          `clip-path ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
          `-webkit-clip-path ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
        ].join(", "),
      }}
    >
      {children}
    </div>
  );
}

/**
 * Soft editorial card/vignette rise driven by parent ChateauCascade inView state.
 */
export function StorybookRise({
  children,
  active,
  delay = 0,
  duration = 0.65,
  y = 14,
  scale = 0.97,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  delay?: number;
  duration?: number;
  y?: number;
  scale?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, y, scale }}
      animate={active ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y, scale }}
      transition={{ duration, delay, ease: EASE_STORYBOOK }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Gentle horizontal glide for staggered storytelling rows.
 */
export function StorybookSideSlide({
  children,
  active,
  from = "left",
  delay = 0,
  duration = 0.68,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  from?: "left" | "right";
  delay?: number;
  duration?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const offset = from === "left" ? -18 : 18;
  return (
    <m.div
      initial={{ opacity: 0, x: offset, y: 8 }}
      animate={active ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: offset, y: 8 }}
      transition={{ duration, delay, ease: EASE_STORYBOOK }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Elastic soft pop for the hollow calendar ring highlighting the wedding day.
 */
export function StorybookRingPop({
  children,
  active,
  delay = 0.28,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <m.span
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.45, rotate: -14 }}
      animate={
        active
          ? { opacity: 1, scale: 1, rotate: 0 }
          : { opacity: 0, scale: 0.45, rotate: -14 }
      }
      transition={{ duration: 0.56, delay, ease: [0.34, 1.4, 0.64, 1] }}
      className={cn("pointer-events-none absolute inset-0 flex items-center justify-center", className)}
    >
      {children}
    </m.span>
  );
}

interface BurstParticle {
  id: number;
  x: number;
  driftX: number;
  riseY: number;
  size: number;
  rotate: number;
  delay: number;
  duration: number;
  kind: "petal" | "sparkle" | "heart";
  color: string;
}

const GOLD_BURST: BurstParticle[] = [
  { id: 1, x: -78, driftX: -28, riseY: -135, size: 12, rotate: -35, delay: 0.04, duration: 1.05, kind: "petal", color: "#EFE4CF" },
  { id: 2, x: -44, driftX: -14, riseY: -170, size: 10, rotate: 22, delay: 0.1, duration: 1.12, kind: "sparkle", color: "#D4AF63" },
  { id: 3, x: -12, driftX: -6, riseY: -190, size: 11, rotate: -12, delay: 0.02, duration: 1.08, kind: "heart", color: "#E8A9AA" },
  { id: 4, x: 18, driftX: 10, riseY: -182, size: 13, rotate: 28, delay: 0.08, duration: 1.14, kind: "petal", color: "#FAF4E8" },
  { id: 5, x: 52, driftX: 22, riseY: -156, size: 10, rotate: -18, delay: 0.14, duration: 1.05, kind: "sparkle", color: "#B8925A" },
  { id: 6, x: 82, driftX: 30, riseY: -126, size: 11, rotate: 38, delay: 0.06, duration: 1.08, kind: "petal", color: "#E8D5B5" },
  { id: 7, x: -62, driftX: -20, riseY: -110, size: 9, rotate: 16, delay: 0.18, duration: 0.96, kind: "sparkle", color: "#E5B54F" },
  { id: 8, x: 36, driftX: 16, riseY: -122, size: 10, rotate: -24, delay: 0.2, duration: 0.98, kind: "heart", color: "#E8A9AA" },
];

const LOTUS_BURST: BurstParticle[] = [
  { id: 1, x: -86, driftX: -32, riseY: -150, size: 13, rotate: -40, delay: 0.02, duration: 1.08, kind: "petal", color: "#F6C9C9" },
  { id: 2, x: -48, driftX: -18, riseY: -188, size: 11, rotate: 25, delay: 0.08, duration: 1.14, kind: "sparkle", color: "#E58A3C" },
  { id: 3, x: -16, driftX: -8, riseY: -204, size: 12, rotate: -18, delay: 0.04, duration: 1.1, kind: "heart", color: "#D65A4C" },
  { id: 4, x: 16, driftX: 10, riseY: -196, size: 14, rotate: 34, delay: 0.06, duration: 1.16, kind: "petal", color: "#FFF2E2" },
  { id: 5, x: 48, driftX: 24, riseY: -172, size: 11, rotate: -26, delay: 0.12, duration: 1.06, kind: "sparkle", color: "#E58A3C" },
  { id: 6, x: 84, driftX: 34, riseY: -138, size: 12, rotate: 42, delay: 0.05, duration: 1.1, kind: "petal", color: "#F4B4AC" },
  { id: 7, x: -64, driftX: -22, riseY: -120, size: 10, rotate: 20, delay: 0.16, duration: 0.98, kind: "heart", color: "#E88D82" },
  { id: 8, x: 38, driftX: 18, riseY: -134, size: 11, rotate: -30, delay: 0.18, duration: 1.02, kind: "petal", color: "#FAD8D0" },
];

/**
 * Lightweight GPU-only petal, heart & sparkle burst triggered once when the user opens a storybook cover.
 */
export function CoverPetalBurst({
  active,
  palette = "gold",
}: {
  active: boolean;
  palette?: "gold" | "lotus";
}) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  const particles = palette === "lotus" ? LOTUS_BURST : GOLD_BURST;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[46%] z-30 flex items-center justify-center overflow-visible"
    >
      {particles.map((pt) => (
        <m.span
          key={pt.id}
          initial={{ opacity: 0, x: pt.x * 0.45, y: 14, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [0, 0.95, 0.85, 0],
            x: [pt.x * 0.45, pt.x + pt.driftX * 0.5, pt.x + pt.driftX],
            y: [14, pt.riseY * 0.55, pt.riseY],
            scale: [0.4, 1.05, 0.88],
            rotate: [0, pt.rotate * 0.6, pt.rotate],
          }}
          transition={{ duration: pt.duration, delay: pt.delay, ease: EASE_STORYBOOK }}
          className="absolute"
          style={{ width: pt.size, height: pt.size }}
        >
          {pt.kind === "heart" ? (
            <svg viewBox="0 0 24 24" className="h-full w-full fill-current" style={{ color: pt.color }}>
              <path d="M12 21s-7-4.5-9.5-8.5C.5 8.9 2.4 4.8 6.4 4.5c2.2-.2 4.1 1 5.6 2.8 1.5-1.8 3.4-3 5.6-2.8 4 .3 5.9 4.4 3.9 8C19 16.5 12 21 12 21z" />
            </svg>
          ) : pt.kind === "sparkle" ? (
            <svg viewBox="0 0 24 24" className="h-full w-full fill-current" style={{ color: pt.color }}>
              <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-[80%_20%_80%_20%] shadow-[0_2px_6px_rgba(0,0,0,0.08)]"
              style={{ backgroundColor: pt.color }}
            />
          )}
        </m.span>
      ))}
    </div>
  );
}
