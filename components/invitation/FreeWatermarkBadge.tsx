import { SITE_NAME } from "@/config/site";

/**
 * Watermark tinh tế cho thiệp gói Miễn phí (chỉ render ở link gửi khách /w/[slug] & /m/[slug],
 * tự động ẩn khi nâng cấp Standard / Pro hoặc trong thời gian dùng thử 5 ngày Standard).
 * Pure Server Component (0 KB JS) và không dùng backdrop-blur để an toàn tuyệt đối trên iOS WebKit.
 */
export function FreeWatermarkBadge() {
  return (
    <div
      aria-live="off"
      className="pointer-events-none fixed bottom-3 left-1/2 z-30 -translate-x-1/2 select-none"
    >
      <a
        href="https://inviwedd.date/?utm_source=watermark&utm_medium=free_invitation"
        target="_blank"
        rel="noopener noreferrer"
        style={{ transform: "translateZ(0)" }}
        className="pointer-events-auto inline-flex max-w-[calc(100vw-7.5rem)] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B89B72]/45 bg-[#FAF8F5]/95 px-3.5 py-1.5 text-[11px] leading-none text-[#57524C] shadow-xs transition-colors hover:border-[#7A1C24]/45 hover:text-[#1F1D1A]"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B89B72]"
        />
        <span className="truncate">
          Tạo miễn phí tại{" "}
          <strong className="font-semibold text-[#7A1C24]">
            {SITE_NAME}.date
          </strong>
        </span>
      </a>
    </div>
  );
}
