# Workload Audit — PRD

## Vision
Workload Audit gives independent U.S. HVAC owners a flat-price, data-backed verdict on whether to hire a dispatcher/CSR or turn on automation inside the software they already pay for. Five days of real office workload produce a neutral one-page hire-or-automate report with exact payroll math and a 90-day plan.

## Target User
Owner-operators and operations leads at independent U.S. HVAC shops (3–30 techs; sweet spot 5–20) answering calls after hours and weighing a $45K–$76K dispatcher or office-admin hire.

## Problem
Heatwave spikes (60 to 297 calls/day) and 25–35% dispatcher turnover push owners into gut-feel payroll hires without measuring how many hours are repetitive calls, scheduling, and invoice chasing their existing ServiceTitan, Housecall Pro, or Jobber stack—plus $0.08/min AI voice tools—can absorb.

## Hero Feature (`data-processing`)
**The Hire-or-Automate Verdict**: Owner enters shop profile, current software stack, and five days of office workload (manually or via CSV). A server-side AI pipeline normalizes the response to a fixed schema returning `DON'T HIRE`, `HIRE PART-TIME`, or `HIRE FULL-TIME`, a costed automation plan, payroll math, and a 90-day roadmap.

## MVP Scope
1. **Hire-or-Automate Verdict (Hero)**: Guided 5-day workload & software intake (with CSV import) processed server-side into a strict-schema verdict report.
2. **Saved Audits Workspace**: Owner-scoped Firestore history to reopen, print/copy, or delete past audits.
3. **Interactive 90-Day Roadmap**: Persistent per-audit checklist tracking turned-on automations and rollout steps.
4. **Google Auth & Isolation**: Sign in with Google (tolerating null `displayName`) with per-user API and database authorization.
5. **Plan Stub & Analytics**: Free access inside `/app`, stubbed paid checkout (`$750` Audit / `$297/mo` Watch), and event tracking (`signup`, `hero_feature_used`, `pricing_viewed`, `checkout_clicked`).

## Success Criteria
- Signed-in owner generates and saves a normalized verdict in <30s.
- Zero cross-user reads/writes across Express API and Firestore; zero client-exposed secrets.
- Persists across sign-out/sign-in with styled loading, empty, and retryable error states.
