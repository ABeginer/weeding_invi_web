"use client";

import * as React from "react";
import type { PublicWish } from "@/lib/api";
import { cn } from "@/lib/utils";
import { usePublicWishes } from "./usePublicWishes";

type MarqueeTone = "olive" | "dark" | "light";

const TONES: Record<
  MarqueeTone,
  { frame: string; item: string; name: string; message: string }
> = {
  olive: {
    frame: "border-inv-olive/25 bg-inv-olive/5",
    item: "border-inv-olive/20 bg-inv-paper/70",
    name: "text-inv-olive",
    message: "text-inv-ink/80",
  },
  dark: {
    frame: "border-white/15 bg-white/5",
    item: "border-white/15 bg-black/20",
    name: "text-white/90",
    message: "text-white/70",
  },
  light: {
    frame: "border-black/10 bg-black/5",
    item: "border-black/10 bg-white/70",
    name: "text-[#2C2523]",
    message: "text-[#2C2523]/75",
  },
};

/**
 * Sổ lưu bút tự giãn chiều cao theo số lượng lời chúc:
 * - Ít lời chúc: khung ôm gọn đúng nội dung, không để khoảng trống thừa.
 * - Nhiều lời chúc vượt trần `maxHeight`: tự khóa ở chiều cao cực đại và cuộn dọc vô tận.
 */
export function WishMarquee({
  tone = "olive",
  className,
  title = "Sổ lưu bút - nơi lưu giữ lời yêu thương",
  heightClassName = "max-h-[420px] sm:max-h-[460px]",
}: {
  tone?: MarqueeTone;
  className?: string;
  title?: string;
  /** Chiều cao cực đại của khung (mặc định tự ôm nội dung đến khi chạm trần rồi mới cuộn). */
  heightClassName?: string;
}) {
  const { wishes, enabled, style } = usePublicWishes();
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [shouldScroll, setShouldScroll] = React.useState(false);

  React.useEffect(() => {
    if (!enabled || style === "overlay" || wishes.length <= 1) {
      const raf = requestAnimationFrame(() => setShouldScroll(false));
      return () => cancelAnimationFrame(raf);
    }

    const frame = frameRef.current;
    const list = listRef.current;
    if (!frame || !list) return;

    const measure = () => {
      const view = frame.ownerDocument?.defaultView ?? window;
      const computedMax = parseFloat(view.getComputedStyle(frame).maxHeight);
      const maxH = Number.isFinite(computedMax) && computedMax > 0 ? computedMax : 420;
      const listH = list.scrollHeight;
      setShouldScroll((prev) => {
        const next = listH > maxH + 2;
        return prev === next ? prev : next;
      });
    };

    const raf = requestAnimationFrame(measure);
    if (typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    ro.observe(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [enabled, style, wishes]);

  if (!enabled || style === "overlay" || wishes.length === 0) return null;

  const palette = TONES[tone];
  const animate = shouldScroll && wishes.length > 1;
  const duration = Math.max(24, wishes.length * 5);

  const item = (wish: PublicWish, key: string) => (
    <div
      key={key}
      className={cn(
        "flex w-full flex-col rounded-xl border px-3 py-2",
        palette.item,
      )}
    >
      <span
        className={cn(
          "truncate text-[11px] font-bold uppercase tracking-[0.12em]",
          palette.name,
        )}
      >
        {wish.name}
      </span>
      <span className={cn("mt-0.5 line-clamp-3 text-[12px] leading-snug", palette.message)}>
        {wish.message}
      </span>
    </div>
  );

  return (
    <div className={cn("w-full", className)} role="region" aria-label={title}>
      <p
        className={cn(
          "mb-2 text-balance text-center text-[13px] font-semibold uppercase leading-snug tracking-[0.14em] sm:text-[14px]",
          palette.name,
        )}
      >
        {title}
      </p>

      <div
        ref={frameRef}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border",
          palette.frame,
          heightClassName,
        )}
      >
        {animate ? (
          <div
            className="wish-marquee-y flex flex-col"
            style={{ "--wish-marquee-duration": `${duration}s` } as React.CSSProperties}
          >
            <div ref={listRef} className="flex shrink-0 flex-col gap-2 px-2 pt-2 pb-2">
              {wishes.map((wish) => item(wish, `0-${wish.id}`))}
            </div>
            <div className="flex shrink-0 flex-col gap-2 px-2 pb-2" aria-hidden="true">
              {wishes.map((wish) => item(wish, `1-${wish.id}`))}
            </div>
          </div>
        ) : (
          <div ref={listRef} className="flex flex-col gap-2 p-2.5">
            {wishes.map((wish) => item(wish, wish.id))}
          </div>
        )}
      </div>
    </div>
  );
}
