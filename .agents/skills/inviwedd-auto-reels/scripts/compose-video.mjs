import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--no-bgm") {
      args["no-bgm"] = true;
      continue;
    }
    if (key.startsWith("--") && i + 1 < argv.length) {
      args[key.slice(2)] = argv[++i];
    }
  }
  return args;
}

export function resolveFfmpegBin(name) {
  const exeName = process.platform === "win32" ? `${name}.exe` : name;
  try {
    execFileSync(exeName, ["-version"], { stdio: "ignore" });
    return exeName;
  } catch {
    // Fallback to WinGet Gyan.FFmpeg install location on Windows
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const pkgsDir = path.join(localAppData, "Microsoft", "WinGet", "Packages");
    if (fs.existsSync(pkgsDir)) {
      for (const pkg of fs.readdirSync(pkgsDir)) {
        if (!pkg.startsWith("Gyan.FFmpeg")) continue;
        const pkgPath = path.join(pkgsDir, pkg);
        for (const sub of fs.readdirSync(pkgPath)) {
          const candidate = path.join(pkgPath, sub, "bin", exeName);
          if (fs.existsSync(candidate)) {
            return candidate;
          }
        }
      }
    }
  }

  throw new Error(`Không tìm thấy ${exeName} trong PATH hoặc thư mục WinGet.`);
}

export function probeDurationSec(ffprobeBin, mediaPath) {
  const out = execFileSync(
    ffprobeBin,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      mediaPath,
    ],
    { encoding: "utf8" },
  );
  const val = Number.parseFloat(out.trim());
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`Không đo được thời lượng từ ffprobe cho: ${mediaPath}`);
  }
  return val;
}

function resolveBgmFile(explicitBgm) {
  const skillRoot = path.resolve(".agents", "skills", "inviwedd-auto-reels");
  if (explicitBgm) {
    const abs = path.isAbsolute(explicitBgm) ? explicitBgm : path.resolve(skillRoot, explicitBgm);
    if (fs.existsSync(abs)) return abs;
    if (fs.existsSync(path.resolve(explicitBgm))) return path.resolve(explicitBgm);
    throw new Error(`Không tìm thấy file nhạc nền BGM: ${explicitBgm}`);
  }

  const bgmDir = path.join(skillRoot, "assets", "bgm");
  if (!fs.existsSync(bgmDir)) return null;
  const candidates = fs
    .readdirSync(bgmDir)
    .filter((f) => /\.(mp3|wav|m4a|aac)$/i.test(f))
    .sort();
  return candidates.length > 0 ? path.join(bgmDir, candidates[0]) : null;
}

function main() {
  const args = parseArgs(process.argv);
  if (!args["out-dir"] || !args.out) {
    throw new Error(
      "Usage: node compose-video.mjs --out-dir <dir> --out <final.mp4> [--cta-duration 3.2] [--fade-duration 0.4] [--bgm <path>] [--bgm-volume 0.12] [--no-bgm]",
    );
  }

  const outDir = path.resolve(args["out-dir"]);
  const outFile = path.resolve(args.out);
  const ctaDuration = Number(args["cta-duration"] || 3.2);
  const fadeDuration = Number(args["fade-duration"] || 0.4);
  const bgmVolume = Number(args["bgm-volume"] ?? 0.12);
  const bgmDelaySec = Math.max(0, Number(args["bgm-delay"] ?? 0));
  const totalDurationOverride = Number(args["total-duration"] || 0);
  const hookSfxPath = args["hook-sfx"] ? path.resolve(args["hook-sfx"]) : null;
  const bgmPath = args["no-bgm"] ? null : resolveBgmFile(args.bgm);

  const rawWebm = path.join(outDir, "raw.webm");
  const ctaPng = path.join(outDir, "cta-endcard.png");
  const voiceMp3 = path.join(outDir, "voice.mp3");
  const subsAss = path.join(outDir, "subs.ass");
  const metaFile = path.join(outDir, "recording-meta.json");
  const skillRoot = path.resolve(".agents", "skills", "inviwedd-auto-reels");
  const fontsDir = path.resolve(args["fonts-dir"] || path.join(skillRoot, "assets", "fonts"));
  if (!fs.existsSync(fontsDir)) {
    throw new Error(`Không tìm thấy thư mục font: ${fontsDir}`);
  }
  const fontsDirRel = path.relative(outDir, fontsDir).replace(/\\/g, "/");

  for (const f of [rawWebm, ctaPng, voiceMp3, subsAss]) {
    if (!fs.existsSync(f)) throw new Error(`Thiếu file đầu vào: ${f}`);
  }

  const ffmpeg = resolveFfmpegBin("ffmpeg");
  const ffprobe = resolveFfmpegBin("ffprobe");

  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, "utf8")) : {};
  const audioDur = probeDurationSec(ffprobe, voiceMp3);

  const rawSegments =
    Array.isArray(meta.clipSegments) && meta.clipSegments.length > 0
      ? meta.clipSegments
          .map((s) => ({
            filePath: path.resolve(s.path),
            relName: path.basename(s.path),
            trimStartSec: Number(s.trimStartSec || 0),
          }))
          .filter((s) => fs.existsSync(s.filePath))
      : [
          {
            filePath: rawWebm,
            relName: "raw.webm",
            trimStartSec: Number(meta.trimStartSec || 0),
          },
        ];

  let availRawDur = 0;
  const preparedSegs = rawSegments.map((seg) => {
    const dur = probeDurationSec(ffprobe, seg.filePath);
    const maxSafe = Math.max(0, dur - 0.5);
    const trim = Math.min(Math.max(0, seg.trimStartSec), maxSafe);
    const avail = Math.max(0.4, dur - trim);
    availRawDur += avail;
    return { ...seg, trim };
  });

  const hookWebmPath = meta.hookWebmPath && fs.existsSync(meta.hookWebmPath) ? meta.hookWebmPath : null;
  const hasHook = Boolean(hookWebmPath && Number(meta.hookDuration || 0) > 0);
  const hookDuration = hasHook ? Number(meta.hookDuration) : 0;
  const hookTrimStart = hasHook ? Number(meta.hookTrimStartSec || 0) : 0;

  const totalTargetDur = Math.max(audioDur + 0.5, totalDurationOverride);
  const xfadeCount = hasHook ? 2 : 1;
  const targetScreenDur = Math.max(
    4,
    totalTargetDur - hookDuration - ctaDuration + xfadeCount * fadeDuration,
  );

  const idealPts = targetScreenDur / Math.max(1, availRawDur);
  const clampedPts = Math.min(1.3, Math.max(0.78, idealPts));
  const scaledScreenDur = availRawDur * clampedPts;
  const padExtraSec = Math.max(0, targetScreenDur - scaledScreenDur);

  const ffmpegArgs = ["-y"];
  let idx = 0;

  let hookIdx = -1;
  if (hasHook) {
    hookIdx = idx++;
    ffmpegArgs.push("-i", path.basename(hookWebmPath));
  }

  for (const seg of preparedSegs) {
    seg.inputIdx = idx++;
    ffmpegArgs.push("-i", seg.relName);
  }

  const ctaIdx = idx++;
  ffmpegArgs.push("-framerate", "30", "-loop", "1", "-t", ctaDuration.toFixed(2), "-i", "cta-endcard.png");

  const voiceIdx = idx++;
  ffmpegArgs.push("-i", "voice.mp3");

  let bgmIdx = -1;
  if (bgmPath) {
    bgmIdx = idx++;
    ffmpegArgs.push("-stream_loop", "-1", "-i", bgmPath);
  }

  let sfxIdx = -1;
  if (hookSfxPath && fs.existsSync(hookSfxPath)) {
    sfxIdx = idx++;
    ffmpegArgs.push("-i", hookSfxPath);
  }

  const chains = [];
  if (hasHook) {
    const hookRawDur = probeDurationSec(ffprobe, hookWebmPath);
    const safeHookTrim = Math.min(hookTrimStart, Math.max(0, hookRawDur - hookDuration));
    chains.push(
      `[${hookIdx}:v]trim=start=${safeHookTrim.toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,settb=1/30,format=yuv420p,tpad=stop_mode=clone:stop_duration=1.0,trim=duration=${hookDuration.toFixed(3)},setpts=PTS-STARTPTS[vhook]`,
    );
  }

  let screenSrcLabel;
  if (preparedSegs.length === 1) {
    screenSrcLabel = "[vseg_raw_0]";
    const seg = preparedSegs[0];
    chains.push(
      `[${seg.inputIdx}:v]trim=start=${seg.trim.toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,settb=1/30,format=yuv420p${screenSrcLabel}`,
    );
  } else {
    const segLabels = preparedSegs.map((seg, i) => {
      const lbl = `[vseg_${i}]`;
      chains.push(
        `[${seg.inputIdx}:v]trim=start=${seg.trim.toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,settb=1/30,format=yuv420p${lbl}`,
      );
      return lbl;
    });
    screenSrcLabel = "[vseg_concat]";
    chains.push(`${segLabels.join("")}concat=n=${segLabels.length}:v=1:a=0${screenSrcLabel}`);
  }

  let screenChain = `${screenSrcLabel}setpts=${clampedPts.toFixed(5)}*PTS,fps=30,settb=1/30,format=yuv420p,tpad=stop_mode=clone:stop_duration=${(padExtraSec + 0.5).toFixed(3)},trim=duration=${targetScreenDur.toFixed(3)},setpts=PTS-STARTPTS[vscreen]`;
  chains.push(screenChain);

  chains.push(
    `[${ctaIdx}:v]scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,settb=1/30,format=yuv420p,setpts=PTS-STARTPTS[vcta]`,
  );

  if (hasHook) {
    const offset1 = Math.max(0.5, hookDuration - fadeDuration);
    const offset2 = Math.max(offset1 + 0.5, offset1 + targetScreenDur - fadeDuration - 0.04);
    chains.push(`[vhook][vscreen]xfade=transition=fade:duration=${fadeDuration.toFixed(2)}:offset=${offset1.toFixed(3)}[vmid]`);
    chains.push(
      `[vmid][vcta]xfade=transition=fade:duration=${fadeDuration.toFixed(2)}:offset=${offset2.toFixed(3)},ass=subs.ass:fontsdir=${fontsDirRel},format=yuv420p[vout]`,
    );
  } else {
    const offset1 = Math.max(0.5, targetScreenDur - fadeDuration - 0.04);
    chains.push(
      `[vscreen][vcta]xfade=transition=fade:duration=${fadeDuration.toFixed(2)}:offset=${offset1.toFixed(3)},ass=subs.ass:fontsdir=${fontsDirRel},format=yuv420p[vout]`,
    );
  }

  let audioMap = `${voiceIdx}:a`;
  const hasSfx = sfxIdx >= 0;
  if (bgmPath || hasSfx) {
    const mixLabels = ["[va]"];
    chains.push(
      `[${voiceIdx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,apad=whole_dur=${totalTargetDur.toFixed(3)}[va]`,
    );
    if (bgmPath) {
      const bgmPlayDur = Math.max(0.8, totalTargetDur - bgmDelaySec);
      const fadeOutSec = Math.min(1.5, Math.max(0.5, bgmPlayDur * 0.25));
      const fadeOutStart = Math.max(0, bgmPlayDur - fadeOutSec);
      const fadeInSec = bgmDelaySec > 0 ? 0.8 : 0.5;
      const delayMs = Math.round(bgmDelaySec * 1000);
      const delayFilter = delayMs > 0 ? `,adelay=${delayMs}|${delayMs},apad=whole_dur=${totalTargetDur.toFixed(3)}` : "";
      chains.push(
        `[${bgmIdx}:a]atrim=duration=${bgmPlayDur.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,afade=t=in:st=0:d=${fadeInSec.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeOutSec.toFixed(2)},volume=${bgmVolume.toFixed(3)}${delayFilter}[vbgm]`,
      );
      mixLabels.push("[vbgm]");
    }
    if (hasSfx) {
      chains.push(
        `[${sfxIdx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,apad=whole_dur=${totalTargetDur.toFixed(3)}[vsfx]`,
      );
      mixLabels.push("[vsfx]");
    }
    chains.push(`${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:normalize=0[aout]`);
    audioMap = "[aout]";
  }

  ffmpegArgs.push(
    "-filter_complex",
    chains.join(";"),
    "-map",
    "[vout]",
    "-map",
    audioMap,
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "18",
    "-r",
    "30",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "-t",
    totalTargetDur.toFixed(3),
    outFile,
  );

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync(ffmpeg, ffmpegArgs, { cwd: outDir, stdio: "inherit" });

  const finalProbe = JSON.parse(
    execFileSync(
      ffprobe,
      ["-v", "error", "-show_format", "-show_streams", "-of", "json", outFile],
      { encoding: "utf8" },
    ),
  );
  const vStream = (finalProbe.streams || []).find((s) => s.codec_type === "video");
  const aStream = (finalProbe.streams || []).find((s) => s.codec_type === "audio");
  console.log("COMPOSE_OK", {
    outFile,
    hasHook,
    bgm: bgmPath ? path.basename(bgmPath) : null,
    bgmVolume: bgmPath ? bgmVolume : 0,
    sizeMB: Number((fs.statSync(outFile).size / (1024 * 1024)).toFixed(2)),
    durationSec: Number(Number.parseFloat(finalProbe.format?.duration || "0").toFixed(2)),
    video: vStream
      ? { codec: vStream.codec_name, width: vStream.width, height: vStream.height, fps: vStream.avg_frame_rate, pix_fmt: vStream.pix_fmt }
      : null,
    audio: aStream ? { codec: aStream.codec_name, sample_rate: aStream.sample_rate } : null,
  });
}

main();
