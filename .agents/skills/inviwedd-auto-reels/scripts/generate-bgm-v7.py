"""
Tổng hợp nhạc nền Piano ấm áp tự sáng tác 100% bằng NumPy cho Pipeline v7 (0 bản quyền Content ID).
- Đoạn đầu (< cut_card): felt piano ấm, gọn, nền vừa.
- Từ mốc cut_card trở đi: tiết tấu sáng hơn nhẹ với nốt hòa âm quãng 8/quãng 5 trên tầng cao và arpeggio rõ nhịp.
"""

from __future__ import annotations

import argparse
import math
import wave
from pathlib import Path

import numpy as np

SR = 44100


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def synth_felt_piano_note(midi: float, dur: float, vel: float = 0.7, bright: bool = False) -> np.ndarray:
    n = max(1, int(SR * dur))
    t = np.arange(n) / SR
    f0 = midi_to_hz(midi)
    h2 = 0.42 if bright else 0.34
    h3 = 0.16 if bright else 0.11
    h4 = 0.065 if bright else 0.04
    y = (
        1.00 * np.sin(2.0 * np.pi * f0 * t) * np.exp(-t * 1.32)
        + h2 * vel * np.sin(2.0 * np.pi * (f0 * 2.001) * t) * np.exp(-t * 2.25)
        + h3 * vel * np.sin(2.0 * np.pi * (f0 * 3.004) * t) * np.exp(-t * 3.5)
        + h4 * vel * np.sin(2.0 * np.pi * (f0 * 4.009) * t) * np.exp(-t * 4.8)
    )
    attack = 1.0 - np.exp(-t * (190.0 if bright else 150.0))
    release_start = max(0.0, dur - 0.18)
    rel = np.where(t >= release_start, np.maximum(0.0, 1.0 - (t - release_start) / 0.18), 1.0)
    rng = np.random.default_rng(int(midi * 13) + (7 if bright else 0))
    thud = rng.standard_normal(n) * np.exp(-t * 140.0)
    thud = np.convolve(thud, np.ones(15) / 15.0, mode="same") * 0.035 * vel
    return (y * attack * rel * 0.32 * vel) + thud


def synth_warm_pad(midis: list[float], dur: float, amp: float = 0.11) -> np.ndarray:
    n = max(1, int(SR * dur))
    t = np.arange(n) / SR
    y = np.zeros(n, dtype=np.float64)
    for idx, m in enumerate(midis):
        f = midi_to_hz(m)
        detune = 1.0 + (idx - 1) * 0.0012
        y += np.sin(2.0 * np.pi * f * detune * t) * 0.55
        y += np.sin(2.0 * np.pi * (f * 2.0) * t) * 0.13
    env = np.sin(np.pi * np.clip(t / max(dur, 1e-4), 0.0, 1.0)) ** 0.75
    return y / max(1, len(midis)) * env * amp


def add_stereo_reverb(mono: np.ndarray) -> np.ndarray:
    n = len(mono)
    left = mono.copy()
    right = mono.copy()
    taps_l = [(0.029, 0.24), (0.047, 0.18), (0.079, 0.13), (0.118, 0.09), (0.173, 0.06)]
    taps_r = [(0.034, 0.23), (0.053, 0.17), (0.089, 0.12), (0.129, 0.08), (0.187, 0.05)]
    for d_sec, g in taps_l:
        d = int(d_sec * SR)
        if d < n:
            left[d:] += mono[: n - d] * g
    for d_sec, g in taps_r:
        d = int(d_sec * SR)
        if d < n:
            right[d:] += mono[: n - d] * g
    return np.column_stack((left, right))


def generate_bgm(out_wav: Path, duration_sec: float = 25.0, cut_card_sec: float = 4.5) -> None:
    n = int(math.ceil(duration_sec * SR))
    mono = np.zeros(n, dtype=np.float64)

    # Nhịp 90 BPM -> 1 eighth = 0.333s (sáng nhịp nhẹ nhàng hơn v6)
    eighth = 0.3333
    chords = [
        {"bass": 41, "arp": [53, 57, 60, 64, 69, 64, 60, 64], "pad": [53, 57, 60, 64]},
        {"bass": 43, "arp": [55, 59, 62, 64, 67, 64, 62, 59], "pad": [55, 59, 62, 64]},
        {"bass": 40, "arp": [52, 55, 59, 62, 67, 62, 59, 55], "pad": [52, 55, 59, 62]},
        {"bass": 45, "arp": [57, 60, 64, 67, 72, 67, 64, 60], "pad": [57, 60, 64, 67]},
        {"bass": 38, "arp": [50, 53, 57, 60, 64, 60, 57, 53], "pad": [50, 53, 57, 60]},
        {"bass": 43, "arp": [55, 60, 62, 65, 67, 62, 60, 59], "pad": [55, 60, 62, 67]},
        {"bass": 36, "arp": [48, 55, 60, 64, 67, 62, 64, 67], "pad": [48, 55, 60, 64]},
        {"bass": 36, "arp": [48, 55, 60, 62, 64, 67, 72, 76], "pad": [48, 55, 60, 64]},
    ]

    bar_len = 8 * eighth
    bar_idx = 0
    t_cursor = 0.0
    while t_cursor < duration_sec - 0.35:
        ch = chords[bar_idx % len(chords)]
        is_bright_section = t_cursor >= max(0.5, cut_card_sec - 0.35)

        b_note = synth_felt_piano_note(
            ch["bass"], min(bar_len + 0.5, duration_sec - t_cursor), vel=0.58, bright=is_bright_section
        )
        s0 = int(t_cursor * SR)
        e0 = min(n, s0 + len(b_note))
        mono[s0:e0] += b_note[: e0 - s0]

        pad = synth_warm_pad(
            ch["pad"],
            min(bar_len + 0.25, duration_sec - t_cursor),
            amp=0.15 if is_bright_section else 0.12,
        )
        e_pad = min(n, s0 + len(pad))
        mono[s0:e_pad] += pad[: e_pad - s0]

        for step, midi in enumerate(ch["arp"]):
            nt = t_cursor + step * eighth + (0.005 if step % 2 == 1 else 0.0)
            if nt >= duration_sec - 0.18:
                break
            vel = 0.66 if step in (0, 4) else (0.54 if is_bright_section else 0.46)
            note_dur = min(1.40, duration_sec - nt)
            sig = synth_felt_piano_note(midi, note_dur, vel=vel, bright=is_bright_section)
            si = int(nt * SR)
            ei = min(n, si + len(sig))
            mono[si:ei] += sig[: ei - si]

            # Từ mốc cutCard: thêm nốt tầng sáng nhẹ ở các phách nhấn (step 2, 4, 6)
            if is_bright_section and step in (2, 4, 6):
                sparkle = synth_felt_piano_note(midi + 12, min(1.05, duration_sec - nt), vel=0.30, bright=True)
                ei_s = min(n, si + len(sparkle))
                mono[si:ei_s] += sparkle[: ei_s - si]

        t_cursor += bar_len
        bar_idx += 1

    stereo = add_stereo_reverb(mono)
    peak = np.max(np.abs(stereo))
    if peak > 0:
        stereo = stereo * (0.85 / peak)

    pcm16 = (np.clip(stereo, -1.0, 1.0) * 32767.0).astype(np.int16)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(".agents/skills/inviwedd-auto-reels/assets/bgm/inviwedd-original-piano-v7.wav"),
    )
    parser.add_argument("--duration", type=float, default=35.0)
    parser.add_argument("--cut-card", type=float, default=7.82)
    args = parser.parse_args()
    generate_bgm(args.out, args.duration, args.cut_card)
    print(f"ORIGINAL_BGM_V7_OK file={args.out} duration={args.duration:.2f}s cut_card={args.cut_card:.2f}s")
