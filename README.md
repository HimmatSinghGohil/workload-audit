<div align="center">

# Workload Audit

**Neutral five-day hire-or-automate decision support for independent U.S. HVAC contractors.**

Before adding a $45K–$76K dispatcher, CSR, or office-admin role to payroll, log one real workweek of office tasks and get a structured comparison across hiring, part-time support, outsourcing, workflow fixes, and automation.

[![CI](https://github.com/HimmatSinghGohil/workload-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/HimmatSinghGohil/workload-audit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-B2531C.svg)](LICENSE)
[![Node.js 22](https://img.shields.io/badge/Node.js-22.x-339933.svg?logo=node.js&logoColor=white)](.nvmrc)
[![React 19](https://img.shields.io/badge/React-19-1C2430.svg?logo=react&logoColor=61DAFB)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6.svg?logo=typescript&logoColor=white)](tsconfig.json)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28.svg?logo=firebase&logoColor=1C2430)](firestore.rules)

[Architecture](docs/ARCHITECTURE.md) · [Deployment Guide](docs/DEPLOYMENT.md) · [Security Policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

</div>

---

## Why This Exists

Independent HVAC shops (roughly **3–30 field technicians**, sweet spot **5–20**) face sharp seasonal swings—from normal shoulder weeks to heatwave call spikes—alongside high dispatcher turnover. When phones back up, owners typically guess between hiring full-time payroll and upgrading software.

**Workload Audit** replaces gut feel with a repeatable five-day intake that:
- Tracks aggregated daily office hours and inbound calls **without employee surveillance or live software access**.
- Evaluates **six neutral outcomes** equally (never biased toward hiring or buying tools).
- Refuses to guess when data is sparse (`INSUFFICIENT_DATA` deterministic guard when fewer than 3 weekdays or 4 hours are logged).
- Separates **user-provided facts**, **transparent cost math**, and **AI-generated interpretation** with clear uncertainty and non-advisory disclaimers.

---

## Key Features

### Public Site (`/`)
- High-contrast light editorial landing page (`#FAFAF7` paper background, copper accent `#B2531C`).
- Sample verdict walkthrough showing the five-day intake-to-report flow.
- Firestore-backed waitlist lead capture with strict email/honeypot/schema validation.

### Authenticated Operations Workspace (`/signin`, `/app/*`)
- Distinct dark-navy operations theme (`.ops-dark`: `#0F1722` canvas, `#162030` surface, `#D96B27` copper accent).
- **Save & Resume Drafts** (`/app/new?draft=<id>`): Log weekdays progressively across the week with a live 5-day progress indicator.
- **Server-Validated CSV Upload**: Manual upload validated by `POST /api/audits/parse-csv` (UTF-8, binary/null-byte rejection, 512 KB / 500-row cap, numeric bounds, and formula-injection neutralization) with an explicit preview-and-confirm step before overwriting entries.
- **Editable Cost Assumptions**: Adjust base annual salary, payroll burden multiplier, part-time factor, and paid weeks/year with live derived hourly and loaded annual estimates. Reference note discloses rough U.S. HVAC dispatcher base pay estimates (`$47,480–$53,799/yr`) vary by location and role.
- **Six Balanced Recommendation Outcomes + Insufficient Data**:
  - `HIRE_FULL_TIME` · `HIRE_PART_TIME` · `OUTSOURCE_TASKS` · `IMPROVE_WORKFLOW` · `AUTOMATE_WORKFLOWS` · `WAIT_AND_GATHER`
  - Deterministic `INSUFFICIENT_DATA` short-circuit (zero wasted AI calls) when `< 3` weekdays or `< 4` total hours are logged.
  - Legacy `DONT_HIRE` records remain readable without migration.
- **Structured Audit Report (`/app/audits/:auditId`)**:
  - **5×5 Workload Heatmap** & weekly task ledger.
  - Transparent formulas, confidence level (`Low` / `Moderate` / `Higher`), and seasonal uncertainty notes.
  - Interactive, persisted 90-day action checklist (graceful unavailable state for `INSUFFICIENT_DATA`).
  - One-click **`.txt` report download**, **formula-safe `.csv` ledger export**, copy-to-clipboard, and print view.
- **Searchable History & Safe Deletion (`/app`)**: Filter by All / Completed / Drafts, search by shop/role/software, and delete with inline confirmation.
- **Honest Billing Status (`/app/billing`)**: Checks `GET /api/billing/status` on the server; disables paid checkout and labels it **Not configured** whenever Stripe/Polar keys are absent.

### Private Launch HQ (`/admin`)
- First-account owner-claimed admin console (`/settings/launch_hq` with immutable `ownerUid`).
- Tracks waitlist signups, daily signup chart, conversion verdict thresholds, launch checklist, welcome email templates, and shareable launch copy.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["React 19 + Vite SPA"]
    PUB["Public Landing (/)"]
    APP["Operations Workspace (/app/*)"]
    ADM["Launch HQ (/admin)"]
  end

  subgraph Server["Express API (server.ts)"]
    AUTH["Firebase Admin verifyIdToken()"]
    CSV["POST /api/audits/parse-csv"]
    VER["POST /api/audits/verdict"]
    BIL["GET /api/billing/status\nPOST /api/billing/checkout-intent"]
    WH["POST /api/webhooks/stripe\n(raw body HMAC-SHA256)"]
  end

  subgraph Cloud["External Services"]
    FS["Cloud Firestore\n(Strict Security Rules)"]
    AI["Gemini API\n(server-only key + retry/fallback)"]
  end

  PUB -->|Create validated lead| FS
  ADM -->|Owner-only read/update| FS
  APP -->|Owner-scoped drafts & reports| FS
  APP -->|Bearer ID Token| AUTH
  AUTH --> CSV
  AUTH --> VER
  AUTH --> BIL
  VER -->|Sufficient data (>=3 days, >=4h)| AI
  VER -->|Sparse data| VER
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed module boundaries, data flow, and Firestore schemas.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons, Motion |
| **Backend** | Node.js 22, Express 4 (`tsx` in dev, native Node TS in prod) |
| **Auth & Database** | Firebase Authentication (Google Sign-In) & Cloud Firestore (Enterprise ruleset) |
| **AI Analysis** | `@google/genai` (server-side only; `gemini-4-hydrogen` with retry + `gemini-3.5-flash-lite` fallback) |
| **Security & Rules** | `@firebase/eslint-plugin-security-rules`, raw-body HMAC-SHA256 webhook verification, CSV formula sanitizer |
| **Testing & CI** | Node built-in test runner (`node:test` via `tsx`), `tsc --noEmit`, ESLint, GitHub Actions |

---

## Quick Start

### Prerequisites
- **Node.js 22+** (see `.nvmrc`)
- **Bun 1.x** (matches committed `bun.lock`) or **npm 10+**
- A Firebase project with **Google Sign-In** and **Cloud Firestore** enabled
- A **Gemini API key** from Google AI Studio (server-side only)

### 1. Clone & install dependencies
```bash
git clone https://github.com/HimmatSinghGohil/workload-audit.git
cd workload-audit
bun install --frozen-lockfile # or: npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```

Edit `.env` (never commit real secrets):

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI verdicts) | Server-side Gemini API key (`POST /api/audits/verdict`) |
| `APP_URL` | Deployment | Public service URL (injected automatically on Cloud Run) |
| `STRIPE_SECRET_KEY` | Optional | Enables Stripe configuration status check |
| `STRIPE_WEBHOOK_SECRET` | Optional | Verifies `Stripe-Signature` HMAC-SHA256 on `POST /api/webhooks/stripe` |
| `POLAR_ACCESS_TOKEN` | Optional | Alternative payment processor configuration flag |

### 3. Run locally
```bash
npm run dev
```
The Express server mounts Vite middleware and listens on **`http://localhost:3000`**.

### 4. Try the sample CSV
A ready-to-import five-day sample export is included at [`samples/workload-audit-5-day-template.csv`](samples/workload-audit-5-day-template.csv).

---

## API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Liveness check (`{ ok: true }`) |
| `GET` | `/api/users/:userId/verify-access` | Bearer Token | Confirms caller UID matches `:userId` (`403` otherwise) |
| `POST` | `/api/audits/parse-csv` | Bearer Token | Validates UTF-8 CSV (max 512 KB, 500 rows), checks numeric bounds, neutralizes formulas |
| `POST` | `/api/audits/verdict` | Bearer Token | Rate-limited (8 / 10 min); returns `INSUFFICIENT_DATA` deterministically or normalized Gemini verdict |
| `GET` | `/api/billing/status` | Bearer Token | Reports `{ stripeConfigured, webhookConfigured, polarConfigured, paymentsEnabled }` |
| `POST` | `/api/billing/checkout-intent` | Bearer Token | Returns `503 not_configured` when unset, or `501` while live checkout sessions are not yet enabled |
| `POST` | `/api/webhooks/stripe` | Raw HMAC-SHA256 | Returns `503` if secret unset, `400` on invalid/expired signature, `200` with idempotent `duplicate` flag |

---

## Scripts & Verification

```bash
npm run dev         # Start Express + Vite dev server on port 3000
npm run lint        # Type-check with TypeScript (tsc --noEmit)
npm run lint:rules  # Validate firestore.rules with Firebase security rules ESLint plugin
npm test            # Run all unit, rules, CSV, and Express API tests (node:test via tsx)
npm run build       # Build production frontend bundle to dist/
npm run verify      # Run lint + lint:rules + test + build in one command
npm start           # Run production server (serves dist/ + /api/*)
```

---

## Repository Structure

```text
workload-audit/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature request forms
│   ├── workflows/ci.yml         # Automated typecheck, rules lint, tests, build & secret scan
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml
├── docs/
│   ├── ARCHITECTURE.md          # System design, collections, data flow & AI guardrails
│   └── DEPLOYMENT.md            # Cloud Run, Firestore rules & webhook deployment guide
├── samples/
│   └── workload-audit-5-day-template.csv
├── src/
│   ├── assets/images/           # Bundled & copied landing page assets
│   ├── components/
│   │   ├── admin/               # Private Launch HQ (/admin)
│   │   ├── app/                 # Authenticated workspace (/signin, /app/*)
│   │   └── *.tsx                # Public landing page sections (/)
│   ├── context/AuthContext.tsx  # Firebase Google Auth state & profile bootstrap
│   ├── data/                    # Marketing copy & Launch HQ kit content
│   ├── services/                # Firestore & Express API client wrappers
│   ├── utils/                   # Shared schemas, CSV sanitizer, math & unit tests
│   ├── App.tsx                  # Client routes
│   ├── firebase.ts              # Firebase Web SDK initialization
│   └── index.css                # Light editorial tokens + scoped .ops-dark theme
├── server.ts                    # Express API, Auth middleware, Gemini pipeline & webhooks
├── server.test.ts               # HTTP integration tests (auth, CSV, sparse data, webhooks)
├── firestore.rules              # Default-deny Firestore security rules
├── firestore.rules.test.ts      # Adversarial rule invariants test suite
├── firebase-blueprint.json      # Firestore collection & schema reference
├── .env.example                 # Environment variable template (no secrets)
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
└── SECURITY.md
```

---

## Security Highlights

- **Zero Client Secrets**: `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `POLAR_ACCESS_TOKEN` are strictly server-side; CI fails if any server key name or `@google/genai` import appears inside `src/` or `dist/`.
- **Strict Tenant Isolation**: Every `/api/*` user route checks `req.authUser.uid` against the target owner (`401`/`403`), and `firestore.rules` enforces default-deny plus owner-only reads/writes.
- **CSV Injection Defense**: Neutralizes `=`, `+`, `-`, `@`, `\t`, and `\r` prefixes on both import preview and exported `.csv` ledgers; rejects null bytes and formula cells in numeric columns.
- **Webhook Integrity**: Raw-body HMAC-SHA256 `Stripe-Signature` verification with 300-second replay tolerance and event-ID deduplication.
- **Privacy by Design**: No keystroke tracking, no spyware, and user email/UID are never sent to the Gemini prompt.

Report vulnerabilities responsibly following [SECURITY.md](SECURITY.md).

---

## Current Status & Roadmap

**Status: Beta-Ready (Free Pilot) — Not Yet Paid-Billing Ready**

- **Working today**: Public landing page, Google Sign-In, private Launch HQ, 5-day draft/resume assessments, server-validated CSV preview, transparent cost assumptions, 6-outcome + `INSUFFICIENT_DATA` analysis, 5×5 workload heatmap, `.txt`/`.csv` exports, and Firestore rule isolation.
- **Not yet enabled**:
  - Live Stripe/Polar Checkout Session creation and Firestore subscription fulfillment.
  - Persistent Firestore storage for Stripe webhook event IDs (currently bounded in-memory `Set` of 1,000 IDs).
  - Live third-party integrations with ServiceTitan, Housecall Pro, Jobber, or QuickBooks (manual CSV import only today).

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment checklists.

---

## License

Licensed under the [MIT License](LICENSE) © 2026 [Himmat Singh Gohil](https://github.com/HimmatSinghGohil).
