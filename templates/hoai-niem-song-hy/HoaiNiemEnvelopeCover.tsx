"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const ASSET_BASE = "/templates/hoai-niem-song-hy";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-chonburi), "Chonburi", Georgia, serif';
const BODY_FONT = 'var(--font-lora), "Lora", Georgia, serif';

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const;
const EASE_PULL = [0.25, 0.9, 0.32, 1] as const;

export interface HoaiNiemEnvelopeCoverProps {
  guestName?: string | null;
  eyebrow: string;
  contained: boolean;
  isCompact: boolean;
  lockedHeight: number | null;
  opening: boolean;
  /** Render the exact live Hero card face inside the rising envelope slot for a 0px-jump seamless handoff. */
  renderHeroCard: (expanded: boolean) => React.ReactNode;
  onStartOpen: () => void;
  onComplete: (stageHeightPx?: number) => void;
}

interface EnvelopeGeom {
  envLeft: number;
  envTop: number;
  envWidth: number;
  envHeight: number;
  tuckedY: number;
  pullY: number;
  tuckedScale: number;
  pullScale: number;
  clipLeftPx: number;
  clipRightPx: number;
  clipBottomPx: number;
  clipTopTuckedPx: number;
  dropPx: number;
}

const DEFAULT_GEOM: EnvelopeGeom = {
  envLeft: 45,
  envTop: 290,
  envWidth: 300,
  envHeight: 216,
  tuckedY: 165,
  pullY: -55,
  tuckedScale: 0.64,
  pullScale: 0.71,
  clipLeftPx: 54,
  clipRightPx: 54,
  clipBottomPx: 344,
  clipTopTuckedPx: 290,
  dropPx: 580,
};

/**
 * Bìa phong bì mở 3D 2 pha + rút thẻ Hero thật TỪ BÊN TRONG khe V trượt lên mượt mà (KHÔNG pop-up sau lưng).
 *
 * Thứ tự xếp lớp vật lý BẤT BIẾN (direct siblings trong stageRef — không dính bẫy stacking context!):
 * - z-0  : Nền vải xanh lục bảo + viền chỉ vàng + hoa lá góc.
 * - z-10 : Tiêu đề đỉnh + tên khách + nút mở thiệp.
 * - z-12 : Mặt sau túi phong bì + Mặt lót đỏ sao vàng (envelope-liner-red, scaleY(-1), IoU 99.61%).
 * - z-16 : THẺ HERO THẬT (LUÔN nằm TRƯỚC mặt lót đỏ & SAU khe V mặt trước kem!).
 * - z-22 : Khe V mặt trước phong bì kem (clip-path V) + dấu bưu điện trái tim.
 * - z-28 : Nắp kem đóng (chỉ mount khi phase < 3, xoay 0° → +90°).
 * - z-32 : Dấu sáp Song Hỷ đỏ son + vòng sáng vàng khi chạm.
 */
export function HoaiNiemEnvelopeCover({
  guestName,
  eyebrow,
  contained,
  isCompact,
  lockedHeight,
  opening,
  renderHeroCard,
  onStartOpen,
  onComplete,
}: HoaiNiemEnvelopeCoverProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = React.useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const onCompleteRef = React.useRef(onComplete);
  const startedRef = React.useRef(false);
  const timersRef = React.useRef<number[]>([]);
  const prefersReducedRef = React.useRef(prefersReduced);

  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const anchorRef = React.useRef<HTMLDivElement | null>(null);
  const stageHeightRef = React.useRef<number>(0);
  const [geom, setGeom] = React.useState<EnvelopeGeom>(DEFAULT_GEOM);

  const measureGeometry = React.useCallback(() => {
    const stage = stageRef.current;
    const anchor = anchorRef.current;
    if (!stage || !anchor) return;

    const sr = stage.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    if (sr.width <= 0 || sr.height <= 0 || ar.width <= 0 || ar.height <= 0) return;
    stageHeightRef.current = Math.round(sr.height);

    const envLeft = ar.left - sr.left;
    const envTop = ar.top - sr.top;
    const envWidth = ar.width;
    const envHeight = ar.height;

    // Fit card width neatly inside the envelope side walls so the card's double border stays crisp & never clips
    const tuckedScale = Math.max(0.48, Math.min(0.68, (envWidth * 0.82) / sr.width));
    const pullScale = Math.min(0.74, (envWidth * 0.88) / sr.width);

    const halfStageH = sr.height / 2;
    // Phase 3 (tucked inside pocket): card visual top sits 16px BELOW envelope top rim
    const tuckedTopTarget = envTop + 16;
    const tuckedY = tuckedTopTarget - halfStageH + (sr.height * tuckedScale) / 2;

    // Phase 4 (pulled gently up out of the V-pocket): portrait + names rise clearly in front of the red liner,
    // while the lower card stays tucked inside the envelope pocket.
    const pullTopTarget = Math.max(isCompact ? 18 : 34, envTop - envHeight * 1.02);
    const pullY = pullTopTarget - halfStageH + (sr.height * pullScale) / 2;

    // Side & bottom clip match the EXACT inner cavity of the envelope pocket
    const insetX = Math.max(6, Math.round(envWidth * 0.04));
    const clipLeftPx = Math.max(0, Math.round(envLeft + insetX));
    const clipRightPx = Math.max(0, Math.round(sr.width - (envLeft + envWidth - insetX)));
    const clipBottomPx = Math.max(0, Math.round(sr.height - (envTop + envHeight - 8)));
    const clipTopTuckedPx = Math.max(0, Math.round(envTop + 2));

    // Distance needed to slide the envelope completely below the viewport bottom in Phase 5
    const dropPx = Math.round(sr.height - envTop + envHeight + 120);

    setGeom({
      envLeft,
      envTop,
      envWidth,
      envHeight,
      tuckedY: Math.round(tuckedY),
      pullY: Math.round(pullY),
      tuckedScale: Number(tuckedScale.toFixed(4)),
      pullScale: Number(pullScale.toFixed(4)),
      clipLeftPx,
      clipRightPx,
      clipBottomPx,
      clipTopTuckedPx,
      dropPx,
    });
  }, [isCompact]);

  React.useLayoutEffect(() => {
    measureGeometry();
  }, [measureGeometry, lockedHeight, isCompact]);

  React.useEffect(() => {
    const id = window.setTimeout(measureGeometry, 120);
    window.addEventListener("resize", measureGeometry);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", measureGeometry);
    };
  }, [measureGeometry]);

  const measureGeometryRef = React.useRef(measureGeometry);
  React.useEffect(() => {
    measureGeometryRef.current = measureGeometry;
  }, [measureGeometry]);

  React.useEffect(() => {
    prefersReducedRef.current = prefersReduced;
  }, [prefersReduced]);

  React.useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Cleanup choreography timers ONLY on unmount — never let a parent re-render or prefersReduced update kill them!
  React.useEffect(() => {
    const activeTimers = timersRef;
    return () => {
      activeTimers.current.forEach((id) => window.clearTimeout(id));
      activeTimers.current = [];
    };
  }, []);

  React.useEffect(() => {
    if (!opening || startedRef.current) return;
    startedRef.current = true;
    measureGeometryRef.current();

    if (prefersReducedRef.current) {
      const tDone = window.setTimeout(() => onCompleteRef.current(stageHeightRef.current || undefined), 200);
      timersRef.current.push(tDone);
      return;
    }

    timersRef.current.push(window.setTimeout(() => setPhase(1), 20));   // Wax seal dissolves + golden ring
    timersRef.current.push(window.setTimeout(() => setPhase(2), 240));  // Front cream flap hinges 0° → +90°
    timersRef.current.push(window.setTimeout(() => setPhase(3), 540));  // Red star-foil liner hinges -90° → 0° (behind card!)
    timersRef.current.push(window.setTimeout(() => setPhase(4), 860));  // Card slowly slides UP from INSIDE the V-pocket (1.02s!)
    timersRef.current.push(window.setTimeout(() => setPhase(5), 1880)); // Envelope slides DOWN off card; card expands seamlessly to 100%
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        2920,
      ),
    ); // Allow full ease-out settle + 0px-delta handoff
  }, [opening]);

  const heightStyle: React.CSSProperties = contained
    ? { height: "100%" }
    : lockedHeight
      ? { height: `${lockedHeight}px` }
      : { minHeight: "100svh" };

  const envelopeBoxStyle: React.CSSProperties = {
    left: `${geom.envLeft}px`,
    top: `${geom.envTop}px`,
    width: `${geom.envWidth}px`,
    height: `${geom.envHeight}px`,
  };

  // Smooth clip transition:
  // - Phase 0..3: strictly inside pocket cavity (never sticks out anywhere)
  // - Phase 4: opens upward above the envelope mouth while keeping sides & bottom strictly inside pocket
  // - Phase 5: releases smoothly downward/outward to inset(0) as the front V-pocket slides down off the card
  const cardClipPath =
    phase < 4
      ? `inset(${geom.clipTopTuckedPx}px ${geom.clipRightPx}px ${geom.clipBottomPx}px ${geom.clipLeftPx}px)`
      : phase === 4
        ? `inset(0px ${geom.clipRightPx}px ${geom.clipBottomPx}px ${geom.clipLeftPx}px)`
        : "inset(0px 0px 0px 0px)";

  const cardAnimate =
    phase < 4
      ? {
          y: geom.tuckedY,
          scale: geom.tuckedScale,
          opacity: phase >= 3 ? 1 : 0,
        }
      : phase === 4
        ? {
            y: geom.pullY,
            scale: geom.pullScale,
            opacity: 1,
          }
        : {
            y: 0,
            scale: 1,
            opacity: 1,
          };

  return (
    <div
      ref={stageRef}
      data-cover-overlay="true"
      aria-label="Bìa thiệp cưới Hoài Niệm Song Hỷ"
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={heightStyle}
    >
      {/* z-0: Nền vải xanh lục bảo + viền chỉ vàng + hoa lá góc (tan mượt ở Pha 5) */}
      <m.div
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: phase >= 5 ? 0 : 1 }}
        transition={{ duration: 0.72, ease: EASE_CINEMA }}
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundColor: "#1B4332",
          backgroundImage: `url('${asset("bg-linen-emerald.webp")}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-[10px] border border-[#D4AF63]/45" />
        <div className="absolute inset-[14px] border border-[#D4AF63]/20" />

        <m.img
          src={asset("botanical-tropical-corner.webp")}
          alt=""
          loading="eager"
          decoding="async"
          animate={phase >= 5 ? { x: 42, y: -32, opacity: 0 } : { x: 0, y: 0, opacity: 0.95 }}
          transition={{ duration: 0.7, ease: EASE_CINEMA }}
          className={cn(
            "absolute top-0 right-0 h-auto object-contain",
            isCompact ? "w-[138px]" : "w-[162px]",
          )}
        />

        <m.img
          src={asset("botanical-bird-of-paradise.webp")}
          alt=""
          loading="eager"
          decoding="async"
          animate={phase >= 5 ? { x: -42, y: 36, opacity: 0 } : { x: 0, y: 0, opacity: 0.95 }}
          transition={{ duration: 0.7, ease: EASE_CINEMA }}
          className={cn(
            "absolute bottom-0 left-[-6px] h-auto object-contain",
            isCompact ? "w-[116px]" : "w-[140px]",
          )}
        />

        <m.img
          src={asset("cover-twine-coil.webp")}
          alt=""
          loading="eager"
          decoding="async"
          animate={phase >= 5 ? { x: 30, y: 36, opacity: 0 } : { x: 0, y: 0, opacity: 0.9 }}
          transition={{ duration: 0.65, ease: EASE_CINEMA }}
          className={cn(
            "absolute right-[8px] bottom-[12px] h-auto object-contain",
            isCompact ? "w-[96px]" : "w-[116px]",
          )}
        />
      </m.div>

      {/* z-10: Khung căn chỉnh bố cục (tiêu đề đỉnh + ô định vị phong bì + tên khách & nút mở) */}
      <div
        className={cn(
          "relative z-10 flex w-full flex-col items-center px-6 text-center pointer-events-none",
          isCompact ? "gap-3 pt-2" : "gap-4 pt-3",
        )}
      >
        <m.div
          animate={phase >= 1 ? { opacity: 0, y: -14 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="space-y-1"
        >
          <p
            className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#E9CF94]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-normal tracking-[0.12em] uppercase text-[#D4AF63]",
              isCompact ? "text-[17px]" : "text-[19px]",
            )}
            style={{ fontFamily: DISPLAY_FONT, fontSynthesis: "none" }}
          >
            Song Hỷ Lâm Môn
          </p>
        </m.div>

        {/* Ô giữ chỗ định vị chính xác cho toàn bộ các lớp phong bì sibling bên ngoài */}
        <div
          ref={anchorRef}
          aria-hidden="true"
          className={cn(isCompact ? "w-[264px]" : "w-[300px]")}
          style={{
            aspectRatio: "720 / 519",
            marginTop: isCompact ? "34px" : "46px",
          }}
        />

        <m.div
          animate={phase >= 1 ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="pointer-events-auto flex flex-col items-center gap-3"
        >
          {guestName && guestName.trim().length > 0 && (
            <p
              className="mt-1 max-w-[280px] text-[13px] tracking-[0.04em] text-[#FAF3E0]/95"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời:{" "}
              <span className="font-semibold text-[#E9CF94]">{guestName.trim()}</span>
            </p>
          )}

          <m.button
            type="button"
            data-cover-open="true"
            onClick={onStartOpen}
            whileHover={prefersReduced ? undefined : { scale: 1.03 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className="min-h-[42px] cursor-pointer touch-manipulation rounded-full border border-[#D4AF63]/80 bg-[#1B4332]/75 px-7 py-2 text-[12px] font-medium tracking-[0.18em] uppercase text-[#FAF3E0] shadow-[0_8px_20px_rgba(0,0,0,0.3)] transition-colors hover:bg-[#9E1B1E] hover:border-[#E9CF94]"
            style={{ fontFamily: BODY_FONT }}
          >
            Chạm để mở thiệp
          </m.button>
        </m.div>
      </div>

      {/* z-12: LỚP SAU PHONG BÌ — Mặt sau túi kem + Mặt lót đỏ sao vàng (LUÔN nằm SAU thẻ Hero!) */}
      <m.div
        aria-hidden="true"
        initial={{ y: 0, opacity: 1 }}
        animate={
          phase >= 5
            ? { y: geom.dropPx, opacity: 0 }
            : { y: 0, opacity: 1 }
        }
        transition={{
          duration: 0.86,
          ease: EASE_CINEMA,
          opacity: { duration: 0.55, delay: 0.25 },
        }}
        className="pointer-events-none absolute z-[12]"
        style={{
          ...envelopeBoxStyle,
          perspective: "1150px",
          WebkitPerspective: "1150px",
        }}
      >
        <img
          src={asset("envelope-body-front.webp")}
          alt=""
          loading="eager"
          decoding="async"
          className="h-full w-full object-contain drop-shadow-[0_22px_40px_rgba(0,0,0,0.45)]"
        />

        {/* Pha 3: Mặt lót đỏ sao vàng lật ngược lên trên ở PHÍA SAU thẻ (IoU 99.61%) */}
        {phase >= 3 && (
          <m.div
            initial={{ rotateX: -90, opacity: 1 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.36, ease: EASE_PULL }}
            className="pointer-events-none absolute inset-x-0 bottom-full"
            style={{
              height: "75.72%",
              transformOrigin: "bottom center",
              WebkitTransformOrigin: "bottom center",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            <img
              src={asset("envelope-liner-red.webp")}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full object-contain"
              style={{ transform: "scaleY(-1)" }}
            />
          </m.div>
        )}
      </m.div>

      {/* z-16: THẺ HERO THẬT — LUÔN nằm GIỮA mặt lót đỏ (z-12) và khe V mặt trước (z-22)! */}
      <div
        aria-hidden={phase < 3}
        className="pointer-events-none absolute inset-0 z-[16] overflow-hidden"
        style={{
          clipPath: cardClipPath,
          WebkitClipPath: cardClipPath,
          transition:
            phase >= 5
              ? "clip-path 0.62s cubic-bezier(0.22, 1, 0.36, 1), -webkit-clip-path 0.62s cubic-bezier(0.22, 1, 0.36, 1)"
              : undefined,
        }}
      >
        <m.div
          initial={false}
          animate={cardAnimate}
          transition={
            phase === 4
              ? { duration: 1.02, ease: EASE_PULL, opacity: { duration: 0.1 } }
              : phase === 5
                ? { duration: 0.92, ease: EASE_CINEMA }
                : { duration: 0.08 }
          }
          className="h-full w-full overflow-hidden will-change-transform"
          style={{
            transformOrigin: "center center",
            WebkitTransformOrigin: "center center",
            borderRadius: phase >= 5 ? "0px" : "8px",
            boxShadow:
              phase >= 5
                ? "0 0 0 rgba(0,0,0,0)"
                : "0 10px 28px rgba(10, 28, 20, 0.28)",
            transition:
              phase >= 5
                ? "border-radius 0.88s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.88s cubic-bezier(0.22, 1, 0.36, 1)"
                : undefined,
          }}
        >
          {renderHeroCard(phase >= 4)}
        </m.div>
      </div>

      {/* z-22: KHE V MẶT TRƯỚC PHONG BÌ KEM (LUÔN nằm TRƯỚC thẻ Hero để thẻ trượt từ trong ra thật 100%!) */}
      <m.button
        type="button"
        aria-label="Chạm để mở thiệp cưới"
        onClick={onStartOpen}
        initial={{ y: 0, opacity: 1 }}
        animate={
          phase >= 5
            ? { y: geom.dropPx, opacity: 0 }
            : { y: 0, opacity: 1 }
        }
        transition={{
          duration: 0.86,
          ease: EASE_CINEMA,
          opacity: { duration: 0.45, delay: 0.35 },
        }}
        className={cn(
          "absolute z-[22] border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF63]",
          opening ? "pointer-events-none" : "cursor-pointer touch-manipulation",
        )}
        style={{
          ...envelopeBoxStyle,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{
            clipPath: "polygon(0% 0%, 50% 49.5%, 100% 0%, 100% 100%, 0% 100%)",
            WebkitClipPath: "polygon(0% 0%, 50% 49.5%, 100% 0%, 100% 100%, 0% 100%)",
          }}
        >
          <img
            src={asset("envelope-body-front.webp")}
            alt=""
            loading="eager"
            decoding="async"
            className="h-full w-full object-contain"
          />
        </div>

        {/* Dấu bưu điện trái tim góc dưới-phải mặt trước */}
        <img
          src={asset("postmark-heart.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none absolute right-[5%] bottom-[9%] w-[26%] opacity-75 mix-blend-multiply"
        />
      </m.button>

      {/* z-28: NẮP TRƯỚC KEM (chỉ tồn tại trước Pha 3, xoay 0° → +90° quanh origin-top) */}
      {phase < 3 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-[28]"
          style={{
            ...envelopeBoxStyle,
            perspective: "1150px",
            WebkitPerspective: "1150px",
          }}
        >
          <m.div
            initial={{ rotateX: 0 }}
            animate={{ rotateX: phase >= 2 ? 90 : 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="pointer-events-none absolute inset-x-0 top-0"
            style={{
              height: "75.72%",
              transformOrigin: "top center",
              WebkitTransformOrigin: "top center",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            <img
              src={asset("envelope-flap-closed.webp")}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(58,44,30,0.2)]"
            />
          </m.div>
        </div>
      )}

      {/* z-32: Dấu sáp Song Hỷ & vòng sáng vàng bung khi chạm */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-[32]"
        style={envelopeBoxStyle}
      >
        {phase >= 1 && phase < 3 && !prefersReduced && (
          <m.span
            initial={{ scale: 0.65, opacity: 0.85 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 0.52, ease: "easeOut" }}
            className="pointer-events-none absolute top-[57%] left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E9CF94]"
          />
        )}

        <m.div
          initial={{ opacity: 1, scale: 1 }}
          animate={
            opening
              ? { opacity: 0, scale: 0.82 }
              : prefersReduced
                ? { opacity: 1, scale: 1 }
                : { opacity: 1, scale: [1, 1.045, 1] }
          }
          transition={
            opening
              ? { duration: 0.22, ease: "easeOut" }
              : prefersReduced
                ? { duration: 0 }
                : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
          }
          className="pointer-events-none absolute top-[57%] left-1/2 w-[22%] -translate-x-1/2 -translate-y-1/2"
        >
          <img
            src={asset("wax-seal-song-hy.webp")}
            alt=""
            loading="eager"
            decoding="async"
            className="h-auto w-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
          />
        </m.div>
      </div>
    </div>
  );
}
