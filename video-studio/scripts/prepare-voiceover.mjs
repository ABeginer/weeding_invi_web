/**
 * Wrapper Node.js gọi cầu nối Voiceover v7 (Gemini 2.5 TTS -> VietVoice-TTS --strict + Faster-Whisper small + 2-pass -14 LUFS).
 * Hỗ trợ cờ --vo <path> và --timestamps <path> để bỏ qua bước gọi TTS khi chỉ cần render lại hình ảnh.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_DIR = path.resolve(__dirname, "..");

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

function main() {
  const args = parseArgs(process.argv);
  const project = (args.project || "chot-mam-tiec").trim().toLowerCase().replace(/_/g, "-");
  const voDir = path.join(STUDIO_DIR, "public", "vo");
  const tmpProjDir = path.join(STUDIO_DIR, "tmp", project);
  fs.mkdirSync(voDir, { recursive: true });
  fs.mkdirSync(tmpProjDir, { recursive: true });

  // Chế độ tái sử dụng sẵn --vo và --timestamps (bỏ qua gọi TTS API)
  if (args.vo && args.timestamps) {
    const srcVo = path.resolve(STUDIO_DIR, args.vo);
    const srcTs = path.resolve(STUDIO_DIR, args.timestamps);
    if (!fs.existsSync(srcVo)) throw new Error(`Không tìm thấy file --vo: ${srcVo}`);
    if (!fs.existsSync(srcTs)) throw new Error(`Không tìm thấy file --timestamps: ${srcTs}`);
    const ext = path.extname(srcVo) || ".mp3";
    const dstVo = path.join(voDir, `${project}${ext}`);
    const dstTs = path.join(tmpProjDir, "voice-timestamps.json");
    if (path.resolve(srcVo) !== path.resolve(dstVo)) fs.copyFileSync(srcVo, dstVo);
    if (path.resolve(srcTs) !== path.resolve(dstTs)) fs.copyFileSync(srcTs, dstTs);
    console.log("PREPARE_VO_REUSED", { project, voPath: dstVo, timestampsPath: dstTs });
    return;
  }

  const scriptText =
    args.script ||
    "Đặt dư ba mâm tiệc cưới là bay gọn mười lăm triệu. Toàn khách hứa miệng rồi hôm tiệc lại chẳng báo trước. Cứ gửi thiệp online để khách bấm một chạm xác nhận liền. Mở bảng điều khiển lên thấy ngay ai đi, ai vắng, bao nhiêu bàn mặn bao nhiêu suất chay. Chốt mâm chuẩn từng ghế, tạo thử miễn phí tại inviwedd.date.";

  const bridgePy = path.join(__dirname, "v7-voice-bridge.py");
  const pyArgs = [bridgePy, "--project", project, "--script", scriptText, "--strict"];
  if (args.style) pyArgs.push("--style", args.style);
  if (args["min-f0-iqr"]) pyArgs.push("--min-f0-iqr", String(args["min-f0-iqr"]));
  if (args["max-attempts"]) pyArgs.push("--max-attempts", String(args["max-attempts"]));
  const res = spawnSync("python", pyArgs, { cwd: STUDIO_DIR, stdio: "inherit" });
  if (res.status !== 0) {
    throw new Error(`v7-voice-bridge.py thất bại với mã lỗi ${res.status}`);
  }
}

main();
