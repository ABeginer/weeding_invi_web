"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Check, CheckCircle2, Lock, Send, X, XCircle } from "lucide-react";
import { submitRsvp, submitWish } from "@/lib/api";
import { WishMarquee } from "@/components/invitation/WishMarquee";
import { WishOverlay } from "@/components/invitation/WishOverlay";
import type { GuestDiet, GuestStatus, TemplateData } from "@/lib/types";
import { cn, formatWeddingDateParts } from "@/lib/utils";
import { isTurnstileEnabled, TurnstileWidget } from "@/components/TurnstileWidget";
import type { TemplateRenderMode } from "../types";
import type { TemplateTone } from "./TemplateOverlays";

const GuestBoardingPass = dynamic(
  () =>
    import("@/components/invitation/GuestBoardingPass").then(
      (mod) => mod.GuestBoardingPass,
    ),
  { ssr: false },
);

export interface TemplateRsvpCustomTheme {
  isDark: boolean;
  wrap?: string;
  eyebrow?: string;
  heading?: string;
  subtext?: string;
  card?: string;
  input?: string;
  primaryBtn?: string;
  outlineBtn?: string;
  alert?: string;
  badge?: string;
  optionBg: string;
  optionColor: string;
}

interface TemplateRsvpSectionProps {
  data: TemplateData;
  mode: TemplateRenderMode;
  tone: TemplateTone;
  customTheme?: TemplateRsvpCustomTheme;
  contained?: boolean;
  inviteSlug?: string;
  weddingSlug?: string;
  invitationMode?: "personal" | "public";
  guestName?: string | null;
  initialStatus?: GuestStatus;
  initialPlusOnes?: number;
  initialDiet?: GuestDiet | null;
  initialSongRequest?: string | null;
  initialRideNeeded?: boolean;
  onRsvpSuccess?: (choice: "accepted" | "declined") => void;
}

const MAX_WISH_LENGTH = 500;
const ATTENDEE_OPTIONS = Array.from({ length: 11 }, (_, idx) => idx + 1);

export function TemplateRsvpSection({
  data,
  mode,
  tone,
  customTheme,
  contained = false,
  inviteSlug,
  weddingSlug,
  invitationMode = "personal",
  guestName,
  initialStatus = "pending",
  initialPlusOnes = 0,
  initialDiet = "meat",
  initialSongRequest = "",
  onRsvpSuccess,
}: TemplateRsvpSectionProps) {
  const isReadOnlyPreview = mode === "demo" || mode === "preview";
  const isPublicRsvpEnabled = data.allowPublicRsvp === true && data.plan !== "free";
  const isPublicMode = !isReadOnlyPreview && invitationMode === "public" && !isPublicRsvpEnabled;
  const isNameLocked =
    invitationMode !== "public" &&
    !isPublicMode &&
    !isReadOnlyPreview &&
    Boolean(guestName && guestName.trim().length > 0);
  const effectiveWeddingSlug = weddingSlug ?? data.weddingSlug;

  // Khóa thực đơn theo cấu hình thiệp (dashboard → "Thực đơn"):
  //   "meat"/"veg" chỉ cho đúng một lựa chọn, "both" mới cho khách chọn.
  // Cùng quy tắc với RsvpWishBlock để hai hệ template không lệch nhau.
  const mealMode = data.mealMode ?? "meat";
  const dietOptions =
    mealMode === "both"
      ? [
        { value: "meat" as const, label: "Mặn" },
        { value: "veg" as const, label: "Chay" },
      ]
      : mealMode === "veg"
        ? [{ value: "veg" as const, label: "Chay" }]
        : [{ value: "meat" as const, label: "Mặn" }];

  const [status, setStatus] = React.useState<GuestStatus>(initialStatus);
  const [selectedChoice, setSelectedChoice] = React.useState<
    "accepted" | "declined" | null
  >(initialStatus !== "pending" ? initialStatus : null);
  const [plusOnes, setPlusOnes] = React.useState<number>(initialPlusOnes);
  const [diet, setDiet] = React.useState<GuestDiet | null>(
    initialDiet ?? (mealMode === "veg" ? "veg" : "meat"),
  );
  const [songRequest, setSongRequest] = React.useState<string>(initialSongRequest ?? "");

  const [isEditingRsvp, setIsEditingRsvp] = React.useState(
    initialStatus === "pending",
  );
  const [walkInGuest, setWalkInGuest] = React.useState<{
    slug: string;
    name: string;
  } | null>(null);

  const [name, setName] = React.useState(guestName ?? (isReadOnlyPreview ? (data.ui.defaultGuestName ?? "") : ""));
  const [message, setMessage] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const formLoadedAtRef = React.useRef<number>(0);
  React.useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const [turnstileResetSignal, setTurnstileResetSignal] = React.useState(0);

  const [submitting, setSubmitting] = React.useState<"rsvp" | "wish" | null>(null);
  const [rsvpFeedback, setRsvpFeedback] = React.useState<{
    choice: "accepted" | "declined";
    plusOnes: number;
    diet: GuestDiet | null;
    wishIncluded: boolean;
  } | null>(null);
  const [rsvpError, setRsvpError] = React.useState<string | null>(null);
  const [wishError, setWishError] = React.useState<string | null>(null);
  const [publicWishSent, setPublicWishSent] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setStatus(initialStatus);
      setSelectedChoice(initialStatus !== "pending" ? initialStatus : null);
      setIsEditingRsvp(initialStatus === "pending");
    });
    return () => {
      active = false;
    };
  }, [initialStatus]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setPlusOnes(initialPlusOnes);
    });
    return () => {
      active = false;
    };
  }, [initialPlusOnes]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setDiet(
        mealMode === "both"
          ? initialDiet
          : mealMode === "veg"
            ? "veg"
            : "meat",
      );
    });
    return () => {
      active = false;
    };
  }, [initialDiet, mealMode]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (guestName) setName(guestName);
    });
    return () => {
      active = false;
    };
  }, [guestName]);

  const clearAlerts = () => {
    setRsvpError(null);
    setWishError(null);
  };

  const getActiveSlug = (trimmedName: string): string | undefined => {
    if (inviteSlug) return inviteSlug;
    if (walkInGuest && walkInGuest.name === trimmedName) return walkInGuest.slug;
    return undefined;
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setRsvpFeedback(null);

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setRsvpError("Vui lòng nhập Họ và tên trước khi gửi xác nhận.");
      return;
    }
    if (trimmedName.length > 100) {
      setRsvpError("Họ và tên tối đa 100 ký tự.");
      return;
    }
    if (!selectedChoice) {
      setRsvpError("Vui lòng chọn bạn sẽ tham dự hay không.");
      return;
    }
    if (selectedChoice === "accepted") {
      const attendeesCount = plusOnes + 1;
      if (attendeesCount < 1 || attendeesCount > 11) {
        setRsvpError("Số người đi từ 1 đến 11 người.");
        return;
      }
    }
    if (trimmedMessage.length > MAX_WISH_LENGTH) {
      setWishError(`Lời chúc tối đa ${MAX_WISH_LENGTH} ký tự.`);
      return;
    }

    const nextPlusOnes = selectedChoice === "accepted" ? plusOnes : 0;
    const nextDiet = selectedChoice === "accepted" ? (diet ?? "meat") : null;
    const nextSongRequest =
      selectedChoice === "accepted" && songRequest.trim() ? songRequest.trim() : null;
    const nextRideNeeded = false;

    if (isReadOnlyPreview) {
      setStatus(selectedChoice);
      setRsvpFeedback({
        choice: selectedChoice,
        plusOnes: nextPlusOnes,
        diet: nextDiet,
        wishIncluded: trimmedMessage.length > 0,
      });
      setIsEditingRsvp(false);
      onRsvpSuccess?.(selectedChoice);
      try {
        window.dispatchEvent(
          new CustomEvent("inviwedd:rsvp-updated", {
            detail: { status: selectedChoice, plusOnes: nextPlusOnes, diet: nextDiet },
          }),
        );
      } catch {}
      return;
    }

    if (honeypot.trim().length > 0) {
      setStatus(selectedChoice);
      setMessage("");
      setRsvpFeedback({
        choice: selectedChoice,
        plusOnes: nextPlusOnes,
        diet: nextDiet,
        wishIncluded: trimmedMessage.length > 0,
      });
      setIsEditingRsvp(false);
      onRsvpSuccess?.(selectedChoice);
      try {
        window.dispatchEvent(
          new CustomEvent("inviwedd:rsvp-updated", {
            detail: { status: selectedChoice, plusOnes: nextPlusOnes, diet: nextDiet },
          }),
        );
      } catch {}
      return;
    }

    if (isTurnstileEnabled() && !turnstileToken) {
      setRsvpError("Vui lòng hoàn tất xác thực bảo mật trước khi gửi.");
      return;
    }

    setSubmitting("rsvp");
    const savedSlug = getActiveSlug(trimmedName);
    try {
      const res = await submitRsvp(
        savedSlug
          ? {
            slug: savedSlug,
            status: selectedChoice,
            plusOnes: nextPlusOnes,
            diet: nextDiet,
            songRequest: nextSongRequest,
            rideNeeded: nextRideNeeded,
            wish: trimmedMessage || undefined,
            turnstileToken: turnstileToken ?? undefined,
            website: honeypot,
            website_url: honeypot,
            formLoadedAt: formLoadedAtRef.current,
          }
          : {
            weddingSlug: effectiveWeddingSlug,
            name: trimmedName,
            status: selectedChoice,
            plusOnes: nextPlusOnes,
            diet: nextDiet,
            songRequest: nextSongRequest,
            rideNeeded: nextRideNeeded,
            wish: trimmedMessage || undefined,
            turnstileToken: turnstileToken ?? undefined,
            website: honeypot,
            website_url: honeypot,
            formLoadedAt: formLoadedAtRef.current,
          },
      );
      if (!savedSlug && res.slug) {
        setWalkInGuest({ slug: res.slug, name: trimmedName });
      }
      setStatus(selectedChoice);
      setMessage("");
      setRsvpFeedback({
        choice: selectedChoice,
        plusOnes: nextPlusOnes,
        diet: nextDiet,
        wishIncluded: Boolean(trimmedMessage && (res.wishSaved ?? true)),
      });
      setIsEditingRsvp(false);
      onRsvpSuccess?.(selectedChoice);
      try {
        window.dispatchEvent(
          new CustomEvent("inviwedd:rsvp-updated", {
            detail: { status: selectedChoice, plusOnes: nextPlusOnes, diet: nextDiet },
          }),
        );
      } catch {}
    } catch (err) {
      setRsvpError(
        err instanceof Error
          ? err.message
          : "Không thể gửi xác nhận tham dự lúc này. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(null);
      setTurnstileResetSignal((prev) => prev + 1);
    }
  };

  const handlePublicWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyPreview) return;
    clearAlerts();

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (honeypot.trim().length > 0) {
      setMessage("");
      setPublicWishSent(true);
      return;
    }

    if (!trimmedName) {
      setWishError("Vui lòng nhập tên của bạn.");
      return;
    }
    if (!trimmedMessage) {
      setWishError("Vui lòng nhập lời chúc (tối đa 500 ký tự).");
      return;
    }
    if (trimmedMessage.length > MAX_WISH_LENGTH) {
      setWishError(`Lời chúc tối đa ${MAX_WISH_LENGTH} ký tự.`);
      return;
    }
    if (isTurnstileEnabled() && !turnstileToken) {
      setWishError("Vui lòng hoàn tất xác thực bảo mật trước khi gửi.");
      return;
    }

    setSubmitting("wish");
    try {
      await submitWish({
        weddingSlug: effectiveWeddingSlug,
        name: trimmedName,
        message: trimmedMessage,
        turnstileToken: turnstileToken ?? undefined,
        website: honeypot,
        website_url: honeypot,
        formLoadedAt: formLoadedAtRef.current,
      });
      setMessage("");
      setPublicWishSent(true);
    } catch (err) {
      setWishError(
        err instanceof Error
          ? err.message
          : "Không thể gửi lời chúc lúc này. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(null);
      setTurnstileResetSignal((prev) => prev + 1);
    }
  };

  const baseStyles =
    tone === "obsidian"
      ? {
        wrap: "bg-transparent text-[#F1F5F9]",
        eyebrow: "text-[#D4AF37]",
        heading: "text-[#E6C670] font-display",
        subtext: "text-[#94A3B8]",
        card: "border border-[#2E3545] bg-[#161B26] text-[#F1F5F9]",
        input:
          "border border-[#384256] bg-[#0F141F] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#D4AF37] focus:ring-[#D4AF37]",
        primaryBtn:
          "bg-[#D4AF37] text-[#0B0D12] hover:bg-[#E3C35A] font-semibold",
        outlineBtn:
          "border border-[#D4AF37]/60 bg-transparent text-[#F1F5F9] hover:bg-[#D4AF37]/15 hover:border-[#D4AF37]",
        alert: "border-[#D4AF37]/50 bg-[#1A1811] text-[#E6C670]",
        badge: "border-[#2E3545] bg-[#1E2536] text-[#E2E8F0]",
      }
      : tone === "sapphire"
        ? {
          wrap: "bg-transparent text-[#F4E8CE]",
          eyebrow: "text-[#E5CFA3]",
          heading: "text-[#F4E8CE] font-display",
          subtext: "text-[#C5D2E0]",
          card: "border border-[#E5CFA3]/35 bg-[#0E2238]/90 text-[#F4E8CE]",
          input:
            "border border-[#E5CFA3]/45 bg-[#07111F]/90 text-[#F4E8CE] placeholder:text-[#94A8BF] focus:border-[#E5CFA3] focus:ring-[#E5CFA3]",
          primaryBtn:
            "bg-gradient-to-r from-[#C8AC78] via-[#E5CFA3] to-[#C8AC78] text-[#07111F] hover:brightness-105 font-semibold",
          outlineBtn:
            "border border-[#E5CFA3]/75 bg-transparent text-[#F4E8CE] hover:bg-[#E5CFA3]/15 hover:border-[#E5CFA3]",
          alert: "border-[#E5CFA3]/45 bg-[#0E2238] text-[#F4E8CE]",
          badge: "border-[#E5CFA3]/40 bg-[#0E2238] text-[#E5CFA3]",
        }
        : tone === "midnight-ink"
          ? {
            wrap: "bg-transparent text-[#F1EAE0]",
            eyebrow: "text-[#D8B878]",
            heading: "text-[#F1DDB0] font-display",
            subtext: "text-[#B8C4D8]",
            card: "border border-[#D8B878]/35 bg-[#0B2042]/90 text-[#F1EAE0]",
            input:
              "border border-[#D8B878]/45 bg-[#07152C]/90 text-[#F1EAE0] placeholder:text-[#8FA0BC] focus:border-[#D8B878] focus:ring-[#D8B878]",
            primaryBtn:
              "bg-gradient-to-r from-[#C8A45D] via-[#F1DDB0] to-[#C8A45D] text-[#07152C] hover:brightness-105 font-semibold",
            outlineBtn:
              "border border-[#D8B878]/75 bg-transparent text-[#F1DDB0] hover:bg-[#D8B878]/15 hover:border-[#D8B878]",
            alert: "border-[#D8B878]/45 bg-[#0B2042] text-[#F1DDB0]",
            badge: "border-[#D8B878]/40 bg-[#0B2042] text-[#F1DDB0]",
          }
          : tone === "emerald"
            ? {
              wrap: "bg-transparent text-[#FAF7F2]",
              eyebrow: "text-[#D4B26A]",
              heading: "text-[#F0D89C] font-display",
              subtext: "text-[#C6D2C9]",
              card: "border border-[#D4B26A]/35 bg-[#122B20]/90 text-[#FAF7F2]",
              input:
                "border border-[#D4B26A]/45 bg-[#0B1D15]/90 text-[#FAF7F2] placeholder:text-[#98ABA0] focus:border-[#D4B26A] focus:ring-[#D4B26A]",
              primaryBtn:
                "bg-gradient-to-r from-[#C8A45D] via-[#E8CC88] to-[#C8A45D] text-[#0B1D15] hover:brightness-105 font-semibold",
              outlineBtn:
                "border border-[#D4B26A]/75 bg-transparent text-[#F0D89C] hover:bg-[#D4B26A]/15 hover:border-[#D4B26A]",
              alert: "border-[#D4B26A]/45 bg-[#122B20] text-[#F0D89C]",
              badge: "border-[#D4B26A]/40 bg-[#122B20] text-[#F0D89C]",
            }
            : tone === "amethyst"
              ? {
                wrap: "bg-transparent text-[#595638]",
                eyebrow: "text-[#8A8460]",
                heading: "text-[#464E25] font-display",
                subtext: "text-[#8A8460]",
                card: "border border-[#464E25]/30 bg-[#FDFAF5] text-[#595638]",
                input:
                  "border border-[#464E25]/45 bg-[#F7F4EB] text-[#595638] placeholder:text-[#8A8460] focus:border-[#464E25] focus:ring-[#464E25]",
                primaryBtn: "bg-[#464E25] text-[#FDFAF5] hover:bg-[#3A411E] font-semibold",
                outlineBtn:
                  "border border-[#464E25]/80 bg-[#F7F4EB] text-[#464E25] hover:bg-[#EFEAD8]",
                alert: "border-[#464E25]/40 bg-[#F7F4EB] text-[#595638]",
                badge: "border-[#464E25]/40 bg-[#F7F4EB] text-[#464E25]",
              }
              : tone === "minbrown"
                ? {
                  wrap: "bg-transparent text-[#7D4E2D]",
                  eyebrow: "text-[#7D4E2D]",
                  heading: "text-[#7D4E2D] font-display",
                  subtext: "text-[#7D4E2D]/85",
                  label: "text-[#7D4E2D]",
                  card: "border border-[#7D4E2D]/35 bg-[#FAF7F4] text-[#7D4E2D]",
                  input:
                    "border border-[#7D4E2D]/50 bg-[#F3EDE6] text-[#7D4E2D] placeholder:text-[#7D4E2D]/60 focus:border-[#7D4E2D] focus:ring-[#7D4E2D]",
                  primaryBtn: "bg-[#7D4E2D] text-white hover:bg-[#653E23] font-semibold",
                  outlineBtn:
                    "border border-[#7D4E2D]/90 bg-[#F3EDE6] text-[#7D4E2D] hover:bg-[#EAE0D6]",
                  alert: "border-[#7D4E2D]/45 bg-[#F3EDE6] text-[#7D4E2D]",
                  badge: "border-[#7D4E2D]/45 bg-[#F3EDE6] text-[#7D4E2D]",
                }
                : tone === "minred"
                  ? {
                    wrap: "bg-transparent text-[#E9D4AE]",
                    eyebrow: "text-[#B89667]",
                    heading: "text-[#E1BC7C] font-display",
                    subtext: "text-[#B89667]",
                    card: "border border-[#E1BC7C]/35 bg-[#2C0102]/70 text-[#E9D4AE]",
                    input:
                      "border border-[#E1BC7C]/45 bg-[#1E0101]/80 text-[#E9D4AE] placeholder:text-[#B89667]/80 focus:border-[#E1BC7C] focus:ring-[#E1BC7C]",
                    primaryBtn: "bg-[#E1BC7C] text-[#390102] hover:bg-[#F0D3A0] font-semibold",
                    outlineBtn:
                      "border border-[#E1BC7C] bg-transparent text-[#E1BC7C] hover:bg-[#2C0102]",
                    alert: "border-[#E1BC7C]/40 bg-[#2C0102] text-[#E9D4AE]",
                    badge: "border-[#E1BC7C]/40 bg-[#2C0102] text-[#E1BC7C]",
                  }
                  : tone === "ruby"
                    ? {
                      wrap: "bg-transparent text-[#E5E4D0]",
                      eyebrow: "text-[#E5C787]",
                      heading: "text-[#F7E7CE] font-display",
                      subtext: "text-[#B3B2A0]",
                      card: "border border-[#E5C787]/50 bg-[#4A060C] text-[#E5E4D0]",
                      input:
                        "border border-[#E5C787]/60 bg-[#2E0409] text-[#E5E4D0] placeholder:text-[#9C9B8A] focus:border-[#E5C787] focus:ring-[#E5C787]",
                      primaryBtn: "bg-[#F7E7CE] text-[#390202] hover:bg-[#FFF6E6] font-semibold",
                      outlineBtn:
                        "border border-[#E5C787] bg-transparent text-[#E5C787] hover:bg-[#4A060C]",
                      alert: "border-[#E5C787]/50 bg-[#4A060C] text-[#E5E4D0]",
                      badge: "border-[#E5C787]/50 bg-[#390202] text-[#E5C787]",
                    }
                    : tone === "velvet"
                      ? {
                        wrap: "bg-transparent text-[#E9CE91]",
                        eyebrow: "text-[#E9CE91]",
                        heading: "text-[#E9CE91] font-display",
                        subtext: "text-[#BFA478]",
                        card: "border border-[#8A6A3A]/60 bg-[#5A0D0C] text-[#E9CE91]",
                        input:
                          "border border-[#8A6A3A]/70 bg-[#3A0807] text-[#E9CE91] placeholder:text-[#A98F6C] focus:border-[#E9CE91] focus:ring-[#E9CE91]",
                        primaryBtn: "bg-[#E9CE91] text-[#3B0A0D] hover:bg-[#F2E0B6] font-semibold",
                        outlineBtn:
                          "border border-[#E9CE91]/70 bg-transparent text-[#E9CE91] hover:bg-[#5A0D0C]",
                        alert: "border-[#8A6A3A] bg-[#5A0D0C] text-[#E9CE91]",
                        badge: "border-[#8A6A3A] bg-[#4A0B0A] text-[#E9CE91]",
                      }
                      : tone === "red"
                        ? {
                          wrap: "bg-transparent text-[#4a1010]",
                          eyebrow: "text-[#800000]",
                          heading: "text-[#800000] font-display",
                          subtext: "text-[#8a6a63]",
                          card: "border border-[#e0cba4] bg-white text-[#4a1010]",
                          input:
                            "border border-[#c9a24a] bg-[#FFFBF5] text-[#4a1010] placeholder:text-[#a98d7d] focus:border-[#800000] focus:ring-[#800000]",
                          primaryBtn: "bg-[#800000] text-[#ffeed2] hover:bg-[#5c0000] font-medium",
                          outlineBtn:
                            "border border-[#c9a24a] bg-[#FFFBF5] text-[#800000] hover:bg-[#fff1dd]",
                          alert: "border-[#e0cba4] bg-[#fff1dd] text-[#4a1010]",
                          badge: "border-[#e0cba4] bg-[#fff7eb] text-[#7a0b0b]",
                        }
                        : tone === "sunset"
                          ? {
                            wrap: "bg-transparent text-[#322424]",
                            eyebrow: "text-[#8A4444]",
                            heading: "text-[#7A3535] font-display",
                            subtext: "text-[#6B504B]",
                            card: "border border-[#E7CFC3] bg-white text-[#322424]",
                            input:
                              "border border-[#C99C8B] bg-[#FCF7F5] text-[#322424] placeholder:text-[#8E6F68] focus:border-[#7A3535] focus:ring-[#7A3535]",
                            primaryBtn: "bg-[#7A3535] text-white hover:bg-[#612828] font-medium",
                            outlineBtn:
                              "border border-[#B77C72] bg-[#FCF7F5] text-[#6A2E2E] hover:bg-[#F5E6DF]",
                            alert: "border-[#D5B2A3] bg-[#F5E6DF] text-[#4B2626]",
                            badge: "border-[#E7CFC3] bg-[#FCF5F0] text-[#5C2626]",
                          }
                          : {
                            wrap: "bg-transparent text-[#1F1D1A]",
                            eyebrow: "text-[#706040]",
                            heading: "text-[#1F1D1A] font-display",
                            subtext: "text-[#5E574B]",
                            card: "border border-[#DFD5C3] bg-white text-[#1F1D1A]",
                            input:
                              "border border-[#C9BFA9] bg-[#FAF8F5] text-[#1F1D1A] placeholder:text-[#786E5C] focus:border-[#706040] focus:ring-[#706040]",
                            primaryBtn: "bg-[#23201C] text-[#FAF7F0] hover:bg-[#3A342D] font-medium",
                            outlineBtn:
                              "border border-[#9A8966] bg-[#FAF8F5] text-[#23201C] hover:bg-[#EFEAE0]",
                            alert: "border-[#D4C7AE] bg-[#EFEAE0] text-[#23201C]",
                            badge: "border-[#DFD5C3] bg-[#FAF7F0] text-[#23201C]",
                          };

  const styles = customTheme
    ? {
      wrap: customTheme.wrap ?? baseStyles.wrap,
      eyebrow: customTheme.eyebrow ?? baseStyles.eyebrow,
      heading: customTheme.heading ?? baseStyles.heading,
      subtext: customTheme.subtext ?? baseStyles.subtext,
      card: customTheme.card ?? baseStyles.card,
      input: customTheme.input ?? baseStyles.input,
      primaryBtn: customTheme.primaryBtn ?? baseStyles.primaryBtn,
      outlineBtn: customTheme.outlineBtn ?? baseStyles.outlineBtn,
      alert: customTheme.alert ?? baseStyles.alert,
      badge: customTheme.badge ?? baseStyles.badge,
    }
    : baseStyles;

  const isDarkTone = customTheme
    ? customTheme.isDark
    : tone === "obsidian" ||
    tone === "velvet" ||
    tone === "ruby" ||
    tone === "minred" ||
    tone === "amethyst" ||
    tone === "sapphire" ||
    tone === "midnight-ink" ||
    tone === "emerald";

  const hasStaticOutlineBg = /(?:^|\s)bg-(?!transparent\b)\S+/.test(styles.outlineBtn);
  const outlineFallbackBg = hasStaticOutlineBg
    ? ""
    : isDarkTone
      ? "bg-white/[0.07]"
      : "bg-black/[0.03]";

  const selectColorScheme = isDarkTone ? "dark" : "light";
  const optionBg = customTheme
    ? customTheme.optionBg
    : tone === "obsidian"
      ? "#161B26"
      : tone === "amethyst"
        ? "#261636"
        : tone === "sapphire"
          ? "#0E2238"
          : tone === "midnight-ink"
            ? "#0B2042"
            : tone === "emerald"
              ? "#15392B"
              : tone === "velvet"
                ? "#3A0807"
                : tone === "ruby"
                  ? "#2E0409"
                  : tone === "minred"
                    ? "#1E0101"
                    : "#FFFFFF";

  const optionColor = customTheme
    ? customTheme.optionColor
    : tone === "obsidian"
      ? "#F8FAFC"
      : tone === "amethyst"
        ? "#F3EDFA"
        : tone === "sapphire"
          ? "#F0F6FC"
          : tone === "midnight-ink"
            ? "#F4EFE6"
            : tone === "emerald"
              ? "#F4F9F6"
              : tone === "velvet"
                ? "#E9CE91"
                : tone === "ruby"
                  ? "#F7E7CE"
                  : tone === "minred"
                    ? "#E9D4AE"
                    : tone === "sunset"
                      ? "#322424"
                      : tone === "minbrown"
                        ? "#7D4E2D"
                        : tone === "flowery"
                          ? "#595638"
                          : tone === "red"
                            ? "#4a1010"
                            : "#1F2937";

  const turnstileTheme = isDarkTone ? "dark" : "light";

  if (isPublicMode) {
    return (
      <section
        id="rsvp"
        className={cn(
          "scroll-mt-10",
          contained ? "px-3.5 py-8" : "px-5 py-10",
          styles.wrap,
        )}
      >
        <span id="rsvp-wishes" className="sr-only" aria-hidden="true" />
        <div className="mx-auto max-w-[440px]">
          <div className="text-center">
            <h2
              className={cn(
                "font-semibold",
                contained ? "text-2xl" : "text-3xl",
                styles.heading,
              )}
            >
              Gửi Lời Chúc Phúc
            </h2>
          </div>

          {publicWishSent ? (
            <div className={cn("mt-6 rounded-2xl p-5 text-center", styles.card)}>
              <div className="flex items-center justify-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Đã gửi lời chúc</span>
              </div>
              <p className={cn("mt-2 text-sm leading-relaxed", styles.subtext)}>
                Cảm ơn bạn thật nhiều! Lời chúc của bạn đã được gửi tới cô dâu &amp; chú rể.
              </p>
              <button
                type="button"
                onClick={() => setPublicWishSent(false)}
                className={cn(
                  "mt-4 inline-flex h-9 cursor-pointer items-center justify-center rounded-full border px-4 text-xs font-medium transition-colors",
                  outlineFallbackBg,
                  styles.outlineBtn,
                )}
              >
                Gửi thêm lời chúc
              </button>
            </div>
          ) : (
            <form onSubmit={handlePublicWishSubmit} className="mt-6 space-y-3" noValidate>
              <input
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0 select-none sr-only"
              />
              <input
                name="website_url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0 select-none sr-only"
              />

              <input
                aria-label="Tên của bạn"
                placeholder="Nhập tên hoặc biệt danh của bạn"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting !== null}
                maxLength={100}
                className={cn(
                  "h-11 w-full rounded-xl px-4 text-sm focus:outline-none focus:ring-2",
                  styles.input,
                )}
              />

              <div>
                <textarea
                  aria-label="Lời chúc dành cho cô dâu & chú rể"
                  placeholder="Viết lời chúc tốt đẹp của bạn tại đây..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={MAX_WISH_LENGTH}
                  disabled={submitting !== null}
                  rows={3}
                  className={cn(
                    "w-full rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2",
                    styles.input,
                  )}
                />
                <div className={cn("mt-1 text-right text-[11px]", styles.subtext)}>
                  {message.length}/{MAX_WISH_LENGTH} ký tự
                </div>
              </div>

              <TurnstileWidget
                action="rsvp-wish"
                onTokenChange={setTurnstileToken}
                resetSignal={turnstileResetSignal}
                theme={turnstileTheme}
                className="flex justify-center pt-1"
              />

              {wishError && (
                <p role="alert" className={cn("rounded-xl border px-3.5 py-2.5 text-xs", styles.alert)}>
                  {wishError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting !== null}
                className={cn(
                  "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm transition-colors disabled:opacity-60",
                  styles.primaryBtn,
                )}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting === "wish" ? "Đang gửi..." : "Gửi lời chúc"}</span>
              </button>
            </form>
          )}

          {/* Sổ lưu bút luôn hiển thị, kể cả sau khi khách đã xác nhận/gửi lời chúc */}
          <WishOverlay />
          <WishMarquee
            tone={isDarkTone ? "dark" : "light"}
            className="mt-5"
          />
        </div>
      </section>
    );
  }

  const showSavedSummary = !isReadOnlyPreview && !isEditingRsvp && status !== "pending";
  const activeChoice = rsvpFeedback?.choice ?? (status !== "pending" ? status : null);
  const summaryPlusOnes = rsvpFeedback?.plusOnes ?? plusOnes;
  const summaryDiet = rsvpFeedback?.diet ?? diet;

  return (
    <section
      id="rsvp"
      className={cn(
        "scroll-mt-10",
        contained ? "px-3.5 py-8" : "px-5 py-10",
        styles.wrap,
      )}
    >
      <span id="rsvp-wishes" className="sr-only" aria-hidden="true" />
      <div className="mx-auto max-w-[440px]">
        <div className="text-center">
          <h2
            className={cn(
              "font-semibold",
              contained ? "text-2xl" : "text-3xl",
              styles.heading,
            )}
          >
            Xác nhận tham dự
          </h2>
        </div>

        {showSavedSummary && activeChoice ? (
          <div className={cn("mt-6 rounded-2xl p-5 text-center", styles.card)}>
            <div className="flex items-center justify-center gap-2 font-semibold">
              {activeChoice === "accepted" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {activeChoice === "accepted"
                  ? "Bạn đã xác nhận sẽ tham dự"
                  : "Bạn đã báo bận không thể tham dự"}
              </span>
            </div>
            <p className={cn("mt-2 text-sm leading-relaxed", styles.subtext)}>
              {activeChoice === "accepted"
                ? "Cảm ơn bạn đã nhận lời! Chúng mình rất mong chờ được đón tiếp và nâng ly cùng bạn trong ngày vui."
                : "Rất tiếc vì bạn chưa thể sắp xếp tham dự, nhưng tấm lòng của bạn luôn đáng quý với chúng mình!"}
            </p>
            {activeChoice === "accepted" && (summaryPlusOnes > 0 || summaryDiet) && (
              <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
                {summaryPlusOnes > 0 && (
                  <span className={cn("rounded-full border px-2.5 py-0.5 font-medium", styles.badge)}>
                    +{summaryPlusOnes} người đi cùng
                  </span>
                )}
                {summaryDiet && (
                  <span className={cn("rounded-full border px-2.5 py-0.5 font-medium", styles.badge)}>
                    Chế độ ăn: {summaryDiet === "veg" ? "Chay" : "Mặn"}
                  </span>
                )}
              </div>
            )}
            {rsvpFeedback?.wishIncluded && (
              <p className={cn("mt-2 text-xs font-medium", styles.eyebrow)}>
                Lời chúc của bạn cũng đã được gửi tới cô dâu &amp; chú rể.
              </p>
            )}
            {activeChoice === "accepted" && inviteSlug && (
              <div className="mt-3 flex justify-center">
                <a
                  href="#the-moi-boarding-pass"
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors",
                    outlineFallbackBg,
                    styles.outlineBtn,
                  )}
                >
                  <span>🎫 Xem thẻ mời &amp; số bàn (Boarding Pass)</span>
                </a>
              </div>
            )}
            {activeChoice === "accepted" && !inviteSlug && walkInGuest?.slug && (
              <div className="pt-2 text-left">
                <GuestBoardingPass
                  guestName={name || guestName || "Quý khách"}
                  slug={walkInGuest.slug}
                  plusOnes={summaryPlusOnes}
                  diet={summaryDiet}
                  weddingDate={data.events?.[0]?.startsAt ?? data.date}
                  coupleTitle={`${data.couple.groomName} & ${data.couple.brideName}`}
                  venueName={data.events?.[0]?.venueName}
                  venueTime={
                    (data.events?.[0]?.startsAt ?? data.date)
                      ? formatWeddingDateParts(data.events?.[0]?.startsAt ?? data.date).time
                      : undefined
                  }
                  gift={data.gift}
                  plan={data.plan}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                clearAlerts();
                setRsvpFeedback(null);
                setSelectedChoice(activeChoice);
                setIsEditingRsvp(true);
              }}
              className={cn(
                "mt-4 inline-flex h-9 cursor-pointer items-center justify-center rounded-full border px-4 text-xs font-medium transition-colors",
                outlineFallbackBg,
                styles.outlineBtn,
              )}
            >
              Thay đổi lựa chọn hoặc gửi thêm lời chúc
            </button>
          </div>
        ) : (
          <form onSubmit={handleRsvpSubmit} className="mt-6 space-y-3" noValidate>
            <input
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0 select-none sr-only"
            />
            <input
              name="website_url"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0 select-none sr-only"
            />

            <div>
              <label
                htmlFor={`tpl-name-input-${tone}`}
                className="block text-xs font-semibold mb-1.5"
              >
                Họ và tên <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id={`tpl-name-input-${tone}`}
                  aria-label="Họ và tên"
                  placeholder="Nhập họ và tên của bạn"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={isNameLocked}
                  disabled={isNameLocked || submitting !== null}
                  maxLength={100}
                  className={cn(
                    "h-11 w-full rounded-xl px-4 text-sm focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-65",
                    isNameLocked && "pr-10",
                    styles.input,
                  )}
                />
                {isNameLocked && (
                  <Lock
                    className={cn(
                      "pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2",
                      styles.subtext,
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>
              {isNameLocked && !isReadOnlyPreview && (
                <p className={cn("mt-1 px-1 text-[11px]", styles.subtext)}>
                  Tên được điền tự động theo thiệp mời cá nhân của bạn
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold mb-1.5">
                Phản hồi tham dự <span className="text-red-500">*</span>
              </p>
              <div
                role="group"
                aria-label="Lựa chọn tham dự"
                className={cn(
                  "grid grid-cols-1 gap-2.5",
                  !contained && "sm:grid-cols-2",
                )}
              >
                <button
                  type="button"
                  disabled={submitting !== null}
                  aria-pressed={selectedChoice === "accepted"}
                  onClick={() => {
                    clearAlerts();
                    setSelectedChoice("accepted");
                  }}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-center text-sm font-medium shadow-sm transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55",
                    selectedChoice === "accepted"
                      ? styles.primaryBtn
                      : cn(outlineFallbackBg, styles.outlineBtn),
                    "border-[1.5px] border-solid",
                    selectedChoice === null && submitting === null && "rsvp-choice-nudge",
                  )}
                >
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tôi sẽ tham dự</span>
                </button>
                <button
                  type="button"
                  disabled={submitting !== null}
                  aria-pressed={selectedChoice === "declined"}
                  onClick={() => {
                    clearAlerts();
                    setSelectedChoice("declined");
                  }}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-center text-sm font-medium shadow-sm transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55",
                    selectedChoice === "declined"
                      ? styles.primaryBtn
                      : cn(outlineFallbackBg, styles.outlineBtn),
                    "border-[1.5px] border-solid",
                    selectedChoice === null &&
                    submitting === null &&
                    "rsvp-choice-nudge rsvp-choice-nudge-delayed",
                  )}
                >
                  <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tiếc quá, tôi bận mất rồi</span>
                </button>
              </div>
            </div>

            {selectedChoice === "accepted" && (
              <div className={cn("space-y-3 rounded-xl p-3.5", styles.card)}>
                <div>
                  <label
                    htmlFor={`tpl-plus-ones-${tone}`}
                    className="block text-xs font-semibold"
                  >
                    Số người đi <span className="text-red-500">*</span>
                  </label>
                  <select
                    id={`tpl-plus-ones-${tone}`}
                    value={plusOnes + 1}
                    onChange={(e) => setPlusOnes(Math.max(0, Number(e.target.value) - 1))}
                    disabled={submitting !== null}
                    style={{ colorScheme: selectColorScheme }}
                    className={cn(
                      "mt-1.5 h-10 w-full rounded-lg px-3 text-xs sm:text-sm focus:outline-none focus:ring-2",
                      styles.input,
                    )}
                  >
                    {ATTENDEE_OPTIONS.map((count) => (
                      <option
                        key={count}
                        value={count}
                        style={{
                          backgroundColor: optionBg,
                          color: optionColor,
                        }}
                      >
                        {count === 1
                          ? "1 người (chỉ mình tôi)"
                          : `${count} người`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold">
                    {dietOptions.length > 1 ? "Ăn chay / Ăn mặn" : "Thực đơn"}
                  </span>
                  <div
                    className={cn(
                      "mt-1.5 grid gap-2",
                      dietOptions.length > 1 ? "grid-cols-2" : "grid-cols-1",
                    )}
                  >
                    {dietOptions.map((opt) => {
                      const active = (diet ?? dietOptions[0].value) === opt.value;
                      const locked = dietOptions.length === 1;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={submitting !== null || locked}
                          aria-pressed={active}
                          onClick={() => setDiet(opt.value)}
                          className={cn(
                            "inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-colors",
                            active ? styles.primaryBtn : cn(outlineFallbackBg, styles.outlineBtn),
                            locked && "cursor-default opacity-90",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {dietOptions.length === 1 && (
                    <p className="mt-1.5 text-[11px] opacity-70">
                      Thiệp đã cố định thực đơn này.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`tpl-song-request-${tone}`}
                    className="block text-xs font-semibold"
                  >
                    Bài hát bạn muốn nghe (tùy chọn)
                  </label>
                  <input
                    id={`tpl-song-request-${tone}`}
                    type="text"
                    value={songRequest}
                    onChange={(e) => setSongRequest(e.target.value)}
                    maxLength={200}
                    disabled={submitting !== null}
                    placeholder="Gợi ý bài hát bạn muốn nghe tại tiệc cưới..."
                    className={cn(
                      "mt-1.5 h-10 w-full rounded-lg px-3 text-xs sm:text-sm focus:outline-none focus:ring-2",
                      styles.input,
                    )}
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor={`tpl-wish-message-${tone}`}
                className="block text-xs font-semibold mb-1.5"
              >
                Lời chúc dành cho cô dâu &amp; chú rể (không bắt buộc)
              </label>
              <textarea
                id={`tpl-wish-message-${tone}`}
                aria-label="Lời chúc dành cho cô dâu & chú rể"
                placeholder="Viết lời chúc tốt đẹp của bạn tại đây (không bắt buộc)..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_WISH_LENGTH}
                disabled={submitting !== null}
                rows={3}
                className={cn(
                  "w-full rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-65",
                  styles.input,
                )}
              />
              <div className={cn("mt-1 text-right text-[11px]", styles.subtext)}>
                {message.length}/{MAX_WISH_LENGTH} ký tự
              </div>
            </div>

            {!isReadOnlyPreview && (
              <TurnstileWidget
                action="rsvp-wish"
                onTokenChange={setTurnstileToken}
                resetSignal={turnstileResetSignal}
                theme={turnstileTheme}
                className="flex justify-center pt-1"
              />
            )}

            {(rsvpError || wishError) && (
              <p role="alert" className={cn("rounded-xl border px-3.5 py-2.5 text-xs", styles.alert)}>
                {rsvpError ?? wishError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <button
                type="submit"
                disabled={submitting !== null}
                className={cn(
                  "inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full px-4 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-55",
                  styles.primaryBtn,
                )}
              >
                {submitting === "rsvp" ? "Đang gửi..." : "Gửi xác nhận"}
              </button>
              {isReadOnlyPreview && (
                <span className={cn("text-center text-xs whitespace-nowrap", styles.subtext)}>
                  Đây là bản xem thử
                </span>
              )}
            </div>

            {isReadOnlyPreview && (
              <p className={cn("pt-1 text-center text-xs italic", styles.subtext)}>
                Chế độ xem thử
              </p>
            )}

            {!isReadOnlyPreview && status !== "pending" && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    clearAlerts();
                    setIsEditingRsvp(false);
                  }}
                  className={cn(
                    "cursor-pointer text-xs font-medium underline underline-offset-4 hover:opacity-80",
                    styles.eyebrow,
                  )}
                >
                  Giữ nguyên lựa chọn trước đó
                </button>
              </div>
            )}
          </form>
        )}

        {/* Sổ lưu bút dưới nút "Thay đổi lựa chọn...", luôn hiển thị */}
        <WishOverlay />
        <WishMarquee
          tone={isDarkTone ? "dark" : "light"}
          className="mt-5"
        />
      </div>
    </section>
  );
}
