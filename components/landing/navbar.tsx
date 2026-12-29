"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Mail, Menu, X } from "lucide-react";
import { useUser } from "@auth0/nextjs-auth0";
import { ProfileMenu } from "@/components/theme/ProfileMenu";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LANDING_COPY } from "@/config/landing";
import { AUTH0_EMAIL_CLAIM, SITE_LINKS, SITE_NAME } from "@/config/site";
import {
  buildAndroidChromeIntentUrl,
  buildLoginHref,
  isAndroidUserAgent,
} from "@/lib/auth-url";
import { copyTextToClipboard } from "@/lib/clipboard";
import { isEmbeddedInAppBrowser } from "@/lib/user-agent";

interface LandingNavbarProps {
  isAuthenticated?: boolean;
  userEmail?: string | null;
  hideThemeToggle?: boolean;
  revealMobileCtaOnScroll?: boolean;
}

interface LandingNavbarContentProps {
  isAuthenticated: boolean;
  userEmail: string | null;
  hideThemeToggle?: boolean;
  revealMobileCtaOnScroll?: boolean;
}

function LandingNavbarContent({
  isAuthenticated,
  userEmail,
  hideThemeToggle = false,
  revealMobileCtaOnScroll = false,
}: LandingNavbarContentProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [scrolledPastHero, setScrolledPastHero] = React.useState(false);
  const [inAppBrowser, setInAppBrowser] = React.useState(false);
  const [isAndroidUa, setIsAndroidUa] = React.useState(false);
  const [androidIntentUrl, setAndroidIntentUrl] = React.useState<string | null>(null);
  const [inAppLoginOpen, setInAppLoginOpen] = React.useState(false);
  const [copiedExternalLink, setCopiedExternalLink] = React.useState(false);
  const [loginHref, setLoginHref] = React.useState<string>(SITE_LINKS.login);

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const embedded = isEmbeddedInAppBrowser();
      setInAppBrowser(embedded);
      if (embedded) {
        setLoginHref(buildLoginHref(SITE_LINKS.dashboard, { inAppBrowser: true }));
        setIsAndroidUa(isAndroidUserAgent());
        setAndroidIntentUrl(buildAndroidChromeIntentUrl(window.location.href));
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleLoginClick = React.useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!inAppBrowser) return;
      e.preventDefault();
      setMenuOpen(false);
      setInAppLoginOpen(true);
    },
    [inAppBrowser],
  );

  const handleCopyExternalLink = React.useCallback(async () => {
    const targetUrl = typeof window !== "undefined" ? window.location.href : "";
    if (!targetUrl) return;
    const ok = await copyTextToClipboard(targetUrl);
    if (ok) {
      setCopiedExternalLink(true);
      window.setTimeout(() => setCopiedExternalLink(false), 2500);
    }
  }, []);

  React.useEffect(() => {
    if (!revealMobileCtaOnScroll || typeof window === "undefined") return;
    const onScroll = () => {
      const next = window.scrollY > 260;
      setScrolledPastHero((prev) => (prev === next ? prev : next));
    };
    const rafId = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [revealMobileCtaOnScroll]);

  const showMobileCta = !revealMobileCtaOnScroll || scrolledPastHero;

  React.useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E2D9] bg-[#FAF8F5]/95 transition-colors duration-200 md:bg-[#FAF8F5]/85 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href={SITE_LINKS.home}
          className="inline-flex items-center gap-2 rounded-lg font-serif text-2xl font-semibold tracking-tight text-[#1F1D1A] transition-colors hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
        >
          <span>{SITE_NAME}</span>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-6 lg:flex lg:gap-7"
        >
          {LANDING_COPY.navbar.links.map((item) =>
            item.href.includes("#") ? (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-sm font-medium text-[#1F1D1A]/80 transition-colors hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-sm font-medium text-[#1F1D1A]/80 transition-colors hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-3.5 lg:flex">
          {!hideThemeToggle && <ThemeToggle />}
          {isAuthenticated ? (
            <ProfileMenu email={userEmail} />
          ) : (
            <a
              href={loginHref}
              onClick={handleLoginClick}
              className="text-sm font-medium text-[#1F1D1A]/85 transition-colors hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
            >
              {LANDING_COPY.navbar.loginLabel}
            </a>
          )}
          <Link
            href={SITE_LINKS.createWedding}
            className="inline-flex h-9 items-center justify-center rounded-full bg-[#7A1C24] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#5E141B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F5]"
          >
            {LANDING_COPY.navbar.startLabel}
          </Link>
        </div>

        {/* Điều khiển mobile: Theme / Profile + CTA Tạo thiệp + Nút mở menu */}
        <div className="flex items-center lg:hidden">
          {!hideThemeToggle && (
            <div className="mr-2">
              <ThemeToggle />
            </div>
          )}
          {isAuthenticated && (
            <div className="mr-2">
              <ProfileMenu email={userEmail} />
            </div>
          )}
          <Link
            href={SITE_LINKS.createWedding}
            aria-hidden={!showMobileCta}
            tabIndex={showMobileCta ? 0 : -1}
            className={`inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-[#7A1C24] text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:bg-[#5E141B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24] ${
              showMobileCta
                ? "mr-2 max-w-[120px] translate-y-0 px-3.5 opacity-100 scale-100"
                : "pointer-events-none mr-0 w-0 min-w-0 max-w-0 -translate-y-1 overflow-hidden border-0 px-0 opacity-0 scale-95"
            }`}
          >
            Tạo thiệp
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={
              menuOpen
                ? LANDING_COPY.navbar.menuCloseLabel
                : LANDING_COPY.navbar.menuOpenLabel
            }
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E8E2D9] bg-white text-[#1F1D1A] transition-colors hover:border-[#7A1C24] hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Menu mở rộng trên điện thoại */}
      {menuOpen && (
        <div className="border-t border-[#E8E2D9] bg-[#FAF8F5] px-4 py-4 lg:hidden">
          <nav aria-label="Menu di động" className="flex flex-col gap-2">
            {LANDING_COPY.navbar.links.map((item) =>
              item.href.includes("#") ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA] hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA] hover:text-[#7A1C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#E8E2D9] pt-4">
            <Link
              href={SITE_LINKS.createWedding}
              onClick={() => setMenuOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#7A1C24] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5E141B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
            >
              {LANDING_COPY.navbar.startLabel}
            </Link>
            {isAuthenticated ? (
              <Link
                href={SITE_LINKS.dashboard}
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#E8E2D9] bg-white px-5 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
              >
                {LANDING_COPY.navbar.dashboardLabel}
              </Link>
            ) : (
              <a
                href={loginHref}
                onClick={handleLoginClick}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#E8E2D9] bg-white px-5 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]"
              >
                {LANDING_COPY.navbar.loginLabel}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Modal hỗ trợ đăng nhập trong trình duyệt nhúng TikTok / Facebook / Zalo */}
      {inAppLoginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đăng nhập trong trình duyệt ứng dụng"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1D1A]/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
          onClick={() => setInAppLoginOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E8E2D9] bg-[#FAF8F5] p-5 text-[#1F1D1A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A1C24]">
                  Đăng nhập nhanh
                </p>
                <h2 className="mt-1 font-serif text-xl font-semibold text-[#1F1D1A]">
                  Bạn đang mở trong ứng dụng
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInAppLoginOpen(false)}
                aria-label="Đóng"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8E2D9] bg-white text-[#6B655E]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#6B655E]">
              Google thường chặn đăng nhập trực tiếp trong TikTok / Facebook / Zalo. Bạn có thể nhận{" "}
              <strong className="font-semibold text-[#1F1D1A]">mã OTP 6 số qua Email</strong> ngay tại đây hoặc mở trang bằng trình duyệt ngoài.
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={buildLoginHref(SITE_LINKS.dashboard, {
                  inAppBrowser: true,
                  preferEmailOtp: true,
                })}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#7A1C24] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5E141B]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập bằng Email (OTP)</span>
              </a>

              {isAndroidUa && androidIntentUrl ? (
                <a
                  href={androidIntentUrl}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#E8E2D9] bg-white px-4 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Mở bằng Chrome</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyExternalLink}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E8E2D9] bg-white px-4 text-sm font-medium text-[#1F1D1A] transition-colors hover:bg-[#F4EFEA]"
                >
                  {copiedExternalLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#2F6F4E]" aria-hidden="true" />
                      <span className="text-[#2F6F4E]">Đã chép link — Dán vào Safari</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Sao chép link để mở bằng Safari</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function LandingNavbarWithAuth({
  userEmail: propUserEmail,
  hideThemeToggle = false,
  revealMobileCtaOnScroll = false,
}: {
  userEmail?: string | null;
  hideThemeToggle?: boolean;
  revealMobileCtaOnScroll?: boolean;
}) {
  const { user } = useUser();
  const sessionEmail = React.useMemo(() => {
    const record = user as Record<string, unknown> | null | undefined;
    const raw = record?.email ?? record?.[AUTH0_EMAIL_CLAIM];
    return typeof raw === "string" && raw.trim() ? raw.trim() : null;
  }, [user]);

  return (
    <LandingNavbarContent
      isAuthenticated={Boolean(user)}
      userEmail={propUserEmail !== undefined ? propUserEmail : sessionEmail}
      hideThemeToggle={hideThemeToggle}
      revealMobileCtaOnScroll={revealMobileCtaOnScroll}
    />
  );
}

export function LandingNavbar(props: LandingNavbarProps = {}) {
  if (props.isAuthenticated !== undefined) {
    return (
      <LandingNavbarContent
        isAuthenticated={props.isAuthenticated}
        userEmail={props.userEmail ?? null}
        hideThemeToggle={props.hideThemeToggle}
        revealMobileCtaOnScroll={props.revealMobileCtaOnScroll}
      />
    );
  }
  return (
    <LandingNavbarWithAuth
      userEmail={props.userEmail}
      hideThemeToggle={props.hideThemeToggle}
      revealMobileCtaOnScroll={props.revealMobileCtaOnScroll}
    />
  );
}
