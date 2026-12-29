import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { toAbsoluteSiteUrl } from "@/config/site";
import { InvitationDesktopStage } from "@/components/invitation/InvitationDesktopStage";
import { FreeWatermarkBadge } from "@/components/invitation/FreeWatermarkBadge";
import { TrialBadgePill } from "@/components/invitation/TrialBadgePill";
import { TrialSoftLockScreen } from "@/components/invitation/TrialSoftLockScreen";
import { isLikelyCrawler, trackPublicWeddingView } from "@/lib/server/invite-limits";
import { getPublicWeddingBySlug } from "@/lib/server/public-wedding";
import {
  getWeddingTrialState,
  shouldCountViewForVisitor,
  TRIAL_PUBLIC_VIEW_LIMIT,
} from "@/lib/server/trial";
import { formatWeddingDateParts } from "@/lib/utils";
import { signOgInviteParams } from "@/lib/share-pin";
import { toTemplateData } from "@/lib/wedding-data";
import { LiveTemplateRenderer } from "@/templates/LiveTemplateRenderer";

export const dynamic = "force-dynamic";

// metadata + page dùng chung một lần đọc DB trong cùng request.
const getWeddingBySlug = cache((slug: string) => getPublicWeddingBySlug(slug));

function inferOgImageType(url: string): string | undefined {
  const lower = url.toLowerCase().split("?")[0];
  if (lower.includes("/api/og/") || lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return undefined;
}

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug).catch(() => null);

  if (!wedding) {
    return {
      title: "Không tìm thấy thiệp cưới",
      robots: { index: false, follow: false },
    };
  }

  const trialState = getWeddingTrialState(wedding);
  const templateData = toTemplateData({
    templateId: wedding.templateId,
    plan: trialState.effectivePlan,
    weddingSlug: wedding.slug,
    content: wedding.content,
    events: wedding.events,
    photos: wedding.photos,
  });
  const isBaoHyTemplate = wedding.templateId.replace(/_/g, "-") === "bao-hy-co-dien";
  const coupleDisplayTitle = isBaoHyTemplate
    ? `${templateData.couple.brideName} & ${templateData.couple.groomName}`
    : `${templateData.couple.groomName} & ${templateData.couple.brideName}`;
  const title = isBaoHyTemplate
    ? `Thiệp báo hỷ ${coupleDisplayTitle}`
    : `Thiệp cưới ${coupleDisplayTitle}`;
  const primaryEvent = wedding.events?.[0];
  const dateFormatted = formatWeddingDateParts(primaryEvent?.startsAt ?? wedding.content.date).dotDate;
  const venueFormatted = primaryEvent?.venueName || primaryEvent?.venueAddress || "";
  const description = venueFormatted
    ? isBaoHyTemplate
      ? `Tiệc báo hỷ diễn ra vào ${dateFormatted} tại ${venueFormatted}. Trân trọng kính mời bạn xem thiệp và gửi lời chúc phúc.`
      : `Hôn lễ diễn ra vào ${dateFormatted} tại ${venueFormatted}. Trân trọng kính mời bạn xem thiệp cưới và gửi lời chúc phúc.`
    : wedding.content.quote.trim() || `Trân trọng kính mời bạn đến chung vui cùng chúng tôi vào ngày ${dateFormatted}.`;

  const customRealPhoto =
    wedding.photos.find((p) => p.kind === "og")?.url ??
    templateData.photos.heroUrl;
  const buildSignedOgCardUrl = async () => {
    const cleanCouple = coupleDisplayTitle.trim().slice(0, 80) || "Thiệp cưới online";
    const cleanDate = dateFormatted.trim().slice(0, 20);
    const ogStyle = isBaoHyTemplate ? "bao-hy" : "olive";
    const sig = await signOgInviteParams({
      couple: cleanCouple,
      guest: "",
      date: cleanDate,
      style: ogStyle,
    });
    const qs = new URLSearchParams({
      couple: cleanCouple,
      guest: "",
      date: cleanDate,
      style: ogStyle,
      sig,
    });
    return toAbsoluteSiteUrl(`/api/og/invite?${qs.toString()}`);
  };
  const ogImageUrl = customRealPhoto
    ? toAbsoluteSiteUrl(customRealPhoto)
    : await buildSignedOgCardUrl();
  // Meta Messenger (facebookexternalhit) hay bỏ qua ảnh .webp -> kèm thêm thẻ PNG 1200x630 dự phòng
  const ogPngFallbackUrl =
    inferOgImageType(ogImageUrl) === "image/webp"
      ? await buildSignedOgCardUrl()
      : undefined;
  const ogImages = [
    {
      url: ogImageUrl,
      width: 1200,
      height: 630,
      type: inferOgImageType(ogImageUrl),
      alt: title,
    },
    ...(ogPngFallbackUrl
      ? [
          {
            url: ogPngFallbackUrl,
            width: 1200,
            height: 630,
            type: "image/png",
            alt: title,
          },
        ]
      : []),
  ];
  const pageUrl = toAbsoluteSiteUrl(`/w/${wedding.slug}`);

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      url: pageUrl,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImageUrl ? [ogImageUrl] : undefined,
    },
  };
}

export default async function PublicWeddingPage({ params }: PageProps) {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);

  if (!wedding) {
    notFound();
  }

  let trialState = getWeddingTrialState(wedding);

  // Phòng vệ cho thiệp phụ cũ chưa được kích hoạt (thiệp phụ mới tạo tự động nhận plan "pro")
  if (wedding.parentWeddingId && wedding.plan === "free") {
    return (
      <TrialSoftLockScreen
        reason="second_pending"
        groomName={wedding.content.couple.groomName}
        brideName={wedding.content.couple.brideName}
      />
    );
  }

  if (trialState.mode === "trial_expired_time") {
    return (
      <TrialSoftLockScreen
        reason="time"
        groomName={wedding.content.couple.groomName}
        brideName={wedding.content.couple.brideName}
      />
    );
  }

  if (trialState.mode === "trial_expired_views") {
    return (
      <TrialSoftLockScreen
        reason="views"
        groomName={wedding.content.couple.groomName}
        brideName={wedding.content.couple.brideName}
      />
    );
  }

  // Đếm lượt xem link chung cho bản dùng thử Standard (không tính crawler Zalo/Facebook/OG & khử trùng lặp 10 phút/IP)
  if (trialState.mode === "trial_active") {
    const reqHeaders = await headers();
    const userAgent = reqHeaders.get("user-agent");
    const viewerIp =
      reqHeaders.get("cf-connecting-ip") ??
      reqHeaders.get("x-real-ip") ??
      reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    if (!isLikelyCrawler(userAgent) && shouldCountViewForVisitor("public-w", wedding.id, viewerIp)) {
      if (trialState.publicViewsUsed < TRIAL_PUBLIC_VIEW_LIMIT - 2) {
        // Còn xa ngưỡng khóa 50 lượt: chạy nền qua ctx.waitUntil để không chặn TTFB SSR
        const trackPromise = trackPublicWeddingView(
          wedding.id,
          TRIAL_PUBLIC_VIEW_LIMIT,
        ).catch(() => undefined);
        try {
          const cf = getCloudflareContext();
          if (cf?.ctx?.waitUntil) {
            cf.ctx.waitUntil(trackPromise);
          } else {
            void trackPromise;
          }
        } catch {
          void trackPromise;
        }
        trialState = {
          ...trialState,
          publicViewsUsed: trialState.publicViewsUsed + 1,
        };
      } else {
        const viewResult = await trackPublicWeddingView(
          wedding.id,
          TRIAL_PUBLIC_VIEW_LIMIT,
        ).catch(() => ({ allowed: true, viewCount: trialState.publicViewsUsed }));

        if (!viewResult.allowed) {
          return (
            <TrialSoftLockScreen
              reason="views"
              groomName={wedding.content.couple.groomName}
              brideName={wedding.content.couple.brideName}
            />
          );
        }

        // Lượt xem thứ 50 (allowed === true) vẫn giữ nguyên trạng thái trial_active
        // để khách thứ 50 xem trọn vẹn; lượt thứ 51 mới kích hoạt khóa mềm.
        trialState = {
          ...trialState,
          publicViewsUsed: viewResult.viewCount,
        };
      }
    }
  }

  const effectivePlan = trialState.effectivePlan;
  const trialPill =
    trialState.mode === "trial_active" ? (
      <TrialBadgePill daysRemaining={trialState.daysRemaining} />
    ) : null;
  const showFreeWatermark =
    wedding.plan === "free" && trialState.mode !== "trial_active";

  const templateData = toTemplateData({
    templateId: wedding.templateId,
    plan: effectivePlan,
    weddingSlug: wedding.slug,
    content: wedding.content,
    events: wedding.events,
    photos: wedding.photos,
  });

  const coverPhoto =
    wedding.photos.find((p) => p.kind === "og")?.url ??
    templateData.photos.heroUrl ??
    templateData.photos.gallery[0]?.url ??
    null;
  const coupleLabel = `${wedding.content.couple.groomName} & ${wedding.content.couple.brideName}`;

  return (
    <>
      {trialPill}
      {showFreeWatermark && <FreeWatermarkBadge />}
      <InvitationDesktopStage
        coverPhotoUrl={coverPhoto}
        coupleLabel={coupleLabel}
        hasMusic={Boolean(templateData.music?.src)}
        musicTitle={templateData.music?.title}
      >
        <LiveTemplateRenderer
          templateId={wedding.templateId}
          data={templateData}
          weddingSlug={wedding.slug}
          invitationMode="public"
        />
      </InvitationDesktopStage>
    </>
  );
}
