import type { MetadataRoute } from "next";
import { resolveAppBaseUrl } from "@/config/site";

const PUBLIC_ALLOW_PATHS = [
  "/",
  "/gioi-thieu",
  "/bang-gia",
  "/thiep-cuoi",
  "/thiep-cuoi/*",
  "/mau-chieu-led",
  "/blog",
  "/blog/*",
  "/cong-cu",
  "/cong-cu/*",
  "/mau/*",
  "/chinh-sach",
  "/chinh-sach/*",
  "/chinh-sach-bao-mat",
  "/dieu-khoan-su-dung",
  "/llms.txt",
  "/api/og/",
  "/media/",
];

const PRIVATE_DISALLOW_PATHS = [
  "/api/",
  "/auth/",
  "/dashboard/",
  "/dashboard/*",
  "/ops/",
  "/ops/*",
  "/m/",
  "/w/",
  "/a/",
  "/led/",
  "/share/",
  "/photo-wall/",
  "/qa/",
  "/tao-thiep/luu",
  "/tao-thiep/preview",
];

export default function robots(): MetadataRoute.Robots {
  const base = resolveAppBaseUrl().replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: [
          "facebookexternalhit",
          "Facebot",
          "Meta-ExternalAgent",
          "Meta-ExternalFetcher",
          "Twitterbot",
          "ZaloBot",
        ],
        allow: ["/", "/m/", "/w/", "/mau/", "/api/og/", "/media/"],
        disallow: ["/dashboard/", "/ops/", "/auth/", "/share/", "/led/"],
      },
      {
        userAgent: [
          "OAI-SearchBot",
          "ChatGPT-User",
          "GPTBot",
          "Claude-SearchBot",
          "Claude-User",
          "ClaudeBot",
          "PerplexityBot",
          "Perplexity-User",
          "Google-Extended",
          "Applebot",
          "Applebot-Extended",
        ],
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
