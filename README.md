# LittleStudy OS · 小书屋开源家庭学习机

> **Self-hosted, offline-first, multilingual family learning machine (ages 3–10) with an open Content Pack specification and pluggable AI Content Factory.**
>
> 自托管、离线优先、多语种（原生支持粤语/普通话/英语及任意扩展语言）的开源家庭学习机系统，内置开放内容包规范（Content Pack Spec v1）与可插拔 AI 内容工厂。

[![License: MIT (Code)](https://img.shields.io/badge/Code_License-MIT-green.svg)](LICENSE)
[![Content Spec: v1](https://img.shields.io/badge/Content_Pack_Spec-v1.0-orange.svg)](docs/CONTENT_PACK_SPEC.md)
[![Child Safe: Zero Ads & Trackers](https://img.shields.io/badge/Child_Safe-Zero_Ads_%7C_Local_First-blue.svg)](CHILD_SAFE_PLEDGE.md)
[![CI](https://github.com/isaint/little-study-os/actions/workflows/ci.yml/badge.svg)](https://github.com/isaint/little-study-os/actions/workflows/ci.yml)

---

## Why LittleStudy OS? / 为什么做这个项目？

Commercial learning tablets often lock families into closed ROMs, repetitive drills, subscription paywalls, and cloud tracking. **LittleStudy OS** flips the model:

- **Hardware-agnostic**: Runs as an installable, offline-first PWA on any iPad, matte-screen Android tablet, Chromebook, or desktop browser—no closed learning machine required.
- **Engine & Content Decoupled**: The codebase stays lightweight (MIT). Learning content lives in portable **Content Packs** (`packs/`), each carrying its own open license and attribution.
- **Child-Safe by Design**: Zero ads, zero third-party trackers, zero dark patterns (no loot boxes, no streak-loss anxiety), natural stopping points, and parent PIN isolation. See [CHILD_SAFE_PLEDGE.md](CHILD_SAFE_PLEDGE.md).
- **Trilingual & Voice-First**: Built for pre-readers and early readers with synchronized word-by-word karaoke highlighting, instant language switching (e.g., Cantonese `yue` / Mandarin `zh` / English `en`), and Web Speech fallback.
- **Learning Center Engine (v1.2–v1.4)**: Guided **Today's 3-Step Adventure** ("今日 3 步小冒险") hosted by a voice-first Panda companion, rotating **Weekly Discovery Themes** with AAP-aligned screen-free weekend family projects, tappable **Child Favorite Interest Badges**, and Montessori free-choice playrooms.
- **Evidence-Based Multisensory Literacy & Listening (v1.4)**:
  - **Montessori Sandpaper Tracing Studio (`✍️ 描红`)**: Tactile finger/stylus tracing across **A–Z** (phoneme-first), **1–10** (with counting dots), and **10 Pictographic Chinese Characters** (`日 月 山 水 木 火 人 口 大 小`) with zero-fail stroke celebration.
  - **Dialogic Reading (CROWD) + On-Device Voice Echo Studio**: Tailored Recall / Open-Ended / Distancing prompts at the end of every book plus a privacy-first local `MediaRecorder` + `IndexedDB` Voice Diary (zero cloud voice upload).
  - **Trilingual Audio Radio ("磨耳朵电台")**: Hands-free, screen-light audio playlist with sleep/book timers (`10/15/30 min` or `3 stories`), `🌙 熄屏省眼模式`, and MediaSession lock-screen controls.
  - **Active Phonics Play**: Both tap-to-hear Flashcards (`🃏 点读卡片`) and zero-fail **Listen & Find (`🎧 听音找词`)** auditory discrimination game.
- **4-Pillar Kid Navigation & Illustrated Exploration Campus (v1.5)**: Streamlined 4-tab tactile navigation (`🏠 今日` / `🧭 探索小屋` / `📻 磨耳朵` / `🌳 花园`) that docks as a native-style bottom bar on phones, paired with an illustrated 8-room Montessori Exploration Campus (`modules/rooms.js`) and compact room switcher.
- **Drawing + Voice → Talking Picture Books (v1.6)**:
  - **Kid Art-to-Book Creator (`🎨 小画室 → 📖 做成有声绘本`)**: Kids pick 1–6 drawings from the canvas or Family Art Gallery, record their own voice narration for each page (`MediaRecorder`), and publish a real talking picture book straight to the front of the bookshelf with a golden `🎨 宝贝画作` badge.
  - **Upgraded Parent Story Studio (`/dashboard`)**: Supports uploading resized real family photos (`📷 上传照片/插画`), recording real parent voices per language (`🎙️ 粵 / 普 / EN`), and managing/deleting published family books—with HTTP `206 Range` audio streaming for iPad/Safari playback.
- **Printable Screen-Free Family Activity Cards (`/print`, v1.7)**:
  - Zero-dependency A4 print & PDF studio accessible from `/dashboard` (`🖨️ 亲子打印卡`) with **4 screen-free card kits**: **Weekend Scavenger Hunt Bingo** (6 themes auto-matched to the weekly theme), **Montessori Tracing Worksheets** (A–Z, 1–10 with counting dots, and 10 Pictographic Chinese Characters with hollow dashed SVG outlines & start dots), **Cut-Out Trilingual Flashcards** (8/page synced live with Phonics words + cut lines), and **Personalized Weekly Habit Star Charts** (live-editable habits + zero-anxiety weekend wish box).
  - Supports trilingual / Cantonese+EN / Mandarin+EN toggles and **🖤 Ink-Saver Black & White** mode for home AirPrint or PDF export.
- **AI One-Click Trilingual Picture Book Generator (`/dashboard → ✨ 家庭绘本工坊`, v1.8)**:
  - Generates personalized 4–8 page **authentic Cantonese + Mandarin + English** picture books with **layered 800×600 vector SVG storybook illustrations** (8 atmospheric moods) and per-page CROWD dialogic reading prompts—**working 100% offline with zero API keys** via the built-in smart engine, or upgraded anytime via optional **BYO-AI** (any OpenAI / DeepSeek / Ollama `/chat/completions` endpoint saved in `/dashboard`).
  - Supports both **Generate Editable Draft** (tweak text, swap in family photos, record real parent voices) and **⚡ One-Click Generate & Publish** straight to the kid's bookshelf.
- **One-Click Community Content Pack Manager (`/dashboard → 📦 内容包管理`, v1.9)**:
  - Upload local `.zip` Content Packs (drag-and-drop) or import directly from a public HTTPS / GitHub `.zip` URL—validated strictly against **Content Pack Spec v1** with Zip-Slip, symlink, extension allowlist, SVG XSS sanitizer, size-cap, and SSRF guards.
  - Persisted inside SQLite (`imported_packs`) and auto-hydrated on boot so imported packs survive stateless container restarts, with one-click **Uninstall**, **Export any pack as `.zip`**, and **Export Family Original Books as a portable Spec v1 `.zip`** to share with grandparents or another LittleStudy OS device.
- **Kid Reader & Offline Bookshelf Deep Experience Upgrade (v1.10)**:
  - **Smart Bookshelf**: Added instant trilingual/pack search (`🔍`), dedicated `✨ 家庭原创` filter tab, per-child **`📖 续读 P.N`** resume ribbons, and live **`📶 离线`** offline-cache badges.
  - **Toddler-First Reading Ergonomics**: Per-child **auto-resume reading** (`lastPages`), **0-lag next-page image & audio preloading**, **`🐢 慢速 (0.8×) / 🐇 常速`** pitch-preserved reading speed toggle, **tap-illustration-to-read** with diagonal swipe guard, and a **smart Web Speech voice picker** (`window.LSSpeech`) shared across Reader, Audio Radio, and Bedtime mode.
  - **Stale-While-Revalidate Offline PWA (`sw.js`)**: Instant offline reading with automatic background refresh whenever family books or community packs are edited.
- **One-Click Trilingual Neural Voice Synthesis Studio (`/dashboard → ✨ 家庭绘本工坊`, v1.11)**:
  - Synthesize offline-cacheable **Cantonese (`zh-HK-HiuGaaiNeural`), Mandarin (`zh-CN-XiaoxiaoNeural`), and English (`en-US-AnaNeural`)** MP3 narration—complete with synchronized **WordBoundary karaoke word-highlighting timestamps**—for any Family Studio book, newly generated AI book (`🔊 自动合成三语 MP3 配音`), or imported Community Content Pack!
  - Works out-of-the-box with free **Microsoft Edge Neural TTS** (zero API keys) and also supports any **BYO OpenAI-compatible `/audio/speech`** endpoint with SSRF protection, live voice audition (`▶ 试听`), and automatic persistence across stateless container restarts.
- **Parent Weekly Growth Report Card Studio (`/report`, v1.12)**:
  - Accessible right from `/dashboard` (`💌 生成成长周报卡`), generating a warm, zero-anxiety weekly growth summary card for any child across **Last 7 Days** or historical ISO calendar weeks (`本周` / `上周` / `2–3 周前`).
  - Features a deterministic **Weekly Honor Medal** (`🌈 三语探索小明星`, `☀️ 每日阅读小太阳`, `🎨 灵感小小画家`, etc.), 7-day reading bar chart, trilingual stacked immersion bar, 7-domain growth footprints, favorite books, real kid drawings from the Art Studio, saved **Parent Weekly Blessing** (`PUT /api/admin/weekly-report/note`), **3 poster themes** (`☀️ 暖阳奶油` / `🌿 森林小树` / `🌙 星空绘本`), and a privacy **Hide Age** toggle.
  - One-click **High-DPI Retina PNG Share Card (`1080×1620`, pure offline `<canvas>`, zero external CDN)** for WeChat family groups, **A4 Print / Save as PDF**, and **Copy WeChat Text Summary**.
- **One-Click Travel Offline Pack Studio (`✈️ 出门离线包`, v1.13)**:
  - Download **all books + all 6 learning rooms**, **Top 10 Quick Travel Pack**, **current filtered shelf**, or **Family Original Books** in a single tap before flights, high-speed rail, or road trips.
  - Supports **per-language MP3 selection** (`粵語 / 普通话 / English`), **automatic `navigator.storage.persist()` eviction protection**, real-time **storage quota readout**, **4-way parallel resumable caching** (skips already-cached files instantly), Pause/Resume, and one-tap cache cleanup.
  - Upgraded **Airplane-Mode Service Worker (`sw.js`)**: caches read-only kid APIs (`/api/activities`, `/api/packs`, `/api/family/settings`) with network-first fallback AND slices cached full MP3s into **`HTTP 206 Partial Content`** responses so **iOS / iPadOS Safari** plays offline audio seamlessly even with zero Wi-Fi!
- **Growth Sticker Garden & Spaced Mastery**: Completing books, phonics, math, science missions, routines, or drawings earns water drops and deterministic collectible stickers (zero loot-box RNG, zero streak-loss anxiety) to decorate a never-wilting 5-stage Growing Tree, backed by gentle spaced-repetition reviews (1d → 3d → 7d → 14d).
- **Parent Learning Coach**: Weekly coaching insights in `/dashboard` plus 1-click **Pin to Today's Adventure** so parents can weave upcoming real-world trips or family topics right into Step 1.
- **Long-Term Family Memory**: Local SQLite stores multi-child profiles, reading duration, language exposure balance, mastery milestones, and CSV exports—with optional cloud backup adapters.
- **BYO-AI Content Factory**: Create personalized multilingual picture books or learning packs using free local/Edge TTS or your own OpenAI / Azure / Ollama providers.

---

## Architecture / 系统架构

```mermaid
flowchart LR
  subgraph Devices["Family Devices (iPad / Android Tablet / Browser)"]
    PWA["Offline-First PWA<br/>Kids Shelf + Learning Modules"]
    DASH["Parent Center (/dashboard)<br/>PIN-Locked Analytics & Device Mgmt"]
  end

  subgraph Core["LittleStudy OS Server (FastAPI + SQLite)"]
    AUTH["Family Gate (6-digit Passcode)<br/>365d Sliding Cookie + Kid Device Flag"]
    LOADER["Dynamic Content Pack Loader<br/>Scans packs/*/pack.json"]
    TRACK["Offline-Resilient Telemetry API<br/>Deduplicated Reading & Activity Events"]
    DB["Local SQLite (WAL)<br/>+ Pluggable Backup (Local / Azure Blob)"]
  end

  subgraph Packs["Decoupled Content Packs (packs/)"]
    CC0["Starter CC0 Packs<br/>(Bundled in Repo, <200KB)"]
    COMM["Community / Imported CC Packs<br/>(Books, Phonics, Math, Science)"]
    AI["AI Content Factory (studio/)<br/>BYO-AI: Edge-TTS / Azure / OpenAI"]
  end

  PWA <--> AUTH
  PWA --> TRACK
  DASH <--> AUTH
  AUTH --> DB
  TRACK --> DB
  LOADER --> Packs
  PWA --> LOADER
  AI --> Packs
```

---

## 30-Second Quickstart / 30 秒本地启动

### Option A: Docker Compose (Recommended / 推荐)

```bash
git clone https://github.com/isaint/little-study-os.git
cd little-study-os
cp .env.example .env
docker compose up --build
```

Open `http://localhost:8000` in your browser:
- Default 6-digit family passcode: **`123456`** (change immediately in `/dashboard` or `.env`)
- Default parent PIN: **`0000`** (change immediately in `/dashboard` or `.env`)

### Option B: Local Python (Zero Docker)

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r server/requirements.txt
uvicorn app:app --app-dir server --host 0.0.0.0 --port 8000
```

---

## Included Starter Content Packs / 内置原创示范包（100% CC0）

To keep the repository fast, clean, and legally spotless, **no large third-party media dumps are committed to Git**. Six lightweight `CC0-1.0` starter packs covering all major early-learning domains are bundled so every module works immediately on first boot:

| Pack ID | Domain | Ages | Languages | License | Description |
| --- | --- | --- | --- | --- | --- |
| `starter-little-panda` | `book` | 3–6 | `yue`, `zh`, `en` | `CC0-1.0` | 5-page original SVG picture book *Little Panda's Day* with parent co-viewing prompts |
| `starter-phonics-garden` | `phonics` | 3–7 | `yue`, `zh`, `en` | `CC0-1.0` | 6 illustrated Tap-to-Learn trilingual phonics & vocabulary cards with tappable syllables, Jyutping, Pinyin & phonemes |
| `starter-math-tenframe` | `math` | 4–6 | `yue`, `zh`, `en` | `CC0-1.0` | Interactive Montessori Ten-Frame counting & Number Bonds to 10 playground |
| `starter-science-nature` | `science` | 4–8 | `yue`, `zh`, `en` | `CC0-1.0` | 3 illustrated curiosity explorations with Screen-to-Real offline family missions |
| `starter-habits-feelings` | `habit` | 3–7 | `yue`, `zh`, `en` | `CC0-1.0` | SEL Feelings Weather Station, Bubble Breathing guide, and daily visual routine checklist |
| `starter-focus-patterns` | `focus` | 4–9 | `yue`, `zh`, `en` | `CC0-1.0` | Timer-free executive-function lab: visual patterns, odd-one-out reasoning, and animal memory pairs |

Validate any content pack before publishing or importing:

```bash
python3 packages/pack-spec/validate_pack.py packs/*
```

---

## Curriculum & Roadmap / 3–10 岁全领域教育路线

Full pedagogical blueprint: [docs/PEDAGOGY.md](docs/PEDAGOGY.md)

- **v1.0–v1.13.0 (Current Release: `v1.13.0`)**:
  - Decoupled Content Pack Spec v1 (`pack.schema.json`, `book.schema.json`, `activity.schema.json`, zero-dep `validate_pack.py`) + 6 original CC0-1.0 starter packs
  - Interactive 6-domain offline PWA: Trilingual Picture Books, Tap-to-Learn Phonics, Montessori Ten-Frame & Number Bonds, Science Explorer + Offline Missions, SEL Feelings & Breathing & Routines, Kid Drawing Canvas + Family Art Gallery, and Calm Focus/Logic Lab
  - Child-safe guardrails: Bedtime dark starry audio-only mode, natural stopping-point eye-rest reminders (never interrupts mid-page), 6-digit family passcode + 365-day sliding kid-device sessions
  - Parent Center (`/dashboard`): 7-domain growth balance analytics, trilingual input ratio, CSV export, eye-rest/bedtime settings, **Browser Story Studio** (photo upload, parent voice recording, AI one-click trilingual book generation, neural TTS synthesis), Community Pack Manager, Printable Activity Cards (`/print`), Weekly Growth Report Card Studio (`/report`), and Travel Offline Pack Studio (`/offline`)
  - BYO-AI CLI (`studio/ai_story_gen.py`): generate validated trilingual books via OpenAI / Azure OpenAI / Ollama or offline SVG template mode
- **v2.0 (Community Pack Registry)**: Open GitHub-based Content Pack directory for primary-school readers (ages 6–10), math word problems, and bilingual audiobooks.

---

## Repository Layout / 目录结构

```text
little-study-os/
├── apps/web/                 # Offline-first PWA (kids shelf + parent dashboard)
├── server/                   # FastAPI server, SQLite WAL store, dynamic pack loader, storage plugins
├── packages/pack-spec/       # Content Pack Spec v1 JSON Schemas + Python validator CLI
├── packs/                    # Portable Content Packs (bundled with tiny CC0 starters)
├── studio/                   # BYO-AI Content Factory CLI & CC-licensed library importer guide
├── deploy/                   # Cloud deployment guides (e.g., Azure Container Apps w/ Private Endpoint)
├── docs/                     # Pedagogy blueprint & Content Pack developer specification
├── CHILD_SAFE_PLEDGE.md      # Anti-dark-pattern & healthy screen time principles
├── PRIVACY.md                # Local-first child data protection commitment
├── ATTRIBUTIONS.md           # Content licensing & attribution registry
├── CONTRIBUTING.md           # Code & Content Pack contribution guide
├── Dockerfile                # Multi-arch container image
└── docker-compose.yml        # One-command self-hosting
```

---

## License Separation / 许可证分层说明

- **Source Code (`apps/`, `server/`, `packages/`, `studio/`, `deploy/`)**: Licensed under the **MIT License** ([LICENSE](LICENSE)).
- **Bundled Starter Packs (`packs/starter-*`)**: Dedicated to the public domain under **CC0-1.0**.
- **Third-Party / Community Content Packs**: Governed by each pack's own `pack.json` `license` field (e.g., `CC-BY-4.0`, `CC-BY-NC-4.0`) and never mixed into the MIT codebase. See [ATTRIBUTIONS.md](ATTRIBUTIONS.md).
