import { LEGAL_INFO } from "@/lib/legal-config";
import { SITE_NAME, toAbsoluteSiteUrl } from "./site";

export interface BlogAuthorProfile {
  name: string;
  role: string;
  bio: string;
  profileUrl: string;
  knowsAbout: readonly string[];
}

const DEFAULT_AUTHOR: BlogAuthorProfile = {
  name: LEGAL_INFO.ownerName,
  role: `Nhà sáng lập & Biên tập tại ${SITE_NAME}`,
  bio: `Phụ trách phát triển sản phẩm, thiết kế trải nghiệm thiệp cưới di động và biên soạn cẩm nang nghi lễ cưới hỏi Việt Nam tại ${SITE_NAME}.`,
  profileUrl: "/gioi-thieu#tac-gia",
  knowsAbout: [
    "Thiệp cưới online",
    "Nghi lễ cưới hỏi Việt Nam",
    "Xác nhận tham dự RSVP",
    "Quản lý khách mời đám cưới",
  ],
};

export function resolveBlogAuthor(rawAuthor: string): BlogAuthorProfile {
  const normalized = rawAuthor.trim().toLowerCase();
  if (
    !normalized ||
    normalized === SITE_NAME.toLowerCase() ||
    normalized === LEGAL_INFO.ownerName.toLowerCase()
  ) {
    return DEFAULT_AUTHOR;
  }
  return {
    name: rawAuthor.trim(),
    role: `Ban biên tập ${SITE_NAME}`,
    bio: DEFAULT_AUTHOR.bio,
    profileUrl: "/gioi-thieu#tac-gia",
    knowsAbout: DEFAULT_AUTHOR.knowsAbout,
  };
}

export function getAuthorSchemaNode(rawAuthor: string, organizationId: string) {
  const author = resolveBlogAuthor(rawAuthor);
  return {
    "@type": "Person",
    name: author.name,
    jobTitle: author.role,
    description: author.bio,
    url: toAbsoluteSiteUrl(author.profileUrl),
    knowsAbout: [...author.knowsAbout],
    worksFor: {
      "@id": organizationId,
    },
  };
}
