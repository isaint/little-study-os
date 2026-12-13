"""AI One-Click Trilingual Picture Book Generator (v1.8).

Zero external dependencies (Python stdlib only):
- Built-in Offline Smart Trilingual Story Engine (authentic spoken Cantonese +
  warm Mandarin + natural children's English + CROWD dialogic reading prompts).
- Layered 800x600 SVG Storybook Scene Illustrator (8 child-friendly moods).
- Optional BYO-AI OpenAI-compatible LLM integration (OpenAI, Azure OpenAI,
  DeepSeek, Ollama, or any /chat/completions endpoint) with strict JSON
  validation and graceful fallback.
"""

from __future__ import annotations

import base64
import html
import ipaddress
import json
import os
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
from typing import Any


VALID_MOODS = ("morning", "park", "ocean", "night", "rain", "home", "space", "party")

MOOD_PALETTES: dict[str, tuple[str, str, str]] = {
    "morning": ("#FFF3DC", "#FFE3B8", "#8EC396"),
    "park": ("#E3F6FF", "#F5FDE8", "#7BC28A"),
    "ocean": ("#E0F7FA", "#B2EBF2", "#4DB6AC"),
    "night": ("#2C365E", "#465184", "#3B4A73"),
    "rain": ("#E8F1FA", "#D7E6F5", "#86B5D9"),
    "home": ("#FFF8EB", "#FDECD2", "#E6BE8A"),
    "space": ("#2A2550", "#4A3F7A", "#6858A8"),
    "party": ("#FFF4EE", "#FFE5D9", "#F5A382"),
}

PRESET_INSPIRATIONS: list[dict[str, Any]] = [
    {
        "id": "brushing",
        "emoji": "🪥",
        "label": "勇敢刷牙小卫士",
        "topic": "勇敢刷牙打败泡泡怪",
        "hero": "🐼",
        "level": 1,
    },
    {
        "id": "rain-snail",
        "emoji": "🌧️",
        "label": "下雨天的小蜗牛",
        "topic": "下雨天打伞去公园找小蜗牛",
        "hero": "🐰",
        "level": 1,
    },
    {
        "id": "moon-picnic",
        "emoji": "🚀",
        "label": "飞去月亮野餐",
        "topic": "坐纸箱火箭飞去月亮吃草莓野餐",
        "hero": "🦖",
        "level": 2,
    },
    {
        "id": "supermarket",
        "emoji": "🛒",
        "label": "超市小小采购员",
        "topic": "帮爸爸妈妈去超市挑选彩色水果蔬菜",
        "hero": "🐻",
        "level": 1,
    },
    {
        "id": "bedtime-brave",
        "emoji": "🌙",
        "label": "不怕黑的晚安星星",
        "topic": "关灯以后不怕黑，和小星星说晚安",
        "hero": "🦊",
        "level": 1,
    },
    {
        "id": "sharing-blocks",
        "emoji": "🤝",
        "label": "和好朋友搭高高",
        "topic": "学会和好朋友轮流分享彩色积木",
        "hero": "🐨",
        "level": 2,
    },
]


def _esc(text: str) -> str:
    return html.escape(str(text or ""), quote=True)


def render_story_scene_svg(
    scene_mood: str = "park",
    hero_emoji: str = "🐼",
    prop_emoji: str = "✨",
    bg_color: str = "",
    page_num: int = 1,
) -> str:
    """Render a warm, eye-friendly 800x600 layered storybook SVG as a data URL."""
    mood = scene_mood if scene_mood in VALID_MOODS else "park"
    top_c, mid_c, ground_c = MOOD_PALETTES[mood]
    if bg_color and re.fullmatch(r"#[0-9A-Fa-f]{6}", bg_color) and mood not in ("night", "space"):
        top_c = bg_color

    hero = _esc((hero_emoji or "🐼")[:4])
    prop = _esc((prop_emoji or "✨")[:4])
    is_dark = mood in ("night", "space")
    badge_bg = "rgba(255,255,255,0.18)" if is_dark else "rgba(255,255,255,0.78)"
    badge_stroke = "#F8D57E" if is_dark else "#EBD5B8"

    decor = ""
    if mood == "morning":
        decor = (
            '<circle cx="670" cy="118" r="56" fill="#FFD166"/>'
            '<circle cx="670" cy="118" r="76" fill="#FFD166" opacity="0.28"/>'
            '<ellipse cx="190" cy="115" rx="68" ry="26" fill="#FFFFFF" opacity="0.88"/>'
            '<ellipse cx="230" cy="105" rx="45" ry="22" fill="#FFFFFF" opacity="0.9"/>'
            f'<path d="M0 430 Q220 350 450 420 T800 400 L800 600 L0 600 Z" fill="{ground_c}" opacity="0.85"/>'
            '<path d="M0 480 Q320 420 620 485 T800 470 L800 600 L0 600 Z" fill="#6DAE79"/>'
        )
    elif mood == "park":
        decor = (
            '<circle cx="135" cy="105" r="46" fill="#FFE082"/>'
            '<ellipse cx="620" cy="100" rx="74" ry="26" fill="#FFFFFF" opacity="0.9"/>'
            '<ellipse cx="575" cy="95" rx="42" ry="20" fill="#FFFFFF" opacity="0.9"/>'
            f'<path d="M0 420 Q260 360 520 425 T800 405 L800 600 L0 600 Z" fill="{ground_c}"/>'
            '<rect x="92" y="315" width="22" height="105" rx="8" fill="#9C6B43"/>'
            '<circle cx="103" cy="295" r="52" fill="#5CA86E"/>'
            '<rect x="680" y="330" width="20" height="90" rx="8" fill="#9C6B43"/>'
            '<circle cx="690" cy="312" r="44" fill="#6BB87B"/>'
            '<circle cx="215" cy="485" r="9" fill="#FF8A80"/><circle cx="235" cy="510" r="8" fill="#FFD54F"/>'
            '<circle cx="595" cy="495" r="9" fill="#FFAB91"/><circle cx="622" cy="472" r="8" fill="#FFF176"/>'
        )
    elif mood == "ocean":
        decor = (
            '<circle cx="660" cy="98" r="46" fill="#FFE082"/>'
            '<path d="M0 365 Q100 330 200 365 T400 365 T600 365 T800 365 L800 600 L0 600 Z" fill="#4DD0E1" opacity="0.55"/>'
            '<path d="M0 430 Q120 395 240 430 T480 430 T720 430 T800 430 L800 600 L0 600 Z" fill="#26A69A" opacity="0.6"/>'
            '<path d="M0 515 Q260 475 540 520 T800 505 L800 600 L0 600 Z" fill="#F5DEB3"/>'
            '<circle cx="155" cy="255" r="14" fill="#FFFFFF" opacity="0.55"/>'
            '<circle cx="180" cy="215" r="9" fill="#FFFFFF" opacity="0.5"/>'
            '<circle cx="645" cy="275" r="12" fill="#FFFFFF" opacity="0.55"/>'
        )
    elif mood == "night":
        decor = (
            '<circle cx="650" cy="112" r="46" fill="#FFE699"/>'
            '<circle cx="668" cy="100" r="40" fill="#2C365E"/>'
            '<circle cx="140" cy="95" r="5" fill="#FFF3B0"/><circle cx="240" cy="140" r="4" fill="#FFF3B0"/>'
            '<circle cx="385" cy="82" r="6" fill="#FFE082"/><circle cx="515" cy="128" r="4.5" fill="#FFF3B0"/>'
            '<circle cx="195" cy="220" r="3.5" fill="#FFF3B0"/><circle cx="715" cy="215" r="5" fill="#FFE082"/>'
            '<path d="M0 450 Q260 390 520 455 T800 435 L800 600 L0 600 Z" fill="#222B4A"/>'
            '<circle cx="400" cy="315" r="160" fill="#FFE699" opacity="0.14"/>'
        )
    elif mood == "rain":
        decor = (
            '<path d="M130 430 A270 250 0 0 1 670 430" fill="none" stroke="#FFADAD" stroke-width="18" opacity="0.5"/>'
            '<path d="M150 430 A250 230 0 0 1 650 430" fill="none" stroke="#FFD6A5" stroke-width="18" opacity="0.5"/>'
            '<path d="M170 430 A230 210 0 0 1 630 430" fill="none" stroke="#CAFFBF" stroke-width="18" opacity="0.5"/>'
            '<path d="M190 430 A210 190 0 0 1 610 430" fill="none" stroke="#A0C4FF" stroke-width="18" opacity="0.5"/>'
            '<ellipse cx="205" cy="110" rx="80" ry="30" fill="#FFFFFF" opacity="0.95"/>'
            '<ellipse cx="600" cy="125" rx="75" ry="28" fill="#FFFFFF" opacity="0.92"/>'
            '<line x1="175" y1="160" x2="160" y2="195" stroke="#74A8D8" stroke-width="5" stroke-linecap="round"/>'
            '<line x1="225" y1="168" x2="210" y2="203" stroke="#74A8D8" stroke-width="5" stroke-linecap="round"/>'
            '<line x1="580" y1="172" x2="565" y2="207" stroke="#74A8D8" stroke-width="5" stroke-linecap="round"/>'
            '<line x1="630" y1="165" x2="615" y2="200" stroke="#74A8D8" stroke-width="5" stroke-linecap="round"/>'
            '<path d="M0 460 Q280 420 560 465 T800 450 L800 600 L0 600 Z" fill="#8CC49E"/>'
        )
    elif mood == "home":
        decor = (
            '<rect x="550" y="75" width="160" height="175" rx="80" fill="#D8F0FF" stroke="#E0B989" stroke-width="10"/>'
            '<line x1="630" y1="75" x2="630" y2="250" stroke="#E0B989" stroke-width="6"/>'
            '<line x1="550" y1="165" x2="710" y2="165" stroke="#E0B989" stroke-width="6"/>'
            '<circle cx="662" cy="122" r="24" fill="#FFE082"/>'
            '<rect x="0" y="445" width="800" height="155" fill="#E8C698"/>'
            '<ellipse cx="400" cy="505" rx="260" ry="52" fill="#FFF2DC" stroke="#DFB883" stroke-width="6"/>'
        )
    elif mood == "space":
        decor = (
            '<circle cx="150" cy="130" r="44" fill="#FFAD87"/>'
            '<ellipse cx="150" cy="130" rx="82" ry="18" fill="none" stroke="#FFE082" stroke-width="6" transform="rotate(-18 150 130)"/>'
            '<circle cx="670" cy="120" r="30" fill="#8CE0D6"/>'
            '<circle cx="310" cy="85" r="5" fill="#FFF3B0"/><circle cx="495" cy="95" r="6" fill="#FFE082"/>'
            '<circle cx="725" cy="260" r="4" fill="#FFF3B0"/><circle cx="115" cy="315" r="5" fill="#FFE082"/>'
            '<circle cx="610" cy="465" r="5" fill="#FFF3B0"/><circle cx="215" cy="485" r="4" fill="#FFE082"/>'
            '<path d="M0 495 Q400 415 800 495 L800 600 L0 600 Z" fill="#463E7A"/>'
        )
    else:  # party
        decor = (
            '<polygon points="60,0 130,0 95,68" fill="#FF8A80"/>'
            '<polygon points="155,0 225,0 190,68" fill="#FFD54F"/>'
            '<polygon points="250,0 320,0 285,68" fill="#81C784"/>'
            '<polygon points="345,0 415,0 380,68" fill="#64B5F6"/>'
            '<polygon points="440,0 510,0 475,68" fill="#BA68C8"/>'
            '<polygon points="535,0 605,0 570,68" fill="#FF8A80"/>'
            '<polygon points="630,0 700,0 665,68" fill="#FFD54F"/>'
            '<circle cx="135" cy="185" r="10" fill="#FF8A80" opacity="0.7"/>'
            '<circle cx="670" cy="205" r="12" fill="#64B5F6" opacity="0.7"/>'
            '<circle cx="210" cy="480" r="10" fill="#FFD54F" opacity="0.8"/>'
            '<circle cx="605" cy="470" r="11" fill="#81C784" opacity="0.8"/>'
            '<ellipse cx="400" cy="510" rx="285" ry="52" fill="#FFE0C2"/>'
        )

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">'
        '<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0%" stop-color="{top_c}"/>'
        f'<stop offset="100%" stop-color="{mid_c}"/>'
        '</linearGradient></defs>'
        '<rect width="800" height="600" fill="url(#bg)"/>'
        f'{decor}'
        f'<circle cx="355" cy="315" r="128" fill="{badge_bg}" stroke="{badge_stroke}" stroke-width="5"/>'
        f'<text x="355" y="362" text-anchor="middle" font-size="148">{hero}</text>'
        f'<circle cx="545" cy="245" r="76" fill="{badge_bg}" stroke="{badge_stroke}" stroke-width="4"/>'
        f'<text x="545" y="274" text-anchor="middle" font-size="84">{prop}</text>'
        f'<rect x="24" y="24" width="62" height="34" rx="17" fill="{badge_bg}"/>'
        f'<text x="55" y="47" text-anchor="middle" font-size="17" font-weight="700" '
        f'fill="{"#FFF6DC" if is_dark else "#6E6256"}" font-family="sans-serif">P.{int(page_num)}</text>'
        '</svg>'
    )
    b64 = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{b64}"


def _is_safe_ai_base_url(url: str) -> bool:
    """Validate BYO-AI endpoint URL (http/https only; block cloud metadata IPs)."""
    try:
        parsed = urllib.parse.urlparse(url.strip())
    except Exception:
        return False
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return False
    host = parsed.hostname.lower()
    if host in ("169.254.169.254", "metadata.google.internal", "metadata"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_link_local or ip.is_multicast:
            return False
    except ValueError:
        pass
    return True


def _pick_theme_blueprint(topic: str) -> str:
    t = topic.lower()
    if any(k in t for k in ("刷牙", "牙医", "牙", "brush", "teeth", "dentist", "洗脸", "洗澡")):
        return "brushing"
    if any(k in t for k in ("雨", "伞", "蜗牛", "水坑", "rain", "umbrella", "snail")):
        return "rain"
    if any(k in t for k in ("月亮", "太空", "火箭", "星星", "宇宙", "moon", "space", "rocket")):
        return "space"
    if any(k in t for k in ("超市", "水果", "蔬菜", "买菜", "市场", "supermarket", "fruit", "market", "草莓", "苹果")):
        return "supermarket"
    if any(k in t for k in ("晚安", "睡觉", "怕黑", "打雷", "黑", "bed", "sleep", "dark", "night")):
        return "bedtime"
    if any(k in t for k in ("分享", "朋友", "积木", "玩具", "轮流", "share", "friend", "toy")):
        return "sharing"
    if any(k in t for k in ("海", "鱼", "鲸", "沙滩", "ocean", "sea", "fish", "beach")):
        return "ocean"
    return "custom"


def _generate_builtin_story(
    topic: str,
    child_name: str,
    hero_emoji: str,
    level: int,
    page_count: int,
) -> dict[str, Any]:
    """Generate a warm, authentic trilingual storybook completely offline."""
    kid = (child_name or "宝贝").strip()[:12] or "宝贝"
    hero = (hero_emoji or "🐼").strip()[:4] or "🐼"
    clean_topic = (topic or "快乐大冒险").strip()[:40]
    bp = _pick_theme_blueprint(clean_topic)

    blueprints: dict[str, dict[str, Any]] = {
        "brushing": {
            "title": {
                "yue": f"{kid}同刷牙小超人",
                "zh": f"{kid}和刷牙小超人",
                "en": f"{kid} and the Super Toothbrush",
            },
            "pages": [
                {
                    "mood": "morning", "prop": "☀️", "bg": "#FFF4DC",
                    "yue": f"朝早太陽笑眯眯，{kid}醒咗啦！牙齒仔話：「我哋想沖涼呀！」",
                    "zh": f"早晨太阳笑眯眯，{kid}起床啦！小白牙说：「我们也想洗个澡！」",
                    "en": f"Good morning! The sun smiles at {kid}. Little teeth say, 'Time for a sparkly bath!'",
                    "tip": {"yue": "問下小朋友：朝早起身之後第一件事要做咩呀？", "zh": "问问宝贝：早上起床后我们要先帮谁洗澡呀？", "en": "Ask your child: What is the first thing we do in the morning?"},
                },
                {
                    "mood": "home", "prop": "🪥", "bg": "#FFF7EB",
                    "yue": f"{kid}拎起小牙刷，擠一粒豌豆咁大嘅牙膏，準備出發！",
                    "zh": f"{kid}拿起小牙刷，挤上一颗豌豆大的牙膏，准备出发！",
                    "en": f"{kid} picks up the toothbrush and squeezes a tiny pea-sized dot of toothpaste.",
                    "tip": {"yue": "可以比個手勢睇下「一粒豌豆」有幾大！", "zh": "用手比一比一颗小豌豆有多大吧！", "en": "Show with fingers how tiny a pea-sized drop is!"},
                },
                {
                    "mood": "rain", "prop": "🫧", "bg": "#E8F6FF",
                    "yue": "刷刷刷，上上下下畫圓圈！好多香噴噴嘅白色泡泡飛出嚟啦！",
                    "zh": "刷刷刷，上上下下画圆圈！好多香喷喷的白色泡泡飞出来啦！",
                    "en": "Brush, brush, brush in gentle little circles! Fluffy white bubbles dance everywhere!",
                    "tip": {"yue": "一齊伸出手指喺空氣中「畫圓圈」模仿刷牙！", "zh": "伸出小手指在空中一起画圆圈练习刷牙动作！", "en": "Draw tiny circles in the air together while saying 'brush, brush!'"},
                },
                {
                    "mood": "home", "prop": "💧", "bg": "#E5F7F4",
                    "yue": "咕嚕咕嚕漱口水，泡泡怪全部滑走晒，口腔好清新呀！",
                    "zh": "咕噜咕噜漱漱口，调皮的泡泡怪全都溜走啦，嘴巴好清爽！",
                    "en": "Swish, swish, spit! All the cheeky sugar bugs wash away. So fresh and clean!",
                    "tip": {"yue": "問下小朋友：咕嚕咕嚕嘅聲音似咩呀？", "zh": "学一学漱口时「咕噜咕噜」的有趣声音！", "en": "Practice a silly 'swish-swish' sound together!"},
                },
                {
                    "mood": "party", "prop": "✨", "bg": "#FFF1E6",
                    "yue": f"{kid}照下鏡，露出一排閃令令嘅白牙齒！爸爸媽媽豎起大拇指讚好！",
                    "zh": f"{kid}照照镜子，露出一排亮晶晶的白牙齿！爸爸妈妈竖起大拇指点赞！",
                    "en": f"{kid} smiles in the mirror—every tooth shines bright! Mom and Dad cheer, 'Bravo!'",
                    "tip": {"yue": "請小朋友對住你笑一個，一齊數下見到幾多隻亮晶晶嘅牙齒！", "zh": "请宝贝对着你露出最灿烂的笑容，给一个大大的拥抱！", "en": "Ask for their brightest toothy smile and celebrate with a high-five!"},
                },
                {
                    "mood": "park", "prop": "🍎", "bg": "#EDF9F0",
                    "yue": f"乾淨牙齒最有力量，{kid}開開心心咬一口脆卜卜嘅紅蘋果！",
                    "zh": f"干净的牙齿最有力量，{kid}开开心心咬了一口脆脆的红苹果！",
                    "en": f"Strong, clean teeth are ready for the day—{kid} takes a happy crunch of a sweet red apple!",
                    "tip": {"yue": "今晚瞓覺前我哋再請刷牙小超人嚟幫手好唔好？", "zh": "约定一下：今晚睡前我们再请刷牙小超人来帮忙吧！", "en": "Ask: Shall we call our Super Toothbrush again before bedtime tonight?"},
                },
            ],
        },
        "rain": {
            "title": {
                "yue": f"{kid}雨天搵小蝸牛",
                "zh": f"{kid}的雨天小蜗牛冒险",
                "en": f"{kid}'s Rainy Day Snail Walk",
            },
            "pages": [
                {
                    "mood": "rain", "prop": "☔", "bg": "#E8F2FC",
                    "yue": f"滴答滴答落雨啦！{kid}撐起黃色小雨傘，著好雨靴準備去探險。",
                    "zh": f"滴答滴答下雨啦！{kid}撑起黄色小雨伞，穿上雨靴准备去探险。",
                    "en": f"Pitter-patter goes the rain! {kid} opens a sunny yellow umbrella and steps into boots.",
                    "tip": {"yue": "一齊用手指輕輕拍枱面，模仿「滴答滴答」落雨聲！", "zh": "用手指轻轻敲桌面，一起模仿「滴答滴答」的小雨声！", "en": "Tap fingers gently on the table to make pitter-patter rain sounds!"},
                },
                {
                    "mood": "rain", "prop": "💧", "bg": "#E3F3FA",
                    "yue": "踩一踩小水氹，噗通！水面變成一面亮晶晶嘅小鏡子。",
                    "zh": "踩一踩小水坑，噗通！水面变成了一面亮晶晶的小镜子。",
                    "en": "Splash! Jump into a puddle—look, the water is a shiny mirror showing the sky!",
                    "tip": {"yue": "問下小朋友：喺水氹裡面會見到咩倒影呀？", "zh": "问问宝贝：如果低头看水坑，里面会照出什么呢？", "en": "Ask: What might you see if you peek into a puddle mirror?"},
                },
                {
                    "mood": "park", "prop": "🐌", "bg": "#EAF7EC",
                    "yue": f"咦？綠樹葉下面有一隻背住小屋嘅小蝸牛！{kid}輕輕蹲低同佢打招呼。",
                    "zh": f"咦？绿树叶下面有一只背着小房子的小蜗牛！{kid}轻轻蹲下来打招呼。",
                    "en": f"Look! Under a green leaf sits a tiny snail carrying its cozy shell! {kid} whispers, 'Hello!'",
                    "tip": {"yue": "試下伸出兩隻手指扮蝸牛嘅小觸角慢慢爬！", "zh": "伸出两根手指扮成小蜗牛的触角，慢慢爬一爬吧！", "en": "Wiggle two fingers like little snail antennae crawling slowly!"},
                },
                {
                    "mood": "rain", "prop": "🌈", "bg": "#F0F4FF",
                    "yue": "雨停咗啦，天空掛起一條七色彩虹！紅橙黃綠藍靛紫好靚呀！",
                    "zh": "雨停啦，天空挂起了一道七色彩虹！红橙黄绿蓝紫真漂亮！",
                    "en": "The rain stops, and a bright rainbow arches across the sky—red, orange, yellow, green, blue!",
                    "tip": {"yue": "一齊指住圖畫入面嘅彩虹，講出你最鍾意邊隻顏色！", "zh": "指一指画面里的彩虹，说出你最喜欢哪一种颜色！", "en": "Point to the rainbow and name your favorite color in three languages!"},
                },
                {
                    "mood": "home", "prop": "🫖", "bg": "#FFF6E6",
                    "yue": f"返到屋企，{kid}抹乾小腳丫，飲一杯暖笠笠嘅蜂蜜溫水，好幸福！",
                    "zh": f"回到家，{kid}擦干小脚丫，喝一杯暖暖的温水，心里甜滋滋的！",
                    "en": f"Back home, {kid} dries cozy toes and sips warm water. Rainy days are full of wonders!",
                    "tip": {"yue": "問下小朋友：下次落雨你想同邊個一齊去睇彩虹？", "zh": "聊聊吧：下次下雨时，你还想在外面寻找什么小秘密？", "en": "Ask: What else would you like to discover next time it rains?"},
                },
                {
                    "mood": "party", "prop": "🎨", "bg": "#FFF3EC",
                    "yue": f"{kid}決定去小畫室畫一幅彩虹同小蝸牛，送畀爸爸媽媽！",
                    "zh": f"{kid}决定画一幅彩虹和小蜗牛，送给最爱的爸爸妈妈！",
                    "en": f"{kid} draws a colorful rainbow and a friendly snail to share with Mom and Dad!",
                    "tip": {"yue": "睇完呢本書，可以去「小畫室」畫返隻小蝸牛喎！", "zh": "读完这本故事，不妨一起画一只可爱的小蜗牛吧！", "en": "Try drawing a snail and rainbow together after finishing the book!"},
                },
            ],
        },
        "space": {
            "title": {
                "yue": f"{kid}嘅月亮野餐火箭",
                "zh": f"{kid}的月亮草莓野餐",
                "en": f"{kid}'s Picnic on the Moon",
            },
            "pages": [
                {
                    "mood": "home", "prop": "📦", "bg": "#FFF7E6",
                    "yue": f"{kid}搵到一個大紙箱，畫上星星同窗仔，變身做一架超級小火箭！",
                    "zh": f"{kid}找来一个大纸箱，画上星星和圆窗户，变成了一架超级小火箭！",
                    "en": f"{kid} turns a big cardboard box into a super rocket ship with shiny paper stars!",
                    "tip": {"yue": "一齊幫火箭倒數：三、二、一，發射！", "zh": "一起张开双臂倒数：3、2、1，发射！", "en": "Count down together: Three, two, one—blast off!"},
                },
                {
                    "mood": "space", "prop": "🚀", "bg": "#2A2550",
                    "yue": "咻一聲飛上星空啦！窗外有閃閃發光嘅大星球同小星星向我哋揮手。",
                    "zh": "嗖的一声飞上星空啦！窗外有亮晶晶的土星环和小星星向我们挥手。",
                    "en": "Whoosh! Up into the starry sky! Glowing planets and twinkling stars wave hello.",
                    "tip": {"yue": "喺畫面裡面搵下邊粒星球戴住金色呼拉圈（光環）？", "zh": "在图画里找找哪颗星球戴着金色的光环呀？", "en": "Spot the planet wearing a golden ring in the picture!"},
                },
                {
                    "mood": "night", "prop": "🌙", "bg": "#2C365E",
                    "yue": "安全降落喺軟綿綿嘅月亮上面啦！喺月亮走路輕飄飄，一跳就跳好高！",
                    "zh": "稳稳降落在软软的月亮上啦！在月亮上走路轻飘飘的，一蹦就跳得好高！",
                    "en": "Soft landing on the glowing moon! Every step feels bouncy and floaty like a feather.",
                    "tip": {"yue": "企起身試下扮宇航員「慢動作」跳一下！", "zh": "站起来学宇航员在月亮上「慢动作」轻轻跳一下吧！", "en": "Pretend to take one giant, slow-motion moon bounce together!"},
                },
                {
                    "mood": "space", "prop": "🍓", "bg": "#2A2550",
                    "yue": f"{kid}鋪開野餐布，拿出紅彤彤嘅士多啤梨同小餅乾，請月亮公公一齊食！",
                    "zh": f"{kid}铺开野餐垫，摆出红彤彤的草莓和小饼干，邀请月亮公公一起分享！",
                    "en": f"{kid} spreads a picnic blanket with sweet red strawberries and cookies to share with the Moon!",
                    "tip": {"yue": "問下小朋友：如果你去月亮野餐，你會帶邊三樣食物？", "zh": "问问宝贝：如果你去月亮野餐，最想带哪三种好吃的？", "en": "Ask: What three snacks would you pack for a moon picnic?"},
                },
                {
                    "mood": "night", "prop": "⭐", "bg": "#2C365E",
                    "yue": "野餐完畢，月亮送咗一粒會發光嘅小星星擺喺袋袋入面，陪伴返屋企。",
                    "zh": "野餐结束，月亮送了一颗发光的小星星装进口袋，陪着一起回家。",
                    "en": "Time to fly home! The Moon tucks a glowing pocket star into {kid}'s backpack.",
                    "tip": {"yue": "揮揮手同月亮同星星講聲「下次見，Bye-bye」！", "zh": "挥挥手和月亮、星星说一声「下次见」吧！", "en": "Wave goodbye to the Moon and stars together!"},
                },
                {
                    "mood": "home", "prop": "🛏️", "bg": "#FFF6EC",
                    "yue": f"小火箭平安返到溫暖嘅屋企啦，{kid}攬住公仔笑住講今日嘅太空夢。",
                    "zh": f"小火箭平安飞回温暖的家啦，{kid}抱着玩偶开心地讲起今天的太空冒险。",
                    "en": f"Safe back in a cozy room, {kid} hugs a plush friend and smiles about the moon adventure.",
                    "tip": {"yue": "問下小朋友：下次我哋坐火箭想去邊個地方探險呀？", "zh": "聊聊看：下次坐纸箱火箭，还想去哪里探险呢？", "en": "Ask: Where should our cardboard rocket fly next time?"},
                },
            ],
        },
        "supermarket": {
            "title": {
                "yue": f"{kid}係超市小隊長",
                "zh": f"{kid}是超市小小采购员",
                "en": f"{kid} the Supermarket Helper",
            },
            "pages": [
                {
                    "mood": "morning", "prop": "🛒", "bg": "#FFF5E2",
                    "yue": f"週末出發逛超市啦！{kid}推住小購物車，準備幫爸爸媽媽搵彩虹食物。",
                    "zh": f"周末去逛超市啦！{kid}推着小购物车，准备帮爸爸妈妈寻找彩虹食物。",
                    "en": f"Off to the supermarket! {kid} pushes a little cart to help find colorful foods.",
                    "tip": {"yue": "問下小朋友：去超市之前我哋要帶咩袋呀？（環保袋！）", "zh": "问问宝贝：出发逛超市前别忘了带什么？（环保购物袋！）", "en": "Ask: What bag should we bring to help take care of Earth?"},
                },
                {
                    "mood": "park", "prop": "🍎", "bg": "#FFF0EE",
                    "yue": "第一站係水果區！紅蘋果圓轆轆、黃香蕉彎彎似小船，仲有甜滋滋嘅藍莓！",
                    "zh": "第一站是水果区！红苹果圆圆的、黄香蕉弯弯的像小船，还有甜滋滋的蓝莓！",
                    "en": "First stop, fruit aisle! Round red apples, curved yellow bananas, and tiny blue berries!",
                    "tip": {"yue": "數一數呢一頁提到幾多種顏色嘅生果！", "zh": "一起数一数这一页里藏了几种颜色的水果吧！", "en": "Count how many fruit colors you can name in English and Chinese!"},
                },
                {
                    "mood": "park", "prop": "🥦", "bg": "#EBF8EE",
                    "yue": "第二站係蔬菜區！綠油油嘅西蘭花好似一棵棵迷你小樹林，紅蘿蔔脆卜卜！",
                    "zh": "第二站是蔬菜区！绿油油的西兰花像一棵棵迷你小树，胡萝卜又橙又脆！",
                    "en": "Next, veggies! Green broccoli looks like tiny trees, and bright orange carrots go crunch!",
                    "tip": {"yue": "問下小朋友：西蘭花似唔似迷你小樹呀？", "zh": "观察一下：西兰花是不是像可以吃的迷你小树林？", "en": "Ask: Does broccoli look like a tiny forest you can eat?"},
                },
                {
                    "mood": "home", "prop": "🥛", "bg": "#EEF7FF",
                    "yue": f"{kid}小心翼翼幫手擺好鮮牛奶同香噴噴嘅麵包，仲記得同收銀員叔叔講「唔該」！",
                    "zh": f"{kid}小心翼翼帮忙放好鲜牛奶和香面包，结账时还大声对叔叔说「谢谢」！",
                    "en": f"{kid} gently places milk and warm bread in the basket and says a big 'Thank you!' at checkout.",
                    "tip": {"yue": "一齊用三語練習講一句有禮貌嘅「唔該 / 謝謝 / Thank you」！", "zh": "用粤语、普通话、英语一起练习礼貌说谢谢吧！", "en": "Practice saying 'Thank you' warmly in all three languages!"},
                },
                {
                    "mood": "party", "prop": "🥗", "bg": "#FFF4E8",
                    "yue": f"返到屋企，一家人一齊整咗一盤彩虹水果沙律，自己揀嘅特別香甜！",
                    "zh": f"回到家，全家人一起做了一盘彩虹水果沙拉，自己挑选的特别香甜！",
                    "en": f"At home, the family makes a rainbow fruit salad together—food tastes extra yummy when you help!",
                    "tip": {"yue": "呢個週末一齊去超市玩「尋寶 Bingo 卡」好唔好？", "zh": "周末去超市时可以带上我们打印的「超市寻宝 Bingo 卡」哦！", "en": "Try bringing our printable Supermarket Bingo card on your next trip!"},
                },
            ],
        },
        "bedtime": {
            "title": {
                "yue": f"{kid}同晚安小星星",
                "zh": f"{kid}和晚安小星星",
                "en": f"{kid} and the Goodnight Star",
            },
            "pages": [
                {
                    "mood": "night", "prop": "🌙", "bg": "#2C365E",
                    "yue": f"夜幕輕輕降落，太陽公公去瞓覺啦。{kid}沖完暖水涼，換上軟綿綿嘅睡衣。",
                    "zh": f"夜幕轻轻降临，太阳公公去睡觉啦。{kid}洗完温水澡，换上软软的睡衣。",
                    "en": f"Night falls gently and the sun goes to sleep. {kid} puts on soft, cozy pajamas.",
                    "tip": {"yue": "輕輕摸下小朋友嘅睡衣，講下佢係咪軟綿綿？", "zh": "用温柔放慢的语速读这一页，帮身体慢慢安静下来。", "en": "Lower your voice softly to signal a calm bedtime rhythm."},
                },
                {
                    "mood": "night", "prop": "🧸", "bg": "#2C365E",
                    "yue": "熄咗大燈，房間暗咗啲，但係牆角嘅影子原來係可愛嘅小熊公仔呀！",
                    "zh": "关上大灯，房间暗了一点点，可墙角圆圆的影子原来是可爱的小熊玩偶呀！",
                    "en": "When the big light clicks off, the cozy room is quiet—that round shadow is just Teddy Bear!",
                    "tip": {"yue": "喺房間搵一樣熟悉嘅物件，話畀小朋友聽「關咗燈佢都喺度保護你」。", "zh": "告诉宝贝：关灯后房间里所有熟悉的小东西都还在安心陪着你。", "en": "Reassure your child that everything familiar is still right here in the dark."},
                },
                {
                    "mood": "night", "prop": "🌬️", "bg": "#2C365E",
                    "yue": f"{kid}跟住月亮做一次神奇嘅「吹氣球呼吸」：慢慢吸氣……輕輕呼氣……",
                    "zh": f"{kid}跟着月亮做一次神奇的「吹气球呼吸」：慢慢吸气……轻轻呼气……",
                    "en": f"{kid} tries a calm Moon Breath: breathe in slowly like smelling a flower… breathe out softly…",
                    "tip": {"yue": "一齊深呼吸兩次，感受肚仔慢慢脹起又慢慢扁返落去。", "zh": "把手放在肚子上，一起做两次温柔的深呼吸吧！", "en": "Take two slow, quiet breaths together with hands on tummies."},
                },
                {
                    "mood": "night", "prop": "⭐", "bg": "#2C365E",
                    "yue": "窗外一粒金色小星星眨下眼話：「我會喺天上守護你，發個甜夢啦！」",
                    "zh": "窗外一颗金色的小星星眨眨眼说：「我会在天上守护你，做个甜甜的梦吧！」",
                    "en": "Outside the window, a golden star twinkles: 'I'll watch over you all night. Sweet dreams!'",
                    "tip": {"yue": "畀一個暖暖嘅晚安抱抱，一齊講：「早唞 / 晚安 / Good night！」", "zh": "给一个温暖的晚安拥抱，用三语轻轻说晚安！", "en": "Share a warm goodnight hug and whisper 'Good night' in all three languages."},
                },
            ],
        },
        "sharing": {
            "title": {
                "yue": f"{kid}一齊砌高高",
                "zh": f"{kid}和好朋友搭高高",
                "en": f"{kid} Builds a Tower Together",
            },
            "pages": [
                {
                    "mood": "park", "prop": "🧱", "bg": "#FFF6EA",
                    "yue": f"{kid}有一盒彩色積木，紅黃藍綠好漂亮！好朋友行埋嚟話：「我都想玩呀！」",
                    "zh": f"{kid}有一盒彩色积木，红黄蓝绿真好看！好朋友走过来说：「我也想一起玩！」",
                    "en": f"{kid} has a box of colorful blocks. A friend walks over and asks, 'May I play too?'",
                    "tip": {"yue": "問下小朋友：如果有朋友想玩你嘅玩具，你心入面會點諗？", "zh": "问问宝贝：当好朋友想玩你的积木时，我们有什么好办法？", "en": "Ask: How can two friends both have fun with one box of blocks?"},
                },
                {
                    "mood": "home", "prop": "🤝", "bg": "#FFF9EE",
                    "yue": f"{kid}諗到好主意：「你擺一塊藍色，我擺一塊黃色，我哋輪流砌座大城堡！」",
                    "zh": f"{kid}想到一个好主意：「你放一块蓝色，我放一块黄色，我们轮流搭一座大城堡！」",
                    "en": f"{kid} has a bright idea: 'You place a blue block, I place a yellow one—let's take turns!'",
                    "tip": {"yue": "練習講呢句魔法說話：「我哋輪流玩好唔好？」", "zh": "一起练习这句友善的魔法句子：「我们轮流玩好不好？」", "en": "Practice the friendly phrase: 'Let's take turns!'"},
                },
                {
                    "mood": "party", "prop": "🏰", "bg": "#FFF3EC",
                    "yue": "嘩！兩個人一齊合作，城堡比一個人砌高咗一倍，仲裝咗彩虹大門！",
                    "zh": "哇！两个人一起合作，城堡比一个人搭的高出一倍，还装上了彩虹大门！",
                    "en": "Whoa! Working together makes the castle twice as tall, with a rainbow doorway on top!",
                    "tip": {"yue": "問下小朋友：兩個人一齊砌係咪比一個人更開心呀？", "zh": "问问宝贝：一个人玩和两个好朋友合作，哪一种更有趣呢？", "en": "Ask: Why was the castle even better when they built it together?"},
                },
                {
                    "mood": "party", "prop": "💛", "bg": "#FFF6E5",
                    "yue": "雖然積木後來「嘩啦」跌咗落嚟，兩個好朋友一齊笑住執返好，擊掌講：「下次再玩！」",
                    "zh": "就算积木后来「哗啦」倒了下来，两个好朋友一起笑着重新搭，击掌说：「下次再玩！」",
                    "en": "Even when the tower tumbles down with a giggle, the friends high-five and say, 'Let's build again!'",
                    "tip": {"yue": "同小朋友擊個掌，讚佢係個識得分享嘅暖心小天使！", "zh": "和宝贝击个掌，表扬每一次愿意分享和轮流的小举动！", "en": "Share a celebratory high-five for being a kind, sharing friend!"},
                },
            ],
        },
        "ocean": {
            "title": {
                "yue": f"{kid}嘅海底好朋友",
                "zh": f"{kid}的海洋奇遇记",
                "en": f"{kid}'s Ocean Friends",
            },
            "pages": [
                {
                    "mood": "ocean", "prop": "🐠", "bg": "#E0F7FA",
                    "yue": f"藍色大海閃閃發光！{kid}戴上小潛水鏡，準備去探望海底嘅動物朋友。",
                    "zh": f"蓝色大海闪闪发光！{kid}戴上小潜水镜，准备去探望海底的动物朋友。",
                    "en": f"The blue ocean sparkles! {kid} puts on pretend goggles to visit underwater friends.",
                    "tip": {"yue": "問下小朋友：你知唔知大海入面住住邊啲動物呀？", "zh": "问问宝贝：大海里面住着哪些你认识的动物朋友？", "en": "Ask: Which ocean animals can you name?"},
                },
                {
                    "mood": "ocean", "prop": "🐢", "bg": "#DFF5F2",
                    "yue": "首先遇到慢吞吞嘅大海龜，佢拍拍腳蹼同{kid}一齊游過珊瑚花園！",
                    "zh": f"首先遇到温柔的大海龟，它摆摆脚蹼带着{kid}游过五彩珊瑚花园！",
                    "en": f"First comes a gentle sea turtle, gliding with {kid} past a colorful coral garden!",
                    "tip": {"yue": "一齊張開雙手慢慢划水，扮大海龜游泳！", "zh": "张开手臂慢慢划水，一起模仿温柔的大海龟游泳！", "en": "Stretch arms wide and swim slowly like a sea turtle!"},
                },
                {
                    "mood": "ocean", "prop": "🐋", "bg": "#E1F2FA",
                    "yue": "噗——好大條鯨魚噴出高高嘅水花，喺太陽底下變出一條迷你小彩虹！",
                    "zh": "噗——大鲸鱼喷出高高的水花，在阳光下变出了一道迷你小彩虹！",
                    "en": "Whoosh! A friendly blue whale spouts water high in the air, making a tiny sunlit rainbow!",
                    "tip": {"yue": "問下小朋友：鯨魚同小金魚邊個大、邊個細呀？", "zh": "比一比：大鲸鱼和小金鱼，谁大谁小呀？", "en": "Compare: Which is bigger, a whale or a goldfish?"},
                },
                {
                    "mood": "morning", "prop": "🐚", "bg": "#FFF5E2",
                    "yue": f"{kid}喺沙灘執到一隻粉紅色貝殼，擺喺耳仔邊聽到大海輕聲唱晚安歌！",
                    "zh": f"{kid}在沙滩捡到一只粉红色贝壳，贴在耳边听见大海在轻轻唱歌！",
                    "en": f"{kid} finds a pink seashell on the warm sand and listens to the ocean's gentle song.",
                    "tip": {"yue": "用手掌輕輕合喺耳仔邊，聽下似唔似海浪「沙沙」聲？", "zh": "把手掌轻轻扣在耳朵边，听听像不像海浪「沙沙」的声音！", "en": "Cup a hand over one ear to hear the soft ocean 'shhh' sound!"},
                },
            ],
        },
    }

    if bp in blueprints:
        chosen = blueprints[bp]
        title = chosen["title"]
        raw_pages = list(chosen["pages"])
    else:
        # Fully personalized custom-topic trilingual adventure!
        title = {
            "yue": f"{kid}：{clean_topic}",
            "zh": f"{kid}：{clean_topic}",
            "en": f"{kid}'s Adventure: {clean_topic}",
        }
        raw_pages = [
            {
                "mood": "morning", "prop": "☀️", "bg": "#FFF4DE",
                "yue": f"今日天氣好好，{kid}好期待咁話：「我想出發去體驗『{clean_topic}』呀！」",
                "zh": f"今天阳光真好，{kid}满怀期待地说：「我想出发去体验『{clean_topic}』啦！」",
                "en": f"What a bright, happy day! {kid} says excitedly, 'Let's start our {clean_topic} adventure!'",
                "tip": {"yue": f"問下小朋友：講起「{clean_topic}」，你第一個諗到咩呀？", "zh": f"问问宝贝：提到「{clean_topic}」，你最期待发生什么事？", "en": "Ask your child what they are most excited to see in this story!"},
            },
            {
                "mood": "park", "prop": "🎒", "bg": "#E9F7EE",
                "yue": f"{kid}背上小書包，帶齊好心情同好奇心，一步一步去發現新世界。",
                "zh": f"{kid}背上小书包，装满好心情和好奇心，一步一步去发现奇妙的新世界。",
                "en": f"{kid} packs a little backpack full of curiosity and steps out with a big brave smile.",
                "tip": {"yue": "一齊諗下：出發探險前，書包入面仲可以放咩小法寶？", "zh": "猜一猜：小书包里可以装哪两样出发小法宝呢？", "en": "Ask: What two helpful things would you pack in the backpack?"},
            },
            {
                "mood": "home", "prop": "🔍", "bg": "#FFF8EC",
                "yue": f"哇！喺「{clean_topic}」嘅過程中，{kid}仔細觀察顏色、形狀同有趣嘅聲音！",
                "zh": f"哇！在「{clean_topic}」的旅途中，{kid}仔细观察着颜色、形状和有趣的声音！",
                "en": f"Wow! Along the way, {kid} looks closely at colors, shapes, and listens to playful new sounds!",
                "tip": {"yue": "搵搵周圍有冇同呢個故事有關嘅顏色或者物品！", "zh": "和宝贝一起回忆或想象一下，这个场景里会听到什么声音？", "en": "Ask: What sounds or colors would you notice right here?"},
            },
            {
                "mood": "rain", "prop": "🌈", "bg": "#EAF2FC",
                "yue": f"就算遇到少少小困難，{kid}都深呼吸再試多次，好快就諗到好辦法啦！",
                "zh": f"就算遇到一点点小困难，{kid}也深吸一口气再试一次，很快找到了好办法！",
                "en": f"Even when a little tricky moment pops up, {kid} takes a deep breath, tries again, and solves it!",
                "tip": {"yue": "同小朋友講：遇到小困難時「深呼吸再試多次」真係好叻！", "zh": "夸夸宝贝：遇到小挑战时深呼吸再试一次，就是真正的小勇士！", "en": "Celebrate trying again with a calm breath whenever something feels tricky."},
            },
            {
                "mood": "party", "prop": "🎉", "bg": "#FFF1E6",
                "yue": f"太棒啦！「{clean_topic}」大成功！爸爸媽媽同{kid}一齊拍拍手、攬一攬！",
                "zh": f"太棒啦！「{clean_topic}」大成功！爸爸妈妈和{kid}一起拍拍手、抱一抱！",
                "en": f"Hooray! Our {clean_topic} adventure is a joyful success! Mom, Dad, and {kid} share a warm hug!",
                "tip": {"yue": "問下小朋友：呢個故事入面，你最鍾意邊一頁呀？", "zh": "问问宝贝：今天这个故事里，你最喜欢哪一个瞬间？", "en": "Ask: Which page was your favorite part of the adventure?"},
            },
            {
                "mood": "night", "prop": "⭐", "bg": "#2C365E",
                "yue": f"夜晚嚟到，{kid}把今日嘅快樂記憶收喺小星星入面，準備發個甜美嘅夢。",
                "zh": f"夜幕降临，{kid}把今天快乐的回忆藏进小星星里，准备做一个甜甜的梦。",
                "en": f"As stars twinkle above, {kid} keeps today's happy memory glowing bright. Sweet dreams!",
                "tip": {"yue": "一齊講一件今日最開心嘅小事，然後笑住講聲早唞！", "zh": "一起说出今天最开心的一件小事吧！", "en": "Share one happy thing from today together before closing the book!"},
            },
        ]

    target_n = max(4, min(8, int(page_count or 4)))
    if len(raw_pages) > target_n:
        # Always keep opening + middle + ending
        selected = raw_pages[: target_n - 1] + [raw_pages[-1]]
    elif len(raw_pages) < target_n:
        selected = list(raw_pages)
        extra_idx = 0
        while len(selected) < target_n:
            extra_idx += 1
            selected.insert(
                -1,
                {
                    "mood": "party" if extra_idx % 2 else "park",
                    "prop": "🌟" if extra_idx % 2 else "🍀",
                    "bg": "#FFF6E8",
                    "yue": f"{kid}笑眯眯同身邊嘅好朋友分享今日嘅新發現，大家一齊好開心！",
                    "zh": f"{kid}笑眯眯地和身边的朋友分享今天的新发现，大家都开心极了！",
                    "en": f"{kid} happily shares today's discovery with friends, and everyone smiles together!",
                    "tip": {
                        "yue": "問下小朋友：你想將今日嘅故事講畀邊個聽？",
                        "zh": "问问宝贝：你最想把这个故事讲给谁听呀？",
                        "en": "Ask: Who would you like to tell this story to?",
                    },
                },
            )
    else:
        selected = raw_pages

    pages_out: list[dict[str, Any]] = []
    for idx, p in enumerate(selected, start=1):
        mood = p.get("mood", "park")
        prop = p.get("prop", "✨")
        bg = p.get("bg", "#FFF6EA")
        pages_out.append(
            {
                "emoji": prop,
                "bg_color": bg,
                "scene_mood": mood,
                "text": {
                    "yue": p["yue"],
                    "zh": p["zh"],
                    "en": p["en"],
                },
                "parent_tip": p.get("tip", {}),
                "image_data_url": render_story_scene_svg(mood, hero, prop, bg, idx),
            }
        )

    return {
        "ok": True,
        "engine": "builtin-smart",
        "engine_note": "已使用内置三语绘本引擎与矢量插画师即时生成（无需外部 API Key，可在下方自由微调或录制真人配音）",
        "title": title,
        "level": max(1, min(3, int(level or 1))),
        "pages": pages_out,
    }


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    text = (raw_text or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        text = text[start : end + 1]
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("LLM output is not a JSON object")
    return data


def _generate_via_llm(
    topic: str,
    child_name: str,
    hero_emoji: str,
    level: int,
    page_count: int,
    base_url: str,
    api_key: str,
    model: str,
) -> dict[str, Any]:
    """Call an OpenAI-compatible /chat/completions endpoint for a trilingual book."""
    if not _is_safe_ai_base_url(base_url):
        raise ValueError("Unsafe or invalid AI base URL")

    endpoint = base_url.rstrip("/")
    if not endpoint.endswith("/chat/completions"):
        endpoint = f"{endpoint}/chat/completions"

    kid = (child_name or "宝贝").strip()[:12] or "宝贝"
    hero = (hero_emoji or "🐼").strip()[:4] or "🐼"
    lvl = max(1, min(3, int(level or 1)))
    n_pages = max(4, min(8, int(page_count or 4)))

    level_desc = {
        1: "ages 2-4: 1-2 short, warm, rhythmic sentences per page (12-28 Chinese chars / 8-16 English words).",
        2: "ages 4-6: 2 gentle narrative sentences per page with playful sounds & emotions.",
        3: "ages 6-8: 2-3 vivid, curiosity-rich sentences per page with mini science or life wisdom.",
    }[lvl]

    system_prompt = (
        "You are an award-winning early-childhood multilingual picture book author. "
        "Create a warm, child-safe, zero-anxiety, zero-scary trilingual storybook in JSON ONLY. "
        "Rules:\n"
        "1. yue MUST be authentic spoken Hong Kong Cantonese (using 嘅, 喺, 佢, 咗, 好開心, 一齊, etc.), NOT written Mandarin.\n"
        "2. zh MUST be warm, natural Mandarin picture-book prose.\n"
        "3. en MUST be natural, read-aloud children's English.\n"
        "4. Each page includes a short Dialogic Reading parent_tip (question to ask the child while reading).\n"
        f"5. scene_mood MUST be one of: {', '.join(VALID_MOODS)}.\n"
        "6. Return ONLY valid JSON with exact schema:\n"
        '{"title":{"yue":"...","zh":"...","en":"..."},'
        '"pages":[{"scene_mood":"park","emoji":"🌟","bg_color":"#FFF5E6",'
        '"text":{"yue":"...","zh":"...","en":"..."},'
        '"parent_tip":{"yue":"...","zh":"...","en":"..."}}]}'
    )
    user_prompt = (
        f"Write a {n_pages}-page trilingual picture book starring '{kid}' (hero icon: {hero}).\n"
        f"Topic: {topic}\n"
        f"Reading level {lvl} ({level_desc})\n"
        "Make it heartwarming, playful, and end with a cozy celebration or gentle wrap-up."
    )

    payload = {
        "model": model or "gpt-4o-mini",
        "temperature": 0.8,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    headers = {
        "Content-Type": "application/json",
        "User-Agent": "LittleStudyOS-StoryAI/1.8",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=35) as resp:
        raw = json.loads(resp.read().decode("utf-8"))

    content = raw["choices"][0]["message"]["content"]
    parsed = _extract_json_object(content)

    raw_title = parsed.get("title") or {}
    zh_t = str(raw_title.get("zh") or raw_title.get("yue") or f"{kid}：{topic}").strip()[:60]
    yue_t = str(raw_title.get("yue") or zh_t).strip()[:60]
    en_t = str(raw_title.get("en") or zh_t).strip()[:80]

    raw_pages = parsed.get("pages") or []
    if not isinstance(raw_pages, list) or len(raw_pages) < 2:
        raise ValueError("LLM returned too few pages")

    pages_out: list[dict[str, Any]] = []
    for idx, rp in enumerate(raw_pages[:8], start=1):
        if not isinstance(rp, dict):
            continue
        txt = rp.get("text") or {}
        zh_p = str(txt.get("zh") or txt.get("yue") or txt.get("en") or "").strip()[:260]
        if not zh_p:
            continue
        yue_p = str(txt.get("yue") or zh_p).strip()[:260]
        en_p = str(txt.get("en") or zh_p).strip()[:260]
        mood = str(rp.get("scene_mood") or "park").strip().lower()
        if mood not in VALID_MOODS:
            mood = "park"
        prop = str(rp.get("emoji") or "✨").strip()[:4] or "✨"
        bg = str(rp.get("bg_color") or "#FFF5E6").strip()
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", bg):
            bg = "#FFF5E6"
        tip = rp.get("parent_tip") if isinstance(rp.get("parent_tip"), dict) else {}
        pages_out.append(
            {
                "emoji": prop,
                "bg_color": bg,
                "scene_mood": mood,
                "text": {"yue": yue_p, "zh": zh_p, "en": en_p},
                "parent_tip": {
                    "yue": str(tip.get("yue") or tip.get("zh") or "").strip()[:160],
                    "zh": str(tip.get("zh") or tip.get("yue") or "").strip()[:160],
                    "en": str(tip.get("en") or tip.get("zh") or "").strip()[:160],
                },
                "image_data_url": render_story_scene_svg(mood, hero, prop, bg, idx),
            }
        )

    if len(pages_out) < 2:
        raise ValueError("No valid pages after sanitizing LLM output")

    return {
        "ok": True,
        "engine": f"llm:{model or 'openai-compatible'}",
        "engine_note": f"已通过外部 AI 模型（{model or 'OpenAI-compatible'}）创作三语绘本并自动配图！",
        "title": {"yue": yue_t, "zh": zh_t, "en": en_t},
        "level": lvl,
        "pages": pages_out,
    }


def resolve_ai_config(db_settings: dict[str, str] | None = None) -> dict[str, str]:
    """Resolve BYO-AI provider settings from SQLite settings first, then env vars."""
    s = db_settings or {}
    base_url = (
        s.get("ai_base_url")
        or os.environ.get("LS_AI_BASE_URL")
        or os.environ.get("SF_AI_BASE_URL")
        or os.environ.get("OPENAI_BASE_URL")
        or ""
    ).strip()
    api_key = (
        s.get("ai_api_key")
        or os.environ.get("LS_AI_API_KEY")
        or os.environ.get("SF_AI_API_KEY")
        or os.environ.get("OPENAI_API_KEY")
        or ""
    ).strip()
    model = (
        s.get("ai_model")
        or os.environ.get("LS_AI_MODEL")
        or os.environ.get("SF_AI_MODEL")
        or os.environ.get("OPENAI_MODEL")
        or "gpt-4o-mini"
    ).strip()
    if api_key and not base_url:
        base_url = "https://api.openai.com/v1"
    return {"base_url": base_url, "api_key": api_key, "model": model}


def mask_api_key(key: str) -> str:
    if not key:
        return ""
    if len(key) <= 8:
        return "••••"
    return f"{key[:4]}••••{key[-4:]}"


def generate_trilingual_book(
    topic: str,
    child_name: str = "宝贝",
    hero_emoji: str = "🐼",
    level: int = 1,
    page_count: int = 4,
    use_llm: bool = True,
    db_settings: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Generate a ready-to-edit or ready-to-publish trilingual picture book."""
    cfg = resolve_ai_config(db_settings)
    if use_llm and cfg["base_url"]:
        try:
            return _generate_via_llm(
                topic=topic,
                child_name=child_name,
                hero_emoji=hero_emoji,
                level=level,
                page_count=page_count,
                base_url=cfg["base_url"],
                api_key=cfg["api_key"],
                model=cfg["model"],
            )
        except Exception as exc:
            fallback = _generate_builtin_story(topic, child_name, hero_emoji, level, page_count)
            fallback["engine"] = "builtin-fallback"
            fallback["engine_note"] = (
                f"外部 AI 接口暂不可达（{type(exc).__name__}），已自动切换内置三语绘本引擎为你即时生成！"
            )
            return fallback

    return _generate_builtin_story(topic, child_name, hero_emoji, level, page_count)
