"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import QRCode from "qrcode";
import { SITE_CONFIG, ZALO_SUPPORT_URL } from "@/config/site";
import { createPayosOrder, getOrder } from "@/lib/api";
import { resolveVietnamBankName } from "@/lib/banks";
import { copyTextToClipboard, saveQrDataUrlImage } from "@/lib/clipboard";
import type { PayosOrderResponse, WeddingPlan } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  ConciergeOrderBumpCard,
  ConciergePaidNextStep,
} from "@/components/pricing/ConciergeOrderBump";

function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
}

export interface UpgradeModalProps {
  open: boolean;
  currentPlan: WeddingPlan;
  weddingId: string;
  initialTargetPlan?: "pro" | "vip";
  isSecondWedding?: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function UpgradeModal({
  open,
  currentPlan,
  weddingId,
  initialTargetPlan,
  isSecondWedding = false,
  onClose,
  onSuccess,
}: UpgradeModalProps) {
  const [targetPlan, setTargetPlan] = React.useState<"pro" | "vip">(
    currentPlan === "pro" ? "vip" : isSecondWedding ? "pro" : initialTargetPlan || "pro",
  );

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [order, setOrder] = React.useState<PayosOrderResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [qrSaveNote, setQrSaveNote] = React.useState<string | null>(null);
  const [isPaid, setIsPaid] = React.useState(false);
  const [includeConcierge, setIncludeConcierge] = React.useState(false);
  const [paidWithConcierge, setPaidWithConcierge] = React.useState(false);

  const [copiedAccount, setCopiedAccount] = React.useState(false);
  const [copiedAmount, setCopiedAmount] = React.useState(false);
  const [copiedContent, setCopiedContent] = React.useState(false);

  const [pollTimedOut, setPollTimedOut] = React.useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = React.useState(false);
  const [statusCheckNote, setStatusCheckNote] = React.useState<string | null>(null);

  const orderRequestSeqRef = React.useRef(0);

  const currentOrderId = order?.orderId;
  const handleManualCheckStatus = React.useCallback(async () => {
    if (!currentOrderId || isCheckingStatus) return;
    setIsCheckingStatus(true);
    setStatusCheckNote(null);
    try {
      const statusRes = await getOrder(currentOrderId);
      if (statusRes.status === "paid") {
        setPaidWithConcierge(Boolean(statusRes.includeConcierge ?? includeConcierge));
        setIsPaid(true);
      } else {
        setStatusCheckNote(
          "Hệ thống chưa nhận được giao dịch. Nếu bạn vừa chuyển khoản xong, vui lòng đợi thêm 10–30 giây rồi bấm kiểm tra lại.",
        );
      }
    } catch {
      setStatusCheckNote("Không thể kiểm tra trạng thái lúc này. Vui lòng thử lại hoặc nhắn Zalo hỗ trợ.");
    } finally {
      setIsCheckingStatus(false);
    }
  }, [currentOrderId, isCheckingStatus, includeConcierge]);

  // Cập nhật targetPlan khi prop hoặc currentPlan thay đổi
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      if (currentPlan === "pro") {
        setTargetPlan("vip");
      } else if (isSecondWedding) {
        setTargetPlan("pro");
      } else if (initialTargetPlan) {
        setTargetPlan(initialTargetPlan);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [currentPlan, initialTargetPlan, isSecondWedding]);

  // Ngăn cuộn trang & đóng khi nhấn Escape
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  // Tạo đơn hàng thanh toán payOS
  const fetchOrder = React.useCallback(
    async (planToOrder: "pro" | "vip", conciergeEnabled: boolean) => {
      const reqSeq = ++orderRequestSeqRef.current;
      setIsLoading(true);
      setError(null);
      setIsPaid(false);
      setOrder(null);

      try {
        const res = await createPayosOrder({
          weddingId,
          plan: planToOrder,
          includeConcierge: conciergeEnabled,
        });
        if (reqSeq !== orderRequestSeqRef.current) return;
        setOrder(res);
      } catch (err: unknown) {
        if (reqSeq !== orderRequestSeqRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể khởi tạo cổng thanh toán ngân hàng. Vui lòng thử lại.",
        );
      } finally {
        if (reqSeq === orderRequestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [weddingId],
  );

  // Tự động gọi payOS khi mở modal, đổi targetPlan hoặc bật/tắt Order Bump Làm hộ
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      if (!open) {
        orderRequestSeqRef.current += 1;
        setOrder(null);
        setError(null);
        setIsPaid(false);
        setStatusCheckNote(null);
        setIncludeConcierge(false);
        setPaidWithConcierge(false);
        return;
      }
      void fetchOrder(targetPlan, includeConcierge);
    }, 0);
    return () => window.clearTimeout(id);
  }, [open, targetPlan, includeConcierge, fetchOrder]);

  // Tạo ảnh VietQR PNG Data URL từ chuỗi EMVCo của payOS (hỗ trợ nhấn giữ & lưu/chia sẻ trên mobile)
  React.useEffect(() => {
    if (!order?.qrCode) {
      const clearId = window.setTimeout(() => {
        setQrDataUrl(null);
        setQrSaveNote(null);
      }, 0);
      return () => window.clearTimeout(clearId);
    }
    let cancelled = false;

    QRCode.toDataURL(order.qrCode, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 280,
      color: {
        dark: "#1F1D1A",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrSaveNote(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Lỗi khi tạo mã VietQR:", err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [order?.qrCode]);

  // Polling trạng thái đơn hàng mỗi 3 giây (giới hạn tối đa 100 lần ~ 5 phút, guard document.hidden)
  React.useEffect(() => {
    if (!order?.orderId || isPaid || !open) return;

    let pollCount = 0;
    const maxPolls = 100;

    const resetId = window.setTimeout(() => setPollTimedOut(false), 0);
    const intervalId = window.setInterval(async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      pollCount += 1;
      if (pollCount > maxPolls) {
        window.clearInterval(intervalId);
        setPollTimedOut(true);
        return;
      }
      try {
        const statusRes = await getOrder(order.orderId);
        if (statusRes.status === "paid") {
          window.clearInterval(intervalId);
          setPaidWithConcierge(Boolean(statusRes.includeConcierge ?? includeConcierge));
          setIsPaid(true);
        }
      } catch {
        // Bỏ qua lỗi mạng tức thời khi polling
      }
    }, 3000);

    return () => {
      window.clearTimeout(resetId);
      window.clearInterval(intervalId);
    };
  }, [order?.orderId, isPaid, open, includeConcierge]);

  if (!open) return null;

  const basePlanAmountVnd =
    currentPlan === "pro" && targetPlan === "vip"
      ? 240000
      : targetPlan === "vip"
        ? 399000
        : 159000;

  const handleCopy = async (
    text: string,
    setter: React.Dispatch<React.SetStateAction<boolean>>,
  ) => {
    const success = await copyTextToClipboard(text);
    if (success) {
      setter(true);
      window.setTimeout(() => setter(false), 2000);
    }
  };

  const handleSaveQrImage = async () => {
    if (!qrDataUrl || !order) return;
    const filename = `vietqr-inviwedd-${order.orderCode || "order"}.png`;
    const result = await saveQrDataUrlImage(qrDataUrl, filename);
    if (result === "shared") {
      setQrSaveNote("Đã mở hộp thoại lưu/chia sẻ ảnh QR.");
    } else if (result === "downloaded") {
      setQrSaveNote("Đã tải ảnh mã QR. Nếu không thấy trong thư viện, hãy nhấn giữ vào ảnh QR.");
    } else {
      setQrSaveNote("Hãy nhấn giữ trực tiếp vào ảnh QR ở trên rồi chọn “Lưu vào Ảnh”.");
    }
  };

  const handleFinishSuccess = () => {
    onSuccess();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1F1D1A]/65 md:backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#B89B72]/30 bg-[#FAF8F5] text-[#1F1D1A] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8E2D9] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#1F1D1A] sm:text-xl">
                Nâng cấp gói dịch vụ
              </h2>
              <p className="text-xs text-[#6B655E]">
                Thanh toán VietQR tự động · Kích hoạt tức thì 1–3s
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6B655E] transition-colors hover:bg-[#E8E2D9]/60 hover:text-[#1F1D1A]"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* Màn hình chúc mừng khi thanh toán thành công */}
          {isPaid ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2F6F4E]/15 text-[#2F6F4E]">
                <CheckCircle2 className="h-10 w-10 animate-bounce" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-bold text-[#1F1D1A]">
                Nâng cấp thành công!
              </h3>
              <p className="mt-2 max-w-md text-sm text-[#6B655E]">
                Chúc mừng bạn đã mở khoá toàn bộ tính năng của{" "}
                <strong className="text-[#7A1C24]">
                  {targetPlan === "vip" ? "Gói Pro" : "Gói Standard"}
                </strong>
                . Thiệp cưới của bạn đã được kích hoạt đặc quyền ngay lập tức.
              </p>
              {(paidWithConcierge || includeConcierge) && (
                <ConciergePaidNextStep
                  orderCodeLabel={order?.description || (order?.orderCode ? String(order.orderCode) : null)}
                />
              )}
              <button
                type="button"
                onClick={handleFinishSuccess}
                className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#7A1C24] px-6 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#5E141B]"
              >
                <span>Bắt đầu trải nghiệm ngay</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thông báo thiệp thứ 2 tặng miễn phí */}
              {currentPlan === "free" && isSecondWedding && (
                <div className="rounded-xl border border-[#C8AD7F]/60 bg-[#FAF3E3] p-3.5 text-xs text-[#1F1D1A]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7A1C24] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Thiệp thứ 2 · Tặng miễn phí gói Standard
                    </span>
                    <strong className="font-sans text-sm font-bold text-[#7A1C24]">0 đ</strong>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#57524C]">
                    Thiệp thứ 2 (Nhà Trai / Nhà Gái) đã được tặng miễn phí trong gói Standard. Hãy bấm nút kích hoạt ở thiệp chính hoặc chọn Gói Pro nếu muốn mở màn hình LED &amp; Check-in QR cho sảnh tiệc này.
                  </p>
                </div>
              )}

              {/* Lựa chọn gói nâng cấp */}
              {currentPlan === "free" && !isSecondWedding && (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#E8E2D9] bg-white p-1.5">
                  <button
                    type="button"
                    onClick={() => setTargetPlan("pro")}
                    className={cn(
                      "flex flex-col items-center rounded-lg py-2.5 px-2 transition-all",
                      targetPlan === "pro"
                        ? "border border-[#7A1C24]/30 bg-[#FAF8F5] text-[#7A1C24] shadow-xs"
                        : "text-[#6B655E] hover:text-[#1F1D1A]",
                    )}
                  >
                    <div className="flex items-center gap-1 font-semibold text-sm">
                      <Zap className="h-4 w-4" />
                      <span>Gói Standard</span>
                    </div>
                    <span className="text-xs font-bold font-sans text-[#7A1C24]">
                      159.000 đ
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetPlan("vip")}
                    className={cn(
                      "flex flex-col items-center rounded-lg py-2.5 px-2 transition-all",
                      targetPlan === "vip"
                        ? "border border-[#D8B15B]/70 bg-[#141210] text-[#D8B15B] shadow-xs"
                        : "text-[#6B655E] hover:text-[#1F1D1A]",
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-sm">
                      <Crown className="h-4 w-4" />
                      <span>Gói Pro</span>
                    </div>
                    <span
                      className={cn(
                        "text-xs font-bold font-sans",
                        targetPlan === "vip" ? "text-[#D8B15B]" : "text-[#8A6518]",
                      )}
                    >
                      399.000 đ
                    </span>
                  </button>
                </div>
              )}

              {/* Thông tin chênh lệch nếu nâng cấp từ Standard lên Pro */}
              {currentPlan === "pro" && (
                <div className="rounded-xl border border-[#B89B72]/40 bg-[#F4EFEA] p-3 text-xs text-[#1F1D1A]">
                  <p className="font-semibold text-[#7A1C24]">
                    Nâng cấp từ Standard lên Pro
                  </p>
                  <p className="mt-0.5 text-[#6B655E]">
                    Chỉ cần thanh toán phần chênh lệch:{" "}
                    <strong className="font-sans font-bold text-[#7A1C24]">
                      240.000 đ
                    </strong>{" "}
                    (399k - 159k đã đóng).
                  </p>
                </div>
              )}

              {/* Danh sách đặc quyền */}
              <div className="rounded-xl border border-[#E8E2D9] bg-white p-3.5 text-xs">
                <p className="font-semibold text-[#1F1D1A]">
                  Đặc quyền nổi bật của {targetPlan === "vip" ? "Gói Pro" : "Gói Standard"}:
                </p>
                <ul className="mt-2 space-y-1.5 text-[#6B655E]">
                  {targetPlan === "pro" ? (
                    <>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span className="font-medium text-[#1F1D1A]">
                          Tặng sẵn thiệp thứ 2 miễn phí (Nhà Trai / Nhà Gái)
                        </span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Không giới hạn số lượng khách mời &amp; lượt xem</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Mở đường link thiệp chung chia sẻ trên MXH</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>50 ảnh album cưới HD &amp; 2 ảnh VietQR mừng cưới</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Xuất danh sách khách &amp; lời chúc ra Excel</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Toàn bộ đặc quyền không giới hạn của Gói Standard</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Chiếu ảnh khách chụp trực tiếp lên màn hình LED sảnh tiệc</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>Xếp bàn tiệc &amp; Check-in đón khách bằng mã QR</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E] shrink-0" />
                        <span>100 ảnh album cưới HD &amp; Lưu trữ kỷ niệm 3 năm</span>
                      </li>
                    </>
                  )}
                </ul>
              </div>

              {/* Order Bump (+149.000đ Hỗ trợ làm hộ) */}
              <ConciergeOrderBumpCard
                checked={includeConcierge}
                disabled={isLoading}
                baseAmountVnd={basePlanAmountVnd}
                onToggle={(next) => setIncludeConcierge(next)}
              />

              {/* Phần quét mã QR payOS */}
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#7A1C24]" />
                  <p className="mt-3 text-xs text-[#6B655E]">
                    Đang kết nối cổng thanh toán ngân hàng...
                  </p>
                </div>
              ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-xs text-red-700">
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => fetchOrder(targetPlan, includeConcierge)}
                    className="mt-3 inline-flex h-8 items-center justify-center rounded-lg bg-red-600 px-3 font-medium text-white hover:bg-red-700"
                  >
                    Thử lại
                  </button>
                </div>
              ) : order ? (
                <div className="space-y-4">
                  {/* Mã QR */}
                  <div className="flex flex-col items-center rounded-xl border border-[#E8E2D9] bg-white p-4">
                    <p className="text-xs font-semibold text-[#1F1D1A]">
                      Quét mã VietQR bằng bất kỳ App ngân hàng nào
                    </p>
                    <div className="mt-3 rounded-lg border border-[#E8E2D9] p-2 bg-white shadow-xs">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`Mã VietQR cho đơn ${order.orderCode}`}
                          width={250}
                          height={250}
                          className="mx-auto block aspect-square w-[230px] max-w-full rounded sm:w-[250px]"
                        />
                      ) : (
                        <div className="flex h-[230px] w-[230px] items-center justify-center sm:h-[250px] sm:w-[250px]">
                          <Loader2 className="h-5 w-5 animate-spin text-[#6B655E]" />
                        </div>
                      )}
                    </div>
                    {qrDataUrl && (
                      <button
                        type="button"
                        onClick={handleSaveQrImage}
                        className="mt-2.5 inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-4 py-1.5 text-xs font-semibold text-[#1F1D1A] transition hover:border-[#7A1C24] hover:text-[#7A1C24]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lưu ảnh mã QR</span>
                      </button>
                    )}
                    {qrSaveNote ? (
                      <p className="mt-1.5 text-center text-[11px] font-medium text-[#7A1C24]">
                        {qrSaveNote}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-center text-[11px] text-[#6B655E]">
                        Trên điện thoại: bấm <strong>Lưu ảnh mã QR</strong> hoặc nhấn giữ ảnh QR để lưu vào thư viện.
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#2F6F4E]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>Hệ thống tự động kích hoạt sau khi chuyển 1–3 giây</span>
                    </div>
                  </div>

                  {/* Thông tin chuyển khoản sao chép 1 chạm */}
                  <div className="divide-y divide-[#E8E2D9] rounded-xl border border-[#E8E2D9] bg-white text-xs">
                    <div className="flex items-center justify-between p-3">
                      <span className="text-[#6B655E]">Ngân hàng:</span>
                      <span className="font-semibold text-[#1F1D1A]">
                        {resolveVietnamBankName(order.bin)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3">
                      <span className="text-[#6B655E]">Số tài khoản:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#1F1D1A]">
                          {order.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(order.accountNumber, setCopiedAccount)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E8E2D9] px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:bg-[#FAF8F5]"
                        >
                          {copiedAccount ? (
                            <Check className="h-3.5 w-3.5 text-[#2F6F4E]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedAccount ? "Đã chép" : "Chép"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3">
                      <span className="text-[#6B655E]">Chủ tài khoản:</span>
                      <span className="font-semibold text-[#1F1D1A]">
                        {order.accountName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3">
                      <span className="text-[#6B655E]">Số tiền:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-bold text-[#7A1C24]">
                          {formatVnd(order.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(String(order.amount), setCopiedAmount)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E8E2D9] px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:bg-[#FAF8F5]"
                        >
                          {copiedAmount ? (
                            <Check className="h-3.5 w-3.5 text-[#2F6F4E]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedAmount ? "Đã chép" : "Chép"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3">
                      <span className="text-[#6B655E]">Nội dung CK:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#7A1C24]">
                          {order.description}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(order.description, setCopiedContent)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E8E2D9] px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:bg-[#FAF8F5]"
                        >
                          {copiedContent ? (
                            <Check className="h-3.5 w-3.5 text-[#2F6F4E]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedContent ? "Đã chép" : "Chép"}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {pollTimedOut && (
                    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                      <p>
                        Hết thời gian tự động kiểm tra (5 phút). Nếu bạn đã chuyển khoản cho mã đơn{" "}
                        <strong>{order.description}</strong>, vui lòng bấm kiểm tra lại hoặc nhắn{" "}
                        <a
                          href={ZALO_SUPPORT_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold underline"
                        >
                          Zalo hỗ trợ ({SITE_CONFIG.contactPhone})
                        </a>{" "}
                        để được kích hoạt ngay.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleManualCheckStatus}
                          disabled={isCheckingStatus}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
                        >
                          {isCheckingStatus && <Loader2 className="h-3 w-3 animate-spin" />}
                          <span>{isCheckingStatus ? "Đang kiểm tra..." : "Kiểm tra lại trạng thái"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              order.description || String(order.orderCode || order.orderId),
                              setCopiedContent,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-amber-900 transition hover:bg-white"
                        >
                          {copiedContent ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          <span>{copiedContent ? "Đã sao chép mã đơn" : "Sao chép mã đơn gửi Zalo"}</span>
                        </button>
                      </div>
                      {statusCheckNote && (
                        <p className="text-[11px] text-amber-800">{statusCheckNote}</p>
                      )}
                    </div>
                  )}

                  {/* Hỗ trợ thẻ quốc tế qua Zalo */}
                  <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#4A453E]">
                    <span>Đang ở nước ngoài hoặc dùng thẻ </span>
                    <strong className="font-semibold text-[#1F1D1A]">
                      Visa / Mastercard / PayPal
                    </strong>
                    <span>? </span>
                    <a
                      href={ZALO_SUPPORT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#7A1C24] underline underline-offset-2 hover:text-[#5E141B]"
                    >
                      Nhắn Zalo để thanh toán &amp; mở khóa trong 5 phút
                    </a>
                    .
                  </div>

                  {/* Link mở trang thanh toán payOS dự phòng */}
                  {order.checkoutUrl && (
                    <div className="text-center pt-1">
                      <a
                        href={order.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A1C24] transition hover:underline"
                      >
                        <span>Mở cổng thanh toán ngân hàng bảo mật</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D9] bg-white px-5 py-3 text-xs text-[#6B655E]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href={ZALO_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[#7A1C24] hover:underline"
            >
              Cần hỗ trợ? Zalo: {SITE_CONFIG.contactPhone}
            </a>
            <span aria-hidden="true" className="text-[#D9D1C5]">·</span>
            <a
              href="/chinh-sach/doi-tra-hoan-tien"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[#7A1C24] hover:underline"
            >
              Chính sách hoàn tiền
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8E2D9] px-3.5 py-1.5 font-medium text-[#1F1D1A] transition hover:bg-[#FAF8F5]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
