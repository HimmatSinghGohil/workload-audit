# Changelog

All notable changes to this project will be documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.2.0] — 2026-12-10

### Added
- **Six Balanced Recommendation Outcomes + `INSUFFICIENT_DATA`**: `HIRE_FULL_TIME`, `HIRE_PART_TIME`, `OUTSOURCE_TASKS`, `IMPROVE_WORKFLOW`, `AUTOMATE_WORKFLOWS`, and `WAIT_AND_GATHER`, plus deterministic short-circuit when `< 3` weekdays or `< 4` hours are logged (legacy `DONT_HIRE` preserved for existing docs).
- **Save & Resume Drafts**: Firestore `/audits/{auditId}` drafts (`status: 'draft' | 'completed'`, nullable `verdict`) with `?draft=<id>` resume flow, 5-day progress bar, and provenance metadata (`dataSource`, `seasonContext`, `assessmentPeriod`).
- **Server-Side CSV Validation & Preview**: Authenticated `POST /api/audits/parse-csv` endpoint validating UTF-8/binary/size/rows/bounds and neutralizing spreadsheet formulas, paired with an in-app preview-and-confirm panel.
- **Editable Cost Assumptions**: Base annual salary, payroll burden multiplier, part-time factor, and paid weeks/year with live derived hourly rate and rough U.S. dispatcher salary reference note.
- **Upgraded Report Screen**: 5×5 workload heatmap, weekly task ledger, explicit separation of Submitted Facts vs. Cost Calculations vs. AI-Generated Interpretation (with non-advisory disclaimer), `.txt` report download, and formula-safe `.csv` ledger export.
- **Scoped Dark-Navy Operations Theme**: `.ops-dark` theme on `/signin` and `/app/*` keeping `/` (light editorial) and `/admin` visually untouched.
- **Billing Status & Hardened Webhooks**: `GET /api/billing/status`, honest **Not configured** disabled checkout state when Stripe/Polar keys are absent, and raw-body HMAC-SHA256 `POST /api/webhooks/stripe` verification with ±300s tolerance and in-memory event-ID deduplication.
- **Repository Polish**: GitHub Actions CI, issue/PR templates, Dependabot, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, and `samples/workload-audit-5-day-template.csv`.

### Security
- Enforced formula-injection neutralization across CSV imports and exports.
- Excluded user email/UID from Gemini prompts.
- Verified zero server secrets or `@google/genai` imports exist in `src/` or `dist/`.

## [0.1.0] — 2026-12-09

### Added
- Public landing page (`/`) with waitlist email capture and sample verdict walkthrough.
- Private Launch HQ (`/admin`) with first-account owner claim (`/settings/launch_hq`), signup table, daily chart, launch verdict thresholds, checklist, and email/post kits.
- Initial authenticated workspace (`/signin`, `/app`, `/app/new`, `/app/audits/:auditId`, `/app/billing`) with Google Sign-In, Firebase Admin `verifyIdToken`, Gemini verdict generation with retry/fallback, and interactive 90-day roadmap checklist.
- Default-deny `firestore.rules` with ESLint security plugin and adversarial unit tests.
