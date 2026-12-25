import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createApp } from './server.ts';

async function withServer(
  options: Parameters<typeof createApp>[0],
  fn: (base: string) => Promise<void>,
) {
  const app = createApp(options);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server.once('listening', () => resolve());
    server.once('error', (err) => reject(err));
  });
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    await fn(base);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const mockVerifyToken = async (token: string) => {
  if (token === 'token-user-a') {
    return { uid: 'user-a', email: 'owner-a@shop.com' };
  }
  throw new Error('Invalid token');
};

test('Express API enforces auth (401), cross-user isolation (403), validation (400), and insufficient-data short-circuit', async () => {
  await withServer(
    {
      verifyToken: mockVerifyToken,
      stripeSecretKey: '',
      stripeWebhookSecret: '',
      polarAccessToken: '',
    },
    async (base) => {
      // 1. Unauthenticated requests rejected with 401
      const unauthVerdict = await fetch(`${base}/api/audits/verdict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(unauthVerdict.status, 401);

      const unauthCsv = await fetch(`${base}/api/audits/parse-csv`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText: '' }),
      });
      assert.equal(unauthCsv.status, 401);

      const unauthBillingStatus = await fetch(`${base}/api/billing/status`);
      assert.equal(unauthBillingStatus.status, 401);

      // 2. Cross-user access rejected with 403
      const crossUserRead = await fetch(`${base}/api/users/user-b/verify-access`, {
        headers: { Authorization: 'Bearer token-user-a' },
      });
      assert.equal(crossUserRead.status, 403);

      const crossUserVerdict = await fetch(`${base}/api/audits/verdict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-user-a',
        },
        body: JSON.stringify({ ownerUid: 'user-b', shopName: 'Other HVAC' }),
      });
      assert.equal(crossUserVerdict.status, 403);

      const crossUserCsv = await fetch(`${base}/api/audits/parse-csv`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-user-a',
        },
        body: JSON.stringify({ ownerUid: 'user-b', csvText: 'day,calls\nMon,10' }),
      });
      assert.equal(crossUserCsv.status, 403);

      // 3. Same-user access succeeds
      const ownAccess = await fetch(`${base}/api/users/user-a/verify-access`, {
        headers: { Authorization: 'Bearer token-user-a' },
      });
      assert.equal(ownAccess.status, 200);

      // 4. Invalid intake rejected with 400
      const badPayload = await fetch(`${base}/api/audits/verdict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-user-a',
        },
        body: JSON.stringify({ shopName: '', techCount: 0, days: [] }),
      });
      assert.equal(badPayload.status, 400);

      // 5. Sparse intake (< 3 weekdays logged) deterministically returns INSUFFICIENT_DATA without guessing
      const sparseIntake = {
        ownerUid: 'user-a',
        shopName: 'Sparse Test HVAC',
        techCount: 6,
        targetRole: 'Dispatcher',
        loadedAnnualSalary: 59590,
        softwareStack: ['ServiceTitan'],
        notes: 'Only logged Monday so far.',
        dataSource: 'observed',
        seasonContext: 'Normal week',
        assessmentPeriod: 'May 4–8',
        days: [
          {
            dayLabel: 'Monday',
            inboundCalls: 42,
            callHandlingHours: 2,
            dispatchSchedulingHours: 1.5,
            invoiceChasingHours: 0.5,
            estimateFollowUpHours: 0.5,
            afterHoursCallbackHours: 0.5,
          },
          { dayLabel: 'Tuesday', inboundCalls: 0, callHandlingHours: 0, dispatchSchedulingHours: 0, invoiceChasingHours: 0, estimateFollowUpHours: 0, afterHoursCallbackHours: 0 },
          { dayLabel: 'Wednesday', inboundCalls: 0, callHandlingHours: 0, dispatchSchedulingHours: 0, invoiceChasingHours: 0, estimateFollowUpHours: 0, afterHoursCallbackHours: 0 },
          { dayLabel: 'Thursday', inboundCalls: 0, callHandlingHours: 0, dispatchSchedulingHours: 0, invoiceChasingHours: 0, estimateFollowUpHours: 0, afterHoursCallbackHours: 0 },
          { dayLabel: 'Friday', inboundCalls: 0, callHandlingHours: 0, dispatchSchedulingHours: 0, invoiceChasingHours: 0, estimateFollowUpHours: 0, afterHoursCallbackHours: 0 },
        ],
      };

      const sparseRes = await fetch(`${base}/api/audits/verdict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-user-a',
        },
        body: JSON.stringify(sparseIntake),
      });
      assert.equal(sparseRes.status, 200);
      const sparseBody = (await sparseRes.json()) as {
        verdict: { decision: string; roadmap90Days: unknown[]; confidenceLevel: string };
      };
      assert.equal(sparseBody.verdict.decision, 'INSUFFICIENT_DATA');
      assert.equal(sparseBody.verdict.confidenceLevel, 'Low');
      assert.equal(sparseBody.verdict.roadmap90Days.length, 0);

      // 6. Billing status reports paymentsEnabled: false & checkout-intent returns 503 not_configured
      const statusRes = await fetch(`${base}/api/billing/status`, {
        headers: { Authorization: 'Bearer token-user-a' },
      });
      assert.equal(statusRes.status, 200);
      const statusBody = (await statusRes.json()) as { paymentsEnabled: boolean };
      assert.equal(statusBody.paymentsEnabled, false);

      const billingRes = await fetch(`${base}/api/billing/checkout-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-user-a',
        },
        body: JSON.stringify({ ownerUid: 'user-a', tier: 'Five-Day Workload Audit ($750)' }),
      });
      assert.equal(billingRes.status, 503);
      const billingBody = (await billingRes.json()) as { status: string; configured: boolean };
      assert.equal(billingBody.status, 'not_configured');
      assert.equal(billingBody.configured, false);

      // 7. Unknown /api/* routes return JSON 404 (not SPA HTML)
      const missingApiRes = await fetch(`${base}/api/nonexistent`);
      assert.equal(missingApiRes.status, 404);
      const missingApiBody = (await missingApiRes.json()) as { error: string };
      assert.match(missingApiBody.error, /not found/i);
    },
  );
});

test('POST /api/audits/parse-csv validates valid CSV, neutralizes formulas, and rejects binary/formula cells', async () => {
  await withServer({ verifyToken: mockVerifyToken }, async (base) => {
    const validCsv = [
      'day,calls,call_hours,dispatch_hours,invoice_hours,estimate_hours,after_hours',
      '=CMD,65,3.5,2.0,1.0,1.0,0.5',
      'Tuesday,58,3.0,2.5,0.5,1.0,0.5',
    ].join('\n');

    const okRes = await fetch(`${base}/api/audits/parse-csv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-user-a',
      },
      body: JSON.stringify({ ownerUid: 'user-a', csvText: validCsv }),
    });
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as {
      ok: boolean;
      rowsImported: number;
      days: Array<{ dayLabel: string; inboundCalls: number }>;
    };
    assert.equal(okBody.ok, true);
    assert.equal(okBody.rowsImported, 2);
    assert.equal(okBody.days[0].dayLabel, "'=CMD");
    assert.equal(okBody.days[0].inboundCalls, 65);

    // Reject binary null bytes
    const binaryRes = await fetch(`${base}/api/audits/parse-csv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-user-a',
      },
      body: JSON.stringify({ csvText: 'day,calls\nMon,10\0bad' }),
    });
    assert.equal(binaryRes.status, 400);

    // Reject formula inside numeric cell
    const formulaRes = await fetch(`${base}/api/audits/parse-csv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-user-a',
      },
      body: JSON.stringify({ csvText: 'day,calls\nMon,=SUM(1,2)' }),
    });
    assert.equal(formulaRes.status, 400);
  });
});

test('POST /api/webhooks/stripe enforces 503 unconfigured, 400 invalid/expired signature, 200 valid, and idempotent replay', async () => {
  // Unconfigured secret -> 503
  await withServer({ stripeWebhookSecret: '' }, async (base) => {
    const res = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' }),
    });
    assert.equal(res.status, 503);
  });

  // Configured secret -> signature verification & replay dedupe
  const testSecret = 'whsec_test_unit_verification_secret_12345';
  await withServer({ stripeWebhookSecret: testSecret }, async (base) => {
    const payload = JSON.stringify({ id: 'evt_unique_42', type: 'checkout.session.completed' });

    // Missing signature -> 400
    const missingSig = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    assert.equal(missingSig.status, 400);

    // Invalid signature -> 400
    const badSig = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}`,
      },
      body: payload,
    });
    assert.equal(badSig.status, 400);

    // Expired timestamp -> 400
    const oldTs = Math.floor(Date.now() / 1000) - 600;
    const oldSig = crypto
      .createHmac('sha256', testSecret)
      .update(`${oldTs}.${payload}`)
      .digest('hex');
    const expiredRes = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${oldTs},v1=${oldSig}`,
      },
      body: payload,
    });
    assert.equal(expiredRes.status, 400);

    // Valid signature -> 200 duplicate: false
    const nowTs = Math.floor(Date.now() / 1000);
    const validSig = crypto
      .createHmac('sha256', testSecret)
      .update(`${nowTs}.${payload}`)
      .digest('hex');

    const firstRes = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${nowTs},v1=${validSig}`,
      },
      body: payload,
    });
    assert.equal(firstRes.status, 200);
    const firstBody = (await firstRes.json()) as { received: boolean; duplicate: boolean };
    assert.equal(firstBody.received, true);
    assert.equal(firstBody.duplicate, false);

    // Replay of same event id -> 200 duplicate: true
    const replayRes = await fetch(`${base}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${nowTs},v1=${validSig}`,
      },
      body: payload,
    });
    assert.equal(replayRes.status, 200);
    const replayBody = (await replayRes.json()) as { received: boolean; duplicate: boolean };
    assert.equal(replayBody.received, true);
    assert.equal(replayBody.duplicate, true);
  });
});
