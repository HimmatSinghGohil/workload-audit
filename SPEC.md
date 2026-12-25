# Hero Feature Spec — The Hire-or-Automate Verdict

## Type
`data-processing` — server-side Gemini analysis normalized to a fixed schema before reaching the UI.

## User Story
As an HVAC owner about to post a $50K dispatcher role, I want to enter five days of office hours and my current software stack so I receive a neutral `DON'T HIRE`, `HIRE PART-TIME`, or `HIRE FULL-TIME` verdict with real tool costs and a 90-day roadmap.

## Acceptance Criteria
1. **Intake**: Captures shop name, tech count (1–100), target role (`Dispatcher`, `CSR`, `Office Admin`), loaded annual salary ($25K–$150K), software stack, optional `.csv` upload (max 2 MB), and 5 weekdays of task hours plus daily call counts.
2. **Server Processing**: `POST /api/audits/verdict` verifies the Firebase ID token, checks caller ownership (`uid`), enforces per-user rate limits (8 runs / 10 min), validates all inputs, calls Gemini (`gemini-4-hydrogen`) with server-only `GEMINI_API_KEY`, and normalizes output to a fixed TypeScript schema.
3. **Normalized Schema**: Returns `decision`, `headline`, `totalWeeklyHours`, `automatableHours`, `remainingHumanHours`, `whySummary`, ranked `automationPlan` (2–5 costed items), `mathComparison` (hire vs. automation annual costs & net savings), and 3-phase `roadmap90Days`.
4. **Persistence & Recovery**: Saves completed audits under `/audits/{auditId}` (`ownerUid`). Failed or timed-out AI calls show a styled error and one-click retry without losing form inputs.

## Technical Notes
- Verify Bearer ID tokens on Express via `firebase-admin/auth` `verifyIdToken` (no IAM required).
- Cross-check weekly hours and payroll math deterministically on the server so raw or malformed model output never reaches the UI.
