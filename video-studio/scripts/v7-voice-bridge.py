"""
Cầu nối Voiceover cho video-studio Mode 2 (PainPointStoryViral):
- TÁI SỬ DỤNG trực tiếp tts_providers.py từ .agents/skills/inviwedd-auto-reels/scripts/
  (1. Gemini 2.5 TTS -> 2. VietVoice-TTS ONNX local, --strict, KHÔNG ElevenLabs, KHÔNG Edge-TTS).
- TÁI SỬ DỤNG Faster-Whisper (small) word timestamps từ provider để nhóm thành cụm phụ đề 2-4 từ.
- Hậu kỳ âm thanh chuẩn v7 (cắt chói 4800Hz/7200Hz + nén ấm + 2-pass loudnorm -14 LUFS).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

STUDIO_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = STUDIO_DIR.parent
V7_SCRIPTS_DIR = ROOT_DIR / ".agents" / "skills" / "inviwedd-auto-reels" / "scripts"

if str(V7_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(V7_SCRIPTS_DIR))

from tts_providers import get_zero_cost_providers, load_env_files  # type: ignore  # noqa: E402


def resolve_bin(name: str) -> str:
    env_bin = os.environ.get(f"{name.upper()}_PATH")
    if env_bin and Path(env_bin).exists():
        return env_bin
    found = shutil.which(name)
    if found:
        return found
    raise FileNotFoundError(f"Không tìm thấy {name}.exe trong PATH.")


def probe_duration_sec(ffprobe: str, media_path: Path) -> float:
    res = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def warm_master_voice_v7(ffmpeg: str, raw_wav: Path, out_mp3: Path, lead_cut: float = 0.0, trim_dur: float | None = None) -> None:
    """Hậu kỳ đúng chuẩn generate-voice-v7.py:
    - KHÔNG dùng silenceremove (giữ nguyên hơi thở và khoảng nghỉ tự nhiên giữa câu).
    - KHÔNG chạy loudnorm -14 LUFS lên track voice lẻ (loudnorm chỉ chạy ở bước mix cuối cùng với BGM).
    """
    trim_chain = ""
    if trim_dur is not None and trim_dur > 0.5:
        trim_chain = (
            f"atrim=start={max(0.0, lead_cut):.4f}:duration={trim_dur:.4f},"
            "asetpts=PTS-STARTPTS,"
            "afade=t=in:st=0:d=0.015,"
            f"afade=t=out:st={max(0.0, trim_dur - 0.04):.4f}:d=0.04,"
        )

    warm_af = (
        f"{trim_chain}"
        "highpass=f=85,"
        "lowpass=f=9500,"
        "afftdn=nf=-28:tn=1,"
        "equalizer=f=220:width_type=o:width=1.4:g=1.2,"
        "equalizer=f=3200:width_type=o:width=1.2:g=-1.2,"
        "equalizer=f=4800:width_type=o:width=1.2:g=-1.5,"
        "equalizer=f=7200:width_type=o:width=1.4:g=-1.2,"
        "acompressor=threshold=-20dB:ratio=2.2:attack=15:release=160:makeup=1.4,"
        "alimiter=limit=0.88:attack=3:release=50"
    )
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-v",
            "error",
            "-i",
            str(raw_wav),
            "-af",
            warm_af,
            "-ac",
            "1",
            "-ar",
            "44100",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(out_mp3),
        ],
        check=True,
    )


def group_words_into_phrases(words: list[dict[str, Any]], max_words: int = 4) -> list[dict[str, Any]]:
    """Nhóm danh sách word từ Faster-Whisper thành cụm phụ đề ngắn 2-4 từ dễ đọc trên Reels."""
    cleaned: list[dict[str, Any]] = []
    for w in words:
        txt = str(w.get("word", "")).strip()
        if not txt:
            continue
        cleaned.append(
            {
                "word": txt,
                "start": round(float(w["start"]), 3),
                "end": round(float(w["end"]), 3),
            }
        )

    phrases: list[dict[str, Any]] = []
    buf: list[dict[str, Any]] = []

    def flush() -> None:
        if not buf:
            return
        text = " ".join(x["word"] for x in buf).strip()
        # Chuẩn hóa lại tên thương hiệu / domain hiển thị sạch sẽ
        text = re.sub(r"\bin[\s-]*vi[\s-]*w?e[dt]+[\s.]*(date|đết|đét)?\b", lambda m: "inviwedd.date" if m.group(1) else "InviWedd", text, flags=re.IGNORECASE)
        phrases.append(
            {
                "start": buf[0]["start"],
                "end": max(buf[-1]["end"], round(buf[0]["start"] + 0.35, 3)),
                "text": text,
            }
        )
        buf.clear()

    for idx, item in enumerate(cleaned):
        if buf:
            gap = item["start"] - buf[-1]["end"]
            if gap >= 0.32 or len(buf) >= max_words:
                flush()
        buf.append(item)
        if re.search(r"[.!?,;:…]$", item["word"]) and len(buf) >= 2:
            flush()
        elif idx == len(cleaned) - 1:
            flush()

    return phrases


def build_speech_segments(phrases: list[dict[str, Any]]) -> list[dict[str, float]]:
    """Gộp các cụm nói gần nhau (< 0.45s) thành speechSegments phục vụ Audio Ducking trong Remotion."""
    segs: list[dict[str, float]] = []
    for p in phrases:
        s = max(0.0, round(float(p["start"]) - 0.08, 3))
        e = round(float(p["end"]) + 0.14, 3)
        if segs and s - segs[-1]["end"] <= 0.45:
            segs[-1]["end"] = max(segs[-1]["end"], e)
        else:
            segs.append({"start": s, "end": e})
    return segs


def decode_audio_16k_float32(ffmpeg: str, audio_path: Path):
    """Giải mã âm thanh sang mảng numpy float32 mono 16kHz bằng FFmpeg (tránh lỗi PyAV metadata_errors trên Python 3.14)."""
    import numpy as np  # type: ignore

    res = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            str(audio_path),
            "-f",
            "f32le",
            "-acodec",
            "pcm_f32le",
            "-ac",
            "1",
            "-ar",
            "16000",
            "pipe:1",
        ],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(res.stdout, dtype=np.float32).copy()


def measure_prosody_f0_iqr(wav_path: Path) -> dict[str, float]:
    """Đo độ biến thiên cao độ (F0 IQR) và khoảng nghỉ của file WAV mono PCM 16-bit."""
    import wave
    import numpy as np  # type: ignore

    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    win = int(sr * 0.05)
    n = len(x) // win
    if n <= 0:
        return {"f0_med": 0.0, "f0_iqr": 0.0, "pause_pct": 0.0}
    rms = np.sqrt(np.mean(x[: n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    pause_pct = float(np.mean(db <= -40) * 100.0)
    min_lag, max_lag = int(sr / 420), int(sr / 110)
    f0s = []
    for i in range(n):
        if db[i] < -30:
            continue
        seg = x[i * win : (i + 1) * win]
        seg = seg - np.mean(seg)
        ac = np.correlate(seg, seg, mode="full")[win - 1 :]
        if ac[0] <= 0:
            continue
        sub = ac[min_lag:max_lag]
        lag = int(np.argmax(sub)) + min_lag
        if ac[lag] / ac[0] > 0.45:
            f0s.append(sr / lag)
    if not f0s:
        return {"f0_med": 0.0, "f0_iqr": 0.0, "pause_pct": round(pause_pct, 1)}
    arr = np.array(f0s)
    return {
        "f0_med": round(float(np.median(arr)), 1),
        "f0_iqr": round(float(np.percentile(arr, 75) - np.percentile(arr, 25)), 1),
        "pause_pct": round(pause_pct, 1),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Bridge TTS v7 (0đ Gemini 2.5 -> VietVoice) + Faster-Whisper cho video-studio")
    parser.add_argument("--project", required=True, help="Tên project (vd: chot-mam-tiec)")
    parser.add_argument("--script", required=True, help="Kịch bản giọng đọc tiếng Việt Single-Pass")
    parser.add_argument("--style", default="", help="Chỉ đạo sắc thái/nhấn nhá riêng gửi vào Gemini 2.5 TTS")
    parser.add_argument("--min-f0-iqr", type=float, default=0.0, help="Ngưỡng biến thiên cao độ tối thiểu (Hz); tự thử lại tới 3 lần và giữ take hay nhất")
    parser.add_argument("--max-attempts", type=int, default=3, help="Số lần thử tối đa khi bật --min-f0-iqr")
    parser.add_argument("--strict", action="store_true", default=True, help="Không fallback về Edge-TTS (mặc định bật)")
    parser.add_argument("--reuse-raw", action="store_true", help="Tái sử dụng voice-raw.wav đã tạo (không gọi lại API TTS)")
    args = parser.parse_args()

    os.environ.setdefault("HF_HOME", str(ROOT_DIR / "output" / ".cache" / "huggingface"))
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

    load_env_files(ROOT_DIR)
    ffmpeg = resolve_bin("ffmpeg")
    ffprobe = resolve_bin("ffprobe")

    tmp_proj = STUDIO_DIR / "tmp" / args.project
    vo_dir = STUDIO_DIR / "public" / "vo"
    tmp_proj.mkdir(parents=True, exist_ok=True)
    vo_dir.mkdir(parents=True, exist_ok=True)

    raw_wav = tmp_proj / "voice-raw.wav"
    out_mp3 = vo_dir / f"{args.project}.mp3"
    ts_path = tmp_proj / "voice-timestamps.json"

    used_provider = ""
    raw_words: list[dict[str, Any]] = []

    if args.reuse_raw and raw_wav.exists():
        used_provider = "gemini (reused)"
        print(f"[VO BRIDGE] Reusing existing raw voice: {raw_wav}", flush=True)
    else:
        providers = get_zero_cost_providers()
        if not providers:
            raise RuntimeError("Không có provider TTS 0đ nào khả dụng trong tts_providers.py.")

        errors: list[str] = []
        for prov in providers:
            prov_name = getattr(prov, "name", prov.__class__.__name__)
            if "edge" in prov_name.lower() or "eleven" in prov_name.lower():
                continue
            try:
                print(f"[VO BRIDGE] Trying 0đ TTS provider: {prov_name}...", flush=True)
                synth_kwargs = {"style": args.style} if args.style.strip() else {}
                attempts = max(1, int(args.max_attempts)) if args.min_f0_iqr > 0 and prov_name == "gemini" else 1
                best_iqr = -1.0
                best_wav = tmp_proj / "voice-best.wav"
                best_words: list[dict[str, Any]] = []
                best_metrics: dict[str, float] = {}
                for att in range(1, attempts + 1):
                    cand_wav = tmp_proj / f"voice-cand-{att}.wav"
                    result = prov.synthesize_with_word_timestamps(args.script, cand_wav, **synth_kwargs)
                    words_att = result if isinstance(result, list) else (getattr(result, "words", []) or [])
                    metrics = measure_prosody_f0_iqr(cand_wav) if cand_wav.exists() else {"f0_iqr": 0.0, "f0_med": 0.0, "pause_pct": 0.0}
                    print(f"[VO BRIDGE] {prov_name} take {att}/{attempts}: {metrics}", flush=True)
                    if metrics["f0_iqr"] > best_iqr:
                        best_iqr = metrics["f0_iqr"]
                        best_words = words_att
                        best_metrics = metrics
                        shutil.copy2(cand_wav, best_wav)
                    cand_wav.unlink(missing_ok=True)
                    if args.min_f0_iqr <= 0 or metrics["f0_iqr"] >= args.min_f0_iqr:
                        break
                shutil.copy2(best_wav, raw_wav)
                best_wav.unlink(missing_ok=True)
                used_provider = prov_name
                raw_words = best_words
                print(f"[VO BRIDGE] Selected {prov_name} take with {best_metrics}", flush=True)
                break
            except Exception as exc:
                msg = f"{prov_name}: {exc}"
                print(f"[VO BRIDGE] Provider failed -> {msg}", flush=True)
                errors.append(msg)

        if not used_provider or not raw_wav.exists():
            raise RuntimeError(
                "Tất cả TTS 0đ (Gemini 2.5 TTS -> VietVoice-TTS) đều thất bại (--strict, không fallback Edge-TTS):\n"
                + "\n".join(f"  - {e}" for e in errors)
            )

    # 1. Lấy timestamps trực tiếp trên raw_wav (bằng Faster-Whisper small) để chỉ cắt khoảng lặng thừa ở 2 đầu giống generate-voice-v7.py
    from faster_whisper import WhisperModel  # type: ignore

    print("[VO BRIDGE] Detecting natural bounds with Faster-Whisper (small)...", flush=True)
    orig_dur = probe_duration_sec(ffprobe, raw_wav)
    model = WhisperModel("small", device="cpu", compute_type="int8")
    raw_audio_np = decode_audio_16k_float32(ffmpeg, raw_wav)
    raw_segs, _ = model.transcribe(raw_audio_np, language="vi", word_timestamps=True)
    detected_words: list[dict[str, Any]] = []
    for seg in raw_segs:
        if seg.words:
            for w in seg.words:
                detected_words.append(
                    {
                        "word": w.word.strip(),
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                    }
                )

    if detected_words:
        lead_cut = max(0.0, float(detected_words[0]["start"]) - 0.025)
        speech_end = min(orig_dur, float(detected_words[-1]["end"]) + 0.18)
        trim_dur = max(1.0, speech_end - lead_cut)
    else:
        lead_cut = 0.0
        trim_dur = orig_dur

    # 2. Mastering ấm đúng chuẩn generate-voice-v7.py (KHÔNG silenceremove, KHÔNG solo loudnorm)
    warm_master_voice_v7(ffmpeg, raw_wav, out_mp3, lead_cut=lead_cut, trim_dur=trim_dur)
    duration_sec = round(probe_duration_sec(ffprobe, out_mp3), 3)

    # 3. Dịch mốc timestamps theo đúng lead_cut (khớp 1-1 với out_mp3 mà vẫn giữ nguyên mọi khoảng thở)
    shifted_words: list[dict[str, Any]] = []
    for w in detected_words if detected_words else raw_words:
        ws = max(0.0, round(float(w["start"]) - lead_cut, 3))
        we = min(duration_sec, max(ws + 0.02, round(float(w["end"]) - lead_cut, 3)))
        shifted_words.append({"word": w["word"], "start": ws, "end": we})

    final_words = shifted_words
    phrases = group_words_into_phrases(final_words, max_words=4)
    speech_segments = build_speech_segments(phrases)

    payload = {
        "project": args.project,
        "provider": used_provider,
        "voFile": out_mp3.name,
        "durationSec": duration_sec,
        "script": args.script,
        "speechSegments": speech_segments,
        "phrases": phrases,
        "words": final_words,
    }
    ts_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        json.dumps(
            {
                "status": "VO_BRIDGE_OK",
                "provider": used_provider,
                "voPath": str(out_mp3),
                "timestampsPath": str(ts_path),
                "durationSec": duration_sec,
                "phrasesCount": len(phrases),
            },
            ensure_ascii=False,
        ),
        flush=True,
    )


if __name__ == "__main__":
    main()
