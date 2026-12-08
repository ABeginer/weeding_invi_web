"use client";

import * as React from "react";
import { emptyGiftInfo } from "@/lib/types";
import { toTemplateData } from "@/lib/wedding-data";
import { TemplatePreviewRenderer } from "@/templates/TemplatePreviewRenderer";

interface PreviewState {
  templateId: string;
  groom: string;
  bride: string;
  groomSaintName?: string;
  brideSaintName?: string;
  date: string;
  quote: string;
  opened: boolean;
  guestName?: string;
  audioMuted?: boolean;
  groomParents?: string;
  brideParents?: string;
  eventLocation?: string;
  eventAddress?: string;
  mapUrl?: string;
  bank?: string;
  accountNumber?: string;
  accountName?: string;
  musicTrack?: string;
  coverPhotoUrl?: string | null;
  albumPhotos?: string[];
}

interface PreviewFrameProps extends Omit<PreviewState, "opened"> {
  initialOpened: boolean;
}

const MESSAGE_TYPE = "inviwedd:preview";
const READY_TYPE = "inviwedd:preview:ready";

function cleanString(value: unknown, max: number, fallback: string): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

/** Bọc renderer trong iframe; nội dung cập nhật qua postMessage, không reload. */
export function PreviewFrame({
  templateId,
  groom,
  bride,
  date,
  quote,
  initialOpened,
}: PreviewFrameProps) {
  const [state, setState] = React.useState<PreviewState>({
    templateId,
    groom,
    bride,
    groomSaintName: "",
    brideSaintName: "",
    date,
    quote,
    opened: initialOpened,
    guestName: "",
    audioMuted: false,
    groomParents: "",
    brideParents: "",
    eventLocation: "",
    eventAddress: "",
    mapUrl: "",
    bank: "",
    accountNumber: "",
    accountName: "",
    musicTrack: "default",
    coverPhotoUrl: null,
    albumPhotos: [],
  });

  React.useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      html, body, * {
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
      }
      html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar {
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
    `;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);

  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; payload?: Partial<PreviewState> } | null;
      if (!data || data.type !== MESSAGE_TYPE || !data.payload) return;

      const payload = data.payload;
      setState((previous) => ({
        templateId: cleanString(payload.templateId, 40, previous.templateId),
        groom: cleanString(payload.groom, 40, previous.groom),
        bride: cleanString(payload.bride, 40, previous.bride),
        groomSaintName:
          typeof payload.groomSaintName === "string"
            ? payload.groomSaintName.slice(0, 40)
            : previous.groomSaintName,
        brideSaintName:
          typeof payload.brideSaintName === "string"
            ? payload.brideSaintName.slice(0, 40)
            : previous.brideSaintName,
        date: cleanString(payload.date, 40, previous.date),
        quote: cleanString(payload.quote, 200, previous.quote),
        opened:
          typeof payload.opened === "boolean" ? payload.opened : previous.opened,
        guestName:
          typeof payload.guestName === "string" ? payload.guestName : previous.guestName,
        audioMuted:
          typeof payload.audioMuted === "boolean" ? payload.audioMuted : previous.audioMuted,
        groomParents:
          typeof payload.groomParents === "string" ? payload.groomParents : previous.groomParents,
        brideParents:
          typeof payload.brideParents === "string" ? payload.brideParents : previous.brideParents,
        eventLocation:
          typeof payload.eventLocation === "string" ? payload.eventLocation : previous.eventLocation,
        eventAddress:
          typeof payload.eventAddress === "string" ? payload.eventAddress : previous.eventAddress,
        mapUrl:
          typeof payload.mapUrl === "string"
            ? (/^https:\/\//i.test(payload.mapUrl.trim()) ? payload.mapUrl.trim() : "")
            : previous.mapUrl,
        bank:
          typeof payload.bank === "string" ? payload.bank : previous.bank,
        accountNumber:
          typeof payload.accountNumber === "string" ? payload.accountNumber : previous.accountNumber,
        accountName:
          typeof payload.accountName === "string" ? payload.accountName : previous.accountName,
        musicTrack:
          typeof payload.musicTrack === "string" ? payload.musicTrack : previous.musicTrack,
        coverPhotoUrl:
          payload.coverPhotoUrl === null || typeof payload.coverPhotoUrl === "string"
            ? payload.coverPhotoUrl
            : previous.coverPhotoUrl,
        albumPhotos: Array.isArray(payload.albumPhotos)
          ? payload.albumPhotos.filter((u): u is string => typeof u === "string").slice(0, 12)
          : previous.albumPhotos,
      }));
    };

    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: READY_TYPE }, window.location.origin);
    window.parent.postMessage({ type: "PREVIEW_READY" }, window.location.origin);

    return () => window.removeEventListener("message", onMessage);
  }, []);

  const data = React.useMemo(() => {
    const previewPhotos = [
      ...(state.coverPhotoUrl
        ? [
            {
              id: "preview-hero",
              weddingId: "preview",
              kind: "banner" as const,
              storageKey: "preview-hero",
              url: state.coverPhotoUrl,
              width: 1200,
              height: 1600,
              caption: "",
              position: 0,
              createdAt: "",
            },
          ]
        : []),
      ...(state.albumPhotos ?? []).map((url, idx) => ({
        id: `preview-gallery-${idx}`,
        weddingId: "preview",
        kind: "gallery" as const,
        storageKey: `preview-gallery-${idx}`,
        url,
        width: 1200,
        height: 1600,
        caption: "",
        position: idx + 1,
        createdAt: "",
      })),
    ];

    return toTemplateData({
      templateId: state.templateId,
      plan: "free",
      weddingSlug: "xem-truoc",
      content: {
        couple: {
          groomName: state.groom || "Chú rể",
          brideName: state.bride || "Cô dâu",
          groomSaintName: state.groomSaintName || undefined,
          brideSaintName: state.brideSaintName || undefined,
          groomFullName: "",
          brideFullName: "",
          groomParents: state.groomParents || "",
          brideParents: state.brideParents || "",
        },
        date: state.date,
        quote: state.quote,
        musicPreset:
          state.musicTrack && state.musicTrack !== "custom"
            ? (state.musicTrack as
              | "default"
              | "priority1"
              | "prio2"
              | "classic"
              | "garden"
              | "cheerful"
              | "moonlight"
              | "calm"
              | "beginning"
              | "sweet")
            : state.musicTrack === "custom"
              ? "custom"
              : "priority1",
        heroPhotoId: state.coverPhotoUrl ? "preview-hero" : null,
        groomPhotoId: null,
        bridePhotoId: null,
        gift: {
          ...emptyGiftInfo(),
          groomBankName: state.bank || "",
          groomAccountNumber: state.accountNumber || "",
          groomAccountName: state.accountName || "",
        },
      },
      events: state.eventLocation
        ? [
          {
            id: "preview-event-1",
            title: "Lễ Thành Hôn & Tiệc Cưới",
            startsAt: state.date,
            lunarDate: "",
            venueName: state.eventLocation,
            venueAddress: state.eventAddress || "",
            mapEmbedUrl: null,
            mapDirectionsUrl: state.mapUrl || null,
            position: 0,
          },
        ]
        : [],
      photos: previewPhotos,
    });
  }, [
    state.accountName,
    state.accountNumber,
    state.albumPhotos,
    state.bank,
    state.bride,
    state.brideParents,
    state.brideSaintName,
    state.coverPhotoUrl,
    state.date,
    state.eventAddress,
    state.eventLocation,
    state.groom,
    state.groomParents,
    state.groomSaintName,
    state.mapUrl,
    state.musicTrack,
    state.quote,
    state.templateId,
  ]);

  return (
    <div className="relative h-full w-full overflow-x-hidden overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <TemplatePreviewRenderer
        key={state.templateId}
        templateId={state.templateId}
        data={data}
        mode="preview"
        contained={true}
        viewport="phone"
        isOpened={state.opened}
        onOpenedChange={(opened) =>
          setState((previous) => ({ ...previous, opened }))
        }
        guestName={state.guestName || null}
        invitationMode={state.guestName ? "personal" : "public"}
        isMusicPlaying={!state.audioMuted}
        externalMusicControl={true}
      />
    </div>
  );
}
