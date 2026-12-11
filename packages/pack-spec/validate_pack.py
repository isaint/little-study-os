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
VALID_ACTIVITY_TYPES = {
    "ten_frame_count",
    "number_bonds",
    "phonics_cards",
    "science_explorer",
    "habit_routine",
    "focus_logic",
}
CUSTOM_ACTIVITY_TYPE_RE = re.compile(r"^x-[a-z0-9][a-z0-9_-]{1,61}$")
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{2,63}$")
ITEM_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-_]{2,63}$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$")
LANG_RE = re.compile(r"^[a-z]{2,3}(-[A-Za-z0-9]+)?$")


def _is_localized_dict(val: object) -> bool:
    return (
        isinstance(val, dict)
        and bool(val)
        and all(isinstance(k, str) and isinstance(v, str) and v.strip() for k, v in val.items())
    )


def _is_int(val: object) -> bool:
    return isinstance(val, int) and not isinstance(val, bool)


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


def _validate_audio_field(pack_dir: Path, audio: object, field: str, errors: list[str]) -> None:
    if audio is None:
        return
    if isinstance(audio, str):
        _safe_rel_path(pack_dir, audio, field, errors)
    elif isinstance(audio, dict):
        for lang, apath in audio.items():
            if apath:
                _safe_rel_path(pack_dir, apath, f"{field}.{lang}", errors)
    else:
        errors.append(f"{field}: must be a relative path string or localized dict")


def validate_book(pack_dir: Path, book_path: Path, expected_id: str, errors: list[str]) -> None:
    try:
        data = json.loads(book_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{book_path.name}: invalid JSON ({exc})")
        return

    if data.get("id") != expected_id:
        errors.append(f"{book_path.name}: id '{data.get('id')}' does not match manifest item id '{expected_id}'")
    if not _is_localized_dict(data.get("title")):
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
        if not _is_localized_dict(page.get("text")):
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


def _validate_activity_round(
    pack_dir: Path,
    act_type: str,
    rnd: dict,
    prefix: str,
    errors: list[str],
) -> None:
    if "image" in rnd and rnd["image"] is not None:
        _safe_rel_path(pack_dir, rnd["image"], f"{prefix}.image", errors)
    if "audio" in rnd and rnd["audio"] is not None:
        _validate_audio_field(pack_dir, rnd["audio"], f"{prefix}.audio", errors)

    if act_type == "ten_frame_count":
        if not _is_localized_dict(rnd.get("prompt")):
            errors.append(f"{prefix}.prompt: must be a non-empty localized dict")
        tc = rnd.get("target_count")
        if not (_is_int(tc) and 1 <= tc <= 10):
            errors.append(f"{prefix}.target_count: must be an integer between 1 and 10")
        pc = rnd.get("preset_count")
        if pc is not None:
            if not (_is_int(pc) and 0 <= pc <= 9) or (_is_int(tc) and pc >= tc):
                errors.append(f"{prefix}.preset_count: must be an integer >= 0 and < target_count")

    elif act_type == "number_bonds":
        if not _is_localized_dict(rnd.get("prompt")):
            errors.append(f"{prefix}.prompt: must be a non-empty localized dict")
        whole = rnd.get("whole")
        part_a = rnd.get("part_a")
        choices = rnd.get("choices")
        if not (_is_int(whole) and whole >= 2):
            errors.append(f"{prefix}.whole: must be an integer >= 2")
        if not (_is_int(part_a) and part_a >= 0) or (_is_int(whole) and part_a > whole):
            errors.append(f"{prefix}.part_a: must be an integer between 0 and whole")
        if not (isinstance(choices, list) and len(choices) >= 2 and all(_is_int(c) for c in choices)):
            errors.append(f"{prefix}.choices: must be a list of at least 2 integers")
        elif _is_int(whole) and _is_int(part_a) and (whole - part_a) not in choices:
            errors.append(f"{prefix}.choices: must contain expected answer ({whole - part_a})")

    elif act_type == "phonics_cards":
        for field in ("word", "phonetic", "sentence"):
            if not _is_localized_dict(rnd.get(field)):
                errors.append(f"{prefix}.{field}: must be a non-empty localized dict")
        syl = rnd.get("syllables")
        if not (
            isinstance(syl, dict)
            and bool(syl)
            and all(isinstance(v, list) and v and all(isinstance(s, str) and s for s in v) for v in syl.values())
        ):
            errors.append(f"{prefix}.syllables: must be a non-empty dict mapping language codes to non-empty string lists")

    elif act_type == "science_explorer":
        if not _is_localized_dict(rnd.get("question")):
            errors.append(f"{prefix}.question: must be a non-empty localized dict")
        if not _is_localized_dict(rnd.get("offline_mission")):
            errors.append(f"{prefix}.offline_mission: must be a non-empty localized dict")
        steps = rnd.get("steps")
        if not isinstance(steps, list) or not steps:
            errors.append(f"{prefix}.steps: must be a non-empty list")
        else:
            for si, step in enumerate(steps):
                if not isinstance(step, dict):
                    errors.append(f"{prefix}.steps[{si}]: must be an object")
                    continue
                if not _is_localized_dict(step.get("title")):
                    errors.append(f"{prefix}.steps[{si}].title: must be a non-empty localized dict")
                if not _is_localized_dict(step.get("text")):
                    errors.append(f"{prefix}.steps[{si}].text: must be a non-empty localized dict")

    elif act_type == "habit_routine":
        if not _is_localized_dict(rnd.get("prompt")):
            errors.append(f"{prefix}.prompt: must be a non-empty localized dict")
        kind = rnd.get("kind")
        if kind == "feelings":
            emotions = rnd.get("emotions")
            if not isinstance(emotions, list) or len(emotions) < 2:
                errors.append(f"{prefix}.emotions: must be a list of at least 2 emotions")
            else:
                for ei, emo in enumerate(emotions):
                    if not isinstance(emo, dict) or not str(emo.get("id", "")).strip() or not str(emo.get("emoji", "")).strip():
                        errors.append(f"{prefix}.emotions[{ei}]: id and emoji are required")
                    elif not _is_localized_dict(emo.get("label")) or not _is_localized_dict(emo.get("tip")):
                        errors.append(f"{prefix}.emotions[{ei}]: label and tip must be non-empty localized dicts")
        elif kind == "breathing":
            for k, lo in (("inhale_sec", 1), ("hold_sec", 0), ("exhale_sec", 1), ("cycles", 1)):
                v = rnd.get(k)
                if not (_is_int(v) and v >= lo):
                    errors.append(f"{prefix}.{k}: must be an integer >= {lo}")
            if not _is_localized_dict(rnd.get("cue")):
                errors.append(f"{prefix}.cue: must be a non-empty localized dict")
        elif kind == "routine":
            items = rnd.get("items")
            if not isinstance(items, list) or not items:
                errors.append(f"{prefix}.items: must be a non-empty list")
            else:
                for ri, it in enumerate(items):
                    if not isinstance(it, dict) or not str(it.get("id", "")).strip() or not str(it.get("emoji", "")).strip():
                        errors.append(f"{prefix}.items[{ri}]: id and emoji are required")
                    elif not _is_localized_dict(it.get("label")):
                        errors.append(f"{prefix}.items[{ri}].label: must be a non-empty localized dict")
        else:
            errors.append(f"{prefix}.kind: must be one of 'feelings', 'breathing', 'routine'")

    elif act_type == "focus_logic":
        if not _is_localized_dict(rnd.get("prompt")):
            errors.append(f"{prefix}.prompt: must be a non-empty localized dict")
        kind = rnd.get("kind")
        if kind == "pattern":
            seq = rnd.get("sequence")
            choices = rnd.get("choices")
            ans = rnd.get("answer")
            if not isinstance(seq, list) or len(seq) < 3:
                errors.append(f"{prefix}.sequence: must be a list of at least 3 tokens")
            if not isinstance(choices, list) or len(choices) < 2:
                errors.append(f"{prefix}.choices: must be a list of at least 2 options")
            if not isinstance(ans, str) or not ans:
                errors.append(f"{prefix}.answer: must be a non-empty string")
            elif isinstance(choices, list) and ans not in choices:
                errors.append(f"{prefix}.answer: '{ans}' must be present in choices")
        elif kind == "odd_one_out":
            opts = rnd.get("options")
            ans_idx = rnd.get("answer_index")
            if not isinstance(opts, list) or len(opts) < 3:
                errors.append(f"{prefix}.options: must be a list of at least 3 options")
            else:
                for oi, opt in enumerate(opts):
                    if not isinstance(opt, dict) or not str(opt.get("emoji", "")).strip() or not _is_localized_dict(opt.get("label")):
                        errors.append(f"{prefix}.options[{oi}]: emoji and localized label are required")
            if not (_is_int(ans_idx) and isinstance(opts, list) and 0 <= ans_idx < len(opts)):
                errors.append(f"{prefix}.answer_index: must be a valid index into options")
            if not _is_localized_dict(rnd.get("reason")):
                errors.append(f"{prefix}.reason: must be a non-empty localized dict")
        elif kind == "memory_pair":
            pairs = rnd.get("pairs")
            if not isinstance(pairs, list) or len(pairs) < 2:
                errors.append(f"{prefix}.pairs: must be a list of at least 2 pairs")
            else:
                for pi, pair in enumerate(pairs):
                    if not isinstance(pair, dict) or not str(pair.get("id", "")).strip() or not str(pair.get("emoji", "")).strip():
                        errors.append(f"{prefix}.pairs[{pi}]: id and emoji are required")
                    elif not _is_localized_dict(pair.get("label")):
                        errors.append(f"{prefix}.pairs[{pi}].label: must be a non-empty localized dict")
        else:
            errors.append(f"{prefix}.kind: must be one of 'pattern', 'odd_one_out', 'memory_pair'")


def validate_activity(pack_dir: Path, act_path: Path, expected_id: str, errors: list[str]) -> None:
    try:
        data = json.loads(act_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{act_path.name}: invalid JSON ({exc})")
        return

    if data.get("id") != expected_id:
        errors.append(f"{act_path.name}: id '{data.get('id')}' does not match manifest item id '{expected_id}'")
    if not _is_localized_dict(data.get("title")):
        errors.append(f"{act_path.name}: 'title' must be a non-empty localized dict")

    act_type = data.get("activity_type")
    if not isinstance(act_type, str) or (act_type not in VALID_ACTIVITY_TYPES and not CUSTOM_ACTIVITY_TYPE_RE.match(act_type)):
        errors.append(
            f"{act_path.name}: activity_type '{act_type}' must be one of {sorted(VALID_ACTIVITY_TYPES)} or match '^x-...'"
        )

    if data.get("cover"):
        _safe_rel_path(pack_dir, data["cover"], f"{act_path.name}.cover", errors)

    rounds = data.get("rounds")
    if not isinstance(rounds, list) or not rounds:
        errors.append(f"{act_path.name}: 'rounds' must be a non-empty list")
        return

    for idx, rnd in enumerate(rounds):
        prefix = f"{act_path.name}.rounds[{idx}]"
        if not isinstance(rnd, dict):
            errors.append(f"{prefix}: must be an object")
            continue
        if isinstance(act_type, str):
            _validate_activity_round(pack_dir, act_type, rnd, prefix, errors)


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
    if not _is_localized_dict(m.get("title")):
        errors.append("title must be a non-empty localized dict")

    langs = m.get("languages")
    if not isinstance(langs, list) or not langs or not all(LANG_RE.match(str(l)) for l in langs):
        errors.append("languages must be a non-empty list of valid language codes")

    age = m.get("age_range")
    if not (isinstance(age, list) and len(age) == 2 and all(_is_int(x) for x in age) and 1 <= age[0] <= age[1] <= 14):
        errors.append("age_range must be [min_age, max_age] integers between 1 and 14")

    level = m.get("level")
    if not (_is_int(level) and 1 <= level <= 5):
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
