"use client";

import * as React from "react";
import { Download, Film, Loader2, Music2, Share2, Sparkles, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import type { Wedding, WeddingContent, WeddingEvent, WeddingPhoto } from "@/lib/types";
import { isInAppBrowserOrIos } from "@/lib/user-agent";
import {
  generateInvitationMotionVideo,
  resolveMusicSrcForVideo,
} from "@/lib/video/invitation-video-exporter";

interface VideoExportModalProps {
  open: boolean;
  onClose: () => void;
  wedding: Wedding;
  draftContent: WeddingContent;
  events: WeddingEvent[];
  photos: WeddingPhoto[];
}

export function VideoExportModal({
  open,
  onClose,
  wedding,
  draftContent,
  events,
  photos,
}: VideoExportModalProps) {
  const [includeMusic, setIncludeMusic] = React.useState(true);
  const [rendering, setRendering] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [stageLabel, setStageLabel] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [videoBlob, setVideoBlob] = React.useState<Blob | null>(null);
  const [videoExt, setVideoExt] = React.useState<"mp4" | "webm">("mp4");
  const [sharing, setSharing] = React.useState(false);
  const [inAppOrIos] = React.useState(() =>
    typeof window !== "undefined" ? isInAppBrowserOrIos() : false,
  );

  const previewCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const activeUrlRef = React.useRef<string | null>(null);

  const revokeCurrentVideo = React.useCallback(() => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setVideoUrl(null);
    setVideoBlob(null);
  }, []);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  const handleClose = () => {
    if (rendering) {
      abortRef.current?.abort();
      setRendering(false);
    }
    onClose();
  };

  const handleGenerate = async () => {
    setError(null);
    revokeCurrentVideo();
    setRendering(true);
    setProgress(2);
    setStageLabel("Đang khởi tạo...");

    const controller = new AbortController();
    abortRef.current = controller;

    const primaryEvent = events[0];
    const heroPhoto =
      photos.find((p) => p.id === draftContent.heroPhotoId) ??
      photos.find((p) => p.kind === "banner") ??
      photos[0];
    const galleryPhotos = photos
      .filter((p) => p.kind === "gallery")
      .map((p) => p.url)
      .slice(0, 3);

    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://inviwedd.date";
    const publicUrl = `${origin}/w/${wedding.slug}`;
    const musicUrl = resolveMusicSrcForVideo(
      draftContent.musicPreset,
      draftContent.musicUrl,
    );

    try {
      const result = await generateInvitationMotionVideo(
        {
          groomName: draftContent.couple.groomName,
          brideName: draftContent.couple.brideName,
          groomParents: draftContent.couple.groomParents,
          brideParents: draftContent.couple.brideParents,
          dateIso: primaryEvent?.startsAt || draftContent.date,
          quote: draftContent.quote,
          eventTitle: primaryEvent?.title,
          venueName: primaryEvent?.venueName,
          venueAddress: primaryEvent?.venueAddress,
          publicUrl,
          heroPhotoUrl: heroPhoto?.url ?? null,
          galleryPhotoUrls: galleryPhotos,
          musicUrl,
          includeMusic,
        },
        {
          previewCanvas: previewCanvasRef.current,
          signal: controller.signal,
          onProgress: (pct, label) => {
            setProgress(pct);
            setStageLabel(label);
          },
        },
      );

      const url = URL.createObjectURL(result.blob);
      activeUrlRef.current = url;
      setVideoUrl(url);
      setVideoBlob(result.blob);
      setVideoExt(result.extension);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tạo video trên trình duyệt này.",
        );
      }
    } finally {
      setRendering(false);
    }
  };

  const handleDownload = async () => {
    if (!videoUrl) return;
    const filename = `thiep-cuoi-${wedding.slug}.${videoExt}`;

    if (inAppOrIos && videoBlob && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        const mimeType = videoBlob.type || (videoExt === "mp4" ? "video/mp4" : "video/webm");
        const file = new File([videoBlob], filename, { type: mimeType });
        const canShareFiles =
          typeof navigator.canShare !== "function" || navigator.canShare({ files: [file] });
        if (canShareFiles) {
          setSharing(true);
          await navigator.share({
            files: [file],
            title: "Video thiệp cưới",
          });
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      } finally {
        setSharing(false);
      }
    }

    const a = document.createElement("a");
    a.href = videoUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const footerActions = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {rendering ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            abortRef.current?.abort();
            setRendering(false);
          }}
        >
          <X className="h-3.5 w-3.5" />
          Hủy
        </Button>
      ) : (
        <>
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>
            Đóng
          </Button>
          {videoUrl ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleGenerate()}
              >
                Tạo lại
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={sharing}
                onClick={() => void handleDownload()}
              >
                {inAppOrIos ? (
                  <Share2 className="h-3.5 w-3.5" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {inAppOrIos ? "Lưu / Chia sẻ video" : `Tải video (.${videoExt})`}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void handleGenerate()}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tạo video thiệp ngay
            </Button>
          )}
        </>
      )}
    </div>
  );

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Xuất video thiệp cưới (9:16)"
      description="Tạo 1 bản video thiệp động (~16 giây) để gửi nhanh qua Zalo, Messenger hoặc đăng Story Facebook/TikTok."
      footer={footerActions}
      className="max-w-lg"
    >
      <div className="space-y-4 pt-1">
        {/* Khung hiển thị Canvas khi đang dựng hoặc Video sau khi dựng xong */}
        <div className="mx-auto flex w-full max-w-[240px] flex-col items-center">
          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-[#E8E2D9] bg-[#FAF8F5] shadow-sm">
            <canvas
              ref={previewCanvasRef}
              className={videoUrl ? "hidden" : "h-full w-full object-contain"}
            />
            {!rendering && !videoUrl && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E8E2D9] bg-white text-[#7A1C24] shadow-2xs">
                  <Film className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-3 text-xs font-semibold text-[#1F1D1A]">
                  Video Thiệp Động 9:16
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6B655E]">
                  Gồm 4 cảnh: Bìa cặp đôi → Thời gian &amp; Địa điểm → Slideshow ảnh → Mã QR xem thiệp đầy đủ.
                </p>
              </div>
            )}
            {videoUrl && (
              <video
                src={videoUrl}
                controls
                playsInline
                className="h-full w-full bg-black object-contain"
              />
            )}
          </div>
        </div>

        {/* Tùy chọn nhạc nền */}
        {!rendering && (
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 font-medium text-[#1F1D1A]">
              <Music2 className="h-4 w-4 text-[#7A1C24]" aria-hidden="true" />
              Ghép nhạc nền của thiệp vào video
            </span>
            <input
              type="checkbox"
              checked={includeMusic}
              onChange={(e) => setIncludeMusic(e.target.checked)}
              className="h-4 w-4 accent-[#7A1C24]"
            />
          </label>
        )}

        {/* Tiến trình dựng video */}
        {rendering && (
          <div className="space-y-2 rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-[#1F1D1A]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7A1C24]" />
                {stageLabel || "Đang dựng video..."}
              </span>
              <span className="font-mono font-semibold text-[#7A1C24]">
                {progress}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8E2D9]">
              <div
                className="h-full rounded-full bg-[#7A1C24] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-[#6B655E]">
              Vui lòng giữ nguyên cửa sổ này khoảng 16 giây để trình duyệt ghi video mượt nhất.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        {videoUrl && videoExt === "webm" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-900">
            <p className="font-semibold">
              Lưu ý định dạng video trên trình duyệt này:
            </p>
            <p className="mt-0.5">
              Trình duyệt hiện tại chỉ hỗ trợ ghi định dạng <strong>.webm</strong> (một số máy iPhone/Zalo có thể chưa xem trực tiếp được). Để có video <strong>.mp4</strong> tương thích tốt nhất, bạn nên mở trên Safari (iPhone/Mac) hoặc Chrome bản mới nhất.
            </p>
          </div>
        )}

        {videoUrl && inAppOrIos && (
          <div className="rounded-xl border border-[#B89B72]/40 bg-[#FAF8F5] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#6B655E]">
            <p className="font-semibold text-[#1F1D1A]">
              Mẹo lưu video trên Zalo / iPhone:
            </p>
            <p className="mt-0.5">
              Bấm nút <strong>Lưu / Chia sẻ video</strong> bên dưới rồi chọn <em>Lưu video</em>. Nếu trình duyệt trong Zalo chặn tải xuống, hãy bấm biểu tượng <strong>⋯</strong> góc trên phải → <strong>Mở bằng Safari / Chrome</strong>.
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
