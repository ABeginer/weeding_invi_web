import type { CollectionTemplate } from "@/components/templates/types";
import type { TemplateCategory } from "@/templates/types";

export interface TemplateCategoryPageMeta {
  slug: string;
  title: string;
  shortLabel: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  intro: string;
  guideHeading: string;
  guideParagraphs: readonly string[];
  faqs: readonly { question: string; answer: string }[];
  match: {
    categories?: readonly TemplateCategory[];
    keyword?: string;
    initialCategory?: TemplateCategory;
    initialQuery?: string;
  };
}

export const TEMPLATE_CATEGORY_PAGES: readonly TemplateCategoryPageMeta[] = [
  {
    slug: "vu-quy",
    title: "Mẫu thiệp cưới Lễ Vu Quy (Nhà Gái)",
    shortLabel: "Lễ Vu Quy",
    seoTitle: "Mẫu thiệp cưới online Lễ Vu Quy đẹp, chuẩn lễ nghĩa nhà gái",
    seoDescription:
      "Tổng hợp mẫu thiệp cưới online Lễ Vu Quy cho nhà gái: đặt đúng thứ tự song thân nhà gái trước, tích hợp RSVP, mừng cưới VietQR và chỉ đường Google Maps.",
    eyebrow: "BỘ SƯU TẬP NHÀ GÁI",
    intro:
      "Thiết kế dành riêng cho Lễ Vu Quy tại tư gia nhà gái và tiệc báo hỷ. Dễ dàng đặt tên cha mẹ cô dâu đứng trước, tự đổi xưng hô gửi Zalo đúng vai vế và tách riêng giờ đón dâu.",
    guideHeading: "Lưu ý khi chọn mẫu thiệp cưới online cho Lễ Vu Quy",
    guideParagraphs: [
      "Trên thiệp Lễ Vu Quy, bên phát thiệp là gia đình nhà gái nên tên song thân cô dâu luôn đặt ở cột bên trái (hoặc dòng trên cùng nếu xếp dọc) và tên cô dâu xuất hiện trước tên chú rể. Khi dùng Inviwedd, bạn chỉ cần chọn chế độ Nhà gái trước (Lễ Vu Quy) trong Dashboard mà không phải dàn trang thủ công.",
      "Với gói Standard (159.000đ), bạn được tặng kèm miễn phí thiệp thứ 2 để tách riêng bản Lễ Thành Hôn cho nhà trai — dùng chung bộ ảnh cưới đã tải lên nhưng riêng giờ lễ, địa điểm và danh sách khách mời.",
    ],
    faqs: [
      {
        question: "Thiệp cưới Lễ Vu Quy có cần tách riêng với Lễ Thành Hôn không?",
        answer:
          "Nên tách riêng nếu hai gia đình tổ chức khác ngày, khác địa điểm hoặc muốn giữ đúng thứ tự nhà gái trước trên thiệp mời khách của nhà gái. Gói Standard trên Inviwedd tặng sẵn 2 thiệp riêng trong cùng một lần thanh toán 159.000đ.",
      },
      {
        question: "Có thể gửi thiệp Vu Quy online kèm bản đồ chỉ đường về tư gia nhà gái không?",
        answer:
          "Có. Mỗi buổi lễ (Lễ Gia Tiên, Lễ Vu Quy, Tiệc Cưới) đều gắn riêng một địa chỉ và link Google Maps để khách chỉ cần chạm một lần là mở đúng tọa độ.",
      },
    ],
    match: {
      keyword: "vu quy",
      initialQuery: "Vu Quy",
    },
  },
  {
    slug: "thanh-hon",
    title: "Mẫu thiệp cưới Lễ Thành Hôn & Tân Hôn (Nhà Trai)",
    shortLabel: "Lễ Thành Hôn",
    seoTitle: "Mẫu thiệp cưới online Lễ Thành Hôn & Tân Hôn chuẩn nhà trai",
    seoDescription:
      "Bộ sưu tập mẫu thiệp cưới online Lễ Thành Hôn và Tân Hôn cho nhà trai: chuẩn thứ tự song thân nhà trai trước, ghi rõ thứ bậc Trưởng Nam/Thứ Nam và thu RSVP qua Zalo.",
    eyebrow: "BỘ SƯU TẬP NHÀ TRAI",
    intro:
      "Chuẩn mực nghi lễ nhà trai với thứ tự song thân chú rể đứng trước, hỗ trợ hiển thị cả Lễ Thành Hôn lẫn Lễ Tân Hôn, kèm lịch âm dương tự động và xác nhận tham dự trực tuyến.",
    guideHeading: "Khác biệt giữa thiệp Lễ Thành Hôn và Lễ Tân Hôn",
    guideParagraphs: [
      "Tại miền Bắc và miền Trung, gia đình nhà trai thường dùng cụm Lễ Thành Hôn cho ngày đón dâu và tiệc chiêu đãi tại nhà trai. Tại miền Nam, nhiều gia đình phân biệt rõ Lễ Tân Hôn (lễ tại tư gia nhà trai) và Lễ Thành Hôn (tiệc chung hai họ).",
      "Mọi mẫu thiệp trên Inviwedd đều cho phép chỉnh linh hoạt tiêu đề buổi lễ, thứ bậc con cái (Trưởng Nam, Thứ Nam, Quý Nam) và đổi thứ tự hiển thị hai họ chỉ trong vài giây.",
    ],
    faqs: [
      {
        question: "Đổi tiêu đề từ Lễ Vu Quy sang Lễ Thành Hôn trên thiệp online như thế nào?",
        answer:
          "Trong trang quản trị thiệp, bạn chỉ cần bật ưu tiên Nhà trai trước và nhập tên buổi lễ là Lễ Thành Hôn hoặc Lễ Tân Hôn; toàn bộ link đã gửi cho khách sẽ cập nhật tự động.",
      },
      {
        question: "Có thể ghi rõ giờ đón dâu tại nhà gái và giờ khai tiệc tại nhà trai trên cùng một thiệp không?",
        answer:
          "Có. Gói Miễn phí hỗ trợ tối đa 2 buổi lễ, gói Standard hỗ trợ 10 buổi lễ và gói Pro hỗ trợ 20 buổi lễ, mỗi buổi lễ đều có mốc giờ, ngày âm lịch và địa điểm riêng.",
      },
    ],
    match: {
      keyword: "thành hôn",
      initialQuery: "Thành Hôn",
    },
  },
  {
    slug: "bao-hy",
    title: "Mẫu thiệp cưới Tiệc Báo Hỷ hiện đại",
    shortLabel: "Lễ Báo Hỷ",
    seoTitle: "Mẫu thiệp cưới online Tiệc Báo Hỷ hiện đại, tối giản",
    seoDescription:
      "Tổng hợp mẫu thiệp cưới online Tiệc Báo Hỷ gọn gàng, trẻ trung dành cho tiệc bạn bè và đồng nghiệp. Cá nhân hóa tên khách gửi Zalo, kèm RSVP và bản đồ nhà hàng.",
    eyebrow: "TIỆC BÁO HỶ BẠN BÈ",
    intro:
      "Phong cách tinh gọn, trẻ trung dành riêng cho Tiệc Báo Hỷ tại thành phố, tiệc thân mật sau lễ cưới ở quê hoặc tiệc dành cho hội bạn bè và đồng nghiệp.",
    guideHeading: "Khi nào nên dùng thuần thiệp cưới online cho Tiệc Báo Hỷ?",
    guideParagraphs: [
      "Tiệc Báo Hỷ thường quy tụ bạn bè trẻ, đồng nghiệp ở thành phố hoặc khách mời sống xa nhau, ít cần nghi thức trao thiệp tay như tiệc gia đình tại quê. Sử dụng 100% thiệp online giúp bạn hoàn thành việc gửi mời trong một buổi tối, có sẵn bản đồ chỉ đường và thống kê nhanh số người tham dự.",
      "Bạn có thể bắt đầu miễn phí cho 20 khách mời đầu tiên hoặc chọn gói Standard 159.000đ để mở không giới hạn khách, nhạc nền riêng và xuất file Excel danh sách bàn tiệc.",
    ],
    faqs: [
      {
        question: "Tiệc Báo Hỷ có cần ghi đầy đủ tên bố mẹ hai bên không?",
        answer:
          "Không bắt buộc. Nếu tổ chức tiệc riêng cho bạn bè, bạn có thể để cô dâu chú rể trực tiếp đứng tên mời trên thiệp Báo Hỷ để văn phong gần gũi hơn.",
      },
      {
        question: "Khách nhận link Báo Hỷ qua Zalo có cần cài ứng dụng không?",
        answer:
          "Không cần. Khách chỉ cần chạm vào đường link là mở thiệp trực tiếp trên trình duyệt điện thoại, nghe nhạc nền, xem ảnh cưới và xác nhận tham dự ngay.",
      },
    ],
    match: {
      keyword: "báo hỷ",
      initialQuery: "Báo Hỷ",
    },
  },
  {
    slug: "truyen-thong",
    title: "Mẫu thiệp cưới truyền thống đỏ son & Song Hỷ",
    shortLabel: "Truyền thống",
    seoTitle: "Mẫu thiệp cưới online truyền thống đỏ son, Song Hỷ, Long Phụng",
    seoDescription:
      "Bộ sưu tập mẫu thiệp cưới online truyền thống Việt Nam tông đỏ son, vàng kim, họa tiết Song Hỷ và Long Phụng. Giữ trọn nét trang trọng cho lễ gia tiên hai họ.",
    eyebrow: "PHONG CÁCH TRUYỀN THỐNG",
    intro:
      "Sắc đỏ son, vàng kim cùng biểu tượng Song Hỷ và Long Phụng mang đậm dấu ấn hỷ sự Việt Nam, hài hòa giữa vẻ trang trọng trước người lớn tuổi và sự tiện lợi khi gửi qua Zalo.",
    guideHeading: "Vì sao phong cách đỏ truyền thống vẫn được ưa chuộng?",
    guideParagraphs: [
      "Tông màu đỏ son kết hợp chữ vàng kim biểu trưng cho may mắn, sung túc và sự viên mãn trong văn hóa cưới hỏi Á Đông. Những mẫu thiệp truyền thống đặc biệt phù hợp với Lễ Gia Tiên, Lễ Đính Hôn, Lễ Vu Quy và Lễ Thành Hôn có sự tham dự đông đảo của họ hàng hai bên.",
      "Tất cả mẫu truyền thống trên Inviwedd đều được thiết kế tối ưu cho màn hình điện thoại (kiểm thử kỹ trên iPhone Safari & Messenger), giữ hiệu ứng mở phong bì mượt mà mà vẫn tải nhanh trên mạng 4G.",
    ],
    faqs: [
      {
        question: "Mẫu thiệp cưới truyền thống có phù hợp khi gửi cho cả người lớn tuổi và bạn trẻ không?",
        answer:
          "Có. Bố cục rõ ràng, chữ dễ đọc và biểu tượng Song Hỷ quen thuộc giúp người lớn tuổi dễ xem ngày giờ âm dương, trong khi bạn trẻ vẫn có thể bấm chỉ đường Google Maps và xác nhận tham dự nhanh.",
      },
    ],
    match: {
      categories: ["traditional", "hongkong"],
      initialCategory: "traditional",
    },
  },
  {
    slug: "toi-gian",
    title: "Mẫu thiệp cưới tối giản & K-Minimalist Hàn Quốc",
    shortLabel: "Tối giản",
    seoTitle: "Mẫu thiệp cưới online tối giản phong cách Hàn Quốc (K-Minimalist)",
    seoDescription:
      "Khám phá bộ sưu tập mẫu thiệp cưới online tối giản, K-Minimalist Hàn Quốc và tinh giản typography: tông kem, trắng ngà, xanh ô liu thanh lịch, tôn vinh ảnh cưới.",
    eyebrow: "PHONG CÁCH TỐI GIẢN",
    intro:
      "Bố cục thoáng đãng, bảng màu trung tính kem – trắng ngà – nâu gỗ – xanh ô liu và đường nét chữ thanh thoát giúp album ảnh cưới của hai bạn trở thành tâm điểm.",
    guideHeading: "Bí quyết chọn ảnh cưới hợp với mẫu thiệp tối giản",
    guideParagraphs: [
      "Phong cách K-Minimalist và tối giản Hàn Quốc đẹp nhất khi kết hợp với ảnh studio phông trơn, ảnh ngoại cảnh ánh sáng tự nhiên hoặc bộ ảnh tông màu ấm áp nhẹ nhàng. Tránh chọn ảnh quá nhiều chi tiết chói để giữ tổng thể tinh tế.",
      "Bạn có thể xem trước từng mẫu trực tiếp trên khung điện thoại và thử thay bộ ảnh riêng trước khi quyết định nâng cấp gói.",
    ],
    faqs: [
      {
        question: "Trong bộ sưu tập tối giản có mẫu miễn phí không?",
        answer:
          "Có. Nhiều mẫu tối giản như Vườn Ô Liu, Nâu Tối Giản hay Bạch Lan Lụa Ngà đều thuộc gói Miễn phí để bạn trải nghiệm ngay cho 20 khách mời đầu tiên.",
      },
    ],
    match: {
      categories: ["minimal", "k-minimalist", "minimal-typo"],
      initialCategory: "minimal",
    },
  },
  {
    slug: "cong-giao",
    title: "Mẫu thiệp cưới Công Giáo (Thánh Lễ Hôn Phối)",
    shortLabel: "Công Giáo",
    seoTitle: "Mẫu thiệp cưới online Công Giáo chuẩn Thánh Lễ Hôn Phối",
    seoDescription:
      "Tổng hợp mẫu thiệp cưới online Công Giáo trang nghiêm cho Thánh Lễ Hôn Phối tại nhà thờ: thiết kế thanh khiết, có lịch giờ lễ nhà thờ riêng và chỉ đường Google Maps.",
    eyebrow: "THÁNH LỄ HÔN PHỐI",
    intro:
      "Vẻ đẹp trang nghiêm, thanh khiết lấy cảm hứng từ ánh sáng thánh đường và hoa huệ trắng — tối ưu cho các cặp đôi tổ chức Thánh Lễ Hôn Phối tại nhà thờ và tiệc chiêu đãi.",
    guideHeading: "Thông tin cần có trên thiệp cưới Công Giáo",
    guideParagraphs: [
      "Khác với tiệc thông thường, thiệp cưới Công Giáo thường tách rõ hai mốc: giờ cử hành Thánh Lễ Hôn Phối tại nhà thờ (kèm tên Giáo xứ và địa chỉ cụ thể) và giờ đón khách dự tiệc chiêu đãi tại nhà hàng.",
      "Trên Inviwedd, bạn có thể tạo riêng từng buổi lễ cho Thánh Lễ nhà thờ và Tiệc cưới, chọn danh sách khách mời phù hợp cho từng buổi và gắn bản đồ Google Maps riêng cho mỗi địa điểm.",
    ],
    faqs: [
      {
        question: "Có thể tách riêng danh sách khách dự Thánh Lễ nhà thờ và khách dự tiệc nhà hàng không?",
        answer:
          "Có. Hệ thống cho phép phân quyền từng vị khách theo từng buổi lễ cụ thể, giúp lời mời gửi qua Zalo hiển thị đúng lịch trình mà mỗi vị khách cần tham dự.",
      },
    ],
    match: {
      categories: ["catholic"],
      initialCategory: "catholic",
    },
  },
];

export function getTemplateCategoryPage(
  slug: string,
): TemplateCategoryPageMeta | undefined {
  return TEMPLATE_CATEGORY_PAGES.find((item) => item.slug === slug);
}

export function filterTemplatesForCategoryPage(
  templates: CollectionTemplate[],
  meta: TemplateCategoryPageMeta,
): CollectionTemplate[] {
  if (meta.match.categories && meta.match.categories.length > 0) {
    const allowed = new Set<string>(meta.match.categories);
    const matched = templates.filter((t) => t.category && allowed.has(t.category));
    return matched.length > 0 ? matched : templates;
  }
  if (meta.match.keyword) {
    const kw = meta.match.keyword.toLowerCase();
    const matched = templates.filter((t) => {
      const hay = [
        t.name,
        t.subtitle,
        t.description,
        t.ritualLabel ?? "",
        ...(t.styleTags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(kw);
    });
    // Với các nghi lễ dùng chung được mọi mẫu (Vu Quy / Thành Hôn / Báo Hỷ), ưu tiên mẫu khớp từ khóa trước rồi bổ sung danh sách công khai.
    return matched.length >= 6 ? matched : templates;
  }
  return templates;
}
