# LittleStudy AI Content Factory (`studio/`)

`studio/` provides optional, pluggable authoring tools for parents and community contributors to build and validate new Content Packs conforming to [Content Pack Spec v1](../docs/CONTENT_PACK_SPEC.md).

## Design Principle: Bring Your Own AI (BYO-AI)

LittleStudy OS never locks families into a single cloud vendor:

| Step | Free / Local Path | Cloud High-Quality Path |
| --- | --- | --- |
| **Illustrations** | Procedural CC0 pastel SVG, hand-drawn SVG/PNG, child's scanned drawings, or open CC0/CC-BY artwork | OpenAI `gpt-image-1` / Azure AI Foundry / Flux |
| **Narration (TTS)** | Browser Web Speech fallback (`--tts none`), `edge-tts` (`--tts edge`, free), local open-source TTS (Kokoro / Piper), or **parent voice recording** | Azure Speech Neural Voices (with word-boundary karaoke timestamps) / OpenAI TTS |
| **Story & Translation** | Built-in `--offline-demo` template, manual family editing, or local Ollama | OpenAI / Azure OpenAI / any OpenAI-compatible endpoint |

## 1. Validate & Inspect Packs (`build_pack.py`)

Validate all installed packs under `packs/` against Content Pack Spec v1 (manifest, books, and all 6 activity types):

```bash
python3 studio/build_pack.py --validate-all
```

Generate a quick summary index of all installed packs:

```bash
python3 studio/build_pack.py --summary
```

## 2. Generate a Trilingual Picture Book (`ai_story_gen.py`)

`ai_story_gen.py` requires **zero external Python packages** (standard library only) and automatically runs `validate_pack.py` on the generated pack before exiting.

### Offline Demo Mode (No API Key Required)

Generate a complete 4-page trilingual (`yue` / `zh` / `en`) CC0 picture book with original procedural pastel SVG illustrations:

```bash
python3 studio/ai_story_gen.py \
  --offline-demo \
  --topic "Little Fox" \
  --out packs/story-little-fox
```

### Bring-Your-Own-AI Mode (Ollama / OpenAI / Azure OpenAI)

Configure `AI_API_BASE`, `AI_API_KEY`, and `AI_MODEL` via environment variables:

```bash
# Local Ollama (free, 100% private)
AI_API_BASE=http://localhost:11434/v1 \
AI_MODEL=qwen2.5:7b \
python3 studio/ai_story_gen.py \
  --topic "Curious Hedgehog" \
  --out packs/story-curious-hedgehog

# OpenAI or any OpenAI-compatible endpoint
AI_API_BASE=https://api.openai.com/v1 \
AI_API_KEY=sk-... \
AI_MODEL=gpt-4o-mini \
python3 studio/ai_story_gen.py \
  --topic "Brave Little Cloud" \
  --pages 4 \
  --out packs/story-little-cloud
```

### Optional TTS Audio Narration

By default (`--tts none`), packs omit audio files and LittleStudy OS falls back cleanly to the browser's built-in Web Speech API. If `edge-tts` is installed locally, pass `--tts edge` to synthesize trilingual MP3 narration into `media/audio/`:

```bash
python3 studio/ai_story_gen.py \
  --offline-demo \
  --topic "Little Fox" \
  --tts edge \
  --out packs/story-little-fox
```
