"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { CoverPetalBurst } from "../shared/StorybookMotion";

const ASSET_BASE = "/templates/hy-su-nha-meo";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export interface HySuNhaMeoCoverProps {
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
 * Bìa "Hỷ Sự Nhà Mèo" — Chú rể Tam Thể đứng chờ cầm thiệp sáp vàng → chạm mở →
 * crossfade mượt sang cảnh chú rể cúi chào đón khách bên cô dâu Ba Tư (căn cùng chân đế!).
 *
 * Bảo vệ tuyệt đối iOS WebKit:
 * - Mọi timer nằm trong timersRef và chỉ dọn khi unmount (không bị kill khi cha re-render).
 * - useEffect mở bìa chỉ phụ thuộc [opening].
 * - Truyền stageHeightPx thực tế về parent để bàn giao vào #hero lệch đúng 0px.
 */
export function HySuNhaMeoCover({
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
}: HySuNhaMeoCoverProps) {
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

  // Clear choreography timers ONLY on unmount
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

    timersRef.current.push(window.setTimeout(() => setPhase(1), 20));   // Crossfade sang cảnh cúi chào 2 bạn
    timersRef.current.push(window.setTimeout(() => setPhase(2), 1180)); // Fade-out êm ái lộ #hero tĩnh
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1660,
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
      aria-label="Bìa thiệp cưới Hỷ Sự Nhà Mèo"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 2 ? 0 : 1 }}
      transition={{ duration: 0.46, ease: EASE_EDITORIAL }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#FAF7F2",
        backgroundImage: `url('${asset("bg-paper-ivory.webp")}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Viền khung kép mảnh vàng đồng cổ kiểu sách minh họa */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-[12px] border border-[#B8925A]/55" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[17px] border border-[#B8925A]/28" />

      {/* Cánh hoa kem, tim hồng phấn & ánh sao vàng cổ điển bay nhẹ khi chạm mở */}
      <CoverPetalBurst active={phase >= 1 && phase < 2} palette="gold" />

      <div
        className={cn(
          "relative z-10 flex w-full max-w-[340px] flex-col items-center",
          isCompact ? "gap-3" : "gap-4",
        )}
      >
        {/* Eyebrow & Tên cặp đôi */}
        <m.div
          animate={phase >= 1 ? { opacity: 0.88, y: -4 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
          className="space-y-1.5"
        >
          <p
            className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#766E64]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-semibold tracking-[0.01em] text-[#24352E]",
              isCompact ? "text-[26px] leading-[1.2]" : "text-[30px] leading-[1.2]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {groomName} <span className="italic font-medium text-[#B8925A]">&amp;</span> {brideName}
          </p>
        </m.div>

        {/* Sân khấu căn cùng chân đế giữa cat-cover-closed (chú rể đơn) & cat-cover-open (đôi bạn cúi chào) */}
        <button
          type="button"
          aria-label="Chạm để mở thiệp mời"
          onClick={onStartOpen}
          className={cn(
            "relative flex w-full cursor-pointer touch-manipulation items-end justify-center border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8925A]",
            isCompact ? "h-[258px]" : "h-[304px]",
          )}
        >
          {/* Đóng: Chú rể Tam Thể đứng thẳng cầm thiệp sáp vàng */}
          <m.img
            src={asset("cat-cover-closed.webp")}
            alt="Chú rể mèo Tam Thể cầm thiệp mời"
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
                ? { duration: 0.34, ease: EASE_EDITORIAL }
                : prefersReduced
                  ? { duration: 0 }
                  : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
            }
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto -translate-x-1/2 object-contain",
              isCompact ? "h-[234px]" : "h-[274px]",
            )}
          />

          {/* Mở: Chú rể cúi chào lịch lãm bên cô dâu Ba Tư (khớp chân đế & chiều cao chú rể) */}
          <m.img
            src={asset("cat-cover-open.webp")}
            alt="Đôi mèo Tam Thể và Ba Tư cúi chào đón khách"
            loading="eager"
            decoding="async"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={
              phase >= 1
                ? { opacity: 1, scale: 1.02, y: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain",
              isCompact ? "h-[256px]" : "h-[300px]",
            )}
          />
        </button>

        {/* Đường kẻ nhánh ô-liu mảnh */}
        <img
          src={asset("divider-olive-paw.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none h-auto w-[168px] object-contain opacity-90"
        />

        {/* Tên khách mời & Nút mở thiệp */}
        <m.div
          animate={phase >= 1 ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="flex flex-col items-center gap-3"
        >
          {guestName && guestName.trim().length > 0 && (
            <p
              className="max-w-[280px] text-[13px] text-[#3A3733]"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời:{" "}
              <span className="font-semibold text-[#24352E]">{guestName.trim()}</span>
            </p>
          )}

          <m.button
            type="button"
            data-cover-open="true"
            onClick={onStartOpen}
            whileHover={prefersReduced ? undefined : { scale: 1.03 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className="min-h-[42px] cursor-pointer touch-manipulation rounded-full border border-[#B8925A]/70 bg-[#24352E] px-7 py-2 text-[12px] font-medium tracking-[0.16em] uppercase text-[#FAF7F2] shadow-[0_8px_20px_rgba(36,53,46,0.22)] transition-colors hover:bg-[#31473E]"
            style={{ fontFamily: BODY_FONT }}
          >
            Mở thiệp mời
          </m.button>
        </m.div>
      </div>
    </m.div>
  );
}
