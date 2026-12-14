"""
LittleStudy OS — One-Click Trilingual Neural Voice Synthesis Engine (v1.11)

Supports two pluggable TTS providers:
  1. Microsoft Edge Neural TTS (`edge-tts`, free, zero API key):
     - Authentic Cantonese (`zh-HK-*`), Mandarin (`zh-CN-*`), English (`en-US-*` / `en-GB-*`)
     - Captures WordBoundary timestamps for synchronized karaoke highlighting in the reader
  2. OpenAI-compatible `/audio/speech` REST API (`openai`, stdlib urllib only):
     - Works with OpenAI (`tts-1`, `gpt-4o-mini-tts`), Azure OpenAI, Kokoro-FastAPI,
       OpenedAI-Speech, or any self-hosted compatible endpoint
     - SSRF-guarded URL validation + masked key storage in SQLite

All providers return clean MP3 bytes (+ optional word timestamps) ready to be embedded
into Family Studio books or imported Community Content Packs for 100% offline playback.
"""

from __future__ import annotations

import asyncio
import importlib.util
import inspect
import ipaddress
import json
import os
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any


HAS_EDGE_TTS: bool = importlib.util.find_spec("edge_tts") is not None

DEFAULT_VOICES: dict[str, str] = {
    "yue": "zh-HK-HiuGaaiNeural",
    "zh": "zh-CN-XiaoxiaoNeural",
    "en": "en-US-AnaNeural",
}

VOICE_CATALOG: dict[str, list[dict[str, str]]] = {
    "yue": [
        {"id": "zh-HK-HiuGaaiNeural", "label": "曉佳 · 温柔粤语女声（推荐）"},
        {"id": "zh-HK-HiuMaanNeural", "label": "曉曼 · 清晰粤语女声"},
        {"id": "zh-HK-WanLungNeural", "label": "雲龍 · 温暖粤语男声"},
    ],
    "zh": [
        {"id": "zh-CN-XiaoxiaoNeural", "label": "晓晓 · 温暖绘本女声（推荐）"},
        {"id": "zh-CN-XiaoyiNeural", "label": "晓伊 · 活泼童趣女声"},
        {"id": "zh-CN-YunxiNeural", "label": "云希 · 阳光故事男声"},
    ],
    "en": [
        {"id": "en-US-AnaNeural", "label": "Ana · Warm Child Storybook (推荐)"},
        {"id": "en-US-JennyNeural", "label": "Jenny · Friendly Clear US Female"},
        {"id": "en-GB-MaisieNeural", "label": "Maisie · British Storybook Child"},
    ],
}

OPENAI_VOICE_OPTIONS: list[dict[str, str]] = [
    {"id": "nova", "label": "Nova · Warm Storyteller"},
    {"id": "shimmer", "label": "Shimmer · Gentle & Clear"},
    {"id": "alloy", "label": "Alloy · Balanced"},
    {"id": "fable", "label": "Fable · Expressive"},
    {"id": "echo", "label": "Echo · Calm Male"},
    {"id": "onyx", "label": "Onyx · Deep Male"},
]

PREVIEW_SAMPLES: dict[str, str] = {
    "yue": "早晨呀！小熊貓伸伸懶腰，今日一齊睇繪本啦！",
    "zh": "早上好呀！小熊猫伸伸懒腰，今天一起读绘本吧！",
    "en": "Good morning! Little Panda stretches wide. Let's read a story together!",
}

_VOICE_ID_RE = re.compile(r"^[A-Za-z0-9._-]{2,64}$")
_RATE_RE = re.compile(r"^[+-]?\d{1,2}%$")
_MAX_TEXT_CHARS = 500
_MAX_AUDIO_BYTES = 2 * 1024 * 1024  # 2 MB per synthesized page clip


class TTSSynthesisError(RuntimeError):
    """Raised when TTS synthesis fails or is misconfigured."""


def mask_api_key(key: str) -> str:
    k = (key or "").strip()
    if not k:
        return ""
    if len(k) <= 8:
        return "*" * len(k)
    return k[:3] + "*" * min(12, len(k) - 7) + k[-4:]


def _is_safe_tts_base_url(url: str) -> bool:
    """Validate OpenAI-compatible TTS endpoint URL (SSRF protection)."""
    u = (url or "").strip()
    if not u:
        return False
    parsed = urllib.parse.urlparse(u)
    if parsed.scheme not in ("http", "https"):
        return False
    host = (parsed.hostname or "").strip().lower()
    if not host:
        return False
    if os.environ.get("LS_ALLOW_LOCAL_AI", "").strip() == "1":
        return True
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "169.254.169.254", "metadata.google.internal"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return False
        return True
    except ValueError:
        pass
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), proto=socket.IPPROTO_TCP)
        if not infos:
            return False
        for _fam, _typ, _pro, _cn, sockaddr in infos:
            ip = ipaddress.ip_address(sockaddr[0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
                return False
    except OSError:
        return False
    return True


def _clean_voice(voice: str, fallback: str) -> str:
    v = (voice or "").strip()
    return v if _VOICE_ID_RE.match(v) else fallback


def _clean_rate(rate: str) -> str:
    r = (rate or "").strip()
    if _RATE_RE.match(r):
        val = int(r[:-1])
        val = max(-35, min(25, val))
        return f"{val:+d}%" if val != 0 else "+0%"
    return "-8%"


def resolve_tts_config(db_settings: dict[str, str] | None = None) -> dict[str, Any]:
    """Merge DB settings and environment defaults for TTS configuration."""
    s = db_settings or {}
    provider = (s.get("tts_provider") or os.environ.get("LS_TTS_PROVIDER") or "edge").strip().lower()
    if provider not in ("edge", "openai"):
        provider = "edge"

    # OpenAI TTS falls back to BYO-AI base_url & api_key if dedicated TTS fields are blank
    base_url = (
        s.get("tts_base_url")
        or os.environ.get("LS_TTS_BASE_URL")
        or s.get("ai_base_url")
        or os.environ.get("LS_AI_BASE_URL")
        or ""
    ).strip().rstrip("/")
    api_key = (
        s.get("tts_api_key")
        or os.environ.get("LS_TTS_API_KEY")
        or s.get("ai_api_key")
        or os.environ.get("LS_AI_API_KEY")
        or ""
    ).strip()
    model = (s.get("tts_model") or os.environ.get("LS_TTS_MODEL") or "tts-1").strip() or "tts-1"
    openai_voice = _clean_voice(s.get("tts_openai_voice") or "", "nova")
    rate = _clean_rate(s.get("tts_rate") or "-8%")

    voices = {
        "yue": _clean_voice(s.get("tts_voice_yue") or "", DEFAULT_VOICES["yue"]),
        "zh": _clean_voice(s.get("tts_voice_zh") or "", DEFAULT_VOICES["zh"]),
        "en": _clean_voice(s.get("tts_voice_en") or "", DEFAULT_VOICES["en"]),
    }

    ready = (provider == "edge" and HAS_EDGE_TTS) or (provider == "openai" and bool(base_url))
    return {
        "provider": provider,
        "edge_available": HAS_EDGE_TTS,
        "ready": ready,
        "voices": voices,
        "rate": rate,
        "base_url": base_url,
        "api_key": api_key,
        "model": model,
        "openai_voice": openai_voice,
    }


def _rate_percent_to_float(rate_str: str) -> float:
    try:
        pct = int(_clean_rate(rate_str)[:-1])
        return round(max(0.65, min(1.3, 1.0 + pct / 100.0)), 2)
    except Exception:
        return 0.92


def _build_word_tokens(text: str, boundaries: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Map WordBoundary events back onto the original text preserving punctuation & spacing."""
    if not boundaries:
        return []
    tokens: list[dict[str, Any]] = []
    cursor = 0
    low_text = text.lower()
    for b in boundaries:
        w = str(b.get("t") or "")
        if not w:
            continue
        pos = low_text.find(w.lower(), cursor)
        if pos == -1:
            continue
        if pos > cursor:
            tokens.append({"t": text[cursor:pos], "start": -1, "end": -1})
        tokens.append({
            "t": text[pos : pos + len(w)],
            "start": int(b["start"]),
            "end": int(b["end"]),
        })
        cursor = pos + len(w)
    if cursor < len(text):
        tokens.append({"t": text[cursor:], "start": -1, "end": -1})
    # Only return if at least one word matched
    return tokens if any(tk["start"] >= 0 for tk in tokens) else []


async def _synthesize_edge_async(text: str, voice: str, rate: str) -> tuple[bytes, list[dict[str, Any]]]:
    if not HAS_EDGE_TTS:
        raise TTSSynthesisError("当前服务器未安装 edge-tts，请安装 edge-tts 或在设置中切换为 OpenAI 兼容语音接口")
    import edge_tts  # type: ignore

    kwargs: dict[str, Any] = {"rate": rate}
    try:
        sig = inspect.signature(edge_tts.Communicate.__init__)
        if "boundary" in sig.parameters:
            kwargs["boundary"] = "WordBoundary"
    except Exception:
        pass

    comm = edge_tts.Communicate(text, voice, **kwargs)
    audio_buf = bytearray()
    raw_bounds: list[dict[str, Any]] = []
    async for chunk in comm.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            data = chunk.get("data") or b""
            if len(audio_buf) + len(data) > _MAX_AUDIO_BYTES:
                raise TTSSynthesisError("单页语音体积超过上限")
            audio_buf.extend(data)
        elif ctype == "WordBoundary":
            offset_ms = int(chunk.get("offset", 0)) // 10_000
            dur_ms = int(chunk.get("duration", 0)) // 10_000
            raw_bounds.append({
                "t": str(chunk.get("text") or ""),
                "start": offset_ms,
                "end": offset_ms + max(dur_ms, 80),
            })

    if len(audio_buf) < 64:
        raise TTSSynthesisError("Edge 神经语音未返回有效音频数据")
    words = _build_word_tokens(text, raw_bounds)
    return bytes(audio_buf), words


def _synthesize_edge(text: str, voice: str, rate: str, timeout: float = 25.0) -> tuple[bytes, list[dict[str, Any]]]:
    try:
        return asyncio.run(asyncio.wait_for(_synthesize_edge_async(text, voice, rate), timeout=timeout))
    except TTSSynthesisError:
        raise
    except asyncio.TimeoutError:
        raise TTSSynthesisError("Edge 神经语音请求超时，请稍后重试")
    except Exception as exc:
        raise TTSSynthesisError(f"Edge 神经语音合成失败：{exc}") from exc


def _synthesize_openai(
    text: str,
    cfg: dict[str, Any],
    timeout: float = 25.0,
) -> tuple[bytes, list[dict[str, Any]]]:
    base_url = (cfg.get("base_url") or "").strip().rstrip("/")
    if not base_url or not _is_safe_tts_base_url(base_url):
        raise TTSSynthesisError("OpenAI 兼容语音接口地址未配置或不安全")

    endpoint = base_url if base_url.endswith("/audio/speech") else f"{base_url}/audio/speech"
    payload = {
        "model": cfg.get("model") or "tts-1",
        "voice": cfg.get("openai_voice") or "nova",
        "input": text,
        "response_format": "mp3",
        "speed": _rate_percent_to_float(cfg.get("rate") or "-8%"),
    }
    headers = {
        "Content-Type": "application/json",
        "User-Agent": "LittleStudyOS-TTS/1.11",
    }
    if cfg.get("api_key"):
        headers["Authorization"] = f"Bearer {cfg['api_key']}"

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            audio = resp.read(_MAX_AUDIO_BYTES + 1)
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = exc.read(240).decode("utf-8", errors="ignore").strip()
        except Exception:
            pass
        raise TTSSynthesisError(f"语音接口返回 HTTP {exc.code}{('：' + detail) if detail else ''}") from exc
    except Exception as exc:
        raise TTSSynthesisError(f"连接语音接口失败：{exc}") from exc

    if len(audio) > _MAX_AUDIO_BYTES:
        raise TTSSynthesisError("单页语音体积超过上限")
    if len(audio) < 32:
        raise TTSSynthesisError("语音接口未返回有效音频数据")
    return audio, []


def synthesize_clip(
    text: str,
    lang: str,
    cfg: dict[str, Any],
    voice_override: str | None = None,
) -> tuple[bytes, list[dict[str, Any]]]:
    """Synthesize a single clip (MP3 bytes + optional karaoke word boundaries)."""
    clean_text = re.sub(r"\s+", " ", (text or "").strip())[:_MAX_TEXT_CHARS]
    if not clean_text:
        raise TTSSynthesisError("朗读文本为空")
    lg = lang if lang in ("yue", "zh", "en") else "zh"
    provider = cfg.get("provider") or "edge"

    if provider == "openai":
        local_cfg = dict(cfg)
        if voice_override and _VOICE_ID_RE.match(voice_override.strip()):
            local_cfg["openai_voice"] = voice_override.strip()
        return _synthesize_openai(clean_text, local_cfg)

    voice = _clean_voice(
        voice_override or (cfg.get("voices") or {}).get(lg) or "",
        DEFAULT_VOICES[lg],
    )
    rate = _clean_rate(cfg.get("rate") or "-8%")
    return _synthesize_edge(clean_text, voice, rate)


def synthesize_story_pages(
    pages: list[dict[str, Any]],
    langs: list[str],
    cfg: dict[str, Any],
    overwrite: bool = False,
    max_workers: int = 3,
) -> dict[str, Any]:
    """
    Synthesize MP3 clips for all pages x requested languages in bounded parallel.
    Returns:
      {
        "clips": {(page_idx, lang): {"bytes": b"...", "words": [...]}},
        "generated": int,
        "skipped": int,
        "errors": [str, ...],
      }
    """
    valid_langs = [lg for lg in langs if lg in ("yue", "zh", "en")]
    if not valid_langs:
        valid_langs = ["yue", "zh", "en"]

    tasks: list[tuple[int, str, str]] = []
    skipped = 0
    for idx, pg in enumerate(pages[:16]):
        text_map = pg.get("text") if isinstance(pg.get("text"), dict) else {}
        audio_map = pg.get("audio") if isinstance(pg.get("audio"), dict) else {}
        for lg in valid_langs:
            if not overwrite and audio_map.get(lg):
                skipped += 1
                continue
            txt = str(text_map.get(lg) or "").strip()
            if not txt:
                skipped += 1
                continue
            tasks.append((idx, lg, txt))

    clips: dict[tuple[int, str], dict[str, Any]] = {}
    errors: list[str] = []

    if not tasks:
        return {"clips": clips, "generated": 0, "skipped": skipped, "errors": errors}

    workers = max(1, min(max_workers, len(tasks)))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        fut_map = {
            pool.submit(synthesize_clip, txt, lg, cfg): (idx, lg)
            for idx, lg, txt in tasks
        }
        for fut in as_completed(fut_map):
            idx, lg = fut_map[fut]
            try:
                audio_bytes, words = fut.result()
                clips[(idx, lg)] = {"bytes": audio_bytes, "words": words}
            except Exception as exc:
                errors.append(f"P{idx + 1}/{lg}: {exc}")

    return {
        "clips": clips,
        "generated": len(clips),
        "skipped": skipped,
        "errors": errors,
    }
