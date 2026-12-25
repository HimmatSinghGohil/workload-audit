# Contributing to Workload Audit

Thank you for helping improve Workload Audit! Contributions that tighten accuracy, security, accessibility, or developer ergonomics are welcome.

## Local Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/HimmatSinghGohil/workload-audit.git
   cd workload-audit
   ```
2. Use Node.js 22+ (`.nvmrc`) and install dependencies:
   ```bash
   bun install --frozen-lockfile # or: npm install
   ```
3. Copy `.env.example` to `.env` and add a local `GEMINI_API_KEY` if testing live AI recommendations.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Before Opening a Pull Request

Run the full verification suite locally:

```bash
npm run verify
```

This runs:
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm run lint:rules` — ESLint security validation for `firestore.rules`
- `npm test` — All unit, rules, CSV safety, and Express API tests
- `npm run build` — Production Vite bundle build

Also confirm no server secret names (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `POLAR_ACCESS_TOKEN`) or `@google/genai` imports are added to `src/`.

## Engineering Conventions

- Keep pure validation, CSV handling, and cost math inside `src/utils/` with matching `*.test.ts` coverage.
- Keep `/` (warm light editorial) and `/app/*` + `/signin` (scoped `.ops-dark` dark navy operations theme) visually separated.
- Keep `firestore.rules` minimal and ESLint-clean; add adversarial test cases to `firestore.rules.test.ts` whenever rules change.
- Never fabricate benchmarks, guaranteed savings claims, testimonials, or mock payment completions.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
