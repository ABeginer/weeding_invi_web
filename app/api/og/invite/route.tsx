import { ImageResponse } from "next/og";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import { verifyOgInviteParams } from "@/lib/share-pin";

const WIDTH = 1200;
const HEIGHT = 630;

const VALID_STYLES = new Set(["olive", "sage", "blush", "burgundy"]);

function clean(value: string | null, max: number): string {
  return (value ?? "").trim().slice(0, max);
}

interface LoadedOgFonts {
  serif: ArrayBuffer | null;
  sans: ArrayBuffer | null;
}

let cachedFontsPromise: Promise<LoadedOgFonts> | null = null;

async function fetchGoogleFontBuffer(cssUrl: string): Promise<ArrayBuffer | null> {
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
    const match = /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/i.exec(css)
      ?? /src:\s*url\((https?:\/\/[^)]+)\)/i.exec(css);
    if (!match?.[1]) return null;
    const fontUrl = match[1].replace(/^['"]|['"]$/g, "");
    const fontRes = await fetch(fontUrl, { signal: AbortSignal.timeout(2500) });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

function loadOgFonts(): Promise<LoadedOgFonts> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchGoogleFontBuffer(
        "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&display=swap",
      ),
      fetchGoogleFontBuffer(
        "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@500&display=swap",
      ),
    ]).then(([serif, sans]) => ({ serif, sans }));
  }
  return cachedFontsPromise;
}

export async function GET(request: Request) {
  const limited = rateLimit(request, "og-invite", 60, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const url = new URL(request.url);
  const couple = clean(url.searchParams.get("couple"), 80) || "Thiệp cưới online";
  const guest = clean(url.searchParams.get("guest"), 60);
  const date = clean(url.searchParams.get("date"), 20);
  const rawStyle = clean(url.searchParams.get("style"), 20).toLowerCase();
  const style = VALID_STYLES.has(rawStyle) ? rawStyle : "olive";
  const sig = url.searchParams.get("sig");

  // Yêu cầu chữ ký HMAC hợp lệ từ server để chống bot lạm dụng render PNG gây nghẽn CPU / giả mạo ảnh thương hiệu
  const validSig = await verifyOgInviteParams({ couple, guest, date, style }, sig);
  if (!validSig) {
    return new Response("Forbidden", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const loadedFonts = await loadOgFonts();
  const fonts: Array<{ name: string; data: ArrayBuffer; weight: 500 | 600; style: "normal" }> = [];
  if (loadedFonts.serif) {
    fonts.push({ name: "EditorialSerif", data: loadedFonts.serif, weight: 600, style: "normal" });
  }
  if (loadedFonts.sans) {
    fonts.push({ name: "EditorialSans", data: loadedFonts.sans, weight: 500, style: "normal" });
  }

  const serifFamily = loadedFonts.serif ? "EditorialSerif, Georgia, serif" : "Georgia, serif";
  const sansFamily = loadedFonts.sans ? "EditorialSans, sans-serif" : "sans-serif";

  // Bảng màu thiệp cưới Editorial sang trọng cho ảnh preview Zalo 1200x630
  const palette =
    style === "sage"
      ? {
          bg: "#F5F7F3",
          card: "#FCFDFB",
          ink: "#1E261F",
          muted: "#5A665C",
          accent: "#2F5E46",
          gold: "#B89B72",
          pillBg: "#EEF4EF",
          pillBorder: "#C9DCCF",
        }
      : style === "blush"
        ? {
            bg: "#FAF3F4",
            card: "#FFFDFD",
            ink: "#261B1D",
            muted: "#6E5A5E",
            accent: "#8A3442",
            gold: "#C4A378",
            pillBg: "#F7E9EB",
            pillBorder: "#E8CCD1",
          }
        : style === "burgundy"
          ? {
              bg: "#5A1219",
              card: "#6B171F",
              ink: "#FAF3E6",
              muted: "#E8D5B8",
              accent: "#F2D49B",
              gold: "#D4AF6A",
              pillBg: "rgba(255, 248, 236, 0.12)",
              pillBorder: "rgba(212, 175, 106, 0.55)",
            }
          : {
              bg: "#F6F1E9",
              card: "#FCF9F4",
              ink: "#1F1D1A",
              muted: "#6B6156",
              accent: "#7A1C24",
              gold: "#B89B72",
              pillBg: "#F4EBE1",
              pillBorder: "#DECDB8",
            };

  const coupleParts = couple.split(/\s*&\s*/).map((s) => s.trim()).filter(Boolean);
  const hasTwoNames = coupleParts.length === 2;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.bg,
          padding: 36,
          boxSizing: "border-box",
          fontFamily: sansFamily,
        }}
      >
        {/* Inner Stationery Card */}
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: palette.card,
            border: `2px solid ${palette.gold}`,
            position: "relative",
            padding: "46px 76px",
            boxSizing: "border-box",
          }}
        >
          {/* Double inner hairline frame */}
          <div
            style={{
              position: "absolute",
              inset: 14,
              border: `1px solid ${palette.gold}`,
              opacity: 0.45,
              display: "flex",
            }}
          />

          {/* 4 Corner accents */}
          <div style={{ position: "absolute", top: 24, left: 24, width: 18, height: 18, borderTop: `2px solid ${palette.gold}`, borderLeft: `2px solid ${palette.gold}`, display: "flex" }} />
          <div style={{ position: "absolute", top: 24, right: 24, width: 18, height: 18, borderTop: `2px solid ${palette.gold}`, borderRight: `2px solid ${palette.gold}`, display: "flex" }} />
          <div style={{ position: "absolute", bottom: 24, left: 24, width: 18, height: 18, borderBottom: `2px solid ${palette.gold}`, borderLeft: `2px solid ${palette.gold}`, display: "flex" }} />
          <div style={{ position: "absolute", bottom: 24, right: 24, width: 18, height: 18, borderBottom: `2px solid ${palette.gold}`, borderRight: `2px solid ${palette.gold}`, display: "flex" }} />

          {/* Eyebrow */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 18,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: palette.accent,
              fontWeight: 500,
              fontFamily: sansFamily,
            }}
          >
            <div style={{ width: 32, height: 1, backgroundColor: palette.gold, display: "flex" }} />
            <span>Thiệp mời tham dự lễ cưới</span>
            <div style={{ width: 32, height: 1, backgroundColor: palette.gold, display: "flex" }} />
          </div>

          {/* Couple names */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 18,
              marginTop: 26,
              fontFamily: serifFamily,
              fontSize: couple.length > 28 ? 58 : 72,
              fontWeight: 600,
              lineHeight: 1.12,
              color: palette.ink,
              textAlign: "center",
              maxWidth: 980,
            }}
          >
            {hasTwoNames ? (
              <>
                <span>{coupleParts[0]}</span>
                <span style={{ color: palette.gold, fontSize: 54 }}>&amp;</span>
                <span>{coupleParts[1]}</span>
              </>
            ) : (
              <span>{couple}</span>
            )}
          </div>

          {/* Ceremony date */}
          {date ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                marginTop: 18,
                fontSize: 24,
                color: palette.muted,
                letterSpacing: 4,
                fontFamily: sansFamily,
              }}
            >
              <div style={{ width: 28, height: 1, backgroundColor: palette.gold, opacity: 0.7, display: "flex" }} />
              <span>{date}</span>
              <div style={{ width: 28, height: 1, backgroundColor: palette.gold, opacity: 0.7, display: "flex" }} />
            </div>
          ) : null}

          {/* Personalized guest invitation badge */}
          {guest ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginTop: 34,
                padding: "14px 40px",
                borderRadius: 999,
                backgroundColor: palette.pillBg,
                border: `1.5px solid ${palette.pillBorder}`,
                fontSize: 26,
                fontWeight: 500,
                color: palette.accent,
                fontFamily: sansFamily,
              }}
            >
              Trân trọng kính mời: {guest}
            </div>
          ) : null}

          {/* Subtle footer domain */}
          <div
            style={{
              position: "absolute",
              bottom: 24,
              display: "flex",
              fontSize: 14,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: palette.muted,
              opacity: 0.65,
              fontFamily: sansFamily,
            }}
          >
            inviwedd.date
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      ...(fonts.length > 0 ? { fonts } : {}),
      headers: {
        "Cache-Control":
          "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    },
  );
}
