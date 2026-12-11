#!/usr/bin/env python3
"""
LittleStudy OS Content Pack Spec v1 Validator (zero external dependencies).

Usage:
    python3 packages/pack-spec/validate_pack.py packs/starter-little-panda
    python3 packages/pack-spec/validate_pack.py packs/*
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

VALID_DOMAINS = {"book", "phonics", "math", "science", "habit", "art", "focus"}
VALID_LICENSES = {
    "CC0-1.0",
    "CC-BY-4.0",
    "CC-BY-SA-4.0",
    "CC-BY-NC-4.0",
    "CC-BY-NC-SA-4.0",
}
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{2,63}$")
ITEM_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-_]{2,63}$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$")
LANG_RE = re.compile(r"^[a-z]{2,3}(-[A-Za-z0-9]+)?$")


def _safe_rel_path(pack_dir: Path, rel: str, field: str, errors: list[str]) -> Path | None:
    if not isinstance(rel, str) or not rel.strip():
        errors.append(f"{field}: must be a non-empty relative path")
        return None
    if rel.startswith(("http://", "https://", "/")):
        errors.append(f"{field}: external URL or absolute path forbidden ({rel})")
        return None
    clean = rel.split("?", 1)[0]
    p = Path(clean)
    if any(part in ("..", "") or part.startswith(".") for part in p.parts):
        errors.append(f"{field}: unsafe path ({rel})")
        return None
    target = (pack_dir / p).resolve()
    if not str(target).startswith(str(pack_dir.resolve())):
        errors.append(f"{field}: escapes pack directory ({rel})")
        return None
    if not target.is_file():
        errors.append(f"{field}: referenced file missing ({clean})")
        return None
    return target


def validate_book(pack_dir: Path, book_path: Path, expected_id: str, errors: list[str]) -> None:
    try:
        data = json.loads(book_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{book_path.name}: invalid JSON ({exc})")
        return

    if data.get("id") != expected_id:
        errors.append(f"{book_path.name}: id '{data.get('id')}' does not match manifest item id '{expected_id}'")
    if not isinstance(data.get("title"), dict) or not data["title"]:
        errors.append(f"{book_path.name}: 'title' must be a non-empty localized dict")
    pages = data.get("pages")
    if not isinstance(pages, list) or not pages:
        errors.append(f"{book_path.name}: 'pages' must be a non-empty list")
        return

    if data.get("cover"):
        _safe_rel_path(pack_dir, data["cover"], f"{book_path.name}.cover", errors)

    for idx, page in enumerate(pages):
        prefix = f"{book_path.name}.pages[{idx}]"
        if not isinstance(page, dict):
            errors.append(f"{prefix}: must be an object")
            continue
        _safe_rel_path(pack_dir, page.get("image", ""), f"{prefix}.image", errors)
        text = page.get("text")
        if not isinstance(text, dict) or not text:
            errors.append(f"{prefix}.text: must be a non-empty localized dict")
        audio = page.get("audio")
        if audio is not None:
            if not isinstance(audio, dict):
                errors.append(f"{prefix}.audio: must be a dict")
            else:
                for lang, apath in audio.items():
                    if apath:
                        _safe_rel_path(pack_dir, apath, f"{prefix}.audio.{lang}", errors)
        words = page.get("words")
        if words is not None:
            if not isinstance(words, dict):
                errors.append(f"{prefix}.words: must be a dict")
            else:
                for lang, tokens in words.items():
                    if not isinstance(tokens, list):
                        errors.append(f"{prefix}.words.{lang}: must be a list")
                        continue
                    for ti, tok in enumerate(tokens):
                        if not isinstance(tok, dict) or "text" not in tok or "start" not in tok or "end" not in tok:
                            errors.append(f"{prefix}.words.{lang}[{ti}]: missing text/start/end")
                            break
                        s, e = tok["start"], tok["end"]
                        if not (s == -1 and e == -1) and (s < 0 or e < s):
                            errors.append(f"{prefix}.words.{lang}[{ti}]: invalid timestamps ({s}, {e})")
                            break


def validate_activity(pack_dir: Path, act_path: Path, expected_id: str, errors: list[str]) -> None:
    try:
        data = json.loads(act_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{act_path.name}: invalid JSON ({exc})")
        return

    if data.get("id") != expected_id:
        errors.append(f"{act_path.name}: id '{data.get('id')}' does not match manifest item id '{expected_id}'")
    if not isinstance(data.get("title"), dict) or not data["title"]:
        errors.append(f"{act_path.name}: 'title' must be a non-empty localized dict")
    if not isinstance(data.get("activity_type"), str) or not data["activity_type"]:
        errors.append(f"{act_path.name}: 'activity_type' is required")
    rounds = data.get("rounds")
    if not isinstance(rounds, list) or not rounds:
        errors.append(f"{act_path.name}: 'rounds' must be a non-empty list")


def validate_pack(pack_dir: Path) -> list[str]:
    errors: list[str] = []
    if not pack_dir.is_dir():
        return [f"{pack_dir}: not a directory"]

    manifest_path = pack_dir / "pack.json"
    if not manifest_path.is_file():
        return [f"{pack_dir.name}: missing pack.json"]

    try:
        m = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"{pack_dir.name}/pack.json: invalid JSON ({exc})"]

    if m.get("spec_version") != "1.0":
        errors.append("spec_version must be '1.0'")
    if not ID_RE.match(str(m.get("id", ""))):
        errors.append(f"id '{m.get('id')}' must match {ID_RE.pattern}")
    if not SEMVER_RE.match(str(m.get("version", ""))):
        errors.append(f"version '{m.get('version')}' must be valid SemVer")
    domain = m.get("domain")
    if domain not in VALID_DOMAINS:
        errors.append(f"domain '{domain}' must be one of {sorted(VALID_DOMAINS)}")
    if not isinstance(m.get("title"), dict) or not m["title"]:
        errors.append("title must be a non-empty localized dict")

    langs = m.get("languages")
    if not isinstance(langs, list) or not langs or not all(LANG_RE.match(str(l)) for l in langs):
        errors.append("languages must be a non-empty list of valid language codes")

    age = m.get("age_range")
    if not (isinstance(age, list) and len(age) == 2 and all(isinstance(x, int) for x in age) and 1 <= age[0] <= age[1] <= 14):
        errors.append("age_range must be [min_age, max_age] integers between 1 and 14")

    level = m.get("level")
    if not (isinstance(level, int) and 1 <= level <= 5):
        errors.append("level must be an integer between 1 and 5")

    if m.get("license") not in VALID_LICENSES:
        errors.append(f"license '{m.get('license')}' must be one of {sorted(VALID_LICENSES)}")

    attr = m.get("attribution")
    if not isinstance(attr, dict) or not str(attr.get("author", "")).strip():
        errors.append("attribution.author is required")

    items = m.get("items")
    if not isinstance(items, list) or not items:
        errors.append("items must be a non-empty list")
        return errors

    seen_ids: set[str] = set()
    for idx, item in enumerate(items):
        iid = item.get("id", "")
        if not ITEM_ID_RE.match(str(iid)):
            errors.append(f"items[{idx}].id '{iid}' is invalid")
        if iid in seen_ids:
            errors.append(f"items[{idx}].id '{iid}' is duplicated")
        seen_ids.add(iid)

        if item.get("cover"):
            _safe_rel_path(pack_dir, item["cover"], f"items[{idx}].cover", errors)
        item_file = _safe_rel_path(pack_dir, item.get("file", ""), f"items[{idx}].file", errors)
        if item_file:
            if domain == "book":
                validate_book(pack_dir, item_file, iid, errors)
            else:
                validate_activity(pack_dir, item_file, iid, errors)

    return errors


def main() -> int:
    targets = [Path(arg) for arg in sys.argv[1:]]
    if not targets:
        print("Usage: validate_pack.py <pack_dir> [pack_dir ...]", file=sys.stderr)
        return 2

    any_failed = False
    for path in targets:
        if not path.is_dir():
            continue
        errs = validate_pack(path)
        if errs:
            any_failed = True
            print(f"[FAIL] {path}")
            for e in errs:
                print(f"  - {e}")
        else:
            print(f"[PASS] {path}")
    return 1 if any_failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
