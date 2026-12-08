"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@auth0/nextjs-auth0";
import { ArrowRight, Check, ChevronsDown, Crown, Diamond, Monitor, Music2, Pause } from "lucide-react";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { useBrandTheme } from "@/components/theme/ThemeProvider";
import { LANDING_COPY } from "@/config/landing";
import { isTemplateAllowedForPlan } from "@/config/plans";
import { AUTH0_EMAIL_CLAIM, SITE_LINKS } from "@/config/site";
import { listWeddings, syncMe } from "@/lib/api";
import type { TemplateData, WeddingPlan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TemplatePreviewRenderer } from "@/templates/TemplatePreviewRenderer";
import type { WeddingTemplateMeta } from "@/templates/types";
import { globalAudio } from "@/lib/global-audio";
import { DemoToolbar } from "./demo-toolbar";
import type { DemoViewportMode } from "./view-switcher";

const PaymentTransferModal = dynamic(
  () => import("@/components/landing/pricing-modals").then((m) => m.PaymentTransferModal),
  { ssr: false },
);
const PlanUpgradeModal = dynamic(
  () => import("@/components/landing/pricing-modals").then((m) => m.PlanUpgradeModal),
  { ssr: false },
);

interface TemplateDemoViewerProps {
  template: WeddingTemplateMeta;
  demoData: TemplateData;
  isAuthenticated: boolean;
  userEmail?: string | null;
  /** Chế độ nhúng cho card/popup trang chủ: chỉ render nội dung thiệp, không toolbar. */
  embed?: boolean;
  /** Mở sẵn thiệp (bỏ qua bìa) — tiện cho QA/chụp ảnh, cùng quy ước với /tao-thiep/preview. */
  initialOpened?: boolean;
  /** Tắt hoàn toàn audio bên trong khung xem thử khi đã có thanh Nav Bar điều khiển nhạc ngoài */
  externalAudio?: boolean;
}

function getDemoPlanBadgeClasses(plan: WeddingPlan): string {
  if (plan === "free") {
    return "border-sage bg-surface text-text";
  }
  if (plan === "pro") {
    return "border-accent bg-accent text-accent-fg font-semibold";
  }
  return "border-vip-border bg-vip-bg text-vip-fg font-semibold";
}

function EmbedTemplateDemoViewer({
  template,
  demoData,
  initialOpened = false,
}: {
  template: WeddingTemplateMeta;
  demoData: TemplateData;
  initialOpened?: boolean;
}) {
  const [isOpened, setIsOpened] = React.useState(initialOpened);
  const embedScrollRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "inviwedd:demo:set-opened") {
        setIsOpened(Boolean(e.data.opened));
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <div
      ref={embedScrollRef}
      className="landing-theme relative h-full w-full overflow-x-hidden overflow-y-auto bg-bg text-text [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
    >
      <style>{`
        html,
        body,
        * {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        html::-webkit-scrollbar,
        body::-webkit-scrollbar,
        *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        html, body {
          height: 100% !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
      `}</style>
      <TemplatePreviewRenderer
        key={`${template.id}-embed`}
        templateId={template.id}
        data={demoData}
        mode="demo"
        contained={true}
        viewport="phone"
        experienceMode="card-preview"
        scrollContainerRef={embedScrollRef}
        isOpened={isOpened}
        onOpenedChange={(nextOpened) => {
          setIsOpened(nextOpened);
          try {
            window.parent?.postMessage(
              { type: "inviwedd:demo:opened", opened: nextOpened },
              window.location.origin,
            );
          } catch { }
        }}
        externalMusicControl
        disableAudio={true}
        enableAutoScroll={true}
      />
    </div>
  );
}

export function TemplateDemoViewer(props: TemplateDemoViewerProps) {
  const searchParams = useSearchParams();
  const embed = props.embed ?? searchParams.get("embed") === "1";
  const initialOpened = props.initialOpened ?? searchParams.get("opened") === "1";
  const externalAudio =
    props.externalAudio ?? (searchParams.get("externalAudio") === "1" || embed);

  if (embed) {
    return (
      <EmbedTemplateDemoViewer
        template={props.template}
        demoData={props.demoData}
        initialOpened={initialOpened}
      />
    );
  }
  return (
    <FullTemplateDemoViewer
      {...props}
      embed={embed}
      initialOpened={initialOpened}
      externalAudio={externalAudio}
    />
  );
}

function FullTemplateDemoViewer({
  template,
  demoData,
  isAuthenticated,
  userEmail = null,
  initialOpened = false,
}: TemplateDemoViewerProps) {
  const router = useRouter();
  const { user } = useUser();
  const clientEmail = React.useMemo(() => {
    const record = user as Record<string, unknown> | null | undefined;
    const raw = record?.email ?? record?.[AUTH0_EMAIL_CLAIM];
    return typeof raw === "string" && raw.trim() ? raw.trim() : null;
  }, [user]);
  const resolvedEmail = clientEmail ?? userEmail;
  const resolvedAuthenticated = Boolean(user) || isAuthenticated;

  const { setSessionInfo, adoptAccountTheme } = useBrandTheme();
  const [viewport, setViewport] = React.useState<DemoViewportMode>("phone");
  // Tránh tải đồng thời iframe và bản render trực tiếp: null trước hydration -> chọn nhánh theo (min-width: 768px)
  const [isDesktopViewport, setIsDesktopViewport] = React.useState<boolean | null>(null);
  const [isOpened, setIsOpened] = React.useState(initialOpened);
  const [phoneAutoScrolling, setPhoneAutoScrolling] = React.useState(false);
  const [fetchedUserPlan, setFetchedUserPlan] = React.useState<WeddingPlan>("free");
  const userPlan: WeddingPlan = resolvedAuthenticated ? fetchedUserPlan : "free";
  const [upgradeOpen, setUpgradeOpen] = React.useState(false);
  const [paymentPlan, setPaymentPlan] = React.useState<Exclude<WeddingPlan, "free"> | null>(null);

  const phoneScrollRef = React.useRef<HTMLDivElement | null>(null);
  const pendingRatioRef = React.useRef<number | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const syncViewport = () => setIsDesktopViewport(mq.matches);
    syncViewport();
    mq.addEventListener("change", syncViewport);
    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  // Dừng sạch âm thanh khi rời trang xem thử
  React.useEffect(() => {
    return () => {
      globalAudio.stop();
    };
  }, []);

  const iframeSrc = React.useMemo(
    () =>
      `/mau/${encodeURIComponent(template.id)}?embed=1${initialOpened ? "&opened=1" : ""}&externalAudio=1`,
    [template.id, initialOpened],
  );

  const defaultMusicSrc = template.defaultMusic?.src;

  const handleMobileOpenedChange = React.useCallback(
    (nextOpened: boolean) => {
      setIsOpened(nextOpened);
      if (nextOpened && !globalAudio.isPlaying() && defaultMusicSrc) {
        globalAudio.play(defaultMusicSrc, { volume: 0.55 }).catch(() => {});
      }
    },
    [defaultMusicSrc],
  );

  // Nhận thông điệp mở thiệp & trạng thái auto-scroll (cả từ iframe trên Desktop lẫn CustomEvent trực tiếp trên Mobile)
  React.useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "inviwedd:demo:opened") {
        setIsOpened(Boolean(e.data.opened));
        if (e.data.opened && !globalAudio.isPlaying() && template.defaultMusic?.src) {
          globalAudio.play(template.defaultMusic.src, { volume: 0.55 }).catch(() => {});
        }
      } else if (e.data?.type === "inviwedd:demo:autoscroll") {
        setPhoneAutoScrolling(Boolean(e.data.isAutoScrolling));
      }
    };
    const handleDirectAutoScrollChange = (e: Event) => {
      const custom = e as CustomEvent<{ isAutoScrolling?: boolean }>;
      setPhoneAutoScrolling(Boolean(custom.detail?.isAutoScrolling));
    };
    window.addEventListener("message", handleMessage);
    window.addEventListener("inviwedd:autoscroll-state-change", handleDirectAutoScrollChange);
    return () => {
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("inviwedd:autoscroll-state-change", handleDirectAutoScrollChange);
    };
  }, [template.defaultMusic?.src]);

  const handleTogglePhoneAutoScroll = () => {
    const nextPaused = phoneAutoScrolling;
    setPhoneAutoScrolling(!nextPaused);
    if (isDesktopViewport === false) {
      try {
        window.dispatchEvent(new CustomEvent("inviwedd:toggle-autoscroll"));
      } catch { }
      return;
    }
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "inviwedd:preview:set-autoscroll", paused: nextPaused },
        window.location.origin,
      );
    } catch { }
  };

  React.useEffect(() => {
    setSessionInfo({ isAuthenticated: resolvedAuthenticated, email: resolvedEmail });
  }, [resolvedAuthenticated, resolvedEmail, setSessionInfo]);

  React.useEffect(() => {
    if (!resolvedAuthenticated) {
      return;
    }

    let cancelled = false;

    syncMe()
      .then((profile) => {
        if (cancelled) return;
        setSessionInfo({
          isAuthenticated: true,
          email: profile.email ?? resolvedEmail,
        });
        if (profile.theme) {
          adoptAccountTheme(profile.theme);
        }
      })
      .catch(() => { });

    listWeddings()
      .then((weddings) => {
        if (cancelled) return;
        if (weddings.some((w) => w.plan === "vip")) setFetchedUserPlan("vip");
        else if (weddings.some((w) => w.plan === "pro")) setFetchedUserPlan("pro");
        else setFetchedUserPlan("free");
      })
      .catch(() => {
        if (!cancelled) setFetchedUserPlan("free");
      });

    return () => {
      cancelled = true;
    };
  }, [adoptAccountTheme, resolvedAuthenticated, resolvedEmail, setSessionInfo]);

  const handleViewportChange = (next: DemoViewportMode) => {
    if (next === viewport) return;

    if (viewport === "phone") {
      const scroller = phoneScrollRef.current;
      if (scroller && scroller.scrollHeight > scroller.clientHeight) {
        pendingRatioRef.current =
          scroller.scrollTop / (scroller.scrollHeight - scroller.clientHeight);
      } else {
        pendingRatioRef.current = 0;
      }
    } else {
      const maxWindowScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      pendingRatioRef.current =
        maxWindowScroll > 0 ? window.scrollY / maxWindowScroll : 0;
    }

    setViewport(next);
  };

  React.useEffect(() => {
    const ratio = pendingRatioRef.current;
    if (ratio === null) return;

    let frameTwo = 0;
    const frameOne = window.requestAnimationFrame(() => {
      frameTwo = window.requestAnimationFrame(() => {
        if (viewport === "phone") {
          window.scrollTo({ top: 0, behavior: "auto" });
          const scroller = phoneScrollRef.current;
          if (scroller && scroller.scrollHeight > scroller.clientHeight) {
            scroller.scrollTo({
              top: ratio * (scroller.scrollHeight - scroller.clientHeight),
              behavior: "auto",
            });
          }
        } else {
          const maxWindowScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
          );
          if (maxWindowScroll > 0) {
            window.scrollTo({ top: ratio * maxWindowScroll, behavior: "auto" });
          }
        }
        pendingRatioRef.current = null;
      });
    });

    return () => {
      window.cancelAnimationFrame(frameOne);
      if (frameTwo) window.cancelAnimationFrame(frameTwo);
    };
  }, [viewport]);

  const handleUseTemplate = () => {
    if (template.isPlaceholder) {
      setPaymentPlan("vip");
      return;
    }

    if (template.plan === "free" || template.plan === "pro") {
      router.push(
        `${SITE_LINKS.createWedding}?template=${encodeURIComponent(template.id)}`,
      );
      return;
    }

    if (!isTemplateAllowedForPlan(userPlan, template.plan)) {
      setUpgradeOpen(true);
      return;
    }

    const destination = `${SITE_LINKS.createWedding}?template=${encodeURIComponent(template.id)}`;
    router.push(destination);
  };

  const isLockedForUser =
    template.plan === "vip" && !isTemplateAllowedForPlan(userPlan, template.plan);
  const toolbarCtaLabel = isLockedForUser
    ? `Mở khóa gói ${LANDING_COPY.templates.planBadges[template.plan]}`
    : template.plan === "pro" && userPlan === "free"
      ? "Dùng thử mẫu Standard (5 ngày)"
      : LANDING_COPY.demo.useNowLabel;

  return (
    <div className="landing-theme min-h-screen-dvh bg-bg pb-20 text-text md:pb-10">
      <DemoToolbar
        template={template}
        viewport={viewport}
        isAuthenticated={resolvedAuthenticated}
        userEmail={resolvedEmail}
        ctaLabel={toolbarCtaLabel}
        onViewportChange={handleViewportChange}
        onUseTemplate={handleUseTemplate}
      />

      <main
        className={cn(
          "mx-auto max-w-6xl md:px-6 md:py-4",
          viewport === "phone" ? "px-0 py-0 sm:px-6 sm:py-3" : "px-3 py-3 sm:px-6",
        )}
      >
        {template.isPlaceholder ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-border bg-surface px-6 py-12 text-center shadow-2xl">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-accent-soft text-text">
              <Diamond className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold text-accent-text">
              {LANDING_COPY.demo.vipComingSoonTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-muted">
              {LANDING_COPY.demo.vipComingSoonBody}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setPaymentPlan("vip")}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Crown className="h-4 w-4" aria-hidden="true" />
                <span>{LANDING_COPY.planUpgradeModal.chooseVipLabel}</span>
              </button>
              <Link
                href={SITE_LINKS.templatesAnchor}
                className="inline-flex h-11 items-center justify-center rounded-full border border-text bg-transparent px-6 text-sm font-medium text-text transition-colors hover:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {LANDING_COPY.demo.backHomeLabel}
              </Link>
            </div>
          </div>
        ) : viewport === "phone" ? (
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 md:grid-cols-12 md:gap-8 md:px-1 lg:gap-10">
            {/* Cột trái trên desktop: Giới thiệu mẫu thiệp đang xem thử (ẩn trên mobile để giữ nguyên giao diện mobile) */}
            <aside className="hidden space-y-4 text-left md:col-span-7 md:block md:pt-1">
              <div className="inline-flex items-center rounded-full border border-border bg-surface px-3.5 py-1">
                <span className="text-[11px] font-medium tracking-[0.16em] text-accent-text uppercase">
                  {LANDING_COPY.demo.previewEyebrow}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      getDemoPlanBadgeClasses(template.plan),
                    )}
                  >
                    {LANDING_COPY.templates.planBadges[template.plan]}
                  </span>
                  <span className="text-xs font-medium tracking-[0.16em] text-text-muted uppercase">
                    {template.subtitle}
                  </span>
                </div>

                <h2 className="font-display text-3xl leading-[1.1] font-semibold tracking-tight text-accent-text lg:text-4xl">
                  {template.name}
                </h2>
              </div>

              <p className="max-w-lg text-sm leading-relaxed text-text sm:text-base">
                {template.description}
              </p>

              <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
                <div className="grid grid-cols-1 gap-3 border-b border-border pb-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.14em] text-text-muted uppercase">
                      {LANDING_COPY.demo.sampleCoupleLabel}
                    </p>
                    <p className="mt-1 font-display text-lg font-semibold text-accent-text">
                      {demoData.couple.groomName} &amp; {demoData.couple.brideName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.14em] text-text-muted uppercase">
                      {LANDING_COPY.demo.musicTrackLabel}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-text">
                      <Music2
                        className="h-3.5 w-3.5 shrink-0 text-accent-text"
                        aria-hidden="true"
                      />
                      <span>{template.defaultMusic.title}</span>
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium tracking-[0.14em] text-text-muted uppercase">
                    {LANDING_COPY.demo.highlightsTitle}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-text sm:text-sm">
                    {LANDING_COPY.demo.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-sage"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleUseTemplate}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 text-xs font-semibold text-accent-fg shadow-md transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:h-11 sm:text-sm"
                >
                  <span>{LANDING_COPY.demo.useNowLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => handleViewportChange("desktop")}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-text bg-transparent px-5 text-xs font-medium text-text transition-colors hover:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:h-11 sm:text-sm"
                >
                  <Monitor className="h-4 w-4" aria-hidden="true" />
                  <span>{LANDING_COPY.demo.switchToDesktopLabel}</span>
                </button>
              </div>

              <p className="text-xs tracking-wide text-text-muted">
                {LANDING_COPY.hero.phoneHelperHint}
              </p>
            </aside>

            {/* Cột phải trên desktop (Khung điện thoại) / Toàn màn hình trên mobile (không đóng khung viền đen) */}
            <div className="flex w-full flex-col items-center md:col-span-5 md:items-end">
              {isDesktopViewport === null ? (
                <div className="flex h-[calc(100dvh-132px)] w-full max-w-[352px] items-center justify-center bg-bg md:h-[min(740px,calc(100dvh-104px))] md:rounded-[44px] md:border md:border-border">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#B89B72] border-t-transparent" />
                </div>
              ) : isDesktopViewport ? (
                <div className="w-full max-w-[352px] md:w-auto md:max-w-none">
                  <PhoneFrame
                    scrollRef={phoneScrollRef}
                    enableFloat={false}
                    lockedScroll={false}
                    desktopOffsetPx={104}
                  >
                    <iframe
                      ref={iframeRef}
                      src={iframeSrc}
                      title={`Xem trước mẫu ${template.name}`}
                      className="h-full w-full border-0 select-auto block bg-bg"
                    />
                  </PhoneFrame>
                  {isOpened && (
                    <div className="mt-3 flex justify-center">
                      <button
                        type="button"
                        onClick={handleTogglePhoneAutoScroll}
                        aria-pressed={phoneAutoScrolling}
                        className={cn(
                          "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-2xs transition-colors",
                          phoneAutoScrolling
                            ? "border-[#C8AD7F] bg-[#1F1D1A] text-[#F2D488]"
                            : "border-border bg-surface text-text hover:bg-surface-alt",
                        )}
                      >
                        {phoneAutoScrolling ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronsDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{phoneAutoScrolling ? "Tạm dừng cuộn" : "Cuộn tự động"}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={cn(
                    "relative w-full bg-bg",
                    !isOpened
                      ? "h-[calc(100dvh-124px)] overflow-hidden"
                      : "min-h-[calc(100dvh-124px)] overflow-visible pb-6",
                  )}
                >
                  <TemplatePreviewRenderer
                    key={`${template.id}-mobile-direct`}
                    templateId={template.id}
                    data={demoData}
                    mode="demo"
                    contained={!isOpened}
                    viewport="phone"
                    experienceMode="card-preview"
                    isOpened={isOpened}
                    onOpenedChange={handleMobileOpenedChange}
                    externalMusicControl
                    disableAudio={true}
                    enableAutoScroll={true}
                  />
                  {isOpened && (
                    <button
                      type="button"
                      onClick={handleTogglePhoneAutoScroll}
                      aria-pressed={phoneAutoScrolling}
                      className={cn(
                        "fixed right-3.5 bottom-[calc(74px+env(safe-area-inset-bottom,0px))] z-40 inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-md transition-colors",
                        phoneAutoScrolling
                          ? "border-[#C8AD7F] bg-[#1F1D1A]/95 text-[#F2D488]"
                          : "border-border bg-surface/95 text-text",
                      )}
                    >
                      {phoneAutoScrolling ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronsDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{phoneAutoScrolling ? "Tạm dừng" : "Tự cuộn"}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{ transform: "translate3d(0,0,0)" }}
            className={cn(
              "relative mx-auto w-full max-w-[1040px] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl",
              !isOpened
                ? "h-[min(620px,calc(100dvh-100px))]"
                : "min-h-[max(680px,calc(100dvh-100px))]",
            )}
          >
            <TemplatePreviewRenderer
              key={`${template.id}-desktop`}
              templateId={template.id}
              data={demoData}
              mode="demo"
              contained={false}
              viewport="desktop"
              isOpened={isOpened}
              onOpenedChange={(nextOpened) => {
                setIsOpened(nextOpened);
                if (nextOpened && !globalAudio.isPlaying() && template.defaultMusic?.src) {
                  globalAudio.play(template.defaultMusic.src, { volume: 0.55 }).catch(() => {});
                }
                try {
                  iframeRef.current?.contentWindow?.postMessage(
                    { type: "inviwedd:demo:set-opened", opened: nextOpened },
                    window.location.origin,
                  );
                } catch { }
              }}
              externalMusicControl
              disableAudio={true}
              enableAutoScroll={true}
            />
          </div>
        )}
      </main>

      <PlanUpgradeModal
        template={upgradeOpen ? template : null}
        onClose={() => setUpgradeOpen(false)}
        onSelectPlan={(plan) => setPaymentPlan(plan)}
      />

      <PaymentTransferModal
        plan={paymentPlan}
        onClose={() => setPaymentPlan(null)}
      />
    </div>
  );
}
