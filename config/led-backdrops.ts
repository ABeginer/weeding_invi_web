export interface LedBackdropItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** Đường dẫn video `.mp4` / `.webm` (để trống khi chờ attach video thật). */
  videoSrc: string;
  /** Ảnh bìa poster `16:9` `.webp` (để trống nếu chưa có ảnh bìa). */
  posterImage: string;
  resolution: string;
  aspectRatio: string;
  durationLabel: string;
  styleTags: string[];
  accentTone: "burgundy" | "champagne" | "sage" | "navy";
}

export const LED_BACKDROPS_COPY = {
  eyebrow: "MẪU CHIẾU LED SÂN KHẤU",
  titlePrefix: "Video backdrop cho ",
  titleHighlight: "sân khấu cưới",
  description:
    "Video nền chuyển động độ nét cao, thiết kế riêng cho màn hình LED tiệc cưới. Dễ dàng tùy chỉnh tên cô dâu chú rể và ngày tổ chức theo yêu cầu.",
  pendingVideoLabel: "Đang cập nhật video mẫu",
  pendingVideoHint: "Sẵn sàng gắn file video backdrop",
  previewLabel: "Xem thử",
  customizeLabel: "Đổi tên theo yêu cầu",
  ctaTitle: "Liên hệ để nhận toàn bộ mẫu chiếu LED và đổi tên theo yêu cầu",
  ctaDescription:
    "Đội ngũ Inviwedd gửi trọn bộ video mẫu độ phân giải cao, hỗ trợ đổi tên cặp đôi, ngày cưới và xuất đúng tỷ lệ màn hình LED sảnh tiệc của bạn.",
  ctaZaloLabel: "Nhắn qua Zalo",
} as const;

/**
 * Hạ tầng hiện sẵn 2 slot mẫu chiếu LED. Khi có file video thật, chỉ cần đặt vào
 * `public/led-backdrops/<id>.mp4` (+ ảnh bìa `.webp`) và cập nhật `videoSrc` / `posterImage`.
 */
export const LED_BACKDROPS: LedBackdropItem[] = [
  {
    id: "le-thanh-hon-hong-lua",
    name: "Hồng Lụa Mềm Mại",
    subtitle: "Lễ Thành Hôn · Tông Hồng Pastel",
    description:
      "Chuyển động rèm lụa hồng phấn và kem trắng bay nhẹ nhàng, tôn vinh tên cô dâu chú rể thanh lịch và lãng mạn trên sân khấu tiệc cưới.",
    videoSrc: "/led-backdrops/le-thanh-hon-hong-lua.mp4",
    posterImage: "/led-backdrops/le-thanh-hon-hong-lua.webp",
    resolution: "Full HD 1080p",
    aspectRatio: "16:9",
    durationLabel: "18 giây · Loop",
    styleTags: ["Hồng lụa", "Lãng mạn", "Đổi tên theo yêu cầu"],
    accentTone: "burgundy",
  },
  {
    id: "vuon-dia-dang-trang-tinh-khoi",
    name: "Thiên Đàng Tinh Khôi",
    subtitle: "Lễ Vu Quy · Tông Trắng Sân Vườn",
    description:
      "Không gian lối đi hoa trắng giữa mây trời thoáng đãng cùng biểu tượng nhẫn cưới tinh tế, phù hợp tiệc ngoài trời và sảnh sáng hiện đại.",
    videoSrc: "/led-backdrops/vuon-dia-dang-trang-tinh-khoi.mp4",
    posterImage: "/led-backdrops/vuon-dia-dang-trang-tinh-khoi.webp",
    resolution: "Full HD 1080p",
    aspectRatio: "16:9",
    durationLabel: "5 giây · Loop",
    styleTags: ["Hoa trắng", "Sân vườn", "Đổi tên theo yêu cầu"],
    accentTone: "sage",
  },
  {
    id: "le-dinh-hon",
    name: "Song Phụng Đỏ Son",
    subtitle: "Lễ Đính Hôn · Truyền Thống Sang Trọng",
    description:
      "Nền đỏ son quyền quý cùng đôi chim phụng hoàng kim, chữ Song Hỷ trung tâm và ánh sáng lấp lánh mang đậm không khí hỷ sự truyền thống.",
    videoSrc: "/led-backdrops/le-dinh-hon.mp4",
    posterImage: "/led-backdrops/le-dinh-hon.webp",
    resolution: "Full HD 1080p",
    aspectRatio: "16:9",
    durationLabel: "40 giây · Loop",
    styleTags: ["Đỏ son", "Truyền thống", "Đổi tên theo yêu cầu"],
    accentTone: "burgundy",
  },
  {
    id: "le-thanh-hon-quy-toc-huyen-ao",
    name: "Quý Tộc Huyền Ảo",
    subtitle: "Lễ Thành Hôn · Đen Vàng Ánh Kim",
    description:
      "Dải lụa ánh kim lượn sóng trên nền đen huyền bí kết hợp bụi vàng lung linh, lý tưởng cho sảnh tiệc tối sang trọng và lễ cưới phong cách Gala.",
    videoSrc: "/led-backdrops/le-thanh-hon-quy-toc-huyen-ao.mp4",
    posterImage: "/led-backdrops/le-thanh-hon-quy-toc-huyen-ao.webp",
    resolution: "Full HD 1080p",
    aspectRatio: "16:9",
    durationLabel: "6 giây · Loop",
    styleTags: ["Đen vàng", "Sang trọng", "Đổi tên theo yêu cầu"],
    accentTone: "champagne",
  },
];
