/**
 * Tiện ích ghép nhạc nền (BGM) vào video đã render sẵn — KHÔNG nén lại hình ảnh (-c:v copy).
 * - Tự đo độ dài video D bằng ffprobe; nếu nhạc ngắn hơn video thì tự lặp (-stream_loop -1) rồi cắt -t D.
 * - Thêm fade-out êm 1.8s cuối clip (afade=t=out:st=<D - 1.8>:d=1.8).
 * - Xuất âm thanh chuẩn Facebook Reels: -c:a aac -b:a 192k -ar 44100 -movflags +faststart.
 *
 * Ví dụ:
 *   node .agents/skills/inviwedd-auto-reels/scripts/mux-bgm.mjs \
 *     --video output/final/chuyen-bay-tram-nam-reel-silent.mp4 \
 *     --bgm .agents/skills/inviwedd-auto-reels/assets/bgm/wedding-default.mp3 \
 *     --output output/final/chuyen-bay-tram-nam-reel-final.mp4
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = process.cwd();
const DEFAULT_BGM = path.join(ROOT, ".agents", "skills", "inviwedd-auto-reels", "assets", "bgm", "wedding-default.mp3");

export function resolveBinary(name) {
  const envKey = name === "ffmpeg" ? "FFMPEG_PATH" : "FFPROBE_PATH";
  if (process.env[envKey] && fs.existsSync(process.env[envKey])) return process.env[envKey];
  const which = spawnSync("where.exe", [name], { encoding: "utf-8" });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim().split(/\r?\n/)[0];
  const localApp = process.env.LOCALAPPDATA || "";
  const pkgRoot = path.join(localApp, "Microsoft", "WinGet", "Packages");
  if (fs.existsSync(pkgRoot)) {
    const stack = [pkgRoot];
    while (stack.length > 0) {
      const cur = stack.pop();
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.name.toLowerCase() === `${name}.exe`) return full;
      }
    }
  }
  throw new Error(`Không tìm thấy ${name}.exe`);
}

function probeDuration(ffprobe, mediaPath) {
  const res = spawnSync(
    ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", mediaPath],
    { encoding: "utf-8" },
  );
  if (res.status !== 0) throw new Error(`ffprobe failed for ${mediaPath}: ${res.stderr}`);
  const dur = parseFloat((res.stdout || "0").trim());
  if (!Number.isFinite(dur) || dur <= 0) throw new Error(`Không đo được thời lượng của ${mediaPath}`);
  return dur;
}

export function probeStreamsSummary(ffprobe, mp4Path) {
  const res = spawnSync(
    ffprobe,
    ["-v", "error", "-show_streams", "-show_format", "-of", "json", mp4Path],
    { encoding: "utf-8" },
  );
  if (res.status !== 0) throw new Error(`ffprobe failed: ${res.stderr}`);
  const parsed = JSON.parse(res.stdout);
  const vStream = parsed.streams.find((s) => s.codec_type === "video");
  const aStream = parsed.streams.find((s) => s.codec_type === "audio");
  const fpsParts = (vStream?.r_frame_rate || "0/1").split("/");
  const fps = Number((Number(fpsParts[0]) / Math.max(1, Number(fpsParts[1]))).toFixed(2));
  return {
    width: vStream?.width ?? null,
    height: vStream?.height ?? null,
    videoCodec: vStream?.codec_name ?? null,
    pix_fmt: vStream?.pix_fmt ?? null,
    fps,
    audioCodec: aStream?.codec_name ?? null,
    audioSampleRate: aStream?.sample_rate ? Number(aStream.sample_rate) : null,
    audioStreams: parsed.streams.filter((s) => s.codec_type === "audio").length,
    duration: Number(parseFloat(parsed.format?.duration || "0").toFixed(2)),
  };
}

export function muxBgmToVideo({
  videoPath,
  bgmPath,
  outputPath,
  fadeOutSec = 1.8,
  ffmpeg = resolveBinary("ffmpeg"),
  ffprobe = resolveBinary("ffprobe"),
}) {
  if (!fs.existsSync(videoPath)) throw new Error(`Không tìm thấy video nguồn: ${videoPath}`);
  if (!fs.existsSync(bgmPath)) throw new Error(`Không tìm thấy file nhạc nền: ${bgmPath}`);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const videoDur = probeDuration(ffprobe, videoPath);
  const bgmDur = probeDuration(ffprobe, bgmPath);
  const needsLoop = bgmDur < videoDur;
  const actualFade = Math.min(fadeOutSec, Math.max(0.2, videoDur * 0.4));
  const fadeStart = Math.max(0, videoDur - actualFade);

  const args = ["-y", "-i", videoPath];
  if (needsLoop) {
    args.push("-stream_loop", "-1");
  }
  args.push(
    "-i",
    bgmPath,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-af",
    `afade=t=out:st=${fadeStart.toFixed(3)}:d=${actualFade.toFixed(3)}`,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "44100",
    "-t",
    videoDur.toFixed(4),
    "-movflags",
    "+faststart",
    outputPath,
  );

  const res = spawnSync(ffmpeg, args, { encoding: "utf-8" });
  if (res.status !== 0) {
    throw new Error(`FFmpeg mux-bgm failed:\n${res.stderr}`);
  }

  return {
    output: outputPath,
    videoDur: Number(videoDur.toFixed(3)),
    bgmDur: Number(bgmDur.toFixed(3)),
    looped: needsLoop,
    fadeOutStart: Number(fadeStart.toFixed(3)),
    fadeOutSec: Number(actualFade.toFixed(3)),
    summary: probeStreamsSummary(ffprobe, outputPath),
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith("--")) {
      const key = k.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    }
  }
  return args;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = parseArgs(process.argv);
  if (!args.video) {
    console.error("Usage: node mux-bgm.mjs --video <input.mp4> [--bgm <audio.mp3>] [--output <out.mp4>] [--fade-out 1.8]");
    process.exit(1);
  }
  const videoPath = path.resolve(ROOT, args.video);
  const bgmPath = args.bgm ? path.resolve(ROOT, args.bgm) : DEFAULT_BGM;
  const defaultOut = videoPath.replace(/-silent(\.[^.]+)$/i, "-final$1");
  const outputPath = args.output
    ? path.resolve(ROOT, args.output)
    : defaultOut !== videoPath
      ? defaultOut
      : videoPath.replace(/(\.[^.]+)$/i, "-bgm$1");
  const fadeOutSec = args["fade-out"] ? parseFloat(args["fade-out"]) : 1.8;

  const result = muxBgmToVideo({ videoPath, bgmPath, outputPath, fadeOutSec });
  console.log("MUX_BGM_OK", result);
}
