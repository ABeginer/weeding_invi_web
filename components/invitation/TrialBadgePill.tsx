"use client";

export interface TrialBadgePillProps {
  daysRemaining: number;
}

/**
 * Nhãn dùng thử siêu mảnh, tinh tế, đặt `pointer-events-none` để tuyệt đối
 * không che chữ hay cản thao tác chạm mở bìa 3D trên Mobile WebKit.
 */
export function TrialBadgePill({ daysRemaining }: TrialBadgePillProps) {
  const safeDays = Math.max(1, Math.round(daysRemaining));
  return (
    <div
      aria-live="off"
      className="pointer-events-none fixed top-2.5 left-1/2 z-30 -translate-x-1/2 select-none"
    >
      <span className="inline-flex items-center gap-[9px] whitespace-nowrap rounded-full border border-[#B89B72]/40 bg-[#FAF8F5]/92 px-[18px] py-1.5 text-[15px] font-medium tracking-wide text-[#57524C] shadow-xs">
        <span
          aria-hidden="true"
          className="h-[9px] w-[9px] rounded-full bg-[#B89B72]"
        />
        <span>Bản dùng thử · Còn {safeDays} ngày</span>
      </span>
    </div>
  );
}
