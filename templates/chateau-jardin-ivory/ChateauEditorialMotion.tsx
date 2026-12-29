"use client";

import * as React from "react";
import { m } from "motion/react";
import { cn } from "@/lib/utils";
import { findScrollParent } from "../shared/template-utils";

export const EASE_EDITORIAL: readonly [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

/**
 * When true, all scroll-reveal primitives inside the subtree render ONCE
 * immediately at their final settled state (`opacity: 1, transform: none`)
 * with zero IntersectionObservers, zero scroll listeners, and zero Motion wrappers.
 */
const ChateauInstantContext = React.createContext(false);

export const ChateauInstantProvider = ChateauInstantContext.Provider;

export function useChateauInstant(): boolean {
  return React.useContext(ChateauInstantContext);
}

/**
 * Single-observer editorial cascade stage.
 * Guarantees 1 IntersectionObserver per visual block (zero nested Reveal traps on mobile)
 * with scroll-parent detection and throttled near-bottom fallback.
 */
export function ChateauCascade({
  children,
  className,
  rootMargin = "0px 0px -10% 0px",
}: {
  children: (inView: boolean) => React.ReactNode;
  className?: string;
  rootMargin?: string;
}) {
  const instant = useChateauInstant();
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(instant);

  React.useEffect(() => {
    if (instant) return;
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }

    const scrollParent = findScrollParent(el);
    const root =
      !scrollParent ||
        scrollParent === document.documentElement ||
        scrollParent === document.body
        ? null
        : scrollParent;

    const revealIfVisible = () => {
      const view = el.ownerDocument?.defaultView ?? window;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return false;
      const rootBottom = root
        ? root.getBoundingClientRect().bottom
        : view.innerHeight;
      if (rect.top <= rootBottom * 0.94 && rect.bottom >= 0) {
        setInView(true);
        return true;
      }
      return false;
    };

    if (revealIfVisible()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { root, rootMargin, threshold: 0.02 },
    );
    observer.observe(el);

    let lastCheck = 0;
    let checkRafId: number | null = null;
    let trailingTimerId: number | null = null;
    const runCheck = () => {
      if (checkRafId !== null) return;
      checkRafId = window.requestAnimationFrame(() => {
        checkRafId = null;
        if (revealIfVisible()) {
          observer.disconnect();
        }
      });
    };
    const checkScroll = () => {
      const now = performance.now();
      const elapsed = now - lastCheck;
      if (elapsed >= 220) {
        lastCheck = now;
        if (trailingTimerId !== null) {
          window.clearTimeout(trailingTimerId);
          trailingTimerId = null;
        }
        runCheck();
      } else if (trailingTimerId === null) {
        trailingTimerId = window.setTimeout(() => {
          trailingTimerId = null;
          lastCheck = performance.now();
          runCheck();
        }, 220 - elapsed);
      }
    };

    const targetScroll: EventTarget = root ?? window;
    targetScroll.addEventListener("scroll", checkScroll, { passive: true });
    if (root) {
      window.addEventListener("scroll", checkScroll, { passive: true });
    }
    return () => {
      if (checkRafId !== null) window.cancelAnimationFrame(checkRafId);
      if (trailingTimerId !== null) window.clearTimeout(trailingTimerId);
      observer.disconnect();
      targetScroll.removeEventListener("scroll", checkScroll);
      if (root) {
        window.removeEventListener("scroll", checkScroll);
      }
    };
  }, [instant, inView, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {children(instant || inView)}
    </div>
  );
}

/**
 * Calligraphic ink sweep reveal for Great Vibes script headings & names.
 * Uses generous vertical clip inset (-16%) so tall Vietnamese ascenders/diacritics are never clipped.
 */
export function ChateauScriptReveal({
  children,
  active,
  delay = 0,
  duration = 0.85,
  immediate = false,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  delay?: number;
  duration?: number;
  immediate?: boolean;
  className?: string;
}) {
  const instant = useChateauInstant();
  const skip = Boolean(immediate || instant);

  if (instant) {
    return (
      <div className={cn("inline-block max-w-full", className)}>
        {children}
      </div>
    );
  }

  return (
    <m.div
      initial={
        skip
          ? false
          : {
            opacity: 0,
            x: -8,
            y: 6,
          }
      }
      animate={
        active || skip
          ? {
            opacity: 1,
            x: 0,
            y: 0,
          }
          : {
            opacity: 0,
            x: -8,
            y: 6,
          }
      }
      transition={
        skip
          ? { duration: 0.15 }
          : {
            opacity: { duration: Math.min(0.5, duration * 0.6), delay, ease: EASE_EDITORIAL },
            x: { duration, delay, ease: EASE_EDITORIAL },
            y: { duration, delay, ease: EASE_EDITORIAL },
          }
      }
      className={cn("inline-block max-w-full", className)}
    >
      {children}
    </m.div>
  );
}

/**
 * Airy word-by-word editorial bloom for Vietnamese prose & eyebrow captions.
 * Splits strictly on whitespace so Vietnamese diacritics and kerning remain 100% intact.
 * Caps total stagger spread so long paragraphs remain effortless to read during 120px/s auto-scroll.
 */
export function ChateauWordReveal({
  text,
  active,
  delay = 0,
  stepSec = 0.028,
  maxSpreadSec = 0.72,
  immediate = false,
  className,
  style,
  as = "p",
}: {
  text: string;
  active: boolean;
  delay?: number;
  stepSec?: number;
  maxSpreadSec?: number;
  immediate?: boolean;
  className?: string;
  style?: React.CSSProperties;
  as?: "p" | "span" | "div";
}) {
  const instant = useChateauInstant();
  const skip = Boolean(immediate || instant);

  const tokens = React.useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return [];
    return trimmed.split(/\s+/);
  }, [text]);

  if (tokens.length === 0) return null;

  if (instant) {
    const trimmed = text.trim();
    if (as === "span") {
      return (
        <span className={className} style={style}>
          {trimmed}
        </span>
      );
    }
    if (as === "div") {
      return (
        <div className={className} style={style}>
          {trimmed}
        </div>
      );
    }
    return (
      <p className={className} style={style}>
        {trimmed}
      </p>
    );
  }

  const effectiveStep =
    tokens.length > 1 ? Math.min(stepSec, maxSpreadSec / (tokens.length - 1)) : 0;

  const inner = tokens.map((word, idx) => (
    <React.Fragment key={`${idx}-${word}`}>
      <m.span
        initial={skip ? false : { opacity: 0, y: 7 }}
        animate={active || skip ? { opacity: 1, y: 0 } : { opacity: 0, y: 7 }}
        transition={
          skip
            ? { duration: 0.12 }
            : {
              duration: 0.62,
              delay: delay + idx * effectiveStep,
              ease: EASE_EDITORIAL,
            }
        }
        className="inline-block"
      >
        {word}
      </m.span>
      {idx < tokens.length - 1 ? " " : null}
    </React.Fragment>
  ));

  if (as === "span") {
    return (
      <span className={className} style={style}>
        {inner}
      </span>
    );
  }
  if (as === "div") {
    return (
      <div className={className} style={style}>
        {inner}
      </div>
    );
  }
  return (
    <p className={className} style={style}>
      {inner}
    </p>
  );
}

/**
 * Center-outward hairline divider expansion.
 */
export function ChateauLineExpand({
  active,
  delay = 0,
  immediate = false,
  className,
}: {
  active: boolean;
  delay?: number;
  immediate?: boolean;
  className?: string;
}) {
  const instant = useChateauInstant();
  const skip = Boolean(immediate || instant);

  if (instant) {
    return (
      <div
        aria-hidden="true"
        style={{ transformOrigin: "center" }}
        className={className}
      />
    );
  }

  return (
    <m.div
      aria-hidden="true"
      initial={skip ? false : { opacity: 0, scaleX: 0 }}
      animate={active || skip ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0 }}
      transition={
        skip
          ? { duration: 0.15 }
          : { duration: 0.78, delay, ease: EASE_EDITORIAL }
      }
      style={{ transformOrigin: "center" }}
      className={className}
    />
  );
}

/**
 * Single-observer child cascade item driven by parent `active={inView}` (zero nested observers).
 */
export function ChateauSoftFade({
  children,
  active,
  delay = 0,
  duration = 0.78,
  x = 0,
  y = 10,
  scale = 1,
  immediate = false,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  scale?: number;
  immediate?: boolean;
  className?: string;
}) {
  const instant = useChateauInstant();
  const skip = Boolean(immediate || instant);

  if (instant) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={skip ? false : { opacity: 0, x, y, scale }}
      animate={
        active || skip
          ? { opacity: 1, x: 0, y: 0, scale: 1 }
          : { opacity: 0, x, y, scale }
      }
      transition={
        skip
          ? { duration: 0.15 }
          : { duration, delay, ease: EASE_EDITORIAL }
      }
      className={className}
    >
      {children}
    </m.div>
  );
}
