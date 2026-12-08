from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import shutil
import subprocess
import unicodedata
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import numpy as np
from faster_whisper import WhisperModel

ASS_STYLES = {
    "editorial-v4": """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ReelsMain,Be Vietnam Pro SemiBold,54,&H00F2F7FA,&H000000FF,&H2617191C,&H2617191C,0,0,0,0,100,100,0.5,0,3,14,0,2,70,70,415,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""",
    "editorial-v5": """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ReelsMain,Plus Jakarta Sans SemiBold,50,&H0017191C,&H000000FF,&H00F2F7FA,&H00F2F7FA,0,0,0,0,100,100,0.5,0,1,2.0,0,2,70,70,415,1
Style: ReelsDarkBg,Plus Jakarta Sans SemiBold,50,&H00F2F7FA,&H000000FF,&H0017125B,&H0017125B,0,0,0,0,100,100,0.5,0,1,2.0,0,2,70,70,415,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""",
}


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    hours = int(sec // 3600)
    mins = int((sec % 3600) // 60)
    secs = sec % 60.0
    cs = int(round((secs - int(secs)) * 100))
    whole_secs = int(secs)
    if cs >= 100:
        cs = 0
        whole_secs += 1
        if whole_secs >= 60:
            whole_secs = 0
            mins += 1
    return f"{hours}:{mins:02d}:{whole_secs:02d}.{cs:02d}"


def fold_token(tok: str) -> str:
    stripped = re.sub(r"[^\w]", "", tok.lower())
    nfkd = unicodedata.normalize("NFD", stripped)
    ascii_ish = "".join(ch for ch in nfkd if unicodedata.category(ch) != "Mn")
    return ascii_ish.replace("đ", "d")


def balance_display_two_lines(phrase: str, max_single_line: int = 36) -> str:
    """Giữ nguyên cụm ý display từ JSON, ưu tiên 1 dòng gọn và chỉ xuống dòng nếu > 36 ký tự."""
    clean = re.sub(r"\s+", " ", phrase).strip()
    words = clean.split()
    if len(clean) <= max_single_line or len(words) <= 2:
        return clean

    best_idx = 1
    best_diff = 10_000
    for i in range(1, len(words)):
        left = " ".join(words[:i])
        right = " ".join(words[i:])
        diff = abs(len(left) - len(right))
        if diff < best_diff:
            best_diff = diff
            best_idx = i
    line1 = " ".join(words[:best_idx])
    line2 = " ".join(words[best_idx:])
    return f"{line1}\\N{line2}" if line2 else line1


def resolve_ffmpeg_bin() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        pkgs_dir = Path(local_app_data) / "Microsoft" / "WinGet" / "Packages"
        if pkgs_dir.exists():
            for hit in pkgs_dir.glob("Gyan.FFmpeg*/ffmpeg-*/bin/ffmpeg.exe"):
                return str(hit)
    raise RuntimeError("Không tìm thấy ffmpeg để giải mã audio 16kHz.")


def decode_audio_16k_mono(audio_path: Path) -> np.ndarray:
    ffmpeg_bin = resolve_ffmpeg_bin()
    proc = subprocess.run(
        [ffmpeg_bin, "-v", "error", "-i", str(audio_path), "-f", "f32le", "-ac", "1", "-ar", "16000", "pipe:1"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32)


def align_sentence_tokens_to_whisper(
    speech_tokens: list[str],
    whisper_words: list[dict],
    sent_start: float,
    sent_end: float,
) -> list[tuple[float, float]]:
    """Căn từng từ đã đọc trong câu lên mốc thời gian thực của Faster-Whisper trong [sent_start, sent_end]."""
    n = len(speech_tokens)
    if n == 0:
        return []
    safe_end = max(sent_start + 0.12 * n, sent_end)
    if not whisper_words:
        step = (safe_end - sent_start) / n
        return [(sent_start + i * step, sent_start + (i + 1) * step) for i in range(n)]

    ref_keys = [fold_token(t) for t in speech_tokens]
    asr_keys = [fold_token(w["word"]) for w in whisper_words]
    sm = difflib.SequenceMatcher(None, ref_keys, asr_keys, autojunk=False)
    spans: list[tuple[float, float] | None] = [None] * n

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                w = whisper_words[j1 + k]
                s = max(sent_start, min(safe_end, float(w["start"])))
                e = max(s + 0.05, min(safe_end, float(w["end"])))
                spans[i1 + k] = (s, e)
        elif tag == "replace" and (i2 - i1) > 0 and (j2 - j1) > 0:
            ws = max(sent_start, float(whisper_words[j1]["start"]))
            we = min(safe_end, max(ws + 0.07 * (i2 - i1), float(whisper_words[j2 - 1]["end"])))
            step = (we - ws) / (i2 - i1)
            for k in range(i2 - i1):
                spans[i1 + k] = (ws + k * step, ws + (k + 1) * step)

    # Nội suy mượt phần từ phiên âm khác biệt (ví dụ "In-vai-uét" vs "InView") trong phạm vi [sent_start, safe_end]
    i = 0
    while i < n:
        if spans[i] is not None:
            i += 1
            continue
        gap_s = i
        while i < n and spans[i] is None:
            i += 1
        gap_e = i
        t_left = spans[gap_s - 1][1] if gap_s > 0 else sent_start
        t_right = spans[gap_e][0] if gap_e < n and spans[gap_e] is not None else safe_end
        if t_right <= t_left:
            t_right = min(safe_end, t_left + 0.14 * (gap_e - gap_s))
        step = max(0.05, (t_right - t_left) / (gap_e - gap_s))
        for k in range(gap_s, gap_e):
            spans[k] = (t_left + (k - gap_s) * step, t_left + (k - gap_s + 1) * step)

    # Ép tăng đơn điệu nghiêm ngặt bên trong câu
    result: list[tuple[float, float]] = []
    cursor = sent_start
    for idx, item in enumerate(spans):
        s, e = item if item is not None else (cursor, cursor + 0.15)
        if idx == 0:
            s = sent_start
        s = max(cursor, s)
        e = max(s + 0.05, min(safe_end, e))
        if idx == n - 1:
            e = max(e, sent_end)
        result.append((s, e))
        cursor = e
    return result


def build_exact_phrase_ass_cues(
    audio_path: Path,
    timings_path: Path,
    model_size: str,
) -> list[dict]:
    tdata = json.loads(timings_path.read_text(encoding="utf-8"))
    sentences = tdata.get("sentences") or []
    if not sentences:
        raise RuntimeError(f"File timings.json thiếu trường 'sentences': {timings_path}")

    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    audio_waveform = decode_audio_16k_mono(audio_path)

    segments, _ = model.transcribe(
        audio_waveform,
        language="vi",
        word_timestamps=True,
        vad_filter=False,
        condition_on_previous_text=False,
        initial_prompt="Inviwedd, Zalo, Boarding Pass.",
    )

    all_whisper_words: list[dict] = []
    for seg in segments:
        if seg.words:
            for w in seg.words:
                all_whisper_words.append({"word": w.word, "start": float(w.start), "end": float(w.end)})
        elif (seg.text or "").strip():
            toks = seg.text.strip().split()
            dur = max(0.25, float(seg.end) - float(seg.start))
            step = dur / len(toks)
            for idx, tok in enumerate(toks):
                all_whisper_words.append(
                    {"word": tok, "start": float(seg.start) + idx * step, "end": float(seg.start) + (idx + 1) * step}
                )

    out_cues: list[dict] = []

    for s_idx, sent in enumerate(sentences):
        sent_start = float(sent["start"])
        sent_end = float(sent["end"])
        phrase_cues = sent.get("cues") or []
        if not phrase_cues:
            continue

        # Lấy đúng các word timestamps thuộc câu này trong khoảng [sent_start, sent_end]
        local_words = [
            w
            for w in all_whisper_words
            if ((w["start"] + w["end"]) * 0.5) >= (sent_start - 0.12)
            and ((w["start"] + w["end"]) * 0.5) <= (sent_end + 0.12)
        ]

        # Tách danh sách từ speech theo đúng ranh giới từng cụm display (4-7 từ)
        cue_word_slices: list[tuple[int, int, str]] = []
        sent_speech_tokens: list[str] = []
        for pc in phrase_cues:
            sp_tokens = [t for t in str(pc.get("speech") or pc.get("display") or "").split() if t]
            if not sp_tokens:
                continue
            start_i = len(sent_speech_tokens)
            sent_speech_tokens.extend(sp_tokens)
            end_i = len(sent_speech_tokens)
            cue_word_slices.append((start_i, end_i, str(pc["display"]).strip()))

        word_spans = align_sentence_tokens_to_whisper(
            sent_speech_tokens,
            local_words,
            sent_start,
            sent_end,
        )

        # Ánh xạ 1-1 ngược lại từng cụm display gốc -> KHÔNG BAO GIỜ CẮT TỪ GHÉP HAY MẤT ĐUÔI CÂU
        sent_out: list[dict] = []
        for p_idx, (wi_start, wi_end, display_text) in enumerate(cue_word_slices):
            c_start = word_spans[wi_start][0]
            c_end = word_spans[wi_end - 1][1]
            if p_idx == 0:
                c_start = sent_start
            if p_idx == len(cue_word_slices) - 1:
                c_end = sent_end
            sent_out.append(
                {
                    "start": c_start,
                    "end": max(c_start + 0.25, c_end),
                    "text": balance_display_two_lines(display_text),
                }
            )

        # Nối mượt các cụm trong cùng 1 câu (tránh nhấp nháy phụ đề) và cộng nhẹ 0.08s giữ chữ cuối câu
        for j in range(len(sent_out)):
            if j < len(sent_out) - 1:
                sent_out[j]["end"] = max(sent_out[j]["start"] + 0.22, sent_out[j + 1]["start"] - 0.02)
            elif s_idx < len(sentences) - 1:
                next_sent_start = float(sentences[s_idx + 1]["start"])
                sent_out[j]["end"] = min(sent_out[j]["end"] + 0.10, next_sent_start - 0.04)

        out_cues.extend(sent_out)

    # Khóa an toàn đơn điệu toàn cục
    for idx in range(1, len(out_cues)):
        if out_cues[idx]["start"] < out_cues[idx - 1]["end"] + 0.02:
            out_cues[idx]["start"] = out_cues[idx - 1]["end"] + 0.02
        if out_cues[idx]["end"] <= out_cues[idx]["start"] + 0.20:
            out_cues[idx]["end"] = out_cues[idx]["start"] + 0.20

    return out_cues


def parse_invert_ranges(spec: str | None) -> list[tuple[float, float]]:
    ranges: list[tuple[float, float]] = []
    if not spec:
        return ranges
    for chunk in spec.split(","):
        part = chunk.strip()
        if "-" not in part:
            continue
        a, b = part.split("-", 1)
        try:
            s, e = float(a.strip()), float(b.strip())
            if e > s:
                ranges.append((s, e))
        except ValueError:
            continue
    return sorted(ranges)


def split_cue_by_ranges(
    start: float,
    end: float,
    invert_ranges: list[tuple[float, float]],
) -> list[tuple[float, float, str]]:
    if not invert_ranges:
        return [(start, end, "ReelsMain")]
    cuts = {start, end}
    for rs, re_ in invert_ranges:
        if rs > start + 0.02 and rs < end - 0.02:
            cuts.add(rs)
        if re_ > start + 0.02 and re_ < end - 0.02:
            cuts.add(re_)
    pts = sorted(cuts)
    out: list[tuple[float, float, str]] = []
    for a, b in zip(pts, pts[1:]):
        if b - a < 0.02:
            continue
        mid = (a + b) * 0.5
        is_dark = any(rs <= mid <= re_ for rs, re_ in invert_ranges)
        out.append((a, b, "ReelsDarkBg" if is_dark else "ReelsMain"))
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Align exact JSON display cues to Whisper word timestamps -> Reels .ass.")
    parser.add_argument("--audio", type=Path, required=True, help="Input voiceover MP3.")
    parser.add_argument("--out-ass", type=Path, required=True, help="Output .ass path.")
    parser.add_argument("--timings", type=Path, help="Input timings.json from generate-voice.py.")
    parser.add_argument("--script", type=Path, help="Ignored if timings.json already embeds exact sentence cues.")
    parser.add_argument("--model", default="small", help="Faster-Whisper model size.")
    parser.add_argument(
        "--subtitle-style",
        default="editorial-v4",
        choices=sorted(ASS_STYLES.keys()),
        help="ASS style preset (editorial-v4 or editorial-v5).",
    )
    parser.add_argument(
        "--invert-ranges",
        default="",
        help="Comma-separated sec ranges on dark/crimson bg, e.g. '3.80-5.00'.",
    )
    args = parser.parse_args()

    timings_path = args.timings or args.audio.with_name("timings.json")
    tdata = json.loads(timings_path.read_text(encoding="utf-8"))
    expected_cues = tdata.get("cues") or []
    cues = build_exact_phrase_ass_cues(args.audio, timings_path, args.model)

    if expected_cues and len(cues) != len(expected_cues):
        raise RuntimeError(
            f"Lệch số lượng phụ đề: tạo được {len(cues)} dòng nhưng timings.json yêu cầu {len(expected_cues)} cụm."
        )

    invert_ranges = parse_invert_ranges(args.invert_ranges)
    header = ASS_STYLES.get(args.subtitle_style, ASS_STYLES["editorial-v4"])
    lines = [header.rstrip("\n")]
    print("=== SUBTITLE TIMESTAMPS ===")
    for idx, cue in enumerate(cues, start=1):
        clean_txt = str(cue["text"]).strip()
        c_start = float(cue["start"])
        c_end = float(cue["end"])
        dur = c_end - c_start
        if not clean_txt or dur <= 0.05:
            raise RuntimeError(f"Dòng phụ đề #{idx} không hợp lệ: start={c_start}, end={c_end}, text={clean_txt!r}")
        if idx > 1 and c_start < float(cues[idx - 2]["end"]) - 1e-6:
            raise RuntimeError(f"Dòng phụ đề #{idx} bị trùng/chồng thời gian với dòng trước.")
        print(f"  [{idx:02d}] {fmt_ass_time(c_start)} -> {fmt_ass_time(c_end)} ({dur:.2f}s) | {clean_txt}")
        for seg_s, seg_e, st_name in split_cue_by_ranges(c_start, c_end, invert_ranges):
            lines.append(f"Dialogue: 0,{fmt_ass_time(seg_s)},{fmt_ass_time(seg_e)},{st_name},,0,0,0,,{clean_txt}")

    args.out_ass.parent.mkdir(parents=True, exist_ok=True)
    args.out_ass.write_text("\ufeff" + "\n".join(lines) + "\n", encoding="utf-8")
    print(f"ASS_OK file={args.out_ass} cues={len(cues)}")


if __name__ == "__main__":
    main()
