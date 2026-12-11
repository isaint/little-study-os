# Importing Open CC-Licensed Libraries (`studio/importers/`)

To keep the MIT-licensed LittleStudy OS codebase clean and lightweight, third-party open-licensed picture-book collections (such as **Global Storybooks / Storybooks Hong Kong** or **Hambaanglaang**) are **not** committed to this repository.

## Legal & Technical Workflow for Self-Hosters

1. Download or clone the upstream open-licensed collection locally on your own machine.
2. Convert each collection into a folder under `packs/<pack-id>/` following [docs/CONTENT_PACK_SPEC.md](../../docs/CONTENT_PACK_SPEC.md):
   - Set the exact upstream SPDX license in `pack.json` (e.g., `CC-BY-4.0` or `CC-BY-NC-4.0`).
   - Preserve original `author`, `illustrator`, `translator`, and `source_url` in `attribution`.
3. Validate the generated pack:
   ```bash
   python3 packages/pack-spec/validate_pack.py packs/<pack-id>
   ```
4. Mount `packs/` into your Docker container (or click **Reload Packs** via `POST /api/admin/packs/reload` behind Parent PIN) — the new books appear immediately on the shelf.

> Note: `packs/*` (except bundled `packs/starter-*`) is listed in `.gitignore` so locally imported third-party packs are never accidentally pushed to Git.
