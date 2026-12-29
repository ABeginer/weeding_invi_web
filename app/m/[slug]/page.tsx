import type { Metadata } from "next";
import { cache } from "react";
import { toAbsoluteSiteUrl } from "@/config/site";
import { FreeInviteLimit } from "@/components/invitation/FreeInviteLimit";
import { FreeWatermarkBadge } from "@/components/invitation/FreeWatermarkBadge";
import { GuestViewTracker } from "@/components/invitation/GuestViewTracker";
import { InvitePageClient } from "@/components/invitation/InvitePageClient";
import { TrialBadgePill } from "@/components/invitation/TrialBadgePill";
import { TrialSoftLockScreen } from "@/components/invitation/TrialSoftLockScreen";
import { FREE_INVITE_VIEW_LIMIT } from "@/lib/server/invite-limits";
import { buildSalutation } from "@/lib/salutation-engine";
import { signOgInviteParams } from "@/lib/share-pin";
import { getPublicWeddingByGuestSlug } from "@/lib/server/public-wedding";
import {
  getWeddingTrialState,
  TRIAL_EXPIRED_PERSONAL_VIEW_LIMIT,
} from "@/lib/server/trial";
import { formatWeddingDateParts } from "@/lib/utils";
import { createDefaultWeddingContent, toTemplateData } from "@/lib/wedding-data";
import { getTemplateMeta } from "@/templates/registry";

export const dynamic = "force-dynamic";

// metadata + page dùng chung một lần đọc DB trong cùng request.
const getWeddingByGuestSlug = cache(getPublicWeddingByGuestSlug);

function inferOgStyle(templateId: string): "olive" | "sage" | "blush" | "burgundy" | "bao-hy" {
  const normalized = templateId.replace(/_/g, "-");
  if (normalized === "bao-hy-co-dien") {
    return "bao-hy";
  }
  const meta = getTemplateMeta(templateId);
  const haystack = `${templateId} ${meta?.category ?? ""} ${meta?.subtitle ?? ""}`.toLowerCase();
  if (/truyen-thong|son-son|do|crimson|burgundy|hy|sen-ngoc|hoang-gia|co-tich|traditional/.test(haystack)) {
    return "burgundy";
  }
  if (/pastel|blush|hong|pink|hoa-dao|mua-thuong|lang-man|romantic|rose/.test(haystack)) {
    return "blush";
  }
  if (/sage|botanical|garden|vuon|xanh|la-xanh|eucalyptus/.test(haystack)) {
    return "sage";
  }
  return "olive";
}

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
  const wedding = await getWeddingByGuestSlug(slug).catch(() => null);
  const content = wedding?.content ?? createDefaultWeddingContent();
  const templateId = wedding?.templateId ?? "vuon-o-liu";
  const templateData = toTemplateData({
    templateId,
    plan: wedding?.plan ?? "free",
    weddingSlug: wedding?.slug,
    content,
    events: wedding?.events ?? [],
    photos: wedding?.photos ?? [],
  });

  const isBaoHyTemplate = templateId.replace(/_/g, "-") === "bao-hy-co-dien";
  const coupleDisplayTitle = isBaoHyTemplate
    ? `${templateData.couple.brideName} & ${templateData.couple.groomName}`
    : `${templateData.couple.groomName} & ${templateData.couple.brideName}`;
  const baseTitle = wedding
    ? isBaoHyTemplate
      ? `Thiệp báo hỷ ${coupleDisplayTitle}`
      : `Thiệp cưới ${coupleDisplayTitle}`
    : "Thiệp Cưới Online";
  // Mặc định hiển thị ảnh cưới thật của cặp đôi trên Zalo; chỉ sinh thẻ chữ /api/og/invite khi chủ thiệp bật rõ ràng (`shareGuestName === true`)
  // hoặc mẫu thiệp không có ảnh cưới (ví dụ thiệp giấy/chữ như Báo Hỷ Cổ Điển) để tránh rơi về ảnh cover 9:16 demo bị cắt hình & sai tên khách.
  const customRealPhoto =
    wedding?.photos.find((p) => p.kind === "og")?.url ??
    templateData.photos.heroUrl;
  const showGuestName =
    content.shareGuestName === true ||
    process.env.SHARE_SHOW_GUEST_NAME === "true" ||
    !customRealPhoto;
  const salutation =
    wedding && wedding.guestName?.trim()
      ? buildSalutation({
          guestName: wedding.guestName.trim(),
          relationshipGroup: wedding.guestSalutation.relationshipGroup,
          customPronounHost: wedding.guestSalutation.customPronounHost,
          customPronounGuest: wedding.guestSalutation.customPronounGuest,
        })
      : null;
  const ogPrefix = salutation?.invitePrefix || "Trân trọng kính mời";
  const title =
    wedding && showGuestName && wedding.guestName?.trim()
      ? `${baseTitle} — ${ogPrefix} ${wedding.guestName.trim()}`
      : baseTitle;

  const dateFormatted = formatWeddingDateParts(content.date).dotDate;
  const primaryEvent = wedding?.events?.[0];
  const venueFormatted = primaryEvent?.venueName ? `tại ${primaryEvent.venueName}` : "";
  const ceremonySummary = [dateFormatted, venueFormatted].filter(Boolean).join(" ");
  const eventLabel = isBaoHyTemplate ? "tiệc báo hỷ" : "lễ cưới";

  const trimmedQuote = content.quote?.trim() ?? "";
  const description = ceremonySummary
    ? `${ogPrefix} ${showGuestName && wedding?.guestName?.trim() ? wedding.guestName.trim() : "quý khách"} tham dự ${eventLabel} của ${coupleDisplayTitle} vào ngày ${ceremonySummary}.${trimmedQuote ? ` "${trimmedQuote.slice(0, 80)}"` : ""}`
    : trimmedQuote.length > 0
      ? trimmedQuote.slice(0, 160)
      : `${ogPrefix} quý khách tham dự ${eventLabel} của chúng tôi.`;

  const coupleLabel = coupleDisplayTitle;
  const dateLabel = content.date.slice(0, 10).split("-").reverse().join(".");
  const ogStyle = inferOgStyle(templateId);
  const rawOgImage =
    customRealPhoto ??
    getTemplateMeta(templateId)?.coverImage;
  const shouldUseDynamicOgCard =
    Boolean(wedding) && ((showGuestName && Boolean(wedding?.guestName)) || !customRealPhoto);
  const buildSignedOgCardUrl = async () => {
    const cleanCouple = coupleLabel.trim().slice(0, 80) || "Thiệp cưới online";
    const cleanGuest = (wedding?.guestName ?? "").trim().slice(0, 60);
    const cleanDate = dateLabel.trim().slice(0, 20);
    const cleanPrefix = ogPrefix.trim().slice(0, 60);
    const sig = await signOgInviteParams({
      couple: cleanCouple,
      guest: cleanGuest,
      date: cleanDate,
      style: ogStyle,
      ...(cleanGuest ? { prefix: cleanPrefix } : {}),
    });
    const qs = new URLSearchParams({
      couple: cleanCouple,
      guest: cleanGuest,
      date: cleanDate,
      style: ogStyle,
      ...(cleanGuest ? { prefix: cleanPrefix } : {}),
      sig,
    });
    return toAbsoluteSiteUrl(`/api/og/invite?${qs.toString()}`);
  };
  const ogImageUrl = shouldUseDynamicOgCard && wedding
    ? await buildSignedOgCardUrl()
    : rawOgImage
      ? toAbsoluteSiteUrl(rawOgImage)
      : undefined;
  // Meta Messenger (facebookexternalhit) hay bỏ qua ảnh .webp -> kèm thêm thẻ PNG 1200x630 dự phòng
  const ogPngFallbackUrl =
    wedding && ogImageUrl && inferOgImageType(ogImageUrl) === "image/webp"
      ? await buildSignedOgCardUrl()
      : undefined;
  const ogImages = [
    ...(ogImageUrl
      ? [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: title,
            type: inferOgImageType(ogImageUrl),
          },
        ]
      : []),
    ...(ogPngFallbackUrl
      ? [
          {
            url: ogPngFallbackUrl,
            width: 1200,
            height: 630,
            alt: title,
            type: "image/png",
          },
        ]
      : []),
  ];
  const pageUrl = toAbsoluteSiteUrl(`/m/${slug}`);

  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      url: pageUrl,
      images: ogImages.length > 0 ? ogImages : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImageUrl ? [ogImageUrl] : undefined,
    },
  };
}

export default async function PersonalInvitePage({ params }: PageProps) {
  const { slug } = await params;
  const wedding = await getWeddingByGuestSlug(slug).catch(() => null);
  const content = wedding?.content ?? createDefaultWeddingContent();
  const trialState = wedding ? getWeddingTrialState(wedding) : null;

  // Phòng vệ cho thiệp phụ cũ chưa được kích hoạt (thiệp phụ mới tạo tự động nhận plan "pro")
  if (wedding?.parentWeddingId && wedding.plan === "free") {
    return (
      <TrialSoftLockScreen
        reason="second_pending"
        groomName={content.couple.groomName}
        brideName={content.couple.brideName}
      />
    );
  }

  // Gói Standard dùng thử đã hết hạn: mỗi link khách mời chỉ được mở tối đa 10 lượt
  // (chống lợi dụng link riêng gắn tên chung thay link công khai).
  // Gói Free thường (không phải Standard dùng thử): mỗi link cá nhân tối đa 30 lượt.
  const isExpiredTrial = Boolean(wedding && trialState?.isLocked);
  const personalViewLimit = isExpiredTrial
    ? TRIAL_EXPIRED_PERSONAL_VIEW_LIMIT
    : FREE_INVITE_VIEW_LIMIT;

  if (
    wedding &&
    (isExpiredTrial || (!trialState?.isTrial && wedding.plan === "free")) &&
    typeof wedding.viewCount === "number" &&
    wedding.viewCount > personalViewLimit
  ) {
    const limitedData = toTemplateData({
      templateId: wedding.templateId,
      plan: "free",
      weddingSlug: wedding.slug,
      content,
      events: wedding.events,
      photos: wedding.photos,
    });
    return (
      <FreeInviteLimit
        data={limitedData}
        inviteSlug={slug}
        weddingSlug={wedding.slug}
        guestName={wedding.guestName}
        initialStatus={wedding.rsvpStatus}
        initialPlusOnes={wedding.plusOnes}
        initialDiet={wedding.diet}
        initialSongRequest={wedding.songRequest}
        initialRideNeeded={wedding.rideNeeded}
      />
    );
  }

  const effectivePlan = trialState?.effectivePlan ?? wedding?.plan ?? "free";
  const shouldTrackPersonalViews = Boolean(wedding);
  const trialPill =
    trialState?.mode === "trial_active" ? (
      <TrialBadgePill daysRemaining={trialState.daysRemaining} />
    ) : null;
  const showFreeWatermark = Boolean(
    wedding && wedding.plan === "free" && trialState?.mode !== "trial_active",
  );

  const initialData = toTemplateData({
    templateId: wedding?.templateId ?? "vuon-o-liu",
    plan: effectivePlan,
    weddingSlug: wedding?.slug,
    content,
    events: wedding?.events ?? [],
    photos: wedding?.photos ?? [],
  });

  const initialInvite = wedding
    ? {
      name: wedding.guestName,
      status: wedding.rsvpStatus,
      plusOnes: wedding.plusOnes,
      diet: wedding.diet,
      songRequest: wedding.songRequest,
      rideNeeded: wedding.rideNeeded,
      tableNumber: wedding.tableNumber,
      relationshipGroup: wedding.guestSalutation.relationshipGroup,
      customPronounHost: wedding.guestSalutation.customPronounHost,
      customPronounGuest: wedding.guestSalutation.customPronounGuest,
      dietaryPreference: wedding.dietaryPreference,
      events: wedding.events,
    }
    : null;

  return (
    <>
      {trialPill}
      {showFreeWatermark && <FreeWatermarkBadge />}
      {shouldTrackPersonalViews && <GuestViewTracker slug={slug} />}
      <InvitePageClient
        slug={slug}
        weddingSlug={wedding?.slug}
        templateId={wedding?.templateId}
        plan={effectivePlan}
        initialData={initialData}
        rawContent={content}
        rawPhotos={wedding?.photos ?? []}
        guestExists={Boolean(wedding)}
        initialGuestName={wedding?.guestName ?? null}
        initialInvite={initialInvite}
      />
    </>
  );
}
