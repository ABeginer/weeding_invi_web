"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useInvitationContained, useWeddingContent } from "./WeddingContentProvider";
import { usePublicWishes } from "./usePublicWishes";

/**
 * Chế độ "overlay trên thiệp": các ô lời chúc nhỏ nổi ở góc dưới-trái,
 * nền màu chủ đạo của theme + chữ trắng, cuộn dọc vô tận.
 * Không dùng khung lớn — chỉ từng ô lời chúc như khách yêu cầu.
 */
export function WishOverlay() {
  const data = useWeddingContent();
  const isContained = useInvitationContained();
  const { wishes, enabled, style } = usePublicWishes();
  const [dismissed, setDismissed] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [shouldScroll, setShouldScroll] = React.useState(false);

  const total = wishes.length;

  React.useEffect(() => {
    if (!enabled || style !== "overlay" || total <= 1 || dismissed || !mounted) {
      const raf = requestAnimationFrame(() => setShouldScroll(false));
      return () => cancelAnimationFrame(raf);
    }
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const next = list.scrollHeight > 152;
      setShouldScroll((prev) => (prev === next ? prev : next));
    };
    const raf = requestAnimationFrame(measure);
    if (typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [enabled, style, total, dismissed, mounted, wishes]);

  if (!enabled || style !== "overlay" || total === 0 || dismissed) return null;

  // Template nền tối dùng nền đen mờ, còn lại dùng chính màu chủ đạo (olive).
  const normalizedId = (data.templateId ?? "").replace(/_/g, "-");
  const dark =
    normalizedId !== "vuon-o-liu" &&
    normalizedId !== "basic-1" &&
    normalizedId !== "bach-lan-lua-nga" &&
    normalizedId !== "rang-hong-hoang-hon" &&
    normalizedId !== "chateau-jardin-ivory";

  // Overlay portal ra body nên KHÔNG còn biến --inv-* của theme trong cây thiệp.
  // Dùng màu cứng: xanh ô liu của mẫu sáng, đen mờ cho mẫu tối (card_exp §22.28).
  const chipStyle: React.CSSProperties = dark
    ? { backgroundColor: "rgba(0,0,0,0.78)" }
    : { backgroundColor: "rgba(94, 115, 63, 0.88)" };
  const duration = Math.max(20, total * 4.5);

  const item = (wish: (typeof wishes)[number], key: string) => (
    <div
      key={key}
      className="rounded-xl px-3 py-1.5 shadow-[0_4px_14px_rgba(0,0,0,0.18)]"
      style={chipStyle}
    >
      <p className="truncate text-[11px] font-bold uppercase tracking-[0.08em] text-white">
        {wish.name}
      </p>
      <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-white/90">
        {wish.message}
      </p>
    </div>
  );

  const node = (
    <div className="pointer-events-none fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-30 w-[340px] max-w-[calc(100vw-5rem)] sm:w-[360px]">
      <div className="mb-1 flex items-center justify-between gap-2 px-1">
        <span
          className="text-[9px] font-semibold uppercase tracking-[0.18em]"
          style={{
            color: dark ? "rgba(255,255,255,0.7)" : "rgba(94,115,63,0.85)",
            textShadow: dark ? "0 1px 3px rgba(0,0,0,0.5)" : "0 1px 2px rgba(255,255,255,0.6)",
          }}
        >
          Sổ lưu bút
        </span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ẩn sổ lưu bút"
          className="pointer-events-auto flex h-5 w-5 items-center justify-center rounded-full bg-[#1F1D1A]/40 text-white/85 hover:bg-[#151412]/80 transition-colors"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      <div className="relative max-h-[150px] overflow-hidden">
        {shouldScroll ? (
          <div
            className="flex flex-col gap-1.5 pb-1.5 wish-marquee-y"
            style={{ "--wish-marquee-duration": `${duration}s` } as React.CSSProperties}
          >
            <div ref={listRef} className="flex shrink-0 flex-col gap-1.5 pb-1.5">
              {wishes.map((wish) => item(wish, `0-${wish.id}`))}
            </div>
            <div className="flex shrink-0 flex-col gap-1.5 pb-1.5" aria-hidden="true">
              {wishes.map((wish) => item(wish, `1-${wish.id}`))}
            </div>
          </div>
        ) : (
          <div ref={listRef} className="flex flex-col gap-1.5">
            {wishes.map((wish) => item(wish, wish.id))}
          </div>
        )}
      </div>
    </div>
  );

  // Portal ra body để `fixed` bám viewport thật: nếu để trong block RSVP,
  // tổ tiên có transform (RevealSection) sẽ biến `fixed` thành absolute theo
  // block đó → chỉ thấy overlay khi cuộn tới cuối thiệp (card_exp §22.27).
  if (!mounted) return null;
  return isContained ? node : createPortal(node, document.body);
}
