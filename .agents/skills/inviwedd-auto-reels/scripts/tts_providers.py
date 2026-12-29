from __future__ import annotations

import asyncio
import base64
import hashlib
import importlib.util
import inspect
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import warnings
import wave
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any

import edge_tts

DEFAULT_ELEVENLABS_ENGLISH_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"

DEFAULT_GEMINI_STYLE = (
    "Hãy đọc đoạn sau bằng giọng nữ trẻ miền Nam, nhẹ nhàng, ấm áp, gần gũi như đang tâm sự với bạn bè; "
    "đọc liền mạch cả câu có hơi thở tự nhiên, không ngắt rời từng chữ, không đọc kiểu quảng cáo:"
)

PHONETIC_RULES: list[tuple[str, str]] = [
    (r"\binviwedd\.date\b", "In-vai-uét chấm đết"),
    (r"\binviwedd\b", "In-vai-uét"),
    (r"\bboarding\s+pass\b", "Bo-đing pát"),
    (r"\bfacebook\s+reels\b", "Phây-búc Riu"),
]


def load_env_files(root_dir: Path | None = None) -> None:
    """Đọc .env và .env.local vào os.environ nếu chưa có trong shell hiện tại."""
    base = root_dir or Path.cwd()
    for name in (".env", ".env.local"):
        env_path = base / name
        if not env_path.exists():
            continue
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


def apply_speech_phonetics(text: str) -> str:
    """Bộ lọc phiên âm tự động cho thương hiệu và từ tiếng Anh (chỉ dùng cho preset cũ)."""
    out = text.strip()
    for pattern, repl in PHONETIC_RULES:
        out = re.sub(pattern, repl, out, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", out).strip()


def _parse_float_env(name: str, default: float) -> float:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


def _parse_bool_env(name: str, default: bool) -> bool:
    raw = os.environ.get(name, "").strip().lower()
    if not raw:
        return default
    return raw in ("1", "true", "yes", "on")


def alignment_chars_to_words(alignment: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Gom alignment ký tự của ElevenLabs thành danh sách word-level timestamps {word, start, end}."""
    if not alignment:
        return []
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    n = min(len(chars), len(starts), len(ends))
    words: list[dict[str, Any]] = []

    buf_chars: list[str] = []
    word_start: float | None = None
    word_end: float | None = None

    def flush() -> None:
        nonlocal buf_chars, word_start, word_end
        token = "".join(buf_chars).strip()
        if token and word_start is not None and word_end is not None:
            words.append(
                {
                    "word": token,
                    "start": round(float(word_start), 4),
                    "end": round(max(float(word_end), float(word_start) + 0.02), 4),
                }
            )
        buf_chars = []
        word_start = None
        word_end = None

    for i in range(n):
        ch = str(chars[i])
        if ch.isspace():
            flush()
            continue
        if word_start is None:
            word_start = float(starts[i])
        word_end = float(ends[i])
        buf_chars.append(ch)
    flush()
    return words


def _resolve_ffmpeg_for_audio() -> str | None:
    env_bin = os.environ.get("FFMPEG_PATH", "").strip()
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
    return None


def _load_audio_16k_float32(audio_path: Path):
    """Đọc audio về mảng numpy float32 mono 16kHz bằng wave/numpy hoặc ffmpeg (không cần soundfile/av)."""
    import numpy as np

    if audio_path.suffix.lower() == ".wav":
        with wave.open(str(audio_path), "rb") as wf:
            n_channels = wf.getnchannels()
            sampwidth = wf.getsampwidth()
            sr = wf.getframerate()
            raw = wf.readframes(wf.getnframes())
        if sampwidth == 2:
            data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        elif sampwidth == 4:
            data = np.frombuffer(raw, dtype=np.int32).astype(np.float32) / 2147483648.0
        else:
            raise RuntimeError(f"Không hỗ trợ WAV sampwidth={sampwidth}")
        if n_channels > 1:
            data = data.reshape(-1, n_channels).mean(axis=1)
        if sr != 16000 and len(data) > 0:
            new_len = int(round(len(data) * 16000.0 / float(sr)))
            x_old = np.linspace(0.0, 1.0, len(data), endpoint=False)
            x_new = np.linspace(0.0, 1.0, new_len, endpoint=False)
            data = np.interp(x_new, x_old, data).astype(np.float32)
        return data

    ffmpeg = _resolve_ffmpeg_for_audio()
    if not ffmpeg:
        raise RuntimeError(f"Không tìm thấy ffmpeg để đọc file {audio_path.name} cho faster-whisper.")
    res = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            str(audio_path),
            "-ar",
            "16000",
            "-ac",
            "1",
            "-f",
            "f32le",
            "pipe:1",
        ],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(res.stdout, dtype=np.float32).copy()


def transcribe_words_faster_whisper(
    audio_path: Path, language: str = "vi", model_size: str | None = None
) -> list[dict[str, Any]]:
    """Trích word-level timestamps bằng faster-whisper cho các provider không trả alignment trực tiếp."""
    hf_cache = Path("output/.cache/huggingface").resolve()
    hf_cache.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("HF_HOME", str(hf_cache))
    os.environ.setdefault("HF_HUB_CACHE", str(hf_cache / "hub"))

    from faster_whisper import WhisperModel

    resolved_model = (
        (model_size or "").strip()
        or os.environ.get("WHISPER_MODEL_SIZE", "small").strip()
        or "small"
    )
    model = WhisperModel(resolved_model, device="cpu", compute_type="int8", download_root=str(hf_cache))
    audio_16k = _load_audio_16k_float32(audio_path)
    segments, _ = model.transcribe(audio_16k, language=language, word_timestamps=True)
    words: list[dict[str, Any]] = []
    for seg in segments:
        for w in seg.words or []:
            tok = str(w.word).strip()
            if not tok:
                continue
            words.append(
                {
                    "word": tok,
                    "start": round(float(w.start), 4),
                    "end": round(max(float(w.end), float(w.start) + 0.02), 4),
                }
            )
    return words


class TtsProvider(ABC):
    """Giao diện plugin TTS chuẩn Strategy Pattern."""

    name: str

    @abstractmethod
    def is_configured(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        raise NotImplementedError

    def synthesize_with_word_timestamps(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        """Single-pass TTS trả về danh sách word-level timestamps [{word, start, end}]."""
        self.synthesize(text, out_audio, **kwargs)
        return []


class GeminiTtsProvider(TtsProvider):
    """Google Gen AI v1beta TTS (`gemini-2.5-flash-preview-tts`), chỉ đạo sắc thái trực tiếp trong prompt."""

    name = "gemini"

    def __init__(self) -> None:
        self.api_key = (
            os.environ.get("GEMINI_API_KEY", "").strip()
            or os.environ.get("GOOGLE_API_KEY", "").strip()
        )
        self.model = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts").strip()
        self.voice_name = os.environ.get("GEMINI_TTS_VOICE", "Aoede").strip()
        self.style = os.environ.get("GEMINI_TTS_STYLE", DEFAULT_GEMINI_STYLE).strip()

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _write_audio_from_inline(self, raw_bytes: bytes, mime_type: str, out_audio: Path) -> Path:
        out_audio.parent.mkdir(parents=True, exist_ok=True)
        mime_lower = (mime_type or "").lower()
        if "pcm" in mime_lower or "l16" in mime_lower:
            # Mặc định Gemini TTS PCM là 24kHz 16-bit mono signed little-endian
            rate_match = re.search(r"rate=(\d+)", mime_lower)
            sr = int(rate_match.group(1)) if rate_match else 24000
            wav_path = out_audio.with_suffix(".wav")
            with wave.open(str(wav_path), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes(raw_bytes)
            if out_audio.suffix.lower() != ".wav":
                ffmpeg = _resolve_ffmpeg_for_audio()
                if ffmpeg:
                    subprocess.run(
                        [ffmpeg, "-y", "-i", str(wav_path), "-ar", "44100", "-ac", "1", str(out_audio)],
                        capture_output=True,
                        check=True,
                    )
                else:
                    shutil.copy2(wav_path, out_audio)
            return wav_path
        out_audio.write_bytes(raw_bytes)
        return out_audio

    def synthesize_with_word_timestamps(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        model = str(kwargs.get("model") or self.model).strip()
        voice_name = str(kwargs.get("voice_name") or self.voice_name).strip()
        style_prompt = str(kwargs.get("style") or self.style).strip()
        whisper_model = str(kwargs.get("whisper_model") or "small").strip()

        prompt_text = f"{style_prompt}\n\n{text.strip()}" if style_prompt else text.strip()

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            f"?key={self.api_key}"
        )
        # Chuẩn Gemini 2.5 TTS v1beta: không dùng speech_metadata, đưa chỉ đạo sắc thái vào đầu text
        payload = json.dumps(
            {
                "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
                "generationConfig": {
                    "responseModalities": ["AUDIO"],
                    "speechConfig": {
                        "voiceConfig": {
                            "prebuiltVoiceConfig": {"voiceName": voice_name}
                        }
                    },
                },
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            url,
            data=payload,
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"Gemini TTS API lỗi {exc.code} (model={model}): {detail}") from exc

        inline_data = None
        for cand in body.get("candidates") or []:
            parts = (cand.get("content") or {}).get("parts") or []
            for p in parts:
                if p.get("inlineData", {}).get("data"):
                    inline_data = p["inlineData"]
                    break
            if inline_data:
                break

        if not inline_data:
            raise RuntimeError(f"Gemini TTS không trả về dữ liệu audio: {json.dumps(body)[:400]}")

        raw_bytes = base64.b64decode(inline_data["data"])
        mime_type = str(inline_data.get("mimeType") or "audio/L16;rate=24000")
        audio_for_whisper = self._write_audio_from_inline(raw_bytes, mime_type, out_audio)
        return transcribe_words_faster_whisper(audio_for_whisper, language="vi", model_size=whisper_model)

    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        self.synthesize_with_word_timestamps(text, out_audio, **kwargs)


class VietVoiceTtsProvider(TtsProvider):
    """VietVoice-TTS (ONNX Runtime CPU/GPU, giấy phép MIT) + faster-whisper word timestamps."""

    name = "vietvoice"

    def __init__(self) -> None:
        self.gender = os.environ.get("VIETVOICE_GENDER", "female").strip() or "female"
        self.area = os.environ.get("VIETVOICE_AREA", "southern").strip() or "southern"
        self.group = os.environ.get("VIETVOICE_GROUP", "story").strip() or "story"
        self.emotion = os.environ.get("VIETVOICE_EMOTION", "neutral").strip() or "neutral"

    def is_configured(self) -> bool:
        return importlib.util.find_spec("vietvoicetts") is not None

    def synthesize_with_word_timestamps(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        from vietvoicetts import ModelConfig, synthesize as vv_synthesize

        out_audio.parent.mkdir(parents=True, exist_ok=True)
        wav_path = out_audio if out_audio.suffix.lower() == ".wav" else out_audio.with_suffix(".wav")
        vv_cache = Path("output/.cache/vietvoicetts").resolve()
        vv_cache.mkdir(parents=True, exist_ok=True)
        nfe_step = int(os.environ.get("VIETVOICE_NFE_STEP", "32") or "32")

        opt_map = {
            "gender": str(kwargs.get("gender") or self.gender),
            "area": str(kwargs.get("area") or self.area),
            "group": str(kwargs.get("group") or self.group),
            "emotion": str(kwargs.get("emotion") or self.emotion),
        }
        cache_key = hashlib.sha256(
            json.dumps({"text": text, "nfe": nfe_step, **opt_map}, ensure_ascii=False, sort_keys=True).encode("utf-8")
        ).hexdigest()[:12]
        cached_wav = vv_cache / f"synth_{cache_key}.wav"

        if cached_wav.exists() and cached_wav.stat().st_size > 1000:
            print(f"[VietVoice-TTS cache] reusing {cached_wav.name}", flush=True)
            shutil.copy2(cached_wav, wav_path)
        else:
            sig = inspect.signature(vv_synthesize)
            call_kwargs: dict[str, Any] = {
                "text": text,
                "output_path": str(cached_wav),
            }
            if "config" in sig.parameters:
                call_kwargs["config"] = ModelConfig(model_cache_dir=str(vv_cache), nfe_step=nfe_step)
            for k, v in opt_map.items():
                if k in sig.parameters and v:
                    call_kwargs[k] = v

            print(
                f"[VietVoice-TTS] gender={opt_map['gender']} area={opt_map['area']} "
                f"group={opt_map['group']} emotion={opt_map['emotion']} nfe_step={nfe_step}",
                flush=True,
            )
            vv_synthesize(**call_kwargs)
            if not cached_wav.exists():
                raise RuntimeError(f"VietVoice-TTS không tạo được file đầu ra: {cached_wav}")
            shutil.copy2(cached_wav, wav_path)

        if wav_path != out_audio:
            out_audio.write_bytes(wav_path.read_bytes())

        whisper_model = str(kwargs.get("whisper_model") or "small").strip()
        return transcribe_words_faster_whisper(wav_path, language="vi", model_size=whisper_model)

    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        self.synthesize_with_word_timestamps(text, out_audio, **kwargs)


class ElevenLabsTtsProvider(TtsProvider):
    name = "elevenlabs"

    def __init__(self) -> None:
        self.api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
        self.voice_id = os.environ.get("ELEVENLABS_VOICE_ID", DEFAULT_ELEVENLABS_ENGLISH_VOICE_ID).strip()
        self.model_id = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2").strip()
        self.voice_settings: dict[str, Any] = {
            "stability": _parse_float_env("ELEVENLABS_STABILITY", 0.40),
            "similarity_boost": _parse_float_env("ELEVENLABS_SIMILARITY_BOOST", 0.78),
            "style": _parse_float_env("ELEVENLABS_STYLE", 0.25),
            "use_speaker_boost": _parse_bool_env("ELEVENLABS_SPEAKER_BOOST", True),
        }

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _warn_if_default_voice(self, voice_id: str) -> None:
        if voice_id == DEFAULT_ELEVENLABS_ENGLISH_VOICE_ID:
            msg = (
                f"[CẢNH BÁO ElevenLabs] ELEVENLABS_VOICE_ID đang là giọng tiếng Anh mặc định "
                f"({DEFAULT_ELEVENLABS_ENGLISH_VOICE_ID} - Rachel). Hãy đổi sang giọng nữ tiếng Việt "
                f"trong .env.local để phát âm tự nhiên."
            )
            warnings.warn(msg, UserWarning, stacklevel=2)
            print(msg, file=sys.stderr, flush=True)

    def _resolve_voice_settings(self, override: Any) -> dict[str, Any]:
        settings = dict(self.voice_settings)
        if isinstance(override, dict):
            for k in ("stability", "similarity_boost", "style", "use_speaker_boost"):
                if k in override and override[k] is not None:
                    settings[k] = override[k]
        return settings

    def synthesize_with_word_timestamps(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        voice_id = str(kwargs.get("voice_id") or self.voice_id).strip()
        model_id = str(kwargs.get("model_id") or self.model_id).strip()
        self._warn_if_default_voice(voice_id)

        voice_settings = self._resolve_voice_settings(kwargs.get("voice_settings"))
        url = (
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
            f"/with-timestamps?output_format=mp3_44100_128"
        )
        payload = json.dumps(
            {
                "text": text,
                "model_id": model_id,
                "voice_settings": voice_settings,
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            method="POST",
            headers={
                "xi-api-key": self.api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"ElevenLabs with-timestamps API lỗi {exc.code}: {detail}") from exc

        audio_b64 = body.get("audio_base64")
        if not audio_b64:
            raise RuntimeError(f"ElevenLabs không trả về audio_base64: {list(body.keys())}")

        out_audio.parent.mkdir(parents=True, exist_ok=True)
        out_audio.write_bytes(base64.b64decode(audio_b64))

        alignment = body.get("alignment") or body.get("normalized_alignment")
        return alignment_chars_to_words(alignment)

    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        self.synthesize_with_word_timestamps(text, out_audio, **kwargs)


class VbeeTtsProvider(TtsProvider):
    name = "vbee"

    def __init__(self) -> None:
        self.api_key = os.environ.get("VBEE_API_KEY", "").strip()
        self.app_id = os.environ.get("VBEE_APP_ID", "").strip()
        self.voice_code = os.environ.get("VBEE_VOICE_CODE", "hn_female_ngochuyen_full_48k-fhg").strip()
        self.speed_rate = os.environ.get("VBEE_SPEED_RATE", "1.05").strip()

    def is_configured(self) -> bool:
        return bool(self.api_key and self.app_id)

    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        voice_code = str(kwargs.get("vbee_voice") or self.voice_code)
        payload = json.dumps(
            {
                "app_id": self.app_id,
                "voice_code": voice_code,
                "audio_type": "mp3",
                "bitrate": 128,
                "speed_rate": float(self.speed_rate or "1.05"),
                "input_text": text,
                "callback_url": "",
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            "https://vbee.vn/api/v1/tts",
            data=payload,
            method="POST",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        result = data.get("result") or {}
        request_id = result.get("request_id")
        audio_link = result.get("audio_link")

        if not audio_link and request_id:
            poll_url = f"https://vbee.vn/api/v1/tts/{request_id}"
            for _ in range(30):
                time.sleep(0.8)
                poll_req = urllib.request.Request(
                    poll_url,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                )
                with urllib.request.urlopen(poll_req, timeout=20) as p_resp:
                    p_data = json.loads(p_resp.read().decode("utf-8"))
                p_res = p_data.get("result") or {}
                if p_res.get("status") == "SUCCESS" and p_res.get("audio_link"):
                    audio_link = p_res["audio_link"]
                    break
                if p_res.get("status") == "FAILURE":
                    raise RuntimeError(f"Vbee TTS xử lý thất bại: {p_data}")

        if not audio_link:
            raise RuntimeError(f"Vbee TTS không trả về audio_link: {data}")

        out_audio.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(audio_link, timeout=45) as dl_resp:
            out_audio.write_bytes(dl_resp.read())


class EdgeTtsProvider(TtsProvider):
    """Chỉ giữ lại để tương thích ngược với các preset cũ; không dùng cho bản render final v6."""

    name = "edge"

    def __init__(self) -> None:
        self.voice = os.environ.get("EDGE_TTS_VOICE", "vi-VN-HoaiMyNeural").strip()
        self.rate = os.environ.get("EDGE_TTS_RATE", "+0%").strip()

    def is_configured(self) -> bool:
        return True

    async def _synth_async(
        self,
        text: str,
        out_audio: Path,
        voice: str,
        rate: str,
        boundary: str = "SentenceBoundary",
    ) -> list[dict[str, Any]]:
        comm = edge_tts.Communicate(text=text.strip(), voice=voice, rate=rate, boundary=boundary)
        audio_chunks: list[bytes] = []
        boundaries: list[dict[str, Any]] = []

        async def _consume() -> None:
            async for chunk in comm.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    audio_chunks.append(chunk["data"])
                elif ctype == "WordBoundary" and boundary == "WordBoundary":
                    offset_sec = float(chunk.get("offset", 0)) / 10_000_000.0
                    dur_sec = float(chunk.get("duration", 0)) / 10_000_000.0
                    boundaries.append(
                        {
                            "word": str(chunk.get("text", "")),
                            "start": round(offset_sec, 4),
                            "end": round(offset_sec + max(dur_sec, 0.02), 4),
                        }
                    )
                elif ctype == "SentenceBoundary" and boundary == "SentenceBoundary":
                    offset_sec = float(chunk.get("offset", 0)) / 10_000_000.0
                    dur_sec = float(chunk.get("duration", 0)) / 10_000_000.0
                    boundaries.append(
                        {
                            "text": str(chunk.get("text", "")),
                            "start": round(offset_sec, 4),
                            "end": round(offset_sec + dur_sec, 4),
                        }
                    )

        await asyncio.wait_for(_consume(), timeout=35.0)
        if not audio_chunks:
            raise RuntimeError("Edge-TTS không trả về dữ liệu âm thanh.")
        out_audio.parent.mkdir(parents=True, exist_ok=True)
        out_audio.write_bytes(b"".join(audio_chunks))
        return boundaries

    def synthesize(self, text: str, out_audio: Path, **kwargs: Any) -> None:
        self.synthesize_with_boundaries(text, out_audio, **kwargs)

    def synthesize_with_boundaries(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        voice = str(kwargs.get("voice") or self.voice)
        rate = str(kwargs.get("rate") or "+5%")
        last_err: Exception | None = None
        for attempt in range(4):
            try:
                return asyncio.run(self._synth_async(text, out_audio, voice, rate, boundary="SentenceBoundary"))
            except Exception as exc:
                last_err = exc
                time.sleep(0.8 * (attempt + 1))
        raise RuntimeError(f"Edge-TTS lỗi sau 4 lần thử: {last_err}") from last_err

    def synthesize_with_word_timestamps(
        self, text: str, out_audio: Path, **kwargs: Any
    ) -> list[dict[str, Any]]:
        voice = str(kwargs.get("voice") or self.voice)
        rate = str(kwargs.get("rate") or self.rate or "+0%")
        last_err: Exception | None = None
        for attempt in range(6):
            try:
                return asyncio.run(self._synth_async(text, out_audio, voice, rate, boundary="WordBoundary"))
            except Exception as exc:
                last_err = exc
                time.sleep(1.0 * (attempt + 1))
        raise RuntimeError(f"Edge-TTS single-pass lỗi sau 6 lần thử: {last_err}") from last_err


def select_tts_provider(
    preferred: str = "auto", allow_edge: bool = True, zero_cost_only: bool = False
) -> TtsProvider:
    """Ưu tiên Gemini 2.5 TTS -> VietVoice-TTS (0đ local ONNX); nếu không giới hạn 0đ mới xét ElevenLabs/Vbee."""
    load_env_files()
    registry: list[TtsProvider] = [
        GeminiTtsProvider(),
        VietVoiceTtsProvider(),
    ]
    if not zero_cost_only:
        registry.extend([ElevenLabsTtsProvider(), VbeeTtsProvider()])
        if allow_edge:
            registry.append(EdgeTtsProvider())

    pref = (preferred or "auto").strip().lower()
    if pref != "auto":
        for prov in registry:
            if prov.name == pref:
                if not prov.is_configured():
                    raise RuntimeError(f"Provider '{pref}' chưa được cấu hình (API key / module) trong .env / .env.local.")
                return prov
        raise ValueError(f"TTS provider '{preferred}' không được hỗ trợ hoặc bị tắt trong chế độ hiện tại.")

    for prov in registry:
        if prov.is_configured():
            return prov

    if zero_cost_only:
        raise RuntimeError(
            "Không có TTS provider 0đ nào khả dụng: cần GEMINI_API_KEY (hoặc GOOGLE_API_KEY) "
            "cho Gemini 2.5 TTS, hoặc cài đặt gói local 'vietvoicetts'. "
            "Pipeline v7 tuyệt đối không dùng ElevenLabs hay fallback Edge-TTS."
        )
    raise RuntimeError(
        "Chưa cấu hình GEMINI_API_KEY hoặc ELEVENLABS_API_KEY trong .env.local (Edge-TTS đã bị tắt cho bản final)."
    )


def get_zero_cost_providers() -> list[TtsProvider]:
    """Trả về danh sách các provider 0đ theo đúng thứ tự ưu tiên: Gemini -> VietVoice."""
    load_env_files()
    return [GeminiTtsProvider(), VietVoiceTtsProvider()]
