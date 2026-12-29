"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const ASSET_BASE = "/templates/thiep-hong-tulip";
const ASSET_VER = "3";
const asset = (name: string) => `${ASSET_BASE}/${name}?v=${ASSET_VER}`;

const DISPLAY_FONT = 'var(--font-viaoda), "Viaoda Libre", Georgia, serif';
const SERIF_FONT =
  'var(--font-cormorant), "Cormorant Garamond", Georgia, serif';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif';

const EASE_SILK = [0.22, 1, 0.36, 1] as const;

export interface TulipEnvelopeCoverProps {
  guestName?: string | null;
  groomName: string;
  brideName: string;
  dateDot: string;
  heroPhotoUrl?: string;
  contained: boolean;
  isCompact: boolean;
  lockedHeight: number | null;
  opening: boolean;
  onStartOpen: () => void;
  onComplete: (stageHeightPx?: number) => void;
}

/**
 * Bìa "Thiệp Hồng Tulip" — Bám sát 100% trang 1 Canva (im lặng, không âm thanh mở).
 * Phong bì hồng phấn #F3C1CE gắn dấu sáp kem viền vàng, Polaroid ló bên trái,
 * thẻ nhung đỏ viền ren thắt nơ kem bên phải, ruy-băng lụa hồng & bó tulip nơ đỏ.
 * Nắp phong bì tách 2 pha đơn mặt độc lập chuẩn iOS WebKit (0 lỗi Z-fighting).
 */
export function TulipEnvelopeCover({
  guestName,
  groomName,
  brideName,
  dateDot,
  heroPhotoUrl,
  contained,
  isCompact,
  lockedHeight,
  opening,
  onStartOpen,
  onComplete,
}: TulipEnvelopeCoverProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = React.useState<0 | 1 | 2 | 3>(0);
  const [photoBroken, setPhotoBroken] = React.useState(false);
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

    // Pha 1: Nắp 0° -> +90° (origin-top) & dấu sáp mờ dần
    timersRef.current.push(window.setTimeout(() => setPhase(1), 20));
    // Pha 2: Thẻ nhung đỏ & ảnh Polaroid trượt nhẹ lên khỏi túi phong bì
    timersRef.current.push(window.setTimeout(() => setPhase(2), 540));
    // Pha 3: Tan êm vào #hero tĩnh
    timersRef.current.push(window.setTimeout(() => setPhase(3), 1320));
    timersRef.current.push(
      window.setTimeout(
        () => onCompleteRef.current(stageHeightRef.current || undefined),
        1800,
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
      aria-label="Bìa phong bì Thiệp Hồng Tulip"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase >= 3 ? 0 : 1 }}
      transition={{ duration: 0.46, ease: EASE_SILK }}
      className={cn(
        "inset-x-0 top-0 z-40 flex flex-col items-center justify-center gap-3 overflow-hidden px-3 py-3 text-center select-none",
        contained ? "absolute h-full w-full" : "fixed mx-auto w-full max-w-[460px]",
        opening ? "pointer-events-none" : "pointer-events-auto",
      )}
      style={{
        ...heightStyle,
        backgroundColor: "#FFFAF1",
      }}
    >
      {/* Dải tên khách mời (nếu link cá nhân) */}
      {guestName ? (
        <m.div
          animate={phase >= 1 ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_SILK }}
          className="relative z-30 shrink-0"
        >
          <p
            className="text-[10.5px] font-medium tracking-[0.16em] uppercase text-[#91621E]"
            style={{ fontFamily: BODY_FONT }}
          >
            Trân trọng kính mời
          </p>
          <p
            className="mt-0.5 text-[20px] font-semibold text-[#960E0C]"
            style={{ fontFamily: SERIF_FONT }}
          >
            {guestName}
          </p>
        </m.div>
      ) : null}

      {/* Cụm Phong Bì Hồng Phấn khóa tỷ lệ % tuyệt đối + cqw (0 rời rạc trên MỌI bề rộng 300px–460px!) */}
      <div
        className="relative mx-auto w-full shrink-0"
        style={{
          aspectRatio: "390 / 436",
          maxWidth: isCompact ? "366px" : "412px",
          maxHeight: guestName ? "calc(100% - 128px)" : "calc(100% - 78px)",
          containerType: "inline-size",
        }}
      >
        {/* 1. Đáy / Nền sau phong bì hồng phấn cotton */}
        <div
          aria-hidden="true"
          className="absolute z-0 rounded-b-[4px] bg-[#EFAFC0]"
          style={{
            left: "4%",
            right: "4%",
            bottom: "9.5%",
            height: "54%",
            boxShadow: "0 20px 44px -18px rgba(150,14,12,0.18)",
          }}
        />
        {/* Vòm nắp sau mở ra */}
        <div
          aria-hidden="true"
          className="absolute z-0 overflow-hidden"
          style={{
            left: "4%",
            right: "4%",
            bottom: "63.2%",
            height: "22%",
          }}
        >
          <svg
            viewBox="0 0 320 96"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <path
              d="M0,96 L112,24 Q160,-10 208,24 L320,96 Z"
              fill="#F5C7D3"
            />
          </svg>
        </div>

        {/* 2. Tầng giữa: Polaroid cặp đôi bên trái (xoay -15.5°) */}
        <m.div
          animate={
            phase >= 2
              ? { y: -38, rotate: -11, scale: 1.02 }
              : { y: 0, rotate: -15.5, scale: 1 }
          }
          transition={{ duration: 0.72, ease: EASE_SILK }}
          className="absolute z-10 bg-white shadow-[0_12px_28px_-10px_rgba(70,28,34,0.3)]"
          style={{
            left: "2%",
            top: "11%",
            width: "52%",
            padding: "1.8% 1.8% 6.8%",
            border: "1px solid #EAE2D7",
          }}
        >
          <div className="aspect-[1/1.05] w-full overflow-hidden bg-[#F2EDE7]">
            {heroPhotoUrl && !photoBroken ? (
              <img
                src={heroPhotoUrl}
                alt={`${groomName} & ${brideName}`}
                loading="eager"
                decoding="sync"
                onError={() => setPhotoBroken(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#FDF4F6] text-[11px] text-[#960E0C]/60">
                {groomName} &amp; {brideName}
              </div>
            )}
          </div>
        </m.div>

        {/* 3. Tầng giữa: Thẻ nhung đỏ tươi viền ren thắt nơ kem bên phải */}
        <m.div
          animate={
            phase >= 2
              ? { y: -44, scale: 1.03 }
              : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.76, ease: EASE_SILK }}
          className="absolute z-20"
          style={{
            right: "0%",
            top: "3%",
            width: "58%",
          }}
        >
          <div className="relative aspect-[560/699] w-full">
            <img
              src={asset("crimson-plaque.webp")}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              className="pointer-events-none h-full w-full object-contain drop-shadow-[0_12px_22px_rgba(120,14,14,0.26)]"
            />
            {/* Nơ lụa kem trên đỉnh thẻ nhung */}
            <img
              src={asset("cream-bow.webp")}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              className="pointer-events-none absolute top-[1%] left-1/2 z-20 w-[39%] -translate-x-1/2 object-contain drop-shadow-[0_4px_10px_rgba(60,8,8,0.2)]"
            />
            {/* Chữ trắng sắc nét — khóa 1 dòng dưới nơ kem ở MỌI bề rộng bằng cqw! */}
            <div
              className="pointer-events-none absolute z-10 flex flex-col items-center justify-center text-center text-white"
              style={{
                left: "15%",
                right: "15%",
                top: "37%",
                bottom: "20%",
              }}
            >
              <p
                className="leading-[1.15] tracking-[0.03em] whitespace-nowrap uppercase"
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: "clamp(10px, 4.15cqw, 17px)",
                }}
              >
                {groomName}
              </p>
              <span
                className="my-[1.5%] leading-none text-white/95"
                style={{
                  fontFamily: SERIF_FONT,
                  fontSize: "clamp(9.5px, 3.6cqw, 15px)",
                }}
              >
                &amp;
              </span>
              <p
                className="leading-[1.15] tracking-[0.03em] whitespace-nowrap uppercase"
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: "clamp(10px, 4.15cqw, 17px)",
                }}
              >
                {brideName}
              </p>
              {/* Oval date pill viền vàng mảnh */}
              <div
                className="mt-[6%] inline-flex items-center justify-center rounded-full border border-[#E5D3AC]/85"
                style={{ padding: "1.5% 9%" }}
              >
                <span
                  className="font-medium tracking-[0.09em] whitespace-nowrap text-[#FFF4DE] tabular-nums"
                  style={{
                    fontFamily: SERIF_FONT,
                    fontSize: "clamp(8px, 2.55cqw, 11px)",
                  }}
                >
                  {dateDot}
                </span>
              </div>
            </div>
          </div>
        </m.div>

        {/* 4. Túi trước phong bì hồng phấn cotton */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-30"
          style={{
            left: "4%",
            right: "4%",
            bottom: "9.5%",
            height: "46%",
          }}
        >
          <svg
            viewBox="0 0 320 200"
            className="h-full w-full drop-shadow-[0_-4px_12px_rgba(120,25,38,0.08)]"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="envLeft" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8CDD9" />
                <stop offset="100%" stopColor="#F0B7C6" />
              </linearGradient>
              <linearGradient id="envRight" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F8CDD9" />
                <stop offset="100%" stopColor="#ECB0C1" />
              </linearGradient>
              <linearGradient id="envBottom" x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor="#FAD5E0" />
                <stop offset="100%" stopColor="#F2BFCE" />
              </linearGradient>
            </defs>
            <polygon points="0,0 160,118 0,200" fill="url(#envLeft)" />
            <polygon points="320,0 160,118 320,200" fill="url(#envRight)" />
            <polygon points="0,200 160,104 320,200" fill="url(#envBottom)" />
            <line
              x1="0"
              y1="0"
              x2="160"
              y2="112"
              stroke="rgba(165, 58, 72, 0.14)"
              strokeWidth="1.2"
            />
            <line
              x1="320"
              y1="0"
              x2="160"
              y2="112"
              stroke="rgba(165, 58, 72, 0.14)"
              strokeWidth="1.2"
            />
          </svg>
        </div>

        {/* 5. Con dấu sáp kem viền vàng (Nút mở thiệp chính) */}
        <m.button
          type="button"
          data-cover-open="true"
          onClick={onStartOpen}
          disabled={opening}
          aria-label="Chạm dấu sáp để mở thiệp cưới"
          animate={
            phase >= 1
              ? { scale: 0.72, opacity: 0, y: -10 }
              : { scale: 1, opacity: 1, y: 0 }
          }
          transition={{ duration: 0.42, ease: EASE_SILK }}
          whileTap={prefersReduced ? undefined : { scale: 0.93 }}
          className="absolute left-1/2 z-40 flex aspect-square -translate-x-1/2 cursor-pointer items-center justify-center rounded-full touch-manipulation select-none"
          style={{
            width: "24%",
            bottom: "27%",
          }}
        >
          <img
            src={asset("wax-seal-gold.webp")}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(92,48,30,0.28)]"
          />
        </m.button>

        {/* 6. Ruy-băng lụa hồng mảnh uốn S-curve góc trái dưới */}
        <m.img
          src={asset("ribbon-silk-swirl.webp")}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          animate={phase >= 2 ? { x: -16, opacity: 0.45 } : { x: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: EASE_SILK }}
          className="pointer-events-none absolute z-40 object-contain drop-shadow-[0_6px_12px_rgba(150,40,56,0.1)]"
          style={{
            left: "-10%",
            bottom: "2.2%",
            width: "88%",
            transform: "rotate(3deg)",
          }}
        />

        {/* 7. Bộ 3 hoa tulip san hô của designer + nơ đỏ mảnh góc phải dưới */}
        <m.div
          aria-hidden="true"
          animate={phase >= 2 ? { x: 14, opacity: 0.45 } : { x: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: EASE_SILK }}
          className="pointer-events-none absolute z-40"
          style={{
            right: "-2%",
            bottom: "-1%",
            width: "26%",
            transform: "rotate(10deg)",
          }}
        >
          <img
            src={asset("tulip-bouquet.webp")}
            alt=""
            loading="eager"
            decoding="sync"
            className="block h-auto w-full object-contain drop-shadow-[0_8px_16px_rgba(120,40,56,0.14)]"
          />
          <img
            src={asset("red-bow-small.webp")}
            alt=""
            loading="eager"
            decoding="sync"
            className="pointer-events-none absolute object-contain"
            style={{
              bottom: "1%",
              left: "57%",
              width: "42%",
              transform: "rotate(2deg)",
            }}
          />
        </m.div>
      </div>

      {/* Gợi ý chạm mở tối giản — luôn hiển thị gọn bên dưới phong bì trên mọi khung! */}
      <m.button
        type="button"
        onClick={onStartOpen}
        disabled={opening}
        animate={phase >= 1 ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.28 }}
        className="relative z-40 inline-flex min-h-[38px] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-[#960E0C]/20 bg-white/70 px-5 py-1.5 text-[11px] font-medium tracking-[0.16em] uppercase text-[#960E0C]/85 transition-colors hover:bg-[#960E0C] hover:text-white active:scale-95"
        style={{ fontFamily: BODY_FONT }}
      >
        Chạm để mở thiệp
      </m.button>
    </m.div>
  );
}
