import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("c:\\Users\\thuan.ton\\Desktop\\wedding_invi_web\\package.json");
const sharp = require("sharp");

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key.startsWith("--")) {
      const name = key.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[name] = val;
    }
  }
  return args;
}

function inferMaxWidth(filename) {
  const lower = filename.toLowerCase();
  if (/bird|butterfly|petal|sparkle|sprite/.test(lower)) return 260;
  if (/calendar-.*ring|leaf-ring|wax-seal|stamp|badge/.test(lower)) return 260;
  if (/floral|corner|pedestal|urn|fountain-right|fountain-roses|gift-box|wisteria/.test(lower)) {
    return 380;
  }
  if (/curtain-left|curtain-right|flap|gate-left|gate-right/.test(lower)) return 480;
  if (/frame-portrait|frame-oval|frame-landscape|title-frame|fountain-arch|mansion|silk-drape|top-branch/.test(lower)) {
    return 560;
  }
  if (/bg-paper|bg-linen|bg-cream/.test(lower)) return 640;
  return 800; // full-width hero / background / full-bleed frame
}

async function measureInnerOpening(filePath) {
  const { data, info } = await sharp(filePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);

  // Determine whether center opening is transparent (alpha < 30) or bright ivory/white (luma > 230)
  const idxAt = (x, y) => (y * width + x) * channels;
  const cIdx = idxAt(cx, cy);
  const centerTransparent = data[cIdx + 3] < 40;

  const isInside = (x, y) => {
    const i = idxAt(x, y);
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (centerTransparent) return a < 40;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return a > 200 && luma > 228;
  };

  let top = cy;
  while (top > 0 && isInside(cx, top - 1)) top -= 1;
  let bottom = cy;
  while (bottom < height - 1 && isInside(cx, bottom + 1)) bottom += 1;
  let left = cx;
  while (left > 0 && isInside(left - 1, cy)) left -= 1;
  let right = cx;
  while (right < width - 1 && isInside(right + 1, cy)) right += 1;

  const pct = (v, total) => `${((v / total) * 100).toFixed(1)}%`;
  return {
    mode: centerTransparent ? "transparent-window" : "light-plaque",
    width,
    height,
    top: pct(top, height),
    left: pct(left, width),
    boxWidth: pct(right - left + 1, width),
    boxHeight: pct(bottom - top + 1, height),
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const inputDir = args.input;
  const outputDir = args.output;
  if (!inputDir || !outputDir) {
    console.error("Usage: node prepare-assets.mjs --input <srcDir> --output <destDir> [--trim a.webp,b.webp] [--measure-frames f1.webp,f2.webp]");
    process.exit(1);
  }

  const trimSet = new Set(
    (args.trim || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  const measureSet = new Set(
    (args["measure-frames"] || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );

  fs.mkdirSync(outputDir, { recursive: true });
  const files = fs
    .readdirSync(inputDir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

  let totalBefore = 0;
  let totalAfter = 0;
  const frameMeasurements = [];

  for (const file of files) {
    const srcPath = path.join(inputDir, file);
    const baseName = file.replace(/\.(png|jpe?g|webp)$/i, ".webp");
    const dstPath = path.join(outputDir, baseName);
    const beforeBytes = fs.statSync(srcPath).size;
    totalBefore += beforeBytes;

    const maxW = inferMaxWidth(baseName);
    let pipeline = sharp(fs.readFileSync(srcPath));
    if (trimSet.has(baseName.toLowerCase()) || trimSet.has(file.toLowerCase())) {
      pipeline = pipeline.trim({ threshold: 10 });
    }

    const meta = await pipeline.metadata();
    const outBuf = await pipeline
      .resize({ width: Math.min(maxW, meta.width || maxW), withoutEnlargement: true })
      .webp({ quality: 74, alphaQuality: 78, effort: 6 })
      .toBuffer();

    fs.writeFileSync(dstPath, outBuf);
    totalAfter += outBuf.length;

    const pctSaved = beforeBytes > 0 ? Math.round((1 - outBuf.length / beforeBytes) * 100) : 0;
    console.log(
      `${baseName.padEnd(36)} ${(beforeBytes / 1024).toFixed(1).padStart(7)} KB -> ${(outBuf.length / 1024).toFixed(1).padStart(6)} KB (${pctSaved >= 0 ? `-${pctSaved}%` : `+${Math.abs(pctSaved)}%`}, maxW=${maxW})`,
    );

    if (measureSet.has(baseName.toLowerCase()) || measureSet.has(file.toLowerCase())) {
      const m = await measureInnerOpening(dstPath);
      frameMeasurements.push({ file: baseName, ...m });
    }
  }

  const totalMb = totalAfter / (1024 * 1024);
  console.log("--------------------------------------------------------------------");
  console.log(
    `Processed ${files.length} files: ${(totalBefore / 1024).toFixed(0)} KB -> ${(totalAfter / 1024).toFixed(0)} KB (${totalMb.toFixed(2)} MB)`,
  );
  if (totalMb > 1.5) {
    console.warn(`WARNING: Total asset size ${totalMb.toFixed(2)} MB exceeds 1.5 MB target! Consider lowering maxW for large decorative assets.`);
  } else {
    console.log("PASS: Total asset size is within the < 1.5 MB mobile 4G budget.");
  }

  if (frameMeasurements.length > 0) {
    console.log("\n=== MEASURED FRAME WINDOW COORDINATES (%) ===");
    console.log(JSON.stringify(frameMeasurements, null, 2));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
