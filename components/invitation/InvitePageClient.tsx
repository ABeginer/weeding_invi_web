"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { getInvite } from "@/lib/api";
import { invitationThemeCssVars } from "@/lib/theme";
import type {
  InviteResponse,
  TemplateData,
  WeddingContent,
  WeddingPhoto,
  WeddingPlan,
} from "@/lib/types";
import { toTemplateData } from "@/lib/wedding-data";
import { buildSalutation } from "@/lib/salutation-engine";
import { formatWeddingDateParts } from "@/lib/utils";
import { InvitationDesktopStage } from "./InvitationDesktopStage";
import { LiveTemplateRenderer } from "@/templates/LiveTemplateRenderer";

const GuestBoardingPass = dynamic(
  () => import("./GuestBoardingPass").then((mod) => mod.GuestBoardingPass),
  { ssr: false },
);

interface InvitePageClientProps {
  slug: string;
  weddingSlug?: string;
  templateId?: string;
  plan?: WeddingPlan;
  initialData: TemplateData;
  rawContent: WeddingContent;
  rawPhotos: WeddingPhoto[];
  guestExists: boolean;
  initialGuestName?: string | null;
  initialInvite?: InviteResponse | null;
}

export function InvitePageClient({
  slug,
  weddingSlug,
  templateId = "vuon-o-liu",
  plan = "free",
  initialData,
  rawContent,
  rawPhotos,
  guestExists,
  initialGuestName = null,
  initialInvite = null,
}: InvitePageClientProps) {
  // Dữ liệu khách đã được SSR truyền sẵn qua `initialInvite`; chỉ fetch khi thiếu.
  const [invite, setInvite] = React.useState<InviteResponse | null>(initialInvite);
  const [isInvitationOpened, setIsInvitationOpened] = React.useState(false);

  React.useEffect(() => {
    let fallbackTimer: number | null = null;
    const markOpenedNow = () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      setIsInvitationOpened(true);
    };
    const markOpenedDelayed = () => {
      if (fallbackTimer !== null) return;
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null;
        setIsInvitationOpened(true);
      }, 900);
    };
    const onRsvpUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ status?: string; plusOnes?: number; diet?: string | null }>).detail;
      if (!detail?.status) return;
      setInvite((prev) =>
        prev
          ? {
              ...prev,
              status: detail.status as InviteResponse["status"],
              plusOnes: typeof detail.plusOnes === "number" ? detail.plusOnes : prev.plusOnes,
              diet: (detail.diet ?? prev.diet) as InviteResponse["diet"],
            }
          : prev,
      );
    };

    window.addEventListener("inviwedd:cover-settled", markOpenedNow);
    window.addEventListener("inviwedd:open-envelope", markOpenedDelayed);
    window.addEventListener("inviwedd:rsvp-updated", onRsvpUpdated);
    return () => {
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      window.removeEventListener("inviwedd:cover-settled", markOpenedNow);
      window.removeEventListener("inviwedd:open-envelope", markOpenedDelayed);
      window.removeEventListener("inviwedd:rsvp-updated", onRsvpUpdated);
    };
  }, []);

  React.useEffect(() => {
    if (initialInvite) return;
    let cancelled = false;

    getInvite(slug)
      .then((res) => {
        if (!cancelled) setInvite(res);
      })
      .catch(() => {
        if (!cancelled) setInvite(null);
      });

    return () => {
      cancelled = true;
    };
  }, [initialInvite, slug]);

  const resolvedData = React.useMemo(() => {
    if (!invite) return initialData;
    return toTemplateData({
      templateId,
      plan,
      weddingSlug,
      content: rawContent,
      events: invite.events ?? initialData.events,
      photos: rawPhotos,
    });
  }, [initialData, invite, plan, rawContent, rawPhotos, templateId, weddingSlug]);

  const salutation = React.useMemo(
    () =>
      invite
        ? buildSalutation({
            guestName: invite.name,
            relationshipGroup: invite.relationshipGroup,
            customPronounHost: invite.customPronounHost,
            customPronounGuest: invite.customPronounGuest,
          })
        : null,
    [invite],
  );

  const displayData = React.useMemo(
    () =>
      salutation
        ? {
            ...resolvedData,
            ui: { ...resolvedData.ui, invitePrefix: salutation.invitePrefix },
          }
        : resolvedData,
    [resolvedData, salutation],
  );

  const guestLabel = salutation?.guestLabel ?? invite?.name ?? initialGuestName;

  if (!guestExists) {
    return (
      <div
        style={invitationThemeCssVars as React.CSSProperties}
        className="invitation-theme min-h-screen-dvh bg-inv-bg text-inv-ink"
      >
        <main className="mx-auto flex min-h-screen-dvh max-w-[500px] flex-col items-center justify-center bg-inv-bg px-6 py-12 text-center md:shadow-[0_0_50px_color-mix(in_srgb,var(--inv-olive-deep)_12%,transparent)]">
          <div className="w-full space-y-5 rounded-3xl border border-inv-olive/25 bg-inv-paper px-6 py-8">
            <p className="font-inv-serif text-xs font-medium uppercase tracking-[0.24em] text-inv-olive-btn">
              {initialData.ui.eyebrow}
            </p>
            <h1 className="font-inv-serif text-2xl font-semibold text-inv-ink">
              Liên kết thiệp mời không hợp lệ
            </h1>
            <p className="font-inv-serif text-sm leading-relaxed text-inv-text">
              Đường dẫn bạn vừa mở không tồn tại hoặc đã bị thu hồi. Bạn vẫn có
              thể xem thiệp mời chung và gửi lời chúc cho cô dâu chú rể.
            </p>
            {weddingSlug && (
              <div className="pt-2">
                <Link
                  href={`/w/${weddingSlug}`}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-inv-olive-btn px-7 font-inv-serif text-sm font-medium text-white transition-colors hover:bg-inv-olive-hover"
                >
                  Xem thiệp mời chung
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const coverPhoto =
    displayData.photos.heroUrl ||
    displayData.photos.gallery[0]?.url ||
    null;
  const coupleTitle = `${displayData.couple.groomName} & ${displayData.couple.brideName}`;

  const primaryEvent = displayData.events?.[0];
  const eventDate = primaryEvent?.startsAt ?? displayData.date;
  const eventTime = eventDate ? formatWeddingDateParts(eventDate).time : undefined;

  return (
    <InvitationDesktopStage
      coverPhotoUrl={coverPhoto}
      coupleLabel={coupleTitle}
      hasMusic={Boolean(displayData.music?.src)}
      musicTitle={displayData.music?.title}
    >
      <LiveTemplateRenderer
        templateId={templateId}
        data={displayData}
        inviteSlug={slug}
        weddingSlug={weddingSlug}
        invitationMode="personal"
        guestName={guestLabel}
        initialStatus={invite?.status ?? "pending"}
        initialPlusOnes={invite?.plusOnes ?? 0}
        initialDiet={invite?.diet ?? null}
        initialSongRequest={invite?.songRequest ?? null}
        initialRideNeeded={invite?.rideNeeded ?? false}
      />
      {isInvitationOpened && invite && invite.status === "accepted" && (
        <div id="the-moi-boarding-pass" className="w-full max-w-xl mx-auto px-4 sm:px-6 pt-6 pb-14">
          <GuestBoardingPass
            guestName={guestLabel ?? invite.name}
            slug={slug}
            tableNumber={invite.tableNumber}
            plusOnes={invite.plusOnes ?? 0}
            diet={invite.diet}
            weddingDate={eventDate}
            coupleTitle={coupleTitle}
            venueName={primaryEvent?.venueName}
            venueTime={eventTime}
            gift={displayData.hiddenSections?.includes("gift") ? undefined : displayData.gift}
            plan={plan}
          />
        </div>
      )}
    </InvitationDesktopStage>
  );
}
