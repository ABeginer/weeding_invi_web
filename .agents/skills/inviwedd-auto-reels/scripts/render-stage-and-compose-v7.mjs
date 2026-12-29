/**
 * Dựng hình Pipeline v7:
 * 1. Cắt sạch marker #00FF00 từ Shot 1 & Shot 2, đặt vừa khung điện thoại (560x1212 @ x=260, y=545 trên nền 1080x1920 #FAF7F2).
 * 2. Crossfade mượt 200ms giữa Shot 1 và Shot 2, khoảng trống <= 150ms.
 * 3. Render deterministic 30fps chữ động theo cụm ý từ stage-v7.html + ảnh bìa cover.
 * 4. Composite bản Social (có tiếng -14 LUFS) & Homepage (-an, loop mượt).
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "output");
const FINAL_DIR = path.join(OUT_DIR, "final");
const WORK_DIR = path.join(OUT_DIR, "reels", "chot-mam-tiec-v7");
const UI_DIR = path.join(WORK_DIR, "ui");
const STAGE_HTML = path.join(ROOT, ".agents", "skills", "inviwedd-auto-reels", "templates", "stage-v7.html");
const TIMINGS_JSON = path.join(WORK_DIR, "timings.json");
const UI_META_JSON = path.join(WORK_DIR, "ui-meta.json");
const TIMELINE_JSON = path.join(WORK_DIR, "timeline-v7.json");
const MASTER_AUDIO_WAV = path.join(WORK_DIR, "master-audio-v7.wav");

const SOCIAL_OUT = path.join(FINAL_DIR, "chot-mam-tiec-v7-social.mp4");
const HOMEPAGE_OUT = path.join(FINAL_DIR, "chot-mam-tiec-v7-homepage.mp4");
const COVER_OUT = path.join(FINAL_DIR, "chot-mam-tiec-v7-cover.png");

const FPS = 30;
const W = 1080;
const H = 1920;
const PHONE_W = 560;
const PHONE_H = 1212;
const PHONE_X = 260;
const PHONE_Y = 545;

function resolveBinary(name) {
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

async function launchChromium() {
  for (const opts of [{ headless: true }, { headless: true, channel: "chrome" }, { headless: true, channel: "msedge" }]) {
    try {
      return await chromium.launch(opts);
    } catch {}
  }
  throw new Error("Không khởi chạy được Chromium/Chrome/Edge");
}

function runFfmpegChecked(ffmpeg, args, label) {
  const res = spawnSync(ffmpeg, args, { encoding: "utf-8" });
  if (res.status !== 0) throw new Error(`${label} failed:\n${res.stderr}`);
}

function getDuration(ffprobe, mediaPath) {
  const res = spawnSync(
    ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", mediaPath],
    { encoding: "utf-8" },
  );
  return parseFloat((res.stdout || "0").trim()) || 0;
}

function detectGreenMarkerEndSec(ffmpeg, webmPath, fallbackSec) {
  const res = spawnSync(
    ffmpeg,
    ["-v", "error", "-i", webmPath, "-vf", "fps=30,crop=4:4:8:8", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  if (res.status !== 0 || !res.stdout) return fallbackSec;
  const buf = res.stdout;
  const totalFrames = Math.floor(buf.length / 48);
  let sawGreen = false;
  for (let f = 0; f < totalFrames; f++) {
    const off = f * 48;
    const r = buf[off];
    const g = buf[off + 1];
    const b = buf[off + 2];
    if (g > 180 && r < 80 && b < 80) sawGreen = true;
    else if (sawGreen && !(g > 180 && r < 80 && b < 80)) {
      return Number(((f + 1) / FPS).toFixed(3));
    }
  }
  return fallbackSec;
}

function hasBottomRightGreyPadding(ffmpeg, ffprobe, videoPath) {
  const probe = spawnSync(
    ffprobe,
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", videoPath],
    { encoding: "utf-8" },
  );
  if (probe.status !== 0) return false;
  const st = JSON.parse(probe.stdout).streams?.[0];
  if (!st || st.width !== 780 || st.height !== 1688) return false;
  const px = spawnSync(
    ffmpeg,
    ["-v", "error", "-i", videoPath, "-frames:v", "1", "-vf", "crop=2:2:680:1400", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
    { maxBuffer: 4 * 1024 * 1024 },
  );
  if (px.status !== 0 || !px.stdout || px.stdout.length < 3) return false;
  const [r, g, b] = [px.stdout[0], px.stdout[1], px.stdout[2]];
  return Math.abs(r - g) < 5 && Math.abs(g - b) < 5 && r >= 115 && r <= 145;
}

function prepareUiBaseTrack(ffmpeg, ffprobe, tl, uiMeta) {
  if (!uiMeta.shot1?.videoPath || !uiMeta.shot2?.videoPath) {
    throw new Error("Thiếu video Shot 1 hoặc Shot 2 trong ui-meta.json. Hãy hoàn tất record-ui-v7.mjs trước.");
  }

  const s1Trim = detectGreenMarkerEndSec(ffmpeg, uiMeta.shot1.videoPath, uiMeta.shot1.startGuessSec);
  const s2Trim = detectGreenMarkerEndSec(ffmpeg, uiMeta.shot2.videoPath, uiMeta.shot2.startGuessSec);

  const crossfadeSec = 0.14;
  const shot1Need = Number((tl.cutStats - tl.cutCard + crossfadeSec).toFixed(4));
  const shot2Need = Number((tl.cutCta - tl.cutStats).toFixed(4));

  const s1Avail = Math.max(0.5, getDuration(ffprobe, uiMeta.shot1.videoPath) - s1Trim);
  const s2Avail = Math.max(0.5, getDuration(ffprobe, uiMeta.shot2.videoPath) - s2Trim);

  // Phát trọn vẹn liên tục Shot 1 & Shot 2 theo đúng nhịp chậm đã quay (không cắt nhảy giữa chừng)
  const prepContinuousPhoneClip = (srcPath, trimStart, avail, targetDur, outName) => {
    const outPath = path.join(UI_DIR, outName);
    const cropChain = hasBottomRightGreyPadding(ffmpeg, ffprobe, srcPath) ? "crop=390:844:0:0," : "";
    const speedFactor = targetDur / avail;
    const fc =
      `color=c=0xFAF7F2:s=${W}x${H}:r=${FPS}:d=${targetDur.toFixed(4)}[bg];` +
      `[0:v]${cropChain}setpts=${speedFactor.toFixed(5)}*PTS,fps=${FPS},scale=${PHONE_W}:${PHONE_H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=2,trim=duration=${targetDur.toFixed(4)},setpts=PTS-STARTPTS[ph];` +
      `[bg][ph]overlay=${PHONE_X}:${PHONE_Y}:shortest=1,format=yuv420p[vout]`;
    runFfmpegChecked(
      ffmpeg,
      ["-y", "-ss", trimStart.toFixed(3), "-i", srcPath, "-an", "-filter_complex", fc, "-map", "[vout]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", outPath],
      outName,
    );
    return outPath;
  };

  const s1Clip = prepContinuousPhoneClip(uiMeta.shot1.videoPath, s1Trim, s1Avail, shot1Need, "clean-shot1.mp4");
  const s2Clip = prepContinuousPhoneClip(uiMeta.shot2.videoPath, s2Trim, s2Avail, shot2Need, "clean-shot2.mp4");

  const uiXfade = path.join(UI_DIR, "ui-xfade.mp4");
  const xfadeOffset = Number((shot1Need - crossfadeSec).toFixed(4));
  runFfmpegChecked(
    ffmpeg,
    [
      "-y",
      "-i",
      s1Clip,
      "-i",
      s2Clip,
      "-filter_complex",
      `[0:v][1:v]xfade=transition=fade:duration=${crossfadeSec.toFixed(2)}:offset=${xfadeOffset}[vout]`,
      "-map",
      "[vout]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "12",
      "-pix_fmt",
      "yuv420p",
      uiXfade,
    ],
    "ui-xfade",
  );

  const hookDur = Number(tl.cutCard.toFixed(4));
  const ctaDur = Number(Math.max(0.2, tl.totalDuration - tl.cutCta).toFixed(4));
  const hookPad = path.join(UI_DIR, "pad-hook.mp4");
  const ctaPad = path.join(UI_DIR, "pad-cta.mp4");
  for (const [d, p] of [
    [hookDur, hookPad],
    [ctaDur, ctaPad],
  ]) {
    runFfmpegChecked(
      ffmpeg,
      ["-y", "-f", "lavfi", "-i", `color=c=0xFAF7F2:s=${W}x${H}:r=${FPS}:d=${d}`, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18", "-pix_fmt", "yuv420p", p],
      path.basename(p),
    );
  }

  const baseTrack = path.join(WORK_DIR, "base-ui-track-v7.mp4");
  const listFile = path.join(UI_DIR, "concat-v7.txt");
  fs.writeFileSync(
    listFile,
    [hookPad, uiXfade, ctaPad].map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
    "utf-8",
  );
  runFfmpegChecked(
    ffmpeg,
    ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", baseTrack],
    "concat-base-v7",
  );
  return baseTrack;
}

async function renderStageOverlay(ffmpeg, timings, tl) {
  const stageMov = path.join(WORK_DIR, "stage-overlay-v7.mov");
  const totalFrames = Math.ceil(tl.totalDuration * FPS);
  const s1 = timings.sentences.find((s) => s.id === "s1_overbook");
  const coverFrame = Math.min(totalFrames - 1, Math.round(((s1?.words?.[5]?.start ?? 2.8) + 0.35) * FPS));

  const browser = await launchChromium();
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: "vi-VN" });
    const page = await context.newPage();
    await page.goto(pathToFileURL(STAGE_HTML).href, { waitUntil: "load" });
    await page.evaluate(
      (cfg) => window.__initStageV7(cfg),
      {
        timings,
        totalDuration: tl.totalDuration,
        cutUnderbook: tl.cutUnderbook,
        cutCard: tl.cutCard,
        cutRsvp: tl.cutRsvp,
        cutStats: tl.cutStats,
        cutCta: tl.cutCta,
        ctaClickAt: tl.ctaClickAt,
      },
    );

    const ff = spawn(
      ffmpeg,
      ["-y", "-f", "image2pipe", "-vcodec", "png", "-r", String(FPS), "-i", "pipe:0", "-c:v", "qtrle", "-pix_fmt", "argb", stageMov],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    let ffErr = "";
    ff.stderr.on("data", (d) => (ffErr += d.toString()));
    const ffDone = new Promise((resolve, reject) =>
      ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(ffErr)))),
    );

    for (let f = 0; f < totalFrames; f++) {
      const t = f / FPS;
      await page.evaluate((tSec) => window.__seekStageV7(tSec), t);
      const isUiScene = t >= tl.cutCard && t < tl.cutCta;
      const pngBuf = await page.screenshot({ type: "png", omitBackground: isUiScene });
      if (f === coverFrame) fs.writeFileSync(COVER_OUT, pngBuf);
      if (!ff.stdin.write(pngBuf)) await new Promise((res) => ff.stdin.once("drain", res));
    }
    ff.stdin.end();
    await ffDone;
    await context.close();
  } finally {
    await browser.close();
  }
  return stageMov;
}

function compositeFinal(ffmpeg, baseTrack, stageMov, tl) {
  const dur = tl.totalDuration;
  runFfmpegChecked(
    ffmpeg,
    [
      "-y",
      "-i",
      baseTrack,
      "-i",
      stageMov,
      "-i",
      MASTER_AUDIO_WAV,
      "-filter_complex",
      "[0:v][1:v]overlay=0:0:shortest=1,format=yuv420p[vout]",
      "-map",
      "[vout]",
      "-map",
      "2:a",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "17",
      "-r",
      String(FPS),
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-t",
      dur.toFixed(4),
      "-movflags",
      "+faststart",
      SOCIAL_OUT,
    ],
    "compose-social-v7",
  );

  const fadeStart = Math.max(0.5, dur - 0.22);
  runFfmpegChecked(
    ffmpeg,
    [
      "-y",
      "-i",
      baseTrack,
      "-i",
      stageMov,
      "-an",
      "-filter_complex",
      `[0:v][1:v]overlay=0:0:shortest=1,fade=t=out:st=${fadeStart.toFixed(3)}:d=0.22:color=0xFAF7F2,format=yuv420p[vout]`,
      "-map",
      "[vout]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-r",
      String(FPS),
      "-t",
      dur.toFixed(4),
      "-movflags",
      "+faststart",
      HOMEPAGE_OUT,
    ],
    "compose-homepage-v7",
  );
}

async function main() {
  fs.mkdirSync(FINAL_DIR, { recursive: true });
  const ffmpeg = resolveBinary("ffmpeg");
  const ffprobe = resolveBinary("ffprobe");
  const timings = JSON.parse(fs.readFileSync(TIMINGS_JSON, "utf-8"));
  const uiMeta = JSON.parse(fs.readFileSync(UI_META_JSON, "utf-8"));
  const tl = JSON.parse(fs.readFileSync(TIMELINE_JSON, "utf-8"));

  const baseTrack = prepareUiBaseTrack(ffmpeg, ffprobe, tl, uiMeta);
  const stageMov = await renderStageOverlay(ffmpeg, timings, tl);
  compositeFinal(ffmpeg, baseTrack, stageMov, tl);
  console.log("COMPOSE_V7_OK", { social: SOCIAL_OUT, homepage: HOMEPAGE_OUT, cover: COVER_OUT });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
