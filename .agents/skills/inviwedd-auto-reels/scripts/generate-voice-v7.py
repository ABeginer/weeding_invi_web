"""
Tạo giọng đọc AI 0đ Single-Pass cho Pipeline v7 (Bản B Inviwedd) — KHÔNG dùng ElevenLabs và KHÔNG fallback Edge-TTS.
Ưu tiên:
  1. GeminiTtsProvider (`gemini-2.5-flash-preview-tts` hoặc `GEMINI_TTS_MODEL`) + faster-whisper (small)
  2. VietVoiceTtsProvider (ONNX local 0đ) + faster-whisper (small)

Xuất:
  - output/reels/chot-mam-tiec-v7/voice-raw.wav (giọng gốc chưa qua mastering)
  - output/reels/chot-mam-tiec-v7/voice.mp3 (đã qua warm_master_voice)
  - output/reels/chot-mam-tiec-v7/timings.json & output/moc-thoi-gian-v7.json
  - output/loi-doc-v7.txt
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from tts_providers import get_zero_cost_providers, load_env_files

# Kịch bản Bản B chuẩn Single-Pass v7 (giữ nguyên Inviwedd và inviwedd.date)
SCENES: list[dict[str, Any]] = [
    {
        "id": "s1_overbook",
        "scene": "hook_overbook",
        "displayText": "Đặt dư 3 mâm, bay 15 triệu.",
        "spokenText": "Đám cưới mà đặt dư ba mâm thôi là đi gọn mười lăm triệu.",
        "displayAnchors": [
            ("Đặt", "đặt"),
            ("dư", "dư"),
            ("3", "ba"),
            ("mâm,", "mâm"),
            ("bay", "đi"),
            ("15", "mười"),
            ("15", "lăm"),
            ("triệu.", "triệu"),
        ],
    },
    {
        "id": "s2_underbook",
        "scene": "hook_underbook",
        "displayText": "Đặt thiếu? Khách chẳng có chỗ ngồi.",
        "spokenText": "Còn lỡ đặt thiếu thì tới hôm tiệc khách lại chẳng có chỗ ngồi.",
        "displayAnchors": [
            ("Đặt", "đặt"),
            ("thiếu?", "thiếu"),
            ("Khách", "khách"),
            ("chẳng", "chẳng"),
            ("có", "có"),
            ("chỗ", "chỗ"),
            ("ngồi.", "ngồi"),
        ],
    },
    {
        "id": "s3_invite",
        "scene": "card_open",
        "displayText": "Gửi thiệp Inviwedd,",
        "spokenText": "Cứ gửi thiệp Inviwedd",
        "displayAnchors": [
            ("Gửi", "gửi"),
            ("thiệp", "thiệp"),
            ("Inviwedd,", "inviwedd"),
        ],
    },
    {
        "id": "s4_tap_rsvp",
        "scene": "rsvp_flow",
        "displayText": "khách bấm một cái là xác nhận liền.",
        "spokenText": "để khách bấm một cái là xác nhận liền.",
        "displayAnchors": [
            ("khách", "khách"),
            ("bấm", "bấm"),
            ("một", "một"),
            ("cái", "cái"),
            ("là", "là"),
            ("xác", "xác"),
            ("nhận", "nhận"),
            ("liền.", "liền"),
        ],
    },
    {
        "id": "s5_stats_who",
        "scene": "stats_who",
        "displayText": "Thấy hết ai đi, ai bận,",
        "spokenText": "Mình mở ra thấy hết ai đi ai bận",
        "displayAnchors": [
            ("Thấy", "thấy"),
            ("hết", "hết"),
            ("ai", "ai"),
            ("đi,", "đi"),
            ("ai", "ai"),
            ("bận,", "bận"),
        ],
    },
    {
        "id": "s6_stats_diet",
        "scene": "stats_diet",
        "displayText": "bao nhiêu bàn mặn, bao nhiêu suất chay.",
        "spokenText": "rồi bao nhiêu bàn mặn bao nhiêu suất chay.",
        "displayAnchors": [
            ("bao", "bao"),
            ("nhiêu", "nhiêu"),
            ("bàn", "bàn"),
            ("mặn,", "mặn"),
            ("bao", "bao"),
            ("nhiêu", "nhiêu"),
            ("suất", "suất"),
            ("chay.", "chay"),
        ],
    },
    {
        "id": "s7_cta_benefit",
        "scene": "cta_benefit",
        "displayText": "Chốt mâm sát hơn, đỡ phải đoán.",
        "spokenText": "Chốt mâm sát hơn hẳn chứ không phải ngồi đoán nữa.",
        "displayAnchors": [
            ("Chốt", "chốt"),
            ("mâm", "mâm"),
            ("sát", "sát"),
            ("hơn,", "hơn"),
            ("đỡ", "chứ"),
            ("phải", "phải"),
            ("đoán.", "đoán"),
        ],
    },
    {
        "id": "s8_cta_action",
        "scene": "cta_action",
        "displayText": "Vào inviwedd.date tạo thiệp thử miễn phí.",
        "spokenText": "Bạn vào inviwedd.date tạo thiệp thử miễn phí nha.",
        "displayAnchors": [
            ("Vào", "vào"),
            ("inviwedd.date", "inviwedd"),
            ("tạo", "tạo"),
            ("thiệp", "thiệp"),
            ("thử", "thử"),
            ("miễn", "miễn"),
            ("phí.", "phí"),
        ],
    },
]


def resolve_bin(name: str) -> str:
    env_key = f"{name.upper()}_PATH"
    env_bin = os.environ.get(env_key)
    if env_bin and Path(env_bin).exists():
        return env_bin
    found = shutil.which(name)
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    winget_dir = Path(local_app) / "Microsoft" / "WinGet" / "Packages"
    if winget_dir.exists():
        for exe in winget_dir.rglob(f"{name}.exe"):
            return str(exe)
    raise FileNotFoundError(f"Không tìm thấy {name}.exe")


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


def warm_master_voice(ffmpeg: str, raw_wav: Path, out_mp3: Path) -> None:
    """Làm ấm và sạch chói giọng đọc v7: cắt 4800Hz (-1.5dB), 7200Hz (-1.2dB), acompressor makeup=1.4."""
    af = (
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
            "-i",
            str(raw_wav),
            "-af",
            af,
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
        capture_output=True,
        check=True,
    )


def _norm_tok(token: str) -> str:
    cleaned = re.sub(r"[^\w]+", "", token.lower(), flags=re.UNICODE)
    return cleaned


def _fold_ascii(token: str) -> str:
    nfkd = unicodedata.normalize("NFD", _norm_tok(token))
    stripped = "".join(ch for ch in nfkd if unicodedata.category(ch) != "Mn")
    return stripped.replace("đ", "d")


def _tok_matches(actual_norm: str, actual_fold: str, expected_norm: str) -> bool:
    if not expected_norm:
        return False
    exp_fold = _fold_ascii(expected_norm)
    if actual_norm == expected_norm or actual_norm.startswith(expected_norm):
        return True
    if exp_fold and (actual_fold == exp_fold or actual_fold.startswith(exp_fold)):
        return True
    # Xử lý riêng các biến thể Whisper đọc thương hiệu / tên miền
    if exp_fold == "inviwedd" and any(k in actual_fold for k in ("invi", "wed", "uy", "in", "web", "et")):
        return True
    return False


def _split_spoken_tokens(text: str) -> list[str]:
    return [t for t in re.split(r"\s+", text.strip()) if _norm_tok(t)]


def _expand_whisper_tokens(raw_words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Chuẩn hóa danh sách word từ Whisper (tách token ghép như '15' -> 'mười', 'lăm' nếu cần)."""
    out: list[dict[str, Any]] = []
    for w in raw_words:
        txt = str(w.get("word", "")).strip()
        ws = float(w["start"])
        we = float(w["end"])
        norm = _norm_tok(txt)
        if not norm:
            continue
        if norm == "15":
            mid = 0.5 * (ws + we)
            out.append({"word": "mười", "norm": "mười", "fold": "muoi", "start": ws, "end": mid})
            out.append({"word": "lăm", "norm": "lăm", "fold": "lam", "start": mid, "end": we})
            continue
        fold = _fold_ascii(txt)
        if norm == "1":
            fold = "mot"
        elif norm == "3":
            fold = "ba"
        elif "invi" in fold or "inviwed" in fold:
            fold = "inviwedd"
        out.append({"word": txt, "norm": norm, "fold": fold, "start": ws, "end": we})
    return out


def _token_sim(exp_fold: str, act_fold: str) -> float:
    from difflib import SequenceMatcher

    if exp_fold == act_fold:
        return 3.0
    if exp_fold == "inviwedd" and ("invi" in act_fold or "wed" in act_fold or "date" in act_fold):
        return 2.6
    if exp_fold == "date" and ("dot" in act_fold or "det" in act_fold or "invi" in act_fold or "date" in act_fold):
        return 2.2
    ratio = SequenceMatcher(None, exp_fold, act_fold).ratio()
    return ratio * 2.4 - 0.6 if ratio >= 0.45 else -1.8


def map_single_pass_words_to_scenes(
    raw_words: list[dict[str, Any]],
    lead_cut: float,
    speech_dur: float,
) -> list[dict[str, Any]]:
    flat = _expand_whisper_tokens(raw_words)
    if not flat:
        raise RuntimeError("TTS provider không trả về word-level timestamps.")

    # Trải toàn bộ token dự kiến của 8 scene thành chuỗi 1D để căn chỉnh DP toàn cục (tránh trôi giữa câu)
    exp_seq: list[dict[str, Any]] = []
    for s_idx, scene in enumerate(SCENES):
        toks = _split_spoken_tokens(scene["spokenText"])
        for t_idx, tok in enumerate(toks):
            exp_seq.append(
                {
                    "scene_idx": s_idx,
                    "tok": tok,
                    "fold": _fold_ascii(tok),
                    "is_last_in_scene": t_idx == len(toks) - 1,
                }
            )

    n_e = len(exp_seq)
    n_a = len(flat)
    gap_e = -0.85
    gap_a = -0.65

    dp = [[0.0] * (n_a + 1) for _ in range(n_e + 1)]
    bt = [[0] * (n_a + 1) for _ in range(n_e + 1)]
    for i in range(1, n_e + 1):
        dp[i][0] = dp[i - 1][0] + gap_e
        bt[i][0] = 1
    for j in range(1, n_a + 1):
        dp[0][j] = dp[0][j - 1] + gap_a
        bt[0][j] = 2

    for i in range(1, n_e + 1):
        ef = exp_seq[i - 1]["fold"]
        row_prev = dp[i - 1]
        row_cur = dp[i]
        bt_cur = bt[i]
        for j in range(1, n_a + 1):
            s_diag = row_prev[j - 1] + _token_sim(ef, flat[j - 1]["fold"])
            s_up = row_prev[j] + gap_e
            s_left = row_cur[j - 1] + gap_a
            if s_diag >= s_up and s_diag >= s_left:
                row_cur[j] = s_diag
                bt_cur[j] = 0
            elif s_up >= s_left:
                row_cur[j] = s_up
                bt_cur[j] = 1
            else:
                row_cur[j] = s_left
                bt_cur[j] = 2

    exp_to_act: dict[int, int] = {}
    i, j = n_e, n_a
    while i > 0 or j > 0:
        move = bt[i][j]
        if move == 0:
            exp_to_act[i - 1] = j - 1
            i -= 1
            j -= 1
        elif move == 1:
            i -= 1
        else:
            j -= 1

    # Nội suy tuyến tính thời gian cho bất kỳ token nào Whisper bỏ sót, bám theo lân cận đã khớp
    matched_times: list[tuple[float, float] | None] = [None] * n_e
    for idx, act_idx in exp_to_act.items():
        w = flat[act_idx]
        matched_times[idx] = (w["start"], w["end"])

    for idx in range(n_e):
        if matched_times[idx] is not None:
            continue
        prev_idx = next((k for k in range(idx - 1, -1, -1) if matched_times[k] is not None), None)
        next_idx = next((k for k in range(idx + 1, n_e) if matched_times[k] is not None), None)
        if prev_idx is not None and next_idx is not None:
            t0 = matched_times[prev_idx][1]
            t1 = matched_times[next_idx][0]
            frac = (idx - prev_idx) / (next_idx - prev_idx)
            est = t0 + max(0.0, t1 - t0) * frac
            matched_times[idx] = (est, est + 0.14)
        elif prev_idx is not None:
            t0 = matched_times[prev_idx][1]
            matched_times[idx] = (t0, t0 + 0.14)
        elif next_idx is not None:
            t1 = matched_times[next_idx][0]
            matched_times[idx] = (max(0.0, t1 - 0.16), t1)
        else:
            matched_times[idx] = (0.0, 0.2)

    # Nhóm lại theo từng scene
    scene_ranges: list[tuple[int, int]] = []
    cur = 0
    for scene in SCENES:
        cnt = len(_split_spoken_tokens(scene["spokenText"]))
        scene_ranges.append((cur, cur + cnt))
        cur += cnt

    sentence_records: list[dict[str, Any]] = []
    for scene, (r0, r1) in zip(SCENES, scene_ranges):
        scene_exp = [(idx, exp_seq[idx], matched_times[idx], exp_to_act.get(idx)) for idx in range(r0, r1)]
        s_start = max(0.0, scene_exp[0][2][0] - lead_cut)
        s_end = min(speech_dur, max(s_start + 0.1, scene_exp[-1][2][1] - lead_cut))

        aligned_words: list[dict[str, Any]] = []
        local_pos = 0
        for disp_tok, anchor_norm in scene["displayAnchors"]:
            anchor_fold = _fold_ascii(anchor_norm)
            matched_pos = None
            for k in range(local_pos, len(scene_exp)):
                ef = scene_exp[k][1]["fold"]
                if ef == anchor_fold or (anchor_fold and ef.startswith(anchor_fold)):
                    matched_pos = k
                    break
            if matched_pos is None:
                matched_pos = min(local_pos, len(scene_exp) - 1)

            _, exp_item, t_pair, act_idx = scene_exp[matched_pos]
            ws = max(0.0, t_pair[0] - lead_cut)
            we = min(speech_dur, max(ws + 0.04, t_pair[1] - lead_cut))
            spoken_word = flat[act_idx]["word"] if act_idx is not None else exp_item["tok"]
            local_pos = matched_pos + 1

            aligned_words.append(
                {
                    "spoken": spoken_word,
                    "display": disp_tok,
                    "start": round(ws, 4),
                    "end": round(we, 4),
                }
            )

        sentence_records.append(
            {
                "id": scene["id"],
                "scene": scene["scene"],
                "display": scene["displayText"],
                "speech": scene["spokenText"],
                "start": round(s_start, 4),
                "end": round(s_end, 4),
                "words": aligned_words,
            }
        )

    return sentence_records


def synthesize_zero_cost_strict(full_spoken: str, out_raw_wav: Path, preferred: str, strict: bool):
    load_env_files()
    candidates = get_zero_cost_providers()
    pref = (preferred or "auto").strip().lower()
    if pref != "auto":
        candidates = [p for p in candidates if p.name == pref]
        if not candidates:
            raise RuntimeError(
                f"Provider '{preferred}' bị từ chối: pipeline v7 chỉ cho phép 'gemini' hoặc 'vietvoice' (0đ)."
            )

    errors: list[str] = []
    for prov in candidates:
        if not prov.is_configured():
            reason = (
                "Chưa cấu hình GEMINI_API_KEY/GOOGLE_API_KEY"
                if prov.name == "gemini"
                else "Chưa cài gói Python local 'vietvoicetts'"
            )
            errors.append(f"{prov.name}: {reason}")
            continue

        try:
            print(f"[v7 Zero-Cost TTS] trying provider={prov.name} ...", flush=True)
            words = prov.synthesize_with_word_timestamps(
                full_spoken, out_raw_wav, whisper_model="small"
            )
            if not words:
                raise RuntimeError(f"Provider '{prov.name}' không trả về word timestamps từ faster-whisper.")
            return prov, words
        except Exception as exc:
            msg = f"{prov.name}: {exc}"
            errors.append(msg)
            print(f"[v7 TTS ERROR] {msg}", file=sys.stderr, flush=True)
            if strict and pref != "auto":
                break

    detail = " | ".join(errors) if errors else "Không có provider nào được cấu hình."
    raise RuntimeError(
        f"[STRICT 0đ TTS FAILED] Cả Gemini TTS và VietVoice-TTS đều không thể tổng hợp giọng đọc (KHÔNG fallback Edge-TTS). Chi tiết: {detail}"
    )


def build_single_pass_voice(
    ffmpeg: str,
    ffprobe: str,
    out_dir: Path,
    reels_v7_dir: Path,
    preferred: str,
    strict: bool,
    from_raw: Path | None = None,
) -> dict[str, Any]:
    from tts_providers import transcribe_words_faster_whisper

    full_spoken = " ".join(s["spokenText"] for s in SCENES)
    voice_out = reels_v7_dir / "voice.mp3"
    voice_alias = out_dir / "giong-ban-b-v7.mp3"
    raw_saved_wav = reels_v7_dir / "voice-raw.wav"
    timings_v7 = reels_v7_dir / "timings.json"
    timings_root = out_dir / "moc-thoi-gian-v7.json"

    with tempfile.TemporaryDirectory(prefix="v7_zero_tts_") as tmp:
        tmp_dir = Path(tmp)
        raw_audio = tmp_dir / "single_pass_raw.wav"
        raw_wav = tmp_dir / "single_pass_44k.wav"
        trimmed_wav = tmp_dir / "single_pass_trimmed.wav"

        if from_raw and from_raw.exists():
            shutil.copy2(from_raw, raw_audio)
            raw_words = transcribe_words_faster_whisper(raw_audio, language="vi", model_size="small")
            provider_name = "gemini"
            voice_name = os.environ.get("GEMINI_TTS_VOICE", "Aoede")
            model_name = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
        else:
            provider, raw_words = synthesize_zero_cost_strict(full_spoken, raw_audio, preferred, strict)
            shutil.copy2(raw_audio, raw_saved_wav)
            provider_name = provider.name
            if provider.name == "vietvoice":
                voice_name = f"{provider.gender}/{provider.area}/{provider.group}/{provider.emotion}"
                model_name = "vietvoicetts-onnx"
            else:
                voice_name = getattr(provider, "voice_name", "")
                model_name = getattr(provider, "model", "")

        subprocess.run(
            [ffmpeg, "-y", "-i", str(raw_audio), "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", str(raw_wav)],
            capture_output=True,
            check=True,
        )
        orig_dur = probe_duration_sec(ffprobe, raw_wav)

        lead_cut = max(0.0, float(raw_words[0]["start"]) - 0.025)
        last_word_end = float(raw_words[-1]["end"])
        speech_end = min(orig_dur, last_word_end + 0.14)
        speech_dur = max(1.0, speech_end - lead_cut)

        sentence_records = map_single_pass_words_to_scenes(raw_words, lead_cut, speech_dur)

        # Kết thúc vừa đủ giữ CTA 1.8s-2.2s sau khi nói xong (không thừa khoảng trắng dài)
        s8_end = sentence_records[-1]["end"]
        min_total_dur = max(speech_dur + 1.15, s8_end + 1.40)
        tail_pad = max(0.35, min_total_dur - speech_dur)

        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(raw_wav),
                "-af",
                (
                    f"atrim=start={lead_cut:.4f}:duration={speech_dur:.4f},"
                    "asetpts=PTS-STARTPTS,"
                    "afade=t=in:st=0:d=0.015,"
                    f"afade=t=out:st={max(0.0, speech_dur - 0.04):.4f}:d=0.04,"
                    f"apad=pad_dur={tail_pad:.4f}"
                ),
                "-ar",
                "44100",
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                str(trimmed_wav),
            ],
            capture_output=True,
            check=True,
        )
        warm_master_voice(ffmpeg, trimmed_wav, voice_out)
        shutil.copy2(voice_out, voice_alias)

    total_dur = probe_duration_sec(ffprobe, voice_out)
    data = {
        "version": "v7",
        "provider": provider_name,
        "model": model_name,
        "voice": voice_name,
        "rate": "natural",
        "mode": "single-pass",
        "duration": round(total_dur, 4),
        "sentences": sentence_records,
    }
    json_txt = json.dumps(data, ensure_ascii=False, indent=2)
    timings_v7.write_text(json_txt, encoding="utf-8")
    timings_root.write_text(json_txt, encoding="utf-8")
    return data


def _shift_sentences_with_pauses(
    orig_sentences: list[dict[str, Any]],
    pauses: list[tuple[float, float]],
    new_total_dur: float,
) -> list[dict[str, Any]]:
    """Dịch toàn bộ mốc câu/từ theo danh sách điểm chèn (cut_orig_sec, pause_sec) đã sắp tăng dần."""

    def map_time(t: float) -> float:
        delta = 0.0
        for cut_t, p_dur in pauses:
            if t >= cut_t - 1e-6:
                delta += p_dur
        return round(min(new_total_dur, max(0.0, t + delta)), 4)

    shifted: list[dict[str, Any]] = []
    for s in orig_sentences:
        shifted_words = [
            {
                "spoken": w["spoken"],
                "display": w["display"],
                "start": map_time(float(w["start"])),
                "end": map_time(float(w["end"])),
            }
            for w in s["words"]
        ]
        shifted.append(
            {
                "id": s["id"],
                "scene": s["scene"],
                "display": s["display"],
                "speech": s["speech"],
                "start": map_time(float(s["start"])),
                "end": map_time(float(s["end"])),
                "words": shifted_words,
            }
        )
    return shifted


def extend_existing_v7_voice_with_breaths(
    ffmpeg: str,
    ffprobe: str,
    out_dir: Path,
    reels_v7_dir: Path,
    breath1_sec: float = 3.9,
    rsvp_tail_sec: float = 2.3,
    breath2_sec: float = 3.4,
) -> dict[str, Any]:
    """Tái sử dụng voice v7 đã render, chèn khoảng thở nhạc nền (KHÔNG gọi lại TTS API)."""
    voice_out = reels_v7_dir / "voice.mp3"
    voice_backup = reels_v7_dir / "voice-v7-base.mp3"
    timings_out = reels_v7_dir / "timings.json"
    timings_backup = reels_v7_dir / "timings-v7-base.json"

    if not voice_backup.exists():
        if not voice_out.exists():
            raise FileNotFoundError(f"Chưa có file voice gốc tại {voice_out}")
        shutil.copy2(voice_out, voice_backup)
    if not timings_backup.exists():
        if not timings_out.exists():
            raise FileNotFoundError(f"Chưa có timings gốc tại {timings_out}")
        shutil.copy2(timings_out, timings_backup)

    base_timings = json.loads(timings_backup.read_text(encoding="utf-8"))
    orig_dur = probe_duration_sec(ffprobe, voice_backup)

    s3 = next(s for s in base_timings["sentences"] if s["id"] == "s3_invite")
    s4 = next(s for s in base_timings["sentences"] if s["id"] == "s4_tap_rsvp")
    s5 = next(s for s in base_timings["sentences"] if s["id"] == "s5_stats_who")
    s6 = next(s for s in base_timings["sentences"] if s["id"] == "s6_stats_diet")
    s7 = next(s for s in base_timings["sentences"] if s["id"] == "s7_cta_benefit")

    cut1 = round(float(s3["end"]), 3)                              # Sau "Cứ gửi thiệp Inviwedd"
    cut2 = round(0.5 * (float(s4["end"]) + float(s5["start"])), 3) # Sau "xác nhận liền" trước Dashboard
    cut3 = round(0.5 * (float(s6["end"]) + float(s7["start"])), 3) # Sau "suất chay" trong Dashboard

    pauses = [(cut1, breath1_sec), (cut2, rsvp_tail_sec), (cut3, breath2_sec)]

    # Tách làm 4 đoạn mượt với afade ngắn rồi ghép xen kẽ khoảng lặng anullsrc 44.1kHz
    filter_complex = (
        f"[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=mono,asplit=4[a0][a1][a2][a3];"
        f"[a0]atrim=start=0:end={cut1:.4f},asetpts=PTS-STARTPTS,afade=t=out:st={max(0.0, cut1 - 0.02):.4f}:d=0.02[seg0];"
        f"anullsrc=r=44100:cl=mono,atrim=duration={breath1_sec:.4f}[sil1];"
        f"[a1]atrim=start={cut1:.4f}:end={cut2:.4f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.015,afade=t=out:st={max(0.0, cut2 - cut1 - 0.02):.4f}:d=0.02[seg1];"
        f"anullsrc=r=44100:cl=mono,atrim=duration={rsvp_tail_sec:.4f}[sil2];"
        f"[a2]atrim=start={cut2:.4f}:end={cut3:.4f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.015,afade=t=out:st={max(0.0, cut3 - cut2 - 0.02):.4f}:d=0.02[seg2];"
        f"anullsrc=r=44100:cl=mono,atrim=duration={breath2_sec:.4f}[sil3];"
        f"[a3]atrim=start={cut3:.4f}:end={orig_dur:.4f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.015[seg3];"
        f"[seg0][sil1][seg1][sil2][seg2][sil3][seg3]concat=n=7:v=0:a=1[vout]"
    )

    with tempfile.TemporaryDirectory(prefix="v7_breath_") as tmp:
        tmp_mp3 = Path(tmp) / "voice-extended.mp3"
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(voice_backup),
                "-filter_complex",
                filter_complex,
                "-map",
                "[vout]",
                "-ar",
                "44100",
                "-ac",
                "1",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(tmp_mp3),
            ],
            capture_output=True,
            check=True,
        )
        shutil.copy2(tmp_mp3, voice_out)
        shutil.copy2(tmp_mp3, out_dir / "giong-ban-b-v7.mp3")

    total_dur = probe_duration_sec(ffprobe, voice_out)
    shifted_sentences = _shift_sentences_with_pauses(base_timings["sentences"], pauses, total_dur)

    data = {
        **base_timings,
        "version": "v7",
        "mode": "single-pass-reused-with-breaths",
        "duration": round(total_dur, 4),
        "breathPauses": [
            {"label": "breath1_card_open", "origCutSec": cut1, "pauseSec": breath1_sec},
            {"label": "rsvp_tail_to_dashboard", "origCutSec": cut2, "pauseSec": rsvp_tail_sec},
            {"label": "breath2_dashboard_filter", "origCutSec": cut3, "pauseSec": breath2_sec},
        ],
        "sentences": shifted_sentences,
    }
    json_txt = json.dumps(data, ensure_ascii=False, indent=2)
    timings_out.write_text(json_txt, encoding="utf-8")
    (out_dir / "moc-thoi-gian-v7.json").write_text(json_txt, encoding="utf-8")
    (out_dir / "moc-thoi-gian.json").write_text(json_txt, encoding="utf-8")
    return data


def main() -> None:
    parser = argparse.ArgumentParser(description="Inviwedd v7 0đ Single-Pass Voiceover (Gemini 2.5 TTS -> VietVoice-TTS)")
    parser.add_argument("--provider", default=os.environ.get("TTS_PROVIDER", "auto"), help="auto | gemini | vietvoice")
    parser.add_argument("--strict", action="store_true", help="Dừng ngay với lỗi rõ ràng nếu provider 0đ thất bại (không fallback Edge-TTS)")
    parser.add_argument("--from-raw", type=Path, default=None, help="Tái căn chỉnh từ file voice-raw.wav sẵn có không cần gọi lại API")
    parser.add_argument("--reuse-breath", action="store_true", help="Tái sử dụng voice.mp3 v7 sẵn có, chèn khoảng thở BGM lên ~33s")
    args = parser.parse_args()

    out_dir = Path("output")
    out_dir.mkdir(parents=True, exist_ok=True)
    reels_v7_dir = out_dir / "reels" / "chot-mam-tiec-v7"
    reels_v7_dir.mkdir(parents=True, exist_ok=True)

    (out_dir / "loi-doc-v7.txt").write_text("\n".join(s["spokenText"] for s in SCENES) + "\n", encoding="utf-8")

    ffmpeg = resolve_bin("ffmpeg")
    ffprobe = resolve_bin("ffprobe")

    if args.reuse_breath:
        voice_data = extend_existing_v7_voice_with_breaths(ffmpeg, ffprobe, out_dir, reels_v7_dir)
    else:
        voice_data = build_single_pass_voice(
            ffmpeg=ffmpeg,
            ffprobe=ffprobe,
            out_dir=out_dir,
            reels_v7_dir=reels_v7_dir,
            preferred=args.provider,
            strict=args.strict,
            from_raw=args.from_raw,
        )

    print(
        f"VOICE_V7_OK provider={voice_data['provider']} model={voice_data['model']} "
        f"voice={voice_data['voice']} duration={voice_data['duration']}"
    )
    for s in voice_data["sentences"]:
        print(f"  [{s['start']:5.2f} -> {s['end']:5.2f}] {s['speech']}")
        print("    words:", " | ".join(f"{w['display']}@{w['start']:.2f}" for w in s["words"]))


if __name__ == "__main__":
    main()
