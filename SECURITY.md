# Security Policy

## Supported Versions

Security fixes are applied to the latest release on `main`:

| Version | Supported |
| --- | --- |
| `1.13.x` (latest `1.x`) | Yes |
| `< 1.13.0` | Upgrade to latest `1.13.x` |

## Security Model

LittleStudy OS is designed as a self-hosted, local-first family learning application:

- No third-party analytics, ad trackers, or mandatory cloud accounts.
- Imported Content Packs are validated against Content Pack Spec v1 with Zip-Slip, symlink, extension allowlist, SVG sanitization, size-cap, and SSRF guards.
- Optional BYO-AI and TTS endpoints validate URLs against SSRF targets and mask stored API keys in API responses.
- Automated secret and content-rule scanning (`gitleaks`) runs in CI on pushes and pull requests.

## Reporting a Vulnerability

If you discover a security vulnerability, privacy issue, or leaked secret:

- **Do not** open a public GitHub Issue with exploit details or sensitive data.
- Use GitHub **Private Vulnerability Reporting** (Security tab -> *Report a vulnerability*) on this repository.
- Include reproduction steps, affected version/component, and potential impact.

We aim to acknowledge reports within 72 hours and coordinate a fix before public disclosure.
