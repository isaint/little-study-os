# LittleStudy AI Content Factory (`studio/`)

`studio/` provides optional, pluggable authoring tools for parents and community contributors to build new Content Packs conforming to [Content Pack Spec v1](../docs/CONTENT_PACK_SPEC.md).

## Design Principle: Bring Your Own AI (BYO-AI)

LittleStudy OS never locks families into a single cloud vendor:

| Step | Free / Local Path | Cloud High-Quality Path |
| --- | --- | --- |
| **Illustrations** | Hand-drawn SVG/PNG, child's scanned drawings, or open CC0/CC-BY artwork | OpenAI `gpt-image-1` / Azure AI Foundry / Flux |
| **Narration (TTS)** | Browser Web Speech fallback, `edge-tts` (free), local open-source TTS (Kokoro / Piper), or **parent voice recording** | Azure Speech Neural Voices (with word-boundary karaoke timestamps) / OpenAI TTS |
| **Translation** | Manual family editing or local Ollama | OpenAI / Anthropic / Azure OpenAI |

## Quick Usage

Validate all packs under `packs/`:

```bash
python3 studio/build_pack.py --validate-all
```

Generate a static summary index of installed packs:

```bash
python3 studio/build_pack.py --summary
```
