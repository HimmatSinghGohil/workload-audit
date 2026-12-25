# Security Policy

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report privately via **GitHub Security Advisories** on this repository:
`https://github.com/HimmatSinghGohil/workload-audit/security/advisories/new`

Include:
- A clear description of the vulnerability and potential impact.
- Steps to reproduce or a minimal proof of concept.
- Affected files, endpoints, or Firestore rules.

You can expect an initial acknowledgment within 3 business days.

## Supported Versions

| Version | Supported |
| --- | --- |
| `main` (current beta) | Yes |

## Built-In Security Controls

- **Secret Isolation**: `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `POLAR_ACCESS_TOKEN` are server-only environment variables; CI scans `src/` and `dist/` to ensure none leak into the client bundle.
- **Tenant Isolation**: API endpoints verify Firebase Bearer ID tokens via `firebase-admin/auth` and enforce caller UID matching (`401`/`403`). `firestore.rules` defaults to deny-all with strict owner-only reads/writes.
- **CSV Formula-Injection Defense**: Server-side CSV parser rejects null bytes, oversized payloads, invalid bounds, and numeric-column formulas, and neutralizes `=`, `+`, `-`, `@`, `\t`, and `\r` prefixes on both import and export.
- **Webhook Integrity**: `POST /api/webhooks/stripe` verifies raw-body HMAC-SHA256 signatures with `crypto.timingSafeEqual`, ±300s timestamp tolerance, and event-ID deduplication.
- **Minimal AI Payload**: User emails and UIDs are never forwarded to the Gemini API.
