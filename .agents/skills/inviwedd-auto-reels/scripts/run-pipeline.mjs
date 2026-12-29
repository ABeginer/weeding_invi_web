import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--no-bgm" || key === "--skip-record") {
      args[key.slice(2)] = true;
      continue;
    }
    if (key.startsWith("--") && i + 1 < argv.length) {
      args[key.slice(2)] = argv[++i];
    }
  }
  return args;
}

function runStep(cmd, cmdArgs, label) {
  console.log(`\n=== [${label}] ${cmd} ${cmdArgs.join(" ")} ===`);
  execFileSync(cmd, cmdArgs, { stdio: "inherit" });
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.preset) {
    throw new Error(
      "Usage: node run-pipeline.mjs --preset <preset.json> [--base-url <url>] [--provider auto|elevenlabs|vbee|edge] [--bgm <path>] [--no-bgm] [--skip-record]",
    );
  }

  const presetPath = path.resolve(args.preset);
  const preset = JSON.parse(fs.readFileSync(presetPath, "utf8"));
  const slug = String(preset.slug || path.basename(presetPath, ".json"));

  const outDir = path.resolve("output", "reels", slug);
  const finalDir = path.resolve("output", "final");
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(finalDir, { recursive: true });

  const skillDir = path.resolve(".agents", "skills", "inviwedd-auto-reels", "scripts");
  const voiceMp3 = path.join(outDir, "voice.mp3");
  const timingsJson = path.join(outDir, "timings.json");
  const subsAss = path.join(outDir, "subs.ass");
  const finalMp4 = args.out
    ? path.resolve(args.out)
    : preset.outFile
      ? path.resolve(preset.outFile)
      : path.join(finalDir, `${slug}-final.mp4`);

  // 1. Pluggable TTS Voiceover (ElevenLabs / Vbee / Edge-TTS fallback)
  runStep(
    "python",
    [
      path.join(skillDir, "generate-voice.py"),
      "--preset",
      presetPath,
      "--out-audio",
      voiceMp3,
      "--out-timings",
      timingsJson,
      "--provider",
      String(args.provider || preset.ttsProvider || "auto"),
      "--voice",
      String(preset.voice || "vi-VN-HoaiMyNeural"),
      "--rate",
      String(preset.rate || "+5%"),
    ],
    "1/4 Pluggable TTS Voiceover",
  );

  // 2. Faster-Whisper + exact scriptCues display alignment -> .ass Reels subtitles
  const assArgs = [
    path.join(skillDir, "transcribe-ass.py"),
    "--audio",
    voiceMp3,
    "--timings",
    timingsJson,
    "--out-ass",
    subsAss,
    "--model",
    String(preset.whisperModel || "small"),
  ];
  if (preset.subtitleStyle) {
    assArgs.push("--subtitle-style", String(preset.subtitleStyle));
  }
  if (Array.isArray(preset.subtitleInvertRanges) && preset.subtitleInvertRanges.length > 0) {
    assArgs.push("--invert-ranges", preset.subtitleInvertRanges.join(","));
  }
  runStep("python", assArgs, "2/4 Faster-Whisper Exact-Phrase Subtitles (.ass)");

  // 2.5 Optional Hook Foley SFX track
  let hookSfxWav = null;
  if (preset.hookSfx) {
    hookSfxWav = path.join(outDir, "hook-sfx.wav");
    runStep(
      "python",
      [
        path.join(skillDir, "generate-hook-sfx.py"),
        "--out",
        hookSfxWav,
        "--duration",
        String((Number(preset.hookDuration || 4.8) + 1.4).toFixed(2)),
      ],
      "2.5/4 Synthesize Hook Foley SFX",
    );
  }

  // 3. Playwright 9:16 screen recording + CTA end-card
  if (!args["skip-record"]) {
    const recordArgs = [
      path.join(skillDir, "record-reel.mjs"),
      "--preset",
      presetPath,
      "--out-dir",
      outDir,
    ];
    if (args["base-url"]) {
      recordArgs.push("--base-url", args["base-url"]);
    }
    runStep("node", recordArgs, "3/4 Playwright Mobile Recording");
  }

  // 4. FFmpeg compose 1080x1920 30fps MP4 + BGM ducking + fade-out
  const composeArgs = [
    path.join(skillDir, "compose-video.mjs"),
    "--out-dir",
    outDir,
    "--out",
    finalMp4,
    "--cta-duration",
    String(preset.ctaDuration || 3.2),
    "--fade-duration",
    String(preset.fadeDuration || 0.4),
    "--bgm-volume",
    String(args["bgm-volume"] ?? preset.bgmVolume ?? 0.12),
    "--bgm-delay",
    String(args["bgm-delay"] ?? preset.bgmDelaySec ?? 0),
  ];
  if (preset.totalDurationSec) {
    composeArgs.push("--total-duration", String(preset.totalDurationSec));
  }
  if (hookSfxWav) {
    composeArgs.push("--hook-sfx", hookSfxWav);
  }
  if (args["no-bgm"] || preset.bgm === false) {
    composeArgs.push("--no-bgm");
  } else if (args.bgm || preset.bgm) {
    composeArgs.push("--bgm", String(args.bgm || preset.bgm));
  }

  runStep("node", composeArgs, "4/4 FFmpeg Compose Final MP4 (+BGM & BorderStyle=3)");

  console.log(`\nPIPELINE_DONE: ${finalMp4}`);
}

main();
