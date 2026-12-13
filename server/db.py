"""
LittleStudy OS local-first SQLite persistence layer (WAL mode).
"""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import sqlite3
import threading
import time
from pathlib import Path

import storage

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.environ.get("SF_DB_PATH", str(ROOT_DIR / "data" / "littlestudy.db")))

_lock = threading.RLock()


def push_db_now() -> None:
    storage.push_db_now(DB_PATH)


def schedule_sync(delay_sec: float = 4.0) -> None:
    storage.schedule_sync(DB_PATH, delay_sec=delay_sec)


def get_conn() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def hash_secret(plain: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", plain.encode("utf-8"), salt.encode("utf-8"), 260_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_secret(plain: str, stored: str) -> bool:
    try:
        scheme, salt, hex_dk = stored.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", plain.encode("utf-8"), salt.encode("utf-8"), 260_000)
        return hmac.compare_digest(dk.hex(), hex_dk)
    except Exception:
        return False


def get_setting(conn: sqlite3.Connection, key: str, default: str = "") -> str:
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(conn: sqlite3.Connection, key: str, value: str) -> None:
    conn.execute(
        "INSERT INTO settings(key, value) VALUES(?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )


def init_db() -> None:
    """Restore from optional backup backend, initialize tables, and seed defaults."""
    storage.pull_db(DB_PATH)
    now = int(time.time())
    with _lock:
        conn = get_conn()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS children (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    avatar TEXT NOT NULL DEFAULT '🐼',
                    birth_year INTEGER DEFAULT 2022,
                    preferred_lang TEXT NOT NULL DEFAULT 'yue',
                    interests_json TEXT NOT NULL DEFAULT '["animals","nature"]',
                    created_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY,
                    device_label TEXT NOT NULL,
                    user_agent TEXT NOT NULL DEFAULT '',
                    created_at INTEGER NOT NULL,
                    last_seen INTEGER NOT NULL,
                    revoked INTEGER NOT NULL DEFAULT 0,
                    is_kid_device INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS reading_events (
                    event_id TEXT PRIMARY KEY,
                    child_id TEXT NOT NULL,
                    story_id TEXT NOT NULL,
                    page_index INTEGER NOT NULL DEFAULT 0,
                    lang TEXT NOT NULL DEFAULT 'yue',
                    event_type TEXT NOT NULL,
                    domain TEXT NOT NULL DEFAULT 'book',
                    duration_sec REAL NOT NULL DEFAULT 0,
                    audio_played INTEGER NOT NULL DEFAULT 0,
                    ts INTEGER NOT NULL,
                    created_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_events_child_ts ON reading_events(child_id, ts);
                CREATE INDEX IF NOT EXISTS idx_events_story_ts ON reading_events(story_id, ts);
                CREATE INDEX IF NOT EXISTS idx_events_ts ON reading_events(ts);
                CREATE TABLE IF NOT EXISTS creations (
                    id TEXT PRIMARY KEY,
                    child_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    caption TEXT NOT NULL DEFAULT '',
                    lang TEXT NOT NULL DEFAULT 'yue',
                    image_rel TEXT NOT NULL,
                    created_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_creations_child ON creations(child_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS garden_state (
                    child_id TEXT PRIMARY KEY,
                    water_drops INTEGER NOT NULL DEFAULT 1,
                    tree_xp INTEGER NOT NULL DEFAULT 0,
                    unlocked_stickers_json TEXT NOT NULL DEFAULT '["panda","sun"]',
                    placed_stickers_json TEXT NOT NULL DEFAULT '[{"id":"sun","x":18,"y":20},{"id":"panda","x":50,"y":76}]',
                    updated_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS skill_mastery (
                    child_id TEXT NOT NULL,
                    item_id TEXT NOT NULL,
                    domain TEXT NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    completions INTEGER NOT NULL DEFAULT 0,
                    mastery_level INTEGER NOT NULL DEFAULT 0,
                    last_practiced_ts INTEGER NOT NULL DEFAULT 0,
                    next_review_ts INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (child_id, item_id)
                );
                CREATE INDEX IF NOT EXISTS idx_mastery_child ON skill_mastery(child_id, domain);
                CREATE TABLE IF NOT EXISTS parent_assignments (
                    id TEXT PRIMARY KEY,
                    child_id TEXT NOT NULL,
                    item_type TEXT NOT NULL,
                    item_id TEXT NOT NULL,
                    domain TEXT NOT NULL,
                    note TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'pending',
                    created_at INTEGER NOT NULL,
                    completed_at INTEGER NOT NULL DEFAULT 0
                );
                CREATE INDEX IF NOT EXISTS idx_assign_child_status ON parent_assignments(child_id, status, created_at DESC);
                CREATE TABLE IF NOT EXISTS imported_packs (
                    id TEXT PRIMARY KEY,
                    manifest_json TEXT NOT NULL,
                    zip_blob BLOB NOT NULL,
                    source_url TEXT NOT NULL DEFAULT '',
                    installed_at INTEGER NOT NULL
                );
                """
            )

            cols = {r["name"] for r in conn.execute("PRAGMA table_info(sessions)")}
            if "is_kid_device" not in cols:
                conn.execute("ALTER TABLE sessions ADD COLUMN is_kid_device INTEGER NOT NULL DEFAULT 0")

            event_cols = {r["name"] for r in conn.execute("PRAGMA table_info(reading_events)")}
            if "domain" not in event_cols:
                conn.execute("ALTER TABLE reading_events ADD COLUMN domain TEXT NOT NULL DEFAULT 'book'")

            child_cols = {r["name"] for r in conn.execute("PRAGMA table_info(children)")}
            if "interests_json" not in child_cols:
                conn.execute(
                    """ALTER TABLE children ADD COLUMN interests_json TEXT NOT NULL DEFAULT '["animals","nature"]'"""
                )

            changed = False
            if not get_setting(conn, "session_secret"):
                set_setting(conn, "session_secret", os.environ.get("SF_SESSION_SECRET") or secrets.token_hex(32))
                changed = True
            if not get_setting(conn, "session_version"):
                set_setting(conn, "session_version", "1")
                changed = True
            if not get_setting(conn, "family_password_hash"):
                init_pw = os.environ.get("SF_INITIAL_PASSWORD", "123456")
                set_setting(conn, "family_password_hash", hash_secret(init_pw))
                changed = True
            if not get_setting(conn, "parent_pin_hash"):
                init_pin = os.environ.get("SF_INITIAL_PIN", "0000")
                set_setting(conn, "parent_pin_hash", hash_secret(init_pin))
                changed = True

            default_child_safe_settings = {
                "eye_rest_min": "20",
                "daily_limit_min": "45",
                "bedtime_start": "20:30",
                "bedtime_end": "07:00",
                "bedtime_audio_only": "1",
            }
            for s_key, s_val in default_child_safe_settings.items():
                if get_setting(conn, s_key) == "":
                    set_setting(conn, s_key, s_val)
                    changed = True

            kid_cnt = conn.execute("SELECT COUNT(*) AS c FROM children").fetchone()["c"]
            if kid_cnt == 0:
                conn.execute(
                    "INSERT INTO children(id, name, avatar, birth_year, preferred_lang, created_at) "
                    "VALUES(?, ?, ?, ?, ?, ?)",
                    ("kid-1", os.environ.get("SF_DEFAULT_CHILD", "宝贝"), "🐼", 2022, "yue", now),
                )
                changed = True

            conn.commit()
        finally:
            conn.close()

    if changed:
        schedule_sync(delay_sec=0)
