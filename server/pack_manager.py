"""Community Content Pack Manager (v1.9 — Content Pack Spec v1).

Zero external dependencies (Python stdlib only):
- Strict Zip-Slip, symlink, extension allowlist, and zip-bomb validation
- Content Pack Spec v1 manifest & item JSON verification
- SSRF-safe remote .zip download (GitHub release / archive / HTTPS URL)
- SQLite-backed persistence & startup hydration (survives stateless container restarts)
- One-click export of any installed pack OR family-created books as a portable .zip
"""

from __future__ import annotations

import io
import ipaddress
import json
import os
import posixpath
import re
import shutil
import socket
import stat
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from typing import Any, Callable


MAX_ZIP_BYTES = 12 * 1024 * 1024          # 12 MB compressed upload/download cap
MAX_UNCOMPRESSED_BYTES = 25 * 1024 * 1024 # 25 MB uncompressed cap (anti-zip-bomb)
MAX_FILES = 400
VALID_DOMAINS = ("book", "phonics", "math", "science", "habit", "art", "focus")
PACK_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{1,63}$")
ALLOWED_EXTS = frozenset({
    ".json", ".svg", ".png", ".jpg", ".jpeg", ".webp",
    ".mp3", ".m4a", ".ogg", ".wav", ".webm", ".md", ".txt",
})
_UNSAFE_SVG_RE = re.compile(
    r"<\s*(script|foreignobject|iframe|object|embed)\b|javascript\s*:|\bon[a-z]+\s*=",
    re.IGNORECASE,
)


def _validate_safe_svg(rel: str, raw: bytes) -> None:
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise PackImportError(f"SVG 文件编码无效（非 UTF-8）：{rel}") from exc
    if "<svg" not in text.lower():
        raise PackImportError(f"SVG 文件缺少 <svg> 根节点：{rel}")
    if _UNSAFE_SVG_RE.search(text):
        raise PackImportError(f"安全策略拦截了含脚本或事件处理器的 SVG：{rel}")


class PackImportError(ValueError):
    """Raised when an uploaded or downloaded Content Pack fails validation."""


def _is_junk_entry(name: str) -> bool:
    parts = [p for p in name.split("/") if p]
    if not parts:
        return True
    if parts[0] == "__MACOSX":
        return True
    base = parts[-1]
    if base in (".DS_Store", "Thumbs.db") or base.startswith("._"):
        return True
    return False


def _sanitize_rel_path(raw: str) -> str:
    if not raw or "\\" in raw or "\x00" in raw:
        raise PackImportError(f"包含不安全的文件路径：{raw!r}")
    if raw.startswith("/"):
        raise PackImportError(f"不允许绝对路径：{raw!r}")
    norm = posixpath.normpath(raw)
    if norm in (".", "..") or norm.startswith("../") or "/../" in norm:
        raise PackImportError(f"检测到非法路径穿越：{raw!r}")
    return norm


def _is_symlink_info(info: zipfile.ZipInfo) -> bool:
    unix_mode = (info.external_attr >> 16) & 0xFFFF
    return stat.S_ISLNK(unix_mode)


def validate_and_normalize_pack_zip(
    zip_bytes: bytes,
    bundled_ids: set[str] | None = None,
) -> tuple[dict[str, Any], bytes]:
    """Validate a Content Pack Spec v1 .zip archive and return (manifest, clean_zip_bytes)."""
    if not zip_bytes:
        raise PackImportError("内容包文件为空")
    if len(zip_bytes) > MAX_ZIP_BYTES:
        raise PackImportError(f"内容包压缩体积不能超过 {MAX_ZIP_BYTES // (1024 * 1024)} MB")

    try:
        zf = zipfile.ZipFile(io.BytesIO(zip_bytes), "r")
    except zipfile.BadZipFile as exc:
        raise PackImportError("不是有效的 .zip 压缩包文件") from exc

    files_map: dict[str, bytes] = {}
    total_uncompressed = 0

    with zf:
        infos = zf.infolist()
        if len(infos) > MAX_FILES * 2:
            raise PackImportError(f"压缩包内条目过多（最多 {MAX_FILES} 个文件）")

        for info in infos:
            if info.is_dir():
                continue
            if _is_junk_entry(info.filename):
                continue
            if _is_symlink_info(info):
                raise PackImportError(f"安全策略禁止符号链接：{info.filename}")

            rel = _sanitize_rel_path(info.filename)
            ext = posixpath.splitext(rel)[1].lower()
            if ext not in ALLOWED_EXTS:
                raise PackImportError(f"不支持的文件类型（{ext or '无后缀'}）：{rel}")

            if info.file_size > MAX_UNCOMPRESSED_BYTES:
                raise PackImportError(f"单个文件体积过大：{rel}")

            remaining = MAX_UNCOMPRESSED_BYTES - total_uncompressed
            with zf.open(info, "r") as zstream:
                data = zstream.read(remaining + 1)
            if len(data) > remaining:
                raise PackImportError(
                    f"解压后总大小超过限制（最多 {MAX_UNCOMPRESSED_BYTES // (1024 * 1024)} MB）"
                )
            if ext == ".svg":
                _validate_safe_svg(rel, data)
            total_uncompressed += len(data)
            files_map[rel] = data
            if len(files_map) > MAX_FILES:
                raise PackImportError(f"内容包内文件数量超过上限（最多 {MAX_FILES} 个）")

    if not files_map:
        raise PackImportError("压缩包内没有有效内容文件")

    # Find pack.json either at root or inside a single top-level directory (e.g. GitHub zip)
    prefix = ""
    if "pack.json" in files_map:
        prefix = ""
    else:
        candidates = [p for p in files_map if p.endswith("/pack.json") and p.count("/") == 1]
        if len(candidates) == 1:
            prefix = candidates[0].split("/", 1)[0] + "/"
        else:
            raise PackImportError("压缩包根目录（或顶层文件夹）中未找到 pack.json")

    stripped: dict[str, bytes] = {}
    for rel, content in files_map.items():
        if prefix:
            if not rel.startswith(prefix):
                continue
            new_rel = rel[len(prefix):]
        else:
            new_rel = rel
        if new_rel:
            stripped[new_rel] = content

    # Parse & validate pack.json (Content Pack Spec v1)
    try:
        manifest = json.loads(stripped["pack.json"].decode("utf-8"))
    except Exception as exc:
        raise PackImportError(f"pack.json JSON 解析失败：{exc}") from exc

    if not isinstance(manifest, dict):
        raise PackImportError("pack.json 根节点必须是 JSON 对象")

    spec_ver = str(manifest.get("spec_version") or "1.0").strip()
    if not (spec_ver == "1" or spec_ver.startswith("1.")):
        raise PackImportError(f"不支持的规范版本 spec_version={spec_ver!r}（当前仅支持 1.x）")

    pack_id = str(manifest.get("id") or "").strip().lower()
    if not PACK_ID_RE.fullmatch(pack_id) or pack_id == "family-custom":
        raise PackImportError(
            "pack.json 的 id 无效（仅支持 2-64 位小写字母、数字、连字符或下划线，且不能为 family-custom）"
        )
    if bundled_ids and pack_id in bundled_ids:
        raise PackImportError(f"内容包 ID「{pack_id}」与内置官方包重名，请更换 id 后重试")

    domain = str(manifest.get("domain") or "book").strip().lower()
    if domain not in VALID_DOMAINS:
        raise PackImportError(f"不支持的学科领域 domain={domain!r}（允许：{', '.join(VALID_DOMAINS)}）")

    title = manifest.get("title")
    if isinstance(title, str) and title.strip():
        t_clean = title.strip()
        manifest["title"] = {"zh": t_clean, "yue": t_clean, "en": t_clean}
    elif not isinstance(title, dict) or not any(str(v or "").strip() for v in title.values()):
        raise PackImportError("pack.json 缺少有效的 title 字段")

    license_str = str(manifest.get("license") or "").strip()
    if not license_str:
        raise PackImportError("pack.json 缺少 license 授权声明（如 CC0-1.0 / CC-BY-4.0 / Family-Personal）")

    items = manifest.get("items")
    if not isinstance(items, list) or not items:
        raise PackImportError("pack.json 必须包含至少 1 个 items 条目")

    for idx, item in enumerate(items):
        if not isinstance(item, dict) or not item.get("file"):
            raise PackImportError(f"items[{idx}] 缺少 file 字段")
        item_rel = _sanitize_rel_path(str(item["file"]))
        if item_rel not in stripped:
            raise PackImportError(f"items[{idx}] 引用的文件不存在：{item_rel}")
        try:
            item_json = json.loads(stripped[item_rel].decode("utf-8"))
            if not isinstance(item_json, dict):
                raise ValueError("not an object")
        except Exception as exc:
            raise PackImportError(f"内容条目 JSON 无效（{item_rel}）：{exc}") from exc

    manifest["id"] = pack_id
    manifest["domain"] = domain
    manifest["spec_version"] = spec_ver
    stripped["pack.json"] = json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8")

    # Build a clean normalized zip (no __MACOSX, root pack.json)
    out_buf = io.BytesIO()
    with zipfile.ZipFile(out_buf, "w", compression=zipfile.ZIP_DEFLATED) as out_zf:
        for rel in sorted(stripped.keys()):
            out_zf.writestr(rel, stripped[rel])

    return manifest, out_buf.getvalue()


def _validate_public_pack_url(url: str) -> str:
    clean = (url or "").strip()
    parsed = urllib.parse.urlparse(clean)
    if parsed.scheme not in ("https", "http") or not parsed.hostname:
        raise PackImportError("请输入有效的 http(s):// 内容包 .zip 链接")
    host = parsed.hostname.lower()
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal", "169.254.169.254"):
        raise PackImportError("安全策略禁止从本机或内网元数据地址导入内容包")
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except OSError as exc:
        raise PackImportError(f"无法解析域名 {host}：{exc}") from exc

    for fam, _, _, _, sockaddr in infos:
        ip_str = sockaddr[0]
        try:
            ip = ipaddress.ip_address(ip_str)
        except ValueError:
            continue
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved:
            raise PackImportError(f"安全策略禁止从私有/内网 IP 下载内容包（{host}）")
    return clean


class _SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    max_redirections = 5

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _validate_public_pack_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download_pack_zip_from_url(url: str) -> bytes:
    """Safely download a remote .zip content pack up to MAX_ZIP_BYTES."""
    clean_url = _validate_public_pack_url(url)
    opener = urllib.request.build_opener(_SafeRedirectHandler())
    req = urllib.request.Request(
        clean_url,
        headers={"User-Agent": "LittleStudyOS-PackManager/1.9", "Accept": "application/zip, application/octet-stream, */*"},
        method="GET",
    )
    try:
        with opener.open(req, timeout=25) as resp:
            final_url = resp.geturl()
            if final_url and final_url != clean_url:
                _validate_public_pack_url(final_url)
            chunks: list[bytes] = []
            total = 0
            while True:
                buf = resp.read(65536)
                if not buf:
                    break
                total += len(buf)
                if total > MAX_ZIP_BYTES:
                    raise PackImportError(f"远程内容包体积超过限制（最大 {MAX_ZIP_BYTES // (1024 * 1024)} MB）")
                chunks.append(buf)
            return b"".join(chunks)
    except PackImportError:
        raise
    except urllib.error.HTTPError as exc:
        raise PackImportError(f"下载失败（HTTP {exc.code}），请确认链接可直接访问 .zip 文件") from exc
    except Exception as exc:
        raise PackImportError(f"下载内容包失败：{exc}") from exc


def materialize_pack(pack_id: str, clean_zip_bytes: bytes, target_root: Path) -> Path:
    """Atomically extract a validated normalized pack zip into target_root / pack_id."""
    if not PACK_ID_RE.fullmatch(pack_id):
        raise PackImportError("非法的内容包 ID")
    root_resolved = target_root.resolve()
    root_resolved.mkdir(parents=True, exist_ok=True)
    dest = (root_resolved / pack_id).resolve()
    if not dest.is_relative_to(root_resolved):
        raise PackImportError("非法目标目录")

    tmp_dir = (root_resolved / f".tmp-{pack_id}-{int(time.time() * 1000)}").resolve()
    tmp_dir.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(io.BytesIO(clean_zip_bytes), "r") as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                rel = _sanitize_rel_path(info.filename)
                out_path = (tmp_dir / rel).resolve()
                if not out_path.is_relative_to(tmp_dir):
                    raise PackImportError(f"非法解压路径：{rel}")
                out_path.parent.mkdir(parents=True, exist_ok=True)
                out_path.write_bytes(zf.read(info))
        if dest.exists():
            shutil.rmtree(dest)
        tmp_dir.replace(dest)
        return dest
    except Exception:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        raise


def remove_materialized_pack(pack_id: str, target_root: Path) -> None:
    if not PACK_ID_RE.fullmatch(pack_id):
        return
    root_resolved = target_root.resolve()
    dest = (root_resolved / pack_id).resolve()
    if dest.is_relative_to(root_resolved) and dest.exists():
        shutil.rmtree(dest, ignore_errors=True)


def export_pack_dir_to_zip(pack_dir: Path) -> bytes:
    """Export an installed pack directory as a clean Content Pack Spec v1 .zip."""
    root = pack_dir.resolve()
    if not (root / "pack.json").is_file():
        raise PackImportError("未找到该内容包的 pack.json")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(root.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(root).as_posix()
            if _is_junk_entry(rel):
                continue
            zf.write(path, arcname=rel)
    return buf.getvalue()


def export_family_books_to_pack_zip(
    books: list[dict[str, Any]],
    asset_loader: Callable[[str], bytes | None],
    pack_id: str = "family-shared-stories",
) -> bytes:
    """Bundle family-created Studio/Art books into a portable Content Pack Spec v1 .zip."""
    if not books:
        raise PackImportError("当前还没有可导出的家庭原创绘本")

    items_manifest: list[dict[str, Any]] = []
    written_entries: set[str] = set()
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for b in books:
            sid = str(b.get("id") or "").strip()
            if not sid:
                continue
            story_copy = json.loads(json.dumps(b))

            def _bundle_asset(asset_url: str, dest_rel: str) -> str:
                if dest_rel in written_entries:
                    return dest_rel
                raw = asset_loader(asset_url)
                if raw is not None:
                    zf.writestr(dest_rel, raw)
                    written_entries.add(dest_rel)
                    return dest_rel
                return asset_url

            if story_copy.get("cover"):
                cov_name = posixpath.basename(str(story_copy["cover"]))
                story_copy["cover"] = _bundle_asset(str(story_copy["cover"]), f"media/{sid}/{cov_name}")

            for p_idx, pg in enumerate(story_copy.get("pages") or []):
                if pg.get("image"):
                    img_name = posixpath.basename(str(pg["image"]))
                    pg["image"] = _bundle_asset(str(pg["image"]), f"media/{sid}/{img_name}")
                aud = pg.get("audio")
                if isinstance(aud, dict):
                    new_aud: dict[str, str] = {}
                    for lg, aurl in aud.items():
                        if aurl:
                            a_name = posixpath.basename(str(aurl))
                            new_aud[lg] = _bundle_asset(str(aurl), f"media/{sid}/audio-{p_idx + 1}-{a_name}")
                    pg["audio"] = new_aud

            story_rel = f"stories/{sid}.json"
            zf.writestr(story_rel, json.dumps(story_copy, ensure_ascii=False, indent=2).encode("utf-8"))
            items_manifest.append(
                {
                    "id": sid,
                    "file": story_rel,
                    "title": story_copy.get("title") or {"zh": sid},
                    "level": int(story_copy.get("level") or 1),
                    "cover": story_copy.get("cover") or "",
                }
            )

        manifest = {
            "spec_version": "1.0",
            "id": pack_id,
            "version": time.strftime("%Y.%m.%d"),
            "domain": "book",
            "title": {
                "yue": "我哋屋企原創繪本包",
                "zh": "我们家的原创绘本包",
                "en": "Our Family Original Story Pack",
            },
            "description": {
                "yue": "由家庭繪本工坊與小畫室導出嘅原創有聲繪本合集，可一鍵導入到其他小書屋設備。",
                "zh": "由家庭绘本工坊与小画室导出的原创有声绘本合集，可一键导入到其他小书屋设备。",
                "en": "Portable Content Pack Spec v1 export of family-created talking picture books.",
            },
            "languages": ["yue", "zh", "en"],
            "age_range": [3, 8],
            "level": 1,
            "license": "Family-Personal",
            "attribution": {"author": "Family Story Studio"},
            "items": items_manifest,
        }
        zf.writestr("pack.json", json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8"))

    return buf.getvalue()
