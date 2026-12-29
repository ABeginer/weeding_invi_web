import type { Metadata } from "next";
import Link from "next/link";
import { CrossToolNav } from "@/components/tools/CrossToolNav";
import { JsonLd } from "@/components/tools/JsonLd";
import { ToolFaqSection } from "@/components/tools/ToolFaqSection";
import { ToolsPageShell } from "@/components/tools/ToolsPageShell";
import { ZaloInviteGenerator } from "@/components/tools/zalo-invite-generator";
import { resolveAppBaseUrl, SITE_NAME, toAbsoluteSiteUrl } from "@/config/site";

const canonicalUrl = toAbsoluteSiteUrl("/cong-cu/tao-loi-moi-zalo");
const ogImageUrl = toAbsoluteSiteUrl("/images/og-cover.png");
const pageDescription =
  "Soạn lời mời cưới gửi Zalo/Messenger đúng vai vế ông bà, cô chú, sếp, đồng nghiệp, bạn thân. 3 phương án chỉn chu, sao chép 1 chạm, miễn phí.";

const ZALO_SAMPLE_TEMPLATES = [
  {
    audience: "Ông bà / Cô chú / Họ hàng lớn tuổi",
    text: "Con chào Cô/Chú ạ. Ngày [Ngày cưới] gia đình con tổ chức Lễ Thành Hôn cho hai đứa tại [Địa điểm]. Con xin gửi Cô/Chú tấm thiệp cưới online kèm bản đồ chỉ đường để tiện theo dõi: [Link thiệp riêng]. Gia đình con rất mong được đón tiếp Cô/Chú đến chung vui ạ.",
  },
  {
    audience: "Sếp / Cấp trên tại công ty",
    text: "Em chào anh/chị [Tên]. Em xin trân trọng mời anh/chị đến chung vui trong ngày cưới của em vào lúc [Giờ] ngày [Ngày cưới] tại [Địa điểm]. Em gửi anh/chị thiệp mời online kèm bản đồ ạ: [Link thiệp riêng]. Sự hiện diện của anh/chị là niềm vinh hạnh lớn đối với hai vợ chồng em.",
  },
  {
    audience: "Bạn thân / Bạn đại học",
    text: "Cuối cùng cũng tới ngày chốt đơn rồi [Tên ơi]! Ngày [Ngày cưới] mình cưới ở [Địa điểm], nhất định phải tới chung vui nha. Gửi bạn tấm thiệp riêng có sẵn bản đồ nè: [Link thiệp riêng]. Bấm xác nhận tham dự giúp mình để tụi mình xếp bàn đẹp cho cả nhóm nha!",
  },
  {
    audience: "Đồng nghiệp cũ / Bạn bè ở xa",
    text: "Chào [Tên], lâu rồi mới nhắn tin hỏi thăm. Ngày [Ngày cưới] sắp tới mình có tin vui tổ chức tiệc cưới tại [Địa điểm]. Mình gửi bạn thiệp cưới online để báo tin vui và xem bản đồ cho tiện: [Link thiệp riêng]. Nếu sắp xếp về được thì vui quá!",
  },
] as const;

const ZALO_FAQS = [
  {
    question: "Nên gửi tin nhắn mời cưới Zalo vào thời điểm nào trước ngày cưới?",
    answer:
      "Nên gửi trước tiệc từ 10 đến 14 ngày để khách kịp sắp xếp lịch làm việc hoặc di chuyển. Với khách ở tỉnh xa cần đặt vé xe, máy bay, có thể báo tin vui trước 3–4 tuần.",
  },
  {
    question: "Có nên gửi thiệp cưới online vào nhóm chat chung công ty hoặc lớp học không?",
    answer:
      "Không nên. Gửi tin nhắn riêng 1-1 kèm tên người nhận thể hiện sự trân trọng rõ ràng hơn nhiều so với thả link chung vào nhóm chat đông người.",
  },
  {
    question: "Làm sao để link thiệp gửi qua Zalo hiện đúng tên riêng của từng vị khách?",
    answer:
      "Khi tạo thiệp trên Inviwedd, mỗi khách trong danh sách được cấp một đường link riêng kèm đúng vai vế xưng hô. Khi dán vào Zalo, khung xem trước (preview) và mặt thiệp tự động chào đúng tên vị khách đó.",
  },
  {
    question: "Khi gửi lời mời Zalo cho sếp hoặc họ hàng gần có cần kèm thiệp giấy không?",
    answer:
      "Nếu gặp mặt trực tiếp thường xuyên (sếp cùng văn phòng, ông bà, cô chú gần nhà), bạn nên trao thiệp giấy tận tay rồi mới gửi kèm link thiệp online qua Zalo để tiện tra cứu bản đồ Google Maps.",
  },
] as const;

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Tạo lời mời cưới Zalo chuẩn lễ nghi",
  description: pageDescription,
  alternates: {
    canonical: canonicalUrl,
    languages: {
      "vi-VN": canonicalUrl,
    },
  },
  openGraph: {
    title: `Tạo lời mời cưới Zalo chuẩn lễ nghi | ${SITE_NAME}`,
    description: pageDescription,
    type: "website",
    locale: "vi_VN",
    url: canonicalUrl,
    siteName: SITE_NAME,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: "Công cụ tạo lời mời cưới Zalo chuẩn lễ nghi Inviwedd",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Tạo lời mời cưới Zalo chuẩn lễ nghi | ${SITE_NAME}`,
    description: pageDescription,
    images: [ogImageUrl],
  },
};

export default function ZaloInvitePage() {
  const siteUrl = resolveAppBaseUrl().replace(/\/+$/, "");
  const breadcrumbs = [
    { label: "Trang chủ", href: "/" },
    { label: "Công cụ", href: "/cong-cu" },
    { label: "Tạo lời mời Zalo", href: "/cong-cu/tao-loi-moi-zalo" },
  ] as const;

  const jsonLdData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Tạo lời mời cưới Zalo chuẩn lễ nghi",
        description: pageDescription,
        url: canonicalUrl,
        inLanguage: "vi-VN",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        publisher: { "@id": `${siteUrl}/#organization` },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "VND",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: ZALO_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.label,
          item: toAbsoluteSiteUrl(crumb.href),
        })),
      },
    ],
  };

  return (
    <ToolsPageShell breadcrumbs={breadcrumbs}>
      <JsonLd data={jsonLdData} />

      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#B89B72]">
          CÔNG CỤ MIỄN PHÍ
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1F1D1A]">
          Tạo lời mời cưới Zalo chuẩn lễ nghi
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#6B655E] sm:text-base">
          Nhập thông tin một lần, nhận 3 lời mời đúng vai vế để gửi Zalo hoặc
          Messenger — không cần nghĩ câu chữ.
        </p>
      </header>

      <div className="mt-8">
        <ZaloInviteGenerator />
      </div>

      {/* Khối mẫu tin nhắn SSR giúp người đọc & bot AI trích xuất trực tiếp */}
      <section
        aria-labelledby="zalo-samples-heading"
        className="mx-auto mt-12 max-w-3xl space-y-5 rounded-2xl border border-[#E8E2D9] bg-white p-6 sm:p-8"
      >
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#B89B72]">
            MẪU THAM KHẢO NHANH
          </p>
          <h2
            id="zalo-samples-heading"
            className="mt-1 font-serif text-2xl font-normal text-[#1F1D1A] sm:text-3xl"
          >
            4 mẫu tin nhắn mời cưới Zalo theo từng vai vế
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6B655E]">
            Tham khảo thêm quy tắc xưng hô chi tiết trong bài{" "}
            <Link
              href="/blog/cach-xung-ho-ghi-thiep-cuoi"
              className="font-medium text-[#7A1C24] underline underline-offset-4 hover:text-[#5E141B]"
            >
              cách xưng hô ghi thiệp cưới
            </Link>{" "}
            hoặc{" "}
            <Link
              href="/blog/cach-ghi-thiep-cuoi-moi-sep"
              className="font-medium text-[#7A1C24] underline underline-offset-4 hover:text-[#5E141B]"
            >
              cách ghi thiệp mời sếp tinh tế
            </Link>
            .
          </p>
        </div>

        <div className="space-y-3">
          {ZALO_SAMPLE_TEMPLATES.map((sample) => (
            <div
              key={sample.audience}
              className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-4"
            >
              <h3 className="font-serif text-base font-medium text-[#7A1C24]">
                {sample.audience}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A453E]">
                {sample.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-3xl">
        <ToolFaqSection
          title="Câu hỏi thường gặp khi gửi lời mời cưới qua Zalo"
          items={[...ZALO_FAQS]}
        />
      </div>

      <CrossToolNav currentTool="zalo-invite" />
    </ToolsPageShell>
  );
}
