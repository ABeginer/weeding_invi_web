"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { LandingNavbar } from "@/components/landing/navbar";
import { useBrandTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { getWeddingLimitMessage } from "@/config/plans";
import { SITE_LINKS } from "@/config/site";
import {
  buildAndroidChromeIntentUrl,
  buildLoginHref,
  isAndroidUserAgent,
  isEmailOtpEnabled,
} from "@/lib/auth-url";
import { isEmbeddedInAppBrowser } from "@/lib/user-agent";
import {
  ApiError,
  assignDesignerTemplate,
  checkWeddingSlugAvailability,
  createEvent,
  createWedding,
  syncMe,
  uploadPhoto,
} from "@/lib/api";
import { clearDraftPhotos, loadDraftPhotos } from "@/lib/draft-photos-idb";
import { emptyGiftInfo, toIsoPlus07 } from "@/lib/types";
import {
  clearWeddingDraft,
  readWeddingDraft,
  type WeddingDraft,
  writeWeddingDraft,
} from "@/lib/wedding-draft";
import { validateWeddingSlug } from "@/lib/wedding-slug";

interface SaveDraftPageClientProps {
  userEmail: string | null;
}

export function SaveDraftPageClient({ userEmail }: SaveDraftPageClientProps) {
  const router = useRouter();
  const { setSessionInfo, adoptAccountTheme } = useBrandTheme();

  const [draft, setDraft] = React.useState<WeddingDraft | null>(null);
  const [slugInput, setSlugInput] = React.useState("");
  const [phase, setPhase] = React.useState<
    "saving" | "conflict" | "limit" | "error"
  >("saving");
  const [message, setMessage] = React.useState<string>("");
  const [retrying, setRetrying] = React.useState(false);
  const [slugChecking, setSlugChecking] = React.useState(false);
  const [slugAvailableHint, setSlugAvailableHint] = React.useState<string | null>(
    null,
  );
  const startedRef = React.useRef(false);
  const [inAppBrowser, setInAppBrowser] = React.useState(false);
  const [isAndroidUa, setIsAndroidUa] = React.useState(false);
  const [androidIntentUrl, setAndroidIntentUrl] = React.useState<string | null>(null);
  const [copiedPageUrl, setCopiedPageUrl] = React.useState(false);
  const emailOtpEnabled = isEmailOtpEnabled();

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      setInAppBrowser(isEmbeddedInAppBrowser());
      setIsAndroidUa(isAndroidUserAgent());
      setAndroidIntentUrl(buildAndroidChromeIntentUrl(window.location.href));
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleCopyExternalUrl = React.useCallback(async () => {
    try {
      const targetUrl = typeof window !== "undefined" ? window.location.href : "";
      if (!targetUrl) return;
      await navigator.clipboard.writeText(targetUrl);
      setCopiedPageUrl(true);
      window.setTimeout(() => setCopiedPageUrl(false), 2500);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  }, []);

  const attemptCreate = React.useCallback(
    async (targetDraft: WeddingDraft) => {
      setMessage("");
      try {
        const resolvedDate = toIsoPlus07(targetDraft.date) || "2027-03-20T10:00:00+07:00";
        const created = await createWedding({
          slug: targetDraft.slug,
          templateId: targetDraft.templateId,
          content: {
            couple: {
              groomName: targetDraft.groomName,
              brideName: targetDraft.brideName,
              groomFullName: "",
              brideFullName: "",
              groomParents: targetDraft.groomParents ?? "",
              brideParents: targetDraft.brideParents ?? "",
            },
            date: resolvedDate,
            quote: targetDraft.quote,
            musicPreset:
              targetDraft.musicTrack && targetDraft.musicTrack !== "custom"
                ? (targetDraft.musicTrack as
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
                : "priority1",
            heroPhotoId: null,
            groomPhotoId: null,
            bridePhotoId: null,
            gift: {
              ...emptyGiftInfo(),
              groomBankName: targetDraft.bank ?? "",
              groomAccountNumber: targetDraft.accountNumber ?? "",
              groomAccountName: targetDraft.accountName ?? "",
            },
          },
        });
        if (targetDraft.eventLocation?.trim()) {
          try {
            await createEvent(created.id, {
              title: targetDraft.eventTitle?.trim() || "Lễ Thành Hôn & Tiệc Cưới",
              startsAt: resolvedDate,
              venueName: targetDraft.eventLocation.trim(),
              venueAddress: targetDraft.eventAddress?.trim() || undefined,
              mapDirectionsUrl: targetDraft.mapUrl?.trim() || undefined,
            });
          } catch {
            // Event creation optional on first step
          }
        }
        if (targetDraft.designerTemplateId) {
          try {
            await assignDesignerTemplate(created.id, {
              designerTemplateId: targetDraft.designerTemplateId,
            });
          } catch {
            // Thiệp vẫn được tạo; dashboard cho phép gán lại mẫu designer.
          }
        }
        // Tải lên ảnh bìa & ảnh album đã lưu tạm trong IndexedDB trước khi login
        try {
          const { coverFile, albumFiles } = await loadDraftPhotos();
          if (coverFile) {
            try {
              await uploadPhoto(created.id, coverFile, "banner", "hero");
            } catch {
              // Không chặn tạo thiệp nếu upload ảnh bìa lỗi mạng
            }
          }
          for (const albumFile of albumFiles) {
            try {
              await uploadPhoto(created.id, albumFile, "gallery");
            } catch {
              // Tiếp tục tải các ảnh còn lại
            }
          }
          await clearDraftPhotos();
        } catch {
          // Bỏ qua lỗi IndexedDB ở trình duyệt ẩn danh
        }
        clearWeddingDraft();
        const nextUrl = targetDraft.desiredPlan
          ? `${SITE_LINKS.dashboard}/weddings/${created.id}?upgrade=${targetDraft.desiredPlan}`
          : `${SITE_LINKS.dashboard}/weddings/${created.id}`;
        router.replace(nextUrl);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          window.location.assign(
            buildLoginHref("/tao-thiep/luu", {
              inAppBrowser: isEmbeddedInAppBrowser(),
            }),
          );
          return;
        }
        if (err instanceof ApiError && err.status === 409) {
          setPhase("conflict");
          setMessage(err.message);
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          setPhase("limit");
          setMessage(err.message || getWeddingLimitMessage("free"));
          return;
        }
        setPhase("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Không thể lưu bản nháp thiệp cưới lúc này.",
        );
      }
    },
    [router],
  );

  React.useEffect(() => {
    setSessionInfo({ isAuthenticated: true, email: userEmail });
    syncMe()
      .then((profile) => {
        setSessionInfo({
          isAuthenticated: true,
          email: profile.email ?? userEmail,
        });
        if (profile.theme) {
          adoptAccountTheme(profile.theme);
        }
      })
      .catch(() => {});
  }, [adoptAccountTheme, setSessionInfo, userEmail]);

  React.useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const stored = readWeddingDraft();
    if (!stored) {
      router.replace(SITE_LINKS.dashboard);
      return;
    }

    setDraft(stored);
    setSlugInput(stored.slug);
    void attemptCreate(stored);
  }, [attemptCreate, router]);

  React.useEffect(() => {
    if (phase !== "conflict") return;
    const trimmed = slugInput.trim();
    const check = validateWeddingSlug(trimmed);
    if (!check.valid) {
      setSlugAvailableHint(null);
      return;
    }

    let cancelled = false;
    setSlugChecking(true);
    const timer = window.setTimeout(() => {
      checkWeddingSlugAvailability(check.slug)
        .then((res) => {
          if (cancelled) return;
          if (res.valid && res.available) {
            setSlugAvailableHint("Đường dẫn này khả dụng.");
          } else {
            setSlugAvailableHint(null);
          }
        })
        .catch(() => {
          if (!cancelled) setSlugAvailableHint(null);
        })
        .finally(() => {
          if (!cancelled) setSlugChecking(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, slugInput]);

  const handleRetryWithSlug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    const check = validateWeddingSlug(slugInput);
    if (!check.valid) {
      setMessage(check.error ?? "Đường dẫn thiệp không hợp lệ.");
      return;
    }

    const updatedDraft: WeddingDraft = {
      ...draft,
      slug: check.slug,
    };
    setDraft(updatedDraft);
    writeWeddingDraft(updatedDraft);

    setRetrying(true);
    try {
      await attemptCreate(updatedDraft);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="landing-theme min-h-screen-dvh bg-bg text-text">
      <LandingNavbar isAuthenticated userEmail={userEmail} />

      <main className="mx-auto max-w-xl px-4 py-14 sm:px-6 space-y-5">
        {inAppBrowser && (
          emailOtpEnabled ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="space-y-2">
                <p className="leading-relaxed">
                  Đang mở trong Zalo/Facebook: Bạn có thể đăng nhập nhanh bằng{" "}
                  <strong>mã xác nhận 6 số qua Email</strong> ngay tại đây mà không cần thoát ứng dụng.
                </p>
                {isAndroidUa && androidIntentUrl ? (
                  <a
                    href={androidIntentUrl}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-100"
                  >
                    <span>Mở bằng Chrome (1 chạm)</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyExternalUrl}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-100"
                  >
                    {copiedPageUrl ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Đã sao chép link · Dán vào Safari</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Sao chép link mở Safari</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-2">
                <p className="font-semibold">Mở bằng Safari / Chrome để tiếp tục đăng nhập</p>
                <p className="leading-relaxed text-amber-900">
                  Google chặn đăng nhập trực tiếp trong trình duyệt của Zalo / Facebook. Nếu bị chuyển lại hoặc báo lỗi, hãy sao chép link trang này rồi dán vào Safari hoặc Chrome.
                </p>
                {isAndroidUa && androidIntentUrl ? (
                  <a
                    href={androidIntentUrl}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
                  >
                    <span>Mở bằng Chrome (1 chạm)</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyExternalUrl}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
                  >
                    {copiedPageUrl ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Đã sao chép link · Dán vào Safari</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Sao chép link mở Safari</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )
        )}
        {phase === "saving" && (
          <Card className="space-y-4 p-8 text-center">
            <Loader2
              className="mx-auto h-9 w-9 animate-spin text-accent-text"
              aria-hidden="true"
            />
            <h1 className="font-display text-2xl font-semibold text-text">
              Đang lưu thiệp cưới của bạn...
            </h1>
            <p className="text-sm text-text-muted">
              Vui lòng đợi trong giây lát, chúng tôi đang tạo trang thiệp và chuyển bạn vào Dashboard.
            </p>
          </Card>
        )}

        {phase === "conflict" && draft && (
          <Card className="space-y-5 p-6 sm:p-8">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-[0.16em] text-accent-text uppercase">
                Đổi tên link thiệp
              </p>
              <h1 className="font-display text-2xl font-semibold text-text">
                Tên link &ldquo;{draft.slug}&rdquo; vừa có người dùng
              </h1>
              <p className="text-sm text-text-muted">
                Nội dung thiệp cho{" "}
                <strong className="text-text">
                  {draft.groomName} &amp; {draft.brideName}
                </strong>{" "}
                vẫn được giữ nguyên. Hãy chọn tên link mới để lưu thiệp ngay.
              </p>
            </div>

            <form onSubmit={handleRetryWithSlug} className="space-y-4" noValidate>
              <div>
                <Input
                  label="Tên link thiệp mới"
                  value={slugInput}
                  onChange={(e) => {
                    setSlugInput(e.target.value.toLowerCase());
                    setMessage("");
                  }}
                  maxLength={40}
                  autoFocus
                  error={message || undefined}
                />
                {slugChecking && (
                  <p className="mt-1.5 text-xs text-text-muted">
                    Đang kiểm tra...
                  </p>
                )}
                {!slugChecking && slugAvailableHint && !message && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-success-fg">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{slugAvailableHint}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link
                  href={SITE_LINKS.createWedding}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-accent-text"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quay lại chỉnh sửa</span>
                </Link>
                <Button type="submit" variant="primary" loading={retrying}>
                  Lưu với đường dẫn này
                </Button>
              </div>
            </form>
          </Card>
        )}

        {(phase === "limit" || phase === "error") && (
          <Card className="space-y-4 p-6 text-center sm:p-8">
            <AlertCircle
              className="mx-auto h-9 w-9 text-danger-fg"
              aria-hidden="true"
            />
            <h1 className="font-display text-2xl font-semibold text-text">
              {phase === "limit"
                ? "Tài khoản đã đạt giới hạn thiệp miễn phí"
                : "Chưa thể lưu thiệp cưới"}
            </h1>
            <p className="text-sm text-text-muted">{message}</p>

            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {phase === "error" && draft && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setPhase("saving");
                    void attemptCreate(draft);
                  }}
                >
                  Thử lưu lại
                </Button>
              )}
              <Link
                href={SITE_LINKS.dashboard}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-text px-4 text-sm font-medium text-text hover:bg-surface-alt"
              >
                Vào Dashboard
              </Link>
              {phase === "limit" && (
                <Link
                  href={SITE_LINKS.pricingAnchor}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-fg hover:bg-accent-hover"
                >
                  Xem bảng giá nâng cấp
                </Link>
              )}
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}

