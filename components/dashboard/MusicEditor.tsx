"use client";

import * as React from "react";
import { Lock, Music2, Pause, Play, Upload, Volume2 } from "lucide-react";
import { uploadWeddingMusic } from "@/lib/api";
import { globalAudio } from "@/lib/global-audio";
import type { WeddingContent, WeddingPlan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

const PRESETS = [
  {
    id: "priority1" as const,
    title: "Giai điệu tình yêu",
    subtitle: "Ngọt ngào · Sang trọng",
    src: "/media/priority1.mp3",
  },
  {
    id: "prio2" as const,
    title: "Khúc ca ngọt ngào",
    subtitle: "Lãng mạn · Tinh tế",
    src: "/media/prio2.mp3",
  },
  {
    id: "classic" as const,
    title: "Giai điệu cổ điển",
    subtitle: "Trang nghiêm · Cổ điển",
    src: "/media/co-dien.mp3",
  },
  {
    id: "garden" as const,
    title: "Sân vườn tự nhiên",
    subtitle: "Acoustic · Mộc mạc",
    src: "/media/san-vuon.mp3",
  },
  {
    id: "cheerful" as const,
    title: "Ngày mới bình yên",
    subtitle: "Tươi vui · We'll Be Okay",
    src: "/media/well-be-okay.mp3",
  },
  {
    id: "moonlight" as const,
    title: "Dạ khúc ánh trăng",
    subtitle: "Sâu lắng · Lãng mạn",
    src: "/media/moonlight.mp3",
  },
  {
    id: "default" as const,
    title: "Giai điệu ngày cưới",
    subtitle: "Ấm áp · Cổ điển",
    src: "/media/audio-1.mp3",
  },
  {
    id: "calm" as const,
    title: "Bình yên bên nhau",
    subtitle: "Nhẹ nhàng · Sâu lắng",
    src: "/media/audio-2.mp3",
  },
  {
    id: "beginning" as const,
    title: "Khởi đầu dịu dàng",
    subtitle: "Tươi mới · Lãng mạn",
    src: "/media/audio-3.mp3",
  },
  {
    id: "sweet" as const,
    title: "Ngày chung đôi",
    subtitle: "Rộn ràng · Ngọt ngào",
    src: "/media/audio-4.mp3",
  },
];

interface MusicEditorProps {
  weddingId: string;
  plan: WeddingPlan;
  effectivePlan?: WeddingPlan;
  isTrial?: boolean;
  content: WeddingContent;
  onChange: (next: WeddingContent) => void;
  onOpenUpgrade?: (plan: "pro" | "vip") => void;
}

export function MusicEditor({
  weddingId,
  plan,
  effectivePlan,
  isTrial = false,
  content,
  onChange,
  onOpenUpgrade,
}: MusicEditorProps) {
  const { showToast } = useToast();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [playingId, setPlayingId] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const isPro = (effectivePlan ?? plan) !== "free";
  const selected = content.musicPreset ?? "default";

  React.useEffect(() => {
    const unsub = globalAudio.subscribe((state) => {
      if (!state.isPlaying) {
        setPlayingId(null);
      }
    });
    return () => {
      unsub();
      globalAudio.stop();
    };
  }, []);

  const togglePlay = (e: React.MouseEvent, src: string, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (playingId === id) {
      globalAudio.pause();
      setPlayingId(null);
    } else {
      void globalAudio.play(src);
      setPlayingId(id);
    }
  };

  const choosePreset = (preset: (typeof PRESETS)[number]) => {
    onChange({
      ...content,
      musicPreset: preset.id,
      musicTitle: preset.title,
      musicUrl: undefined,
    });
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    if (!isPro) {
      setError("Nâng cấp lên Standard để tải file nhạc riêng.");
      return;
    }
    if (file.type !== "audio/mpeg" && !file.name.toLowerCase().endsWith(".mp3")) {
      setError("Chỉ hỗ trợ file MP3.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("File nhạc tối đa 8 MB.");
      return;
    }
    setBusy(true);
    try {
      const result = await uploadWeddingMusic(weddingId, file, file.name.replace(/\.mp3$/i, ""));
      // Chỉ cập nhật các trường nhạc để không làm mất các thay đổi chưa lưu khác trong Tab 1
      onChange({
        ...content,
        musicPreset: result.wedding.content.musicPreset ?? "custom",
        musicUrl: result.wedding.content.musicUrl ?? result.url,
        musicTitle: result.wedding.content.musicTitle ?? file.name.replace(/\.mp3$/i, ""),
      });
      showToast("Đã tải nhạc nền lên", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được file nhạc.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-sans text-base font-semibold text-fg">
            <Music2 className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Nhạc nền thiệp
          </h3>
          <p className="mt-0.5 text-xs text-fg-muted">
            Chọn một bài có sẵn hoặc tải file MP3 riêng.
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((preset) => (
          <label
            key={preset.id}
            className={cn(
              "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-3 transition-colors",
              selected === preset.id
                ? "border-accent bg-accent-soft/60 ring-1 ring-accent"
                : "border-border bg-bg hover:border-accent/50",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <input
                  type="radio"
                  name="musicPreset"
                  checked={selected === preset.id}
                  onChange={() => choosePreset(preset)}
                  className="mt-0.5 text-accent focus:ring-accent"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-fg truncate">{preset.title}</p>
                  <p className="mt-0.5 text-[10px] text-fg-muted truncate">{preset.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => togglePlay(e, preset.src, preset.id)}
                className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-accent hover:bg-accent hover:text-white transition-colors"
                title={playingId === preset.id ? "Dừng nghe thử" : "Nghe thử bài hát"}
              >
                {playingId === preset.id ? (
                  <Pause className="h-3 w-3" />
                ) : (
                  <Play className="h-3 w-3 ml-0.5" />
                )}
              </button>
            </div>
          </label>
        ))}
      </div>

      <div
        className={cn(
          "rounded-xl border border-dashed p-4 transition-colors",
          isPro
            ? "border-border bg-bg"
            : "border-border/80 bg-surface-muted/60",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-base font-semibold text-fg sm:text-sm">Chọn file nhạc riêng (.mp3)</p>
              <span className="rounded-full bg-[#7A1C24] px-2.5 py-0.5 text-xs font-semibold text-white uppercase tracking-wider sm:text-[10px]">
                {isTrial && isPro ? "Mở trong dùng thử" : "Gói Standard & Pro"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-fg-muted sm:text-xs">
              Tải lên bài hát kỷ niệm của hai bạn (MP3, tối đa 8 MB).
            </p>
          </div>
          {isPro ? (
            <>
              <input
                ref={inputRef}
                type="file"
                accept="audio/mpeg,.mp3"
                onChange={(event) => void handleFile(event)}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {busy ? "Đang tải…" : "Chọn file nhạc"}
              </Button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenUpgrade?.("pro")}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent-text transition-colors hover:bg-accent hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Nâng cấp Standard để mở khóa nhạc riêng
            </button>
          )}
        </div>

        {content.musicUrl && (
          <div
            className={cn(
              "mt-3 flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5",
              !isPro && "opacity-60 grayscale",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Volume2 className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">
                  {content.musicTitle || "Nhạc nền của chúng tôi"}
                </p>
                {!isPro && (
                  <p className="text-xs text-fg-muted">
                    Tạm khóa sau 5 ngày dùng thử (file vẫn được giữ nguyên).
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={!isPro}
              onClick={(e) => togglePlay(e, content.musicUrl!, "custom-track")}
              className={cn(
                "inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                isPro
                  ? "cursor-pointer bg-accent-soft text-accent-text hover:bg-accent hover:text-white"
                  : "cursor-not-allowed bg-border text-fg-muted",
              )}
            >
              {playingId === "custom-track" ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dừng</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Nghe thử</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-danger-border bg-danger-bg/20 px-3 py-2 text-xs text-danger-fg">
          {error}
        </p>
      )}
    </Card>
  );
}
