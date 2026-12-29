import * as React from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Inviwedd là gì?",
    answer:
      "Inviwedd là nền tảng tạo thiệp cưới online và thiệp cưới điện tử chuẩn lễ nghĩa Việt Nam. Bạn có thể tạo thiệp trong 5 phút, cá nhân hóa tên và xưng hô từng khách gửi qua Zalo, theo dõi xác nhận tham dự (RSVP), tích hợp mừng cưới VietQR, check-in mã QR theo bàn tiệc và chiếu ảnh khách chụp lên màn hình LED sảnh tiệc.",
  },
  {
    question: "Inviwedd giá bao nhiêu? Gói Miễn phí, Standard và Pro khác nhau thế nào?",
    answer:
      "Inviwedd có 3 gói thanh toán một lần: Gói Miễn phí (0đ) tối đa 20 khách mời và 2 buổi lễ; Gói Standard (159.000đ, giá gốc 199.000đ) không giới hạn khách, tặng sẵn 2 thiệp riêng cho Nhà Trai & Nhà Gái, mở toàn bộ mẫu thiệp, tải nhạc MP3 riêng, 50 ảnh cưới HD, Album QR 30 ảnh, xuất Video 9:16 và lưu trữ 2 năm; Gói Pro (399.000đ, giá gốc 499.000đ) thêm vé mời số bàn & check-in QR, trình chiếu ảnh khách lên màn hình LED trực tiếp, mã PIN lễ tân, Album QR 300 ảnh và lưu trữ 3 năm.",
  },
  {
    question: "Một gói Standard 159.000đ có tạo được 2 thiệp riêng cho Nhà Trai và Nhà Gái không?",
    answer:
      "Có. Khi nâng cấp gói Standard (159.000đ) hoặc Pro (399.000đ), bạn được tặng miễn phí ngay thiệp thứ 2 để tách riêng Lễ Thành Hôn (Nhà Trai) và Lễ Vu Quy (Nhà Gái) với giờ tiệc, địa điểm và thứ tự phụ huynh độc lập, đồng thời dùng chung toàn bộ ảnh cưới đã tải lên.",
  },
  {
    question: "Inviwedd khác gì in thiệp giấy hoặc tự thiết kế bằng Canva?",
    answer:
      "Khác với ảnh tĩnh từ Canva hay thiệp giấy không sửa được sau khi in, thiệp Inviwedd tự động đổi xưng hô theo vai vế cho từng link gửi Zalo, cho phép cập nhật giờ/địa điểm tức thì, tích hợp bản đồ Google Maps, thu thập phản hồi RSVP, xuất Excel danh sách khách và hỗ trợ check-in QR tại sảnh tiệc. Bạn vẫn nên kết hợp 30%–40% thiệp giấy cho ông bà, họ hàng lớn tuổi và dùng thiệp online cho 60%–70% bạn bè, đồng nghiệp ở xa.",
  },
  {
    question: "Dữ liệu được lưu bao lâu?",
    answer:
      "Gói Miễn phí lưu 6 tháng, gói Standard lưu 2 năm và gói Pro lưu 3 năm. Bạn có thể nâng cấp bất cứ lúc nào để giữ thiệp lâu hơn.",
  },
  {
    question: "Thiệp có giới hạn lượt xem không?",
    answer:
      "Gói Miễn phí hỗ trợ tối đa 30 lượt xem cho mỗi link cá nhân (tối đa 20 khách). Gói Standard và Pro mở không giới hạn lượt xem và có thêm link công khai để gửi nhóm Zalo/Facebook.",
  },
  {
    question: "Thanh toán như thế nào?",
    answer:
      "Chuyển khoản ngân hàng qua mã VietQR tự động, hệ thống kích hoạt gói ngay sau 1–3 giây khi nhận được giao dịch.",
  },
  {
    question: "Khách có cần tài khoản để xem thiệp không?",
    answer:
      "Không cần. Khách chỉ cần chạm vào đường link gửi qua Zalo hoặc Messenger để mở thiệp ngay trên điện thoại.",
  },
  {
    question: "Tôi có thể nhập danh sách khách hàng loạt không?",
    answer:
      "Có, dán từ Excel hoặc Google Sheets, tối đa 500 khách mỗi lần nhập.",
  },
  {
    question: "Có xuất được danh sách khách ra Excel không?",
    answer:
      "Có. Gói Standard và Pro hỗ trợ xuất danh sách khách ra file mở trực tiếp bằng Excel trên máy tính, hiển thị chuẩn tiếng Việt không lỗi font.",
  },
  {
    question: "Có sửa được thiệp hoặc đổi ngày cưới sau khi đã gửi link không?",
    answer:
      "Có. Bạn có thể chỉnh sửa thông tin, đổi ngày giờ, địa điểm hoặc đổi mẫu thiệp không giới hạn; toàn bộ đường link đã gửi cho khách qua Zalo sẽ tự động cập nhật ngay lập tức mà không cần gửi lại.",
  },
  {
    question: "Hết thời hạn lưu trữ thì thiệp và dữ liệu có bị mất không?",
    answer:
      "Trước khi hết hạn lưu trữ (6 tháng với gói Miễn phí, 2 năm với gói Standard và 3 năm với gói Pro), bạn có thể xuất toàn bộ danh sách khách mời ra file Excel, tải trọn bộ ảnh kỷ niệm về máy hoặc nâng cấp/gia hạn để tiếp tục lưu giữ thiệp lâu dài.",
  },
  {
    question: "Dùng thử gói Miễn phí (20 khách) rồi nâng cấp có phải tạo lại thiệp không?",
    answer:
      "Không. Toàn bộ nội dung thiệp, danh sách khách đã nhập, phản hồi tham dự và các đường link đã gửi đều được giữ nguyên 100% khi bạn nâng cấp lên Standard hoặc Pro.",
  },
];

export function LandingFaq() {
  return (
    <section
      id="faq"
      className="scroll-mt-14 border-b border-[#E8E2D9] bg-[#FAF8F5] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E8E2D9] bg-white/80 px-4 py-1.5 shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B89B72]" aria-hidden="true" />
            <span className="text-[12px] font-medium tracking-wide text-[#7A1C24] sm:text-[13px]">
              Hỏi đáp phổ biến
            </span>
          </div>

          <h2 className="mt-4 font-serif text-3xl font-normal tracking-tight text-[#1F1D1A] sm:text-4xl lg:text-5xl">
            Câu hỏi <span className="italic text-[#7A1C24]">thường gặp</span>
          </h2>
        </div>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group overflow-hidden rounded-2xl border border-[#E8E2D9] bg-white shadow-2xs transition-colors hover:border-[#B89B72]/70"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-left font-serif text-base font-medium text-[#1F1D1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24] sm:p-5 sm:text-lg [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E8E2D9] bg-[#FAF8F5] text-[#7A1C24]">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{item.question}</span>
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[#6B655E] transition-transform duration-200 group-open:rotate-180 group-open:text-[#7A1C24] motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>

              <div className="border-t border-[#E8E2D9]/70 px-4 pt-3.5 pb-4 sm:px-5 sm:pb-5">
                <p className="text-sm leading-relaxed text-[#6B655E]">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
