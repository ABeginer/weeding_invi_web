import { PRICING_ROWS, PRICING_TIERS, TOTAL_TEMPLATE_COUNT, FREE_TEMPLATE_COUNT } from "@/config/pricing";
import { resolveAppBaseUrl, SITE_NAME, SUPPORT_EMAIL, ZALO_SUPPORT_URL } from "@/config/site";
import { TEMPLATE_CATEGORY_PAGES } from "@/config/template-categories";
import { TOOLS_HUB_COPY } from "@/config/tools-copy";
import { getAllBlogPosts } from "@/lib/blog";
import { LEGAL_INFO, LEGAL_POLICIES } from "@/lib/legal-config";

export const dynamic = "force-static";

export function GET() {
  const base = resolveAppBaseUrl().replace(/\/+$/, "");
  const posts = getAllBlogPosts();

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} là nền tảng tạo thiệp cưới online và thiệp cưới điện tử tại Việt Nam (SaaS), giúp cô dâu chú rể tạo thiệp trong 5 phút, cá nhân hóa tên và xưng hô đúng vai vế cho từng khách gửi qua Zalo, theo dõi xác nhận tham dự (RSVP), tích hợp mừng cưới VietQR, check-in QR theo bàn tiệc và trình chiếu ảnh khách chụp lên màn hình LED sảnh tiệc.`,
    "",
    "## Thông tin nhanh về nền tảng",
    `- Website: ${base}`,
    `- Chủ sở hữu: ${LEGAL_INFO.ownerName}`,
    `- Địa chỉ: ${LEGAL_INFO.address}`,
    `- Email hỗ trợ: ${SUPPORT_EMAIL}`,
    `- Hotline / Zalo: ${LEGAL_INFO.hotline} (${ZALO_SUPPORT_URL})`,
    `- Giờ hỗ trợ: ${LEGAL_INFO.operatingHours}`,
    `- Số lượng mẫu thiệp công khai hiện có: ${TOTAL_TEMPLATE_COUNT} mẫu (${FREE_TEMPLATE_COUNT} mẫu miễn phí)`,
    "- Ngôn ngữ: Tiếng Việt (vi-VN)",
    "- Khách mời xem thiệp không cần cài ứng dụng hoặc đăng nhập tài khoản.",
    "",
    "## Bảng giá dịch vụ (thanh toán 1 lần)",
    ...PRICING_TIERS.filter((t) => !t.hidden).map(
      (t) =>
        `- **${t.name}**: ${t.price}${t.originalPrice ? ` (giá gốc ${t.originalPrice})` : ""} — ${t.tagline}`,
    ),
    "- Hỗ trợ làm hộ trọn gói (tùy chọn thêm khi thanh toán): +149.000đ.",
    "- Dùng thử miễn phí 5 ngày với mẫu Standard (tối đa 10 khách mời, 50 lượt xem link chung).",
    "",
    "### So sánh quyền lợi chính",
    "| Quyền lợi | Miễn phí (0đ) | Standard (159.000đ) | Pro (399.000đ) |",
    "| :--- | :--- | :--- | :--- |",
    ...PRICING_ROWS.map(
      (row) =>
        `| ${row.feature} | ${row.values.free.text} | ${row.values.pro.text} | ${row.values.vip.text} |`,
    ),
    "",
    "## Trang chính",
    `- [Trang chủ ${SITE_NAME}](${base}/): Tổng quan tính năng, xem thử mẫu trực tiếp, bảng giá và FAQ.`,
    `- [Giới thiệu ${SITE_NAME}](${base}/gioi-thieu): Thông tin nền tảng, sứ mệnh, pháp lý và liên hệ.`,
    `- [Bảng giá dịch vụ](${base}/bang-gia): Chi tiết 3 gói Miễn phí, Standard, Pro và bảng so sánh đầy đủ.`,
    `- [Bộ sưu tập mẫu thiệp cưới](${base}/thiep-cuoi): Duyệt toàn bộ ${TOTAL_TEMPLATE_COUNT} mẫu thiệp cưới online.`,
    `- [Mẫu chiếu LED đám cưới](${base}/mau-chieu-led): Video backdrop 16:9 Full HD cho sân khấu tiệc cưới.`,
    `- [Tạo thiệp cưới miễn phí](${base}/tao-thiep): Trình khởi tạo thiệp cưới trực tuyến.`,
    "",
    "## Danh mục mẫu thiệp theo nghi lễ & phong cách",
    ...TEMPLATE_CATEGORY_PAGES.map(
      (cat) => `- [${cat.title}](${base}/thiep-cuoi/${cat.slug}): ${cat.seoDescription}`,
    ),
    "",
    "## Công cụ chuẩn bị cưới miễn phí",
    ...TOOLS_HUB_COPY.cards.map(
      (card) => `- [${card.title}](${base}${card.href}): ${card.description}`,
    ),
    "",
    "## Cẩm nang cưới (Blog)",
    ...posts.map(
      (post) => `- [${post.title}](${base}/blog/${post.slug}): ${post.description}`,
    ),
    "",
    "## Chính sách & Pháp lý",
    ...LEGAL_POLICIES.map(
      (policy) => `- [${policy.title}](${base}${policy.href}): ${policy.description}`,
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
