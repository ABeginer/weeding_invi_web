import { MessageCircle } from "lucide-react";
import { SITE_CONFIG, ZALO_SUPPORT_URL } from "@/config/site";

export function FloatingZaloButton() {
  return (
    <a
      href={ZALO_SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Nhắn Zalo tư vấn (${SITE_CONFIG.contactPhone})`}
      className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E8E2D9] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1F1D1A] shadow-lg transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B89B72] hover:bg-[#FAF8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24] focus-visible:ring-offset-2 sm:right-6 sm:bottom-6 sm:px-4"
    >
      <MessageCircle className="h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
      <span className="hidden sm:inline">Tư vấn Zalo</span>
      <span className="sm:hidden">Zalo</span>
    </a>
  );
}
