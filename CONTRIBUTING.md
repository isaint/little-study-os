# Contributing to LittleStudy OS / 参与贡献指南

Thank you for helping build an open, ad-free, multilingual learning machine for children everywhere!

## Ways to Contribute
1. **Code & Learning Modules**: Frontend PWA interactive modules (Math, Phonics, Science, SEL, Art), accessibility/touch improvements, Android TWA shell, or storage/AI adapters.
2. **Content Packs**: Original `CC0-1.0` or `CC-BY-4.0` multilingual picture books, phonics cards, science discovery decks, or habit cards following [docs/CONTENT_PACK_SPEC.md](docs/CONTENT_PACK_SPEC.md).
3. **Translations & Dialects**: UI strings and story translations—especially underrepresented spoken varieties (Cantonese, Hokkien, Hakka, etc.) alongside global languages.

## Pull Request Checklist
- [ ] All changes uphold [CHILD_SAFE_PLEDGE.md](CHILD_SAFE_PLEDGE.md) and [PRIVACY.md](PRIVACY.md) (no ads, no external trackers, no CDN calls).
- [ ] Any new or modified Content Pack passes `python3 packages/pack-spec/validate_pack.py packs/<pack-id>`.
- [ ] No large binary media dumps (>5 MB) are committed directly to the core repository.
- [ ] No secrets, personal domains, or cloud credentials appear in code or commits.
- [ ] Server Python files pass `python3 -m py_compile server/*.py`.
