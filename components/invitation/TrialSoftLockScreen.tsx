import Link from "next/link";
import { Heart, Sparkles } from "lucide-react";

export interface TrialSoftLockScreenProps {
  reason: "views" | "time" | "second_pending";
  groomName: string;
  brideName: string;
}

/**
 * Màn hình khóa mềm (tuyệt đối KHÔNG xóa dữ liệu) với thông điệp tích cực,
 * lịch sự cho khách mời và CTA mở khóa nhanh dành cho cô dâu / chú rể.
 */
export function TrialSoftLockScreen({
  reason,
  groomName,
  brideName,
}: TrialSoftLockScreenProps) {
  const coupleDisplay = `${groomName.trim() || "Chú rể"} & ${brideName.trim() || "Cô dâu"}`;
  const isViewsLimit = reason === "views";
  const isSecondPending = reason === "second_pending";

  const title = isViewsLimit
    ? `Thiệp cưới của ${coupleDisplay} đang được rất nhiều người thân yêu ghé thăm!`
    : isSecondPending
      ? `Thiệp cưới của ${coupleDisplay} đang chờ hoàn thiện kích hoạt`
      : `Thiệp cưới của ${coupleDisplay} đang tạm nghỉ để hoàn thiện bản chính thức`;

  const description = isViewsLimit
    ? "Bản xem trước của thiệp vừa chạm mốc 50 lượt ghé xem đầu tiên. Cô dâu & chú rể sẽ mở rộng không giới hạn trong giây lát để tiếp tục đón chào bạn."
    : isSecondPending
      ? "Thiệp phụ Nhà Trai / Nhà Gái đang chờ cô dâu & chú rể kích hoạt từ thiệp chính. Toàn bộ nội dung và ảnh cưới vẫn được lưu giữ nguyên vẹn."
      : "Thời gian trải nghiệm 5 ngày của bản xem trước vừa khép lại. Toàn bộ ảnh đẹp và lời chúc vẫn được lưu giữ nguyên vẹn — cô dâu & chú rể có thể kích hoạt bản chính thức bất cứ lúc nào.";

  const ownerActionLabel = isViewsLimit
    ? "Mở khóa không giới hạn chỉ trong 30 giây →"
    : isSecondPending
      ? "Vào Dashboard kích hoạt thiệp thứ 2 miễn phí →"
      : "Mở khóa bản chính thức ngay →";

  return (
    <main className="flex min-h-screen-dvh items-center justify-center bg-[#FAF8F5] px-4 py-10 text-center text-[#1F1D1A]">
      <div className="w-full max-w-md rounded-3xl border border-[#E8E2D9] bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C8AD7F]/50 bg-[#FAF3E3] text-[#7A1C24]">
          {isViewsLimit ? (
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Heart className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#8A6838] uppercase">
          Thiệp cưới trực tuyến
        </p>

        <h1 className="mt-2.5 font-serif text-xl font-semibold leading-snug text-[#1F1D1A] sm:text-2xl">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#6B655E]">
          {description}
        </p>

        <div className="mt-6 border-t border-[#E8E2D9] pt-4 text-xs text-[#6B655E]">
          <span>Bạn là cô dâu / chú rể? </span>
          <Link
            href="/dashboard"
            className="font-semibold text-[#7A1C24] underline underline-offset-4 hover:text-[#5E141B]"
          >
            {ownerActionLabel}
          </Link>
        </div>
      </div>
    </main>
  );
}
