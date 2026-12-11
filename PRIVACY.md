# Privacy & Child Data Policy / 隐私与儿童数据保护宣言

LittleStudy OS is designed from day one to be **COPPA-friendly** and compliant with child privacy expectations worldwide by eliminating third-party data collection entirely.

## Core Guarantees
1. **100% Self-Hosted & Local-First**: All family settings, child profiles, device sessions, and reading telemetry are stored in a local SQLite database owned and controlled exclusively by the family running the instance.
2. **Zero Telemetry to Project Maintainers**: LittleStudy OS never phones home, never embeds analytics SDKs, never loads third-party tracking pixels, and never depends on external CDN fonts/scripts at runtime.
3. **No Public Indexing**: All HTML pages and static routes emit `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`.
4. **Access Isolation**:
   - All content and APIs (except `/login` and `/healthz`) require family authentication via an `HttpOnly; SameSite=Lax` HMAC-signed cookie (`Secure` over HTTPS).
   - Child analytics, profile editing, CSV export, and device management additionally require a separate short-lived **Parent PIN** session.
5. **Optional Cloud Backups**: If a family chooses to enable cloud DB sync (e.g., private Azure Blob Storage over Private Endpoint + Managed Identity), data flows directly between the family's own container and their own private storage account.
6. **Optional AI Content Factory (`studio/`)**: AI tools run offline/on-demand at author time—never automatically streaming child interactions or child photos to external LLM APIs without explicit parent action.
