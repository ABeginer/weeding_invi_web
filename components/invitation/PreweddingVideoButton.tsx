"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play } from "lucide-react";

interface PreweddingVideoButtonProps {
  videoUrl?: string | null;
  show?: boolean;
  isAlbumHidden?: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const ALBUM_HEADING_RE = /album|khoảnh khắc|hình ảnh|kỷ niệm|ảnh cưới|gallery/i;

function sanitizeVideoUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function findAlbumSection(root: HTMLElement): HTMLElement | null {
  const byAttr = root.querySelector<HTMLElement>(
    '[data-section="album"], section[id*="album"], div[id*="album"]',
  );
  if (byAttr) return byAttr;

  const sections = Array.from(root.querySelectorAll<HTMLElement>("section"));
  for (const section of sections) {
    const heading = section.querySelector("h2, h3");
    if (heading?.textContent && ALBUM_HEADING_RE.test(heading.textContent)) {
      return section;
    }
  }

  return null;
}

/**
 * Hiển thị nút "Xem Video Pre-wedding" ngay dưới khu vực Album ảnh trên toàn bộ
 * 43 mẫu thiệp mà không cần sửa từng template riêng lẻ. Bấm vào mở thẳng link
 * YouTube / TikTok / Vimeo của cô dâu chú rể.
 */
export function PreweddingVideoButton({
  videoUrl,
  show = true,
  isAlbumHidden = false,
  containerRef,
}: PreweddingVideoButtonProps) {
  const safeUrl = sanitizeVideoUrl(videoUrl);
  const shouldRender = Boolean(safeUrl) && show && !isAlbumHidden;
  const [mountNode, setMountNode] = React.useState<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const root = containerRef.current;
    if (!shouldRender || !root) {
      setMountNode(null);
      return;
    }

    let slotEl: HTMLDivElement | null = null;
    let attachedParent: HTMLElement | null = null;

    const attach = () => {
      const target = findAlbumSection(root);
      if (!target) return false;
      if (attachedParent === target && slotEl && target.contains(slotEl)) {
        return true;
      }
      if (slotEl && slotEl.parentElement) {
        slotEl.parentElement.removeChild(slotEl);
      }
      slotEl = document.createElement("div");
      slotEl.setAttribute("data-inviwedd-prewedding-video", "true");
      target.appendChild(slotEl);
      attachedParent = target;
      setMountNode(slotEl);
      return true;
    };

    if (attach()) {
      return () => {
        if (slotEl && slotEl.parentElement) {
          slotEl.parentElement.removeChild(slotEl);
        }
        setMountNode(null);
      };
    }

    const observer = new MutationObserver(() => {
      if (attach()) {
        observer.disconnect();
      }
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (slotEl && slotEl.parentElement) {
        slotEl.parentElement.removeChild(slotEl);
      }
      setMountNode(null);
    };
  }, [containerRef, shouldRender]);

  if (!shouldRender || !safeUrl || !mountNode) return null;

  return createPortal(
    <div className="mt-6 flex justify-center px-4 pb-2">
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#B89B72]/60 bg-[#FAF8F5]/95 px-5 py-2.5 text-sm font-semibold text-[#1F1D1A] shadow-sm transition-all hover:scale-[1.02] hover:border-[#7A1C24] hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7A1C24] text-white">
          <Play className="h-3 w-3 translate-x-0.5 fill-current" aria-hidden="true" />
        </span>
        <span>Xem Video Pre-wedding</span>
        <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
      </a>
    </div>,
    mountNode,
  );
}
