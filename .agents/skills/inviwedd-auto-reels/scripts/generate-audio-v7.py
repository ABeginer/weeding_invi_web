"""
Tổng hợp SFX đồng bộ frame + phối trộn master audio v7 (-14 LUFS, TP=-1.5 dBTP, LRA=9):
- Giọng đọc: output/reels/chot-mam-tiec-v7/voice.mp3 (0đ Gemini 2.5 TTS hoặc VietVoice-TTS)
- Nhạc nền: .agents/skills/inviwedd-auto-reels/assets/bgm/inviwedd-original-piano-v7.wav
- BGM fade-in ngay từ 0.0s (0.08, nâng mượt lên 0.16 tại cutCard), nén sidechain theo voice.
- Chuẩn hóa 2-pass loudnorm=I=-14:TP=-1.5:LRA=9:linear=true.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(os.getcwd())
OUT_DIR = ROOT / "output"
WORK_DIR = OUT_DIR / "reels" / "chot-mam-tiec-v7"
VOICE_MP3 = WORK_DIR / "voice.mp3"
TIMINGS_JSON = WORK_DIR / "timings.json"
UI_META_JSON = WORK_DIR / "ui-meta.json"
BGM_WAV = ROOT / ".agents" / "skills" / "inviwedd-auto-reels" / "assets" / "bgm" / "inviwedd-original-piano-v7.wav"

SFX_WAV = WORK_DIR / "sfx-v7.wav"
MASTER_WAV = WORK_DIR / "master-audio-v7.wav"
TIMELINE_JSON = WORK_DIR / "timeline-v7.json"

SR = 44100


def resolve_ffmpeg() -> str:
    env_bin = os.environ.get("FFMPEG_PATH")
    if env_bin and Path(env_bin).exists():
        return env_bin
    found = shutil.which("ffmpeg")
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    winget_dir = Path(local_app) / "Microsoft" / "WinGet" / "Packages"
    if winget_dir.exists():
        for exe in winget_dir.rglob("ffmpeg.exe"):
            return str(exe)
    raise FileNotFoundError("Không tìm thấy ffmpeg.exe")


def _env_decay(n: int, attack_s: float, sr: int = SR) -> np.ndarray:
    a = max(1, int(attack_s * sr))
    env = np.ones(n, dtype=np.float64)
    env[:a] = np.linspace(0.0, 1.0, a)
    return env


def synth_thud() -> np.ndarray:
    dur = 0.24
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = 128.0 * np.exp(-16.0 * t) + 46.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = np.sin(phase) * np.exp(-15.0 * t)
    click = np.random.default_rng(1).normal(0, 0.14, n) * np.exp(-75.0 * t)
    return (tone * 0.72 + click) * _env_decay(n, 0.004)


def synth_whoosh() -> np.ndarray:
    dur = 0.26
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = np.random.default_rng(2).normal(0, 1, n)
    b = 0.0
    out = np.zeros(n)
    for i in range(n):
        cutoff = 0.18 + 0.55 * np.sin(np.pi * t[i] / dur)
        b = (1 - cutoff) * b + cutoff * noise[i]
        out[i] = b
    env = np.sin(np.pi * t / dur) ** 1.3
    return out * env * 0.42


def synth_heavy_stamp() -> np.ndarray:
    dur = 0.36
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = 152.0 * np.exp(-19.0 * t) + 42.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-9.0 * t)
    sub = np.sin(2 * np.pi * 54.0 * t) * np.exp(-8.5 * t) * 0.45
    transient = np.random.default_rng(3).normal(0, 0.25, n) * np.exp(-95.0 * t)
    return (body * 0.76 + sub + transient) * _env_decay(n, 0.002)


def synth_dry_click() -> np.ndarray:
    dur = 0.06
    n = int(dur * SR)
    t = np.arange(n) / SR
    ping = np.sin(2 * np.pi * 1450.0 * t) * np.exp(-95.0 * t) * 0.35
    wood = np.sin(2 * np.pi * 410.0 * t) * np.exp(-65.0 * t) * 0.35
    noise = np.random.default_rng(4).normal(0, 0.18, n) * np.exp(-130.0 * t)
    return (ping + wood + noise) * _env_decay(n, 0.001)


def synth_riser(dur: float) -> np.ndarray:
    dur = max(0.35, min(2.0, dur))
    n = int(dur * SR)
    t = np.arange(n) / SR
    p = t / dur
    freq = 150.0 + 360.0 * (p ** 2.1)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    harmonic = (np.sin(phase) * 0.6 + np.sin(2 * phase) * 0.22) * (p ** 1.7)
    noise = np.random.default_rng(5).normal(0, 0.12, n) * (p ** 2.0)
    fade_out = np.ones(n)
    tail = int(0.03 * SR)
    if tail < n:
        fade_out[-tail:] = np.linspace(1.0, 0.0, tail)
    return (harmonic + noise) * fade_out * 0.28


def synth_soft_chime() -> np.ndarray:
    dur = 0.85
    n = int(dur * SR)
    t = np.arange(n) / SR
    freqs = [1046.5, 1318.5, 1567.98]
    out = np.zeros(n)
    for idx, f in enumerate(freqs):
        out += np.sin(2 * np.pi * f * t) * np.exp(-(3.4 + idx * 0.7) * t) * (0.40 - idx * 0.09)
    return out * _env_decay(n, 0.005)


def synth_ui_tap() -> np.ndarray:
    dur = 0.075
    n = int(dur * SR)
    t = np.arange(n) / SR
    pop = np.sin(2 * np.pi * (880.0 * np.exp(-26.0 * t) + 320.0) * t) * np.exp(-62.0 * t) * 0.45
    tick = np.sin(2 * np.pi * 2100.0 * t) * np.exp(-110.0 * t) * 0.22
    return (pop + tick) * _env_decay(n, 0.0015)


def synth_bright_ting() -> np.ndarray:
    dur = 0.65
    n = int(dur * SR)
    t = np.arange(n) / SR
    c1 = np.sin(2 * np.pi * 1567.98 * t) * np.exp(-5.0 * t) * 0.42
    c2 = np.sin(2 * np.pi * 2093.00 * t) * np.exp(-5.8 * t) * 0.30
    return (c1 + c2) * _env_decay(n, 0.004)


def place(buf: np.ndarray, sig: np.ndarray, time_sec: float, gain: float) -> None:
    start = max(0, int(round(time_sec * SR)))
    end = min(len(buf), start + len(sig))
    if end <= start:
        return
    buf[start:end] += sig[: end - start] * gain


def save_stereo_wav(path: Path, mono: np.ndarray) -> None:
    clipped = np.clip(mono, -0.96, 0.96)
    pcm = (clipped * 32767.0).astype(np.int16)
    stereo = np.column_stack([pcm, pcm])
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(stereo.tobytes())


def measure_loudness(ffmpeg: str, audio_or_video: Path) -> tuple[float | None, float | None]:
    res = subprocess.run(
        [
            ffmpeg,
            "-nostats",
            "-i",
            str(audio_or_video),
            "-af",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    lufs = None
    tp = None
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


def compute_timeline(timings: dict, ui_meta: dict) -> dict:
    s1 = next(s for s in timings["sentences"] if s["id"] == "s1_overbook")
    s2 = next(s for s in timings["sentences"] if s["id"] == "s2_underbook")
    s3 = next(s for s in timings["sentences"] if s["id"] == "s3_invite")
    s4 = next(s for s in timings["sentences"] if s["id"] == "s4_tap_rsvp")
    s5 = next(s for s in timings["sentences"] if s["id"] == "s5_stats_who")
    s6 = next(s for s in timings["sentences"] if s["id"] == "s6_stats_diet")
    s7 = next(s for s in timings["sentences"] if s["id"] == "s7_cta_benefit")
    s8 = next(s for s in timings["sentences"] if s["id"] == "s8_cta_action")

    # Giữ điểm cắt sát nhịp nói + chừa đủ thời gian cho Shot 1 (~9.5s) và Shot 2 (~8.3s)
    cut_underbook = round(max(s1["end"] + 0.04, s2["start"] - 0.06), 3)
    cut_card = round(max(s2["end"] + 0.04, s3["start"] - 0.08), 3)
    cut_rsvp = round(max(s3["end"] + 0.10, s4["start"] - 0.08), 3)
    cut_stats = round(min(s5["start"] - 0.12, max(s4["end"] + 0.15, 0.5 * (s4["end"] + s5["start"]))), 3)
    cut_cta = round(max(s6["end"] + 0.10, s7["start"] - 0.08), 3)
    total_dur = float(timings["duration"])
    cta_click_at = round(max(s8["end"] + 0.35, total_dur - 0.95), 3)

    shot1_meta = ui_meta.get("shot1", {})
    shot2_meta = ui_meta.get("shot2", {})

    return {
        "version": "v7",
        "totalDuration": total_dur,
        "cutUnderbook": cut_underbook,
        "cutCard": cut_card,
        "cutRsvp": cut_rsvp,
        "cutStats": cut_stats,
        "cutCta": cut_cta,
        "ctaClickAt": cta_click_at,
        "shot1Duration": round(cut_stats - cut_card, 3),
        "shot2Duration": round(cut_cta - cut_stats, 3),
        "shot1Meta": shot1_meta,
        "shot2Meta": shot2_meta,
    }


def main() -> None:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg = resolve_ffmpeg()
    timings = json.loads(TIMINGS_JSON.read_text(encoding="utf-8"))
    ui_meta = json.loads(UI_META_JSON.read_text(encoding="utf-8")) if UI_META_JSON.exists() else {}

    tl = compute_timeline(timings, ui_meta)
    TIMELINE_JSON.write_text(json.dumps(tl, indent=2, ensure_ascii=False), encoding="utf-8")

    # Đảm bảo nhạc nền BGM v7 có thời lượng >= totalDuration + 0.5s và sáng nhẹ từ cutCard
    from subprocess import run as sp_run
    sp_run(
        [
            os.environ.get("PYTHON", "python"),
            str(Path(__file__).resolve().parent / "generate-bgm-v7.py"),
            "--out",
            str(BGM_WAV),
            "--duration",
            f"{tl['totalDuration'] + 0.8:.2f}",
            "--cut-card",
            f"{tl['cutCard']:.3f}",
        ],
        check=True,
    )

    s1 = next(s for s in timings["sentences"] if s["id"] == "s1_overbook")
    s2 = next(s for s in timings["sentences"] if s["id"] == "s2_underbook")
    cut_card = tl["cutCard"]
    cut_rsvp = tl["cutRsvp"]
    cut_stats = tl["cutStats"]
    cta_click = tl["ctaClickAt"]
    total_dur = tl["totalDuration"]

    n_total = int(round(total_dur * SR)) + 2205
    sfx = np.zeros(n_total, dtype=np.float64)

    # Nhịp 1: Hook 15 triệu
    place(sfx, synth_thud(), s1["words"][0]["start"], 0.42)
    place(sfx, synth_whoosh(), s1["words"][4]["start"], 0.32)
    place(sfx, synth_heavy_stamp(), s1["words"][5]["start"], 0.54)

    # Nhịp 2: Đặt thiếu -> nền đỏ đô
    place(sfx, synth_dry_click(), s2["words"][0]["start"], 0.42)
    place(sfx, synth_dry_click(), s2["words"][1]["start"], 0.46)
    t_invert = s2["words"][2]["start"]
    place(sfx, synth_heavy_stamp(), t_invert, 0.50)
    riser_dur = max(0.4, (cut_card - 0.10) - t_invert)
    place(sfx, synth_riser(riser_dur), t_invert, 0.34)

    # Nhịp 3: Mở thiệp Hổ Phách Mật Thư + tap RSVP
    place(sfx, synth_soft_chime(), cut_card + 0.02, 0.38)
    s1_taps = tl["shot1Meta"].get("tapOffsetsSec") or {}
    card_open_tap = cut_card + float(s1_taps.get("cover", 0.25))
    if card_open_tap < cut_rsvp - 0.1:
        place(sfx, synth_ui_tap(), card_open_tap, 0.34)

    for key in ("attend", "veg", "submit"):
        off = s1_taps.get(key)
        if off is not None:
            place(sfx, synth_ui_tap(), cut_card + float(off), 0.38)

    # Nhịp 4: Dashboard nhảy số 48 -> 49 & 06 -> 07 (sau ~2.0s giữ tổng quan trong Shot 2)
    s2_jump = tl["shot2Meta"].get("jumpOffsetSec", 2.05)
    place(sfx, synth_bright_ting(), cut_stats + float(s2_jump), 0.38)
    s2_filter = tl["shot2Meta"].get("filterOffsetSec")
    if s2_filter is not None:
        place(sfx, synth_ui_tap(), cut_stats + float(s2_filter), 0.30)

    # Nhịp 5: CTA click
    place(sfx, synth_ui_tap(), cta_click, 0.34)

    save_stereo_wav(SFX_WAV, sfx)

    bgm_lift = max(0.35, cut_card)
    bgm_fade_out = max(0.5, total_dur - 1.00)

    with tempfile.TemporaryDirectory(prefix="v7_mix_") as tmp:
        pre_mix = Path(tmp) / "pre_mix.wav"
        # BGM fade-in ngay từ 0.0s (0.08, nâng lên 0.16 tại cutCard), nén sidechain theo voice
        filter_complex = (
            "[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
            "apad,atrim=duration={dur:.4f},volume=1.0,asplit=2[v][vsc];"
            "[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
            "atrim=duration={dur:.4f},volume=0.38[s];"
            "[2:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
            "atrim=duration={dur:.4f},"
            "volume='if(lt(t,0.25),0.08*t/0.25,if(lt(t,{b_lift:.3f}),0.08,"
            "if(lt(t,{b_lift:.3f}+0.55),0.08+0.08*(t-{b_lift:.3f})/0.55,0.16)))':eval=frame,"
            "afade=t=out:st={b_out:.3f}:d=0.95[m_pre];"
            "[m_pre][vsc]sidechaincompress=threshold=0.03:ratio=4:attack=25:release=260:makeup=1[m];"
            "[v][s][m]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.92[mix]"
        ).format(dur=total_dur, b_lift=bgm_lift, b_out=bgm_fade_out)

        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(VOICE_MP3),
                "-i",
                str(SFX_WAV),
                "-i",
                str(BGM_WAV),
                "-filter_complex",
                filter_complex,
                "-map",
                "[mix]",
                "-c:a",
                "pcm_s16le",
                str(pre_mix),
            ],
            capture_output=True,
            check=True,
        )

        # 2-pass loudnorm=I=-14:TP=-1.5:LRA=9:linear=true
        p1 = subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(pre_mix),
                "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=True,
        )
        stderr_txt = p1.stderr
        stats = json.loads(stderr_txt[stderr_txt.rfind("{") : stderr_txt.rfind("}") + 1])

        ln_af = (
            f"loudnorm=I=-14:TP=-1.5:LRA=9:linear=true:"
            f"measured_I={stats['input_i']}:"
            f"measured_TP={stats['input_tp']}:"
            f"measured_LRA={stats['input_lra']}:"
            f"measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}"
        )
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(pre_mix),
                "-af",
                ln_af,
                "-ar",
                "44100",
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(MASTER_WAV),
            ],
            capture_output=True,
            check=True,
        )

    lufs, tp = measure_loudness(ffmpeg, MASTER_WAV)
    print(f"MASTER_AUDIO_V7_OK path={MASTER_WAV} duration={total_dur:.3f}s LUFS={lufs} TruePeak={tp} dBFS")


if __name__ == "__main__":
    main()
