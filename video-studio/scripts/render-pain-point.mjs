/**
 * Điều phối render Mode 2 (PainPointStoryViral) trên Windows:
 * - Tự động trỏ TEMP/TMP về video-studio/tmp để tránh lỗi Permission denied.
 * - Hỗ trợ project mặc định `chot-mam-tiec` (giữ nguyên tương thích ngược) và `theo-doi-mo-thiep` với `--hook A|B|C`.
 * - Với `theo-doi-mo-thiep`: tính động mốc cắt 5 cảnh, phụ đề và HighlightBox từ timestamp Faster-Whisper (KHÔNG hard-code giây).
 * - Render MP4 (h264, crf 17, yuv420p, aac 192k 44.1kHz, +faststart) + xuất ảnh check SafeZone.
 * - Chạy ffprobe + ffmpeg volumedetect và in báo cáo nghiệm thu.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_DIR = path.resolve(__dirname, "..");

const FPS = 30;
const TRANSITION_FRAMES = 10;

const REELS_SAFE_ZONE = {
  top: 240,
  bottom: 420,
  left: 80,
  right: 180,
  width: 820,
  height: 1260,
};

const UNOPENED_SAFE_ZONE = {
  top: 269,
  bottom: 672,
  left: 65,
  right: 65,
  width: 950,
  height: 979,
};

const UNOPENED_HOOKS = {
  a: {
    key: "a",
    hookText: "38 khách CHƯA MỞ thiệp cưới",
    spokenHook: "Gửi thiệp cưới rồi, khách im re?",
  },
  b: {
    key: "b",
    hookText: "150 thiệp gửi đi, 38 CHƯA MỞ",
    spokenHook: "Gửi 150 thiệp cưới, 38 người chưa mở.",
  },
  c: {
    key: "c",
    hookText: "Ai CHƯA MỞ thiệp cưới của bạn?",
    spokenHook: "Đừng đợi tới ngày cưới mới biết ai chưa mở thiệp.",
  },
};

const CLONE_HOOKS = {
  a: {
    key: "a",
    hookText: "Gửi chung 1 thiệp? Khách dễ ĐI NHẦM SẢNH",
    spokenHook: "Nhà trai tiệc sáng, nhà gái tiệc tối — gửi chung một thiệp là khách đi nhầm sảnh ngay.",
  },
  b: {
    key: "b",
    hookText: "2 nhà 2 sảnh — Đừng gửi chung 1 thiệp",
    spokenHook: "Hai nhà cưới khác ngày, khác sảnh — nhồi chung một thiệp khách đọc rối lắm.",
  },
  c: {
    key: "c",
    hookText: "Tách 2 thiệp Nhà Trai – Nhà Gái cực gọn",
    spokenHook: "Làm sao tách riêng thiệp Nhà Trai, Nhà Gái mà không phải làm lại từ đầu?",
  },
};

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      args[key] = next;
      i++;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function runChecked(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: STUDIO_DIR,
    stdio: "inherit",
    shell: process.platform === "win32",
    ...opts,
  });
  if (res.status !== 0) {
    throw new Error(`Lệnh thất bại (${res.status}): ${cmd} ${args.join(" ")}`);
  }
}

function discoverBgmFile(bgmArg) {
  const bgmDir = path.join(STUDIO_DIR, "public", "bgm");
  if (bgmArg) {
    const target = path.basename(bgmArg);
    if (!fs.existsSync(path.join(bgmDir, target))) {
      throw new Error(`Không tìm thấy file nhạc ${target} trong ${bgmDir}`);
    }
    return target;
  }
  const preferred = "nhat-ky-mua-yeu-acoustic.mp3";
  if (fs.existsSync(path.join(bgmDir, preferred))) return preferred;
  const files = fs
    .readdirSync(bgmDir)
    .filter((f) => /\.(mp3|wav|m4a|aac)$/i.test(f))
    .sort((a, b) => a.localeCompare(b));
  if (files.length === 0) {
    throw new Error(`Thư mục ${bgmDir} đang trống! Hãy chép ít nhất 1 file nhạc vào đây.`);
  }
  return files[0];
}

function normalizeVi(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tìm mốc giây bắt đầu của cụm từ khóa đầu tiên trong mảng words Faster-Whisper */
function findKeywordStartSec(words, candidatePatterns, fallbackSec, minSec = 0) {
  const normWords = words.map((w) => ({
    token: normalizeVi(w.word),
    start: Number(w.start),
    end: Number(w.end),
  }));

  for (const pat of candidatePatterns) {
    const tokens = normalizeVi(pat).split(" ").filter(Boolean);
    if (tokens.length === 0) continue;
    for (let i = 0; i <= normWords.length - tokens.length; i++) {
      if (normWords[i].start < minSec) continue;
      let matched = true;
      for (let j = 0; j < tokens.length; j++) {
        const tw = normWords[i + j].token;
        const pt = tokens[j];
        if (tw !== pt && !(pt.length >= 3 && tw.includes(pt))) {
          matched = false;
          break;
        }
      }
      if (matched) return normWords[i].start;
    }
  }
  return fallbackSec;
}

/**
 * Chuẩn hóa phụ đề hiển thị: nếu Faster-Whisper gõ nhầm chính tả thương hiệu hoặc câu,
 * vẫn giữ đúng start/end gốc từ Whisper và làm sạch các lỗi phổ biến.
 */
function sanitizeUnopenedPhrases(phrases) {
  return (phrases || []).map((p, idx) => {
    let text = String(p.text || "").trim();
    text = text
      .replace(/invi\s*(?:grate|web|wed+|wet|wead|well)?\s*(?:chẩm|chấm|\.)?\s*(?:date|det|de|đết|đét|đê)\.?/giu, "inviwedd.date")
      .replace(/(?<![\p{L}\p{N}])(?:gia|za|da)\s*l[oô](?![\p{L}\p{N}])/giu, "Zalo")
      .replace(/(?<![\p{L}\p{N}])zalo(?![\p{L}\p{N}])/giu, "Zalo")
      .replace(/(?<![\p{L}\p{N}])im\s*ra(?![\p{L}\p{N}])/giu, "im re")
      .replace(/(?<![\p{L}\p{N}])khách\s*quen\s*ngày(?![\p{L}\p{N}])/giu, "khách quên ngày")
      .replace(/(?<![\p{L}\p{N}])danh\s*sát(?![\p{L}\p{N}])/giu, "danh sách")
      .replace(/(?<![\p{L}\p{N}])tuyệt\s*sáng(?![\p{L}\p{N}])/giu, "tiệc sáng")
      .replace(/(?<![\p{L}\p{N}])tuyệt\s*tối(?![\p{L}\p{N}])/giu, "tiệc tối")
      .replace(/(?<![\p{L}\p{N}])đi\s*nhằm(?![\p{L}\p{N}])/giu, "đi nhầm")
      .replace(/(?<![\p{L}\p{N}])chủ\s*hôm(?![\p{L}\p{N}])/giu, "chủ hôn")
      .replace(/(?<![\p{L}\p{N}])dành\s*sách(?![\p{L}\p{N}])/giu, "danh sách")
      .replace(/(?<![\p{L}\p{N}])khắp\./giu, "khách.")
      .replace(/(?<![\p{L}\p{N}])bản\s*quản\s*lý(?![\p{L}\p{N}])/giu, "bảng quản lý")
      .replace(/(?<![\p{L}\p{N}])linh\s*riêng(?![\p{L}\p{N}])/giu, "link riêng")
      .replace(/(?<![\p{L}\p{N}])tắt\s*luôn\s*danh\s*sách(?![\p{L}\p{N}])/giu, "tách luôn danh sách")
      .replace(/(?<![\p{L}\p{N}])Nhân\s*Bản(?![\p{L}\p{N}])/gu, "nhân bản")
      .replace(/chọn,\s*chưa\s*xem/giu, "chọn 'Chưa xem'")
      .replace(/(?<![\p{L}\p{N}])chua\s*xem(?![\p{L}\p{N}])/giu, "chưa xem")
      .replace(/ngay,\s*chép\s*lời\s*mời/giu, "ngay. Chép lời mời")
      .replace(/\s+\./g, ".")
      .replace(/\s+,/g, ",");
    if (idx === 0 && text.length > 0) {
      text = text[0].toUpperCase() + text.slice(1);
    }
    return { ...p, text };
  });
}

function buildUnopenedProps({ hookKey, bgmFile, bgmStartSec, tsData, voFile }) {
  const hookDef = UNOPENED_HOOKS[hookKey];
  if (!hookDef) {
    throw new Error(`--hook không hợp lệ: "${hookKey}". Chỉ chấp nhận A, B hoặc C.`);
  }
  const words = Array.isArray(tsData.words) ? tsData.words : [];
  const voDurationSec = Number(tsData.durationSec || 16.5);

  // Dò mốc chuyển cảnh động theo Faster-Whisper timestamps (KHÔNG hard-code giây)
  const chatStartSec = findKeywordStartSec(
    words,
    ["hoi thang", "hoi", "ngai"],
    Math.min(2.6, voDurationSec * 0.16),
    1.1,
  );
  const filterStartSec = findKeywordStartSec(
    words,
    ["mo danh sach", "danh sach", "chon chua xem"],
    Math.min(5.6, voDurationSec * 0.34),
    chatStartSec + 1.4,
  );
  const zaloStartSec = findKeywordStartSec(
    words,
    ["chep loi moi", "sao chep", "loi moi"],
    Math.min(9.5, voDurationSec * 0.56),
    filterStartSec + 1.8,
  );
  const ctaStartSecRaw = findKeywordStartSec(
    words,
    ["tao thiep thu", "tao thiep", "mien phi tai"],
    Math.max(11.8, voDurationSec - 2.6),
    zaloStartSec + 1.6,
  );
  // Hook Guard: tuyệt đối không hiện tên / logo InviWedd trước giây thứ 10
  // Kéo dài hold của thẻ CTA cuối (+0.75s) -> tổng video ~21.8s, CTA sạch ~3.5s rồi fade-out BGM 1.4s
  const ctaStartSec = Math.max(10.2, Math.min(voDurationSec - 2.35, ctaStartSecRaw + 0.32));
  const endTailSec = 1.06;
  const targetTotalSec = Math.max(21.5, Math.min(22.4, voDurationSec + endTailSec));

  // Transition mode: fade-through-cream (tuần tự không chồng lấn -> 0 ghosting chữ giữa các cảnh)
  const hookNet = Math.round(chatStartSec * FPS);
  const chatNet = Math.round((filterStartSec - chatStartSec) * FPS);
  const filterNet = Math.round((zaloStartSec - filterStartSec) * FPS);
  const zaloNet = Math.round((ctaStartSec - zaloStartSec) * FPS);
  const ctaNet = Math.max(90, Math.round(targetTotalSec * FPS) - hookNet - chatNet - filterNet - zaloNet);

  const hookDurationFrames = Math.max(48, hookNet);
  const chatSceneDurationFrames = Math.max(54, chatNet);
  const rsvpDurationFrames = Math.max(66, filterNet);
  const dashboardDurationFrames = Math.max(78, zaloNet);
  const ctaDurationFrames = Math.max(90, ctaNet);

  const totalFrames =
    hookDurationFrames +
    chatSceneDurationFrames +
    rsvpDurationFrames +
    dashboardDurationFrames +
    ctaDurationFrames;

  // Mốc bật HighlightBox tính động theo Faster-Whisper tương đối trong từng Sequence
  const filterKeywordSec = findKeywordStartSec(
    words,
    ["chua xem", "ba muoi tam", "38"],
    filterStartSec + 0.65,
    filterStartSec,
  );
  const filterHlStart = Math.max(8, Math.round((filterKeywordSec - filterStartSec) * FPS));
  const filterHlEnd = Math.max(filterHlStart + 36, rsvpDurationFrames - 10);

  const zaloKeywordSec = findKeywordStartSec(
    words,
    ["mo zalo", "mo gia lo", "gia lo", "zalo", "nhan dung"],
    zaloStartSec + 0.75,
    zaloStartSec,
  );
  const zaloHlStart = Math.max(10, Math.round((zaloKeywordSec - zaloStartSec) * FPS));
  const zaloHlEnd = Math.max(zaloHlStart + 36, dashboardDurationFrames - 10);

  // Floating Toast Overlay đồng bộ UI InviWedd nằm trong Safe Zone (bottom >= 420px, phía trên phụ đề)
  const toastStartFrame = Math.max(20, zaloHlStart - 8);
  const toastEndFrame = Math.max(toastStartFrame + 60, dashboardDurationFrames - 14);

  // Tọa độ transform / HighlightBox đã tách nhãn ra vùng trống & giữ trọn trong REELS_SAFE_ZONE (820×1260)
  const props = {
    project: "theo-doi-mo-thiep",
    hookEyebrow: "",
    hookText: hookDef.hookText,
    hookSubLabel: "Trên 150 thiệp đã gửi qua Zalo",
    hookBounceNumber: "38",
    hookCardTopPx: 320,
    hookBackdropBlur: true,
    hookExitFadeFrames: 8,
    disclaimerTopPx: 246,
    hookStyle: "sharp-frame0",
    transitionMode: "fade-through-cream",
    painAmountTarget: 0,
    painAmountSuffix: "",
    ctaTitle: "Biết rõ ai chưa mở thiệp",
    ctaSubtitle: "Tạo thiệp thử miễn phí tại",
    ctaNote: "Miễn phí đến 20 khách",
    domain: "inviwedd.date",
    voFile,
    bgmFile,
    bgmStartSec,
    bgmDuckVolume: 0.08,
    bgmIdleVolume: 0.20,
    hookBgClip: "01-hook-list.mp4",
    rsvpClip: "02-filter-unopened.mp4",
    dashboardClip: "03-copy-open-zalo.mp4",
    hookDurationFrames,
    chatSceneDurationFrames,
    rsvpDurationFrames,
    dashboardDurationFrames,
    ctaDurationFrames,
    transitionFrames: 0,
    safeZone: REELS_SAFE_ZONE,
    // Phụ đề bắt đầu ngay từ 0.0s, cố định trong REELS_SAFE_ZONE (bottom >= 420px)
    subtitleBottomPx: 444,
    hideSubtitlesBeforeFrame: 0,
    illustrationDisclaimer: "Số liệu minh họa",
    scene1Transform: {
      startScale: 1.0,
      midScale: 1.0,
      endScale: 1.0,
      startY: 0,
      midY: 0,
      endY: 0,
      originYPercent: 32,
    },
    scene1Highlight: {
      x: 52,
      y: 560,
      width: 230,
      height: 76,
      startFrame: filterHlStart,
      endFrame: filterHlEnd,
      label: "38 khách chưa mở",
      // Khoảng trống trắng giữa "Hiển thị 38 khách · Chưa xem" và "× Xóa bộ lọc" — không che chip nào
      labelPosition: { x: 472, y: 734 },
      accentColor: "#B3392A",
    },
    scene2Transform: {
      startScale: 1.0,
      midScale: 1.0,
      endScale: 1.0,
      startY: 0,
      midY: 0,
      endY: 0,
      originYPercent: 36,
    },
    scene2Highlight: {
      x: 604,
      y: 636,
      width: 88,
      height: 88,
      startFrame: zaloHlStart,
      endFrame: zaloHlEnd,
      label: "Mở Zalo nhắc riêng",
      // Khoảng trống bên phải cụm tab "Danh sách | Theo bàn tiệc", dưới badge "Số liệu minh họa"
      labelPosition: { x: 465, y: 300 },
      accentColor: "#8B1E24",
    },
    floatingToast: {
      text: 'Đã sao chép lời mời cho "Chị Minh Thư"',
      startFrame: toastStartFrame,
      endFrame: toastEndFrame,
      bottomPx: 562,
      maskBottomHeightPx: 210,
    },
    phrases: sanitizeUnopenedPhrases(tsData.phrases || []),
    speechSegments: tsData.speechSegments || [],
    debugSafeZone: false,
  };

  // Kiểm tra đúng 7 mốc bắt buộc (bật SafeZoneOverlay debug={true} 820×1260)
  const checkFrames = [
    { name: "v2-01-hook-0.6s.png", frame: Math.round(0.6 * FPS) },
    { name: "v2-02-trans-hook-chat-2.85s.png", frame: Math.round(2.85 * FPS) },
    { name: "v2-03-trans-chat-filter-6.85s.png", frame: Math.round(6.85 * FPS) },
    { name: "v2-04-filter-9.8s.png", frame: Math.round(9.8 * FPS) },
    { name: "v2-05-zalo-toast-14.0s.png", frame: Math.round(14.0 * FPS) },
    { name: "v2-06-trans-zalo-cta-18.1s.png", frame: Math.round(18.1 * FPS) },
    { name: "v2-07-cta-20.5s.png", frame: Math.min(totalFrames - 1, Math.round(20.5 * FPS)) },
  ];

  return {
    props,
    totalFrames,
    checkFrames,
    cutLog: {
      voDurationSec,
      chatStartSec: Number(chatStartSec.toFixed(2)),
      filterStartSec: Number(filterStartSec.toFixed(2)),
      zaloStartSec: Number(zaloStartSec.toFixed(2)),
      ctaStartSec: Number(ctaStartSec.toFixed(2)),
      hookGuardPassed: ctaStartSec >= 10.0,
      totalSec: Number((totalFrames / FPS).toFixed(2)),
      ctaCleanSec: Number(((ctaDurationFrames - 3) / FPS).toFixed(2)),
      filterHlFrames: [filterHlStart, filterHlEnd],
      zaloHlFrames: [zaloHlStart, zaloHlEnd],
      toastFrames: [toastStartFrame, toastEndFrame],
    },
  };
}

/**
 * Gộp các cụm phụ đề lẻ 1 từ (ví dụ "đó.", "ngay,") vào cụm liền kề để phụ đề luôn tròn ý (2–5 từ/nhịp).
 */
function mergeShortSubtitlePhrases(phrases) {
  const result = [];
  for (const p of phrases || []) {
    const text = String(p.text || "").trim();
    if (!text) continue;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    if (wordCount <= 1 && result.length > 0) {
      const prev = result[result.length - 1];
      prev.text = `${prev.text} ${text}`.replace(/\s+/g, " ").trim();
      prev.end = Math.max(prev.end, Number(p.end));
    } else {
      result.push({ ...p, text });
    }
  }
  return result;
}

function buildCloneSecondProps({ hookKey, bgmFile, bgmStartSec, tsData, voFile }) {
  const hookDef = CLONE_HOOKS[hookKey];
  if (!hookDef) {
    throw new Error(`--hook không hợp lệ: "${hookKey}". Chỉ chấp nhận A, B hoặc C.`);
  }
  const words = Array.isArray(tsData.words) ? tsData.words : [];
  const voDurationSec = Number(tsData.durationSec || 20.5);

  const interludeStartSec = findKeywordStartSec(
    words,
    ["chua ke", "ten chu hon", "chu hon"],
    Math.min(3.5, voDurationSec * 0.18),
    1.8,
  );
  const dialogStartSec = findKeywordStartSec(
    words,
    ["tren bang quan ly", "bang quan ly", "ban quan ly", "bam tao thiep"],
    Math.min(7.2, voDurationSec * 0.35),
    interludeStartSec + 1.6,
  );
  const readyStartSec = findKeywordStartSec(
    words,
    ["tu dao", "dao ten", "nha trai nha gai"],
    Math.min(12.8, voDurationSec * 0.60),
    dialogStartSec + 2.0,
  );
  const ctaStartSecRaw = findKeywordStartSec(
    words,
    ["tao thiep thu", "mien phi tai", "inviwedd", "invi"],
    Math.max(15.0, voDurationSec - 2.9),
    readyStartSec + 1.8,
  );
  const ctaStartSec = Math.max(10.2, ctaStartSecRaw);
  // Giữ trọn 100% hơi thở tự nhiên của giọng đọc Gemini (không cắt cụt câu cuối)
  const endTailSec = 0.85;
  const targetTotalSec = Math.max(18.0, Math.min(28.0, Math.max(voDurationSec + endTailSec, ctaStartSec + 2.2)));

  const hookNet = Math.round(interludeStartSec * FPS);
  const chatNet = Math.round((dialogStartSec - interludeStartSec) * FPS);
  const dialogNet = Math.round((readyStartSec - dialogStartSec) * FPS);
  const readyNet = Math.round((ctaStartSec - readyStartSec) * FPS);
  const ctaNet = Math.max(58, Math.round(targetTotalSec * FPS) - hookNet - chatNet - dialogNet - readyNet);

  const hookDurationFrames = Math.max(48, hookNet + TRANSITION_FRAMES);
  const chatSceneDurationFrames = Math.max(54, chatNet + TRANSITION_FRAMES);
  const rsvpDurationFrames = Math.max(66, dialogNet + TRANSITION_FRAMES);
  const dashboardDurationFrames = Math.max(78, readyNet + TRANSITION_FRAMES);
  const ctaDurationFrames = Math.max(60, ctaNet);

  const totalFrames =
    hookDurationFrames +
    chatSceneDurationFrames +
    rsvpDurationFrames +
    dashboardDurationFrames +
    ctaDurationFrames -
    4 * TRANSITION_FRAMES;

  const props = {
    project: "tach-thiep-nha-trai-nha-gai",
    hookEyebrow: "",
    hookText: hookDef.hookText,
    hookCardTopPx: 750,
    hookStyle: "sharp-frame0",
    interludeVariant: "confused-guest",
    painAmountTarget: 0,
    painAmountSuffix: "",
    ctaTitle: "2 thiệp riêng cho 2 nhà",
    ctaSubtitle: "Tạo thiệp thử miễn phí tại",
    ctaNote: "Gói Standard 159k · Tặng thiệp thứ 2",
    domain: "inviwedd.date",
    voFile,
    bgmFile,
    bgmStartSec,
    hookBgClip: "01-hook-banner.mp4",
    rsvpClip: "02-clone-dialog.mp4",
    dashboardClip: "03-second-wedding-ready.mp4",
    hookDurationFrames,
    chatSceneDurationFrames,
    rsvpDurationFrames,
    dashboardDurationFrames,
    ctaDurationFrames,
    transitionFrames: TRANSITION_FRAMES,
    safeZone: UNOPENED_SAFE_ZONE,
    subtitleBottomPx: 360,
    hideSubtitlesBeforeFrame: Math.max(36, hookNet),
    illustrationDisclaimer: "Giao diện minh họa",
    scene1Transform: {
      startScale: 1.0,
      midScale: 1.0,
      endScale: 1.0,
      startY: 0,
      midY: 0,
      endY: 0,
      originYPercent: 50,
    },
    scene1Highlight: {
      x: 96,
      y: 896,
      width: 888,
      height: 298,
      startFrame: 22,
      endFrame: Math.max(70, rsvpDurationFrames - 18),
      label: "Giữ nguyên ảnh & mẫu thiệp",
      labelAlign: "left",
      accentColor: "#8B1E24",
    },
    scene2Transform: {
      startScale: 1.0,
      midScale: 1.0,
      endScale: 1.0,
      startY: 220,
      midY: 220,
      endY: 220,
      originYPercent: 0,
    },
    scene2Highlight: {
      x: 20,
      y: 392,
      width: 426,
      height: 68,
      startFrame: 12,
      endFrame: Math.max(60, dashboardDurationFrames - 16),
      label: "Link riêng · Khách tách biệt",
      labelAlign: "inline-right",
      accentColor: "#2F6F4E",
    },
    phrases: sanitizeUnopenedPhrases(mergeShortSubtitlePhrases(tsData.phrases || [])),
    speechSegments: tsData.speechSegments || [],
    debugSafeZone: false,
  };

  const s1Start = 0;
  const s2Start = hookDurationFrames - TRANSITION_FRAMES;
  const s3Start = s2Start + chatSceneDurationFrames - TRANSITION_FRAMES;
  const s4Start = s3Start + rsvpDurationFrames - TRANSITION_FRAMES;
  const s5Start = s4Start + dashboardDurationFrames - TRANSITION_FRAMES;

  const checkFrames = [
    { name: "frame0-hook.png", frame: 0 },
    { name: "mid-scene1-hook.png", frame: Math.round(s1Start + hookNet / 2) },
    { name: "mid-scene2-confused.png", frame: Math.round(s2Start + chatNet / 2) },
    { name: "mid-scene3-dialog.png", frame: Math.round(s3Start + dialogNet / 2) },
    { name: "mid-scene4-ready.png", frame: Math.round(s4Start + readyNet / 2) },
    { name: "mid-scene5-cta.png", frame: Math.min(totalFrames - 1, Math.round(s5Start + ctaNet / 2)) },
  ];

  return {
    props,
    totalFrames,
    checkFrames,
    cutLog: {
      voDurationSec,
      interludeStartSec: Number(interludeStartSec.toFixed(2)),
      dialogStartSec: Number(dialogStartSec.toFixed(2)),
      readyStartSec: Number(readyStartSec.toFixed(2)),
      ctaStartSec: Number(ctaStartSec.toFixed(2)),
      hookGuardPassed: ctaStartSec >= 10.0,
      totalSec: Number((totalFrames / FPS).toFixed(2)),
    },
  };
}

function main() {
  const args = parseArgs(process.argv);
  const project = (args.project || "chot-mam-tiec").trim().toLowerCase().replace(/_/g, "-");
  const isUnopened = project === "theo-doi-mo-thiep";
  const isClone = project === "tach-thiep-nha-trai-nha-gai";
  const hookKey = (args.hook || "a").trim().toLowerCase();

  const voProjectId = isUnopened || isClone ? `${project}-hook-${hookKey}` : project;
  const outName = args.out || (isUnopened || isClone ? `${project}-hook-${hookKey}.mp4` : `${project}-viral-v1.mp4`);
  const defaultInstrumental =
    isUnopened && fs.existsSync(path.join(STUDIO_DIR, "public", "bgm", "inviwedd-original-piano-v7.wav"))
      ? "inviwedd-original-piano-v7.wav"
      : undefined;
  const bgmFile = discoverBgmFile(args.bgm || defaultInstrumental);
  const bgmStartSec =
    args["bgm-start"] !== undefined
      ? Number(args["bgm-start"])
      : bgmFile === "inviwedd-original-piano-v7.wav"
        ? 0
        : 18;

  const tmpDir = path.join(STUDIO_DIR, "tmp");
  const voProjDir = path.join(tmpDir, voProjectId);
  const clipProjDir = path.join(tmpDir, project);

  const tsPath = args.timestamps
    ? path.resolve(STUDIO_DIR, args.timestamps)
    : path.join(voProjDir, "voice-timestamps.json");
  if (!fs.existsSync(tsPath)) {
    throw new Error(`Chưa có ${tsPath}. Hãy chạy bước tạo giọng đọc cho "${voProjectId}" trước.`);
  }

  const tsData = JSON.parse(fs.readFileSync(tsPath, "utf-8"));
  const voFile = args.vo ? path.basename(args.vo) : tsData.voFile || `${voProjectId}.mp3`;
  if (!fs.existsSync(path.join(STUDIO_DIR, "public", "vo", voFile))) {
    throw new Error(`Không tìm thấy file voiceover tại video-studio/public/vo/${voFile}`);
  }

  const manifestPath = path.join(clipProjDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Chưa có ${manifestPath}. Hãy chạy bước quay micro-clips cho "${project}" trước.`);
  }

  let props;
  let totalFrames;
  let checkFrames;
  let cutLog = null;
  let checkDir;

  if (isUnopened) {
    const built = buildUnopenedProps({ hookKey, bgmFile, bgmStartSec, tsData, voFile });
    props = built.props;
    props.phrases = sanitizeUnopenedPhrases(mergeShortSubtitlePhrases(tsData.phrases || []));
    totalFrames = built.totalFrames;
    checkFrames = built.checkFrames;
    cutLog = built.cutLog;
    const layoutOverridePath = path.join(STUDIO_DIR, "src", "props", "theo-doi-mo-thiep-layout.json");
    if (fs.existsSync(layoutOverridePath)) {
      const ov = JSON.parse(fs.readFileSync(layoutOverridePath, "utf-8"));
      if (ov.scene1Transform) props.scene1Transform = ov.scene1Transform;
      if (ov.scene2Transform) props.scene2Transform = ov.scene2Transform;
      if (ov.scene1Highlight) props.scene1Highlight = { ...props.scene1Highlight, ...ov.scene1Highlight };
      if (ov.scene2Highlight) props.scene2Highlight = { ...props.scene2Highlight, ...ov.scene2Highlight };
    }
    checkDir = path.join(STUDIO_DIR, "out", "check-mode2");
    console.log("[UNOPENED DYNAMIC CUTS]", cutLog);
  } else if (isClone) {
    const built = buildCloneSecondProps({ hookKey, bgmFile, bgmStartSec, tsData, voFile });
    props = built.props;
    totalFrames = built.totalFrames;
    checkFrames = built.checkFrames;
    cutLog = built.cutLog;
    const layoutOverridePath = path.join(STUDIO_DIR, "src", "props", "tach-thiep-layout.json");
    if (fs.existsSync(layoutOverridePath)) {
      const ov = JSON.parse(fs.readFileSync(layoutOverridePath, "utf-8"));
      if (ov.scene1Transform) props.scene1Transform = ov.scene1Transform;
      if (ov.scene2Transform) props.scene2Transform = ov.scene2Transform;
      if (ov.scene1Highlight) props.scene1Highlight = { ...props.scene1Highlight, ...ov.scene1Highlight };
      if (ov.scene2Highlight) props.scene2Highlight = { ...props.scene2Highlight, ...ov.scene2Highlight };
    }
    checkDir = path.join(STUDIO_DIR, "out", `check-tach-thiep-${hookKey}`);
    console.log("[CLONE SECOND DYNAMIC CUTS]", cutLog);
  } else {
    // Giữ nguyên 100% logic tương thích ngược cho chot-mam-tiec
    const voFrames = Math.ceil(Number(tsData.durationSec || 17) * FPS);
    const ctaDurationFrames = 68;
    const targetTotalFrames = Math.min(720, Math.max(555, voFrames + 36));
    const hookDurationFrames = 84;
    const remaining = targetTotalFrames + 3 * TRANSITION_FRAMES - hookDurationFrames - ctaDurationFrames;
    const rsvpDurationFrames = Math.min(180, Math.max(120, Math.round(remaining * 0.4)));
    const dashboardDurationFrames = Math.max(150, remaining - rsvpDurationFrames);

    totalFrames =
      hookDurationFrames +
      rsvpDurationFrames +
      dashboardDurationFrames +
      ctaDurationFrames -
      3 * TRANSITION_FRAMES;

    props = {
      project,
      hookEyebrow: "CHỐT MÂM TIỆC CƯỚI",
      hookText: "Đặt dư 3 mâm tiệc cưới là bay gọn",
      painAmountTarget: 15000000,
      painAmountSuffix: "đ",
      ctaTitle: "Chốt mâm chuẩn từng ghế",
      ctaSubtitle: "Tạo thử miễn phí tại",
      domain: "inviwedd.date",
      voFile,
      bgmFile,
      bgmStartSec,
      hookBgClip: "01-hook-bg.mp4",
      rsvpClip: "02-rsvp-tap.mp4",
      dashboardClip: "03-dashboard-stats.mp4",
      hookDurationFrames,
      rsvpDurationFrames,
      dashboardDurationFrames,
      ctaDurationFrames,
      transitionFrames: TRANSITION_FRAMES,
      phrases: tsData.phrases || [],
      speechSegments: tsData.speechSegments || [],
      debugSafeZone: false,
    };

    checkDir = path.join(STUDIO_DIR, "out", "check-mode2");
    checkFrames = [
      { name: `${project}-check-01-hook-0.5s.png`, frame: Math.round(0.5 * FPS) },
      { name: `${project}-check-02-mid-50pct.png`, frame: Math.round(totalFrames * 0.5) },
      { name: `${project}-check-03-end-minus-1s.png`, frame: Math.max(0, totalFrames - FPS) },
    ];
  }

  const propsPath = path.join(tmpDir, `${voProjectId}-mode2-props.json`);
  const debugPropsPath = path.join(tmpDir, `${voProjectId}-mode2-debug-props.json`);
  fs.writeFileSync(propsPath, JSON.stringify(props, null, 2), "utf-8");
  fs.writeFileSync(
    debugPropsPath,
    JSON.stringify({ ...props, debugSafeZone: true }, null, 2),
    "utf-8",
  );

  const outDir = args["out-dir"]
    ? path.resolve(STUDIO_DIR, args["out-dir"])
    : isClone
      ? path.resolve(STUDIO_DIR, "..", "output", "final")
      : path.join(STUDIO_DIR, "out");
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(checkDir, { recursive: true });
  const rawOutMp4 = path.join(tmpDir, `${voProjectId}-mode2-raw.mp4`);
  const finalOutMp4 = path.join(outDir, outName);

  const env = {
    ...process.env,
    TEMP: tmpDir,
    TMP: tmpDir,
  };

  console.log(
    `[RENDER MODE 2] project=${project}, id=${voProjectId}, vo=${voFile} (${tsData.durationSec}s), bgm=${bgmFile}, totalFrames=${totalFrames} (${(totalFrames / FPS).toFixed(2)}s)`,
  );

  const skipVideo = args["checks-only"] === "true";
  if (!skipVideo) {
    runChecked(
      "npx",
      [
        "remotion",
        "render",
        "src/index.ts",
        "PainPointStoryViral",
        rawOutMp4,
        "--codec=h264",
        "--crf=17",
        "--pixel-format=yuv420p",
        "--audio-codec=aac",
        "--audio-bitrate=192k",
        "--concurrency=2",
        `--props=${propsPath}`,
      ],
      { env },
    );

    // 2-pass loudnorm (-14 LUFS) ở bước MIX CUỐI (VO + BGM), giống generate-audio-v7.py để giữ trọn dynamic nhấn nhá của giọng
    const p1 = spawnSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        rawOutMp4,
        "-vn",
        "-af",
        "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
        "-f",
        "null",
        process.platform === "win32" ? "NUL" : "/dev/null",
      ],
      { cwd: STUDIO_DIR, encoding: "utf-8", env },
    );
    const jsonMatch = p1.stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
    let normAf = "loudnorm=I=-14:TP=-1.5:LRA=9";
    if (jsonMatch) {
      const m = JSON.parse(jsonMatch[0]);
      normAf =
        `loudnorm=I=-14:TP=-1.5:LRA=9:linear=true:` +
        `measured_I=${m.input_i}:measured_LRA=${m.input_lra}:` +
        `measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:` +
        `offset=${m.target_offset}`;
    }

    runChecked(
      "ffmpeg",
      [
        "-y",
        "-v",
        "error",
        "-i",
        rawOutMp4,
        "-c:v",
        "copy",
        "-af",
        normAf,
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "44100",
        "-movflags",
        "+faststart",
        finalOutMp4,
      ],
      { env },
    );
  }

  for (const item of checkFrames) {
    runChecked(
      "npx",
      [
        "remotion",
        "still",
        "src/index.ts",
        "PainPointStoryViral",
        path.join(checkDir, item.name),
        `--frame=${item.frame}`,
        `--props=${debugPropsPath}`,
      ],
      { env },
    );
  }

  if (skipVideo) {
    console.log("CHECKS_ONLY_OK", { checkDir, checkFrames });
    return;
  }

  const probe = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration,size:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels,bit_rate",
      "-of",
      "json",
      finalOutMp4,
    ],
    { encoding: "utf-8" },
  );
  if (probe.status !== 0) {
    throw new Error(`ffprobe lỗi: ${probe.stderr}`);
  }

  const vol = spawnSync(
    "ffmpeg",
    ["-i", finalOutMp4, "-af", "volumedetect", "-f", "null", process.platform === "win32" ? "NUL" : "/dev/null"],
    { encoding: "utf-8" },
  );
  const meanMatch = vol.stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/i);
  const maxMatch = vol.stderr.match(/max_volume:\s*([-\d.]+)\s*dB/i);

  console.log("RENDER_MODE2_OK", {
    output: finalOutMp4,
    voFile,
    bgmFile,
    cutLog,
    checkImages: checkFrames.map((c) => path.join(checkDir, c.name)),
    probe: JSON.parse(probe.stdout),
    audioVolume: {
      mean_volume_db: meanMatch ? Number(meanMatch[1]) : null,
      max_volume_db: maxMatch ? Number(maxMatch[1]) : null,
    },
  });
}

main();
