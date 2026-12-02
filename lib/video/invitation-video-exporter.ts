import QRCode from "qrcode";

export interface InvitationVideoInput {
  groomName: string;
  brideName: string;
  groomParents?: string;
  brideParents?: string;
  dateIso: string;
  quote?: string;
  eventTitle?: string;
  venueName?: string;
  venueAddress?: string;
  publicUrl: string;
  heroPhotoUrl?: string | null;
  galleryPhotoUrls?: string[];
  musicUrl?: string | null;
  includeMusic?: boolean;
}

export interface InvitationVideoResult {
  blob: Blob;
  mimeType: string;
  extension: "mp4" | "webm";
  durationSec: number;
}

const PRESET_MUSIC_MAP: Record<string, string> = {
  priority1: "/media/priority1.mp3",
  prio2: "/media/prio2.mp3",
  classic: "/media/co-dien.mp3",
  garden: "/media/san-vuon.mp3",
  cheerful: "/media/well-be-okay.mp3",
  moonlight: "/media/moonlight.mp3",
  default: "/media/audio-1.mp3",
  calm: "/media/audio-2.mp3",
  beginning: "/media/audio-3.mp3",
  sweet: "/media/audio-4.mp3",
};

export function resolveMusicSrcForVideo(
  musicPreset?: string | null,
  customMusicUrl?: string | null,
): string {
  if (musicPreset === "custom" && customMusicUrl) return customMusicUrl;
  if (musicPreset && PRESET_MUSIC_MAP[musicPreset]) {
    return PRESET_MUSIC_MAP[musicPreset];
  }
  return PRESET_MUSIC_MAP.priority1;
}

function pickSupportedMimeType(): { mimeType: string; extension: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Trình duyệt hiện tại không hỗ trợ tạo video trực tiếp.");
  }
  const candidates: Array<{ mimeType: string; extension: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }
  return { mimeType: "", extension: "webm" };
}

function loadImageSafe(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function formatDateVi(iso: string): { dateLine: string; timeLine: string; weekday: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { dateLine: "20 . 03 . 2027", timeLine: "10:00", weekday: "Chủ Nhật" };
  }
  const vnParts = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => vnParts.find((p) => p.type === type)?.value ?? "";
  return {
    weekday: get("weekday"),
    dateLine: `${get("day")} . ${get("month")} . ${get("year")}`,
    timeLine: `${get("hour")}:${get("minute")}`,
  };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) break;
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Xuất 1 bản Video Thiệp Động 9:16 (`720x1280`, 30fps, ~16.5s) hoàn toàn trên trình duyệt.
 */
export async function generateInvitationMotionVideo(
  input: InvitationVideoInput,
  options?: {
    previewCanvas?: HTMLCanvasElement | null;
    signal?: AbortSignal;
    onProgress?: (percent: number, stageLabel: string) => void;
  },
): Promise<InvitationVideoResult> {
  const WIDTH = 720;
  const HEIGHT = 1280;
  const FPS = 30;
  const DURATION_SEC = 16.5;
  const DURATION_MS = DURATION_SEC * 1000;

  const { mimeType, extension } = pickSupportedMimeType();
  options?.onProgress?.(4, "Đang chuẩn bị hình ảnh & mã QR...");

  const heroImg = input.heroPhotoUrl ? await loadImageSafe(input.heroPhotoUrl) : null;
  const rawGallery = (input.galleryPhotoUrls ?? []).filter(Boolean).slice(0, 3);
  const loadedGallery: HTMLImageElement[] = [];
  for (const url of rawGallery) {
    const img = await loadImageSafe(url);
    if (img) loadedGallery.push(img);
  }
  if (loadedGallery.length === 0 && heroImg) {
    loadedGallery.push(heroImg);
  }

  // Tạo mã QR dẫn tới trang thiệp công khai
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, input.publicUrl, {
    width: 240,
    margin: 2,
    color: { dark: "#1F1D1A", light: "#FFFFFF" },
  });

  if (options?.signal?.aborted) {
    throw new Error("Đã hủy xuất video.");
  }

  const canvas = options?.previewCanvas ?? document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Không khởi tạo được bộ vẽ Canvas 2D.");
  }

  // Thiết lập âm thanh nền (tùy chọn) qua Web Audio API (không tạo thẻ <audio>)
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const streamTracks: MediaStreamTrack[] = [];

  const videoStream = canvas.captureStream(FPS);
  videoStream.getVideoTracks().forEach((t) => streamTracks.push(t));

  if (input.includeMusic !== false && input.musicUrl) {
    try {
      options?.onProgress?.(10, "Đang nạp nhạc nền...");
      const res = await fetch(input.musicUrl);
      if (res.ok) {
        const arrayBuf = await res.arrayBuffer();
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtxCtor();
        const audioBuf = await audioCtx.decodeAudioData(arrayBuf.slice(0));
        const dest = audioCtx.createMediaStreamDestination();
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.85, audioCtx.currentTime + 1.2);
        gain.gain.setValueAtTime(0.85, audioCtx.currentTime + DURATION_SEC - 1.8);
        gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + DURATION_SEC);

        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = audioBuf;
        audioSource.loop = true;
        audioSource.connect(gain);
        gain.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => streamTracks.push(t));
      }
    } catch {
      // Nếu trình duyệt hoặc mạng chặn file nhạc thì vẫn xuất video không nhạc
    }
  }

  const combinedStream = new MediaStream(streamTracks);
  const recorder = new MediaRecorder(
    combinedStream,
    mimeType
      ? { mimeType, videoBitsPerSecond: 3_500_000 }
      : { videoBitsPerSecond: 3_500_000 },
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const { weekday, dateLine, timeLine } = formatDateVi(input.dateIso);
  const groom = input.groomName.trim() || "Chú rể";
  const bride = input.brideName.trim() || "Cô dâu";
  const venue = input.venueName?.trim() || "Tư gia & Trung tâm Tiệc cưới";
  const address = input.venueAddress?.trim() || "";
  const eventTitle = input.eventTitle?.trim() || "Lễ Thành Hôn & Tiệc Cưới";
  const quote =
    input.quote?.trim() ||
    "Trân trọng kính mời bạn cùng gia đình đến chung vui trong ngày hạnh phúc của hai chúng mình.";

  // Hạt ánh vàng nhẹ tạo chiều sâu sang trọng
  const particles = Array.from({ length: 18 }, (_, i) => ({
    x: ((i * 137) % 680) + 20,
    y: ((i * 251) % 1240) + 20,
    r: 1.5 + (i % 3),
    speed: 12 + (i % 5) * 6,
    alpha: 0.16 + (i % 4) * 0.06,
  }));

  const drawFrame = (elapsedSec: number) => {
    // Nền kem lụa ấm
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Viền chỉ vàng editorial
    const drawEditorialBorder = (alpha = 0.55) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#B89B72";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 28, WIDTH - 56, HEIGHT - 56);
      ctx.lineWidth = 0.75;
      ctx.strokeRect(38, 38, WIDTH - 76, HEIGHT - 76);
      ctx.restore();
    };

    const drawBokeh = () => {
      ctx.save();
      for (const p of particles) {
        const py = (p.y - elapsedSec * p.speed + HEIGHT) % HEIGHT;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = "#D4AF37";
        ctx.beginPath();
        ctx.arc(p.x, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    if (elapsedSec < 4.5) {
      // SCENE 1: Bìa + Ảnh Hero + Tên cặp đôi
      const t = elapsedSec / 4.5;
      const enter = easeOutCubic(Math.min(1, elapsedSec / 1.0));
      const fadeOut = elapsedSec > 3.9 ? 1 - (elapsedSec - 3.9) / 0.6 : 1;

      ctx.save();
      ctx.globalAlpha = fadeOut;

      if (heroImg) {
        drawCoverImage(ctx, heroImg, 0, 0, WIDTH, HEIGHT, 1.02 + t * 0.08);
        const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        grad.addColorStop(0, "rgba(25, 18, 15, 0.35)");
        grad.addColorStop(0.45, "rgba(25, 18, 15, 0.18)");
        grad.addColorStop(0.75, "rgba(25, 18, 15, 0.65)");
        grad.addColorStop(1, "rgba(25, 18, 15, 0.88)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        grad.addColorStop(0, "#7A1C24");
        grad.addColorStop(1, "#451015");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      drawEditorialBorder(0.65);
      drawBokeh();

      ctx.textAlign = "center";
      ctx.fillStyle = "#F5E6CA";
      ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("THIỆP MỜI THAM DỰ LỄ CƯỚI", WIDTH / 2, 130 + (1 - enter) * 18);

      // Đường kẻ trang trí
      ctx.strokeStyle = "rgba(245, 230, 202, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2 - 70, 156);
      ctx.lineTo(WIDTH / 2 + 70, 156);
      ctx.stroke();

      // Tên Cô dâu & Chú rể
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 60px 'Playfair Display', Georgia, serif";
      ctx.fillText(groom, WIDTH / 2, 920 + (1 - enter) * 24);
      ctx.fillStyle = "#E5C687";
      ctx.font = "italic 40px 'Playfair Display', Georgia, serif";
      ctx.fillText("&", WIDTH / 2, 976 + (1 - enter) * 24);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 60px 'Playfair Display', Georgia, serif";
      ctx.fillText(bride, WIDTH / 2, 1044 + (1 - enter) * 24);

      ctx.fillStyle = "#F5E6CA";
      ctx.font = "500 24px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText(`${weekday.toUpperCase()}  ·  ${dateLine}`, WIDTH / 2, 1135);

      ctx.restore();
    } else if (elapsedSec < 9.0) {
      // SCENE 2: Thời gian & Địa điểm tổ chức
      const local = elapsedSec - 4.5;
      const enter = easeOutCubic(Math.min(1, local / 0.8));
      const fadeOut = local > 3.9 ? 1 - (local - 3.9) / 0.6 : 1;

      ctx.save();
      ctx.globalAlpha = fadeOut;
      drawEditorialBorder(0.7);
      drawBokeh();

      ctx.textAlign = "center";
      ctx.fillStyle = "#7A1C24";
      ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("TRÂN TRỌNG KÍNH MỜI", WIDTH / 2, 190 + (1 - enter) * 20);

      ctx.fillStyle = "#1F1D1A";
      ctx.font = "600 44px 'Playfair Display', Georgia, serif";
      ctx.fillText(eventTitle, WIDTH / 2, 265 + (1 - enter) * 20);

      // Thẻ ngày giờ nổi bật
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E8E2D9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(76, 330, WIDTH - 152, 270, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#6B655E";
      ctx.font = "500 22px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText(`Vào lúc ${timeLine} · ${weekday}`, WIDTH / 2, 415);

      ctx.fillStyle = "#7A1C24";
      ctx.font = "700 54px 'Playfair Display', Georgia, serif";
      ctx.fillText(dateLine, WIDTH / 2, 495);

      ctx.fillStyle = "#B89B72";
      ctx.font = "italic 24px 'Playfair Display', Georgia, serif";
      ctx.fillText(`${groom} & ${bride}`, WIDTH / 2, 558);

      // Địa điểm
      ctx.fillStyle = "#7A1C24";
      ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("ĐỊA ĐIỂM TỔ CHỨC", WIDTH / 2, 700);

      ctx.fillStyle = "#1F1D1A";
      ctx.font = "600 32px 'Be Vietnam Pro', system-ui, sans-serif";
      const venueLines = wrapLines(ctx, venue, WIDTH - 140, 2);
      venueLines.forEach((line, idx) => {
        ctx.fillText(line, WIDTH / 2, 755 + idx * 44);
      });

      if (address) {
        ctx.fillStyle = "#5A534A";
        ctx.font = "400 23px 'Be Vietnam Pro', system-ui, sans-serif";
        const addrLines = wrapLines(ctx, address, WIDTH - 140, 3);
        addrLines.forEach((line, idx) => {
          ctx.fillText(line, WIDTH / 2, 855 + idx * 36);
        });
      }

      // Gia đình hai bên (nếu có)
      if (input.groomParents || input.brideParents) {
        ctx.strokeStyle = "#E8E2D9";
        ctx.beginPath();
        ctx.moveTo(110, 1000);
        ctx.lineTo(WIDTH - 110, 1000);
        ctx.stroke();

        ctx.fillStyle = "#6B655E";
        ctx.font = "600 17px 'Be Vietnam Pro', system-ui, sans-serif";
        if (input.groomParents) {
          ctx.fillText(`NHÀ TRAI: ${input.groomParents}`, WIDTH / 2, 1055);
        }
        if (input.brideParents) {
          ctx.fillText(`NHÀ GÁI: ${input.brideParents}`, WIDTH / 2, 1098);
        }
      }

      ctx.restore();
    } else if (elapsedSec < 13.0) {
      // SCENE 3: Slideshow ảnh kỷ niệm (tối đa 3 ảnh)
      const local = elapsedSec - 9.0;
      const slideLen = 4.0 / Math.max(1, loadedGallery.length);
      const slideIdx = Math.min(
        loadedGallery.length - 1,
        Math.floor(local / slideLen),
      );
      const slideProgress = (local - slideIdx * slideLen) / slideLen;
      const fadeIn = Math.min(1, slideProgress / 0.22);
      const fadeOut = local > 3.5 ? 1 - (local - 3.5) / 0.5 : 1;

      ctx.save();
      ctx.globalAlpha = fadeIn * fadeOut;
      drawEditorialBorder(0.65);

      const photo = loadedGallery[slideIdx];
      if (photo) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(64, 150, WIDTH - 128, 860, 28);
        ctx.clip();
        drawCoverImage(ctx, photo, 64, 150, WIDTH - 128, 860, 1.03 + slideProgress * 0.08);
        ctx.restore();

        ctx.strokeStyle = "#B89B72";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(64, 150, WIDTH - 128, 860, 28);
        ctx.stroke();
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#7A1C24";
      ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("KHOẢNH KHẮC HẠNH PHÚC", WIDTH / 2, 102);

      ctx.fillStyle = "#4A453E";
      ctx.font = "italic 25px 'Playfair Display', Georgia, serif";
      const quoteLines = wrapLines(ctx, `“${quote}”`, WIDTH - 130, 3);
      quoteLines.forEach((line, idx) => {
        ctx.fillText(line, WIDTH / 2, 1082 + idx * 38);
      });

      ctx.restore();
    } else {
      // SCENE 4: Lời mời + Mã QR mở thiệp đầy đủ
      const local = elapsedSec - 13.0;
      const enter = easeOutCubic(Math.min(1, local / 0.7));

      ctx.save();
      drawEditorialBorder(0.75);
      drawBokeh();

      ctx.textAlign = "center";
      ctx.fillStyle = "#7A1C24";
      ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("HẸN GẶP BẠN TRONG NGÀY VUI", WIDTH / 2, 230 + (1 - enter) * 16);

      ctx.fillStyle = "#1F1D1A";
      ctx.font = "600 48px 'Playfair Display', Georgia, serif";
      ctx.fillText(`${groom} & ${bride}`, WIDTH / 2, 310 + (1 - enter) * 16);

      ctx.fillStyle = "#6B655E";
      ctx.font = "500 22px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText(dateLine, WIDTH / 2, 368);

      // Khung mã QR
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#B89B72";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 155, 440, 310, 310, 28);
      ctx.fill();
      ctx.stroke();

      ctx.drawImage(qrCanvas, WIDTH / 2 - 120, 475, 240, 240);

      ctx.fillStyle = "#1F1D1A";
      ctx.font = "600 24px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("Quét mã QR để xem thiệp đầy đủ", WIDTH / 2, 825);

      ctx.fillStyle = "#6B655E";
      ctx.font = "400 20px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillText("Xem bản đồ chỉ đường · Gửi lời chúc · Xác nhận tham dự", WIDTH / 2, 870);

      ctx.fillStyle = "#7A1C24";
      ctx.font = "600 20px 'Be Vietnam Pro', system-ui, sans-serif";
      const cleanUrl = input.publicUrl.replace(/^https?:\/\//, "");
      ctx.fillText(cleanUrl, WIDTH / 2, 955);

      ctx.restore();
    }
  };

  return new Promise<InvitationVideoResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      try {
        audioSource?.stop();
      } catch {
        // Bỏ qua nếu đã dừng
      }
      if (audioCtx && audioCtx.state !== "closed") {
        void audioCtx.close().catch(() => {});
      }
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    const onAbort = () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
      reject(new Error("Đã hủy xuất video."));
    };

    options?.signal?.addEventListener("abort", onAbort, { once: true });

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      options?.signal?.removeEventListener("abort", onAbort);
      cleanup();
      const blob = new Blob(chunks, {
        type: mimeType || (extension === "mp4" ? "video/mp4" : "video/webm"),
      });
      options?.onProgress?.(100, "Hoàn tất!");
      resolve({
        blob,
        mimeType: blob.type,
        extension,
        durationSec: DURATION_SEC,
      });
    };

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      options?.signal?.removeEventListener("abort", onAbort);
      cleanup();
      reject(new Error("Không thể ghi video trên trình duyệt này."));
    };

    const startTime = performance.now();
    drawFrame(0);
    recorder.start(250);
    try {
      audioSource?.start();
    } catch {
      // Bỏ qua nếu không có audio
    }

    const tick = (now: number) => {
      if (finished) return;
      const elapsedMs = now - startTime;
      const elapsedSec = Math.min(DURATION_SEC, elapsedMs / 1000);
      drawFrame(elapsedSec);

      const pct = Math.min(98, 12 + Math.round((elapsedMs / DURATION_MS) * 86));
      options?.onProgress?.(pct, `Đang dựng video (${elapsedSec.toFixed(1)}s / ${DURATION_SEC.toFixed(0)}s)...`);

      if (elapsedMs >= DURATION_MS) {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
