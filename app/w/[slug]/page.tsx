import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { toAbsoluteSiteUrl } from "@/config/site";
import { DesignerInvitation } from "@/components/designer/designer-invitation";
import type { DesignerCanvasContent } from "@/components/ops/designer-types";
import { InvitationDesktopStage } from "@/components/invitation/InvitationDesktopStage";
import { TrialBadgePill } from "@/components/invitation/TrialBadgePill";
import { TrialSoftLockScreen } from "@/components/invitation/TrialSoftLockScreen";
import { buildDesignerInviteValues } from "@/lib/designer-invite";
import { isLikelyCrawler, trackPublicWeddingView } from "@/lib/server/invite-limits";
import { getPublicWeddingBySlug } from "@/lib/server/public-wedding";
import { getWeddingTrialState, TRIAL_PUBLIC_VIEW_LIMIT } from "@/lib/server/trial";
import { formatWeddingDateParts } from "@/lib/utils";
import { toTemplateData } from "@/lib/wedding-data";
import { getTemplateMeta } from "@/templates/registry";
import { LiveTemplateRenderer } from "@/templates/LiveTemplateRenderer";

export const dynamic = "force-dynamic";

// metadata + page dùng chung một lần đọc DB; /w cũng hỗ trợ mẫu designer.
const getWeddingBySlug = cache((slug: string) =>
  getPublicWeddingBySlug(slug, { includeDesignerTemplate: true }),
);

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
  const title = `Thiệp cưới ${templateData.couple.groomName} & ${templateData.couple.brideName}`;
  const primaryEvent = wedding.events?.[0];
  const dateFormatted = formatWeddingDateParts(primaryEvent?.startsAt ?? wedding.content.date).dotDate;
  const venueFormatted = primaryEvent?.venueName || primaryEvent?.venueAddress || "";
  const description = venueFormatted
    ? `Hôn lễ diễn ra vào ${dateFormatted} tại ${venueFormatted}. Trân trọng kính mời bạn xem thiệp cưới và gửi lời chúc phúc.`
    : wedding.content.quote.trim() || `Trân trọng kính mời bạn đến chung vui cùng chúng tôi vào ngày ${dateFormatted}.`;

  const rawOgImage =
    wedding.photos.find((p) => p.kind === "og")?.url ??
    templateData.photos.heroUrl ??
    getTemplateMeta(wedding.templateId)?.coverImage;
  const ogImageUrl = rawOgImage ? toAbsoluteSiteUrl(rawOgImage) : undefined;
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
      images: ogImageUrl
        ? [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            type: inferOgImageType(ogImageUrl),
            alt: title,
          },
        ]
        : undefined,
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

  // Đếm lượt xem link chung cho bản dùng thử Standard (không tính crawler Zalo/Facebook/OG)
  if (trialState.mode === "trial_active") {
    const reqHeaders = await headers();
    const userAgent = reqHeaders.get("user-agent");
    if (!isLikelyCrawler(userAgent)) {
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

  const effectivePlan = trialState.effectivePlan;
  const trialPill =
    trialState.mode === "trial_active" ? (
      <TrialBadgePill daysRemaining={trialState.daysRemaining} />
    ) : null;

  if (wedding.designerTemplate) {
    const values = buildDesignerInviteValues({
      groomName: wedding.content.couple.groomName,
      brideName: wedding.content.couple.brideName,
      dateLabel: formatWeddingDateParts(wedding.content.date).dotDate,
      dateIso: wedding.content.date,
      events: wedding.events,
      guestName: null,
      salutation: "Trân trọng kính mời",
      designerFields: wedding.content.designerFields,
      hasGifts: Boolean(
        wedding.content.gift?.groomAccountNumber ||
        wedding.content.gift?.brideAccountNumber,
      ),
      hasPhotos: Boolean(wedding.photos?.length),
      photoCount: wedding.photos?.length ?? 0,
      hasMusic: true,
      musicTitle: "Nhạc nền",
      musicUrl: "/media/wedding.mp3",
    });
    const designerData = toTemplateData({
      templateId: wedding.templateId,
      plan: effectivePlan,
      weddingSlug: wedding.slug,
      content: wedding.content,
      events: wedding.events,
      photos: wedding.photos,
    });
    const coverPhoto =
      wedding.photos.find((p) => p.kind === "og")?.url ??
      designerData.photos.heroUrl ??
      designerData.photos.gallery[0]?.url ??
      null;
    const coupleLabel = `${wedding.content.couple.groomName} & ${wedding.content.couple.brideName}`;

    return (
      <>
        {trialPill}
        <InvitationDesktopStage
          coverPhotoUrl={coverPhoto}
          coupleLabel={coupleLabel}
          hasMusic={true}
          musicTitle="Nhạc nền"
        >
          <DesignerInvitation
            canvas={
              wedding.designerTemplate.canvas as unknown as DesignerCanvasContent
            }
            values={values}
            coupleLabel={coupleLabel}
            data={designerData}
            weddingSlug={wedding.slug}
            invitationMode="public"
            plan={effectivePlan}
            overrides={wedding.content.designerOverrides}
          />
        </InvitationDesktopStage>
      </>
    );
  }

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
