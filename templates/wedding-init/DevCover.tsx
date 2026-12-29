"use client";

import * as React from "react";
import { Check, GitMerge, GitPullRequest, ShieldCheck } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const DISPLAY_FONT =
  'var(--font-playfair), "Playfair Display", Georgia, serif';
const SCRIPT_FONT =
  'var(--font-pinyon-script), "Pinyon Script", "Playfair Display", cursive';
const MONO_FONT = 'var(--font-ibm-mono), "IBM Plex Mono", ui-monospace, monospace';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_KEYNOTE = [0.22, 1, 0.36, 1] as const;

export interface DevCoverProps {
  guestName?: string | null;
  eyebrow: string;
  groomName: string;
  brideName: string;
  groomSideLabel: string;
  brideSideLabel: string;
  versionTag: string;
  contained: boolean;
  isCompact: boolean;
  lockedHeight: number | null;
  opening: boolean;
  onStartOpen: () => void;
  onComplete: (stageHeightPx?: number) => void;
}

/**
 * Bìa "wedding.init" (im lặng — không phát âm thanh mở bìa).
 * Thiết kế Pull Request / git merge tối giản trên nền obsidian #0D1117.
 * Chạm nút "Run git merge" → chuyển trạng thái "Merged into main" → tan êm vào #hero tĩnh 0px.
 */
export function DevCover({
  guestName,
  eyebrow,
  groomName,
  brideName,
  groomSideLabel,
  brideSideLabel,
  versionTag,
  contained,
  isCompact,
  lockedHeight,
  opening,
  onStartOpen,
  onComplete,
}: DevCoverProps) {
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

    timersRef.current.push(window.setTimeout(() => setPhase(1), 24));
    timersRef.current.push(window.setTimeout(() => setPhase(2), 1160));
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1600,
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
      aria-label="Bìa thiệp cưới wedding.init"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 2 ? 0 : 1 }}
      transition={{ duration: 0.42, ease: EASE_KEYNOTE }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center overflow-hidden px-5 select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#0D1117",
        backgroundImage: [
          "radial-gradient(65% 42% at 50% 0%, rgba(212, 180, 117, 0.14), rgba(13, 17, 23, 0) 70%)",
          "radial-gradient(circle, rgba(240, 242, 245, 0.06) 1px, transparent 1px)",
        ].join(", "),
        backgroundSize: "100% 100%, 24px 24px",
      }}
    >
      {/* Viền hairline khung keynote tối giản */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[12px] rounded-[2px] border border-[#30363D]/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[17px] rounded-[1px] border border-[#D4B475]/20"
      />

      {/* Header bar */}
      <div
        className="absolute inset-x-7 top-[28px] z-20 flex items-center justify-between gap-2 text-[10px]"
        style={{ fontFamily: MONO_FONT }}
      >
        <span className="flex items-center gap-1.5 tracking-[0.12em] text-[#8B949E]">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-[#D4B475]"
          />
          {versionTag}
        </span>
        <span className="rounded-full border border-[#30363D] bg-[#161B22] px-2.5 py-0.5 text-[9.5px] font-medium tracking-[0.08em] text-[#D4B475]">
          PR #01
        </span>
      </div>

      {/* Main Card */}
      <div
        className={cn(
          "relative z-10 flex w-full max-w-[356px] flex-col items-center text-center",
          isCompact ? "gap-3.5 pt-4" : "gap-5 pt-3",
        )}
      >
        <m.div
          animate={phase >= 1 ? { opacity: 0.9, y: -3 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE_KEYNOTE }}
          className="space-y-1.5"
        >
          <p
            className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#8B949E]"
            style={{ fontFamily: BODY_FONT }}
          >
            {eyebrow}
          </p>
          <p
            className={cn(
              "font-semibold tracking-[-0.01em] text-[#F0F2F5]",
              isCompact ? "text-[26px] leading-[1.24]" : "text-[30px] leading-[1.22]",
            )}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            {groomName}{" "}
            <span
              className="mx-0.5 inline-block align-baseline font-normal text-[#D4B475]"
              style={{
                fontFamily: SCRIPT_FONT,
                fontSynthesis: "none",
                fontSize: isCompact ? "34px" : "39px",
                lineHeight: 1,
              }}
            >
              &amp;
            </span>{" "}
            {brideName}
          </p>
        </m.div>

        {/* Pull Request panel */}
        <m.div
          animate={
            phase >= 1
              ? { scale: 0.99, borderColor: "rgba(63, 185, 80, 0.55)" }
              : { scale: 1, borderColor: "rgba(48, 54, 61, 1)" }
          }
          transition={{ duration: 0.42, ease: EASE_KEYNOTE }}
          className="w-full overflow-hidden rounded-[12px] border border-[#30363D] bg-[#161B22]/95 text-left shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          {/* Window chrome */}
          <div className="flex items-center justify-between border-b border-[#262C36] bg-[#0D1117]/75 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
            </div>
            <span
              className="text-[10px] tracking-[0.06em] text-[#8B949E]"
              style={{ fontFamily: MONO_FONT }}
            >
              two-lives → main
            </span>
          </div>

          <div className={cn("space-y-3", isCompact ? "p-3.5" : "p-4")}>
            {/* PR Status pill */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors duration-300",
                  phase >= 1
                    ? "border-[#3FB950]/40 bg-[#3FB950]/14 text-[#3FB950]"
                    : "border-[#D4B475]/35 bg-[#D4B475]/10 text-[#D4B475]",
                )}
                style={{ fontFamily: MONO_FONT }}
              >
                {phase >= 1 ? (
                  <>
                    <GitMerge className="h-3 w-3 shrink-0" />
                    Merged
                  </>
                ) : (
                  <>
                    <GitPullRequest className="h-3 w-3 shrink-0" />
                    Ready to merge
                  </>
                )}
              </span>
              <span
                className="text-[10px] text-[#8B949E]"
                style={{ fontFamily: MONO_FONT }}
              >
                #01
              </span>
            </div>

            {/* Title */}
            <p
              className={cn(
                "font-medium text-[#F0F2F5]",
                isCompact ? "text-[12.5px] leading-[1.45]" : "text-[13px] leading-[1.5]",
              )}
              style={{ fontFamily: MONO_FONT }}
            >
              feat: merge two lives into{" "}
              <span className="text-[#D4B475]">main</span>
            </p>

            {/* Checks */}
            <div
              className="space-y-1.5 rounded-[8px] border border-[#262C36] bg-[#0D1117]/80 px-3 py-2.5 text-[11px]"
              style={{ fontFamily: MONO_FONT }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[#C9D1D9]">
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#3FB950]" />
                  compatibility
                </span>
                <span className="text-[10px] text-[#3FB950]">passed</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[#C9D1D9]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3FB950]" />
                  parents/approval
                </span>
                <span className="text-[10px] text-[#3FB950]">approved</span>
              </div>
            </div>

            {/* Reviewers */}
            <div
              className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] text-[#8B949E]"
              style={{ fontFamily: BODY_FONT }}
            >
              <span>Xác nhận:</span>
              <span className="text-[#F0F2F5]">
                {brideSideLabel} · {groomSideLabel}
              </span>
            </div>
          </div>
        </m.div>

        {guestName ? (
          <div className="space-y-0.5">
            <p
              className="text-[10.5px] tracking-[0.14em] uppercase text-[#8B949E]"
              style={{ fontFamily: BODY_FONT }}
            >
              Trân trọng kính mời
            </p>
            <p
              className="text-[18px] font-medium text-[#D4B475]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              {guestName}
            </p>
          </div>
        ) : null}

        {/* Action Button */}
        <m.button
          type="button"
          data-cover-open="true"
          onClick={onStartOpen}
          disabled={opening}
          whileTap={prefersReduced ? undefined : { scale: 0.97 }}
          className={cn(
            "relative z-40 inline-flex min-h-[46px] touch-manipulation items-center justify-center gap-2.5 rounded-[10px] border px-7 py-2.5 text-[13px] font-medium tracking-[0.04em] transition-all select-none",
            phase >= 1
              ? "border-[#3FB950]/70 bg-[#238636] text-[#F0F2F5] shadow-[0_10px_28px_rgba(35,134,54,0.35)]"
              : "border-[#D4B475] bg-[#D4B475] text-[#0D1117] shadow-[0_10px_30px_rgba(212,180,117,0.28)] hover:bg-[#DEC288]",
          )}
          style={{ fontFamily: MONO_FONT }}
        >
          {phase >= 1 ? (
            <>
              <Check className="h-4 w-4 shrink-0" />
              Merged into main
            </>
          ) : (
            <>
              <GitMerge className="h-4 w-4 shrink-0" />
              Run git merge
            </>
          )}
        </m.button>
      </div>
    </m.div>
  );
}
