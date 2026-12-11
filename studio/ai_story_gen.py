#!/usr/bin/env python3
"""
LittleStudy AI Content Factory — Trilingual CC0 Picture Book Generator.

Zero required external dependencies (Python 3.12 standard library only).
Supports:
  1. Built-in --offline-demo mode (4-page trilingual CC0 story + procedural pastel SVGs)
  2. Bring-Your-Own-AI mode via OpenAI-compatible / Azure OpenAI / local Ollama endpoints
     configured with AI_API_BASE, AI_API_KEY, and AI_MODEL environment variables
  3. Optional --tts edge (uses `edge-tts` if installed) or --tts none (Web Speech fallback)
  4. Automatic Content Pack Spec v1 validation before exiting

Examples:
    python3 studio/ai_story_gen.py --offline-demo --topic "Little Fox" --out packs/demo-little-fox
    AI_API_BASE=http://localhost:11434/v1 AI_MODEL=qwen2.5:7b \
        python3 studio/ai_story_gen.py --topic "Curious Hedgehog" --out packs/curious-hedgehog
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "packages" / "pack-spec"))
import validate_pack  # noqa: E402

EDGE_VOICES = {
    "yue": "zh-HK-HiuMaanNeural",
    "zh": "zh-CN-XiaoxiaoNeural",
    "en": "en-US-AnaNeural",
}

SCENE_PALETTES = [
    # Morning sunrise meadow
    {"sky_top": "#FFE6B3", "sky_bot": "#FFF8E7", "hill1": "#AED581", "hill2": "#81C784", "accent": "#FFB74D", "mood": "morning"},
    # Breezy sky & pond
    {"sky_top": "#CFE8FC", "sky_bot": "#EDF8FF", "hill1": "#A5D6A7", "hill2": "#66BB6A", "accent": "#4FC3F7", "mood": "explore"},
    # Afternoon rainbow garden
    {"sky_top": "#E1F5FE", "sky_bot": "#FFF3E0", "hill1": "#C5E1A5", "hill2": "#9CCC65", "accent": "#FF8A65", "mood": "rainbow"},
    # Cozy starry twilight
    {"sky_top": "#283593", "sky_bot": "#5C6BC0", "hill1": "#3F51B5", "hill2": "#303F9F", "accent": "#FFF59D", "mood": "night"},
]


def slugify(text: str, prefix: str = "story") -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    if not cleaned:
        digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:6]
        cleaned = f"{prefix}-{digest}"
    elif len(cleaned) < 3:
        cleaned = f"{prefix}-{cleaned}"
    if not cleaned[0].isalnum():
        cleaned = f"{prefix}-{cleaned}"
    return cleaned[:60].rstrip("-")


def _character_svg(topic: str, cx: int = 400, cy: int = 340) -> str:
    """Render a gentle original CC0 storybook friend (fox-style or rounded woodland buddy)."""
    lower = topic.lower()
    is_fox = any(k in lower for k in ("fox", "狐", "cat", "猫", "貓", "wolf"))
    seed = int(hashlib.sha256(topic.encode("utf-8")).hexdigest()[:6], 16)
    if is_fox:
        fur = "#FF8A65"
        ear_inner = "#FFE0B2"
        belly = "#FFF8E1"
    else:
        palette = [
            ("#FFB74D", "#FFF3E0", "#FFFDE7"),
            ("#90CAF9", "#E3F2FD", "#FFFFFF"),
            ("#CE93D8", "#F3E5F5", "#FFFFFF"),
            ("#A5D6A7", "#E8F5E9", "#FFFFFF"),
        ]
        fur, ear_inner, belly = palette[seed % len(palette)]

    if is_fox:
        ears = (
            f'  <polygon points="{cx - 72},{cy - 54} {cx - 56},{cy - 132} {cx - 10},{cy - 82}" fill="{fur}"/>\n'
            f'  <polygon points="{cx - 60},{cy - 68} {cx - 52},{cy - 114} {cx - 22},{cy - 82}" fill="{ear_inner}"/>\n'
            f'  <polygon points="{cx + 72},{cy - 54} {cx + 56},{cy - 132} {cx + 10},{cy - 82}" fill="{fur}"/>\n'
            f'  <polygon points="{cx + 60},{cy - 68} {cx + 52},{cy - 114} {cx + 22},{cy - 82}" fill="{ear_inner}"/>\n'
            f'  <ellipse cx="{cx + 95}" cy="{cy + 78}" rx="56" ry="26" transform="rotate(-18 {cx + 95} {cy + 78})" fill="{fur}"/>\n'
            f'  <ellipse cx="{cx + 132}" cy="{cy + 65}" rx="22" ry="15" transform="rotate(-18 {cx + 132} {cy + 65})" fill="{belly}"/>'
        )
    else:
        ears = (
            f'  <circle cx="{cx - 58}" cy="{cy - 88}" r="30" fill="{fur}"/>\n'
            f'  <circle cx="{cx - 58}" cy="{cy - 88}" r="16" fill="{ear_inner}"/>\n'
            f'  <circle cx="{cx + 58}" cy="{cy - 88}" r="30" fill="{fur}"/>\n'
            f'  <circle cx="{cx + 58}" cy="{cy - 88}" r="16" fill="{ear_inner}"/>'
        )

    return f"""  <!-- Storybook friend -->
{ears}
  <ellipse cx="{cx}" cy="{cy + 72}" rx="74" ry="64" fill="{fur}"/>
  <ellipse cx="{cx}" cy="{cy + 80}" rx="46" ry="44" fill="{belly}"/>
  <circle cx="{cx}" cy="{cy - 22}" r="74" fill="{fur}"/>
  <ellipse cx="{cx}" cy="{cy + 2}" rx="54" ry="38" fill="{belly}"/>
  <circle cx="{cx - 28}" cy="{cy - 28}" r="9" fill="#37474F"/>
  <circle cx="{cx + 28}" cy="{cy - 28}" r="9" fill="#37474F"/>
  <circle cx="{cx - 25}" cy="{cy - 31}" r="3" fill="#FFFFFF"/>
  <circle cx="{cx + 31}" cy="{cy - 31}" r="3" fill="#FFFFFF"/>
  <ellipse cx="{cx}" cy="{cy - 10}" rx="10" ry="7" fill="#37474F"/>
  <path d="M{cx - 14} {cy + 5} Q{cx} {cy + 20} {cx + 14} {cy + 5}" fill="none" stroke="#37474F" stroke-width="5" stroke-linecap="round"/>
  <circle cx="{cx - 42}" cy="{cy - 6}" r="10" fill="#FFAB91" opacity="0.6"/>
  <circle cx="{cx + 42}" cy="{cy - 6}" r="10" fill="#FFAB91" opacity="0.6"/>"""


def render_page_svg(page_index: int, topic: str) -> str:
    pal = SCENE_PALETTES[page_index % len(SCENE_PALETTES)]
    mood = pal["mood"]
    gid = f"bg{page_index + 1}"

    decor = ""
    if mood == "morning":
        decor = """  <circle cx="640" cy="112" r="56" fill="#FFB74D"/>
  <circle cx="640" cy="112" r="78" fill="#FFE082" opacity="0.32"/>
  <g fill="#FFFFFF" opacity="0.9">
    <circle cx="170" cy="128" r="28"/>
    <circle cx="204" cy="118" r="36"/>
    <circle cx="240" cy="130" r="26"/>
    <rect x="165" y="130" width="80" height="24" rx="12"/>
  </g>"""
    elif mood == "explore":
        decor = """  <ellipse cx="620" cy="465" rx="150" ry="38" fill="#81D4FA" opacity="0.82"/>
  <path d="M530 465 Q575 454 620 465 T710 465" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
  <rect x="118" y="210" width="18" height="215" rx="9" fill="#8D6E63"/>
  <circle cx="127" cy="190" r="64" fill="#81C784"/>
  <circle cx="90" cy="222" r="44" fill="#66BB6A"/>
  <circle cx="164" cy="222" r="44" fill="#66BB6A"/>"""
    elif mood == "rainbow":
        decor = """  <path d="M120 410 A280 280 0 0 1 680 410" fill="none" stroke="#EF9A9A" stroke-width="18" opacity="0.72"/>
  <path d="M138 410 A262 262 0 0 1 662 410" fill="none" stroke="#FFCC80" stroke-width="18" opacity="0.75"/>
  <path d="M156 410 A244 244 0 0 1 644 410" fill="none" stroke="#FFF59D" stroke-width="18" opacity="0.78"/>
  <path d="M174 410 A226 226 0 0 1 626 410" fill="none" stroke="#A5D6A7" stroke-width="18" opacity="0.75"/>
  <path d="M192 410 A208 208 0 0 1 608 410" fill="none" stroke="#90CAF9" stroke-width="18" opacity="0.72"/>
  <circle cx="175" cy="465" r="10" fill="#FFF176"/>
  <circle cx="625" cy="472" r="10" fill="#F48FB1"/>"""
    else:
        decor = """  <circle cx="648" cy="112" r="44" fill="#FFF9C4"/>
  <circle cx="668" cy="102" r="38" fill="#32409E"/>
  <circle cx="145" cy="102" r="5" fill="#FFF59D"/>
  <circle cx="235" cy="158" r="4" fill="#FFFFFF" opacity="0.85"/>
  <circle cx="520" cy="96" r="5" fill="#FFF59D"/>
  <circle cx="690" cy="245" r="4" fill="#FFFFFF" opacity="0.8"/>
  <circle cx="165" cy="265" r="5" fill="#FFF59D"/>"""

    character = _character_svg(topic, cx=400, cy=340)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">\n'
        f'  <defs>\n'
        f'    <linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1">\n'
        f'      <stop offset="0%" stop-color="{pal["sky_top"]}"/>\n'
        f'      <stop offset="100%" stop-color="{pal["sky_bot"]}"/>\n'
        f'    </linearGradient>\n'
        f'  </defs>\n'
        f'  <rect width="800" height="560" fill="url(#{gid})"/>\n'
        f'{decor}\n'
        f'  <ellipse cx="240" cy="530" rx="340" ry="120" fill="{pal["hill1"]}"/>\n'
        f'  <ellipse cx="590" cy="540" rx="340" ry="115" fill="{pal["hill2"]}"/>\n'
        f'{character}\n'
        f'</svg>\n'
    )


def build_offline_story(topic: str, num_pages: int) -> dict:
    """Build a complete, warm trilingual CC0 story without any external API call."""
    clean_topic = topic.strip() or "Little Fox"
    zh_name = "小狐狸" if "fox" in clean_topic.lower() else clean_topic
    yue_name = "小狐狸" if "fox" in clean_topic.lower() else clean_topic

    base_pages = [
        {
            "text": {
                "yue": f"朝早陽光暖笠笠！{yue_name}伸個大懶腰，準備出門去森林探險，同大家講聲：早晨！",
                "zh": f"早晨的阳光暖洋洋的！{zh_name}伸个大懒腰，背起小背包准备出发去探索，向大家问声：早上好！",
                "en": f"Warm morning sunshine fills the meadow! {clean_topic} stretches wide and greets the brand-new day: Good morning!",
            },
            "parent_tip": {
                "zh": f"和孩子一起模仿{zh_name}伸个大懒腰，聊聊今天最想发现什么有趣的事情。",
                "en": f"Stretch big together like {clean_topic} and ask what small wonder your child hopes to spot today.",
            },
        },
        {
            "text": {
                "yue": f"行到清清涼涼嘅小溪邊，{yue_name}發現三粒閃閃發亮嘅小石頭，仲輕輕數住：一、二、三！",
                "zh": f"走到清澈的小溪边，{zh_name}发现三颗圆圆亮亮的小石子，忍不住轻声数起来：一、二、三！",
                "en": f"Beside a clear blue stream, {clean_topic} discovers three smooth pebbles and counts them slowly: one, two, three!",
            },
            "parent_tip": {
                "zh": "邀请孩子伸出三根手指一起点数 1、2、3，说说小石子摸起来会是什么感觉。",
                "en": "Count 1, 2, 3 on fingers together and imagine whether the pebbles feel smooth, cool, or bumpy.",
            },
        },
        {
            "text": {
                "yue": f"落完一陣細細嘅毛毛雨，天空出現一條七色彩虹！{yue_name}開心地邀請好朋友一齊分享甜果子。",
                "zh": f"下过一阵轻柔的小雨后，天空挂起一道漂亮的彩虹！{zh_name}开心地把甜果子分给身旁的好朋友。",
                "en": f"After a gentle shower, a bright rainbow arches across the sky! {clean_topic} happily shares sweet berries with a friend.",
            },
            "parent_tip": {
                "zh": "指一指画面里的彩虹颜色，问问孩子：如果是你，会把好东西分享给谁呢？",
                "en": "Trace the rainbow colors together and ask who your child would love to share a snack with.",
            },
        },
        {
            "text": {
                "yue": f"月亮婆婆同星星升上夜空啦。{yue_name}返到暖暖嘅屋企，微笑住講聲：晚安，聽日見！",
                "zh": f"月亮和星星轻轻升上夜空。{zh_name}回到温暖的小窝，安心地闭上眼睛说一声：晚安，明天见！",
                "en": f"The crescent moon and soft stars rise in the twilight sky. {clean_topic} curls up cozy at home and whispers: Good night!",
            },
            "parent_tip": {
                "zh": "自然停止点：故事讲完啦，和屏幕里的小朋友挥挥手说晚安，让眼睛休息一下吧。",
                "en": "Natural stopping point: wave good night to the story friend and take a gentle screen break.",
            },
        },
    ]

    pages = [base_pages[i % len(base_pages)] for i in range(max(1, num_pages))]
    return {
        "title": {
            "yue": f"{yue_name}嘅奇妙一日",
            "zh": f"{zh_name}的奇妙一天",
            "en": f"{clean_topic}'s Gentle Adventure",
        },
        "description": {
            "yue": f"100% 原創 CC0 三語啟蒙小繪本，陪伴小朋友跟住{yue_name}觀察自然、學數數同分享。",
            "zh": f"100% 原创 CC0 三语启蒙小绘本，陪伴孩子跟着{zh_name}观察自然、练习数数与友善分享。",
            "en": f"100% original CC0 trilingual starter picture book following {clean_topic} through a calm day of wonder.",
        },
        "pages": pages,
    }


def _extract_json_object(raw: str) -> dict:
    raw = raw.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw, flags=re.DOTALL)
    if fence:
        raw = fence.group(1)
    else:
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1 and end > start:
            raw = raw[start : end + 1]
    return json.loads(raw)


def generate_via_api(topic: str, num_pages: int, age_min: int, age_max: int) -> dict:
    api_base = os.environ.get("AI_API_BASE", "http://localhost:11434/v1").strip()
    api_key = os.environ.get("AI_API_KEY", "").strip()
    model = os.environ.get("AI_MODEL", "gpt-4o-mini").strip()

    if "/chat/completions" in api_base:
        endpoint = api_base
    else:
        endpoint = f"{api_base.rstrip('/')}/chat/completions"

    system_prompt = (
        "You are a gentle early-childhood picture book author creating calm, screen-healthy, "
        "zero-anxiety trilingual stories (Cantonese 'yue', Simplified Mandarin 'zh', English 'en') "
        "for children. Respond with ONLY valid JSON matching the requested schema."
    )
    user_prompt = (
        f"Write a {num_pages}-page trilingual picture book for ages {age_min}-{age_max} about: {topic}.\n"
        "The final page should end with a calm bedtime/rest natural stopping point.\n"
        "Return strict JSON with keys:\n"
        '{\n'
        '  "title": {"yue": "...", "zh": "...", "en": "..."},\n'
        '  "description": {"yue": "...", "zh": "...", "en": "..."},\n'
        '  "pages": [\n'
        '    {\n'
        '      "text": {"yue": "...", "zh": "...", "en": "..."},\n'
        '      "parent_tip": {"zh": "...", "en": "..."}\n'
        '    }\n'
        '  ]\n'
        '}'
    )

    payload = {
        "model": model,
        "temperature": 0.7,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    headers = {"Content-Type": "application/json"}
    if api_key:
        if "openai.azure.com" in endpoint.lower():
            headers["api-key"] = api_key
        else:
            headers["Authorization"] = f"Bearer {api_key}"

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.URLError as exc:
        raise RuntimeError(
            f"Could not reach AI endpoint {endpoint}: {exc}. "
            "Set AI_API_BASE / AI_API_KEY / AI_MODEL or pass --offline-demo."
        ) from exc

    content = body["choices"][0]["message"]["content"]
    story = _extract_json_object(content)
    if not isinstance(story.get("pages"), list) or not story["pages"]:
        raise RuntimeError("AI response did not contain a non-empty 'pages' list.")
    return story


def maybe_generate_edge_tts(pack_dir: Path, pages: list[dict]) -> None:
    edge_bin = shutil.which("edge-tts")
    if not edge_bin:
        print("[WARN] --tts edge requested, but 'edge-tts' is not installed. Falling back to Web Speech API.")
        return

    audio_dir = pack_dir / "media" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    for idx, page in enumerate(pages, start=1):
        audio_map: dict[str, str] = {}
        for lang, voice in EDGE_VOICES.items():
            line = str(page.get("text", {}).get(lang, "")).strip()
            if not line:
                continue
            rel = f"media/audio/{idx:02d}-{lang}.mp3"
            out_mp3 = pack_dir / rel
            res = subprocess.run(
                [edge_bin, "--voice", voice, "--text", line, "--write-media", str(out_mp3)],
                capture_output=True,
                text=True,
                check=False,
            )
            if res.returncode == 0 and out_mp3.is_file():
                audio_map[lang] = rel
            else:
                print(f"[WARN] edge-tts failed for page {idx} ({lang}): {res.stderr.strip()}")
        if audio_map:
            page["audio"] = audio_map


def write_pack(
    out_dir: Path,
    pack_id: str,
    topic: str,
    story: dict,
    age_min: int,
    age_max: int,
    level: int,
    tts_mode: str,
) -> Path:
    media_dir = out_dir / "media"
    stories_dir = out_dir / "stories"
    media_dir.mkdir(parents=True, exist_ok=True)
    stories_dir.mkdir(parents=True, exist_ok=True)

    item_id = f"cc0-{slugify(topic, prefix='story')}"[:63].rstrip("-")
    book_pages: list[dict] = []
    for idx, page in enumerate(story["pages"]):
        rel_img = f"media/{idx + 1:02d}.svg"
        (out_dir / rel_img).write_text(render_page_svg(idx, topic), encoding="utf-8")
        entry = {
            "image": rel_img,
            "text": page["text"],
        }
        if isinstance(page.get("parent_tip"), dict) and page["parent_tip"]:
            entry["parent_tip"] = page["parent_tip"]
        book_pages.append(entry)

    if tts_mode == "edge":
        maybe_generate_edge_tts(out_dir, book_pages)

    book_doc = {
        "id": item_id,
        "title": story["title"],
        "level": level,
        "age_range": [age_min, age_max],
        "tags": ["story", "trilingual", "generated"],
        "cover": "media/01.svg",
        "attribution": {
            "author": "LittleStudy Studio Generator",
            "illustrator": "LittleStudy Studio Procedural SVG",
            "license": "CC0-1.0",
        },
        "pages": book_pages,
    }
    book_rel = f"stories/{item_id}.json"
    (out_dir / book_rel).write_text(json.dumps(book_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    manifest = {
        "spec_version": "1.0",
        "id": pack_id,
        "version": "1.0.0",
        "domain": "book",
        "title": story["title"],
        "description": story.get("description") or story["title"],
        "languages": ["yue", "zh", "en"],
        "age_range": [age_min, age_max],
        "level": level,
        "license": "CC0-1.0",
        "attribution": {
            "author": "LittleStudy Studio Generator",
            "illustrator": "LittleStudy Studio Procedural SVG",
            "notes": "Generated with studio/ai_story_gen.py under CC0-1.0.",
        },
        "items": [
            {
                "id": item_id,
                "file": book_rel,
                "cover": "media/01.svg",
                "level": level,
                "tags": ["story", "trilingual", "generated"],
            }
        ],
    }
    (out_dir / "pack.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out_dir


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Generate a trilingual CC0-1.0 picture book Content Pack (Spec v1)."
    )
    ap.add_argument("--topic", required=True, help='Story topic or hero name (e.g. "Little Fox")')
    ap.add_argument("--out", required=True, help="Output directory for the generated Content Pack")
    ap.add_argument("--id", dest="pack_id", default="", help="Optional pack id (defaults to slugified topic)")
    ap.add_argument("--pages", type=int, default=4, help="Number of story pages (default: 4)")
    ap.add_argument("--age-min", type=int, default=3, help="Minimum target age (default: 3)")
    ap.add_argument("--age-max", type=int, default=6, help="Maximum target age (default: 6)")
    ap.add_argument("--level", type=int, default=1, help="Reading level 1-5 (default: 1)")
    ap.add_argument(
        "--offline-demo",
        action="store_true",
        help="Generate a complete 4-page trilingual CC0 story + pastel SVGs offline without any API key",
    )
    ap.add_argument(
        "--tts",
        choices=["none", "edge"],
        default="none",
        help="Optional narration audio generator ('none' uses browser Web Speech API; 'edge' invokes edge-tts if installed)",
    )
    args = ap.parse_args()

    out_dir = Path(args.out).resolve()
    pack_id = args.pack_id.strip() or slugify(f"story-{args.topic}")

    if args.offline_demo:
        story = build_offline_story(args.topic, args.pages)
    else:
        try:
            story = generate_via_api(args.topic, args.pages, args.age_min, args.age_max)
        except Exception as exc:
            print(f"[ERROR] {exc}", file=sys.stderr)
            return 1

    write_pack(
        out_dir=out_dir,
        pack_id=pack_id,
        topic=args.topic,
        story=story,
        age_min=args.age_min,
        age_max=args.age_max,
        level=args.level,
        tts_mode=args.tts,
    )
    print(f"[OK] Generated Content Pack at {out_dir}")

    errs = validate_pack.validate_pack(out_dir)
    if errs:
        print(f"[FAIL] {out_dir}")
        for e in errs:
            print(f"  - {e}")
        return 1

    print(f"[PASS] {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
