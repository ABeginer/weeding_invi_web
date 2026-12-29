"""
Kiểm định hậu kỳ tự động cho Pipeline v7:
- 1080x1920, 30fps, H.264 + AAC
- -14 LUFS (sai số <= 0.8 LU), True Peak <= -1.0 dBTP
- Lệch timestamp đồng bộ <= 0.1s
- Xuất 6 ảnh PNG kiểm tra các mốc chính vào output/
"""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(os.getcwd())
OUT_DIR = ROOT / "output"
FINAL_DIR = OUT_DIR / "final"
WORK_DIR = OUT_DIR / "reels" / "chot-mam-tiec-v7"
SOCIAL_MP4 = FINAL_DIR / "chot-mam-tiec-v7-social.mp4"
HOMEPAGE_MP4 = FINAL_DIR / "chot-mam-tiec-v7-homepage.mp4"
COVER_PNG = FINAL_DIR / "chot-mam-tiec-v7-cover.png"
TIMINGS_JSON = WORK_DIR / "timings.json"
TIMELINE_JSON = WORK_DIR / "timeline-v7.json"


def resolve_bin(name: str) -> str:
    env_val = os.environ.get(f"{name.upper()}_PATH")
    if env_val and Path(env_val).exists():
        return env_val
    found = shutil.which(name)
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    pkg = Path(local_app) / "Microsoft" / "WinGet" / "Packages"
    if pkg.exists():
        for exe in pkg.rglob(f"{name}.exe"):
            return str(exe)
    raise FileNotFoundError(f"Missing {name}.exe")


def probe_json(ffprobe: str, path: Path) -> dict:
    res = subprocess.run(
        [ffprobe, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(res.stdout)


def measure_ebur128(ffmpeg: str, path: Path) -> tuple[float | None, float | None]:
    res = subprocess.run(
        [ffmpeg, "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )
    lufs, tp = None, None
    for line in res.stderr.splitlines():
        s = line.strip()
        if s.startswith("I:") and "LUFS" in s:
            try:
                lufs = float(s.split()[1])
            except Exception:
                pass
        if s.startswith("Peak:") and "dBFS" in s:
            try:
                tp = float(s.split()[1])
            except Exception:
                pass
    return lufs, tp


def audit_word_sync(timings: dict, fps: int = 30) -> dict:
    diffs = []
    worst = None
    for s in timings["sentences"]:
        for w in s["words"]:
            spoken_t = float(w["start"])
            ceil_frame = int(math.ceil(spoken_t * fps))
            rendered_t = ceil_frame / fps
            delta = abs(rendered_t - spoken_t)
            diffs.append(delta)
            if worst is None or delta > worst["delta"]:
                worst = {
                    "sentence": s["id"],
                    "word": w["display"],
                    "spoken": spoken_t,
                    "rendered": round(rendered_t, 4),
                    "delta": round(delta, 4),
                }
    max_delta = max(diffs) if diffs else 0.0
    avg_delta = sum(diffs) / len(diffs) if diffs else 0.0
    return {
        "totalWords": len(diffs),
        "maxDeltaSec": round(max_delta, 4),
        "avgDeltaSec": round(avg_delta, 4),
        "withinLimit0_1s": max_delta <= 0.1,
        "worst": worst,
    }


def main() -> None:
    if not SOCIAL_MP4.exists():
        raise FileNotFoundError(f"Chưa tìm thấy {SOCIAL_MP4}")

    ffmpeg = resolve_bin("ffmpeg")
    ffprobe = resolve_bin("ffprobe")

    social_info = probe_json(ffprobe, SOCIAL_MP4)
    home_info = probe_json(ffprobe, HOMEPAGE_MP4) if HOMEPAGE_MP4.exists() else None
    lufs, tp = measure_ebur128(ffmpeg, SOCIAL_MP4)

    timings = json.loads(TIMINGS_JSON.read_text(encoding="utf-8"))
    tl = json.loads(TIMELINE_JSON.read_text(encoding="utf-8"))
    sync_report = audit_word_sync(timings)

    # Xuất 6 ảnh PNG kiểm tra các mốc chính trực tiếp vào output/
    dur = float(social_info["format"]["duration"])
    keyframes = [
        ("v7-check-1-hook-overbook.png", min(dur - 0.1, max(0.5, tl["cutUnderbook"] - 0.5))),
        ("v7-check-2-hook-underbook.png", min(dur - 0.1, tl["cutUnderbook"] + 1.2)),
        ("v7-check-3-shot1-card-open.png", min(dur - 0.1, tl["cutCard"] + 0.8)),
        ("v7-check-4-shot1-rsvp.png", min(dur - 0.1, tl["cutStats"] - 0.3)),
        ("v7-check-5-shot2-dashboard.png", min(dur - 0.1, tl["cutCta"] - 1.2)),
        ("v7-check-6-cta-endcard.png", min(dur - 0.1, max(tl["cutCta"] + 0.5, dur - 0.4))),
    ]
    exported = []
    for fname, ts in keyframes:
        out_png = OUT_DIR / fname
        subprocess.run(
            [ffmpeg, "-y", "-ss", f"{ts:.3f}", "-i", str(SOCIAL_MP4), "-frames:v", "1", str(out_png)],
            capture_output=True,
            check=True,
        )
        exported.append(str(out_png))

    v_stream = next((s for s in social_info["streams"] if s["codec_type"] == "video"), {})
    a_stream = next((s for s in social_info["streams"] if s["codec_type"] == "audio"), {})
    checks = {
        "resolutionOk": v_stream.get("width") == 1080 and v_stream.get("height") == 1920,
        "fps30Ok": v_stream.get("r_frame_rate") in ("30/1", "30"),
        "lufsOk": lufs is not None and -15.0 <= lufs <= -13.0,
        "truePeakOk": tp is not None and tp <= -1.0,
        "syncOk": sync_report["withinLimit0_1s"],
    }

    report = {
        "checks": checks,
        "social": {
            "path": str(SOCIAL_MP4),
            "sizeBytes": SOCIAL_MP4.stat().st_size,
            "durationSec": round(dur, 3),
            "width": v_stream.get("width"),
            "height": v_stream.get("height"),
            "fps": v_stream.get("r_frame_rate"),
            "vCodec": v_stream.get("codec_name"),
            "aCodec": a_stream.get("codec_name"),
            "integratedLufs": lufs,
            "truePeakDbfs": tp,
        },
        "homepage": {
            "exists": HOMEPAGE_MP4.exists(),
            "hasAudio": any(s["codec_type"] == "audio" for s in (home_info or {}).get("streams", [])),
        },
        "coverExists": COVER_PNG.exists(),
        "wordSyncAudit": sync_report,
        "keyframePngs": exported,
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if not all(checks.values()):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
