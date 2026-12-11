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
- **Long-Term Family Memory**: Local SQLite stores multi-child profiles, reading duration, language exposure balance, streaks, and CSV exports—with optional cloud backup adapters.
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

To keep the repository fast, clean, and legally spotless, **no large third-party media dumps are committed to Git**. Two lightweight `CC0-1.0` starter packs are bundled so everything works immediately on first boot:

| Pack ID | Domain | Ages | Languages | License | Description |
| --- | --- | --- | --- | --- | --- |
| `starter-little-panda` | `book` | 3–6 | `yue`, `zh`, `en` | `CC0-1.0` | 5-page original SVG picture book *Little Panda's Day* with parent co-viewing prompts |
| `starter-math-tenframe` | `math` | 4–6 | `yue`, `zh`, `en` | `CC0-1.0` | Sample Montessori Ten-Frame number sense activity pack demonstrating non-book Spec v1 |

Validate any content pack before publishing or importing:

```bash
python3 packages/pack-spec/validate_pack.py packs/*
```

---

## Curriculum & Roadmap / 3–10 岁全领域教育路线

Full pedagogical blueprint: [docs/PEDAGOGY.md](docs/PEDAGOGY.md)

- **v0.5 (Current MVP)**: Decoupled Content Pack Spec v1 + validator, offline trilingual picture-book PWA, 6-digit passcode + 365-day sliding kid-device sessions, Parent PIN analytics dashboard, Docker self-hosting, CC0 starter packs.
- **v1.0 (Core Early Learning)**: Tap-to-learn word & Phonics cards (reusing word-boundary JSON), Montessori Ten-Frame math & pattern playground, bedtime screen-off audio mode, natural stopping-point eye-rest lock.
- **v1.5 (Family AI Studio)**: Web UI to turn a child's drawing or family outing photo into a multilingual narrated book, plus parent voice recording.
- **v2.0 (Community Pack Registry)**: Open GitHub-based Content Pack directory covering Science discovery cards, SEL/daily habits, and primary-school chapter readers.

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
