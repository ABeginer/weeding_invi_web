/**
 * Dựng hình FULL MÀN HÌNH 9:16 60fps CFR (1080x1920, -an, không khung mockup, không subtitle)
 * + Crossfade 250ms sang Màn kết Outro tối giản 2.5s (tên mẫu + inviwedd.date).
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { muxBgmToVideo } from "./mux-bgm.mjs";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright");

const ROOT = process.cwd();
const OUT_ROOT = path.join(ROOT, "output");
const FINAL_DIR = path.join(OUT_ROOT, "final");
const OUTRO_HTML = path.join(
  ROOT,
  ".agents",
  "skills",
  "inviwedd-auto-reels",
  "templates",
  "stage-template-reel.html",
);

const DEFAULT_FPS = 30;
const W = 1080;
const H = 1920;
const OUTRO_DUR = 2.5;
const XFADE_DUR = 0.25;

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

function getVideoStats(ffprobe, mediaPath) {
  const res = spawnSync(
    ffprobe,
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", mediaPath],
    { encoding: "utf-8" },
  );
  if (res.status !== 0) return { duration: 0, width: 0, height: 0 };
  const parsed = JSON.parse(res.stdout);
  const st = parsed.streams?.[0];
  return {
    duration: parseFloat(parsed.format?.duration || "0") || 0,
    width: st?.width || 0,
    height: st?.height || 0,
  };
}

function prepareCleanFullUiClip(ffmpeg, ffprobe, uiMeta, workDir, fps) {
  const stats = getVideoStats(ffprobe, uiMeta.videoPath);
  const uiDur = Number(stats.duration.toFixed(3));
  const cleanUiMp4 = path.join(workDir, "clean-full-ui.mp4");
  const needScale = stats.width !== W || stats.height !== H;
  const vf = `${needScale ? `scale=${W}:${H}:flags=lanczos,` : ""}fps=${fps},setsar=1,format=yuv420p`;

  runFfmpegChecked(
    ffmpeg,
    [
      "-y",
      "-i",
      uiMeta.videoPath,
      "-an",
      "-vf",
      vf,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "12",
      cleanUiMp4,
    ],
    "prepare-clean-full-ui-60fps",
  );
  return { cleanUiMp4, uiDur };
}

async function renderMinimalOutroClip(ffmpeg, workDir, name, fps) {
  const outroMp4 = path.join(workDir, "minimal-outro.mp4");
  const totalFrames = Math.ceil(OUTRO_DUR * fps);

  const browser = await launchChromium();
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: "vi-VN" });
    const page = await context.newPage();
    await page.goto(pathToFileURL(OUTRO_HTML).href, { waitUntil: "load" });
    await page.evaluate((cfg) => window.__initOutro(cfg), { name, domain: "inviwedd.date" });

    const ff = spawn(
      ffmpeg,
      [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-r",
        String(fps),
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-pix_fmt",
        "yuv420p",
        outroMp4,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    let ffErr = "";
    ff.stderr.on("data", (d) => (ffErr += d.toString()));
    const ffDone = new Promise((resolve, reject) =>
      ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(ffErr)))),
    );

    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((tSec) => window.__seekOutro(tSec), f / fps);
      const pngBuf = await page.screenshot({ type: "png" });
      if (!ff.stdin.write(pngBuf)) await new Promise((res) => ff.stdin.once("drain", res));
    }
    ff.stdin.end();
    await ffDone;
    await context.close();
  } finally {
    await browser.close();
  }
  return outroMp4;
}

function composeFinalFullMp4(ffmpeg, cleanUiMp4, outroMp4, uiDur, finalMp4, fps) {
  const xfadeOffset = Math.max(0.5, Number((uiDur - XFADE_DUR).toFixed(3)));
  runFfmpegChecked(
    ffmpeg,
    [
      "-y",
      "-i",
      cleanUiMp4,
      "-i",
      outroMp4,
      "-an",
      "-filter_complex",
      `[0:v][1:v]xfade=transition=fade:duration=${XFADE_DUR.toFixed(2)}:offset=${xfadeOffset},format=yuv420p[vout]`,
      "-map",
      "[vout]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "17",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(fps),
      "-movflags",
      "+faststart",
      finalMp4,
    ],
    "compose-full-template-reel-60fps",
  );
}

function verifyAndExtractMilestones(ffmpeg, ffprobe, mp4Path, slug, uiMeta, uiDur, fps, expectAudio = false) {
  const probeRes = spawnSync(
    ffprobe,
    ["-v", "error", "-show_streams", "-show_format", "-of", "json", mp4Path],
    { encoding: "utf-8" },
  );
  if (probeRes.status !== 0) throw new Error(`ffprobe failed: ${probeRes.stderr}`);
  const parsed = JSON.parse(probeRes.stdout);
  const vStream = parsed.streams.find((s) => s.codec_type === "video");
  const aStreams = parsed.streams.filter((s) => s.codec_type === "audio");
  const dur = parseFloat(parsed.format?.duration || "0");
  const fpsParts = (vStream?.r_frame_rate || "0/1").split("/");
  const fpsVal = Number(fpsParts[0]) / Math.max(1, Number(fpsParts[1]));

  const checks = {
    width: vStream?.width,
    height: vStream?.height,
    pix_fmt: vStream?.pix_fmt,
    codec: vStream?.codec_name,
    fps: Number(fpsVal.toFixed(2)),
    duration: Number(dur.toFixed(2)),
    audioStreams: aStreams.length,
    audioCodec: aStreams[0]?.codec_name ?? null,
  };

  if (checks.width !== W || checks.height !== H) throw new Error(`Sai kích thước: ${checks.width}x${checks.height}`);
  if (Math.abs(checks.fps - fps) > 0.1) throw new Error(`Sai fps: ${checks.fps}`);
  if (!expectAudio && checks.audioStreams !== 0) throw new Error(`Vẫn còn track audio (${checks.audioStreams})`);
  if (expectAudio && checks.audioStreams < 1) throw new Error("Thiếu track audio sau khi ghép BGM");

  // Trích PNG kiểm định theo milestones thực tế của mẫu + Outro
  const m = uiMeta.milestones || {};
  let frameTargets;
  if (slug === "chuyen-bay-tram-nam" || m.hero_boarding_pass !== undefined) {
    frameTargets = [
      ["01-cover-before", m.cover_before ?? 0.4],
      ["01b-countdown-2s", 2.0],
      ["01c-countdown-3s", 3.0],
      ["01d-countdown-4s", 4.0],
      ["01e-countdown-5s", 5.0],
      ["01f-countdown-6s", 6.0],
      ["02-hero-boarding-pass", m.hero_boarding_pass ?? 7.1],
      ["03-flight-schedule-map", m.flight_schedule_map ?? 11.5],
      ["04-passport-before", m.passport_before ?? 14.5],
      ["05-passport-stamped", m.passport_stamped ?? 16.5],
      ["06-calendar-before", m.calendar_before ?? 19.0],
      ["07-calendar-switched", m.calendar_switched ?? 21.5],
      ["08-gift-tag-before", m.gift_tag_before ?? 24.0],
      ["09-gift-modal-open", m.gift_modal_open ?? 26.5],
      ["10-rsvp-before", m.rsvp_before ?? 29.5],
      ["11-rsvp-confirmed", m.rsvp_confirmed ?? 33.5],
      ["12-album-grid", m.album_grid ?? 36.5],
      ["13-lightbox-photo2", m.lightbox_photo2 ?? 40.0],
      ["14-outro", Math.min(dur - 0.5, uiDur + 1.2)],
    ];
  } else {
    frameTargets = Object.entries(m).map(([key, val], idx) => [
      `${String(idx + 1).padStart(2, "0")}-${key.replace(/_/g, "-")}`,
      Number(val),
    ]);
    if (typeof m.countdown_start === "number") {
      frameTargets.push(["countdown-tick-1s", Number((m.countdown_start + 1.0).toFixed(2))]);
    }
    frameTargets.push(["99-outro", Math.min(dur - 0.5, uiDur + 1.2)]);
  }

  const pngPaths = [];
  for (const [label, ts] of frameTargets) {
    const safeTs = Math.max(0.05, Math.min(dur - 0.1, Number(ts)));
    const outPng = path.join(OUT_ROOT, `${slug}-${label}.png`);
    runFfmpegChecked(
      ffmpeg,
      ["-y", "-ss", safeTs.toFixed(2), "-i", mp4Path, "-frames:v", "1", "-q:v", "2", outPng],
      `extract-${label}`,
    );
    pngPaths.push(outPng);
  }
  return { checks, pngPaths };
}

async function main() {
  const args = parseArgs(process.argv);
  const slug = (args.slug || "chuyen-bay-tram-nam").trim();
  const workDir = path.join(OUT_ROOT, "reels", slug);
  const uiMetaPath = path.join(workDir, "ui-meta.json");
  if (!fs.existsSync(uiMetaPath)) {
    throw new Error(`Chưa có ${uiMetaPath}. Hãy chạy record-template-reel.mjs trước.`);
  }
  const uiMeta = JSON.parse(fs.readFileSync(uiMetaPath, "utf-8"));
  const fps = uiMeta.fps || DEFAULT_FPS;
  const name = args.name || uiMeta.name || slug;
  const bgmArg = args.bgm ? path.resolve(ROOT, args.bgm) : null;
  fs.mkdirSync(FINAL_DIR, { recursive: true });
  const silentMp4 = bgmArg
    ? path.join(workDir, `${slug}-reel-silent.mp4`)
    : args.output
      ? path.resolve(ROOT, args.output)
      : path.join(FINAL_DIR, `${slug}-reel-silent.mp4`);
  const finalMp4 = bgmArg
    ? args.output
      ? path.resolve(ROOT, args.output)
      : path.join(FINAL_DIR, `${slug}-reel-final.mp4`)
    : silentMp4;

  const ffmpeg = resolveBinary("ffmpeg");
  const ffprobe = resolveBinary("ffprobe");

  const { cleanUiMp4, uiDur } = prepareCleanFullUiClip(ffmpeg, ffprobe, uiMeta, workDir, fps);
  const outroMp4 = await renderMinimalOutroClip(ffmpeg, workDir, name, fps);
  composeFinalFullMp4(ffmpeg, cleanUiMp4, outroMp4, uiDur, silentMp4, fps);

  let bgmInfo = null;
  if (bgmArg) {
    bgmInfo = muxBgmToVideo({
      videoPath: silentMp4,
      bgmPath: bgmArg,
      outputPath: finalMp4,
      ffmpeg,
      ffprobe,
    });
  }

  const { checks, pngPaths } = verifyAndExtractMilestones(ffmpeg, ffprobe, finalMp4, slug, uiMeta, uiDur, fps, Boolean(bgmArg));

  console.log("TEMPLATE_REEL_RENDER_OK", {
    output: finalMp4,
    uiDur,
    bgm: bgmInfo ? { path: bgmArg, looped: bgmInfo.looped, fadeOutStart: bgmInfo.fadeOutStart } : null,
    checks,
    pngCount: pngPaths.length,
    pngPaths,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
