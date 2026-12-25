# Hero Feature Spec — The Hire-or-Automate Verdict

## Type
`data-processing` — server-side Gemini analysis normalized to a fixed schema before reaching the UI.

## User Story
As an HVAC owner about to post a $50K dispatcher role, I want to enter five days of office hours and my current software stack so I receive a neutral recommendation (`HIRE_FULL_TIME`, `HIRE_PART_TIME`, `OUTSOURCE_TASKS`, `IMPROVE_WORKFLOW`, `AUTOMATE_WORKFLOWS`, `WAIT_AND_GATHER`, or `INSUFFICIENT_DATA` if sparse) with transparent cost assumptions and a 90-day action plan.

## Acceptance Criteria
1. **Intake**: Captures shop name, tech count (1–100), target role (`Dispatcher`, `CSR`, `Office Admin`), editable compensation assumptions, data source, seasonal context, software stack, optional server-validated `.csv` upload (max 512 KB, 500 rows, formula-injection neutralized), and 5 weekdays of task hours plus daily call counts. Supports saving and resuming drafts.
2. **Server Processing**: `POST /api/audits/verdict` verifies the Firebase ID token, checks caller ownership (`uid`), enforces per-user rate limits (8 runs / 10 min), validates all inputs, returns `INSUFFICIENT_DATA` deterministically when `< 3` weekdays or `< 4h` are logged, otherwise calls Gemini (`gemini-4-hydrogen` with `gemini-3.5-flash-lite` fallback) using server-only `GEMINI_API_KEY` (no email/UID forwarded) and normalizes output to a fixed TypeScript schema.
3. **Normalized Schema**: Returns `decision`, `headline`, `totalWeeklyHours`, `totalWeeklyCalls`, `automatableHours`, `remainingHumanHours`, `whySummary`, `decisionFactors`, `missingDataGuidance`, `confidenceLevel`, `uncertaintySummary`, ranked `automationPlan`, `mathComparison` (with explicit formulas and non-guaranteed difference), 3-phase `roadmap90Days`, and `aiDisclaimer`.
4. **Persistence & Recovery**: Saves drafts and completed audits under `/audits/{auditId}` (`ownerUid`). Failed or timed-out AI calls show a styled error and one-click retry without losing form inputs.

## Technical Notes
- Verify Bearer ID tokens on Express via `firebase-admin/auth` `verifyIdToken` (no IAM required).
- Cross-check weekly hours and payroll math deterministically on the server so raw or malformed model output never reaches the UI.
