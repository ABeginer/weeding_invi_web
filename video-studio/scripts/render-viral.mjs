/**
 * Điều phối render Mode 1 (TemplateShowcaseViral) trên Windows:
 * - Tự động trỏ TEMP/TMP về video-studio/tmp để tránh lỗi Permission denied.
 * - Tự động nhận file nhạc trong video-studio/public/bgm/ (nếu trống sẽ dừng và báo rõ).
 * - Đọc manifest micro-clips từ video-studio/tmp/<slug>/manifest.json để tính thời lượng chuẩn 18-21s.
 * - Render MP4 (h264, crf 17, yuv420p, aac 192k 44.1kHz, +faststart) + xuất 3 ảnh check SafeZone debug={true}.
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
const TRANSITION_FRAMES = 12;
const CTA_FRAMES = 75; // 2.5s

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
  fs.mkdirSync(bgmDir, { recursive: true });
  if (bgmArg) {
    const target = path.basename(bgmArg);
    if (!fs.existsSync(path.join(bgmDir, target))) {
      throw new Error(`Không tìm thấy file nhạc ${target} trong ${bgmDir}`);
    }
    return target;
  }
  const files = fs
    .readdirSync(bgmDir)
    .filter((f) => /\.(mp3|wav|m4a|aac)$/i.test(f))
    .sort((a, b) => a.localeCompare(b));
  if (files.length === 0) {
    throw new Error(
      `Thư mục nhạc nền ${bgmDir} đang trống! Hãy chép ít nhất 1 file .mp3/.wav/.m4a vào video-studio/public/bgm/ rồi chạy lại lệnh render.`,
    );
  }
  return files[0];
}

function main() {
  const args = parseArgs(process.argv);
  const slug = (args.slug || "nhat-ky-mua-yeu").trim().toLowerCase().replace(/_/g, "-");
  const templateName = args.name || "Nhật Ký Mùa Yêu";
  const hookText =
    args.hook || "Thiệp cưới gửi qua Zalo nhưng chạm là mở cả câu chuyện";
  const outName = args.out || `${slug}-viral-v1.mp4`;
  const bgmStartSec = args["bgm-start"] !== undefined ? Number(args["bgm-start"]) : 18;

  const bgmFile = discoverBgmFile(args.bgm);
  const tmpDir = path.join(STUDIO_DIR, "tmp");
  const manifestPath = path.join(tmpDir, slug, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Chưa có ${manifestPath}. Hãy chạy \`npm run capture:viral\` trước để quay micro-clips.`,
    );
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  if (!Array.isArray(manifest.clips) || manifest.clips.length < 2) {
    throw new Error(`Manifest tại ${manifestPath} cần ít nhất 2 micro-clips.`);
  }

  // Khớp độ dài từng micro-clip sao cho tổng video nằm đẹp trong 18-21s (~19.2s)
  const rawHook = manifest.clips[0];
  const hookStartFrom = Math.min(8, Math.max(0, rawHook.frames - 88));
  const hookDur = Math.min(87, Math.max(75, rawHook.frames - hookStartFrom));

  const progressionClips = manifest.clips.slice(1).map((c) => ({
    file: c.file,
    durationInFrames: Math.min(96, Math.max(72, c.frames - 2)),
    startFrom: 0,
    focalX: c.focalX ?? 50,
    focalY: c.focalY ?? 48,
    zoomFrom: 1.0,
    zoomTo: 1.08,
  }));

  const props = {
    slug,
    templateName,
    domain: "inviwedd.date",
    hookText,
    bgmFile,
    bgmStartSec,
    hookClip: {
      file: rawHook.file,
      durationInFrames: hookDur,
      startFrom: hookStartFrom,
      focalX: rawHook.focalX ?? 50,
      focalY: rawHook.focalY ?? 46,
      zoomFrom: 1.0,
      zoomTo: 1.05,
    },
    progressionClips,
    ctaDurationInFrames: CTA_FRAMES,
    transitionFrames: TRANSITION_FRAMES,
    debugSafeZone: false,
  };

  const numTransitions = 1 + progressionClips.length;
  const totalFrames =
    props.hookClip.durationInFrames +
    progressionClips.reduce((s, c) => s + c.durationInFrames, 0) +
    CTA_FRAMES -
    numTransitions * TRANSITION_FRAMES;

  const propsPath = path.join(tmpDir, `${slug}-viral-props.json`);
  const debugPropsPath = path.join(tmpDir, `${slug}-viral-debug-props.json`);
  fs.writeFileSync(propsPath, JSON.stringify(props, null, 2), "utf-8");
  fs.writeFileSync(
    debugPropsPath,
    JSON.stringify({ ...props, debugSafeZone: true }, null, 2),
    "utf-8",
  );

  const outDir = path.join(STUDIO_DIR, "out");
  const checkDir = path.join(outDir, "check");
  fs.mkdirSync(checkDir, { recursive: true });
  const rawOutMp4 = path.join(tmpDir, `${slug}-viral-raw.mp4`);
  const finalOutMp4 = path.join(outDir, outName);

  const env = {
    ...process.env,
    TEMP: tmpDir,
    TMP: tmpDir,
  };

  console.log(
    `[RENDER VIRAL] slug=${slug}, bgm=${bgmFile} (start=${bgmStartSec}s), totalFrames=${totalFrames} (${(totalFrames / FPS).toFixed(2)}s)`,
  );

  runChecked(
    "npx",
    [
      "remotion",
      "render",
      "src/index.ts",
      "TemplateShowcaseViral",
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

  // Chuẩn hóa audio 44.1kHz 192k + faststart, giữ nguyên 100% luồng video (-c:v copy)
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

  // Xuất ảnh kiểm tra SafeZone debug={true}: hook-0.5s.png + 50% + 1.0s trước khi kết thúc
  const checkFrames = [
    { name: "hook-0.5s.png", frame: Math.round(0.5 * FPS) },
    { name: `${slug}-check-02-mid-50pct.png`, frame: Math.round(totalFrames * 0.5) },
    {
      name: `${slug}-check-03-end-minus-1s.png`,
      frame: Math.max(0, totalFrames - FPS),
    },
  ];

  for (const item of checkFrames) {
    runChecked(
      "npx",
      [
        "remotion",
        "still",
        "src/index.ts",
        "TemplateShowcaseViral",
        path.join(checkDir, item.name),
        `--frame=${item.frame}`,
        `--props=${debugPropsPath}`,
      ],
      { env },
    );
  }

  // Kiểm định ffprobe & volumedetect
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

  console.log("RENDER_VIRAL_OK", {
    output: finalOutMp4,
    bgmFile,
    checkImages: checkFrames.map((c) => path.join(checkDir, c.name)),
    probe: JSON.parse(probe.stdout),
    audioVolume: {
      mean_volume_db: meanMatch ? Number(meanMatch[1]) : null,
      max_volume_db: maxMatch ? Number(maxMatch[1]) : null,
    },
  });
}

main();
