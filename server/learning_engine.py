"""
LittleStudy OS — Learning Center Engine & Progression Logic (v1.4).

Pure Python stdlib + sqlite3 module (portable across sibling deployments).
Provides:
- Gentle, non-RNG, never-wilting Learning Garden state (water drops, tree XP, 20 stickers)
- Spaced-repetition skill mastery tracking and deterministic completion rewards
- Interest-Led Personalization & rotating Weekly Thematic Discovery Engine
- Personalized daily 3-step Adventure Plan with trilingual balance & parent pins
- Warm, non-anxious weekly parent coaching insights (incl. AAP 2026 co-viewing projects)
"""

from __future__ import annotations

import json
import re
import sqlite3
import time
from datetime import datetime, timedelta, tzinfo
from typing import Any

ALL_DOMAINS = ("book", "phonics", "math", "science", "habit", "art", "focus")
SUPPORTED_LANGS = ("yue", "zh", "en")
COMPLETION_EVENT_TYPES = (
    "story_complete",
    "activity_complete",
    "offline_mission_done",
    "creation_save",
)

MAX_WATER_DROPS = 99
MAX_PLACED_STICKERS = 24
DEFAULT_UNLOCKED_STICKERS = ["panda", "sun"]
DEFAULT_PLACED_STICKERS = [
    {"id": "sun", "x": 18, "y": 20},
    {"id": "panda", "x": 50, "y": 76},
]

DOMAIN_EMOJI: dict[str, str] = {
    "book": "📖",
    "phonics": "🔤",
    "math": "🔢",
    "science": "🌿",
    "habit": "🌤️",
    "art": "🎨",
    "focus": "🧩",
}

DOMAIN_LABEL_ZH: dict[str, str] = {
    "book": "双语绘本",
    "phonics": "自然拼读",
    "math": "数学思维",
    "science": "自然探索",
    "habit": "情绪与习惯",
    "art": "小小画室",
    "focus": "静心逻辑",
}

LANG_LABEL_ZH: dict[str, str] = {
    "yue": "粤语",
    "zh": "普通话",
    "en": "英语",
}

ART_STUDIO_ITEM_ID = "art-studio"
ART_STUDIO_TITLE: dict[str, str] = {
    "yue": "小小畫室：畫一幅今日嘅畫",
    "zh": "小小画室：画一幅今天的画",
    "en": "Little Art Studio: Draw Today's Picture",
}

# 20 deterministic, non-RNG collectible garden stickers
STICKER_CATALOG: list[dict[str, Any]] = [
    {"id": "panda", "emoji": "🐼", "name": {"yue": "小熊貓", "zh": "小熊猫", "en": "Little Panda"}, "category": "animals"},
    {"id": "sun", "emoji": "☀️", "name": {"yue": "暖暖太陽", "zh": "暖暖太阳", "en": "Warm Sun"}, "category": "sky"},
    {"id": "butterfly", "emoji": "🦋", "name": {"yue": "藍蝴蝶", "zh": "蓝蝴蝶", "en": "Blue Butterfly"}, "category": "nature"},
    {"id": "rainbow", "emoji": "🌈", "name": {"yue": "七色彩虹", "zh": "七色彩虹", "en": "Rainbow"}, "category": "sky"},
    {"id": "flower", "emoji": "🌸", "name": {"yue": "櫻花朵朵", "zh": "樱花朵朵", "en": "Blossom"}, "category": "nature"},
    {"id": "bee", "emoji": "🐝", "name": {"yue": "小蜜蜂", "zh": "小蜜蜂", "en": "Busy Bee"}, "category": "nature"},
    {"id": "fox", "emoji": "🦊", "name": {"yue": "小狐狸", "zh": "小狐狸", "en": "Little Fox"}, "category": "animals"},
    {"id": "rabbit", "emoji": "🐰", "name": {"yue": "小白兔", "zh": "小白兔", "en": "Bunny"}, "category": "animals"},
    {"id": "star", "emoji": "⭐", "name": {"yue": "閃亮星星", "zh": "闪亮星星", "en": "Shining Star"}, "category": "sky"},
    {"id": "cloud", "emoji": "☁️", "name": {"yue": "棉花雲", "zh": "棉花云", "en": "Fluffy Cloud"}, "category": "sky"},
    {"id": "apple", "emoji": "🍎", "name": {"yue": "紅蘋果", "zh": "红苹果", "en": "Red Apple"}, "category": "nature"},
    {"id": "bird", "emoji": "🐦", "name": {"yue": "唱歌小鳥", "zh": "唱歌小鸟", "en": "Songbird"}, "category": "animals"},
    {"id": "rocket", "emoji": "🚀", "name": {"yue": "小火箭", "zh": "小火箭", "en": "Little Rocket"}, "category": "wonder"},
    {"id": "whale", "emoji": "🐳", "name": {"yue": "噴水鯨魚", "zh": "喷水鲸鱼", "en": "Happy Whale"}, "category": "animals"},
    {"id": "dino", "emoji": "🦕", "name": {"yue": "長頸恐龍", "zh": "长颈恐龙", "en": "Gentle Dino"}, "category": "animals"},
    {"id": "owl", "emoji": "🦉", "name": {"yue": "聰明貓頭鷹", "zh": "聪明猫头鹰", "en": "Wise Owl"}, "category": "animals"},
    {"id": "moon", "emoji": "🌙", "name": {"yue": "彎彎月亮", "zh": "弯弯月亮", "en": "Crescent Moon"}, "category": "sky"},
    {"id": "balloon", "emoji": "🎈", "name": {"yue": "紅氣球", "zh": "红气球", "en": "Red Balloon"}, "category": "wonder"},
    {"id": "mushroom", "emoji": "🍄", "name": {"yue": "小蘑菇", "zh": "小蘑菇", "en": "Toadstool"}, "category": "nature"},
    {"id": "kite", "emoji": "🪁", "name": {"yue": "飛天風箏", "zh": "飞天风筝", "en": "Flying Kite"}, "category": "wonder"},
]
STICKER_BY_ID: dict[str, dict[str, Any]] = {s["id"]: s for s in STICKER_CATALOG}

# 5 gentle, never-wilting tree growth stages
TREE_STAGES: list[dict[str, Any]] = [
    {
        "stage": 1,
        "min_xp": 0,
        "next_xp": 2,
        "emoji": "🌱",
        "label": {"yue": "小種子", "zh": "小种子", "en": "Little Seed"},
    },
    {
        "stage": 2,
        "min_xp": 2,
        "next_xp": 5,
        "emoji": "🌿",
        "label": {"yue": "嫩綠小芽", "zh": "嫩绿小芽", "en": "Happy Sprout"},
    },
    {
        "stage": 3,
        "min_xp": 5,
        "next_xp": 9,
        "emoji": "🪴",
        "label": {"yue": "成長小樹苗", "zh": "成长小树苗", "en": "Growing Sapling"},
    },
    {
        "stage": 4,
        "min_xp": 9,
        "next_xp": 15,
        "emoji": "🌸",
        "label": {"yue": "開花大樹", "zh": "开花大树", "en": "Blooming Tree"},
    },
    {
        "stage": 5,
        "min_xp": 15,
        "next_xp": None,
        "emoji": "🏡",
        "label": {"yue": "星空樹屋", "zh": "星空树屋", "en": "Starry Treehouse"},
    },
]

# ==================== Interest-Led Personalization & Weekly Themes (v1.4) ====================

DEFAULT_INTERESTS: list[str] = ["animals", "nature"]
MAX_CHILD_INTERESTS = 4

INTEREST_CATALOG: list[dict[str, Any]] = [
    {
        "id": "animals",
        "emoji": "🐾",
        "name": {"yue": "動物朋友", "zh": "动物朋友", "en": "Animal Friends"},
        "keywords": [
            "panda", "cat", "dog", "animal", "duck", "frog", "bear", "bee", "fox",
            "lion", "rabbit", "bird", "ant", "fish",
            "熊", "猫", "狗", "动物", "鸭", "蛙", "鸟", "虫", "狐", "兔", "猪", "羊", "猴",
        ],
    },
    {
        "id": "nature",
        "emoji": "🌿",
        "name": {"yue": "自然探秘", "zh": "自然探秘", "en": "Nature Explorer"},
        "keywords": [
            "rain", "leaf", "leaves", "sun", "cloud", "seed", "tree", "flower",
            "rainbow", "day", "night", "earth", "star", "nature",
            "雨", "叶", "树", "花", "彩虹", "太阳", "云", "种子", "天空", "自然", "水",
        ],
    },
    {
        "id": "daily",
        "emoji": "🏠",
        "name": {"yue": "成長習慣", "zh": "成长习惯", "en": "Daily Habits"},
        "keywords": [
            "bed", "sleep", "morning", "brush", "routine", "feelings", "kind",
            "friend", "family", "home", "soap", "wash",
            "睡", "刷牙", "习惯", "情绪", "朋友", "家人", "妈妈", "爸爸", "分享", "洗手",
        ],
    },
    {
        "id": "numbers",
        "emoji": "🔢",
        "name": {"yue": "數字魔法", "zh": "数字魔法", "en": "Number Magic"},
        "keywords": [
            "ten", "frame", "count", "bond", "number", "math", "apple", "add",
            "数", "分合", "凑十", "算",
        ],
    },
    {
        "id": "words",
        "emoji": "🔤",
        "name": {"yue": "拼讀兒歌", "zh": "拼读儿歌", "en": "Phonics & Words"},
        "keywords": [
            "phonics", "cvc", "word", "letter", "blend", "read",
            "拼读", "字母", "词",
        ],
    },
    {
        "id": "logic",
        "emoji": "🧩",
        "name": {"yue": "益智探索", "zh": "益智探索", "en": "Puzzles & Logic"},
        "keywords": [
            "pattern", "odd", "memory", "logic", "sort", "focus", "shape",
            "规律", "找不同", "记忆", "专注", "排序",
        ],
    },
]
INTEREST_BY_ID: dict[str, dict[str, Any]] = {item["id"]: item for item in INTEREST_CATALOG}

INTEREST_DOMAIN_MAP: dict[str, tuple[str, ...]] = {
    "animals": (),
    "nature": ("science",),
    "daily": ("habit",),
    "numbers": ("math",),
    "words": ("phonics",),
    "logic": ("focus",),
}

WEEKLY_THEMES: list[dict[str, Any]] = [
    {
        "id": "forest-friends",
        "emoji": "🐾",
        "title": {
            "yue": "森林動物好朋友週",
            "zh": "森林动物好朋友周",
            "en": "Forest Animal Friends Week",
        },
        "subtitle": {
            "yue": "跟住小熊貓同森林夥伴，一齊聽故事、學新詞",
            "zh": "跟着小熊猫和森林伙伴，一起听故事、认新词",
            "en": "Follow Little Panda and forest friends through stories and words",
        },
        "interest_ids": ["animals", "nature"],
        "keywords": [
            "panda", "animal", "cat", "dog", "duck", "frog", "bear", "fox", "rabbit", "bird",
            "熊", "猫", "狗", "动物", "鸭", "蛙", "鸟", "狐", "兔",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：帶小朋友去公園或者樓下散步，一齊搵 3 種小動物或小昆蟲（例如雀仔、螞蟻、貓仔），返屋企畫低佢哋，再用三語同佢哋打招呼！",
            "zh": "周末亲子小任务：带孩子去公园或小区散步，一起寻找 3 种小动物或小昆虫（如小鸟、蚂蚁、小猫），回家画下来并用三语给它们打招呼！",
            "en": "Weekend Family Project: Take a neighborhood walk to spot 3 friendly animals or bugs, draw them together at home, and greet each one in three languages!",
        },
    },
    {
        "id": "sky-and-leaves",
        "emoji": "🌿",
        "title": {
            "yue": "落葉與天氣探秘週",
            "zh": "落叶与天气探秘周",
            "en": "Leaves, Rain & Sky Week",
        },
        "subtitle": {
            "yue": "抬頭睇雲朵、低頭拾落葉，發現大自然嘅小秘密",
            "zh": "抬头看云朵、低头拾落叶，发现大自然的小秘密",
            "en": "Look up at clouds and gather leaves to discover nature's wonders",
        },
        "interest_ids": ["nature", "animals"],
        "keywords": [
            "rain", "leaf", "leaves", "sun", "cloud", "seed", "tree", "flower", "rainbow", "nature", "science",
            "雨", "叶", "树", "花", "彩虹", "太阳", "云", "种子", "自然", "水",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：帶小朋友去公園收集 3 塊唔同形狀嘅落葉，返屋企一齊貼喺畫紙上面，再用三語講出佢哋嘅顏色同大細！",
            "zh": "周末亲子小任务：带孩子去公园收集 3 片不同形状的落叶，回家一起贴在纸上并用三语说出它们的颜色！",
            "en": "Weekend Family Project: Collect 3 fallen leaves of different shapes at the park, tape them onto paper at home, and name their colors in all three languages!",
        },
    },
    {
        "id": "cozy-home-habits",
        "emoji": "🏠",
        "title": {
            "yue": "暖心生活小管家週",
            "zh": "暖心生活小管家周",
            "en": "Cozy Home & Kind Habits Week",
        },
        "subtitle": {
            "yue": "由早晨刷牙到睡前晚安，一齊練習溫柔好習慣",
            "zh": "从早晨刷牙到睡前晚安，一起练习温柔好习惯",
            "en": "From morning helpers to bedtime calm, practice gentle everyday habits",
        },
        "interest_ids": ["daily", "animals"],
        "keywords": [
            "bed", "sleep", "morning", "brush", "routine", "feelings", "kind", "friend", "family", "home", "habit",
            "睡", "刷牙", "习惯", "情绪", "朋友", "家人", "分享", "洗手",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：邀請小朋友做一次「小小生活管家」，一齊執玩具或者整一份簡單生果拼盤，做完之後互相抱抱，再用三語講一句「多謝你」！",
            "zh": "周末亲子小任务：邀请孩子当一次「小小生活管家」，一起整理玩具或准备一份简单水果拼盘，完成后互相拥抱并用三语说一句「谢谢你」！",
            "en": "Weekend Family Project: Invite your child to be a Little Home Helper—tidy toys or make a simple fruit plate together, then share a hug and say 'thank you' in three languages!",
        },
    },
    {
        "id": "number-kitchen",
        "emoji": "🔢",
        "title": {
            "yue": "生活數字魔法週",
            "zh": "生活数字魔法周",
            "en": "Everyday Number Magic Week",
        },
        "subtitle": {
            "yue": "用十格陣同分分合合，玩出對數字嘅親切感",
            "zh": "用十格阵和分分合合，玩出对数字的亲切感",
            "en": "Play with ten-frames and friendly number bonds in everyday life",
        },
        "interest_ids": ["numbers", "daily"],
        "keywords": [
            "ten", "frame", "count", "bond", "number", "math", "apple", "add",
            "数", "分合", "凑十", "算",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：用屋企嘅 10 粒提子、積木或者車厘茄玩「分分合合」遊戲，畀小朋友親手將 5 或者 10 分成兩堆，邊分邊用三語數一數！",
            "zh": "周末亲子小任务：用家里的 10 颗葡萄、积木或小番茄玩「分分合合」游戏，让孩子动手把 5 或 10 分成两堆，边分边用三语数一数！",
            "en": "Weekend Family Project: Use 10 grapes, blocks, or cherry tomatoes to split 5 or 10 into two groups together and count them aloud in three languages!",
        },
    },
    {
        "id": "sound-and-rhyme",
        "emoji": "🔤",
        "title": {
            "yue": "聲音拼讀冒險週",
            "zh": "声音拼读冒险周",
            "en": "Sounds & Phonics Adventure Week",
        },
        "subtitle": {
            "yue": "聽一聽字母唱歌，把小聲音拼成有趣單詞",
            "zh": "听一听字母唱歌，把小声音拼成有趣单词",
            "en": "Listen to playful letter sounds and blend them into joyful words",
        },
        "interest_ids": ["words", "animals"],
        "keywords": [
            "phonics", "cvc", "word", "letter", "blend", "read",
            "拼读", "字母", "词",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：喺屋企玩 5 分鐘「聲音尋寶」——家長讀出開頭發音（例如 /b/ 或者 /c/），等小朋友喺客廳搵出 3 件對應小物件，一齊大聲讀出嚟！",
            "zh": "周末亲子小任务：在家里玩 5 分钟「声音寻宝」——家长说出首字母发音（如 /b/ 或 /c/），让孩子在客厅找出 3 件对应小物品并一起大声读出来！",
            "en": "Weekend Family Project: Play a 5-minute 'Sound Treasure Hunt' at home—say a starting letter sound (like /b/ or /c/) and find 3 household objects that begin with it!",
        },
    },
    {
        "id": "little-detective",
        "emoji": "🧩",
        "title": {
            "yue": "小小觀察家邏輯週",
            "zh": "小小观察家逻辑周",
            "en": "Little Detective & Patterns Week",
        },
        "subtitle": {
            "yue": "靜心搵規律、配對同分類，發現藏起來嘅小線索",
            "zh": "静心找规律、配对与分类，发现藏起来的小线索",
            "en": "Spot hidden patterns, sort shapes, and enjoy calm detective play",
        },
        "interest_ids": ["logic", "numbers"],
        "keywords": [
            "pattern", "odd", "memory", "logic", "sort", "focus", "shape",
            "规律", "找不同", "记忆", "专注", "排序",
        ],
        "weekend_family_project": {
            "yue": "週末親子小任務：用屋企嘅湯匙、杯或者彩色積木砌出「紅-藍-紅-藍」規律小火車，等小朋友估下一個擺咩，再輪到小朋友出題考爸爸媽媽！",
            "zh": "周末亲子小任务：用家里的勺子、杯子或彩色积木摆出「红-蓝-红-蓝」规律小火车，让孩子猜下一个放什么，再由孩子出题考考爸爸妈妈！",
            "en": "Weekend Family Project: Line up spoons, cups, or colored blocks in a repeating pattern, let your child guess what comes next, then swap roles so they quiz you!",
        },
    },
]


# ==================== Internal Helpers ====================

def domain_emoji(domain: str) -> str:
    return DOMAIN_EMOJI.get(domain, "✨")


def _fetch_all(conn: sqlite3.Connection, sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    cur = conn.execute(sql, params)
    cols = [d[0] for d in (cur.description or [])]
    return [dict(zip(cols, row)) for row in cur.fetchall()]


def _fetch_one(conn: sqlite3.Connection, sql: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    cur = conn.execute(sql, params)
    row = cur.fetchone()
    if row is None:
        return None
    cols = [d[0] for d in (cur.description or [])]
    return dict(zip(cols, row))


def _row_to_dict(row: Any) -> dict[str, Any]:
    if isinstance(row, dict):
        return dict(row)
    return {k: row[k] for k in row.keys()}


def _stage_for_xp(tree_xp: int) -> dict[str, Any]:
    xp = max(0, int(tree_xp))
    chosen = TREE_STAGES[0]
    for st in TREE_STAGES:
        if xp >= st["min_xp"]:
            chosen = st
    return chosen


def _normalize_title(raw_title: Any, fallback: str) -> dict[str, str]:
    if isinstance(raw_title, dict):
        zh = str(raw_title.get("zh") or raw_title.get("yue") or raw_title.get("en") or fallback)
        yue = str(raw_title.get("yue") or raw_title.get("zh") or raw_title.get("en") or fallback)
        en = str(raw_title.get("en") or raw_title.get("zh") or raw_title.get("yue") or fallback)
        return {"yue": yue, "zh": zh, "en": en}
    text = str(raw_title or fallback)
    return {"yue": text, "zh": text, "en": text}


def _safe_json_list(raw: str | None, default: list[Any]) -> list[Any]:
    if not raw:
        return list(default)
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return parsed
    except Exception:
        pass
    return list(default)


def parse_child_interests(child_row: Any) -> list[str]:
    """Safely parse child's interest badge IDs (valid INTEREST_CATALOG IDs, max 4)."""
    if child_row is None:
        return list(DEFAULT_INTERESTS)
    child = _row_to_dict(child_row)
    raw = child.get("interests")
    if isinstance(raw, list):
        candidates = raw
    else:
        raw_json = child.get("interests_json")
        if raw_json is None or raw_json == "":
            return list(DEFAULT_INTERESTS)
        candidates = _safe_json_list(str(raw_json), DEFAULT_INTERESTS)

    cleaned: list[str] = []
    seen: set[str] = set()
    for item in candidates:
        if not isinstance(item, str):
            continue
        iid = item.strip()
        if iid in INTEREST_BY_ID and iid not in seen:
            cleaned.append(iid)
            seen.add(iid)
            if len(cleaned) >= MAX_CHILD_INTERESTS:
                break
    return cleaned if cleaned else list(DEFAULT_INTERESTS)


def get_current_weekly_theme(now_dt: datetime | None = None) -> dict[str, Any]:
    """Return the active rotating Weekly Discovery Theme deterministically by ISO week."""
    dt = now_dt if now_dt is not None else datetime.now()
    iso = dt.isocalendar()
    iso_year = int(iso[0])
    iso_week = int(iso[1])
    base = WEEKLY_THEMES[iso_week % len(WEEKLY_THEMES)]
    return {
        "id": base["id"],
        "emoji": base["emoji"],
        "iso_week": iso_week,
        "week_label": f"{iso_year}-W{iso_week:02d}",
        "title": dict(base["title"]),
        "subtitle": dict(base["subtitle"]),
        "interest_ids": list(base["interest_ids"]),
        "keywords": list(base["keywords"]),
        "weekend_family_project": dict(base["weekend_family_project"]),
    }


def _build_item_searchable(item: dict[str, Any], domain: str) -> tuple[str, set[str]]:
    parts: list[str] = [
        str(item.get("id") or ""),
        str(domain or ""),
        str(item.get("pack_id") or ""),
    ]
    raw_title = item.get("title")
    if isinstance(raw_title, dict):
        parts.extend(str(v) for v in raw_title.values() if v)
    elif raw_title:
        parts.append(str(raw_title))
    raw_tags = item.get("tags")
    if isinstance(raw_tags, list):
        parts.extend(str(t) for t in raw_tags if t)
    haystack = " ".join(parts).lower()
    # Avoid matching "自然" (nature) inside the Chinese phonics phrase "自然拼读"
    haystack = haystack.replace("自然拼读", "拼读").replace("自然拼讀", "拼讀")
    tokens = set(re.findall(r"[a-z0-9]+", haystack))
    return haystack, tokens


def _keyword_matches(keyword: str, haystack: str, tokens: set[str]) -> bool:
    kw = keyword.strip().lower()
    if not kw:
        return False
    if kw.isascii():
        return kw in tokens or f"{kw}s" in tokens
    return kw in haystack


def _item_relevance_bonus(
    item: dict[str, Any],
    domain: str,
    child_interests: list[str],
    current_theme: dict[str, Any],
) -> int:
    """Gentle relevance bonus (0..5) when an item matches child interests or the weekly theme."""
    haystack, tokens = _build_item_searchable(item, domain)
    score = 0

    interest_hits = 0
    for iid in child_interests:
        spec = INTEREST_BY_ID.get(iid)
        if not spec:
            continue
        domain_hit = domain in INTEREST_DOMAIN_MAP.get(iid, ())
        kw_hit = any(_keyword_matches(kw, haystack, tokens) for kw in spec["keywords"])
        if domain_hit or kw_hit:
            interest_hits += 1
            if interest_hits >= 2:
                break
    score += interest_hits * 2

    theme_domain_hit = any(
        domain in INTEREST_DOMAIN_MAP.get(iid, ())
        for iid in current_theme.get("interest_ids", [])
    )
    theme_kw_hit = any(
        _keyword_matches(kw, haystack, tokens)
        for kw in current_theme.get("keywords", [])
    )
    if theme_domain_hit or theme_kw_hit:
        score += 1

    return score


def _domain_affinity(
    domain: str,
    child_interests: list[str],
    current_theme: dict[str, Any],
) -> int:
    score = 0
    if any(domain in INTEREST_DOMAIN_MAP.get(iid, ()) for iid in child_interests):
        score += 2
    if any(domain in INTEREST_DOMAIN_MAP.get(iid, ()) for iid in current_theme.get("interest_ids", [])):
        score += 1
    return score


def _format_garden(row: dict[str, Any]) -> dict[str, Any]:
    tree_xp = max(0, int(row.get("tree_xp") or 0))
    water_drops = max(0, int(row.get("water_drops") or 0))
    stage = _stage_for_xp(tree_xp)

    raw_unlocked = _safe_json_list(row.get("unlocked_stickers_json"), DEFAULT_UNLOCKED_STICKERS)
    unlocked: list[str] = []
    seen: set[str] = set()
    for sid in raw_unlocked:
        if isinstance(sid, str) and sid in STICKER_BY_ID and sid not in seen:
            unlocked.append(sid)
            seen.add(sid)
    for starter in DEFAULT_UNLOCKED_STICKERS:
        if starter not in seen:
            unlocked.append(starter)
            seen.add(starter)

    raw_placed = _safe_json_list(row.get("placed_stickers_json"), DEFAULT_PLACED_STICKERS)
    placed: list[dict[str, Any]] = []
    for item in raw_placed[:MAX_PLACED_STICKERS]:
        if isinstance(item, dict) and item.get("id") in seen:
            try:
                x = round(max(5.0, min(95.0, float(item.get("x", 50)))), 1)
                y = round(max(10.0, min(92.0, float(item.get("y", 60)))), 1)
                placed.append({"id": str(item["id"]), "x": x, "y": y})
            except (TypeError, ValueError):
                continue

    return {
        "child_id": str(row["child_id"]),
        "water_drops": water_drops,
        "tree_xp": tree_xp,
        "tree_stage": stage["stage"],
        "stage_emoji": stage["emoji"],
        "stage_label": dict(stage["label"]),
        "stage_min_xp": stage["min_xp"],
        "next_stage_xp": stage["next_xp"],
        "unlocked_stickers": unlocked,
        "placed_stickers": placed,
        "sticker_catalog": STICKER_CATALOG,
        "tree_stages": TREE_STAGES,
        "updated_at": int(row.get("updated_at") or 0),
    }


def _ensure_garden_row(conn: sqlite3.Connection, child_id: str, now: int) -> tuple[dict[str, Any], bool]:
    row = _fetch_one(conn, "SELECT * FROM garden_state WHERE child_id = ?", (child_id,))
    if row is not None:
        return row, False
    conn.execute(
        "INSERT OR IGNORE INTO garden_state"
        "(child_id, water_drops, tree_xp, unlocked_stickers_json, placed_stickers_json, updated_at) "
        "VALUES(?, 1, 0, ?, ?, ?)",
        (
            child_id,
            json.dumps(DEFAULT_UNLOCKED_STICKERS, separators=(",", ":")),
            json.dumps(DEFAULT_PLACED_STICKERS, separators=(",", ":")),
            now,
        ),
    )
    row = _fetch_one(conn, "SELECT * FROM garden_state WHERE child_id = ?", (child_id,))
    assert row is not None
    return row, True


def _expected_unlocked_count(total_completions: int) -> int:
    """
    Starter pack gives 2 stickers (panda, sun).
    Bonus stickers unlock deterministically at total completions: 1, 2, 4, 6, 8, 10, ...
    """
    if total_completions <= 0:
        bonus = 0
    elif total_completions == 1:
        bonus = 1
    else:
        bonus = 1 + (total_completions // 2)
    return min(len(STICKER_CATALOG), len(DEFAULT_UNLOCKED_STICKERS) + bonus)


def _review_interval_sec(completions: int) -> int:
    if completions <= 1:
        return 1 * 86400
    if completions == 2:
        return 3 * 86400
    if completions == 3:
        return 7 * 86400
    return 14 * 86400


# ==================== Garden & Progression APIs ====================

def get_or_init_garden(conn: sqlite3.Connection, child_id: str, *, commit: bool = True) -> dict[str, Any]:
    now = int(time.time())
    row, inserted = _ensure_garden_row(conn, child_id, now)
    if inserted and commit:
        conn.commit()
    return _format_garden(row)


def water_garden_tree(conn: sqlite3.Connection, child_id: str, now_ts: int | None = None) -> dict[str, Any]:
    now = int(now_ts) if now_ts is not None else int(time.time())
    row, inserted = _ensure_garden_row(conn, child_id, now)
    water_drops = max(0, int(row["water_drops"] or 0))
    tree_xp = max(0, int(row["tree_xp"] or 0))

    if water_drops <= 0:
        if inserted:
            conn.commit()
        return {
            "ok": False,
            "reason": "no_water",
            "leveled_up": False,
            "garden": _format_garden(row),
        }

    old_stage = _stage_for_xp(tree_xp)["stage"]
    new_drops = water_drops - 1
    new_xp = tree_xp + 1
    new_stage = _stage_for_xp(new_xp)["stage"]

    conn.execute(
        "UPDATE garden_state SET water_drops = ?, tree_xp = ?, updated_at = ? WHERE child_id = ?",
        (new_drops, new_xp, now, child_id),
    )
    conn.commit()

    updated = _fetch_one(conn, "SELECT * FROM garden_state WHERE child_id = ?", (child_id,))
    assert updated is not None
    return {
        "ok": True,
        "leveled_up": new_stage > old_stage,
        "garden": _format_garden(updated),
    }


def save_placed_stickers(
    conn: sqlite3.Connection,
    child_id: str,
    placed: list[dict[str, Any]],
    now_ts: int | None = None,
) -> dict[str, Any]:
    now = int(now_ts) if now_ts is not None else int(time.time())
    row, _ = _ensure_garden_row(conn, child_id, now)
    garden = _format_garden(row)
    unlocked_set = set(garden["unlocked_stickers"])

    cleaned: list[dict[str, Any]] = []
    for entry in (placed or []):
        if len(cleaned) >= MAX_PLACED_STICKERS:
            break
        if not isinstance(entry, dict):
            continue
        sid = str(entry.get("id") or "").strip()
        if sid not in unlocked_set or sid not in STICKER_BY_ID:
            continue
        try:
            x = round(max(5.0, min(95.0, float(entry.get("x", 50)))), 1)
            y = round(max(10.0, min(92.0, float(entry.get("y", 60)))), 1)
        except (TypeError, ValueError):
            continue
        cleaned.append({"id": sid, "x": x, "y": y})

    conn.execute(
        "UPDATE garden_state SET placed_stickers_json = ?, updated_at = ? WHERE child_id = ?",
        (json.dumps(cleaned, separators=(",", ":")), now, child_id),
    )
    conn.commit()

    updated = _fetch_one(conn, "SELECT * FROM garden_state WHERE child_id = ?", (child_id,))
    assert updated is not None
    return _format_garden(updated)


def record_completion_and_reward(
    conn: sqlite3.Connection,
    child_id: str,
    item_id: str,
    domain: str,
    now_ts: int | None = None,
) -> dict[str, Any]:
    """
    Record an item completion into skill_mastery, complete matching pending
    parent_assignments, award +1 water drop, and deterministically unlock a
    garden sticker at milestone total completions (1, 2, 4, 6, 8, ...).

    Note: Caller is responsible for conn.commit() so batch telemetry ingestion
    and creation writes remain transactional.
    """
    now = int(now_ts) if now_ts is not None else int(time.time())
    clean_domain = domain if domain in ALL_DOMAINS else "book"

    existing = _fetch_one(
        conn,
        "SELECT attempts, completions FROM skill_mastery WHERE child_id = ? AND item_id = ?",
        (child_id, item_id),
    )
    new_attempts = (int(existing["attempts"]) if existing else 0) + 1
    new_completions = (int(existing["completions"]) if existing else 0) + 1
    mastery_level = min(3, new_completions)
    next_review_ts = now + _review_interval_sec(new_completions)

    conn.execute(
        "INSERT INTO skill_mastery"
        "(child_id, item_id, domain, attempts, completions, mastery_level, last_practiced_ts, next_review_ts) "
        "VALUES(?, ?, ?, ?, ?, ?, ?, ?) "
        "ON CONFLICT(child_id, item_id) DO UPDATE SET "
        "domain = excluded.domain, "
        "attempts = excluded.attempts, "
        "completions = excluded.completions, "
        "mastery_level = excluded.mastery_level, "
        "last_practiced_ts = excluded.last_practiced_ts, "
        "next_review_ts = excluded.next_review_ts",
        (child_id, item_id, clean_domain, new_attempts, new_completions, mastery_level, now, next_review_ts),
    )

    # Complete matching pending parent assignments (art creations also complete art-studio pins)
    if clean_domain == "art":
        conn.execute(
            "UPDATE parent_assignments SET status = 'completed', completed_at = ? "
            "WHERE child_id = ? AND status = 'pending' AND (item_id = ? OR item_type = 'art')",
            (now, child_id, item_id),
        )
    else:
        conn.execute(
            "UPDATE parent_assignments SET status = 'completed', completed_at = ? "
            "WHERE child_id = ? AND status = 'pending' AND item_id = ?",
            (now, child_id, item_id),
        )

    # Award +1 water drop (generous cap to avoid overflow)
    garden_row, _ = _ensure_garden_row(conn, child_id, now)
    garden_before = _format_garden(garden_row)
    old_drops = garden_before["water_drops"]
    new_drops = min(MAX_WATER_DROPS, old_drops + 1)
    water_earned = new_drops - old_drops

    # Deterministic sticker unlock check based on total completions across all skills
    tot_row = _fetch_one(
        conn,
        "SELECT COALESCE(SUM(completions), 0) AS total FROM skill_mastery WHERE child_id = ?",
        (child_id,),
    )
    total_completions = int(tot_row["total"]) if tot_row else new_completions

    unlocked = list(garden_before["unlocked_stickers"])
    unlocked_set = set(unlocked)
    newly_unlocked: dict[str, Any] | None = None

    target_count = _expected_unlocked_count(total_completions)
    if len(unlocked) < target_count:
        for sticker in STICKER_CATALOG:
            if sticker["id"] not in unlocked_set:
                unlocked.append(sticker["id"])
                unlocked_set.add(sticker["id"])
                newly_unlocked = dict(sticker)
                break

    conn.execute(
        "UPDATE garden_state SET water_drops = ?, unlocked_stickers_json = ?, updated_at = ? WHERE child_id = ?",
        (new_drops, json.dumps(unlocked, separators=(",", ":")), now, child_id),
    )

    garden_after = get_or_init_garden(conn, child_id, commit=False)
    return {
        "item_id": item_id,
        "domain": clean_domain,
        "mastery_level": mastery_level,
        "completions": new_completions,
        "water_earned": water_earned,
        "newly_unlocked_sticker": newly_unlocked,
        "garden": garden_after,
    }


# ==================== Daily Adventure Plan ====================

def _time_greeting(name: str, hour: int) -> dict[str, str]:
    if 5 <= hour <= 11:
        return {
            "period": "morning",
            "yue": f"早晨，{name}！今日一齊去探險啦",
            "zh": f"早上好，{name}！今天一起去探险吧",
            "en": f"Good morning, {name}! Ready for today's adventure?",
        }
    if 12 <= hour <= 17:
        return {
            "period": "afternoon",
            "yue": f"午安，{name}！睇下今日有咩好玩",
            "zh": f"下午好，{name}！看看今天有什么好玩的",
            "en": f"Good afternoon, {name}! Let's discover something fun!",
        }
    return {
        "period": "evening",
        "yue": f"晚上好，{name}！輕鬆聽個故事休息下啦",
        "zh": f"晚上好，{name}！轻松听个故事放松一下吧",
        "en": f"Good evening, {name}! Time for a cozy story and calm play.",
    }


def _compute_recommended_level(birth_year: int, now_year: int, mastery_map: dict[str, dict[str, Any]]) -> int:
    age = max(2, now_year - int(birth_year or 2022))
    if age <= 4:
        base = 1
    elif age <= 6:
        base = 2
    else:
        base = 3

    mastered = sum(1 for m in mastery_map.values() if int(m.get("mastery_level") or 0) >= 3)
    practiced = len(mastery_map)
    avg_mastery = (
        sum(int(m.get("mastery_level") or 0) for m in mastery_map.values()) / practiced
        if practiced > 0
        else 0.0
    )
    if mastered >= 4 or (practiced >= 3 and avg_mastery >= 2.5):
        return min(3, base + 1)
    return base


def _pillar_for_domain(domain: str) -> str:
    if domain == "book":
        return "book"
    if domain in ("phonics", "math"):
        return "skill"
    return "explore"


def _resolve_item_presentation(
    item_type: str,
    item_id: str,
    domain: str,
    stories_by_id: dict[str, dict[str, Any]],
    activities_by_id: dict[str, dict[str, Any]],
) -> tuple[dict[str, str], str, str]:
    if item_type == "art" or domain == "art":
        return dict(ART_STUDIO_TITLE), "🎨", ""
    meta = stories_by_id.get(item_id) if item_type == "book" else activities_by_id.get(item_id)
    if not meta:
        meta = stories_by_id.get(item_id) or activities_by_id.get(item_id) or {}
    title = _normalize_title(meta.get("title"), item_id)
    emoji = str(meta.get("emoji") or meta.get("icon") or domain_emoji(domain))
    cover = str(meta.get("cover") or "")
    return title, emoji, cover


def compute_daily_plan(
    conn: sqlite3.Connection,
    child_row: Any,
    stories_list: list[dict[str, Any]],
    activities_list: list[dict[str, Any]],
    tz_local: tzinfo,
    now_ts: int | None = None,
) -> dict[str, Any]:
    child = _row_to_dict(child_row)
    child_id = str(child["id"])
    child_name = str(child.get("name") or "宝贝")
    preferred_lang = str(child.get("preferred_lang") or "yue")
    if preferred_lang not in SUPPORTED_LANGS:
        preferred_lang = "yue"

    now_dt = datetime.fromtimestamp(now_ts, tz_local) if now_ts is not None else datetime.now(tz_local)
    now = int(now_dt.timestamp())
    midnight_ts = int(now_dt.replace(hour=0, minute=0, second=0, microsecond=0).timestamp())
    seven_days_ago = now - 7 * 86400

    child_interests = parse_child_interests(child)
    current_theme = get_current_weekly_theme(now_dt)

    stories_by_id = {str(s["id"]): s for s in (stories_list or []) if isinstance(s, dict) and s.get("id")}
    activities_by_id = {str(a["id"]): a for a in (activities_list or []) if isinstance(a, dict) and a.get("id")}

    # Load mastery rows for this child
    mastery_rows = _fetch_all(conn, "SELECT * FROM skill_mastery WHERE child_id = ?", (child_id,))
    mastery_map: dict[str, dict[str, Any]] = {str(r["item_id"]): r for r in mastery_rows}

    recommended_level = _compute_recommended_level(
        int(child.get("birth_year") or 2022),
        now_dt.year,
        mastery_map,
    )

    # Inspect last 7 days of reading_events
    events_7d = _fetch_all(
        conn,
        "SELECT story_id, lang, event_type, domain, duration_sec, ts "
        "FROM reading_events WHERE child_id = ? AND ts >= ? ORDER BY ts DESC",
        (child_id, seven_days_ago),
    )

    lang_score: dict[str, float] = {l: 0.0 for l in SUPPORTED_LANGS}
    domain_completions_7d: dict[str, int] = {d: 0 for d in ALL_DOMAINS}
    domain_last_ts: dict[str, int] = {d: 0 for d in ALL_DOMAINS}
    completed_today_ids: set[str] = set()
    completed_today_domains: set[str] = set()

    for m in mastery_rows:
        dom = str(m.get("domain") or "book")
        if dom in domain_last_ts:
            domain_last_ts[dom] = max(domain_last_ts[dom], int(m.get("last_practiced_ts") or 0))

    for ev in events_7d:
        lang = str(ev.get("lang") or "")
        dur = float(ev.get("duration_sec") or 0.0)
        if lang in lang_score:
            # Count both duration and event activity so quick taps still register exposure
            lang_score[lang] += max(5.0, dur)

        dom = str(ev.get("domain") or "book")
        ev_ts = int(ev.get("ts") or 0)
        if dom in domain_last_ts:
            domain_last_ts[dom] = max(domain_last_ts[dom], ev_ts)

        ev_type = str(ev.get("event_type") or "")
        if ev_type in COMPLETION_EVENT_TYPES:
            if dom in domain_completions_7d:
                domain_completions_7d[dom] += 1
            if ev_ts >= midnight_ts:
                completed_today_ids.add(str(ev.get("story_id") or ""))
                completed_today_domains.add(dom)

    if len(events_7d) > 0:
        # Suggest least-exposed language for balanced trilingual growth
        recommended_lang = min(
            SUPPORTED_LANGS,
            key=lambda l: (lang_score[l], 0 if l == preferred_lang else 1, SUPPORTED_LANGS.index(l)),
        )
    else:
        recommended_lang = preferred_lang

    def _is_completed_today(item_type: str, item_id: str, domain: str) -> bool:
        if item_id in completed_today_ids:
            return True
        if (item_type == "art" or domain == "art") and "art" in completed_today_domains:
            return True
        return False

    # Build Today's 3 Adventure Steps
    today_steps: list[dict[str, Any]] = []
    used_item_ids: set[str] = set()
    covered_pillars: set[str] = set()

    # 1) Pull up to 2 parent assignments (pending, or completed today so the checkmark stays visible)
    assign_rows = _fetch_all(
        conn,
        "SELECT * FROM parent_assignments "
        "WHERE child_id = ? AND (status = 'pending' OR (status = 'completed' AND completed_at >= ?)) "
        "ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END ASC, created_at ASC "
        "LIMIT 2",
        (child_id, midnight_ts),
    )

    for asgn in assign_rows:
        aid_item = str(asgn["item_id"])
        itype = str(asgn["item_type"])
        dom = str(asgn["domain"])
        if aid_item in used_item_ids:
            continue
        title, emoji, cover = _resolve_item_presentation(itype, aid_item, dom, stories_by_id, activities_by_id)
        note = str(asgn.get("note") or "").strip()
        reason = {
            "yue": f"爸爸媽媽今日特別安排：{note}" if note else "爸爸媽媽今日為你挑選嘅任務",
            "zh": f"爸爸妈妈今日特别安排：{note}" if note else "爸爸妈妈今天为你挑选的小任务",
            "en": f"Picked by Mom & Dad: {note}" if note else "Specially picked by Mom & Dad for today",
        }
        done_flag = asgn["status"] == "completed" or _is_completed_today(itype, aid_item, dom)
        today_steps.append(
            {
                "slot": len(today_steps) + 1,
                "domain": dom,
                "item_type": itype,
                "item_id": aid_item,
                "title": title,
                "emoji": emoji,
                "cover": cover,
                "recommended_lang": recommended_lang,
                "reason": reason,
                "pinned_by_parent": True,
                "parent_note": note,
                "completed_today": done_flag,
            }
        )
        used_item_ids.add(aid_item)
        covered_pillars.add(_pillar_for_domain(dom))

    # Helper pickers for the 3 balanced pillars
    def _pick_book_step() -> dict[str, Any] | None:
        candidates = [s for s in (stories_list or []) if str(s.get("id")) not in used_item_ids]
        if not candidates:
            return None

        def _book_sort_key(story: dict[str, Any]) -> tuple[Any, ...]:
            sid = str(story["id"])
            m = mastery_map.get(sid)
            comps = int(m["completions"]) if m else 0
            next_rev = int(m["next_review_ts"]) if m else 0
            is_due = 0 if (m and 0 < next_rev <= now) else 1
            is_unread = 0 if comps == 0 else 1
            lvl_diff = abs(int(story.get("level") or 1) - recommended_level)
            done_today_pen = 1 if sid in completed_today_ids else 0
            rel_bonus = _item_relevance_bonus(story, "book", child_interests, current_theme)
            return (done_today_pen, min(is_due, is_unread), lvl_diff, -rel_bonus, comps, sid)

        best = min(candidates, key=_book_sort_key)
        sid = str(best["id"])
        m = mastery_map.get(sid)
        is_due = bool(m and 0 < int(m.get("next_review_ts") or 0) <= now)
        if is_due:
            reason = {
                "yue": "重溫呢本好聽嘅故事，記得更穩陣！",
                "zh": "温和复习这本好听的故事，记忆更牢固！",
                "en": "A gentle story revisit to strengthen memory!",
            }
        elif not m:
            lang_name = LANG_LABEL_ZH.get(recommended_lang, "三语")
            reason = {
                "yue": f"今日新故事！試下用{lang_name}聽一聽",
                "zh": f"今天的新故事！试试用{lang_name}听一听",
                "en": "A fresh picture book matched to your level!",
            }
        else:
            reason = {
                "yue": "再翻開呢本繪本，發現新嘅小細節",
                "zh": "再翻开这本绘本，发现新的小细节",
                "en": "Re-read this cozy story and spot new details!",
            }

        return {
            "slot": len(today_steps) + 1,
            "domain": "book",
            "item_type": "book",
            "item_id": sid,
            "title": _normalize_title(best.get("title"), sid),
            "emoji": str(best.get("emoji") or "📖"),
            "cover": str(best.get("cover") or ""),
            "recommended_lang": recommended_lang,
            "reason": reason,
            "pinned_by_parent": False,
            "parent_note": "",
            "completed_today": _is_completed_today("book", sid, "book"),
        }

    def _pick_activity_from_domains(domains_priority: list[str], pillar: str) -> dict[str, Any] | None:
        for dom in domains_priority:
            if dom == "art":
                if ART_STUDIO_ITEM_ID in used_item_ids:
                    continue
                return {
                    "slot": len(today_steps) + 1,
                    "domain": "art",
                    "item_type": "art",
                    "item_id": ART_STUDIO_ITEM_ID,
                    "title": dict(ART_STUDIO_TITLE),
                    "emoji": "🎨",
                    "cover": "",
                    "recommended_lang": recommended_lang,
                    "reason": {
                        "yue": "拎起畫筆自由創作，畫出今日嘅心情",
                        "zh": "拿起画笔自由创作，画出今天的小灵感",
                        "en": "Pick up the brush and paint your imagination!",
                    },
                    "pinned_by_parent": False,
                    "parent_note": "",
                    "completed_today": _is_completed_today("art", ART_STUDIO_ITEM_ID, "art"),
                }

            cands = [
                a
                for a in (activities_list or [])
                if a.get("domain") == dom and str(a.get("id")) not in used_item_ids
            ]
            if not cands:
                continue

            def _act_sort_key(act: dict[str, Any]) -> tuple[Any, ...]:
                aid = str(act["id"])
                m = mastery_map.get(aid)
                mlvl = int(m["mastery_level"]) if m else 0
                comps = int(m["completions"]) if m else 0
                unmastered = 0 if mlvl < 3 else 1
                lvl_diff = abs(int(act.get("level") or 1) - recommended_level)
                done_today_pen = 1 if aid in completed_today_ids else 0
                rel_bonus = _item_relevance_bonus(act, dom, child_interests, current_theme)
                return (done_today_pen, unmastered, lvl_diff, -rel_bonus, comps, aid)

            best = min(cands, key=_act_sort_key)
            aid = str(best["id"])
            if pillar == "skill":
                if dom == "phonics":
                    reason = {
                        "yue": "今日玩自然拼讀，邊聽邊讀輕鬆認詞",
                        "zh": "今天玩自然拼读，边听边读轻松认词",
                        "en": "Playful phonics practice to balance your week!",
                    }
                else:
                    reason = {
                        "yue": "今日玩數學思維，動動小腦筋好開心",
                        "zh": "今天玩数学思维，动动小脑筋超有趣",
                        "en": "Hands-on number play to grow math confidence!",
                    }
            else:
                explore_reasons = {
                    "science": {
                        "yue": "一齊探索大自然嘅奇妙「點解」",
                        "zh": "一起探索大自然的奇妙「为什么」",
                        "en": "Spark curiosity with a nature wonder question!",
                    },
                    "habit": {
                        "yue": "認識小情緒，養成開心好習慣",
                        "zh": "认识小情绪，养成开心好习惯",
                        "en": "Check in with feelings and cozy daily habits!",
                    },
                    "focus": {
                        "yue": "靜下心來搵規律，練出小小觀察力",
                        "zh": "静下心来找规律，练出小小观察力",
                        "en": "Calm pattern and memory play for gentle focus!",
                    },
                }
                reason = explore_reasons.get(
                    dom,
                    {
                        "yue": "今日嘅趣味探索挑戰！",
                        "zh": "今天的趣味探索小挑战！",
                        "en": "A fun discovery activity for today!",
                    },
                )

            return {
                "slot": len(today_steps) + 1,
                "domain": dom,
                "item_type": "activity",
                "item_id": aid,
                "title": _normalize_title(best.get("title"), aid),
                "emoji": str(best.get("emoji") or best.get("icon") or domain_emoji(dom)),
                "cover": str(best.get("cover") or ""),
                "recommended_lang": recommended_lang,
                "reason": reason,
                "pinned_by_parent": False,
                "parent_note": "",
                "completed_today": _is_completed_today("activity", aid, dom),
            }
        return None

    def _pick_skill_step() -> dict[str, Any] | None:
        p_cnt = domain_completions_7d.get("phonics", 0)
        m_cnt = domain_completions_7d.get("math", 0)
        if p_cnt < m_cnt:
            order = ["phonics", "math"]
        elif m_cnt < p_cnt:
            order = ["math", "phonics"]
        else:
            p_aff = _domain_affinity("phonics", child_interests, current_theme)
            m_aff = _domain_affinity("math", child_interests, current_theme)
            if p_aff > m_aff:
                order = ["phonics", "math"]
            elif m_aff > p_aff:
                order = ["math", "phonics"]
            else:
                # Alternate cleanly by day of year when tied
                order = ["phonics", "math"] if (now_dt.timetuple().tm_yday % 2 == 0) else ["math", "phonics"]
        return _pick_activity_from_domains(order, "skill")

    def _pick_explore_step() -> dict[str, Any] | None:
        explore_domains = ["science", "habit", "focus", "art"]
        order = sorted(
            explore_domains,
            key=lambda d: (
                domain_last_ts.get(d, 0),
                -_domain_affinity(d, child_interests, current_theme),
                explore_domains.index(d),
            ),
        )
        return _pick_activity_from_domains(order, "explore")

    # 2) Fill remaining slots up to 3 across the 3 balanced pillars
    pillar_pickers = [
        ("book", _pick_book_step),
        ("skill", _pick_skill_step),
        ("explore", _pick_explore_step),
    ]

    # First pass: prioritize pillars not already covered by parent pins
    for pillar_name, picker in pillar_pickers:
        if len(today_steps) >= 3:
            break
        if pillar_name in covered_pillars:
            continue
        step = picker()
        if step is not None:
            today_steps.append(step)
            used_item_ids.add(step["item_id"])
            covered_pillars.add(pillar_name)

    # Second pass: if fewer than 3 steps (e.g. a pillar had no unused content), fill from any pillar
    if len(today_steps) < 3:
        for _, picker in pillar_pickers:
            if len(today_steps) >= 3:
                break
            step = picker()
            if step is not None:
                today_steps.append(step)
                used_item_ids.add(step["item_id"])

    # Normalize slot numbers 1..N
    for idx, step in enumerate(today_steps, start=1):
        step["slot"] = idx

    done_count = sum(1 for s in today_steps if s["completed_today"])
    total_count = len(today_steps)

    # 3) Spaced-repetition review_due (up to 3 items due now and not already in today_steps)
    due_rows = [
        m
        for m in mastery_rows
        if int(m.get("next_review_ts") or 0) > 0
        and int(m.get("next_review_ts") or 0) <= now
        and str(m["item_id"]) not in used_item_ids
    ]
    due_rows.sort(key=lambda m: (int(m["next_review_ts"]), str(m["item_id"])))

    review_due: list[dict[str, Any]] = []
    for m in due_rows:
        if len(review_due) >= 3:
            break
        iid = str(m["item_id"])
        dom = str(m.get("domain") or "book")
        if iid in stories_by_id:
            itype = "book"
        elif iid in activities_by_id:
            itype = "activity"
        elif dom == "art" or iid == ART_STUDIO_ITEM_ID:
            itype = "art"
        else:
            # Skip deleted/stale item IDs
            continue
        title, emoji, cover = _resolve_item_presentation(itype, iid, dom, stories_by_id, activities_by_id)
        overdue_sec = max(0, now - int(m["next_review_ts"]))
        review_due.append(
            {
                "item_id": iid,
                "item_type": itype,
                "domain": dom,
                "title": title,
                "emoji": emoji,
                "cover": cover,
                "mastery_level": int(m.get("mastery_level") or 0),
                "completions": int(m.get("completions") or 0),
                "last_practiced_ts": int(m.get("last_practiced_ts") or 0),
                "next_review_ts": int(m.get("next_review_ts") or 0),
                "days_overdue": round(overdue_sec / 86400.0, 1),
            }
        )

    garden = get_or_init_garden(conn, child_id, commit=True)

    return {
        "child": {
            "id": child_id,
            "name": child_name,
            "avatar": str(child.get("avatar") or "🐼"),
            "birth_year": int(child.get("birth_year") or 2022),
            "preferred_lang": preferred_lang,
            "interests": child_interests,
        },
        "greeting": _time_greeting(child_name, now_dt.hour),
        "recommended_level": recommended_level,
        "recommended_lang": recommended_lang,
        "interest_catalog": INTEREST_CATALOG,
        "weekly_theme": current_theme,
        "today_steps": today_steps,
        "today_progress": {
            "done": done_count,
            "total": total_count,
            "all_done": total_count > 0 and done_count >= total_count,
        },
        "review_due": review_due,
        "garden": garden,
    }


# ==================== Weekly Parent Coaching Insights ====================

def compute_weekly_insights(
    conn: sqlite3.Connection,
    child_row: Any,
    stories_map: dict[str, dict[str, Any]],
    activities_map: dict[str, dict[str, Any]],
    tz_local: tzinfo,
    now_ts: int | None = None,
) -> dict[str, Any]:
    child = _row_to_dict(child_row)
    child_id = str(child["id"])
    child_name = str(child.get("name") or "宝贝")

    now_dt = datetime.fromtimestamp(now_ts, tz_local) if now_ts is not None else datetime.now(tz_local)
    now = int(now_dt.timestamp())
    seven_days_ago = now - 7 * 86400

    child_interests = parse_child_interests(child)
    current_theme = get_current_weekly_theme(now_dt)

    events_7d = _fetch_all(
        conn,
        "SELECT story_id, lang, event_type, domain, duration_sec, ts "
        "FROM reading_events WHERE child_id = ? AND ts >= ? ORDER BY ts DESC",
        (child_id, seven_days_ago),
    )
    mastery_rows = _fetch_all(conn, "SELECT * FROM skill_mastery WHERE child_id = ?", (child_id,))
    garden = get_or_init_garden(conn, child_id, commit=True)

    # Aggregate 7-day activity
    active_days: set[str] = set()
    total_sec_7d = 0.0
    completions_7d = 0
    lang_sec: dict[str, float] = {l: 0.0 for l in SUPPORTED_LANGS}
    lang_events: dict[str, int] = {l: 0 for l in SUPPORTED_LANGS}
    domain_events_7d: dict[str, int] = {d: 0 for d in ALL_DOMAINS}
    domain_comp_7d: dict[str, int] = {d: 0 for d in ALL_DOMAINS}

    for ev in events_7d:
        ev_ts = int(ev.get("ts") or 0)
        active_days.add(datetime.fromtimestamp(ev_ts, tz_local).strftime("%Y-%m-%d"))
        dur = float(ev.get("duration_sec") or 0.0)
        total_sec_7d += dur
        lang = str(ev.get("lang") or "")
        if lang in lang_sec:
            lang_sec[lang] += dur
            lang_events[lang] += 1
        dom = str(ev.get("domain") or "book")
        if dom in domain_events_7d:
            domain_events_7d[dom] += 1
        if str(ev.get("event_type") or "") in COMPLETION_EVENT_TYPES:
            completions_7d += 1
            if dom in domain_comp_7d:
                domain_comp_7d[dom] += 1

    # Aggregate skill mastery
    by_domain: dict[str, dict[str, int]] = {
        d: {"practiced": 0, "mastered": 0, "completions": 0} for d in ALL_DOMAINS
    }
    mastered_count = 0
    in_progress_count = 0
    review_due_count = 0

    for m in mastery_rows:
        dom = str(m.get("domain") or "book")
        if dom not in by_domain:
            dom = "book"
        mlvl = int(m.get("mastery_level") or 0)
        comps = int(m.get("completions") or 0)
        by_domain[dom]["practiced"] += 1
        by_domain[dom]["completions"] += comps
        if mlvl >= 3:
            mastered_count += 1
            by_domain[dom]["mastered"] += 1
        elif mlvl >= 1:
            in_progress_count += 1
        if 0 < int(m.get("next_review_ts") or 0) <= now:
            review_due_count += 1

    mastery_summary = {
        "total_skills": len(mastery_rows),
        "mastered_count": mastered_count,
        "in_progress_count": in_progress_count,
        "review_due_count": review_due_count,
        "by_domain": by_domain,
    }

    # Pending parent assignments
    pending_rows = _fetch_all(
        conn,
        "SELECT * FROM parent_assignments WHERE child_id = ? AND status = 'pending' ORDER BY created_at DESC",
        (child_id,),
    )
    pending_assignments: list[dict[str, Any]] = []
    for r in pending_rows:
        itype = str(r["item_type"])
        iid = str(r["item_id"])
        dom = str(r["domain"])
        title, emoji, _ = _resolve_item_presentation(itype, iid, dom, stories_map, activities_map)
        pending_assignments.append(
            {
                "id": str(r["id"]),
                "child_id": str(r["child_id"]),
                "item_type": itype,
                "item_id": iid,
                "domain": dom,
                "title": title,
                "emoji": emoji,
                "note": str(r.get("note") or ""),
                "status": str(r.get("status") or "pending"),
                "created_at": int(r.get("created_at") or 0),
            }
        )

    # Generate warm, actionable, non-anxious Chinese coaching tips
    total_min_7d = round(total_sec_7d / 60.0, 1)
    stage_zh = garden["stage_label"]["zh"]
    insights: list[dict[str, str]] = []

    # 1) Rhythm & celebration
    if len(events_7d) == 0:
        insights.append(
            {
                "icon": "🌱",
                "tag": "轻松起步",
                "title": f"和{child_name}从 5 分钟绘本开始吧",
                "detail": "最近 7 天还没有新的学习记录，完全不用着急。今晚睡前一起听 1 本小绘本，就能帮花园小树拿到第一滴露珠！",
            }
        )
    else:
        insights.append(
            {
                "icon": "🌟",
                "tag": "本周节奏",
                "title": f"近 7 天活跃 {len(active_days)} 天，完成 {completions_7d} 次小探索",
                "detail": f"{child_name}累计专注约 {total_min_7d} 分钟。每天 10–15 分钟的轻松陪伴，比一次学很久更能保护好奇心。",
            }
        )

    # 2) Trilingual balance
    total_lang_events = sum(lang_events.values())
    if total_lang_events > 0:
        top_lang = max(SUPPORTED_LANGS, key=lambda l: (lang_sec[l], lang_events[l]))
        quiet_lang = min(SUPPORTED_LANGS, key=lambda l: (lang_sec[l], lang_events[l]))
        if lang_events[quiet_lang] == 0:
            insights.append(
                {
                    "icon": "🗣️",
                    "tag": "三语平衡",
                    "title": f"本周主打{LANG_LABEL_ZH[top_lang]}，可以轻轻加入一点{LANG_LABEL_ZH[quiet_lang]}",
                    "detail": f"最近 7 天{LANG_LABEL_ZH[quiet_lang]}还没出现过。明天读熟悉的绘本时，不妨切换成{LANG_LABEL_ZH[quiet_lang]}听一遍，熟悉的故事最适合磨耳朵。",
                }
            )
        else:
            insights.append(
                {
                    "icon": "🗣️",
                    "tag": "三语平衡",
                    "title": "粤语、普通话、英语都有接触，语感节奏很棒",
                    "detail": f"三种语言都已点亮！其中{LANG_LABEL_ZH[quiet_lang]}占比略少，今日探险已自动推荐优先用{LANG_LABEL_ZH[quiet_lang]}体验。",
                }
            )
    else:
        pref = str(child.get("preferred_lang") or "yue")
        insights.append(
            {
                "icon": "🗣️",
                "tag": "三语启蒙",
                "title": f"从{child_name}最熟悉的{LANG_LABEL_ZH.get(pref, '粤语')}慢慢展开",
                "detail": "先用孩子最亲切的一门语言建立故事好感，等熟悉画面后再切换另外两门语言，吸收会更自然。",
            }
        )

    # 3) Domain breadth
    touched_domains = [d for d in ALL_DOMAINS if domain_events_7d[d] > 0]
    untouched_domains = [d for d in ALL_DOMAINS if domain_events_7d[d] == 0]
    if touched_domains:
        fav_dom = max(touched_domains, key=lambda d: (domain_comp_7d[d], domain_events_7d[d]))
        if untouched_domains:
            next_dom = untouched_domains[0]
            insights.append(
                {
                    "icon": domain_emoji(next_dom),
                    "tag": "多元探索",
                    "title": f"最喜欢「{DOMAIN_LABEL_ZH[fav_dom]}」，下次可试试「{DOMAIN_LABEL_ZH[next_dom]}」",
                    "detail": f"本周探索了 {len(touched_domains)} 个领域。家长可以在下方把一个「{DOMAIN_LABEL_ZH[next_dom]}」小任务置顶到今日探险，和孩子一起换个新玩法。",
                }
            )
        else:
            insights.append(
                {
                    "icon": "🌈",
                    "tag": "全面开花",
                    "title": "7 大成长领域本周全部打卡，探索面非常均衡",
                    "detail": f"{child_name}在绘本、拼读、数学、自然、情绪、画室和逻辑都有尝试，继续保持这种轻松的节奏就好！",
                }
            )

    # 4) Mastery, spaced review & garden growth
    if review_due_count > 0:
        insights.append(
            {
                "icon": "🪴",
                "tag": "温和复习",
                "title": f"有 {review_due_count} 个已学内容正好到回温窗口",
                "detail": f"花园小树目前处于「{stage_zh}」阶段，已解锁 {len(garden['unlocked_stickers'])}/{len(STICKER_CATALOG)} 枚贴纸。今天顺手重温 1 个旧内容，记忆会更轻松牢固。",
            }
        )
    else:
        insights.append(
            {
                "icon": garden["stage_emoji"],
                "tag": "成长花园",
                "title": f"小树已长到「{stage_zh}」（{garden['tree_xp']} XP）",
                "detail": f"目前拥有 {garden['water_drops']} 滴露珠、已解锁 {len(garden['unlocked_stickers'])}/{len(STICKER_CATALOG)} 枚花园贴纸，累计掌握 {mastered_count} 项技能。记得提醒{child_name}给小树浇水哦！",
            }
        )

    # 5) AAP 2026 Co-Viewing & Screen-Free Weekend Family Project
    insights.append(
        {
            "icon": current_theme["emoji"],
            "tag": "亲子共读 · 周末实践",
            "title": f"本周主题「{current_theme['title']['zh']}」：把发现带进现实生活",
            "detail": (
                "参考 AAP 2026 幼儿数字陪伴原则，家长共读与离线实景延伸最能帮助孩子迁移吸收。"
                f"{current_theme['weekend_family_project']['zh']}"
            ),
        }
    )

    # Warm summary text
    if len(events_7d) == 0:
        summary_text = (
            f"{child_name}的成长花园正停留在「{stage_zh}」静静等待。"
            "这周随时可以从 1 本小绘本或 1 次拼读卡片开始，轻松积累每一滴小水珠。"
        )
    else:
        summary_text = (
            f"过去 7 天，{child_name}有 {len(active_days)} 天来到学习乐园，完成了 {completions_7d} 次探索"
            f"（共约 {total_min_7d} 分钟）。小树已成长为「{stage_zh}」，累计掌握 {mastered_count} 项技能。"
        )

    return {
        "child": {
            "id": child_id,
            "name": child_name,
            "avatar": str(child.get("avatar") or "🐼"),
            "birth_year": int(child.get("birth_year") or 2022),
            "preferred_lang": str(child.get("preferred_lang") or "yue"),
            "interests": child_interests,
        },
        "child_interests": child_interests,
        "weekly_theme": current_theme,
        "summary_text": summary_text,
        "insights": insights,
        "mastery_summary": mastery_summary,
        "pending_assignments": pending_assignments,
        "garden_summary": {
            "water_drops": garden["water_drops"],
            "tree_xp": garden["tree_xp"],
            "tree_stage": garden["tree_stage"],
            "stage_emoji": garden["stage_emoji"],
            "stage_label": garden["stage_label"],
            "next_stage_xp": garden["next_stage_xp"],
            "unlocked_count": len(garden["unlocked_stickers"]),
            "total_stickers": len(STICKER_CATALOG),
        },
    }


# ==================== Weekly Growth Report Card (v1.12) ====================

WEEKDAY_ZH = ("一", "二", "三", "四", "五", "六", "日")


def _choose_weekly_award(
    active_days: int,
    books_completed: int,
    total_completions: int,
    creations_count: int,
    active_langs_count: int,
    active_domains_count: int,
    total_minutes: float,
) -> dict[str, str]:
    """Deterministic, warm, non-anxious honor badge for the weekly report card."""
    if active_langs_count >= 3 and total_minutes >= 5:
        return {
            "emoji": "🌈",
            "title": "三语探索小明星",
            "subtitle": "粤语、普通话、英语全都勇敢开口体验",
        }
    if active_days >= 5:
        return {
            "emoji": "☀️",
            "title": "每日阅读小太阳",
            "subtitle": f"一周坚持打卡 {active_days} 天，好习惯悄悄生根",
        }
    if active_domains_count >= 4:
        return {
            "emoji": "🧭",
            "title": "全能好奇小探险家",
            "subtitle": f"跨足 {active_domains_count} 大成长领域，保持满满好奇心",
        }
    if books_completed >= 3:
        return {
            "emoji": "📚",
            "title": "故事小书虫",
            "subtitle": f"本周读完 {books_completed} 本绘本，故事世界越走越宽",
        }
    if creations_count >= 1:
        return {
            "emoji": "🎨",
            "title": "灵感小小画家",
            "subtitle": f"亲手创作 {creations_count} 幅画作，用画笔讲述想象力",
        }
    if total_completions >= 1 or total_minutes > 0:
        return {
            "emoji": "🌿",
            "title": "快乐成长小嫩芽",
            "subtitle": "每一次轻松翻页与探索，都是闪闪发光的成长足迹",
        }
    return {
        "emoji": "🌱",
        "title": "静待萌芽小种子",
        "subtitle": "随时从 5 分钟睡前绘本开启这一周的温暖陪伴",
    }


def compute_weekly_report_card(
    conn: sqlite3.Connection,
    child_row: Any,
    stories_map: dict[str, dict[str, Any]],
    activities_map: dict[str, dict[str, Any]],
    tz_local: tzinfo,
    *,
    mode: str = "rolling",
    week_offset: int = 0,
    now_ts: int | None = None,
) -> dict[str, Any]:
    """
    Build a complete, printable & shareable Weekly Growth Report Card payload
    for one child, with gentle week-over-week comparisons, 7-day bar data,
    trilingual balance, 7-domain breakdown, favorite books, kid artworks,
    garden snapshot, weekly theme, and copyable WeChat family summary.
    """
    child = _row_to_dict(child_row)
    child_id = str(child["id"])
    child_name = str(child.get("name") or "宝贝")
    child_avatar = str(child.get("avatar") or "🐼")
    birth_year = int(child.get("birth_year") or 2022)
    preferred_lang = str(child.get("preferred_lang") or "yue")
    child_interests = parse_child_interests(child)

    now_dt = datetime.fromtimestamp(now_ts, tz_local) if now_ts is not None else datetime.now(tz_local)
    today_date = now_dt.date()
    age_years = max(1, min(14, today_date.year - birth_year))

    clean_mode = "calendar" if mode == "calendar" else "rolling"
    offset = max(-12, min(0, int(week_offset or 0)))

    if clean_mode == "rolling" and offset == 0:
        start_date = today_date - timedelta(days=6)
        end_date = today_date
        iso_year, iso_wk, _ = today_date.isocalendar()
        iso_week = f"{iso_year}-W{iso_wk:02d}"
        period_title = "近 7 天成长周报"
    else:
        clean_mode = "calendar"
        start_date = today_date - timedelta(days=today_date.weekday()) + timedelta(weeks=offset)
        end_date = start_date + timedelta(days=6)
        iso_year, iso_wk, _ = start_date.isocalendar()
        iso_week = f"{iso_year}-W{iso_wk:02d}"
        if offset == 0:
            period_title = "本周成长周报"
        elif offset == -1:
            period_title = "上周成长周报"
        else:
            period_title = f"{abs(offset)} 周前成长周报"

    start_dt = datetime(start_date.year, start_date.month, start_date.day, 0, 0, 0, tzinfo=tz_local)
    end_excl_dt = datetime(end_date.year, end_date.month, end_date.day, 0, 0, 0, tzinfo=tz_local) + timedelta(days=1)
    prev_start_dt = start_dt - timedelta(days=7)
    start_ts = int(start_dt.timestamp())
    end_excl_ts = int(end_excl_dt.timestamp())
    prev_start_ts = int(prev_start_dt.timestamp())

    date_range_str = f"{start_date.month}月{start_date.day}日 – {end_date.month}月{end_date.day}日"
    period_theme = get_current_weekly_theme(now_dt if clean_mode == "rolling" else start_dt)

    # Fetch events for current 7-day window and previous 7-day window
    events = _fetch_all(
        conn,
        "SELECT story_id, page_index, lang, event_type, domain, duration_sec, audio_played, ts "
        "FROM reading_events WHERE child_id = ? AND ts >= ? AND ts < ? ORDER BY ts DESC",
        (child_id, start_ts, end_excl_ts),
    )
    prev_events = _fetch_all(
        conn,
        "SELECT event_type, duration_sec, ts "
        "FROM reading_events WHERE child_id = ? AND ts >= ? AND ts < ?",
        (child_id, prev_start_ts, start_ts),
    )

    # Compute current overall reading streak up to today
    all_ts_rows = _fetch_all(conn, "SELECT ts FROM reading_events WHERE child_id = ?", (child_id,))
    all_active_days = {datetime.fromtimestamp(int(r["ts"]), tz_local).strftime("%Y-%m-%d") for r in all_ts_rows}
    streak_days = 0
    cursor = today_date
    if cursor.strftime("%Y-%m-%d") not in all_active_days:
        cursor = cursor - timedelta(days=1)
    while cursor.strftime("%Y-%m-%d") in all_active_days:
        streak_days += 1
        cursor = cursor - timedelta(days=1)

    # Creations in this period + total creations
    creation_rows = _fetch_all(
        conn,
        "SELECT id, title, caption, lang, created_at FROM creations "
        "WHERE child_id = ? AND created_at >= ? AND created_at < ? ORDER BY created_at DESC LIMIT 3",
        (child_id, start_ts, end_excl_ts),
    )
    total_creations_row = _fetch_one(
        conn, "SELECT COUNT(*) AS c FROM creations WHERE child_id = ?", (child_id,)
    )
    total_creations = int(total_creations_row["c"]) if total_creations_row else 0

    creations_list = [
        {
            "id": str(c["id"]),
            "title": str(c["title"] or "小画作"),
            "caption": str(c["caption"] or ""),
            "lang": str(c["lang"] or "yue"),
            "created_date": datetime.fromtimestamp(int(c["created_at"]), tz_local).strftime("%m/%d"),
            "image_url": f"/api/creations/{c['id']}/image",
        }
        for c in creation_rows
    ]

    # Saved parent blessing note for this child + ISO week
    note_key = f"weekly_note:{child_id}:{iso_week}"
    note_row = _fetch_one(conn, "SELECT value FROM settings WHERE key = ?", (note_key,))
    parent_note = str(note_row["value"]) if note_row else ""

    # Garden & mastery snapshot
    garden = get_or_init_garden(conn, child_id, commit=True)
    mastery_rows = _fetch_all(conn, "SELECT mastery_level FROM skill_mastery WHERE child_id = ?", (child_id,))
    mastered_skills = sum(1 for m in mastery_rows if int(m.get("mastery_level") or 0) >= 3)
    explored_skills = len(mastery_rows)

    # Previous period aggregates
    prev_sec = 0.0
    prev_completions = 0
    prev_days: set[str] = set()
    for pe in prev_events:
        prev_sec += float(pe.get("duration_sec") or 0.0)
        prev_days.add(datetime.fromtimestamp(int(pe["ts"]), tz_local).strftime("%Y-%m-%d"))
        if str(pe.get("event_type") or "") in COMPLETION_EVENT_TYPES:
            prev_completions += 1

    # Current period aggregates
    daily_map: dict[str, dict[str, Any]] = {}
    day_order: list[str] = []
    for i in range(7):
        d = start_date + timedelta(days=i)
        dk = d.strftime("%Y-%m-%d")
        day_order.append(dk)
        daily_map[dk] = {
            "date": dk,
            "label": f"{d.month}/{d.day}",
            "weekday": f"周{WEEKDAY_ZH[d.weekday()]}",
            "sec": 0.0,
            "completions": 0,
            "events": 0,
            "is_today": d == today_date,
            "is_future": d > today_date,
        }

    lang_sec: dict[str, float] = {l: 0.0 for l in SUPPORTED_LANGS}
    lang_pages: dict[str, int] = {l: 0 for l in SUPPORTED_LANGS}
    lang_events: dict[str, int] = {l: 0 for l in SUPPORTED_LANGS}
    dom_stats: dict[str, dict[str, Any]] = {
        d: {"sec": 0.0, "completions": 0, "events": 0} for d in ALL_DOMAINS
    }
    item_stats: dict[str, dict[str, Any]] = {}

    total_sec = 0.0
    pages_read = 0
    audio_plays = 0
    total_completions = 0
    completed_book_ids: set[str] = set()
    active_days_set: set[str] = set()

    for ev in events:
        dur = float(ev.get("duration_sec") or 0.0)
        ev_ts = int(ev.get("ts") or 0)
        dk = datetime.fromtimestamp(ev_ts, tz_local).strftime("%Y-%m-%d")
        lang = str(ev.get("lang") or "yue")
        if lang not in lang_sec:
            lang = "yue"
        dom = str(ev.get("domain") or "book")
        if dom not in dom_stats:
            dom = "book"
        ev_type = str(ev.get("event_type") or "")

        total_sec += dur
        active_days_set.add(dk)
        if dk in daily_map:
            daily_map[dk]["sec"] += dur
            daily_map[dk]["events"] += 1

        lang_sec[lang] += dur
        lang_events[lang] += 1
        if ev_type in ("page_view", "audio_complete"):
            lang_pages[lang] += 1
            pages_read += 1
        if int(ev.get("audio_played") or 0) > 0 or ev_type in ("audio_play", "audio_complete"):
            audio_plays += 1

        dom_stats[dom]["sec"] += dur
        dom_stats[dom]["events"] += 1
        if ev_type in COMPLETION_EVENT_TYPES:
            total_completions += 1
            dom_stats[dom]["completions"] += 1
            if dk in daily_map:
                daily_map[dk]["completions"] += 1
            if ev_type == "story_complete":
                completed_book_ids.add(str(ev.get("story_id") or ""))

        sid = str(ev.get("story_id") or "")
        if sid:
            if sid not in item_stats:
                itype = "book" if sid in stories_map else ("activity" if sid in activities_map else ("art" if dom == "art" else "book"))
                title_obj, emoji, cover = _resolve_item_presentation(itype, sid, dom, stories_map, activities_map)
                title_zh = title_obj.get("zh") or title_obj.get("yue") or title_obj.get("en") or sid
                item_stats[sid] = {
                    "item_id": sid,
                    "title": title_zh,
                    "title_map": title_obj,
                    "domain": dom,
                    "emoji": emoji,
                    "cover": cover,
                    "sec": 0.0,
                    "pages": 0,
                    "completions": 0,
                    "langs": set(),
                }
            st = item_stats[sid]
            st["sec"] += dur
            if ev_type in ("page_view", "audio_complete"):
                st["pages"] += 1
            if ev_type in COMPLETION_EVENT_TYPES:
                st["completions"] += 1
            st["langs"].add(lang)

    total_min = round(total_sec / 60.0, 1)
    prev_min = round(prev_sec / 60.0, 1)
    delta_min = round(total_min - prev_min, 1)

    daily_bars = [
        {
            "date": daily_map[dk]["date"],
            "label": daily_map[dk]["label"],
            "weekday": daily_map[dk]["weekday"],
            "minutes": round(daily_map[dk]["sec"] / 60.0, 1),
            "completions": daily_map[dk]["completions"],
            "events": daily_map[dk]["events"],
            "is_today": daily_map[dk]["is_today"],
            "is_future": daily_map[dk]["is_future"],
        }
        for dk in day_order
    ]

    # Trilingual breakdown (use duration when available, fall back to event count if durations are 0)
    total_lang_weight = sum(lang_sec.values())
    use_events_weight = total_lang_weight <= 0
    if use_events_weight:
        total_lang_weight = float(sum(lang_events.values()))

    languages_out: dict[str, dict[str, Any]] = {}
    active_langs_count = 0
    for lg in SUPPORTED_LANGS:
        if lang_events[lg] > 0:
            active_langs_count += 1
        w = float(lang_events[lg]) if use_events_weight else lang_sec[lg]
        pct = round((w / total_lang_weight) * 100.0, 1) if total_lang_weight > 0 else 0.0
        languages_out[lg] = {
            "label": LANG_LABEL_ZH[lg],
            "minutes": round(lang_sec[lg] / 60.0, 1),
            "pages": lang_pages[lg],
            "events": lang_events[lg],
            "pct": pct,
        }

    if active_langs_count >= 3:
        lang_balance_text = "粤语 · 普通话 · 英语全部点亮，三语节奏很棒！"
    elif active_langs_count > 0:
        quiet_lg = min(SUPPORTED_LANGS, key=lambda l: (lang_sec[l], lang_events[l]))
        top_lg = max(SUPPORTED_LANGS, key=lambda l: (lang_sec[l], lang_events[l]))
        lang_balance_text = f"本周主打{LANG_LABEL_ZH[top_lg]}，下周可顺手用{LANG_LABEL_ZH[quiet_lg]}重听熟悉绘本"
    else:
        lang_balance_text = f"建议从{child_name}最亲切的{LANG_LABEL_ZH.get(preferred_lang, '粤语')}绘本轻松起步"

    # 7-Domain breakdown
    domains_out: list[dict[str, Any]] = []
    active_domains_count = 0
    for dom in ALL_DOMAINS:
        ds = dom_stats[dom]
        if ds["events"] > 0 or ds["completions"] > 0:
            active_domains_count += 1
        domains_out.append(
            {
                "key": dom,
                "emoji": domain_emoji(dom),
                "label": DOMAIN_LABEL_ZH[dom],
                "minutes": round(ds["sec"] / 60.0, 1),
                "completions": ds["completions"],
                "events": ds["events"],
            }
        )

    # Top 3 favorite items this week
    top_sorted = sorted(
        item_stats.values(),
        key=lambda x: (x["completions"], x["sec"], x["pages"]),
        reverse=True,
    )[:3]
    top_books = [
        {
            "item_id": x["item_id"],
            "title": x["title"],
            "domain": x["domain"],
            "emoji": x["emoji"],
            "cover": x["cover"],
            "minutes": round(x["sec"] / 60.0, 1),
            "pages": x["pages"],
            "completions": x["completions"],
            "langs": sorted(x["langs"]),
        }
        for x in top_sorted
    ]

    award = _choose_weekly_award(
        active_days=len(active_days_set),
        books_completed=len(completed_book_ids),
        total_completions=total_completions,
        creations_count=len(creations_list),
        active_langs_count=active_langs_count,
        active_domains_count=active_domains_count,
        total_minutes=total_min,
    )

    # Warm narrative & next-week actionable suggestions
    stage_zh = garden["stage_label"]["zh"]
    if len(events) == 0:
        coach_summary = (
            f"{date_range_str} 期间，{child_name}的成长花园正停留在「{stage_zh}」静静守候。"
            f"不用有任何压力，今晚睡前和{child_name}挑 1 本喜欢的绘本听 5 分钟，就能开启温暖新一周！"
        )
    else:
        comp_phrase = f"、完成了 {total_completions} 次绘本与互动探索" if total_completions > 0 else ""
        delta_phrase = ""
        if prev_min > 0 and delta_min >= 2:
            delta_phrase = f"（比前一周多陪伴了 {delta_min} 分钟）"
        coach_summary = (
            f"{date_range_str}，{child_name}共有 {len(active_days_set)} 天来到小书屋，"
            f"累计听读探索 {total_min} 分钟{delta_phrase}{comp_phrase}。"
            f"成长小树已长到「{stage_zh}」，已收集 {len(garden['unlocked_stickers'])}/{len(STICKER_CATALOG)} 枚花园贴纸！"
        )

    next_week_tips: list[dict[str, str]] = []
    # Tip 1: Trilingual balance
    if active_langs_count < 3 and len(events) > 0:
        quiet_lg = min(SUPPORTED_LANGS, key=lambda l: (lang_sec[l], lang_events[l]))
        next_week_tips.append(
            {
                "icon": "🗣️",
                "title": f"三语小技巧：用{LANG_LABEL_ZH[quiet_lg]}重听最爱的绘本",
                "detail": f"把{child_name}已经听熟的故事切换成{LANG_LABEL_ZH[quiet_lg]}再听一遍，熟悉画面能帮孩子自然建立语感。",
            }
        )
    else:
        next_week_tips.append(
            {
                "icon": "🗣️",
                "title": "保持每天 10–15 分钟轻松三语磨耳朵",
                "detail": "睡前打开「暗屏听书」轮播粤语、普通话、英语绘本，不伤眼也能积累丰厚词汇输入。",
            }
        )

    # Tip 2: Untouched domain
    untouched = [d for d in ALL_DOMAINS if dom_stats[d]["events"] == 0]
    if untouched:
        nd = untouched[0]
        next_week_tips.append(
            {
                "icon": domain_emoji(nd),
                "title": f"下周新鲜尝试：{DOMAIN_LABEL_ZH[nd]}",
                "detail": f"本周尚未打卡「{DOMAIN_LABEL_ZH[nd]}」，可以在家长中心一键置顶到明日「今日 3 步小冒险」。",
            }
        )
    else:
        next_week_tips.append(
            {
                "icon": "🎨",
                "title": "把宝贝的画作变成下一本家庭有声绘本",
                "detail": "在小小画室画完后，一起录 3 句粤语/普通话/英语配音，孩子会超有成就感！",
            }
        )

    # Tip 3: Weekend screen-free family project
    next_week_tips.append(
        {
            "icon": period_theme["emoji"],
            "title": f"周末无屏幕亲子任务 · {period_theme['title']['zh']}",
            "detail": period_theme["weekend_family_project"]["zh"],
        }
    )

    unlocked_emojis = [
        STICKER_BY_ID[sid]["emoji"]
        for sid in garden["unlocked_stickers"][:10]
        if sid in STICKER_BY_ID
    ]

    # Pre-formatted WeChat family group text
    wechat_lines = [
        f"{child_avatar} {child_name}的{period_title}（{date_range_str}）",
        f"🏅 本周勋章：{award['emoji']} {award['title']}",
        f"⏱️ 听读探索：{total_min} 分钟 · 活跃 {len(active_days_set)} 天（连续打卡 {streak_days} 天）",
        f"📚 完成探索：{total_completions} 次（读完绘本 {len(completed_book_ids)} 本 · 翻阅 {pages_read} 页）",
        f"🗣️ 三语分布：粤语 {languages_out['yue']['pct']}% · 普通话 {languages_out['zh']['pct']}% · 英语 {languages_out['en']['pct']}%",
        f"🌳 成长花园：{garden['stage_emoji']} {stage_zh}（已解锁 {len(garden['unlocked_stickers'])}/{len(STICKER_CATALOG)} 枚贴纸）",
    ]
    if top_books:
        fav_str = "、".join(b["title"] for b in top_books[:2])
        wechat_lines.append(f"⭐ 本周最爱：{fav_str}")
    if parent_note:
        wechat_lines.append(f"💌 爸妈寄语：{parent_note}")
    wechat_lines.append(f"🏡 周末亲子延伸：{period_theme['weekend_family_project']['zh']}")

    return {
        "period": {
            "mode": clean_mode,
            "week_offset": offset,
            "iso_week": iso_week,
            "title": period_title,
            "start_date": start_date.strftime("%Y-%m-%d"),
            "end_date": end_date.strftime("%Y-%m-%d"),
            "date_range": date_range_str,
        },
        "child": {
            "id": child_id,
            "name": child_name,
            "avatar": child_avatar,
            "birth_year": birth_year,
            "age_years": age_years,
            "preferred_lang": preferred_lang,
            "interests": child_interests,
        },
        "award": award,
        "highlights": {
            "total_minutes": total_min,
            "prev_total_minutes": prev_min,
            "delta_minutes": delta_min,
            "active_days": len(active_days_set),
            "prev_active_days": len(prev_days),
            "streak_days": streak_days,
            "books_completed": len(completed_book_ids),
            "total_completions": total_completions,
            "prev_completions": prev_completions,
            "pages_read": pages_read,
            "audio_plays": audio_plays,
            "creations_this_week": len(creations_list),
            "total_creations": total_creations,
            "active_domains": active_domains_count,
            "active_langs": active_langs_count,
            "explored_skills": explored_skills,
            "mastered_skills": mastered_skills,
        },
        "daily_bars": daily_bars,
        "languages": languages_out,
        "lang_balance_text": lang_balance_text,
        "domains": domains_out,
        "top_books": top_books,
        "creations": creations_list,
        "garden": {
            "tree_stage": garden["tree_stage"],
            "stage_emoji": garden["stage_emoji"],
            "stage_label": garden["stage_label"],
            "tree_xp": garden["tree_xp"],
            "water_drops": garden["water_drops"],
            "unlocked_count": len(garden["unlocked_stickers"]),
            "total_stickers": len(STICKER_CATALOG),
            "unlocked_emojis": unlocked_emojis,
        },
        "weekly_theme": period_theme,
        "coach_summary": coach_summary,
        "next_week_tips": next_week_tips,
        "parent_note": parent_note,
        "wechat_text": "\n".join(wechat_lines),
    }

