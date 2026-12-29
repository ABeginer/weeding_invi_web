"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const ASSET_BASE = "/templates/hop-dong-tron-doi";
const ASSET_VER = "1";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT =
  'var(--font-playfair), "Playfair Display", Georgia, serif';
const SCRIPT_FONT =
  'var(--font-pinyon-script), "Pinyon Script", "Playfair Display", cursive';
const MONO_FONT = 'var(--font-ibm-mono), "IBM Plex Mono", ui-monospace, monospace';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_DOSSIER = [0.22, 1, 0.36, 1] as const;

export interface ContractCoverProps {
  guestName?: string | null;
  eyebrow: string;
  groomName: string;
  brideName: string;
  contractCode: string;
  contained: boolean;
  isCompact: boolean;
  lockedHeight: number | null;
  opening: boolean;
  onStartOpen: () => void;
  onComplete: (stageHeightPx?: number) => void;
}

/**
 * Bìa "Hợp Đồng Trọn Đời" (im lặng — không phát âm thanh mở bìa).
 * Bìa hồ sơ linen kem buộc dây đỏ → chạm mở → crossfade mượt sang bản mở nắp
 * kèm thẻ xác nhận hồ sơ trượt nhẹ lên trước khi tan êm vào #hero tĩnh 0px.
 */
export function ContractCover({
  guestName,
  eyebrow,
  groomName,
  brideName,
  contractCode,
  contained,
  isCompact,
  lockedHeight,
  opening,
  onStartOpen,
  onComplete,
}: ContractCoverProps) {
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
        window.setTimeout(
          () => onCompleteRef.current(stageHeightRef.current || undefined),
          180,
        ),
      );
      return;
    }

    timersRef.current.push(window.setTimeout(() => setPhase(1), 20));
    timersRef.current.push(window.setTimeout(() => setPhase(2), 1180));
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1640,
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
      aria-label="Bìa hồ sơ Hợp Đồng Trọn Đời"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 2 ? 0 : 1 }}
      transition={{ duration: 0.44, ease: EASE_DOSSIER }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#FAF8F3",
        backgroundImage: `url('${asset("bg-paper-legal.webp")}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Viền khung văn bản hành chính thanh mảnh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[12px] border border-[#182235]/18"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[17px] border border-[#B89352]/35"
      />

      {/* Dòng mã hồ sơ & dấu MẬT góc trên */}
      <div
        className="absolute inset-x-7 top-[28px] z-20 flex items-center justify-between gap-2"
        style={{ fontFamily: MONO_FONT }}
      >
        <span className="text-[10px] font-medium tracking-[0.14em] text-[#5B6475]">
          {contractCode}
        </span>
        <span className="rounded-[2px] border border-[#C0392B] bg-[#C0392B]/6 px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.12em] uppercase text-[#C0392B]">
          MẬT · BẠN THÂN
        </span>
      </div>

      <div
        className={cn(
          "relative z-10 flex w-full max-w-[340px] flex-col items-center",
          isCompact ? "gap-3 pt-4" : "gap-4 pt-3",
        )}
      >
        <m.div
          animate={phase >= 1 ? { opacity: 0.92, y: -4 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EASE_DOSSIER }}
          className="space-y-1.5"
        >
          <p
            className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#5B6475]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-semibold tracking-[-0.01em] text-[#182235]",
              isCompact ? "text-[26px] leading-[1.24]" : "text-[31px] leading-[1.2]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {groomName}{" "}
            <span
              className="mx-0.5 inline-block align-baseline font-normal text-[#C0392B]"
              style={{
                fontFamily: SCRIPT_FONT,
                fontSynthesis: "none",
                fontSize: "1.26em",
              }}
            >
              &amp;
            </span>{" "}
            {brideName}
          </p>
        </m.div>

        {/* Bìa hồ sơ linen kem buộc dây đỏ (union-cropped 100%) */}
        <button
          type="button"
          aria-label="Ký nhận và mở hồ sơ"
          onClick={onStartOpen}
          className={cn(
            "relative flex w-full cursor-pointer touch-manipulation items-end justify-center border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#182235]",
            isCompact ? "h-[262px]" : "h-[312px]",
          )}
        >
          {/* Thẻ tóm tắt trượt nhẹ lên khi mở nắp bìa */}
          <m.div
            aria-hidden="true"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={
              phase >= 1
                ? { opacity: 1, y: -14, scale: 1 }
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            transition={{ duration: 0.48, delay: 0.14, ease: EASE_DOSSIER }}
            className="pointer-events-none absolute top-[20px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-[3px] border border-[#15803D] bg-[#FFFFFF] px-3 py-1 shadow-[0_8px_20px_-8px_rgba(24,34,53,0.22)]"
            style={{ fontFamily: MONO_FONT }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
            <span className="whitespace-nowrap text-[10px] font-semibold tracking-[0.14em] uppercase text-[#15803D]">
              ĐÃ PHÊ DUYỆT
            </span>
          </m.div>

          <m.img
            src={asset("cover-folder-closed.webp")}
            alt="Bìa hồ sơ linen kem buộc dây đỏ"
            loading="eager"
            decoding="async"
            initial={{ opacity: 1, scale: 1 }}
            animate={
              phase >= 1
                ? { opacity: 0, scale: 0.985, y: 4 }
                : prefersReduced
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 1, scale: 1, y: [0, -3, 0] }
            }
            transition={
              phase >= 1
                ? { duration: 0.3, ease: EASE_DOSSIER }
                : prefersReduced
                  ? { duration: 0 }
                  : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
            }
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain mix-blend-multiply",
              isCompact ? "h-[252px]" : "h-[300px]",
            )}
          />

          <m.img
            src={asset("cover-folder-open.webp")}
            alt="Bìa hồ sơ mở nắp lộ tờ thiệp trắng bên trong"
            loading="eager"
            decoding="async"
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={
              phase >= 1
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.97, y: 6 }
            }
            transition={{ duration: 0.44, ease: EASE_DOSSIER }}
            className={cn(
              "pointer-events-none absolute bottom-0 left-1/2 w-auto max-w-none -translate-x-1/2 object-contain mix-blend-multiply",
              isCompact ? "h-[252px]" : "h-[300px]",
            )}
          />
        </button>

        <img
          src={asset("divider-paperclip.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="pointer-events-none h-auto w-[212px] object-contain opacity-95 mix-blend-multiply"
        />

        <m.div
          animate={phase >= 1 ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="flex flex-col items-center gap-2.5"
        >
          {guestName && guestName.trim().length > 0 && (
            <p
              className="max-w-[290px] text-[13px] text-[#182235]"
              style={{ fontFamily: BODY_FONT }}
            >
              Người nhận:{" "}
              <span className="font-semibold text-[#C0392B]">{guestName.trim()}</span>
            </p>
          )}

          <m.button
            type="button"
            data-cover-open="true"
            onClick={onStartOpen}
            whileHover={prefersReduced ? undefined : { scale: 1.02 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className="min-h-[42px] cursor-pointer touch-manipulation rounded-[4px] border border-[#182235] bg-[#182235] px-7 py-2 text-[11.5px] font-semibold tracking-[0.14em] uppercase text-[#FAF8F3] shadow-[0_8px_20px_-8px_rgba(24,34,53,0.4)] transition-colors hover:bg-[#23324D]"
            style={{ fontFamily: MONO_FONT }}
          >
            Ký nhận &amp; mở hồ sơ
          </m.button>
        </m.div>
      </div>
    </m.div>
  );
}
