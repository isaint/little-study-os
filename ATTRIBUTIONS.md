# Content Licensing & Attributions / 内容许可与署名清单

LittleStudy OS strictly separates **MIT-licensed software** from **educational Content Packs**.

## 1. Bundled Starter Packs (In This Repository)

| Pack ID | Author | License | Notes |
| --- | --- | --- | --- |
| `packs/starter-little-panda` | LittleStudy OS Contributors | `CC0-1.0` | Original 5-page trilingual (`yue`/`zh`/`en`) story and inline SVG illustrations created specifically as an open starter demo. |
| `packs/starter-math-tenframe` | LittleStudy OS Contributors | `CC0-1.0` | Original Montessori Ten-Frame number sense activity specification demo. |

## 2. External CC-Licensed Libraries (Imported Locally by Families, Not Bundled in Git)

Families using `studio/importers/` to import open-licensed third-party books into their own private `packs/` folder must preserve each book's upstream license and attribution metadata inside `pack.json`:

- **Global Storybooks / Storybooks Hong Kong**: Various stories published under `CC-BY-4.0` or `CC-BY-NC-4.0` (originating from African Storybook and Global Storybooks). Always retain original author, illustrator, translator, and source URL credits.
- **Hambaanglaang (冚唪唥粵文讀本)**: Cantonese graded readers published under `CC-BY-4.0`. Always retain original author, illustrator, and narrator credits.

## 3. Adding Your Own Community Pack

Every Content Pack submitted to the community registry **must** declare a valid SPDX license identifier (`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, or `CC-BY-NC-4.0`) and a non-empty `attribution` block in `pack.json`. Run:

```bash
python3 packages/pack-spec/validate_pack.py packs/your-pack
```
