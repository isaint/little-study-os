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
import secrets
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, RedirectResponse, StreamingResponse
from pydantic import BaseModel, Field

import db
from pack_loader import PackRegistry

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = Path(os.environ.get("SF_WEB_DIR", str(ROOT_DIR / "apps" / "web"))).resolve()
COOKIE_SESSION = "sf_session"
COOKIE_PARENT = "sf_parent"
SESSION_TTL_SEC = 365 * 24 * 3600    # 365 days + automatic sliding refresh
REFRESH_WINDOW_SEC = 358 * 24 * 3600 # Refresh whenever >7 days elapsed since last issue
PARENT_TTL_SEC = 2 * 3600            # 2 hours for parent dashboard
TZ_LOCAL = timezone(timedelta(hours=int(os.environ.get("SF_TZ_OFFSET_HOURS", "8"))))

mimetypes.add_type("application/manifest+json", ".webmanifest")

app = FastAPI(title="LittleStudy OS", docs_url=None, redoc_url=None, openapi_url=None)
registry = PackRegistry()


@app.on_event("startup")
def on_startup() -> None:
    db.init_db()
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
    event_type: str = Field(..., pattern="^(page_view|audio_play|audio_complete|story_complete|activity_complete)$")
    duration_sec: float = Field(default=0, ge=0, le=300)
    audio_played: int = Field(default=0, ge=0, le=1)
    ts: int | None = None


class TrackBatchIn(BaseModel):
    events: list[TrackEventIn] = Field(..., max_length=200)


@app.get("/api/auth/status")
def auth_status(request: Request, response: Response):
    sess = get_valid_session(request)
    if not sess:
        return {"authenticated": False, "parent_unlocked": False, "children": []}
    maybe_refresh_session_cookie(sess, request, response)
    conn = db.get_conn()
    try:
        kids = [dict(r) for r in conn.execute("SELECT id, name, avatar, birth_year, preferred_lang FROM children ORDER BY created_at ASC")]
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
    return FileResponse(
        target,
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Robots-Tag": "noindex, nofollow",
        },
    )


# ==================== Reading Telemetry Ingestion ====================

@app.post("/api/track/batch")
def track_batch(body: TrackBatchIn, request: Request, response: Response):
    sess = require_family_auth(request)
    maybe_refresh_session_cookie(sess, request, response)
    if not body.events:
        return {"ok": True, "accepted": 0, "accepted_ids": []}

    now = int(time.time())
    accepted_ids = []
    conn = db.get_conn()
    try:
        valid_kids = {r["id"] for r in conn.execute("SELECT id FROM children")}
        fallback_kid = next(iter(valid_kids), "kid-1")
        for ev in body.events:
            cid = ev.child_id if ev.child_id in valid_kids else fallback_kid
            ev_ts = ev.ts if (ev.ts and 1_600_000_000 < ev.ts < now + 86400) else now
            conn.execute(
                "INSERT OR IGNORE INTO reading_events"
                "(event_id, child_id, story_id, page_index, lang, event_type, duration_sec, audio_played, ts, created_at) "
                "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    ev.event_id,
                    cid,
                    ev.story_id,
                    ev.page_index,
                    ev.lang,
                    ev.event_type,
                    round(min(ev.duration_sec, 180.0), 1),
                    ev.audio_played,
                    ev_ts,
                    now,
                ),
            )
            accepted_ids.append(ev.event_id)
        conn.commit()
    finally:
        conn.close()

    db.schedule_sync(5.0)
    return {"ok": True, "accepted": len(accepted_ids), "accepted_ids": accepted_ids}


# ==================== Parent Admin: Children, Sessions, Security ====================

@app.get("/api/admin/children")
def admin_list_children(request: Request):
    require_parent_auth(request)
    conn = db.get_conn()
    try:
        rows = [dict(r) for r in conn.execute("SELECT * FROM children ORDER BY created_at ASC")]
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
    return {"ok": True, "packs": len(registry.packs), "books": len(registry.stories_catalog)}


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
        kids = [dict(r) for r in conn.execute("SELECT id, name, avatar, birth_year, preferred_lang FROM children ORDER BY created_at ASC")]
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

    story_stats: dict[str, dict] = {}
    today_sec = 0.0
    total_sec = 0.0
    total_completions = 0
    completed_story_ids = set()

    for ev in events:
        dur = float(ev["duration_sec"] or 0)
        lang = ev["lang"] if ev["lang"] in lang_sec else "yue"
        day_key = datetime.fromtimestamp(ev["ts"], TZ_LOCAL).strftime("%Y-%m-%d")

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

        sid = ev["story_id"]
        if sid not in story_stats:
            meta = registry.stories_by_id.get(sid, {})
            titles = meta.get("title") or {}
            story_stats[sid] = {
                "story_id": sid,
                "title": titles.get("zh") or titles.get("yue") or titles.get("en") or sid,
                "title_en": titles.get("en") or "",
                "cover": meta.get("cover", ""),
                "level": meta.get("level", 1),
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
        if ev["event_type"] == "story_complete":
            ss["completions"] += 1
        ss["langs"].add(lang)
        ss["last_ts"] = max(ss["last_ts"], ev["ts"])

    top_stories = sorted(story_stats.values(), key=lambda x: (x["duration_sec"], x["pages_read"]), reverse=True)[:10]
    for s in top_stories:
        s["duration_min"] = round(s["duration_sec"] / 60.0, 1)
        s["langs"] = sorted(s["langs"])

    recent = []
    for ev in events[:40]:
        meta = registry.stories_by_id.get(ev["story_id"], {})
        titles = meta.get("title") or {}
        kid = kid_map.get(ev["child_id"], {"name": "宝贝", "avatar": "🐼"})
        recent.append(
            {
                "ts": ev["ts"],
                "time_str": datetime.fromtimestamp(ev["ts"], TZ_LOCAL).strftime("%m-%d %H:%M"),
                "child_name": kid["name"],
                "child_avatar": kid["avatar"],
                "story_id": ev["story_id"],
                "story_title": titles.get("zh") or titles.get("yue") or titles.get("en") or ev["story_id"],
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
        meta = registry.stories_by_id.get(r["story_id"], {})
        title = (meta.get("title") or {}).get("zh") or r["story_id"]
        tstr = datetime.fromtimestamp(r["ts"], TZ_LOCAL).strftime("%Y-%m-%d %H:%M:%S")
        writer.writerow([tstr, kids.get(r["child_id"], r["child_id"]), r["story_id"], title, r["page_index"], r["lang"], r["event_type"], r["duration_sec"]])

    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="littlestudy-reading-log.csv"'},
    )


# ==================== Pages & Protected Static Web Assets ====================

PUBLIC_FILES = {"login.html", "styles.css", "icon.svg", "manifest.webmanifest"}


@app.get("/login")
def login_page(request: Request):
    if get_valid_session(request):
        return RedirectResponse("/", status_code=302)
    return FileResponse(WEB_DIR / "login.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


@app.get("/dashboard")
def dashboard_page(request: Request):
    if not get_valid_session(request):
        return RedirectResponse("/login?next=/dashboard", status_code=302)
    return FileResponse(WEB_DIR / "dashboard.html", headers={"Cache-Control": "no-cache", "X-Robots-Tag": "noindex, nofollow"})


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
