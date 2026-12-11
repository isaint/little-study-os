#!/usr/bin/env python3
"""
LittleStudy Studio CLI — validate Content Packs and inspect pack summaries.

Examples:
    python3 studio/build_pack.py --validate-all
    python3 studio/build_pack.py --summary
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "packages" / "pack-spec"))
import validate_pack  # noqa: E402


def cmd_validate_all(packs_dir: Path) -> int:
    failed = 0
    checked = 0
    for entry in sorted(packs_dir.iterdir()):
        if not entry.is_dir() or entry.name.startswith("."):
            continue
        checked += 1
        errs = validate_pack.validate_pack(entry)
        if errs:
            failed += 1
            print(f"[FAIL] {entry.name}")
            for e in errs:
                print(f"  - {e}")
        else:
            print(f"[PASS] {entry.name}")
    print(f"\nValidated {checked} pack(s): {checked - failed} passed, {failed} failed.")
    return 1 if failed else 0


def cmd_summary(packs_dir: Path) -> int:
    for entry in sorted(packs_dir.iterdir()):
        mp = entry / "pack.json"
        if not mp.is_file():
            continue
        m = json.loads(mp.read_text(encoding="utf-8"))
        title = m["title"].get("zh") or m["title"].get("en") or m["id"]
        langs = ",".join(m.get("languages", []))
        ages = f"{m['age_range'][0]}-{m['age_range'][1]}"
        print(f"- {m['id']} ({m['domain']}, ages {ages}, L{m['level']}, langs=[{langs}], license={m['license']}): {title} [{len(m.get('items', []))} item(s)]")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="LittleStudy Studio Content Pack CLI")
    ap.add_argument("--packs-dir", default=str(ROOT / "packs"), help="Path to packs directory")
    ap.add_argument("--validate-all", action="store_true", help="Validate all packs against Spec v1")
    ap.add_argument("--summary", action="store_true", help="Print installed pack summary")
    args = ap.parse_args()

    packs_dir = Path(args.packs_dir)
    if args.validate_all:
        return cmd_validate_all(packs_dir)
    if args.summary:
        return cmd_summary(packs_dir)
    ap.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
