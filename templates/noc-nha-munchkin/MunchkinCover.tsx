"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { CoverPetalBurst } from "../shared/StorybookMotion";

const ASSET_BASE = "/templates/noc-nha-munchkin";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-lora), "Lora", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export interface MunchkinCoverProps {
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
 * Bìa "Nóc Nhà & Chàng Khổng Lồ" — Maine Coon cầm thiệp mời chờ lệnh → chạm mở →
 * crossfade mượt sang cảnh Munchkin đứng ghế đẩu chỉ tay ra lệnh & Maine Coon cúi đầu tuân lệnh.
 *
 * Bảo vệ tuyệt đối iOS WebKit:
 * - Mọi timer nằm trong timersRef và chỉ dọn khi unmount.
 * - useEffect mở bìa chỉ phụ thuộc [opening].
 * - Truyền stageHeightPx thực tế về parent để bàn giao vào #hero lệch đúng 0px.
 */
export function MunchkinCover({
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
}: MunchkinCoverProps) {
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
    timersRef.current.push(window.setTimeout(() => setPhase(2), 1100));
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1560,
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
      aria-label="Bìa thiệp cưới Nóc Nhà & Chàng Khổng Lồ"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 2 ? 0 : 1 }}
      transition={{ duration: 0.44, ease: EASE_EDITORIAL }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#FBF9F6",
        backgroundImage: `url('${asset("bg-paper-porcelain.webp")}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Viền khung kép mảnh vàng sâm-panh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[12px] border border-[#D4AF6A]/60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[17px] border border-[#2B3A55]/14"
      />

      {/* Cánh hoa kem & ánh vàng nhẹ khi chạm mở */}
      <CoverPetalBurst active={phase >= 1 && phase < 2} palette="gold" />

      <div
        className={cn(
          "relative z-10 flex w-full max-w-[340px] flex-col items-center",
          isCompact ? "gap-3" : "gap-4",
        )}
      >
        <m.div
          animate={phase >= 1 ? { opacity: 0.9, y: -4 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EASE_EDITORIAL }}
          className="space-y-1.5"
        >
          <p
            className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#667085]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-semibold tracking-[0.01em] text-[#2B3A55]",
              isCompact ? "text-[22px] leading-[1.24]" : "text-[24px] leading-[1.24]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {groomName} <span className="italic font-medium text-[#D4AF6A]">&amp;</span> {brideName}
          </p>
        </m.div>

        {/* Sân khấu căn cùng chân đế giữa Maine Coon chờ lệnh & Munchkin chỉ tay mở tiệc */}
        <button
          type="button"
          aria-label="Mở thiệp mời"
          onClick={onStartOpen}
          className={cn(
            "relative flex w-full cursor-pointer touch-manipulation items-end justify-center border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]",
            isCompact ? "h-[256px]" : "h-[302px]",
          )}
        >
          <m.img
            src={asset("cat-cover-closed.webp")}
            alt="Chú rể Maine Coon cầm thiệp mời"
            loading="eager"
            decoding="async"
            initial={{ opacity: 1, scale: 1 }}
            animate={
              phase >= 1
                ? { opacity: 0, scale: 0.97, y: 4 }
                : prefersReduced
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 1, scale: 1, y: [0, -4, 0] }
            }
            transition={
              phase >= 1
                ? { duration: 0.32, ease: EASE_EDITORIAL }
                : prefersReduced
                  ? { duration: 0 }
                  : { duration: 3.1, repeat: Infinity, ease: "easeInOut" }
            }
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto -translate-x-1/2 object-contain",
              isCompact ? "h-[244px]" : "h-[286px]",
            )}
          />

          <m.img
            src={asset("cat-cover-open.webp")}
            alt="Cô dâu Munchkin chỉ tay mở tiệc cùng chú rể Maine Coon"
            loading="eager"
            decoding="async"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={
              phase >= 1
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.95, y: 10 }
            }
            transition={{ duration: 0.44, ease: EASE_EDITORIAL }}
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain",
              isCompact ? "h-[248px]" : "h-[290px]",
            )}
          />
        </button>

        <img
          src={asset("divider-crown-paw.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none h-auto w-[176px] object-contain opacity-95"
        />

        <m.div
          animate={phase >= 1 ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="flex flex-col items-center gap-3"
        >
          {guestName && guestName.trim().length > 0 && (
            <p
              className="max-w-[280px] text-[13px] text-[#353B45]"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời:{" "}
              <span className="font-semibold text-[#2B3A55]">{guestName.trim()}</span>
            </p>
          )}

          <m.button
            type="button"
            data-cover-open="true"
            onClick={onStartOpen}
            whileHover={prefersReduced ? undefined : { scale: 1.03 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className="min-h-[42px] cursor-pointer touch-manipulation rounded-full border border-[#D4AF6A]/75 bg-[#2B3A55] px-7 py-2 text-[12px] font-medium tracking-[0.14em] uppercase text-[#FBF9F6] shadow-[0_8px_20px_rgba(43,58,85,0.22)] transition-colors hover:bg-[#354666]"
            style={{ fontFamily: BODY_FONT }}
          >
            Mở thiệp mời
          </m.button>
        </m.div>
      </div>
    </m.div>
  );
}
