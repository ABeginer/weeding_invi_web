"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const ASSET_BASE = "/templates/vuon-chanh-amalfi";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_AMALFI = [0.22, 1, 0.36, 1] as const;

interface CitrusParticle {
  id: number;
  x: number;
  driftX: number;
  riseY: number;
  size: number;
  rotate: number;
  delay: number;
  duration: number;
  kind: "petal" | "leaf" | "spark";
  color: string;
}

const CITRUS_BURST: CitrusParticle[] = [
  { id: 1, x: -82, driftX: -26, riseY: -146, size: 11, rotate: -34, delay: 0.04, duration: 1.12, kind: "leaf", color: "#5D7F4F" },
  { id: 2, x: -46, driftX: -14, riseY: -176, size: 10, rotate: 22, delay: 0.08, duration: 1.14, kind: "petal", color: "#FFFFFF" },
  { id: 3, x: -14, driftX: -6, riseY: -194, size: 9, rotate: -16, delay: 0.02, duration: 1.08, kind: "spark", color: "#E9C44C" },
  { id: 4, x: 18, driftX: 12, riseY: -186, size: 12, rotate: 28, delay: 0.06, duration: 1.16, kind: "petal", color: "#FFFDF4" },
  { id: 5, x: 52, driftX: 22, riseY: -160, size: 11, rotate: -24, delay: 0.12, duration: 1.08, kind: "leaf", color: "#7B9B6C" },
  { id: 6, x: 84, driftX: 28, riseY: -130, size: 10, rotate: 36, delay: 0.05, duration: 1.12, kind: "petal", color: "#F6ECC5" },
  { id: 7, x: -60, driftX: -18, riseY: -116, size: 8, rotate: 18, delay: 0.16, duration: 1.02, kind: "spark", color: "#244C82" },
  { id: 8, x: 38, driftX: 14, riseY: -124, size: 10, rotate: -28, delay: 0.18, duration: 1.04, kind: "petal", color: "#FFFFFF" },
];

function CitrusBlossomBurst({ active }: { active: boolean }) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[46%] z-30 flex items-center justify-center overflow-visible"
    >
      {CITRUS_BURST.map((pt) => (
        <m.span
          key={pt.id}
          initial={{ opacity: 0, x: pt.x * 0.45, y: 12, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [0, 0.94, 0.82, 0],
            x: [pt.x * 0.45, pt.x + pt.driftX * 0.5, pt.x + pt.driftX],
            y: [12, pt.riseY * 0.55, pt.riseY],
            scale: [0.4, 1.05, 0.86],
            rotate: [0, pt.rotate * 0.6, pt.rotate],
          }}
          transition={{ duration: pt.duration, delay: pt.delay, ease: EASE_AMALFI }}
          className="absolute"
          style={{ width: pt.size, height: pt.size }}
        >
          {pt.kind === "spark" ? (
            <svg viewBox="0 0 24 24" className="h-full w-full fill-current" style={{ color: pt.color }}>
              <path d="M12 2l2.1 7.9L22 12l-7.9 2.1L12 22l-2.1-7.9L2 12l7.9-2.1z" />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-[80%_20%_80%_20%] shadow-[0_2px_6px_rgba(36,76,130,0.16)]"
              style={{ backgroundColor: pt.color }}
            />
          )}
        </m.span>
      ))}
    </div>
  );
}

export interface AmalfiCoverProps {
  guestName?: string | null;
  eyebrow: string;
  groomName: string;
  brideName: string;
  contained: boolean;
  isCompact: boolean;
  lockedHeight: number | null;
  opening: boolean;
  onStartOpen: () => void;
  onComplete: (stageHeightPx?: number) => void;
}

/**
 * Bìa "Hương Chanh Amalfi" (im lặng — không phát âm thanh mở bìa).
 * Phong bì viền gốm xanh cobalt niêm phong dấu sáp chanh vàng → chạm mở →
 * crossfade mượt sang đôi Abyssinian & Chinchilla vẫy tay đón chào rồi tan êm vào #hero tĩnh 0px.
 */
export function AmalfiCover({
  guestName,
  eyebrow,
  groomName,
  brideName,
  contained,
  isCompact,
  lockedHeight,
  opening,
  onStartOpen,
  onComplete,
}: AmalfiCoverProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = React.useState<0 | 1 | 2>(0);
  const startedRef = React.useRef(false);
  const timersRef = React.useRef<number[]>([]);
  const onCompleteRef = React.useRef(onComplete);
  const prefersReducedRef = React.useRef(prefersReduced);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const stageHeightRef = React.useRef<number>(0);

  React.useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  React.useEffect(() => {
    prefersReducedRef.current = prefersReduced;
  }, [prefersReduced]);

  const measureStageHeight = React.useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const h = Math.round(el.getBoundingClientRect().height);
    if (h > 100) stageHeightRef.current = h;
  }, []);

  const measureStageHeightRef = React.useRef(measureStageHeight);
  React.useEffect(() => {
    measureStageHeightRef.current = measureStageHeight;
  }, [measureStageHeight]);

  React.useLayoutEffect(() => {
    measureStageHeight();
  }, [measureStageHeight, lockedHeight, isCompact]);

  React.useEffect(() => {
    window.addEventListener("resize", measureStageHeight);
    return () => window.removeEventListener("resize", measureStageHeight);
  }, [measureStageHeight]);

  React.useEffect(() => {
    const active = timersRef;
    return () => {
      active.current.forEach((id) => window.clearTimeout(id));
      active.current = [];
    };
  }, []);

  React.useEffect(() => {
    if (!opening || startedRef.current) return;
    startedRef.current = true;
    measureStageHeightRef.current();

    if (prefersReducedRef.current) {
      timersRef.current.push(
        window.setTimeout(() => onCompleteRef.current(stageHeightRef.current || undefined), 180),
      );
      return;
    }

    timersRef.current.push(window.setTimeout(() => setPhase(1), 20));
    timersRef.current.push(window.setTimeout(() => setPhase(2), 1160));
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1620,
      ),
    );
  }, [opening]);

  const heightStyle: React.CSSProperties = contained
    ? { height: "100%" }
    : lockedHeight
      ? { height: `${lockedHeight}px` }
      : { minHeight: "100svh" };

  return (
    <m.div
      ref={stageRef}
      data-cover-overlay="true"
      aria-label="Bìa thiệp cưới Hương Chanh Amalfi"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 2 ? 0 : 1 }}
      transition={{ duration: 0.44, ease: EASE_AMALFI }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#FDFBF4",
        backgroundImage: `url('${asset("bg-paper-amalfi-sun.webp")}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Viền khung kép gốm cobalt & vàng bơ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[12px] border border-[#244C82]/28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[17px] border border-[#E9C44C]/55"
      />

      {/* Cánh hoa chanh trắng, lá xanh & ánh nắng Địa Trung Hải khi mở bìa */}
      <CitrusBlossomBurst active={phase >= 1 && phase < 2} />

      <div
        className={cn(
          "relative z-10 flex w-full max-w-[340px] flex-col items-center",
          isCompact ? "gap-3" : "gap-4",
        )}
      >
        <m.div
          animate={phase >= 1 ? { opacity: 0.9, y: -4 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EASE_AMALFI }}
          className="space-y-1.5"
        >
          <p
            className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#5E6D7F]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-semibold tracking-[0.01em] text-[#244C82]",
              isCompact ? "text-[22px] leading-[1.24]" : "text-[25px] leading-[1.24]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {groomName} <span className="italic font-medium text-[#5D7F4F]">&amp;</span> {brideName}
          </p>
        </m.div>

        {/* Sân khấu phong bì union-cropped khớp 100% giữa đóng & mở */}
        <button
          type="button"
          aria-label="Mở thiệp mời"
          onClick={onStartOpen}
          className={cn(
            "relative flex w-full cursor-pointer touch-manipulation items-end justify-center border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244C82]",
            isCompact ? "h-[256px]" : "h-[304px]",
          )}
        >
          <m.img
            src={asset("cat-cover-closed.webp")}
            alt="Phong bì gốm xanh cobalt niêm phong dấu sáp chanh vàng"
            loading="eager"
            decoding="async"
            initial={{ opacity: 1, scale: 1 }}
            animate={
              phase >= 1
                ? { opacity: 0, scale: 0.98, y: 4 }
                : prefersReduced
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 1, scale: 1, y: [0, -4, 0] }
            }
            transition={
              phase >= 1
                ? { duration: 0.32, ease: EASE_AMALFI }
                : prefersReduced
                  ? { duration: 0 }
                  : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
            }
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain",
              isCompact ? "h-[248px]" : "h-[296px]",
            )}
          />

          <m.img
            src={asset("cat-cover-open.webp")}
            alt="Phong bì mở nắp lộ đôi mèo Abyssinian và Chinchilla vẫy tay chào"
            loading="eager"
            decoding="async"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={
              phase >= 1
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ duration: 0.44, ease: EASE_AMALFI }}
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain",
              isCompact ? "h-[248px]" : "h-[296px]",
            )}
          />
        </button>

        <img
          src={asset("divider-lemon-branch.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none h-auto w-[198px] object-contain opacity-95"
        />

        <m.div
          animate={phase >= 1 ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="flex flex-col items-center gap-3"
        >
          {guestName && guestName.trim().length > 0 && (
            <p
              className="max-w-[280px] text-[13px] text-[#2E333B]"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời:{" "}
              <span className="font-semibold text-[#244C82]">{guestName.trim()}</span>
            </p>
          )}

          <m.button
            type="button"
            data-cover-open="true"
            onClick={onStartOpen}
            whileHover={prefersReduced ? undefined : { scale: 1.03 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className="min-h-[42px] cursor-pointer touch-manipulation rounded-full border border-[#E9C44C]/80 bg-[#244C82] px-7 py-2 text-[12px] font-medium tracking-[0.14em] uppercase text-[#FFFFFF] shadow-[0_8px_22px_rgba(36,76,130,0.24)] transition-colors hover:bg-[#1D3E6B]"
            style={{ fontFamily: BODY_FONT }}
          >
            Mở thiệp mời
          </m.button>
        </m.div>
      </div>
    </m.div>
  );
}
