"use client";

import * as React from "react";
import { Check, Copy, ExternalLink, Sparkles } from "lucide-react";
import { ZALO_SUPPORT_URL } from "@/config/site";

const CONCIERGE_FEE_VND = 149000;

function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
}

async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const result = document.execCommand("copy");
    document.body.removeChild(textarea);
    return result;
  } catch {
    return false;
  }
}

export interface ConciergeOrderBumpCardProps {
  checked: boolean;
  disabled?: boolean;
  baseAmountVnd: number | null;
  onToggle: (next: boolean) => void;
}

export function ConciergeOrderBumpCard({
  checked,
  disabled = false,
  baseAmountVnd,
  onToggle,
}: ConciergeOrderBumpCardProps) {
  const totalVnd =
    baseAmountVnd !== null
      ? baseAmountVnd + (checked ? CONCIERGE_FEE_VND : 0)
      : null;

  return (
    <label
      className={`block cursor-pointer rounded-xl border border-dashed p-3.5 text-xs transition-colors ${
        checked
          ? "border-[#7A1C24] bg-[#FAF3E3]"
          : "border-[#B89B72] bg-[#FAF3E3]/70 hover:bg-[#FAF3E3]"
      } ${disabled ? "opacity-70 cursor-not-allowed" : ""}`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-0.5 h-5 w-5 min-h-[20px] min-w-[20px] shrink-0 cursor-pointer rounded border-[#B89B72] accent-[#7A1C24]"
        />
        <div className="flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-semibold text-[#1F1D1A]">
              Ngại tự làm? Thêm gói Hỗ trợ làm hộ trọn gói (+149.000đ)
            </span>
          </div>
          <p className="leading-relaxed text-[#57524C]">
            Đội ngũ Inviwedd nhập toàn bộ thông tin, lọc &amp; nén tối ưu ảnh cưới, chèn nhạc và hoàn thiện link thiệp. Miễn phí sửa 2 lần trong 48h.
          </p>
          {baseAmountVnd !== null && totalVnd !== null && (
            <p className="pt-1 font-sans text-[11px] font-medium text-[#7A1C24] tabular-nums">
              {checked ? (
                <>
                  Tổng cộng: {formatVnd(baseAmountVnd)} +{" "}
                  {formatVnd(CONCIERGE_FEE_VND)} ={" "}
                  <strong className="text-xs font-bold">
                    {formatVnd(totalVnd)}
                  </strong>
                </>
              ) : (
                <span className="text-[#6B655E]">
                  Hiện tại: {formatVnd(baseAmountVnd)} (tổng sẽ là{" "}
                  {formatVnd(baseAmountVnd + CONCIERGE_FEE_VND)} nếu chọn thêm)
                </span>
              )}
            </p>
          )}
        </div>
      </div>
    </label>
  );
}

export interface ConciergePaidNextStepProps {
  orderCodeLabel?: string | null;
}

export function ConciergePaidNextStep({
  orderCodeLabel,
}: ConciergePaidNextStepProps) {
  const [copiedCode, setCopiedCode] = React.useState(false);
  const customFormUrl = process.env.NEXT_PUBLIC_CONCIERGE_FORM_URL?.trim();
  const targetUrl = customFormUrl || ZALO_SUPPORT_URL;
  const ctaLabel = customFormUrl
    ? "Điền form gửi ảnh & thông tin ngay →"
    : "Nhắn Zalo gửi ảnh & thông tin ngay →";

  const handleCopyCode = async () => {
    if (!orderCodeLabel) return;
    const ok = await copyText(orderCodeLabel);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div className="mt-5 w-full rounded-2xl border border-[#B89B72]/60 bg-[#FAF3E3] p-4 text-left text-xs text-[#1F1D1A]">
      <div className="flex items-center gap-1.5 font-semibold text-[#7A1C24]">
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Bước tiếp theo cho gói Hỗ trợ làm hộ</span>
      </div>
      <p className="mt-1.5 leading-relaxed text-[#57524C]">
        Đơn hàng của bạn đã bao gồm gói <strong>Hỗ trợ làm hộ trọn gói</strong>. Hãy gửi ảnh cưới, danh sách khách &amp; nội dung thiệp qua kênh dưới đây để đội ngũ hoàn thiện trong 30–60 phút (tối đa 2 lần chỉnh sửa miễn phí trong 48h).
      </p>

      {orderCodeLabel && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E8E2D9] bg-white px-3 py-2">
          <span className="text-[#6B655E]">
            Mã đơn của bạn:{" "}
            <strong className="font-mono text-[#7A1C24]">{orderCodeLabel}</strong>
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border border-[#E8E2D9] px-2.5 py-1 text-[11px] font-medium text-[#1F1D1A] transition hover:bg-[#FAF8F5]"
          >
            {copiedCode ? (
              <>
                <Check className="h-3 w-3 text-[#2F6F4E]" />
                <span className="text-[#2F6F4E]">Đã chép mã</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Chép mã đơn</span>
              </>
            )}
          </button>
        </div>
      )}

      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#7A1C24] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5E141B]"
      >
        <span>{ctaLabel}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
