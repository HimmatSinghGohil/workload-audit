# Workload Audit — PRD

## Vision
Workload Audit gives independent U.S. HVAC owners a flat-price, data-backed verdict on whether to hire a dispatcher/CSR or turn on automation inside the software they already pay for. Five days of real office workload produce a neutral one-page hire-or-automate report with exact payroll math and a 90-day plan.

## Target User
Owner-operators and operations leads at independent U.S. HVAC shops (3–30 techs; sweet spot 5–20) answering calls after hours and weighing a $45K–$76K dispatcher or office-admin hire.

## Problem
Heatwave spikes (60 to 297 calls/day) and 25–35% dispatcher turnover push owners into gut-feel payroll hires without measuring how many hours are repetitive calls, scheduling, and invoice chasing their existing ServiceTitan, Housecall Pro, or Jobber stack—plus $0.08/min AI voice tools—can absorb.

## Hero Feature (`data-processing`)
**The Hire-or-Automate Verdict**: Owner enters shop profile, seasonal context, editable cost assumptions, current software stack, and five days of office workload (manually or via server-validated CSV preview). A server-side AI pipeline short-circuits sparse logs (`INSUFFICIENT_DATA` when `< 3` weekdays or `< 4h`) and otherwise normalizes the response across six balanced outcomes (`HIRE_FULL_TIME`, `HIRE_PART_TIME`, `OUTSOURCE_TASKS`, `IMPROVE_WORKFLOW`, `AUTOMATE_WORKFLOWS`, `WAIT_AND_GATHER`), a costed workflow/automation plan, transparent cost math, and a 90-day action plan.

## MVP Scope
1. **Hire-or-Automate Verdict (Hero)**: Guided 5-day workload & software intake (with drafts and server-validated CSV preview) processed server-side into a strict-schema report with a 5×5 workload heatmap.
2. **Saved Audits Workspace**: Owner-scoped Firestore history to search, filter, resume drafts, export `.txt`/formula-safe `.csv`, print/copy, or delete past audits.
3. **Interactive 90-Day Roadmap**: Persistent per-audit checklist tracking rollout steps (gracefully unavailable when `INSUFFICIENT_DATA`).
4. **Google Auth & Isolation**: Sign in with Google (tolerating null `displayName`) with per-user API and database authorization.
5. **Honest Billing Status & Analytics**: Free access inside `/app`, disabled **Not configured** checkout state until Stripe/Polar keys and live checkout sessions are enabled, raw-body HMAC-SHA256 webhook verification stub, and event tracking (`signup`, `hero_feature_used`, `pricing_viewed`, `checkout_clicked`).

## Success Criteria
- Signed-in owner generates and saves a normalized verdict in <30s.
- Zero cross-user reads/writes across Express API and Firestore; zero client-exposed secrets.
- Persists across sign-out/sign-in with styled loading, empty, and retryable error states.
