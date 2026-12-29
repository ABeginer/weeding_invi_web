export interface LoadedOgFonts {
  serif: ArrayBuffer | null;
  sans: ArrayBuffer | null;
}

export type OgFontFetcher = (cssUrl: string) => Promise<ArrayBuffer | null>;

const SERIF_CSS_URL =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&display=swap";
const SANS_CSS_URL =
  "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@500&display=swap";

const SOCIAL_PREVIEW_CRAWLER_RE =
  /zalo|facebookexternalhit|facebot|telegrambot|twitterbot|whatsapp|discordbot|slackbot|linkedinbot/i;

/**
 * Nhận diện các bot lấy ảnh xem trước (OpenGraph) từ Zalo, Facebook, Telegram...
 * Các bot này thường dùng chung dải IP nên cần nới ngưỡng rate-limit riêng cho `/api/og/invite`.
 */
export function isSocialPreviewCrawler(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return SOCIAL_PREVIEW_CRAWLER_RE.test(userAgent);
}

export async function fetchGoogleFontBuffer(cssUrl: string): Promise<ArrayBuffer | null> {
  try {
    // Dùng User-Agent cũ để Google Fonts trả về TTF/OTF (Satori không đọc WOFF2)
    const cssRes = await fetch(cssUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
      signal: AbortSignal.timeout(2500),
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match =
      /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/i.exec(css) ??
      /src:\s*url\((https?:\/\/[^)]+)\)/i.exec(css);
    if (!match?.[1]) return null;
    const fontUrl = match[1].replace(/^['"]|['"]$/g, "");
    const fontRes = await fetch(fontUrl, { signal: AbortSignal.timeout(2500) });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Tạo bộ tải font có cache cho ảnh OG.
 * Chỉ giữ cache khi cả 2 font đều tải thành công; nếu xảy ra lỗi mạng/timeout tạm thời
 * sẽ xóa cache ngay để request kế tiếp tự thử lại, không khóa cứng `{ serif: null, sans: null }`.
 */
export function createOgFontLoader(
  fetcher: OgFontFetcher = fetchGoogleFontBuffer,
): () => Promise<LoadedOgFonts> {
  let cachedFonts: LoadedOgFonts | null = null;
  let inflightPromise: Promise<LoadedOgFonts> | null = null;

  return async () => {
    if (cachedFonts) return cachedFonts;
    if (!inflightPromise) {
      inflightPromise = Promise.all([
        fetcher(SERIF_CSS_URL),
        fetcher(SANS_CSS_URL),
      ])
        .then(([serif, sans]) => {
          const result: LoadedOgFonts = { serif, sans };
          if (serif && sans) {
            cachedFonts = result;
          }
          return result;
        })
        .catch(() => ({ serif: null, sans: null }))
        .finally(() => {
          inflightPromise = null;
        });
    }
    return inflightPromise;
  };
}

export const loadOgFonts = createOgFontLoader();
