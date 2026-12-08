from __future__ import annotations

import asyncio
import json
import os
import re
import time
import urllib.error
import urllib.request
from abc import ABC, abstractmethod
from pathlib import Path

import edge_tts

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
    """Bộ lọc phiên âm tự động cho thương hiệu và từ tiếng Anh trong kịch bản TTS."""
    out = text.strip()
    for pattern, repl in PHONETIC_RULES:
        out = re.sub(pattern, repl, out, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", out).strip()


class TtsProvider(ABC):
    """Giao diện plugin TTS chuẩn Strategy Pattern."""

    name: str

    @abstractmethod
    def is_configured(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    def synthesize(self, text: str, out_mp3: Path, **kwargs: str) -> None:
        raise NotImplementedError


class ElevenLabsTtsProvider(TtsProvider):
    name = "elevenlabs"

    def __init__(self) -> None:
        self.api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
        self.voice_id = os.environ.get("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM").strip()
        self.model_id = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2").strip()

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def synthesize(self, text: str, out_mp3: Path, **kwargs: str) -> None:
        voice_id = str(kwargs.get("voice_id") or self.voice_id)
        model_id = str(kwargs.get("model_id") or self.model_id)
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128"
        payload = json.dumps(
            {
                "text": text,
                "model_id": model_id,
                "voice_settings": {
                    "stability": 0.45,
                    "similarity_boost": 0.78,
                    "style": 0.25,
                    "use_speaker_boost": True,
                },
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            method="POST",
            headers={
                "xi-api-key": self.api_key,
                "Content-Type": "application/json",
                "Accept": "audio/mpeg",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                out_mp3.parent.mkdir(parents=True, exist_ok=True)
                out_mp3.write_bytes(resp.read())
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"ElevenLabs API lỗi {exc.code}: {detail}") from exc


class VbeeTtsProvider(TtsProvider):
    name = "vbee"

    def __init__(self) -> None:
        self.api_key = os.environ.get("VBEE_API_KEY", "").strip()
        self.app_id = os.environ.get("VBEE_APP_ID", "").strip()
        self.voice_code = os.environ.get("VBEE_VOICE_CODE", "hn_female_ngochuyen_full_48k-fhg").strip()
        self.speed_rate = os.environ.get("VBEE_SPEED_RATE", "1.05").strip()

    def is_configured(self) -> bool:
        return bool(self.api_key and self.app_id)

    def synthesize(self, text: str, out_mp3: Path, **kwargs: str) -> None:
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

        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(audio_link, timeout=45) as dl_resp:
            out_mp3.write_bytes(dl_resp.read())


class EdgeTtsProvider(TtsProvider):
    name = "edge"

    def is_configured(self) -> bool:
        return True

    async def _synth_async(self, text: str, out_mp3: Path, voice: str, rate: str) -> list[dict]:
        comm = edge_tts.Communicate(text=text.strip(), voice=voice, rate=rate)
        audio_chunks: list[bytes] = []
        boundaries: list[dict] = []
        async for chunk in comm.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_chunks.append(chunk["data"])
            elif ctype == "SentenceBoundary":
                offset_sec = float(chunk.get("offset", 0)) / 10_000_000.0
                dur_sec = float(chunk.get("duration", 0)) / 10_000_000.0
                boundaries.append(
                    {
                        "text": str(chunk.get("text", "")),
                        "start": round(offset_sec, 4),
                        "end": round(offset_sec + dur_sec, 4),
                    }
                )
        if not audio_chunks:
            raise RuntimeError("Edge-TTS không trả về dữ liệu âm thanh.")
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        out_mp3.write_bytes(b"".join(audio_chunks))
        return boundaries

    def synthesize(self, text: str, out_mp3: Path, **kwargs: str) -> None:
        self.synthesize_with_boundaries(text, out_mp3, **kwargs)

    def synthesize_with_boundaries(self, text: str, out_mp3: Path, **kwargs: str) -> list[dict]:
        voice = str(kwargs.get("voice") or "vi-VN-HoaiMyNeural")
        rate = str(kwargs.get("rate") or "+5%")
        last_err: Exception | None = None
        for attempt in range(4):
            try:
                return asyncio.run(self._synth_async(text, out_mp3, voice, rate))
            except Exception as exc:
                last_err = exc
                time.sleep(0.8 * (attempt + 1))
        raise RuntimeError(f"Edge-TTS lỗi sau 4 lần thử: {last_err}") from last_err


def select_tts_provider(preferred: str = "auto") -> TtsProvider:
    """Ưu tiên ElevenLabs -> Vbee nếu có API key trong .env; fallback về Edge-TTS."""
    load_env_files()
    registry: list[TtsProvider] = [
        ElevenLabsTtsProvider(),
        VbeeTtsProvider(),
        EdgeTtsProvider(),
    ]
    pref = (preferred or "auto").strip().lower()
    if pref != "auto":
        for prov in registry:
            if prov.name == pref:
                if not prov.is_configured():
                    raise RuntimeError(f"Provider '{pref}' chưa được cấu hình API key trong .env.")
                return prov
        raise ValueError(f"Không hỗ trợ TTS provider '{preferred}'. Chọn: auto|elevenlabs|vbee|edge")

    for prov in registry:
        if prov.is_configured():
            return prov
    return EdgeTtsProvider()
