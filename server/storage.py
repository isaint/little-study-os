"""
Pluggable SQLite snapshot backup adapter.
- Default backend: "local" (zero cloud dependencies, SQLite stays on local disk / Docker volume).
- Optional backend: "azure_blob" (Entra ID Managed Identity, zero storage keys).
"""

from __future__ import annotations

import logging
import os
import sqlite3
import tempfile
import threading
from datetime import datetime, timezone
from pathlib import Path

log = logging.getLogger("littlestudy.storage")

BACKEND = os.environ.get("SF_STORAGE_BACKEND", "local").strip().lower()
BLOB_ACCOUNT = os.environ.get("DATA_BLOB_ACCOUNT", "").strip()
BLOB_CONTAINER = os.environ.get("DATA_BLOB_CONTAINER", "appdata").strip()
BLOB_NAME = os.environ.get("DATA_BLOB_NAME", "littlestudy.db").strip()

_lock = threading.RLock()
_sync_timer: threading.Timer | None = None
_blob_client = None


def _is_azure_enabled() -> bool:
    return BACKEND == "azure_blob" and bool(BLOB_ACCOUNT)


def _get_blob_service():
    global _blob_client
    if not _is_azure_enabled():
        return None
    if _blob_client is None:
        from azure.identity import DefaultAzureCredential
        from azure.storage.blob import BlobServiceClient

        url = f"https://{BLOB_ACCOUNT}.blob.core.windows.net"
        _blob_client = BlobServiceClient(account_url=url, credential=DefaultAzureCredential())
    return _blob_client


def pull_db(db_path: Path) -> None:
    svc = _get_blob_service()
    if svc is None:
        return
    db_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        bc = svc.get_container_client(BLOB_CONTAINER).get_blob_client(BLOB_NAME)
        if bc.exists():
            tmp = db_path.with_suffix(".download")
            with tmp.open("wb") as fh:
                fh.write(bc.download_blob().readall())
            tmp.replace(db_path)
            log.info("Restored SQLite DB from private blob %s/%s", BLOB_CONTAINER, BLOB_NAME)
    except Exception as exc:
        log.warning("Could not pull DB from blob (continuing with local DB): %s", exc)


def push_db_now(db_path: Path) -> None:
    svc = _get_blob_service()
    if svc is None or not db_path.exists():
        return
    with _lock:
        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tf:
                tmp_path = Path(tf.name)
            src = sqlite3.connect(str(db_path), timeout=10)
            dst = sqlite3.connect(str(tmp_path))
            try:
                src.backup(dst)
            finally:
                dst.close()
                src.close()

            cc = svc.get_container_client(BLOB_CONTAINER)
            try:
                cc.create_container()
            except Exception:
                pass
            with tmp_path.open("rb") as fh:
                cc.upload_blob(name=BLOB_NAME, data=fh, overwrite=True)

            day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            daily_name = f"backups/littlestudy-{day}.db"
            if not cc.get_blob_client(daily_name).exists():
                with tmp_path.open("rb") as fh:
                    cc.upload_blob(name=daily_name, data=fh, overwrite=True)
            log.info("Synced SQLite snapshot to blob %s/%s", BLOB_CONTAINER, BLOB_NAME)
        except Exception as exc:
            log.warning("Blob sync failed (will retry on next write): %s", exc)
        finally:
            if tmp_path and tmp_path.exists():
                tmp_path.unlink(missing_ok=True)


def schedule_sync(db_path: Path, delay_sec: float = 4.0) -> None:
    global _sync_timer
    if not _is_azure_enabled():
        return
    with _lock:
        if _sync_timer is not None:
            _sync_timer.cancel()
        if delay_sec <= 0:
            threading.Thread(target=push_db_now, args=(db_path,), daemon=True).start()
        else:
            _sync_timer = threading.Timer(delay_sec, push_db_now, args=(db_path,))
            _sync_timer.daemon = True
            _sync_timer.start()
