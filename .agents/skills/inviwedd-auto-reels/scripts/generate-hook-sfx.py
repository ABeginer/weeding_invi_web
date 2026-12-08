from __future__ import annotations

import argparse
import math
import wave
from pathlib import Path

import numpy as np

SR = 44100


def add_mono(buf: np.ndarray, start_sec: float, sig: np.ndarray, gain: float = 1.0) -> None:
    idx = int(round(start_sec * SR))
    if idx >= len(buf):
        return
    end = min(len(buf), idx + len(sig))
    buf[idx:end] += sig[: end - idx] * gain


def synth_thud(dur: float = 0.24, f0: float = 115.0, f1: float = 36.0) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    freq = f1 + (f0 - f1) * np.exp(-t * 28.0)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 16.0) * (1.0 - np.exp(-t * 260.0))
    return np.tanh(np.sin(phase) * 1.6) * env


def synth_whoosh(dur: float = 0.22) -> np.ndarray:
    rng = np.random.default_rng(42)
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # Two-pole moving average / simple resonant sweep approximation via frequency-shifted carrier
    env = np.sin(np.pi * t / dur) ** 1.4
    carrier = np.sin(2.0 * np.pi * np.cumsum(380.0 + 950.0 * np.sin(np.pi * t / dur)) / SR)
    smooth = np.convolve(noise, np.ones(19) / 19.0, mode="same")
    return (smooth * 0.65 + carrier * smooth * 0.85) * env


def synth_heavy_stamp(dur: float = 0.36) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    rng = np.random.default_rng(7)
    freq = 28.0 + 135.0 * np.exp(-t * 36.0)
    sub = np.tanh(np.sin(2.0 * np.pi * np.cumsum(freq) / SR) * 2.1) * np.exp(-t * 10.5)
    click = rng.standard_normal(len(t)) * np.exp(-t * 95.0)
    click = np.convolve(click, np.ones(7) / 7.0, mode="same")
    return (sub * 0.88 + click * 0.55) * (1.0 - np.exp(-t * 450.0))


def synth_dry_click(pitch_hz: float = 1850.0, dur: float = 0.045) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    rng = np.random.default_rng(int(pitch_hz))
    snap = np.sin(2.0 * np.pi * pitch_hz * t) * np.exp(-t * 120.0)
    body = np.sin(2.0 * np.pi * (pitch_hz * 0.42) * t) * np.exp(-t * 90.0)
    wood = rng.standard_normal(len(t)) * np.exp(-t * 160.0)
    return (snap * 0.45 + body * 0.45 + wood * 0.35) * (1.0 - np.exp(-t * 800.0))


def synth_riser(dur: float = 0.96) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(99)
    p = t / dur
    env = (p ** 1.8) * (1.0 - np.exp(-(dur - t) * 140.0))
    freq = 90.0 * (2.0 ** (2.6 * p))
    tone = np.sin(2.0 * np.pi * np.cumsum(freq) / SR) * 0.55 + np.sin(2.0 * np.pi * np.cumsum(freq * 1.5) / SR) * 0.25
    hiss = np.convolve(rng.standard_normal(n), np.ones(11) / 11.0, mode="same") * 0.45
    return (tone + hiss) * env


def synth_soft_chime(dur: float = 1.15) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    attack = 1.0 - np.exp(-t * 220.0)
    p1 = np.sin(2.0 * np.pi * 1046.5 * t) * np.exp(-t * 3.8)
    p2 = np.sin(2.0 * np.pi * 1568.0 * t) * np.exp(-t * 5.2) * 0.45
    p3 = np.sin(2.0 * np.pi * 2093.0 * t) * np.exp(-t * 7.0) * 0.22
    return (p1 + p2 + p3) * attack


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--duration", type=float, default=6.2)
    args = parser.parse_args()

    total_samples = int(math.ceil(args.duration * SR))
    buf = np.zeros(total_samples, dtype=np.float64)

    # 0.00s: "Đặt dư 3 mâm." -> deep thud
    add_mono(buf, 0.00, synth_thud(), gain=0.68)
    # 0.80s: "Bay" -> short whoosh
    add_mono(buf, 0.80, synth_whoosh(), gain=0.45)
    # 1.10s: "15 triệu." -> heavy stamp + impact
    add_mono(buf, 1.10, synth_heavy_stamp(), gain=0.82)
    # 2.80s, 3.10s, 3.40s: "Đặt" -> "thiếu" -> "mâm?" -> 3 dry clicks
    add_mono(buf, 2.80, synth_dry_click(1720.0), gain=0.52)
    add_mono(buf, 3.10, synth_dry_click(1960.0), gain=0.54)
    add_mono(buf, 3.40, synth_dry_click(2180.0), gain=0.58)
    # 3.80s: "Khách không có chỗ ngồi." -> impact + riser cutting cleanly before 5.00s
    add_mono(buf, 3.80, synth_heavy_stamp(0.30), gain=0.66)
    add_mono(buf, 3.82, synth_riser(1.14), gain=0.46)
    # 5.00s: Hard cut to wedding card -> soft chime
    add_mono(buf, 5.00, synth_soft_chime(), gain=0.42)

    peak = np.max(np.abs(buf))
    if peak > 0.92:
        buf = buf * (0.92 / peak)

    pcm16 = (np.clip(buf, -1.0, 1.0) * 32767.0).astype(np.int16)
    stereo = np.column_stack((pcm16, pcm16)).tobytes()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(args.out), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(stereo)
    print(f"SFX_OK file={args.out} duration={args.duration:.2f}s")


if __name__ == "__main__":
    main()
