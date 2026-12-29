import { NextRequest, NextResponse } from "next/server";
import { getAuth0 } from "@/lib/auth0";
import { buildLoginHref } from "@/lib/auth-url";
import { isEmbeddedInAppBrowser } from "@/lib/export-boarding-pass";

const ALLOWED_AUTH_CONNECTIONS = new Set(["email", "google-oauth2"]);

const PRIVATE_NO_STORE_PREFIXES = [
  "/share/",
  "/led/",
  "/api/share/",
  "/dashboard",
  "/ops",
] as const;

function applyPrivateNoStoreHeaders(res: NextResponse, pathname: string): NextResponse {
  if (
    PRIVATE_NO_STORE_PREFIXES.some(
      (prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
    )
  ) {
    res.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, max-age=0, must-revalidate",
    );
    res.headers.set("CDN-Cache-Control", "no-store");
    res.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
    res.headers.set("Pragma", "no-cache");
    res.headers.set("Expires", "0");
    const existingVary = res.headers.get("Vary");
    if (!existingVary) {
      res.headers.set("Vary", "Cookie");
    } else if (!existingVary.toLowerCase().includes("cookie")) {
      res.headers.set("Vary", `${existingVary}, Cookie`);
    }
  }
  return res;
}

export async function proxy(request: NextRequest) {
  // 1. Production domain 301 Permanent Redirect (workers.dev -> https://inviwedd.date)
  const host = request.headers.get("host") || request.nextUrl.hostname;
  const hostname = host.split(":")[0].toLowerCase();

  // Exactly wedding-invitation.inviwedd.workers.dev (do NOT redirect staging, localhost, or inviwedd.date)
  if (hostname === "wedding-invitation.inviwedd.workers.dev") {
    // Skip redirect for POST API webhooks so in-flight webhooks never break
    const isWebhook =
      request.method === "POST" &&
      (request.nextUrl.pathname.startsWith("/api/webhooks") ||
        request.nextUrl.pathname.includes("/webhook") ||
        request.nextUrl.pathname.startsWith("/api/orders/payos") ||
        request.nextUrl.pathname.startsWith("/api/payos"));

    if (!isWebhook) {
      const targetUrl = new URL(
        `${request.nextUrl.pathname}${request.nextUrl.search}`,
        "https://inviwedd.date",
      );
      return NextResponse.redirect(targetUrl, 301);
    }
  }

  // 2. Redirect legacy template slug: /mau/basic-1 -> /mau/vuon-o-liu
  if (request.nextUrl.pathname === "/mau/basic-1") {
    const targetUrl = new URL(
      `/mau/vuon-o-liu${request.nextUrl.search}`,
      request.url,
    );
    return NextResponse.redirect(targetUrl, 301);
  }

  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/auth")) {
    let authRequest = request;
    if (pathname === "/auth/login") {
      const requestedConnection = request.nextUrl.searchParams.get("connection");
      if (requestedConnection && !ALLOWED_AUTH_CONNECTIONS.has(requestedConnection)) {
        const sanitizedUrl = request.nextUrl.clone();
        sanitizedUrl.searchParams.delete("connection");
        authRequest = new NextRequest(sanitizedUrl, request);
      }
    }

    const res = await getAuth0().middleware(authRequest);
    if (pathname === "/auth/profile" && res.status === 401) {
      return new NextResponse(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return res;
  }

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/ops")) {
    const auth0 = getAuth0();
    const session = await auth0.getSession(request);
    if (!session) {
      const inAppBrowser = isEmbeddedInAppBrowser(
        request.headers.get("user-agent") ?? "",
      );
      const loginHref = buildLoginHref(
        `${pathname}${request.nextUrl.search}`,
        { inAppBrowser },
      );
      return NextResponse.redirect(new URL(loginHref, request.url));
    }
    return applyPrivateNoStoreHeaders(await auth0.middleware(request), pathname);
  }

  return applyPrivateNoStoreHeaders(NextResponse.next(), pathname);
}

export const config = {
  matcher: [
    /*
     * Bỏ qua file tĩnh, media R2 và ảnh mẫu để không chạy middleware trên mỗi tài nguyên.
     */
    "/((?!_next/static|_next/image|favicon.ico|media/|templates/|photos/|images/|sfx/|demo/|fonts/|blog/covers/|.*\\.(?:webp|png|jpg|jpeg|svg|gif|ico|mp3|woff2|woff|css|js|txt|xml)$).*)",
  ],
};

