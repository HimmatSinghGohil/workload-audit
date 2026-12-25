# Architecture

Workload Audit is a full-stack TypeScript application combining a React 19 single-page app with an Express backend (`server.ts`), Firebase Authentication, Cloud Firestore, and server-side Gemini analysis.

## High-Level Boundaries

| Layer | Responsibility | Key Files |
| --- | --- | --- |
| **Public Landing (`/`)** | Value proposition, sample verdict walkthrough, waitlist lead capture | `src/components/*Section.tsx`, `src/services/leads.ts`, `src/utils/leadValidation.ts` |
| **Authenticated Workspace (`/signin`, `/app/*`)** | Five-day workload drafts, CSV preview, cost assumptions, heatmap report, exports, billing status | `src/components/app/*.tsx`, `src/services/audits.ts`, `src/utils/auditSchema.ts` |
| **Launch HQ (`/admin`)** | First-account owner-claimed lead dashboard, conversion metrics, checklist, templates | `src/components/admin/*.tsx`, `src/services/hq.ts`, `src/utils/hqMetrics.ts` |
| **Express API (`server.ts`)** | Token verification, rate limiting, CSV parsing, deterministic sufficiency checks, Gemini orchestration, webhook verification | `server.ts`, `server.test.ts` |
| **Persistence (`firestore.rules`)** | Default-deny tenant isolation, schema checks, immutable ownership fields | `firestore.rules`, `firebase-blueprint.json`, `firestore.rules.test.ts` |

## Styling Architecture

Two intentionally distinct themes coexist via CSS custom properties in `src/index.css`:

- **Default Root (Light Editorial)**: Used on `/` and `/admin` (`#FAFAF7` background, `#FFFFFF` surface, `#1C2430` ink, `#B2531C` copper accent).
- **Scoped `.ops-dark` (Dark Navy Operations)**: Applied exclusively to `/signin` and `/app/*` (`#0F1722` background, `#162030` surface, `#263449` border, `#F3F5F8` text, `#D96B27` copper accent).

## Server-Side Analysis Pipeline (`POST /api/audits/verdict`)

1. **Authentication & Ownership**: Verifies Firebase ID token via `firebase-admin/auth` (`verifyIdToken`) initialized strictly with `projectId`. Rejects cross-user `ownerUid` payloads with `403`.
2. **Rate Limiting**: Sliding-window limiter (`8` requests per `10 min` per UID).
3. **Validation**: `validateAuditIntake` enforces field bounds, non-negative daily hours (`<= 24h/day`), valid target role, software stack, and cost assumptions.
4. **Deterministic Sufficiency Gate**: `assessDataSufficiency` runs **before** calling Gemini. If `< 3` weekdays or `< 4` total hours are logged, the server immediately returns `INSUFFICIENT_DATA` with guidance and zero AI token cost.
5. **Gemini Call (PII-Minimal)**: Sends only operational shop metrics (`shopName`, `techCount`, `targetRole`, assumptions, software stack, daily totals, notes) — never user email or UID. Retries transient failures on `gemini-4-hydrogen` and falls back to `gemini-3.5-flash-lite`.
6. **Deterministic Normalization**: `normalizeModelVerdict` validates schema enums, clamps recovered hours to logged hours, recomputes annual payroll and alternative costs from user assumptions, attaches `ConfidenceLevel` + seasonal uncertainty + non-advisory disclaimer, and returns clean JSON.

## CSV Safety Pipeline (`POST /api/audits/parse-csv`)

- Dedicated `576kb` JSON body limit (raw CSV text capped at `512 KB`, max `500` data rows).
- Rejects non-UTF-8 strings, binary null bytes (`\0`), missing recognized workload headers, formula cells (`=`, `@`) in numeric columns, negative numbers, and `> 24h/day` totals.
- Neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) with a leading single quote on both imported labels and exported `.csv` ledgers.
- Never logs raw CSV rows to server stdout.
- UI shows a **Preview & Confirm** table before overwriting user-entered rows.

## Firestore Collections

| Collection | Access Model | Notes |
| --- | --- | --- |
| `/leads/{leadId}` | Anonymous `create` (strict schema + `request.time`); owner-only `get`/`list`; no `update`/`delete` | Powers landing page waitlist & Launch HQ |
| `/settings/launch_hq` | First verified Google account `create`; immutable `ownerUid`/`ownerEmail`/`claimedAt`; owner-only `get`/`update` | Stores Launch HQ URL, visitor count, and checklist |
| `/users/{userId}` | Owner-only `get`/`create`/`update` (tolerates `displayName: null`) | User profile & plan metadata |
| `/audits/{auditId}` | Owner-only `get`/`list`/`create`/`update`/`delete`; immutable `ownerUid`/`createdAt` | Supports `status: 'draft' | 'completed'` and `verdict: null | map` |
| `/analytics_events/{eventId}` | Strict allowlisted `create` (`signup`, `hero_feature_used`, `pricing_viewed`, `checkout_clicked`) | Minimal product usage telemetry |

Client queries for `/audits` filter by `where('ownerUid', '==', uid)` + `limit(50)` and sort newest-first in memory so no composite Firestore index is required.

## Webhook Architecture (`POST /api/webhooks/stripe`)

- Mounted with `express.raw({ type: 'application/json', limit: '64kb' })` **before** `app.use(express.json())` so exact raw bytes are preserved for HMAC-SHA256 verification.
- Returns `503` if `STRIPE_WEBHOOK_SECRET` is unset or a placeholder.
- Parses `Stripe-Signature` (`t=...,v1=...`), enforces `±300s` timestamp tolerance, and compares digests using `crypto.timingSafeEqual`.
- Deduplicates processed event IDs (currently an in-memory bounded `Set` of 1,000 IDs; replace with a Firestore transaction/collection before enabling live multi-instance paid billing).
