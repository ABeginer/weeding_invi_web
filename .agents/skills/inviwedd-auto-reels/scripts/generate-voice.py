from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from tts_providers import EdgeTtsProvider, apply_speech_phonetics, select_tts_provider


def resolve_bin(name: str) -> str:
    exe = f"{name}.exe" if os.name == "nt" else name
    found = shutil.which(exe)
    if found:
        return found
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        pkgs_dir = Path(local_app_data) / "Microsoft" / "WinGet" / "Packages"
        if pkgs_dir.exists():
            for hit in pkgs_dir.glob(f"Gyan.FFmpeg*/ffmpeg-*/bin/{exe}"):
                return str(hit)
    raise RuntimeError(f"Không tìm thấy {exe} trong PATH hoặc WinGet.")


def probe_duration_sec(ffprobe: str, audio_path: Path) -> float:
    out = subprocess.check_output(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        text=True,
    )
    return max(0.2, float(out.strip()))


def normalize_cues(preset_data: dict, fallback_text: str) -> list[dict]:
    """Chuẩn hóa scriptCues thành danh sách {display, speech, min_start} theo cụm 4-7 từ."""
    raw_cues = preset_data.get("scriptCues")
    if isinstance(raw_cues, list) and len(raw_cues) > 0:
        cues: list[dict] = []
        for item in raw_cues:
            display = str(item.get("display", "")).strip()
            if not display:
                continue
            speech_raw = str(item.get("speech", "")).strip() or display
            speech = apply_speech_phonetics(speech_raw)
            min_start = item.get("minStart")
            cues.append(
                {
                    "display": display,
                    "speech": speech,
                    "min_start": float(min_start) if min_start is not None else None,
                }
            )
        if cues:
            return cues

    # Fallback nếu preset cũ chỉ có chuỗi 'script'
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", fallback_text.strip()) if s.strip()]
    cues = []
    for sent in sentences:
        words = sent.split()
        i = 0
        while i < len(words):
            chunk = " ".join(words[i : i + 6])
            cues.append({"display": chunk, "speech": apply_speech_phonetics(chunk)})
            i += 6
    return cues


def group_cues_into_sentences(cues: list[dict]) -> list[list[dict]]:
    """Gom cụm nghĩa liên tiếp thành từng câu hoàn chỉnh (tách tại ., !, ?)."""
    sentences: list[list[dict]] = []
    current: list[dict] = []
    for cue in cues:
        current.append(cue)
        if re.search(r"[.!?]+[\"”']*$", cue["display"].strip()):
            sentences.append(current)
            current = []
    if current:
        sentences.append(current)
    return sentences


def synthesize_by_sentence(
    cues: list[dict],
    out_audio: Path,
    out_timings: Path | None,
    provider_name: str,
    voice: str,
    rate: str,
    pause_sec: float = 0.14,
) -> tuple[str, float]:
    provider = select_tts_provider(provider_name)
    ffmpeg = resolve_bin("ffmpeg")
    ffprobe = resolve_bin("ffprobe")
    sentences = group_cues_into_sentences(cues)

    out_audio.parent.mkdir(parents=True, exist_ok=True)
    sentence_records: list[dict] = []

    # Với Edge-TTS khi không khóa mốc minStart, gọi 1 request duy nhất để tránh burst WebSocket
    has_min_starts = any(c.get("min_start") is not None for c in cues)
    if isinstance(provider, EdgeTtsProvider) and not has_min_starts:
        full_speech = " ".join(" ".join(c["speech"] for c in sc) for sc in sentences).strip()
        boundaries = provider.synthesize_with_boundaries(full_speech, out_audio, voice=voice, rate=rate)
        total_dur = probe_duration_sec(ffprobe, out_audio)
        if len(boundaries) == len(sentences):
            for idx, (sent_cues, b) in enumerate(zip(sentences, boundaries)):
                sent_speech = " ".join(c["speech"] for c in sent_cues).strip()
                sent_display = " ".join(c["display"] for c in sent_cues).strip()
                s_start = 0.0 if idx == 0 else max(float(b["start"]), sentence_records[idx - 1]["end"])
                s_end = total_dur if idx == len(sentences) - 1 else max(s_start + 0.3, float(b["end"]))
                sentence_records.append(
                    {
                        "index": idx,
                        "start": round(s_start, 4),
                        "end": round(s_end, 4),
                        "display": sent_display,
                        "speech": sent_speech,
                        "cues": sent_cues,
                    }
                )
            if out_timings is not None:
                out_timings.parent.mkdir(parents=True, exist_ok=True)
                out_timings.write_text(
                    json.dumps(
                        {
                            "provider": provider.name,
                            "voice": voice,
                            "rate": rate,
                            "duration": round(total_dur, 4),
                            "sentences": sentence_records,
                            "cues": cues,
                        },
                        ensure_ascii=False,
                        indent=2,
                    ),
                    encoding="utf-8",
                )
            return provider.name, total_dur

    with tempfile.TemporaryDirectory(prefix="inviwedd_tts_") as tmp:
        tmp_dir = Path(tmp)
        concat_inputs: list[Path] = []
        silence_wav = tmp_dir / "pause.wav"
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=44100:cl=mono",
                "-t",
                f"{pause_sec:.3f}",
                "-c:a",
                "pcm_s16le",
                str(silence_wav),
            ],
            capture_output=True,
            check=True,
        )

        cursor_sec = 0.0
        for idx, sent_cues in enumerate(sentences):
            sent_min_starts = [float(c["min_start"]) for c in sent_cues if c.get("min_start") is not None]
            target_start = max(cursor_sec, sent_min_starts[0]) if sent_min_starts else cursor_sec
            if target_start > cursor_sec + 0.02:
                gap_sec = target_start - cursor_sec
                gap_wav = tmp_dir / f"gap_{idx}.wav"
                subprocess.run(
                    [
                        ffmpeg,
                        "-y",
                        "-f",
                        "lavfi",
                        "-i",
                        "anullsrc=r=44100:cl=mono",
                        "-t",
                        f"{gap_sec:.4f}",
                        "-c:a",
                        "pcm_s16le",
                        str(gap_wav),
                    ],
                    capture_output=True,
                    check=True,
                )
                concat_inputs.append(gap_wav)
                cursor_sec += gap_sec

            sent_speech = " ".join(c["speech"] for c in sent_cues).strip()
            sent_display = " ".join(c["display"] for c in sent_cues).strip()

            raw_mp3 = tmp_dir / f"sent_{idx}.mp3"
            norm_wav = tmp_dir / f"sent_{idx}.wav"
            if idx > 0:
                time.sleep(0.5)
            provider.synthesize(sent_speech, raw_mp3, voice=voice, rate=rate)

            # Chuẩn hóa về PCM 44.1kHz mono để cắt khoảng lặng dư đầu/đuôi nhẹ & ghép không vấp khung MP3
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-i",
                    str(raw_mp3),
                    "-af",
                    "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB",
                    "-ar",
                    "44100",
                    "-ac",
                    "1",
                    "-c:a",
                    "pcm_s16le",
                    str(norm_wav),
                ],
                capture_output=True,
                check=True,
            )

            dur = probe_duration_sec(ffprobe, norm_wav)
            sent_start = round(cursor_sec, 4)
            sent_end = round(cursor_sec + dur, 4)

            sentence_records.append(
                {
                    "index": idx,
                    "start": sent_start,
                    "end": sent_end,
                    "display": sent_display,
                    "speech": sent_speech,
                    "cues": sent_cues,
                }
            )
            concat_inputs.append(norm_wav)
            cursor_sec = sent_end

            if idx < len(sentences) - 1:
                concat_inputs.append(silence_wav)
                cursor_sec += pause_sec

        concat_txt = tmp_dir / "concat.txt"
        concat_lines = [f"file '{p.as_posix()}'" for p in concat_inputs]
        concat_txt.write_text("\n".join(concat_lines), encoding="utf-8")

        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(out_audio),
            ],
            capture_output=True,
            check=True,
        )

    total_dur = probe_duration_sec(ffprobe, out_audio)
    if out_timings is not None:
        out_timings.parent.mkdir(parents=True, exist_ok=True)
        out_timings.write_text(
            json.dumps(
                {
                    "provider": provider.name,
                    "voice": voice,
                    "rate": rate,
                    "duration": round(total_dur, 4),
                    "sentences": sentence_records,
                    "cues": cues,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
    return provider.name, total_dur


def main() -> None:
    parser = argparse.ArgumentParser(description="Pluggable Vietnamese TTS voiceover generator for Inviwedd Reels.")
    parser.add_argument("--preset", type=Path, help="Path to storyboard preset JSON.")
    parser.add_argument("--text-file", type=Path, help="Optional plain UTF-8 script text file.")
    parser.add_argument("--out-audio", type=Path, required=True, help="Output MP3 path.")
    parser.add_argument("--out-timings", type=Path, help="Output timings JSON path.")
    parser.add_argument("--provider", default="auto", help="TTS provider: auto|elevenlabs|vbee|edge.")
    parser.add_argument("--voice", default="vi-VN-HoaiMyNeural", help="Fallback Edge-TTS voice.")
    parser.add_argument("--rate", default="+5%", help="Fallback Edge-TTS speed rate.")
    args = parser.parse_args()

    preset_data: dict = {}
    fallback_text = ""
    voice = args.voice
    rate = args.rate
    provider_name = args.provider

    if args.preset and args.preset.exists():
        preset_data = json.loads(args.preset.read_text(encoding="utf-8"))
        fallback_text = str(preset_data.get("script", "")).strip()
        if args.voice == "vi-VN-HoaiMyNeural" and preset_data.get("voice"):
            voice = str(preset_data["voice"])
        if args.rate == "+5%" and preset_data.get("rate"):
            rate = str(preset_data["rate"])
        if args.provider == "auto" and preset_data.get("ttsProvider"):
            provider_name = str(preset_data["ttsProvider"])

    if args.text_file and args.text_file.exists():
        fallback_text = args.text_file.read_text(encoding="utf-8").strip()

    cues = normalize_cues(preset_data, fallback_text)
    if not cues:
        raise SystemExit("Error: Preset hoặc text-file không có scriptCues hoặc script hợp lệ.")

    used_provider, dur = synthesize_by_sentence(
        cues=cues,
        out_audio=args.out_audio,
        out_timings=args.out_timings,
        provider_name=provider_name,
        voice=voice,
        rate=rate,
    )
    print(f"VOICE_OK provider={used_provider} duration={dur:.2f}s cues={len(cues)} audio={args.out_audio}")


if __name__ == "__main__":
    main()
