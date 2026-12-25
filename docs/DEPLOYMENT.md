# Deployment Guide

## Prerequisites

1. Node.js **22+** (matching `.nvmrc`).
2. A Firebase project with **Google Sign-In** enabled under Authentication → Sign-in method.
3. Cloud Firestore provisioned (database ID configured in `firebase-applet-config.json`).
4. A Gemini API key from Google AI Studio.

## Environment Variables

Configure these in your hosting environment (Cloud Run, Docker, or Node host). Never commit `.env` files.

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side key for `POST /api/audits/verdict`. |
| `APP_URL` | Yes (prod) | Public URL of the deployed app. |
| `PORT` | Optional | Defaults to `3000`. |
| `NODE_ENV` | Yes (prod) | Set to `production` so Express serves static `dist/` assets instead of Vite dev middleware. |
| `STRIPE_SECRET_KEY` | Optional | Leave empty until live Stripe Checkout Session creation is implemented. |
| `STRIPE_WEBHOOK_SECRET` | Optional | Enables HMAC-SHA256 signature verification on `POST /api/webhooks/stripe`. |
| `POLAR_ACCESS_TOKEN` | Optional | Leave empty until live Polar checkout integration is implemented. |

## Build & Start

```bash
bun install --frozen-lockfile # or: npm install
npm run verify      # tsc --noEmit, eslint firestore.rules, node:test suite, vite build
NODE_ENV=production npm start
```

`npm start` executes `node server.ts` directly (Node.js 22 native TypeScript support), serving:
- `/api/*` Express endpoints
- Static assets from `dist/` (including `dist/src/assets/images/*` copied by Vite)
- SPA fallback to `dist/index.html`

## Firebase Rules Deployment

Lint locally before deploying:
```bash
npm run lint:rules
```

Deploy `firestore.rules` to your Firebase project:
```bash
firebase deploy --only firestore:rules
```

After deploying, verify:
1. Anonymous visitors can submit valid leads on `/` but cannot read `/leads`.
2. Sign in once at `/admin` with your founder Google account to claim `/settings/launch_hq`.
3. Sign in at `/signin` with a standard account, save a draft on `/app/new`, upload [`samples/workload-audit-5-day-template.csv`](../samples/workload-audit-5-day-template.csv), generate a report, and verify `.txt` and `.csv` downloads.

## Enabling Paid Billing (Future Checklist)

Before switching away from free beta:
1. Provision `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in Secrets.
2. Implement Checkout Session creation in `POST /api/billing/checkout-intent`.
3. Replace the in-memory `processedWebhookEvents` `Set` in `server.ts` with a persistent Firestore collection (`processed_webhook_events/{eventId}`) so idempotency survives restarts and horizontal scaling.
4. Implement transactional plan updates on verified `checkout.session.completed` and subscription lifecycle events.
5. Test end-to-end with Stripe test-mode cards and Stripe CLI webhook forwarding (`stripe listen --forward-to localhost:3000/api/webhooks/stripe`).
