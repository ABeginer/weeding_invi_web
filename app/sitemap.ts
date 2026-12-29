import type { MetadataRoute } from "next";
import { resolveAppBaseUrl } from "@/config/site";
import { TEMPLATE_CATEGORY_PAGES } from "@/config/template-categories";
import { getAllBlogPosts } from "@/lib/blog";
import { LEGAL_POLICIES } from "@/lib/legal-config";

const STATIC_PAGE_LASTMOD = new Date("2026-12-29");

function makeUrl(path: string): string {
  const base = resolveAppBaseUrl().replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  // 1. Core pages (dùng ngày cập nhật thật thay vì new Date() mỗi lần request)
  const coreEntries: MetadataRoute.Sitemap = [
    {
      url: makeUrl("/"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: makeUrl("/thiep-cuoi"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...TEMPLATE_CATEGORY_PAGES.map((cat) => ({
      url: makeUrl(`/thiep-cuoi/${cat.slug}`),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    {
      url: makeUrl("/bang-gia"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: makeUrl("/gioi-thieu"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: makeUrl("/mau-chieu-led"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: makeUrl("/blog"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: makeUrl("/cong-cu"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: makeUrl("/cong-cu/bang-tinh-dam-cuoi"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: makeUrl("/cong-cu/doi-am-lich"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: makeUrl("/cong-cu/tao-loi-moi-zalo"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: makeUrl("/cong-cu/tao-danh-sach-khach-moi"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: makeUrl("/cong-cu/quiz-dam-cuoi-co-dau-chu-re"),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    ...LEGAL_POLICIES.map((p) => ({
      url: makeUrl(p.href),
      lastModified: STATIC_PAGE_LASTMOD,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];

  // 2. Blog posts
  const blogEntries: MetadataRoute.Sitemap = getAllBlogPosts().map((post) => ({
    url: makeUrl(`/blog/${post.slug}`),
    lastModified:
      post.updated || post.date
        ? new Date(post.updated || post.date)
        : STATIC_PAGE_LASTMOD,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...coreEntries, ...blogEntries];
}
