"""
LittleStudy OS Self-Hosted Web Server (FastAPI):
- Decoupled Content Pack loader (scans packs/*/pack.json dynamically)
- Family access gate (6-digit numeric passcode, 365-day sliding cookie, permanent kid-device flag)
- Parent PIN lock (2-hour session) for analytics dashboard, profiles, and device revocation
- Offline-resilient deduplicated reading/activity telemetry ingestion
- Local-first SQLite (WAL) with pluggable backup backend
"""

from __future__ import annotations

import base64
import csv
import hashlib
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, RedirectResponse, StreamingResponse
from pydantic import BaseModel, Field

import db
import learning_engine
import pack_manager
import story_ai
import tts_engine
from pack_loader import PackRegistry

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = Path(os.environ.get("SF_WEB_DIR", str(ROOT_DIR / "apps" / "web"))).resolve()
COOKIE_SESSION = "sf_session"
COOKIE_PARENT = "sf_parent"
SESSION_TTL_SEC = 365 * 24 * 3600    # 365 days + automatic sliding refresh
REFRESH_WINDOW_SEC = 358 * 24 * 3600 # Refresh whenever >7 days elapsed since last issue
PARENT_TTL_SEC = 2 * 3600            # 2 hours for parent dashboard
TZ_LOCAL = timezone(timedelta(hours=int(os.environ.get("SF_TZ_OFFSET_HOURS", "8"))))
ALL_DOMAINS = ("book", "phonics", "math", "science", "habit", "art", "focus")
MAX_IMAGE_BYTES = 1_500_000
MAX_AUDIO_BYTES = 2_500_000
_HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{3,8}$")
_IMG_DATA_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp|svg\+xml);base64,", re.IGNORECASE)
_AUDIO_DATA_RE = re.compile(
    r"^data:audio/(webm|mp4|x-m4a|m4a|ogg|mpeg|mp3|wav)(?:;codecs=[a-zA-Z0-9.,_-]+)?;base64,",
    re.IGNORECASE,
)

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("audio/webm", ".webm")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("image/webp", ".webp")


def _creations_dir() -> Path:
    return (db.DB_PATH.parent / "creations").resolve()


def _decode_image_data_url(data_url: str, max_bytes: int = MAX_IMAGE_BYTES) -> tuple[bytes, str]:
    m = _IMG_DATA_RE.match(data_url or "")
    if not m:
        raise HTTPException(status_code=400, detail="仅支持 PNG / JPEG / WebP / SVG base64 图片数据")
    subtype = m.group(1).lower()
    ext = {"png": "png", "jpeg": "jpg", "jpg": "jpg", "webp": "webp", "svg+xml": "svg"}[subtype]
    b64_part = data_url[m.end():]

    if len(b64_part) > int(max_bytes * 1.4) + 64:
        raise HTTPException(status_code=400, detail="图片体积超过 1.5 MB 限制")

    try:
        raw = base64.b64decode(b64_part, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="无效的 base64 图片数据")

    if not raw or len(raw) > max_bytes:
        raise HTTPException(status_code=400, detail="图片为空或超过 1.5 MB 限制")

    if ext == "png" and not raw.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="无效的 PNG 图片格式")
    if ext == "jpg" and not raw.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="无效的 JPEG 图片格式")
    if ext == "webp" and not (len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"):
        raise HTTPException(status_code=400, detail="无效的 WebP 图片格式")

    if ext == "svg":
        try:
            svg_text = raw.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(status_code=400, detail="无效的 SVG 编码")
        lower_svg = svg_text.lower()
        if (
            "<svg" not in lower_svg
            or "<script" in lower_svg
            or "javascript:" in lower_svg
            or "onload=" in lower_svg
            or "onerror=" in lower_svg
        ):
            raise HTTPException(status_code=400, detail="无效或不安全的 SVG 内容")

    return raw, ext


def _decode_audio_data_url(data_url: str, max_bytes: int = MAX_AUDIO_BYTES) -> tuple[bytes, str, str]:
    m = _AUDIO_DATA_RE.match(data_url or "")
    if not m:
        raise HTTPException(status_code=400, detail="仅支持 WebM / M4A / MP4 / OGG / MP3 / WAV base64 音频数据")
    subtype = m.group(1).lower()
    ext_map = {
        "webm": ("webm", "audio/webm"),
        "mp4": ("m4a", "audio/mp4"),
        "x-m4a": ("m4a", "audio/mp4"),
        "m4a": ("m4a", "audio/mp4"),
        "ogg": ("ogg", "audio/ogg"),
        "mpeg": ("mp3", "audio/mpeg"),
        "mp3": ("mp3", "audio/mpeg"),
        "wav": ("wav", "audio/wav"),
    }
    ext, mime = ext_map[subtype]
    b64_part = data_url[m.end():]
    if len(b64_part) > int(max_bytes * 1.4) + 64:
        raise HTTPException(status_code=400, detail="单页配音超过 2.5 MB 限制")
    try:
        raw = base64.b64decode(b64_part, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="无效的 base64 音频数据")
    if not raw or len(raw) > max_bytes:
        raise HTTPException(status_code=400, detail="配音为空或超过 2.5 MB 限制")
    return raw, ext, mime


def _generate_studio_svg(bg_color: str, emoji: str, page_num: int) -> str:
    safe_bg = bg_color.strip() if _HEX_COLOR_RE.match((bg_color or "").strip()) else "#FFF5E6"
    safe_emoji = xml_escape((emoji or "🐼").strip()[:16] or "🐼")
    safe_num = xml_escape(str(page_num))
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">\n'
        '  <defs>\n'
        '    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">\n'
        f'      <stop offset="0%" stop-color="{safe_bg}"/>\n'
        '      <stop offset="100%" stop-color="#FFFFFF"/>\n'
        '    </linearGradient>\n'
        '    <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">\n'
        '      <stop offset="0%" stop-color="#C8E6C9"/>\n'
        '      <stop offset="100%" stop-color="#A5D6A7"/>\n'
        '    </linearGradient>\n'
        '    <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">\n'
        '      <stop offset="0%" stop-color="#DCEDC8"/>\n'
        '      <stop offset="100%" stop-color="#C5E1A5"/>\n'
        '    </linearGradient>\n'
        '  </defs>\n'
        '  <rect x="0" y="0" width="800" height="600" rx="36" fill="url(#sky)"/>\n'
        '  <circle cx="670" cy="110" r="56" fill="#FFE082" opacity="0.9"/>\n'
        '  <circle cx="670" cy="110" r="76" fill="#FFE082" opacity="0.28"/>\n'
        '  <g fill="#FFFFFF" opacity="0.82">\n'
        '    <ellipse cx="170" cy="120" rx="54" ry="26"/>\n'
        '    <ellipse cx="212" cy="114" rx="40" ry="24"/>\n'
        '    <ellipse cx="136" cy="124" rx="34" ry="20"/>\n'
        '  </g>\n'
        '  <g fill="#FFD54F" opacity="0.85">\n'
        '    <circle cx="95" cy="210" r="7"/>\n'
        '    <circle cx="715" cy="235" r="6"/>\n'
        '    <circle cx="560" cy="155" r="5"/>\n'
        '    <circle cx="285" cy="95" r="5"/>\n'
        '  </g>\n'
        '  <path d="M0 455 Q210 375 430 445 T800 430 L800 600 L0 600 Z" fill="url(#hill2)"/>\n'
        '  <path d="M0 495 Q250 420 510 485 T800 475 L800 600 L0 600 Z" fill="url(#hill1)"/>\n'
        '  <circle cx="400" cy="300" r="136" fill="#FFFFFF" opacity="0.72"/>\n'
        f'  <text x="400" y="348" text-anchor="middle" font-size="148" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">{safe_emoji}</text>\n'
        f'  <text x="748" y="566" text-anchor="end" font-size="22" fill="#8D6E63" opacity="0.6" font-family="sans-serif">{safe_num}</text>\n'
        '</svg>\n'
    )


def _validate_hhmm(val: str, label: str) -> str:
    hh, mm = val.split(":", 1)
    if not (0 <= int(hh) <= 23 and 0 <= int(mm) <= 59):
        raise HTTPException(status_code=400, detail=f"{label} 时间格式无效")
    return val


def _get_item_meta(item_id: str) -> dict[str, Any]:
    return registry.stories_by_id.get(item_id) or registry.activities_by_id.get(item_id) or {}


def _resolve_child_row(conn, child_id: str | None) -> dict[str, Any]:
    if child_id and child_id != "all":
        row = conn.execute(
            "SELECT id, name, avatar, birth_year, preferred_lang, interests_json FROM children WHERE id = ?",
            (child_id,),
        ).fetchone()
        if row:
            return dict(row)
    row = conn.execute(
        "SELECT id, name, avatar, birth_year, preferred_lang, interests_json FROM children ORDER BY created_at ASC LIMIT 1"
    ).fetchone()
    if row:
        return dict(row)
    return {
        "id": "kid-1",
        "name": "宝贝",
        "avatar": "🐼",
        "birth_year": 2022,
        "preferred_lang": "yue",
        "interests_json": '["animals","nature"]',
    }

app = FastAPI(title="LittleStudy OS", docs_url=None, redoc_url=None, openapi_url=None)
registry = PackRegistry()


def _imported_packs_dir() -> Path:
    return (db.DB_PATH.parent / "imported_packs").resolve()


def _hydrate_imported_packs() -> None:
    root = _imported_packs_dir()
    root.mkdir(parents=True, exist_ok=True)
    conn = db.get_conn()
    try:
        rows = conn.execute("SELECT id, zip_blob FROM imported_packs").fetchall()
    finally:
        conn.close()
    for r in rows:
        pid = r["id"]
        blob = r["zip_blob"]
        if not pid or not blob:
            continue
        target = root / pid / "pack.json"
        if not target.is_file():
            try:
                pack_manager.materialize_pack(pid, bytes(blob), root)
            except Exception:
                pass


@app.on_event("startup")
def on_startup() -> None:
    db.init_db()
    registry.extra_dirs = [_imported_packs_dir()]
    _hydrate_imported_packs()
    registry.reload()


@app.on_event("shutdown")
def on_shutdown() -> None:
    db.push_db_now()


# ==================== Cookie Signing & Auth Helpers ====================

def _sign_token(payload: dict, secret: str) -> str:
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def _verify_token(token: str, secret: str) -> dict | None:
    if not token or "." not in token:
        return None
    b64, sig = token.rsplit(".", 1)
    expected = hmac.new(secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        pad = "=" * (-len(b64) % 4)
        data = json.loads(base64.urlsafe_b64decode(b64 + pad).decode("utf-8"))
        if data.get("exp", 0) < time.time():
            return None
        return data
    except Exception:
        return None


def _is_secure_request(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto == "https"


def _guess_device_label(ua: str) -> str:
    u = ua.lower()
    if "ipad" in u:
        return "iPad"
    if "iphone" in u:
        return "iPhone"
    if "android" in u:
        return "Android 平板/手机"
    if "macintosh" in u or "mac os" in u:
        return "Mac 电脑"
    if "windows" in u:
        return "Windows 电脑"
    return "浏览器设备"


def get_valid_session(request: Request) -> dict | None:
    token = request.cookies.get(COOKIE_SESSION, "")
    if not token:
        return None
    conn = db.get_conn()
    try:
        secret = db.get_setting(conn, "session_secret")
        ver = int(db.get_setting(conn, "session_version", "1"))
        payload = _verify_token(token, secret)
        if not payload or int(payload.get("ver", -1)) != ver:
            return None
        sid = payload.get("sid", "")
        row = conn.execute(
            "SELECT id, device_label, last_seen, revoked, is_kid_device FROM sessions WHERE id = ?",
            (sid,),
        ).fetchone()
        if not row or row["revoked"]:
            return None
        now = int(time.time())
        if now - row["last_seen"] > 300:
            conn.execute("UPDATE sessions SET last_seen = ? WHERE id = ?", (now, sid))
            conn.commit()
            db.schedule_sync(15.0)
        needs_refresh = int(payload.get("exp", 0)) < now + REFRESH_WINDOW_SEC
        return {
            "sid": sid,
            "device_label": row["device_label"],
            "is_kid_device": bool(row["is_kid_device"]),
            "needs_refresh": needs_refresh,
            "secret": secret,
            "ver": ver,
        }
    finally:
        conn.close()


def _set_session_cookie(response: Response, request: Request, sid: str, ver: int, secret: str) -> None:
    tok = _sign_token({"sid": sid, "ver": ver, "exp": int(time.time()) + SESSION_TTL_SEC}, secret)
    response.set_cookie(
        key=COOKIE_SESSION,
        value=tok,
        max_age=SESSION_TTL_SEC,
        httponly=True,
        secure=_is_secure_request(request),
        samesite="lax",
        path="/",
    )


def maybe_refresh_session_cookie(sess: dict | None, request: Request, response: Response) -> None:
    if sess and sess.get("needs_refresh"):
        _set_session_cookie(response, request, sess["sid"], sess["ver"], sess["secret"])


def require_family_auth(request: Request) -> dict:
    sess = get_valid_session(request)
    if not sess:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return sess


def is_parent_unlocked(request: Request) -> bool:
    sess = get_valid_session(request)
    if not sess:
        return False
    ptok = request.cookies.get(COOKIE_PARENT, "")
    if not ptok:
        return False
    conn = db.get_conn()
    try:
        secret = db.get_setting(conn, "session_secret")
        ver = int(db.get_setting(conn, "session_version", "1"))
        payload = _verify_token(ptok, secret)
        return bool(
            payload
            and payload.get("role") == "parent"
            and payload.get("sid") == sess["sid"]
            and int(payload.get("ver", -1)) == ver
        )
    finally:
        conn.close()


def require_parent_auth(request: Request) -> dict:
    sess = require_family_auth(request)
    if not is_parent_unlocked(request):
        raise HTTPException(status_code=403, detail="Parent PIN required")
    return sess


# ==================== Healthcheck ====================

@app.get("/healthz")
def healthz():
    return {
        "status": "ok",
        "packs": len(registry.packs),
        "books": len(registry.stories_catalog),
        "activities": len(registry.activities_by_id),
        "ts": int(time.time()),
    }


# ==================== Auth APIs ====================

class LoginIn(BaseModel):
    password: str
    device_label: str | None = None
    is_kid_device: bool = True


class ParentUnlockIn(BaseModel):
    pin: str


class ChildIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=24)
    avatar: str = Field(default="🐼", max_length=8)
    birth_year: int = Field(default=2022, ge=2010, le=2026)
    preferred_lang: str = Field(default="yue", pattern="^[a-z]{2,3}$")


class PasswordChangeIn(BaseModel):
    new_password: str = Field(..., pattern=r"^\d{6}$")
    logout_other_devices: bool = False


class KidDeviceToggleIn(BaseModel):
    is_kid_device: bool


class PinChangeIn(BaseModel):
    new_pin: str = Field(..., pattern=r"^\d{4,6}$")


class TrackEventIn(BaseModel):
    event_id: str = Field(..., min_length=6, max_length=64)
    child_id: str = Field(..., min_length=1, max_length=40)
    story_id: str = Field(..., min_length=1, max_length=64)
    page_index: int = Field(default=0, ge=0, le=200)
    lang: str = Field(default="yue", pattern="^[a-z]{2,3}$")
    event_type: str = Field(
        ...,
        pattern="^(page_view|audio_play|audio_complete|story_complete|activity_complete|creation_save|offline_mission_done)$",
    )
    domain: str | None = Field(default=None, pattern="^(book|phonics|math|science|habit|art|focus)$")
    duration_sec: float = Field(default=0, ge=0, le=300)
    audio_played: int = Field(default=0, ge=0, le=1)
    ts: int | None = None


class TrackBatchIn(BaseModel):
    events: list[TrackEventIn] = Field(..., max_length=200)


class FamilySettingsIn(BaseModel):
    eye_rest_min: int = Field(default=20, ge=0, le=120)
    daily_limit_min: int = Field(default=45, ge=0, le=240)
    bedtime_start: str = Field(default="20:30", pattern=r"^\d{2}:\d{2}$")
    bedtime_end: str = Field(default="07:00", pattern=r"^\d{2}:\d{2}$")
    bedtime_audio_only: bool = True


class CreationIn(BaseModel):
    child_id: str = Field(..., min_length=1, max_length=40)
    title: str = Field(..., min_length=1, max_length=60)
    caption: str = Field(default="", max_length=300)
    lang: str = Field(default="yue", pattern="^[a-z]{2,3}$")
    image_data_url: str = Field(..., min_length=20)


class StudioPageIn(BaseModel):
    text: dict[str, str] = Field(default_factory=dict)
    parent_tip: dict[str, str] = Field(default_factory=dict)
    bg_color: str = Field(default="#FFF5E6", max_length=24)
    emoji: str = Field(default="🐼", max_length=16)
    image_data_url: str | None = None
    creation_id: str | None = Field(default=None, max_length=64)
    audio_data_urls: dict[str, str] = Field(default_factory=dict)


class StudioBookIn(BaseModel):
    title: dict[str, str]
    level: int = Field(default=1, ge=1, le=5)
    slug: str | None = Field(default=None, max_length=64)
    child_id: str | None = Field(default=None, max_length=40)
    author_name: str | None = Field(default=None, max_length=40)
    source_kind: str = Field(default="family-studio", pattern="^(family-studio|kid-art)$")
    pages: list[StudioPageIn] = Field(..., min_length=1, max_length=20)


class GardenWaterIn(BaseModel):
    child_id: str = Field(default="kid-1", min_length=1, max_length=40)


class PlacedStickerIn(BaseModel):
    id: str = Field(..., min_length=1, max_length=32)
    x: float
    y: float


class GardenStickersIn(BaseModel):
    child_id: str = Field(default="kid-1", min_length=1, max_length=40)
    placed: list[PlacedStickerIn] = Field(default_factory=list, max_length=24)


class ParentAssignmentIn(BaseModel):
    child_id: str = Field(..., min_length=1, max_length=40)
    item_type: str = Field(..., pattern="^(book|activity|art)$")
    item_id: str = Field(..., min_length=1, max_length=64)
    domain: str = Field(..., pattern="^(book|phonics|math|science|habit|art|focus)$")
    note: str = Field(default="", max_length=120)


class ChildInterestsIn(BaseModel):
    interests: list[str] = Field(default_factory=list, max_length=12)


@app.get("/api/auth/status")
def auth_status(request: Request, response: Response):
    sess = get_valid_session(request)
    if not sess:
        return {"authenticated": False, "parent_unlocked": False, "children": []}
    maybe_refresh_session_cookie(sess, request, response)
    conn = db.get_conn()
    try:
        kids = []
        for r in conn.execute(
            "SELECT id, name, avatar, birth_year, preferred_lang, interests_json FROM children ORDER BY created_at ASC"
        ):
            item = dict(r)
            item["interests"] = learning_engine.parse_child_interests(item)
            kids.append(item)
    finally:
        conn.close()
    return {
        "authenticated": True,
        "parent_unlocked": is_parent_unlocked(request),
        "device_label": sess["device_label"],
        "is_kid_device": sess["is_kid_device"],
        "children": kids,
    }


@app.post("/api/auth/login")
def auth_login(body: LoginIn, request: Request, response: Response):
    conn = db.get_conn()
    try:
        pw_hash = db.get_setting(conn, "family_password_hash")
        if not db.verify_secret(body.password.strip(), pw_hash):
            raise HTTPException(status_code=401, detail="6 位数字家庭口令不正确，请重试")

        secret = db.get_setting(conn, "session_secret")
        ver = int(db.get_setting(conn, "session_version", "1"))
        ua = (request.headers.get("user-agent") or "")[:240]
        label = (body.device_label or "").strip()[:32] or _guess_device_label(ua)
        sid = secrets.token_hex(12)
        now = int(time.time())
        kid_flag = 1 if body.is_kid_device else 0
        conn.execute(
            "INSERT INTO sessions(id, device_label, user_agent, created_at, last_seen, revoked, is_kid_device) "
            "VALUES(?, ?, ?, ?, ?, 0, ?)",
            (sid, label, ua, now, now, kid_flag),
        )
        conn.commit()
    finally:
        conn.close()

    db.schedule_sync(0)
    _set_session_cookie(response, request, sid, ver, secret)
    return {"ok": True, "device_label": label, "is_kid_device": bool(kid_flag)}


@app.post("/api/auth/logout")
def auth_logout(request: Request, response: Response):
    sess = get_valid_session(request)
    if sess:
        conn = db.get_conn()
        try:
            conn.execute("UPDATE sessions SET revoked = 1 WHERE id = ?", (sess["sid"],))
            conn.commit()
        finally:
            conn.close()
        db.schedule_sync(0)
    response.delete_cookie(COOKIE_SESSION, path="/")
    response.delete_cookie(COOKIE_PARENT, path="/")
    return {"ok": True}


@app.post("/api/auth/parent-unlock")
def parent_unlock(body: ParentUnlockIn, request: Request, response: Response):
    sess = require_family_auth(request)
    conn = db.get_conn()
    try:
        pin_hash = db.get_setting(conn, "parent_pin_hash")
        if not db.verify_secret(body.pin.strip(), pin_hash):
            raise HTTPException(status_code=403, detail="家长 PIN 码不正确")
        secret = db.get_setting(conn, "session_secret")
        ver = int(db.get_setting(conn, "session_version", "1"))
    finally:
        conn.close()

    ptok = _sign_token(
        {"role": "parent", "sid": sess["sid"], "ver": ver, "exp": int(time.time()) + PARENT_TTL_SEC},
        secret,
    )
    response.set_cookie(
        key=COOKIE_PARENT,
        value=ptok,
        max_age=PARENT_TTL_SEC,
        httponly=True,
        secure=_is_secure_request(request),
        samesite="lax",
        path="/",
    )
    return {"ok": True}


@app.post("/api/auth/parent-lock")
def parent_lock(response: Response):
    response.delete_cookie(COOKIE_PARENT, path="/")
    return {"ok": True}


# ==================== Dynamic Content Pack APIs ====================

@app.get("/api/packs")
def list_packs(request: Request):
    require_family_auth(request)
    return {"packs": registry.packs, "activities": list(registry.activities_by_id.values())}


@app.get("/api/activities")
def list_activities(request: Request, domain: str | None = None):
    require_family_auth(request)
    items = list(registry.activities_by_id.values())
    if domain and domain != "all":
        items = [a for a in items if a.get("domain") == domain]
    items.sort(key=lambda a: (str(a.get("domain") or ""), int(a.get("level") or 1), str(a.get("id") or "")))
    return {"activities": items}


@app.get("/api/activities/{activity_id}")
def get_activity(activity_id: str, request: Request):
    require_family_auth(request)
    act = registry.activities_by_id.get(activity_id)
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found")
    return act


@app.get("/api/family/settings")
def get_family_settings(request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        return {
            "eye_rest_min": int(db.get_setting(conn, "eye_rest_min", "20")),
            "daily_limit_min": int(db.get_setting(conn, "daily_limit_min", "45")),
            "bedtime_start": db.get_setting(conn, "bedtime_start", "20:30"),
            "bedtime_end": db.get_setting(conn, "bedtime_end", "07:00"),
            "bedtime_audio_only": db.get_setting(conn, "bedtime_audio_only", "1") == "1",
        }
    finally:
        conn.close()


@app.put("/api/admin/settings")
def admin_update_settings(body: FamilySettingsIn, request: Request):
    require_parent_auth(request)
    bedtime_start = _validate_hhmm(body.bedtime_start, "bedtime_start")
    bedtime_end = _validate_hhmm(body.bedtime_end, "bedtime_end")
    conn = db.get_conn()
    try:
        db.set_setting(conn, "eye_rest_min", str(body.eye_rest_min))
        db.set_setting(conn, "daily_limit_min", str(body.daily_limit_min))
        db.set_setting(conn, "bedtime_start", bedtime_start)
        db.set_setting(conn, "bedtime_end", bedtime_end)
        db.set_setting(conn, "bedtime_audio_only", "1" if body.bedtime_audio_only else "0")
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {
        "ok": True,
        "eye_rest_min": body.eye_rest_min,
        "daily_limit_min": body.daily_limit_min,
        "bedtime_start": bedtime_start,
        "bedtime_end": bedtime_end,
        "bedtime_audio_only": body.bedtime_audio_only,
    }


# ==================== Art Creations API ====================

@app.get("/api/creations")
def list_creations(request: Request, child_id: str | None = None):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        if child_id and child_id != "all":
            rows = conn.execute(
                "SELECT id, child_id, title, caption, lang, created_at FROM creations "
                "WHERE child_id = ? ORDER BY created_at DESC",
                (child_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, child_id, title, caption, lang, created_at FROM creations "
                "ORDER BY created_at DESC"
            ).fetchall()
    finally:
        conn.close()
    items = [
        {
            "id": r["id"],
            "child_id": r["child_id"],
            "title": r["title"],
            "caption": r["caption"],
            "lang": r["lang"],
            "created_at": r["created_at"],
            "image_url": f"/api/creations/{r['id']}/image",
        }
        for r in rows
    ]
    return {"creations": items}


@app.post("/api/creations")
def create_creation(body: CreationIn, request: Request):
    require_family_auth(request)
    title = body.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="作品标题不能为空")

    raw_bytes, ext = _decode_image_data_url(body.image_data_url, max_bytes=MAX_IMAGE_BYTES)
    cid = f"art-{secrets.token_hex(6)}"
    image_rel = f"{cid}.{ext}"
    cdir = _creations_dir()
    cdir.mkdir(parents=True, exist_ok=True)
    target = (cdir / image_rel).resolve()
    if not target.is_relative_to(cdir):
        raise HTTPException(status_code=400, detail="Invalid creation path")
    target.write_bytes(raw_bytes)

    now = int(time.time())
    conn = db.get_conn()
    try:
        valid_kids = {r["id"] for r in conn.execute("SELECT id FROM children")}
        fallback_kid = next(iter(valid_kids), "kid-1")
        resolved_child_id = body.child_id if body.child_id in valid_kids else fallback_kid

        conn.execute(
            "INSERT INTO creations(id, child_id, title, caption, lang, image_rel, created_at) "
            "VALUES(?, ?, ?, ?, ?, ?, ?)",
            (cid, resolved_child_id, title, body.caption.strip(), body.lang, image_rel, now),
        )
        conn.execute(
            "INSERT OR IGNORE INTO reading_events"
            "(event_id, child_id, story_id, page_index, lang, event_type, domain, duration_sec, audio_played, ts, created_at) "
            "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (f"creation-{cid}", resolved_child_id, cid, 0, body.lang, "creation_save", "art", 0.0, 0, now, now),
        )
        reward = learning_engine.record_completion_and_reward(conn, resolved_child_id, cid, "art", now_ts=now)
        conn.commit()
    except Exception:
        target.unlink(missing_ok=True)
        raise
    finally:
        conn.close()

    db.schedule_sync(2.0)
    return {"ok": True, "id": cid, "image_url": f"/api/creations/{cid}/image", "reward": reward}


@app.get("/api/creations/{creation_id}/image")
def get_creation_image(creation_id: str, request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        row = conn.execute("SELECT image_rel FROM creations WHERE id = ?", (creation_id,)).fetchone()
    finally:
        conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Creation not found")

    rel = row["image_rel"]
    parts = Path(rel).parts
    if not parts or any(p in ("..", "") or p.startswith(".") for p in parts):
        raise HTTPException(status_code=404, detail="Creation image not found")

    cdir = _creations_dir()
    target = (cdir / rel).resolve()
    if not target.is_relative_to(cdir) or not target.is_file():
        raise HTTPException(status_code=404, detail="Creation image not found")

    media_type, _ = mimetypes.guess_type(str(target))
    media_type = media_type or ("image/svg+xml" if target.suffix.lower() == ".svg" else "image/png")
    return FileResponse(
        target,
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Robots-Tag": "noindex, nofollow",
        },
    )


@app.delete("/api/creations/{creation_id}")
def delete_creation(creation_id: str, request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        row = conn.execute("SELECT image_rel FROM creations WHERE id = ?", (creation_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Creation not found")
        image_rel = row["image_rel"]
        conn.execute("DELETE FROM creations WHERE id = ?", (creation_id,))
        conn.commit()
    finally:
        conn.close()

    parts = Path(image_rel).parts
    if parts and not any(p in ("..", "") or p.startswith(".") for p in parts):
        cdir = _creations_dir()
        target = (cdir / image_rel).resolve()
        if target.is_relative_to(cdir):
            target.unlink(missing_ok=True)

    db.schedule_sync(2.0)
    return {"ok": True}


@app.get("/data/catalog.json")
def dynamic_catalog(request: Request):
    require_family_auth(request)
    return {
        "spec_version": "1.0",
        "packs": registry.packs,
        "stories": registry.stories_catalog,
    }


@app.get("/data/stories/{story_id}.json")
def dynamic_story(story_id: str, request: Request):
    require_family_auth(request)
    story = registry.stories_by_id.get(story_id)
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
    return story


@app.get("/packs/{pack_id}/{asset_path:path}")
def serve_pack_asset(pack_id: str, asset_path: str, request: Request):
    require_family_auth(request)
    target = registry.resolve_pack_asset(pack_id, asset_path)
    if not target:
        raise HTTPException(status_code=404, detail="Pack asset not found")
    media_type, _ = mimetypes.guess_type(str(target))
    headers = {
        "Cache-Control": "public, max-age=86400",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
    }
    if target.suffix.lower() == ".svg":
        headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    return FileResponse(target, media_type=media_type, headers=headers)


# ==================== Reading Telemetry Ingestion ====================

@app.post("/api/track/batch")
def track_batch(body: TrackBatchIn, request: Request, response: Response):
    sess = require_family_auth(request)
    maybe_refresh_session_cookie(sess, request, response)
    if not body.events:
        return {"ok": True, "accepted": 0, "accepted_ids": [], "rewards": []}

    now = int(time.time())
    accepted_ids = []
    rewards_list: list[dict[str, Any]] = []
    conn = db.get_conn()
    try:
        valid_kids = {r["id"] for r in conn.execute("SELECT id FROM children")}
        fallback_kid = next(iter(valid_kids), "kid-1")
        for ev in body.events:
            cid = ev.child_id if ev.child_id in valid_kids else fallback_kid
            ev_ts = ev.ts if (ev.ts and 1_600_000_000 < ev.ts < now + 86400) else now
            ev_domain = ev.domain or registry.get_domain_for_item(ev.story_id)
            cur = conn.execute(
                "INSERT OR IGNORE INTO reading_events"
                "(event_id, child_id, story_id, page_index, lang, event_type, domain, duration_sec, audio_played, ts, created_at) "
                "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    ev.event_id,
                    cid,
                    ev.story_id,
                    ev.page_index,
                    ev.lang,
                    ev.event_type,
                    ev_domain,
                    round(min(ev.duration_sec, 180.0), 1),
                    ev.audio_played,
                    ev_ts,
                    now,
                ),
            )
            accepted_ids.append(ev.event_id)
            if cur.rowcount == 1 and ev.event_type in ("story_complete", "activity_complete", "offline_mission_done"):
                reward = learning_engine.record_completion_and_reward(conn, cid, ev.story_id, ev_domain, now_ts=ev_ts)
                rewards_list.append(reward)
        conn.commit()
    finally:
        conn.close()

    db.schedule_sync(5.0)
    return {
        "ok": True,
        "accepted": len(accepted_ids),
        "accepted_ids": accepted_ids,
        "rewards": rewards_list,
    }


# ==================== Parent Admin: Children, Sessions, Security ====================

@app.get("/api/admin/children")
def admin_list_children(request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        rows = []
        for r in conn.execute("SELECT * FROM children ORDER BY created_at ASC"):
            item = dict(r)
            item["interests"] = learning_engine.parse_child_interests(item)
            rows.append(item)
    finally:
        conn.close()
    return {"children": rows}


@app.post("/api/admin/children")
def admin_add_child(body: ChildIn, request: Request):
    require_parent_auth(request)
    cid = f"kid-{secrets.token_hex(4)}"
    now = int(time.time())
    conn = db.get_conn()
    try:
        conn.execute(
            "INSERT INTO children(id, name, avatar, birth_year, preferred_lang, created_at) VALUES(?, ?, ?, ?, ?, ?)",
            (cid, body.name.strip(), body.avatar.strip() or "🐼", body.birth_year, body.preferred_lang, now),
        )
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True, "id": cid}


@app.put("/api/admin/children/{child_id}")
def admin_update_child(child_id: str, body: ChildIn, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        cur = conn.execute(
            "UPDATE children SET name = ?, avatar = ?, birth_year = ?, preferred_lang = ? WHERE id = ?",
            (body.name.strip(), body.avatar.strip() or "🐼", body.birth_year, body.preferred_lang, child_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Child not found")
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.delete("/api/admin/children/{child_id}")
def admin_delete_child(child_id: str, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        cnt = conn.execute("SELECT COUNT(*) AS c FROM children").fetchone()["c"]
        if cnt <= 1:
            raise HTTPException(status_code=400, detail="至少需要保留 1 个小朋友档案")
        conn.execute("DELETE FROM children WHERE id = ?", (child_id,))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.get("/api/admin/sessions")
def admin_list_sessions(request: Request):
    sess = require_parent_auth(request)
    conn = db.get_conn()
    try:
        rows = [
            {
                "id": r["id"],
                "device_label": r["device_label"],
                "user_agent": r["user_agent"],
                "created_at": r["created_at"],
                "last_seen": r["last_seen"],
                "is_kid_device": bool(r["is_kid_device"]),
                "is_current": r["id"] == sess["sid"],
            }
            for r in conn.execute("SELECT * FROM sessions WHERE revoked = 0 ORDER BY is_kid_device DESC, last_seen DESC LIMIT 30")
        ]
    finally:
        conn.close()
    return {"sessions": rows}


@app.put("/api/admin/sessions/{sid}/kid-device")
def admin_toggle_kid_device(sid: str, body: KidDeviceToggleIn, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        conn.execute("UPDATE sessions SET is_kid_device = ? WHERE id = ?", (1 if body.is_kid_device else 0, sid))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.delete("/api/admin/sessions/{sid}")
def admin_revoke_session(sid: str, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        conn.execute("UPDATE sessions SET revoked = 1 WHERE id = ?", (sid,))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.post("/api/admin/security/password")
def admin_change_password(body: PasswordChangeIn, request: Request):
    sess = require_parent_auth(request)
    conn = db.get_conn()
    try:
        db.set_setting(conn, "family_password_hash", db.hash_secret(body.new_password.strip()))
        if body.logout_other_devices:
            conn.execute("UPDATE sessions SET revoked = 1 WHERE id != ? AND is_kid_device = 0", (sess["sid"],))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.post("/api/admin/security/pin")
def admin_change_pin(body: PinChangeIn, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        db.set_setting(conn, "parent_pin_hash", db.hash_secret(body.new_pin.strip()))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


@app.post("/api/admin/packs/reload")
def admin_reload_packs(request: Request):
    require_parent_auth(request)
    registry.reload()
    return {
        "ok": True,
        "packs": len(registry.packs),
        "books": len(registry.stories_catalog),
        "activities": len(registry.activities_by_id),
    }


# ==================== Parent & Kid Browser Story Studio API ====================

def _load_creation_image_bytes(creation_id: str) -> tuple[bytes, str]:
    conn = db.get_conn()
    try:
        row = conn.execute("SELECT image_rel FROM creations WHERE id = ?", (creation_id,)).fetchone()
    finally:
        conn.close()
    if not row:
        raise HTTPException(status_code=404, detail=f"未找到画作 {creation_id}")
    rel = row["image_rel"]
    parts = Path(rel).parts
    if not parts or any(p in ("..", "") or p.startswith(".") for p in parts):
        raise HTTPException(status_code=400, detail="无效的画作路径")
    cdir = _creations_dir()
    target = (cdir / rel).resolve()
    if not target.is_relative_to(cdir) or not target.is_file():
        raise HTTPException(status_code=404, detail="画作图片文件不存在")
    ext = target.suffix.lstrip(".").lower() or "png"
    return target.read_bytes(), ext


def _create_studio_book_impl(body: StudioBookIn, *, award_child: bool = False) -> dict[str, Any]:
    clean_title = {
        k: v.strip()[:120]
        for k, v in (body.title or {}).items()
        if k in ("zh", "yue", "en") and isinstance(v, str) and v.strip()
    }
    if not clean_title:
        raise HTTPException(status_code=400, detail="绘本标题至少需要填写中文、粤语或英文中的一种")
    fallback_title = clean_title.get("zh") or clean_title.get("yue") or clean_title.get("en") or "我的小绘本"
    for lg in ("yue", "zh", "en"):
        clean_title.setdefault(lg, fallback_title)

    raw_slug = (body.slug or "").strip().lower()
    sanitized = re.sub(r"[^a-z0-9-]+", "-", raw_slug).strip("-")[:48]
    prefix = "kidbook" if body.source_kind == "kid-art" else "family"
    story_id = sanitized or f"{prefix}-{secrets.token_hex(4)}"

    # Pre-validate all page images & audio payloads before writing files to disk
    prepared_media: list[tuple[bytes, str]] = []
    prepared_audio: list[dict[str, tuple[bytes, str]]] = []
    for idx, page in enumerate(body.pages, start=1):
        if page.creation_id:
            prepared_media.append(_load_creation_image_bytes(page.creation_id))
        elif page.image_data_url:
            raw_bytes, ext = _decode_image_data_url(page.image_data_url, max_bytes=MAX_IMAGE_BYTES)
            prepared_media.append((raw_bytes, ext))
        else:
            svg_str = _generate_studio_svg(page.bg_color, page.emoji, idx)
            prepared_media.append((svg_str.encode("utf-8"), "svg"))

        page_audio_map: dict[str, tuple[bytes, str]] = {}
        for lg, aurl in (page.audio_data_urls or {}).items():
            if lg in ("yue", "zh", "en") and isinstance(aurl, str) and aurl.strip():
                ab, aext, _ = _decode_audio_data_url(aurl.strip(), max_bytes=MAX_AUDIO_BYTES)
                page_audio_map[lg] = (ab, aext)
        prepared_audio.append(page_audio_map)

    pack_id = "family-custom"
    pack_dir = (registry.packs_dir / pack_id).resolve()
    if not pack_dir.is_relative_to(registry.packs_dir):
        raise HTTPException(status_code=400, detail="Invalid pack directory")
    media_dir = pack_dir / "media"
    stories_dir = pack_dir / "stories"
    media_dir.mkdir(parents=True, exist_ok=True)
    stories_dir.mkdir(parents=True, exist_ok=True)

    built_pages: list[dict[str, Any]] = []
    for idx, (page, (raw_bytes, ext), aud_map) in enumerate(zip(body.pages, prepared_media, prepared_audio), start=1):
        fname = f"{story_id}-p{idx:02d}.{ext}"
        (media_dir / fname).write_bytes(raw_bytes)
        img_rel = f"media/{fname}"
        clean_text = {
            k: v.strip()[:500]
            for k, v in (page.text or {}).items()
            if k in ("yue", "zh", "en") and isinstance(v, str) and v.strip()
        }
        if not clean_text:
            clean_text = {
                "yue": f"第 {idx} 頁",
                "zh": f"第 {idx} 页",
                "en": f"Page {idx}",
            }
        else:
            ft = clean_text.get("yue") or clean_text.get("zh") or clean_text.get("en") or ""
            for lg in ("yue", "zh", "en"):
                clean_text.setdefault(lg, ft)
        clean_tip = {
            k: v.strip()[:300]
            for k, v in (page.parent_tip or {}).items()
            if k in ("yue", "zh", "en") and isinstance(v, str) and v.strip()
        }
        audio_rels: dict[str, str] = {}
        # Deduplicate identical voice tracks across languages so we only write one audio file on disk
        written_hashes: dict[str, str] = {}
        for lg, (ab, aext) in aud_map.items():
            h = hashlib.sha256(ab).hexdigest()[:12]
            if h in written_hashes:
                audio_rels[lg] = written_hashes[h]
            else:
                afname = f"{story_id}-p{idx:02d}-{lg}.{aext}"
                (media_dir / afname).write_bytes(ab)
                rel_a = f"media/{afname}"
                written_hashes[h] = rel_a
                audio_rels[lg] = rel_a

        page_obj: dict[str, Any] = {
            "image": img_rel,
            "text": clean_text,
            "audio": audio_rels,
        }
        if clean_tip:
            page_obj["parent_tip"] = clean_tip
        built_pages.append(page_obj)

    cover_rel = built_pages[0]["image"]
    tags = ["family-custom", "kid-art" if body.source_kind == "kid-art" else "studio"]
    author = (body.author_name or "").strip()[:40] or ("小画家宝贝" if body.source_kind == "kid-art" else "Family Studio")
    source_label = "宝贝画作绘本" if body.source_kind == "kid-art" else "家庭绘本工坊"
    story_data = {
        "id": story_id,
        "source_label": source_label,
        "title": clean_title,
        "level": body.level,
        "age_range": [3, 8],
        "tags": tags,
        "cover": cover_rel,
        "attribution": {
            "author": author,
            "license": "CC0-1.0",
        },
        "pages": built_pages,
    }
    story_file = stories_dir / f"{story_id}.json"
    story_file.write_text(json.dumps(story_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    manifest_path = pack_dir / "pack.json"
    if manifest_path.is_file():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            manifest = {}
    else:
        manifest = {}

    manifest.setdefault("title", {"zh": "家庭原创绘本", "yue": "家庭原創繪本", "en": "Family Custom Books"})
    manifest.setdefault(
        "description",
        {
            "zh": "家长与宝贝在家庭工坊创作的专属有声绘本。",
            "yue": "家長同寶貝喺家庭工坊創作嘅專屬有聲繪本。",
            "en": "Custom talking picture books created by your family.",
        },
    )
    manifest.setdefault("languages", ["yue", "zh", "en"])
    manifest.setdefault("age_range", [3, 8])
    manifest.setdefault("level", 1)
    manifest["spec_version"] = "1.0"
    manifest["id"] = pack_id
    manifest["version"] = manifest.get("version", "1.0.0")
    manifest["domain"] = "book"
    manifest["license"] = "CC0-1.0"
    manifest["attribution"] = {"author": "Family Studio"}

    items = [it for it in manifest.get("items", []) if isinstance(it, dict) and it.get("id") != story_id]
    items.insert(
        0,
        {
            "id": story_id,
            "file": f"stories/{story_id}.json",
            "cover": cover_rel,
            "level": body.level,
            "tags": tags,
        },
    )
    manifest["items"] = items
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    registry.reload()

    reward = None
    if award_child:
        now = int(time.time())
        conn = db.get_conn()
        try:
            child_row = _resolve_child_row(conn, body.child_id)
            kid = child_row["id"]
            conn.execute(
                "INSERT OR IGNORE INTO reading_events"
                "(event_id, child_id, story_id, page_index, lang, event_type, domain, duration_sec, audio_played, ts, created_at) "
                "VALUES(?, ?, ?, 0, ?, 'creation_save', 'art', 60, 1, ?, ?)",
                (f"bookpub-{story_id}", kid, story_id, child_row.get("preferred_lang") or "yue", now, now),
            )
            reward = learning_engine.record_completion_and_reward(conn, kid, story_id, "art", now_ts=now)
            conn.commit()
        finally:
            conn.close()
        db.schedule_sync(2.0)

    has_audio_langs = sorted({lg for p in built_pages for lg in (p.get("audio") or {}).keys()})
    return {
        "ok": True,
        "story_id": story_id,
        "pack_id": pack_id,
        "page_count": len(built_pages),
        "audio_langs": has_audio_langs,
        "reward": reward,
    }


@app.post("/api/family/books/from-art")
def family_create_book_from_art(body: StudioBookIn, request: Request):
    require_family_auth(request)
    if body.source_kind != "kid-art":
        body.source_kind = "kid-art"
    return _create_studio_book_impl(body, award_child=True)


@app.post("/api/admin/studio/create-book")
def admin_studio_create_book(body: StudioBookIn, request: Request):
    require_parent_auth(request)
    return _create_studio_book_impl(body, award_child=False)


@app.get("/api/admin/studio/books")
def admin_list_studio_books(request: Request):
    require_parent_auth(request)
    books = [s for s in registry.stories_catalog if s.get("pack_id") == "family-custom"]
    return {"books": books}


@app.delete("/api/admin/studio/books/{story_id}")
def admin_delete_studio_book(story_id: str, request: Request):
    require_parent_auth(request)
    if not re.match(r"^[a-zA-Z0-9_-]{2,64}$", story_id):
        raise HTTPException(status_code=400, detail="Invalid story id")
    pack_dir = (registry.packs_dir / "family-custom").resolve()
    manifest_path = pack_dir / "pack.json"
    if not manifest_path.is_file():
        raise HTTPException(status_code=404, detail="Family studio pack not found")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    items = manifest.get("items", [])
    new_items = [it for it in items if not (isinstance(it, dict) and it.get("id") == story_id)]
    if len(new_items) == len(items):
        raise HTTPException(status_code=404, detail="Book not found")
    manifest["items"] = new_items
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    story_file = (pack_dir / "stories" / f"{story_id}.json").resolve()
    if story_file.is_relative_to(pack_dir):
        story_file.unlink(missing_ok=True)
    media_dir = pack_dir / "media"
    if media_dir.is_dir():
        for mf in media_dir.glob(f"{story_id}-p*"):
            if mf.is_file():
                mf.unlink(missing_ok=True)
    registry.reload()
    return {"ok": True}


# ==================== Parent Analytics Dashboard API ====================

@app.get("/api/admin/dashboard")
def admin_dashboard(request: Request, child_id: str = "all", days: int = 14):
    require_parent_auth(request)
    days = max(1, min(days, 365))
    now_dt = datetime.now(TZ_LOCAL)
    today_str = now_dt.strftime("%Y-%m-%d")
    start_dt = (now_dt - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    start_ts = int(start_dt.timestamp())

    conn = db.get_conn()
    try:
        kids = []
        for r in conn.execute(
            "SELECT id, name, avatar, birth_year, preferred_lang, interests_json FROM children ORDER BY created_at ASC"
        ):
            item = dict(r)
            item["interests"] = learning_engine.parse_child_interests(item)
            kids.append(item)
        kid_map = {k["id"]: k for k in kids}

        where = ["ts >= ?"]
        params: list[Any] = [start_ts]
        if child_id != "all":
            where.append("child_id = ?")
            params.append(child_id)
        where_sql = " AND ".join(where)

        events = [
            dict(r)
            for r in conn.execute(f"SELECT * FROM reading_events WHERE {where_sql} ORDER BY ts DESC", params)
        ]

        streak_where = "1=1" if child_id == "all" else "child_id = ?"
        streak_params = [] if child_id == "all" else [child_id]
        all_ts_rows = conn.execute(f"SELECT ts FROM reading_events WHERE {streak_where}", streak_params).fetchall()

        if child_id == "all":
            creations_count = conn.execute("SELECT COUNT(*) AS c FROM creations").fetchone()["c"]
        else:
            creations_count = conn.execute(
                "SELECT COUNT(*) AS c FROM creations WHERE child_id = ?", (child_id,)
            ).fetchone()["c"]
    finally:
        conn.close()

    active_days = {datetime.fromtimestamp(r["ts"], TZ_LOCAL).strftime("%Y-%m-%d") for r in all_ts_rows}
    streak = 0
    cursor = now_dt.date()
    if cursor.strftime("%Y-%m-%d") not in active_days:
        cursor = cursor - timedelta(days=1)
    while cursor.strftime("%Y-%m-%d") in active_days:
        streak += 1
        cursor = cursor - timedelta(days=1)

    lang_sec = {"yue": 0.0, "zh": 0.0, "en": 0.0}
    lang_pages = {"yue": 0, "zh": 0, "en": 0}
    daily_sec = {(start_dt + timedelta(days=i)).strftime("%Y-%m-%d"): 0.0 for i in range(days)}
    domain_stats = {d: {"sec": 0.0, "completions": 0, "events": 0} for d in ALL_DOMAINS}

    story_stats: dict[str, dict] = {}
    today_sec = 0.0
    total_sec = 0.0
    total_completions = 0
    completed_story_ids = set()

    for ev in events:
        dur = float(ev["duration_sec"] or 0)
        lang = ev["lang"] if ev["lang"] in lang_sec else "yue"
        day_key = datetime.fromtimestamp(ev["ts"], TZ_LOCAL).strftime("%Y-%m-%d")
        ev_domain = ev.get("domain") or registry.get_domain_for_item(ev["story_id"])
        if ev_domain not in domain_stats:
            ev_domain = registry.get_domain_for_item(ev["story_id"])
            if ev_domain not in domain_stats:
                ev_domain = "book"

        total_sec += dur
        if day_key == today_str:
            today_sec += dur
        if day_key in daily_sec:
            daily_sec[day_key] += dur

        lang_sec[lang] += dur
        if ev["event_type"] in ("page_view", "audio_complete"):
            lang_pages[lang] += 1
        if ev["event_type"] == "story_complete":
            total_completions += 1
            completed_story_ids.add(ev["story_id"])

        ds = domain_stats[ev_domain]
        ds["sec"] += dur
        ds["events"] += 1
        if ev["event_type"] in ("story_complete", "activity_complete", "creation_save", "offline_mission_done"):
            ds["completions"] += 1

        sid = ev["story_id"]
        if sid not in story_stats:
            meta = _get_item_meta(sid)
            titles = meta.get("title") or {}
            story_stats[sid] = {
                "story_id": sid,
                "title": titles.get("zh") or titles.get("yue") or titles.get("en") or sid,
                "title_en": titles.get("en") or "",
                "cover": meta.get("cover", ""),
                "level": meta.get("level", 1),
                "domain": ev_domain,
                "duration_sec": 0.0,
                "pages_read": 0,
                "completions": 0,
                "langs": set(),
                "last_ts": 0,
            }
        ss = story_stats[sid]
        ss["duration_sec"] += dur
        if ev["event_type"] in ("page_view", "audio_complete"):
            ss["pages_read"] += 1
        if ev["event_type"] in ("story_complete", "activity_complete"):
            ss["completions"] += 1
        ss["langs"].add(lang)
        ss["last_ts"] = max(ss["last_ts"], ev["ts"])

    top_stories = sorted(story_stats.values(), key=lambda x: (x["duration_sec"], x["pages_read"]), reverse=True)[:10]
    for s in top_stories:
        s["duration_min"] = round(s["duration_sec"] / 60.0, 1)
        s["langs"] = sorted(s["langs"])

    recent = []
    for ev in events[:40]:
        meta = _get_item_meta(ev["story_id"])
        titles = meta.get("title") or {}
        kid = kid_map.get(ev["child_id"], {"name": "宝贝", "avatar": "🐼"})
        ev_domain = ev.get("domain") or registry.get_domain_for_item(ev["story_id"])
        recent.append(
            {
                "ts": ev["ts"],
                "time_str": datetime.fromtimestamp(ev["ts"], TZ_LOCAL).strftime("%m-%d %H:%M"),
                "child_name": kid["name"],
                "child_avatar": kid["avatar"],
                "story_id": ev["story_id"],
                "story_title": titles.get("zh") or titles.get("yue") or titles.get("en") or ev["story_id"],
                "domain": ev_domain,
                "page_index": ev["page_index"],
                "lang": ev["lang"],
                "event_type": ev["event_type"],
                "duration_sec": round(float(ev["duration_sec"] or 0), 1),
            }
        )

    return {
        "children": kids,
        "summary": {
            "today_min": round(today_sec / 60.0, 1),
            "total_min": round(total_sec / 60.0, 1),
            "streak_days": streak,
            "completed_books": len(completed_story_ids),
            "total_completions": total_completions,
            "unique_books_touched": len(story_stats),
            "total_events": len(events),
            "creations_count": creations_count,
            "packs_count": len(registry.packs),
            "activities_count": len(registry.activities_by_id),
        },
        "domains": {
            d: {
                "minutes": round(domain_stats[d]["sec"] / 60.0, 1),
                "completions": domain_stats[d]["completions"],
                "events": domain_stats[d]["events"],
            }
            for d in ALL_DOMAINS
        },
        "languages": {
            lang: {
                "minutes": round(lang_sec[lang] / 60.0, 1),
                "pages": lang_pages[lang],
                "pct": round((lang_sec[lang] / total_sec * 100.0), 1) if total_sec > 0 else 0.0,
            }
            for lang in ("yue", "zh", "en")
        },
        "daily_trend": [
            {"date": d, "label": d[5:], "minutes": round(sec / 60.0, 1)}
            for d, sec in sorted(daily_sec.items())
        ],
        "top_stories": top_stories,
        "recent": recent,
    }


@app.get("/api/admin/export.csv")
def admin_export_csv(request: Request, child_id: str = "all"):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        kids = {r["id"]: r["name"] for r in conn.execute("SELECT id, name FROM children")}
        if child_id == "all":
            rows = conn.execute("SELECT * FROM reading_events ORDER BY ts DESC").fetchall()
        else:
            rows = conn.execute("SELECT * FROM reading_events WHERE child_id = ? ORDER BY ts DESC", (child_id,)).fetchall()
    finally:
        conn.close()

    buf = io.StringIO()
    buf.write("﻿")
    writer = csv.writer(buf)
    writer.writerow(["时间", "小朋友", "绘本ID", "绘本名称", "页码", "语言", "事件", "时长(秒)"])
    for r in rows:
        meta = _get_item_meta(r["story_id"])
        titles = meta.get("title") or {}
        title = titles.get("zh") or titles.get("yue") or titles.get("en") or r["story_id"]
        tstr = datetime.fromtimestamp(r["ts"], TZ_LOCAL).strftime("%Y-%m-%d %H:%M:%S")
        writer.writerow([tstr, kids.get(r["child_id"], r["child_id"]), r["story_id"], title, r["page_index"], r["lang"], r["event_type"], r["duration_sec"]])

    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="littlestudy-reading-log.csv"'},
    )


# ==================== Learning Center & Garden APIs ====================

@app.get("/api/learning/plan")
def learning_daily_plan(request: Request, response: Response, child_id: str | None = None):
    sess = require_family_auth(request)
    maybe_refresh_session_cookie(sess, request, response)
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, child_id)
        return learning_engine.compute_daily_plan(
            conn,
            child_row,
            registry.stories_catalog,
            list(registry.activities_by_id.values()),
            TZ_LOCAL,
        )
    finally:
        conn.close()


@app.post("/api/learning/garden/water")
def learning_garden_water(body: GardenWaterIn, request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, body.child_id)
        result = learning_engine.water_garden_tree(conn, child_row["id"])
    finally:
        conn.close()
    if result.get("ok"):
        db.schedule_sync(2.0)
    return result


@app.put("/api/learning/garden/stickers")
def learning_garden_stickers(body: GardenStickersIn, request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, body.child_id)
        garden = learning_engine.save_placed_stickers(
            conn,
            child_row["id"],
            [p.model_dump() for p in body.placed],
        )
    finally:
        conn.close()
    db.schedule_sync(2.0)
    return {"ok": True, "garden": garden}


@app.put("/api/family/child/{child_id}/interests")
def update_child_interests(child_id: str, body: ChildInterestsIn, request: Request):
    require_family_auth(request)
    cleaned: list[str] = []
    seen: set[str] = set()
    for raw_id in body.interests:
        iid = str(raw_id or "").strip()
        if iid in learning_engine.INTEREST_BY_ID and iid not in seen:
            cleaned.append(iid)
            seen.add(iid)
            if len(cleaned) >= learning_engine.MAX_CHILD_INTERESTS:
                break
    if not cleaned:
        raise HTTPException(status_code=400, detail="请至少选择 1 个有效的兴趣标签（最多 4 个）")

    conn = db.get_conn()
    try:
        cur = conn.execute(
            "UPDATE children SET interests_json = ? WHERE id = ?",
            (json.dumps(cleaned, separators=(",", ":")), child_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Child not found")
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(2.0)
    return {"ok": True, "interests": cleaned}


@app.get("/api/admin/insights")
def admin_weekly_insights(request: Request, child_id: str | None = None):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, child_id)
        result = learning_engine.compute_weekly_insights(
            conn,
            child_row,
            registry.stories_by_id,
            registry.activities_by_id,
            TZ_LOCAL,
        )
    finally:
        conn.close()

    available_items: list[dict[str, Any]] = []
    for story in registry.stories_catalog:
        available_items.append(
            {
                "item_type": "book",
                "item_id": story["id"],
                "domain": "book",
                "title": story.get("title", {}),
                "level": story.get("level", 1),
                "emoji": "📖",
            }
        )
    sorted_acts = sorted(
        registry.activities_by_id.values(),
        key=lambda a: (str(a.get("domain") or ""), int(a.get("level") or 1), str(a.get("id") or "")),
    )
    for act in sorted_acts:
        dom = str(act.get("domain") or "book")
        available_items.append(
            {
                "item_type": "activity",
                "item_id": act["id"],
                "domain": dom,
                "title": act.get("title", {}),
                "level": act.get("level", 1),
                "emoji": str(act.get("emoji") or act.get("icon") or learning_engine.domain_emoji(dom)),
            }
        )
    available_items.append(
        {
            "item_type": "art",
            "item_id": learning_engine.ART_STUDIO_ITEM_ID,
            "domain": "art",
            "title": dict(learning_engine.ART_STUDIO_TITLE),
            "level": 1,
            "emoji": "🎨",
        }
    )

    result["available_items"] = available_items
    return result


class WeeklyReportNoteIn(BaseModel):
    child_id: str | None = None
    iso_week: str = Field(min_length=7, max_length=10)
    note: str = Field(default="", max_length=180)


@app.get("/api/admin/weekly-report")
def admin_weekly_report(
    request: Request,
    child_id: str | None = None,
    mode: str = "rolling",
    week_offset: int = 0,
):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        kids = [
            dict(r)
            for r in conn.execute(
                "SELECT id, name, avatar, birth_year, preferred_lang FROM children ORDER BY created_at ASC"
            )
        ]
        child_row = _resolve_child_row(conn, child_id)
        report = learning_engine.compute_weekly_report_card(
            conn,
            child_row,
            registry.stories_by_id,
            registry.activities_by_id,
            TZ_LOCAL,
            mode=mode,
            week_offset=week_offset,
        )
    finally:
        conn.close()
    report["children"] = kids
    return report


@app.put("/api/admin/weekly-report/note")
def admin_save_weekly_report_note(body: WeeklyReportNoteIn, request: Request):
    require_parent_auth(request)
    iso_week = body.iso_week.strip()
    if not re.match(r"^\d{4}-W\d{2}$", iso_week):
        raise HTTPException(status_code=400, detail="周次格式无效（应为 YYYY-WNN）")
    clean_note = body.note.strip()[:180]
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, body.child_id)
        key = f"weekly_note:{child_row['id']}:{iso_week}"
        if clean_note:
            db.set_setting(conn, key, clean_note)
        else:
            conn.execute("DELETE FROM settings WHERE key = ?", (key,))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True, "child_id": child_row["id"], "iso_week": iso_week, "note": clean_note}


@app.post("/api/admin/assignments")
def admin_create_assignment(body: ParentAssignmentIn, request: Request):
    require_parent_auth(request)
    aid = f"asgn-{secrets.token_hex(6)}"
    now = int(time.time())
    conn = db.get_conn()
    try:
        child_row = _resolve_child_row(conn, body.child_id)
        conn.execute(
            "INSERT INTO parent_assignments"
            "(id, child_id, item_type, item_id, domain, note, status, created_at, completed_at) "
            "VALUES(?, ?, ?, ?, ?, ?, 'pending', ?, 0)",
            (aid, child_row["id"], body.item_type, body.item_id.strip(), body.domain, body.note.strip(), now),
        )
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True, "id": aid}


@app.delete("/api/admin/assignments/{aid}")
def admin_delete_assignment(aid: str, request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        conn.execute("DELETE FROM parent_assignments WHERE id = ?", (aid,))
        conn.commit()
    finally:
        conn.close()
    db.schedule_sync(0)
    return {"ok": True}


# ==================== Pages & Protected Static Web Assets ====================

PUBLIC_FILES = {"login.html", "styles.css", "icon.svg", "manifest.webmanifest"}


@app.get("/login")
def login_page(request: Request):
    if get_valid_session(request):
        return RedirectResponse("/", status_code=302)
    return FileResponse(WEB_DIR / "login.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


class AiConfigIn(BaseModel):
    base_url: str = Field(default="", max_length=240)
    api_key: str = Field(default="", max_length=240)
    model: str = Field(default="gpt-4o-mini", max_length=80)
    clear_key: bool = False


class AiGenerateBookIn(BaseModel):
    topic: str = Field(min_length=1, max_length=80)
    child_id: str | None = Field(default=None, max_length=40)
    child_name: str | None = Field(default=None, max_length=24)
    hero_emoji: str | None = Field(default=None, max_length=8)
    level: int = Field(default=1, ge=1, le=3)
    page_count: int = Field(default=4, ge=4, le=8)
    use_llm: bool = True
    auto_publish: bool = False
    auto_tts: bool = False


def _load_ai_db_settings(conn) -> dict[str, str]:
    return {
        "ai_base_url": db.get_setting(conn, "ai_base_url"),
        "ai_api_key": db.get_setting(conn, "ai_api_key"),
        "ai_model": db.get_setting(conn, "ai_model"),
    }


@app.get("/api/admin/ai/status")
def admin_ai_status(request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        cfg = story_ai.resolve_ai_config(_load_ai_db_settings(conn))
    finally:
        conn.close()
    return {
        "configured": bool(cfg["base_url"]),
        "base_url": cfg["base_url"],
        "model": cfg["model"],
        "api_key_masked": story_ai.mask_api_key(cfg["api_key"]),
        "presets": story_ai.PRESET_INSPIRATIONS,
    }


@app.put("/api/admin/ai/config")
def admin_ai_config(body: AiConfigIn, request: Request):
    require_parent_auth(request)
    clean_url = body.base_url.strip()
    if clean_url and not story_ai._is_safe_ai_base_url(clean_url):
        raise HTTPException(status_code=400, detail="AI 接口地址无效（仅支持安全的 http/https 地址）")
    clean_model = (body.model or "gpt-4o-mini").strip()[:80] or "gpt-4o-mini"
    conn = db.get_conn()
    try:
        db.set_setting(conn, "ai_base_url", clean_url)
        db.set_setting(conn, "ai_model", clean_model)
        if body.clear_key:
            db.set_setting(conn, "ai_api_key", "")
        elif body.api_key.strip():
            db.set_setting(conn, "ai_api_key", body.api_key.strip())
        conn.commit()
        cfg = story_ai.resolve_ai_config(_load_ai_db_settings(conn))
    finally:
        conn.close()
    db.schedule_sync(1.0)
    return {
        "ok": True,
        "configured": bool(cfg["base_url"]),
        "base_url": cfg["base_url"],
        "model": cfg["model"],
        "api_key_masked": story_ai.mask_api_key(cfg["api_key"]),
    }


@app.post("/api/admin/studio/ai-generate")
def admin_studio_ai_generate(body: AiGenerateBookIn, request: Request):
    require_parent_auth(request)
    topic = body.topic.strip()
    if not topic:
        raise HTTPException(status_code=400, detail="请输入绘本主题")
    conn = db.get_conn()
    try:
        ai_settings = _load_ai_db_settings(conn)
        child_row = _resolve_child_row(conn, body.child_id) if body.child_id else _resolve_child_row(conn, None)
    finally:
        conn.close()

    kid_name = (body.child_name or (child_row["name"] if child_row else "宝贝")).strip() or "宝贝"
    hero = (body.hero_emoji or (child_row["avatar"] if child_row else "🐼")).strip() or "🐼"

    draft = story_ai.generate_trilingual_book(
        topic=topic,
        child_name=kid_name,
        hero_emoji=hero,
        level=body.level,
        page_count=body.page_count,
        use_llm=body.use_llm,
        db_settings=ai_settings,
    )

    if body.auto_publish:
        pub_body = StudioBookIn(
            title=draft["title"],
            level=draft["level"],
            child_id=child_row["id"] if child_row else None,
            author_name=kid_name,
            source_kind="family-studio",
            pages=[
                StudioPageIn(
                    emoji=p.get("emoji") or "✨",
                    bg_color=p.get("bg_color") or "#FFF5E6",
                    text=p.get("text") or {},
                    parent_tip=p.get("parent_tip") or {},
                    image_data_url=p.get("image_data_url"),
                )
                for p in draft["pages"]
            ],
        )
        pub_res = _create_studio_book_impl(pub_body)
        draft["published"] = True
        draft["story_id"] = pub_res["story_id"]
        if body.auto_tts:
            try:
                tts_res = _synthesize_studio_book_impl(pub_res["story_id"], ["yue", "zh", "en"], overwrite=False)
                draft["tts_generated"] = tts_res["generated"]
                draft["audio_langs"] = tts_res["audio_langs"]
                if tts_res.get("errors"):
                    draft["tts_error"] = tts_res["errors"][0]
            except HTTPException as exc:
                draft["tts_generated"] = 0
                draft["tts_error"] = str(exc.detail)
            except Exception as exc:
                draft["tts_generated"] = 0
                draft["tts_error"] = str(exc)
    else:
        draft["published"] = False

    return draft


class PackImportUploadIn(BaseModel):
    filename: str = Field(default="pack.zip", max_length=120)
    zip_base64: str = Field(min_length=16, max_length=18_000_000)


class PackImportUrlIn(BaseModel):
    url: str = Field(min_length=8, max_length=500)


def _install_validated_pack(zip_bytes: bytes, source_url: str = "") -> dict[str, Any]:
    try:
        manifest, clean_zip = pack_manager.validate_and_normalize_pack_zip(
            zip_bytes, bundled_ids=set(registry.bundled_ids)
        )
    except pack_manager.PackImportError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    pack_id = manifest["id"]
    now = int(time.time())
    pack_manager.materialize_pack(pack_id, clean_zip, _imported_packs_dir())

    conn = db.get_conn()
    try:
        conn.execute(
            """
            INSERT INTO imported_packs(id, manifest_json, zip_blob, source_url, installed_at)
            VALUES(?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                manifest_json = excluded.manifest_json,
                zip_blob = excluded.zip_blob,
                source_url = excluded.source_url,
                installed_at = excluded.installed_at
            """,
            (pack_id, json.dumps(manifest, ensure_ascii=False), clean_zip, source_url[:500], now),
        )
        conn.commit()
    finally:
        conn.close()

    registry.extra_dirs = [_imported_packs_dir()]
    registry.reload()
    db.schedule_sync(1.0)
    return {
        "ok": True,
        "pack_id": pack_id,
        "title": manifest.get("title", {}),
        "domain": manifest.get("domain", "book"),
        "license": manifest.get("license", ""),
        "item_count": len(manifest.get("items", [])),
        "total_packs": len(registry.packs),
        "total_books": len(registry.stories_catalog),
        "total_activities": len(registry.activities_by_id),
    }


@app.get("/api/admin/packs")
def admin_list_packs(request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        imported_meta = {
            r["id"]: {"source_url": r["source_url"], "installed_at": r["installed_at"]}
            for r in conn.execute("SELECT id, source_url, installed_at FROM imported_packs")
        }
    finally:
        conn.close()

    out = []
    for p in registry.packs:
        item = dict(p)
        im = imported_meta.get(p["id"])
        item["imported"] = bool(im) or not bool(p.get("bundled", True))
        item["source_url"] = im["source_url"] if im else ""
        item["installed_at"] = im["installed_at"] if im else 0
        out.append(item)
    return {
        "packs": out,
        "total_books": len(registry.stories_catalog),
        "total_activities": len(registry.activities_by_id),
    }


@app.post("/api/admin/packs/import-upload")
def admin_import_pack_upload(body: PackImportUploadIn, request: Request):
    require_parent_auth(request)
    raw_b64 = body.zip_base64.strip()
    if "," in raw_b64[:80] and raw_b64.startswith("data:"):
        raw_b64 = raw_b64.split(",", 1)[1]
    try:
        zip_bytes = base64.b64decode(raw_b64, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="无效的 .zip 文件编码")
    return _install_validated_pack(zip_bytes, source_url=f"upload:{body.filename}")


@app.post("/api/admin/packs/import-url")
def admin_import_pack_url(body: PackImportUrlIn, request: Request):
    require_parent_auth(request)
    try:
        zip_bytes = pack_manager.download_pack_zip_from_url(body.url)
    except pack_manager.PackImportError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return _install_validated_pack(zip_bytes, source_url=body.url.strip())


@app.delete("/api/admin/packs/{pack_id}")
def admin_delete_pack(pack_id: str, request: Request):
    require_parent_auth(request)
    if pack_id in registry.bundled_ids:
        raise HTTPException(status_code=400, detail="内置官方内容包不可删除")
    conn = db.get_conn()
    try:
        cur = conn.execute("DELETE FROM imported_packs WHERE id = ?", (pack_id,))
        conn.commit()
        deleted = cur.rowcount
    finally:
        conn.close()
    if not deleted:
        raise HTTPException(status_code=404, detail="未找到该社区导入内容包")
    pack_manager.remove_materialized_pack(pack_id, _imported_packs_dir())
    registry.reload()
    db.schedule_sync(1.0)
    return {
        "ok": True,
        "pack_id": pack_id,
        "total_packs": len(registry.packs),
        "total_books": len(registry.stories_catalog),
        "total_activities": len(registry.activities_by_id),
    }


@app.get("/api/admin/packs/{pack_id}/export.zip")
def admin_export_pack_zip(pack_id: str, request: Request):
    require_parent_auth(request)
    pdir = registry.pack_dirs.get(pack_id)
    if not pdir or not pdir.is_dir():
        raise HTTPException(status_code=404, detail="内容包不存在")
    try:
        data = pack_manager.export_pack_dir_to_zip(pdir)
    except pack_manager.PackImportError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    safe_name = re.sub(r"[^a-zA-Z0-9_-]+", "_", pack_id)
    return Response(
        content=data,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.zip"'},
    )


@app.get("/api/admin/studio/export-pack.zip")
def admin_export_studio_pack_zip(request: Request):
    require_parent_auth(request)
    fam_dir = registry.pack_dirs.get("family-custom")
    if not fam_dir or not (fam_dir / "pack.json").is_file():
        raise HTTPException(status_code=404, detail="当前还没有可导出的家庭原创绘本")
    books = [
        registry.stories_by_id[st["id"]]
        for st in registry.stories_catalog
        if st.get("pack_id") == "family-custom" and st["id"] in registry.stories_by_id
    ]
    if not books:
        raise HTTPException(status_code=404, detail="当前还没有可导出的家庭原创绘本")

    def _loader(asset_url: str) -> bytes | None:
        prefix = "packs/family-custom/"
        rel = asset_url[len(prefix):] if asset_url.startswith(prefix) else asset_url.lstrip("/")
        fp = (fam_dir / rel).resolve()
        if str(fp).startswith(str(fam_dir.resolve())) and fp.is_file():
            return fp.read_bytes()
        return None

    data = pack_manager.export_family_books_to_pack_zip(books, _loader)
    return Response(
        content=data,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="family-shared-stories.zip"'},
    )


# ==================== v1.11 One-Click Trilingual Neural Voice Synthesis ====================

class TtsConfigIn(BaseModel):
    provider: str = Field(default="edge", max_length=20)
    voice_yue: str = Field(default="", max_length=64)
    voice_zh: str = Field(default="", max_length=64)
    voice_en: str = Field(default="", max_length=64)
    rate: str = Field(default="-8%", max_length=12)
    base_url: str = Field(default="", max_length=240)
    api_key: str = Field(default="", max_length=240)
    model: str = Field(default="tts-1", max_length=80)
    openai_voice: str = Field(default="nova", max_length=40)
    clear_key: bool = False


class TtsPreviewIn(BaseModel):
    lang: str = Field(default="yue", max_length=10)
    text: str = Field(default="", max_length=240)
    voice: str = Field(default="", max_length=64)


class SynthesizeAudioIn(BaseModel):
    langs: list[str] = Field(default_factory=lambda: ["yue", "zh", "en"])
    overwrite: bool = False


def _load_tts_db_settings(conn) -> dict[str, str]:
    keys = (
        "tts_provider",
        "tts_voice_yue",
        "tts_voice_zh",
        "tts_voice_en",
        "tts_rate",
        "tts_base_url",
        "tts_api_key",
        "tts_model",
        "tts_openai_voice",
        "ai_base_url",
        "ai_api_key",
    )
    return {k: db.get_setting(conn, k) for k in keys}


def _tts_status_payload(cfg: dict[str, Any]) -> dict[str, Any]:
    return {
        "provider": cfg["provider"],
        "edge_available": cfg["edge_available"],
        "ready": cfg["ready"],
        "voices": cfg["voices"],
        "rate": cfg["rate"],
        "base_url": cfg["base_url"],
        "model": cfg["model"],
        "openai_voice": cfg["openai_voice"],
        "api_key_masked": tts_engine.mask_api_key(cfg["api_key"]),
        "voice_catalog": tts_engine.VOICE_CATALOG,
        "openai_voices": tts_engine.OPENAI_VOICE_OPTIONS,
        "samples": tts_engine.PREVIEW_SAMPLES,
    }


def _get_resolved_tts_cfg() -> dict[str, Any]:
    conn = db.get_conn()
    try:
        return tts_engine.resolve_tts_config(_load_tts_db_settings(conn))
    finally:
        conn.close()


def _synthesize_studio_book_impl(story_id: str, langs: list[str], overwrite: bool = False) -> dict[str, Any]:
    if not re.match(r"^[a-zA-Z0-9_-]{3,80}$", story_id):
        raise HTTPException(status_code=400, detail="无效的绘本 ID")
    pack_dir = registry.packs_dir / "family-custom"
    story_file = pack_dir / "stories" / f"{story_id}.json"
    if not story_file.is_file():
        raise HTTPException(status_code=404, detail="未找到该家庭原创绘本")

    story_data = json.loads(story_file.read_text(encoding="utf-8"))
    pages = story_data.get("pages") or []
    if not pages:
        raise HTTPException(status_code=400, detail="绘本内容为空")

    cfg = _get_resolved_tts_cfg()
    res = tts_engine.synthesize_story_pages(pages, langs, cfg, overwrite=overwrite)
    if res["generated"] == 0 and res["errors"]:
        raise HTTPException(status_code=502, detail=res["errors"][0])

    media_dir = pack_dir / "media"
    media_dir.mkdir(parents=True, exist_ok=True)
    for (pidx, lg), clip in res["clips"].items():
        afname = f"{story_id}-p{pidx + 1:02d}-{lg}-tts.mp3"
        (media_dir / afname).write_bytes(clip["bytes"])
        pg = pages[pidx]
        if not isinstance(pg.get("audio"), dict):
            pg["audio"] = {}
        pg["audio"][lg] = f"media/{afname}"
        if clip.get("words"):
            if not isinstance(pg.get("words"), dict):
                pg["words"] = {}
            pg["words"][lg] = clip["words"]

    story_file.write_text(json.dumps(story_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    registry.reload()

    audio_langs = sorted({
        lg for p in pages for lg, v in (p.get("audio") or {}).items() if v
    })
    return {
        "ok": True,
        "story_id": story_id,
        "generated": res["generated"],
        "skipped": res["skipped"],
        "audio_langs": audio_langs,
        "errors": res["errors"][:5],
    }


@app.get("/api/admin/tts/status")
def admin_tts_status(request: Request):
    require_parent_auth(request)
    return _tts_status_payload(_get_resolved_tts_cfg())


@app.put("/api/admin/tts/config")
def admin_tts_config(body: TtsConfigIn, request: Request):
    require_parent_auth(request)
    prov = (body.provider or "edge").strip().lower()
    if prov not in ("edge", "openai"):
        raise HTTPException(status_code=400, detail="仅支持 edge 或 openai 语音合成引擎")
    clean_url = body.base_url.strip()
    if clean_url and not tts_engine._is_safe_tts_base_url(clean_url):
        raise HTTPException(status_code=400, detail="语音接口地址无效（仅支持安全的 http/https 地址）")

    conn = db.get_conn()
    try:
        db.set_setting(conn, "tts_provider", prov)
        if body.voice_yue.strip():
            db.set_setting(conn, "tts_voice_yue", tts_engine._clean_voice(body.voice_yue, tts_engine.DEFAULT_VOICES["yue"]))
        if body.voice_zh.strip():
            db.set_setting(conn, "tts_voice_zh", tts_engine._clean_voice(body.voice_zh, tts_engine.DEFAULT_VOICES["zh"]))
        if body.voice_en.strip():
            db.set_setting(conn, "tts_voice_en", tts_engine._clean_voice(body.voice_en, tts_engine.DEFAULT_VOICES["en"]))
        db.set_setting(conn, "tts_rate", tts_engine._clean_rate(body.rate))
        db.set_setting(conn, "tts_base_url", clean_url)
        db.set_setting(conn, "tts_model", (body.model or "tts-1").strip()[:80] or "tts-1")
        db.set_setting(conn, "tts_openai_voice", tts_engine._clean_voice(body.openai_voice, "nova"))
        if body.clear_key:
            db.set_setting(conn, "tts_api_key", "")
        elif body.api_key.strip():
            db.set_setting(conn, "tts_api_key", body.api_key.strip())
        conn.commit()
        cfg = tts_engine.resolve_tts_config(_load_tts_db_settings(conn))
    finally:
        conn.close()
    db.schedule_sync(1.0)
    payload = _tts_status_payload(cfg)
    payload["ok"] = True
    return payload


@app.post("/api/admin/tts/preview")
def admin_tts_preview(body: TtsPreviewIn, request: Request):
    require_parent_auth(request)
    lg = body.lang if body.lang in ("yue", "zh", "en") else "yue"
    text = (body.text or "").strip() or tts_engine.PREVIEW_SAMPLES[lg]
    cfg = _get_resolved_tts_cfg()
    try:
        audio_bytes, _words = tts_engine.synthesize_clip(text, lg, cfg, voice_override=body.voice or None)
    except tts_engine.TTSSynthesisError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    return Response(content=audio_bytes, media_type="audio/mpeg", headers={"Cache-Control": "no-store"})


@app.post("/api/admin/studio/books/{story_id}/synthesize-audio")
def admin_studio_synthesize_book(story_id: str, body: SynthesizeAudioIn, request: Request):
    require_parent_auth(request)
    return _synthesize_studio_book_impl(story_id, body.langs, overwrite=body.overwrite)


@app.post("/api/admin/packs/{pack_id}/synthesize-audio")
def admin_pack_synthesize_audio(pack_id: str, body: SynthesizeAudioIn, request: Request):
    require_parent_auth(request)
    if pack_id in registry.bundled_ids:
        raise HTTPException(status_code=400, detail="内置官方内容包不支持直接覆写配音")
    pdir = registry.pack_dirs.get(pack_id)
    if not pdir or not (pdir / "pack.json").is_file():
        raise HTTPException(status_code=404, detail="未找到该社区内容包")
    manifest = json.loads((pdir / "pack.json").read_text(encoding="utf-8"))
    if manifest.get("domain") != "book":
        raise HTTPException(status_code=400, detail="当前仅支持为绘本类内容包合成三语配音")

    cfg = _get_resolved_tts_cfg()
    media_dir = pdir / "media"
    media_dir.mkdir(parents=True, exist_ok=True)
    total_gen = 0
    total_skip = 0
    all_errors: list[str] = []

    for it in (manifest.get("items") or [])[:12]:
        rel_file = str(it.get("file") or "").lstrip("/")
        if not rel_file:
            continue
        sfile = (pdir / rel_file).resolve()
        if not sfile.is_relative_to(pdir.resolve()) or not sfile.is_file():
            continue
        sdata = json.loads(sfile.read_text(encoding="utf-8"))
        sid = str(sdata.get("id") or it.get("id") or "story")
        safe_sid = re.sub(r"[^a-zA-Z0-9_-]+", "_", sid)
        pages = sdata.get("pages") or []
        res = tts_engine.synthesize_story_pages(pages, body.langs, cfg, overwrite=body.overwrite)
        total_gen += res["generated"]
        total_skip += res["skipped"]
        all_errors.extend(res["errors"])
        for (pidx, lg), clip in res["clips"].items():
            afname = f"{safe_sid}-p{pidx + 1:02d}-{lg}-tts.mp3"
            (media_dir / afname).write_bytes(clip["bytes"])
            pg = pages[pidx]
            if not isinstance(pg.get("audio"), dict):
                pg["audio"] = {}
            pg["audio"][lg] = f"media/{afname}"
            if clip.get("words"):
                if not isinstance(pg.get("words"), dict):
                    pg["words"] = {}
                pg["words"][lg] = clip["words"]
        if res["generated"] > 0:
            sfile.write_text(json.dumps(sdata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if total_gen == 0 and all_errors:
        raise HTTPException(status_code=502, detail=all_errors[0])

    # Re-persist updated pack zip into SQLite so synthesized MP3s survive container restarts
    if total_gen > 0:
        updated_zip = pack_manager.export_pack_dir_to_zip(pdir)
        conn = db.get_conn()
        try:
            conn.execute("UPDATE imported_packs SET zip_blob = ? WHERE id = ?", (updated_zip, pack_id))
            conn.commit()
        finally:
            conn.close()
        registry.reload()
        db.schedule_sync(1.0)

    return {
        "ok": True,
        "pack_id": pack_id,
        "generated": total_gen,
        "skipped": total_skip,
        "errors": all_errors[:5],
    }


@app.get("/api/family/print-kit")
def family_print_kit(request: Request):
    require_family_auth(request)
    conn = db.get_conn()
    try:
        kids = []
        for r in conn.execute(
            "SELECT id, name, avatar, birth_year, preferred_lang, interests_json FROM children ORDER BY created_at ASC"
        ):
            item = dict(r)
            item["interests"] = learning_engine.parse_child_interests(item)
            kids.append(item)
    finally:
        conn.close()

    phonics_cards: list[dict[str, Any]] = []
    seen_words: set[str] = set()
    for act in registry.activities_by_id.values():
        if act.get("domain") == "phonics":
            for rnd in act.get("rounds") or []:
                if isinstance(rnd, dict) and isinstance(rnd.get("word"), dict):
                    en_w = str(rnd["word"].get("en") or "").strip()
                    key = en_w.lower()
                    if key and key in seen_words:
                        continue
                    if key:
                        seen_words.add(key)
                    phon = rnd.get("phonetic") or {}
                    sound_str = ""
                    if isinstance(phon, dict):
                        sound_str = str(phon.get("en") or phon.get("yue") or "")
                    elif isinstance(phon, str):
                        sound_str = phon
                    phonics_cards.append(
                        {
                            "emoji": rnd.get("emoji") or "🔤",
                            "letter": (en_w[:1].upper() if en_w else ""),
                            "word": rnd.get("word") or {},
                            "sound": sound_str or str(rnd.get("sound") or ""),
                        }
                    )

    return {
        "children": kids,
        "weekly_theme": learning_engine.get_current_weekly_theme(datetime.now(TZ_LOCAL)),
        "all_themes": learning_engine.WEEKLY_THEMES,
        "phonics_cards": phonics_cards[:32],
    }


@app.get("/dashboard")
def dashboard_page(request: Request):
    if not get_valid_session(request):
        return RedirectResponse("/login?next=/dashboard", status_code=302)
    return FileResponse(WEB_DIR / "dashboard.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


@app.get("/print")
def print_studio_page(request: Request):
    if not get_valid_session(request):
        return RedirectResponse("/login?next=/print", status_code=302)
    return FileResponse(WEB_DIR / "print.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


@app.get("/report")
def weekly_report_page(request: Request):
    if not get_valid_session(request):
        return RedirectResponse("/login?next=/report", status_code=302)
    return FileResponse(WEB_DIR / "report.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


@app.get("/")
def root_page(request: Request):
    sess = get_valid_session(request)
    if not sess:
        return RedirectResponse("/login", status_code=302)
    resp = FileResponse(WEB_DIR / "index.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})
    maybe_refresh_session_cookie(sess, request, resp)
    return resp


@app.get("/{file_path:path}")
def serve_static(file_path: str, request: Request):
    clean = file_path.lstrip("/")
    if not clean:
        return root_page(request)

    parts = Path(clean).parts
    if any(p.startswith(".") or p in ("..", "") for p in parts):
        raise HTTPException(status_code=404, detail="Not found")

    if clean not in PUBLIC_FILES:
        if not get_valid_session(request):
            if clean.endswith(".html") or "." not in parts[-1]:
                return RedirectResponse("/login", status_code=302)
            raise HTTPException(status_code=401, detail="Not authenticated")

    target = (WEB_DIR / clean).resolve()
    if not str(target).startswith(str(WEB_DIR)) or not target.is_file():
        raise HTTPException(status_code=404, detail="Not found")

    headers = {"X-Robots-Tag": "noindex, nofollow"}
    headers["Cache-Control"] = "no-cache" if clean == "sw.js" else "public, max-age=60"
    media_type, _ = mimetypes.guess_type(str(target))
    if clean.endswith(".webmanifest"):
        media_type = "application/manifest+json"
    return FileResponse(target, media_type=media_type, headers=headers)
