# Content Pack Specification v1 (`pack-spec/v1`)

LittleStudy OS separates its **MIT-licensed platform engine** from **educational content**. Every book collection, math module, phonics deck, science card set, or habit pack is packaged as a self-contained directory (or `.zip`) called a **Content Pack**.

## 1. Directory Structure

```text
packs/<pack-id>/
├── pack.json              # Required manifest (validated against pack.schema.json)
├── stories/               # For domain="book": one JSON file per story
│   └── <story-id>.json
├── activities/            # For domain="math"|"phonics"|"science"|"habit"|"art"|"focus"
│   └── <activity-id>.json
└── media/                 # Local relative assets only (SVG, JPG, WebP, MP3, words.json)
    ├── <story-id>/
    │   ├── 01.svg
    │   ├── yue/01.mp3
    │   └── yue/01.words.json
    └── ...
```

## 2. Manifest (`pack.json`) Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `spec_version` | string | Yes | Must be `"1.0"` |
| `id` | string | Yes | Lowercase kebab-case unique pack identifier (`^[a-z0-9][a-z0-9-]{2,63}$`) |
| `version` | string | Yes | SemVer string (e.g., `"1.0.0"`) |
| `domain` | enum | Yes | One of: `"book"`, `"phonics"`, `"math"`, `"science"`, `"habit"`, `"art"`, `"focus"` |
| `title` | object | Yes | Localized titles keyed by BCP-47 / ISO-639 code (e.g., `{"zh": "...", "yue": "...", "en": "..."}`) |
| `description` | object | No | Localized short descriptions |
| `languages` | string[] | Yes | Supported language codes (e.g., `["yue", "zh", "en"]`) |
| `age_range` | `[min, max]` | Yes | Recommended age range in years, e.g., `[3, 6]` |
| `level` | integer | Yes | Difficulty tier `1`–`5` |
| `license` | string | Yes | Valid open SPDX identifier (`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `CC-BY-NC-4.0`, `CC-BY-NC-SA-4.0`) |
| `attribution` | object | Yes | `{"author": "...", "illustrator": "...", "source_url": "...", "notes": "..."}` |
| `items` | array | Yes | Ordered list of entries pointing to `stories/*.json` or `activities/*.json` |

## 3. Interactive Book Schema (`stories/<story-id>.json`)

Each page contains:
- `image`: relative path inside the pack (e.g., `"media/01.svg"` or `"media/sbhk-0001/01.jpg"`)
- `text`: localized text dictionary (`{"yue": "...", "zh": "...", "en": "..."}`)
- `audio` *(optional)*: localized MP3/OGG relative paths (`{"yue": "media/audio/yue/01.mp3", ...}`). When omitted, the PWA gracefully falls back to browser Web Speech synthesis so starter packs work immediately without pre-rendered audio.
- `words` *(optional)*: localized word-boundary arrays `[{"text": "小熊貓", "start": 0.12, "end": 0.65}, {"text": " ", "start": -1, "end": -1}]` enabling karaoke word-by-word highlighting and tap-to-learn word cards. Gap/punctuation tokens use `start: -1, end: -1`.
- `parent_tip` *(optional)*: localized co-viewing conversation prompt for parents.

## 4. Validation CLI

Before submitting or installing any pack, run:

```bash
python3 packages/pack-spec/validate_pack.py packs/<pack-id>
```

The validator checks:
1. Required fields, naming rules, age range, and allowed SPDX license identifiers.
2. Non-empty attribution metadata.
3. No path traversal (`..`), no hidden dotfiles, no external HTTP URLs embedded as local assets.
4. Every referenced `file`, `cover`, `image`, and `audio` asset exists on disk.
5. Valid `words` timing arrays (monotonic timestamps or `-1` gap markers).
