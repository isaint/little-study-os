"""
Dynamic Content Pack loader (Content Pack Spec v1).
Scans SF_PACKS_DIR at startup, indexes book and activity packs, and rewrites
pack-relative media paths into safe `/packs/<pack_id>/...` URLs.
"""

from __future__ import annotations

import copy
import json
import logging
import os
from pathlib import Path
from typing import Any

log = logging.getLogger("littlestudy.packs")

ROOT_DIR = Path(__file__).resolve().parent.parent
PACKS_DIR = Path(os.environ.get("SF_PACKS_DIR", str(ROOT_DIR / "packs"))).resolve()


class PackRegistry:
    def __init__(self, packs_dir: Path | None = None, extra_dirs: list[Path] | None = None) -> None:
        self.packs_dir = (packs_dir or PACKS_DIR).resolve()
        self.extra_dirs: list[Path] = [p.resolve() for p in (extra_dirs or [])]
        self.bundled_ids: set[str] = set()
        self.packs: list[dict[str, Any]] = []
        self.pack_dirs: dict[str, Path] = {}
        self.stories_catalog: list[dict[str, Any]] = []
        self.stories_by_id: dict[str, dict[str, Any]] = {}
        self.activities_by_id: dict[str, dict[str, Any]] = {}

    def _rewrite_asset(self, pack_id: str, rel: str | None) -> str:
        if not rel:
            return ""
        clean = rel.lstrip("/")
        if clean.startswith("packs/"):
            return clean
        return f"packs/{pack_id}/{clean}"

    def reload(self) -> None:
        self.bundled_ids.clear()
        self.packs.clear()
        self.pack_dirs.clear()
        self.stories_catalog.clear()
        self.stories_by_id.clear()
        self.activities_by_id.clear()

        scan_roots: list[tuple[Path, bool]] = [(self.packs_dir, True)]
        for ed in self.extra_dirs:
            scan_roots.append((ed, False))

        for root_dir, is_bundled in scan_roots:
            if not root_dir.is_dir():
                if is_bundled:
                    log.warning("Packs directory not found: %s", root_dir)
                continue

            for entry in sorted(root_dir.iterdir()):
                if not entry.is_dir() or entry.name.startswith("."):
                    continue
                manifest_path = entry / "pack.json"
                if not manifest_path.is_file():
                    continue
                try:
                    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
                except Exception as exc:
                    log.warning("Skipping invalid pack %s: %s", entry.name, exc)
                    continue

                pack_id = str(manifest.get("id", entry.name))
                if not is_bundled and pack_id in self.bundled_ids:
                    log.warning("Skipping imported pack colliding with bundled id: %s", pack_id)
                    continue
                if is_bundled:
                    self.bundled_ids.add(pack_id)
                domain = manifest.get("domain", "book")
                self.pack_dirs[pack_id] = entry.resolve()
                self.packs.append(
                    {
                        "id": pack_id,
                        "version": manifest.get("version", "1.0.0"),
                        "domain": domain,
                        "title": manifest.get("title", {}),
                        "description": manifest.get("description", {}),
                        "languages": manifest.get("languages", []),
                        "age_range": manifest.get("age_range", [3, 8]),
                        "level": manifest.get("level", 1),
                        "license": manifest.get("license", "UNKNOWN"),
                        "attribution": manifest.get("attribution", {}),
                        "item_count": len(manifest.get("items", [])),
                        "bundled": is_bundled,
                    }
                )

                for item in manifest.get("items", []):
                    item_file = (entry / item["file"]).resolve()
                    if not str(item_file).startswith(str(entry.resolve())) or not item_file.is_file():
                        continue
                    try:
                        raw = json.loads(item_file.read_text(encoding="utf-8"))
                    except Exception as exc:
                        log.warning("Skipping invalid item %s: %s", item_file, exc)
                        continue

                    if domain == "book":
                        item_id = str(raw.get("id") or item.get("id") or "")
                        if not is_bundled and item_id in self.stories_by_id:
                            log.warning("Skipping imported book colliding with existing id: %s", item_id)
                            continue
                        self._register_book(pack_id, manifest, item, raw)
                    else:
                        item_id = str(raw.get("id") or item.get("id") or "")
                        if not is_bundled and item_id in self.activities_by_id:
                            log.warning("Skipping imported activity colliding with existing id: %s", item_id)
                            continue
                        self._register_activity(pack_id, manifest, item, raw)

        self.stories_catalog.sort(
            key=lambda s: (0 if s.get("pack_id") == "family-custom" else 1, s.get("level", 1), s.get("id", ""))
        )
        log.info(
            "Loaded %d pack(s): %d book(s), %d activity item(s)",
            len(self.packs),
            len(self.stories_catalog),
            len(self.activities_by_id),
        )

    def _register_book(self, pack_id: str, manifest: dict, item: dict, raw: dict) -> None:
        sid = str(raw.get("id", item["id"]))
        pages = []
        audio_counts: dict[str, int] = {}
        for p in raw.get("pages", []):
            new_p = dict(p)
            new_p["image"] = self._rewrite_asset(pack_id, p.get("image"))
            if isinstance(p.get("audio"), dict):
                new_audio = {}
                for lang, apath in p["audio"].items():
                    if apath:
                        new_audio[lang] = self._rewrite_asset(pack_id, apath)
                        audio_counts[lang] = audio_counts.get(lang, 0) + 1
                new_p["audio"] = new_audio
            pages.append(new_p)

        cover = self._rewrite_asset(
            pack_id,
            raw.get("cover") or item.get("cover") or (raw.get("pages", [{}])[0].get("image") if raw.get("pages") else ""),
        )
        threshold = max(1, len(pages) // 2)
        audio_langs = [l for l in manifest.get("languages", ["yue", "zh", "en"]) if audio_counts.get(l, 0) >= threshold]

        text_langs = [
            l
            for l in ("yue", "zh", "en")
            if any(isinstance(p.get("text"), dict) and p["text"].get(l) for p in pages)
        ] or ["yue", "zh", "en"]
        story_obj = {
            "id": sid,
            "pack_id": pack_id,
            "source": pack_id,
            "source_label": raw.get("source_label") or ("宝贝画作绘本" if "kid-art" in (raw.get("tags") or []) else ("家庭绘本工坊" if pack_id == "family-custom" else "")),
            "title": raw.get("title", {}),
            "level": raw.get("level", item.get("level", manifest.get("level", 1))),
            "age_range": raw.get("age_range", manifest.get("age_range", [3, 6])),
            "tags": raw.get("tags", item.get("tags", [])),
            "cover": cover,
            "license": manifest.get("license", "CC0-1.0"),
            "attribution": raw.get("attribution") or manifest.get("attribution", {}),
            "pages": pages,
            "audio_langs": audio_langs,
            "text_langs": text_langs,
        }
        self.stories_by_id[sid] = story_obj
        self.stories_catalog.append(
            {
                "id": sid,
                "pack_id": pack_id,
                "source": pack_id,
                "source_label": story_obj["source_label"],
                "title": story_obj["title"],
                "level": story_obj["level"],
                "page_count": len(pages),
                "cover": cover,
                "audio_langs": audio_langs,
                "text_langs": text_langs,
                "license": story_obj["license"],
                "tags": story_obj["tags"],
            }
        )

    def _rewrite_relative_asset(self, pack_id: str, val: Any) -> Any:
        if isinstance(val, str) and val and not val.startswith(("http://", "https://", "data:")):
            return self._rewrite_asset(pack_id, val)
        return val

    def _register_activity(self, pack_id: str, manifest: dict, item: dict, raw: dict) -> None:
        aid = str(raw.get("id", item["id"]))
        act = copy.deepcopy(raw)
        act["id"] = aid
        act["pack_id"] = pack_id
        act["domain"] = manifest.get("domain") or raw.get("domain") or "book"
        act["license"] = raw.get("license") or manifest.get("license", "CC0-1.0")
        act["attribution"] = raw.get("attribution") or manifest.get("attribution", {})
        act["age_range"] = raw.get("age_range") or item.get("age_range") or manifest.get("age_range", [3, 8])
        act["level"] = raw.get("level", item.get("level", manifest.get("level", 1)))

        if "image" in act and act["image"]:
            act["image"] = self._rewrite_relative_asset(pack_id, act["image"])
        if "cover" in act and act["cover"]:
            act["cover"] = self._rewrite_relative_asset(pack_id, act["cover"])
        elif item.get("cover"):
            act["cover"] = self._rewrite_relative_asset(pack_id, item["cover"])

        rounds = act.get("rounds")
        if isinstance(rounds, list):
            for rnd in rounds:
                if not isinstance(rnd, dict):
                    continue
                if "image" in rnd and rnd["image"]:
                    rnd["image"] = self._rewrite_relative_asset(pack_id, rnd["image"])
                if "cover" in rnd and rnd["cover"]:
                    rnd["cover"] = self._rewrite_relative_asset(pack_id, rnd["cover"])
                if isinstance(rnd.get("audio"), dict):
                    new_audio = {}
                    for lang, apath in rnd["audio"].items():
                        new_audio[lang] = self._rewrite_relative_asset(pack_id, apath) if apath else apath
                    rnd["audio"] = new_audio

        self.activities_by_id[aid] = act

    def get_domain_for_item(self, item_id: str) -> str:
        if item_id in self.stories_by_id:
            return "book"
        act = self.activities_by_id.get(item_id)
        if act:
            return str(act.get("domain") or "book")
        if item_id.startswith("art-"):
            return "art"
        return "book"

    def resolve_pack_asset(self, pack_id: str, rel_path: str) -> Path | None:
        base = self.pack_dirs.get(pack_id)
        if not base:
            return None
        parts = Path(rel_path).parts
        if not parts or any(p in ("..", "") or p.startswith(".") for p in parts):
            return None
        target = (base / rel_path).resolve()
        if not target.is_relative_to(base) or not target.is_file():
            return None
        return target
