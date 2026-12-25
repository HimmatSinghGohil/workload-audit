import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import {
  assessDataSufficiency,
  buildInsufficientDataVerdict,
  computeWorkloadTotals,
  createRateLimiter,
  DATA_SOURCE_LABELS,
  normalizeModelVerdict,
  parseWorkloadCsv,
  validateAuditIntake,
} from './src/utils/auditSchema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId: string;
  firestoreDatabaseId?: string;
};

// Initialize Firebase Admin ONLY with projectId so verifyIdToken() works with zero IAM required.
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

const GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const verdictRateLimiter = createRateLimiter(8, 10 * 60 * 1000);
const csvRateLimiter = createRateLimiter(15, 10 * 60 * 1000);
const STRIPE_WEBHOOK_TOLERANCE_SECONDS = 300;
const MAX_PROCESSED_WEBHOOK_EVENTS = 1000;

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string | null;
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isConfiguredSecret(value: string | undefined, placeholderPrefix?: string): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  if (placeholderPrefix && trimmed.startsWith(placeholderPrefix)) return false;
  if (/^(MY_|YOUR_|REPLACE_|sk_test_placeholder|whsec_placeholder)/i.test(trimmed)) {
    return false;
  }
  return true;
}

export function verifyStripeWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): { ok: true } | { ok: false; error: string } {
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return { ok: false, error: 'Missing Stripe-Signature header.' };
  }

  const parts = signatureHeader.split(',').map((part) => part.trim());
  let timestampRaw: string | null = null;
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 't') {
      timestampRaw = val;
    } else if (key === 'v1' && /^[a-f0-9]{64}$/i.test(val)) {
      v1Signatures.push(val.toLowerCase());
    }
  }

  const timestamp = timestampRaw ? Number(timestampRaw) : NaN;
  if (!Number.isInteger(timestamp) || timestamp <= 0 || v1Signatures.length === 0) {
    return { ok: false, error: 'Malformed Stripe-Signature header.' };
  }

  if (Math.abs(nowSeconds - timestamp) > STRIPE_WEBHOOK_TOLERANCE_SECONDS) {
    return { ok: false, error: 'Stripe webhook signature timestamp is outside tolerance.' };
  }

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expectedHex = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  const matched = v1Signatures.some((sig) => {
    const candidateBuf = Buffer.from(sig, 'hex');
    if (candidateBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(candidateBuf, expectedBuf);
  });

  if (!matched) {
    return { ok: false, error: 'Invalid Stripe webhook signature.' };
  }

  return { ok: true };
}

const VERDICT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    decision: {
      type: Type.STRING,
      description:
        'Exactly one of HIRE_FULL_TIME, HIRE_PART_TIME, OUTSOURCE_TASKS, IMPROVE_WORKFLOW, AUTOMATE_WORKFLOWS, or WAIT_AND_GATHER.',
    },
    headline: {
      type: Type.STRING,
      description: 'One concise plain-English recommendation headline (max 160 chars).',
    },
    automatableHours: {
      type: Type.NUMBER,
      description: 'Conservative office hours per week recoverable via workflow improvements or automation.',
    },
    whySummary: {
      type: Type.STRING,
      description:
        'Plain-spoken explanation referencing only the submitted shop hours, call volume, season context, and software stack.',
    },
    decisionFactors: {
      type: Type.ARRAY,
      description: '3 to 5 concrete facts from the submitted workload driving this recommendation.',
      items: { type: Type.STRING },
    },
    missingDataGuidance: {
      type: Type.ARRAY,
      description: '0 to 3 practical data points to collect next to tighten confidence.',
      items: { type: Type.STRING },
    },
    automationPlan: {
      type: Type.ARRAY,
      description: '2 to 5 ranked, concrete workflow, outsourcing, or automation options using existing software first.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          tool: { type: Type.STRING },
          monthlyCostUsd: { type: Type.NUMBER },
          hoursRecoveredPerWeek: { type: Type.NUMBER },
          alreadyIncluded: { type: Type.BOOLEAN },
        },
        required: ['title', 'tool', 'monthlyCostUsd', 'hoursRecoveredPerWeek', 'alreadyIncluded'],
      },
    },
    mathComparison: {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description:
            'One-sentence dollar comparison using the owner-stated assumptions, explicitly framed as estimates (never guaranteed savings).',
        },
      },
      required: ['summary'],
    },
    roadmap90Days: {
      type: Type.ARRAY,
      description: 'Exactly 3 execution phases: Days 1–30, Days 31–60, Days 61–90.',
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          title: { type: Type.STRING },
          action: { type: Type.STRING },
        },
        required: ['phase', 'title', 'action'],
      },
    },
  },
  required: [
    'decision',
    'headline',
    'automatableHours',
    'whySummary',
    'decisionFactors',
    'missingDataGuidance',
    'automationPlan',
    'mathComparison',
    'roadmap90Days',
  ],
};

function buildVerdictPrompt(intake: ReturnType<typeof validateAuditIntake> & { ok: true }): string {
  const d = intake.data;
  const totals = computeWorkloadTotals(d.days);
  const dailyLines = d.days
    .map(
      (day) =>
        `- ${day.dayLabel}: ${day.inboundCalls} calls | call handling ${day.callHandlingHours}h | dispatch/scheduling ${day.dispatchSchedulingHours}h | invoice chasing ${day.invoiceChasingHours}h | estimate follow-ups ${day.estimateFollowUpHours}h | after-hours callbacks ${day.afterHoursCallbackHours}h`,
    )
    .join('\n');

  // Send only necessary operational assessment fields — never user email or UID.
  return [
    `HVAC Shop: ${d.shopName}`,
    `Technicians: ${d.techCount}`,
    `Role Being Considered: ${d.targetRole}`,
    `User-Stated Compensation Assumptions: $${d.assumptions.baseAnnualSalaryUsd.toLocaleString('en-US')}/yr base × ${d.assumptions.payrollBurdenMultiplier}x payroll burden = $${d.loadedAnnualSalary.toLocaleString('en-US')}/yr loaded (${d.assumptions.workWeeksPerYear} wks/yr, part-time factor ${d.assumptions.partTimeFactor}x)`,
    `Assessment Period: ${d.assessmentPeriod}`,
    `Data Source: ${DATA_SOURCE_LABELS[d.dataSource]}`,
    `Seasonal Context: ${d.seasonContext}`,
    `Current Software Stack: ${d.softwareStack.join(', ')}`,
    `Owner Notes: ${d.notes || 'None provided'}`,
    '',
    `5-Day Totals (${totals.loggedDaysCount}/5 weekdays logged): ${totals.totalWeeklyHours} office hours/week across ${totals.totalWeeklyCalls} inbound calls`,
    `- Call handling: ${totals.callHandlingHours}h/wk`,
    `- Dispatch & scheduling: ${totals.dispatchSchedulingHours}h/wk`,
    `- Invoice chasing: ${totals.invoiceChasingHours}h/wk`,
    `- Estimate follow-ups: ${totals.estimateFollowUpHours}h/wk`,
    `- After-hours callbacks: ${totals.afterHoursCallbackHours}h/wk`,
    '',
    'Daily Log:',
    dailyLines,
  ].join('\n');
}

const SYSTEM_INSTRUCTION = `You are a neutral operations analyst helping independent U.S. HVAC contractors (roughly 3-30 technicians) evaluate office-capacity options.
You are strictly vendor-neutral and take zero commissions. All six outcomes are equally valid depending on the submitted data:
- HIRE_FULL_TIME: Sustained human-judgment workload (~30+ hrs/wk remaining after realistic workflow fixes) justifies full-time payroll.
- HIRE_PART_TIME: Remaining human-judgment workload (~15-29 hrs/wk) fits part-time or seasonal office help better than a full-time commitment.
- OUTSOURCE_TASKS: Bottleneck is concentrated in bounded, delegable tasks (e.g., after-hours call answering, bookkeeping/collections) better handled by a specialized service than an internal hire.
- IMPROVE_WORKFLOW: Core pressure comes from under-configured software or manual habits already solvable inside their existing tools ($0/mo).
- AUTOMATE_WORKFLOWS: High repetitive call/follow-up/reminder volume justifies targeted software automation before adding payroll.
- WAIT_AND_GATHER: Seasonal distortion (e.g., peak heatwave/cold snap or slow week), rough estimates, or mixed signals make waiting for another sample the most prudent choice.

Rules:
1. Prioritize workflow improvements already included in their existing software stack at $0/mo before recommending paid add-ons.
2. Never claim guaranteed savings, guaranteed ROI, or fabricated industry benchmarks. Frame every dollar comparison as an estimate based on the owner's stated assumptions.
3. Never provide HR, legal, tax, or accounting advice. Focus strictly on operational capacity and practical next steps.
4. Be plain-spoken, specific to the submitted numbers, and honest about uncertainty (especially seasonal bias or estimate-only inputs).
5. Return strictly valid JSON matching the requested schema.`;

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  prompt: string,
): Promise<{ text: string; modelUsed: string }> {
  const attempts: Array<{ model: string; useThinking: boolean; delayBeforeMs: number }> = [
    { model: GEMINI_MODEL, useThinking: true, delayBeforeMs: 0 },
    { model: GEMINI_MODEL, useThinking: true, delayBeforeMs: 1200 },
    { model: FALLBACK_GEMINI_MODEL, useThinking: false, delayBeforeMs: 500 },
  ];

  let lastError: unknown;
  for (const step of attempts) {
    if (step.delayBeforeMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, step.delayBeforeMs));
    }
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: step.model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: VERDICT_RESPONSE_SCHEMA,
            ...(step.useThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } }
              : {}),
          },
        }),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('AI analysis timed out after 30 seconds.')), 30_000);
        }),
      ]);

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Model returned an empty response.');
      }
      return { text, modelUsed: step.model };
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      if (/400|401|403|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        break;
      }
    }
  }
  throw lastError;
}

export interface CreateAppOptions {
  verifyToken?: (token: string) => Promise<{ uid: string; email: string | null }>;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  polarAccessToken?: string;
}

export function createApp(options: CreateAppOptions = {}) {
  const verifyToken =
    options.verifyToken ??
    (async (token: string) => {
      const decoded = await adminAuth.verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email : null,
      };
    });

  const getBillingConfig = () => {
    const stripeKey = options.stripeSecretKey ?? process.env.STRIPE_SECRET_KEY;
    const webhookSecret = options.stripeWebhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET;
    const polarToken = options.polarAccessToken ?? process.env.POLAR_ACCESS_TOKEN;

    const stripeConfigured = isConfiguredSecret(stripeKey);
    const webhookConfigured = isConfiguredSecret(webhookSecret);
    const polarConfigured = isConfiguredSecret(polarToken);
    const paymentsEnabled = (stripeConfigured && webhookConfigured) || polarConfigured;

    return {
      stripeConfigured,
      webhookConfigured,
      polarConfigured,
      paymentsEnabled,
      webhookSecret: webhookConfigured ? webhookSecret!.trim() : null,
    };
  };

  const processedWebhookEvents = new Set<string>();

  const authMiddleware = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const authHeader = req.header('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);
    if (!match || !match[1]) {
      res.status(401).json({
        error: 'Authentication required. Please sign in with Google to use Workload Audit.',
      });
      return;
    }

    try {
      req.authUser = await verifyToken(match[1].trim());
      next();
    } catch {
      res.status(401).json({
        error: 'Your session expired or is invalid. Please sign in again.',
      });
    }
  };

  const app = express();
  app.disable('x-powered-by');

  // Mount Stripe webhook BEFORE express.json so raw body bytes are preserved for HMAC verification.
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json', limit: '64kb' }),
    (req: Request, res: Response) => {
      const billing = getBillingConfig();
      if (!billing.webhookSecret) {
        res.status(503).json({
          error: 'Stripe webhook secret is not configured on this server.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Raw JSON webhook payload is required.' });
        return;
      }

      const verification = verifyStripeWebhookSignature(
        req.body,
        req.header('stripe-signature'),
        billing.webhookSecret,
      );
      if (!verification.ok) {
        res.status(400).json({ error: verification.error });
        return;
      }

      let event: Record<string, unknown>;
      try {
        const parsed = JSON.parse(req.body.toString('utf8')) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          res.status(400).json({ error: 'Webhook payload must be a JSON object.' });
          return;
        }
        event = parsed as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: 'Malformed webhook JSON payload.' });
        return;
      }

      const eventId = typeof event.id === 'string' ? event.id.trim() : '';
      const eventType = typeof event.type === 'string' ? event.type.trim() : '';
      if (!eventId || !eventType) {
        res.status(400).json({ error: 'Webhook event must include string id and type.' });
        return;
      }

      if (processedWebhookEvents.has(eventId)) {
        res.status(200).json({ received: true, duplicate: true, eventId });
        return;
      }

      if (processedWebhookEvents.size >= MAX_PROCESSED_WEBHOOK_EVENTS) {
        const oldest = processedWebhookEvents.values().next().value;
        if (oldest) processedWebhookEvents.delete(oldest);
      }
      processedWebhookEvents.add(eventId);

      res.status(200).json({ received: true, duplicate: false, eventId, eventType });
    },
  );

  // Allow CSV uploads up to 512 KB (plus JSON wrapper) on the dedicated parse route only.
  app.post(
    '/api/audits/parse-csv',
    express.json({ limit: '576kb' }),
    authMiddleware,
    (req: AuthenticatedRequest, res: Response) => {
      const callerUid = req.authUser!.uid;
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};

      if (
        typeof body.ownerUid === 'string' &&
        body.ownerUid.trim().length > 0 &&
        body.ownerUid.trim() !== callerUid
      ) {
        res.status(403).json({
          error: 'Forbidden: you can only upload CSV data under your own account.',
        });
        return;
      }

      const rateCheck = csvRateLimiter.check(callerUid);
      if (!rateCheck.allowed) {
        res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
        res.status(429).json({
          error: `Too many CSV uploads. Please wait ${rateCheck.retryAfterSeconds} seconds and retry.`,
        });
        return;
      }

      if (typeof body.csvText !== 'string') {
        res.status(400).json({ error: 'Request must include a UTF-8 csvText string.' });
        return;
      }

      const parsed = parseWorkloadCsv(body.csvText);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }

      res.json({
        ok: true,
        days: parsed.days,
        rowsImported: parsed.rowsImported,
        warnings: parsed.warnings,
      });
    },
  );

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/users/:userId/verify-access', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    if (req.params.userId !== req.authUser?.uid) {
      res.status(403).json({
        error: 'Forbidden: you can only access your own Workload Audit data.',
      });
      return;
    }
    res.json({ ok: true, uid: req.authUser.uid });
  });

  app.post('/api/audits/verdict', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
    const callerUid = req.authUser!.uid;

    if (
      req.body &&
      typeof req.body === 'object' &&
      typeof req.body.ownerUid === 'string' &&
      req.body.ownerUid.trim().length > 0 &&
      req.body.ownerUid.trim() !== callerUid
    ) {
      res.status(403).json({
        error: 'Forbidden: you can only run audits under your own account.',
      });
      return;
    }

    const rateCheck = verdictRateLimiter.check(callerUid);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      res.status(429).json({
        error: `Rate limit reached. Please wait ${rateCheck.retryAfterSeconds} seconds before running another analysis.`,
      });
      return;
    }

    const validated = validateAuditIntake(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    // Do not force an AI recommendation when submitted data is too sparse.
    const sufficiency = assessDataSufficiency(
      validated.data.days,
      validated.data.dataSource,
      validated.data.seasonContext,
    );
    if (!sufficiency.sufficient) {
      res.json({
        ok: true,
        ownerUid: callerUid,
        intake: validated.data,
        verdict: buildInsufficientDataVerdict(validated.data),
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Analysis engine is not configured with a GEMINI_API_KEY on the server. Add GEMINI_API_KEY in Settings > Secrets and retry.',
      });
      return;
    }

    try {
      const prompt = buildVerdictPrompt(validated);
      const { text: rawText, modelUsed } = await callGeminiWithRetry(ai, prompt);
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'The analysis model returned malformed output. Your numbers are preserved—please retry.',
        });
        return;
      }

      const verdict = normalizeModelVerdict(parsed, validated.data, modelUsed);
      res.json({
        ok: true,
        ownerUid: callerUid,
        intake: validated.data,
        verdict,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Analysis generation failed.';
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error: 'AI quota temporarily reached. Please wait a minute and click Retry.',
        });
        return;
      }
      if (/API_KEY_INVALID|PERMISSION_DENIED|403/i.test(message)) {
        res.status(502).json({
          error: 'Server Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/503|UNAVAILABLE|high demand/i.test(message)) {
        res.status(503).json({
          error:
            'The AI service is temporarily experiencing high demand. Your five-day inputs are preserved—wait a few seconds and click Retry.',
        });
        return;
      }
      res.status(502).json({
        error:
          'Could not generate your workload analysis right now. Your five-day inputs are preserved—click Retry to try again.',
      });
    }
  });

  app.get('/api/billing/status', authMiddleware, (_req: AuthenticatedRequest, res: Response) => {
    const billing = getBillingConfig();
    res.json({
      ok: true,
      stripeConfigured: billing.stripeConfigured,
      webhookConfigured: billing.webhookConfigured,
      polarConfigured: billing.polarConfigured,
      paymentsEnabled: billing.paymentsEnabled,
    });
  });

  app.post('/api/billing/checkout-intent', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const callerUid = req.authUser!.uid;
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

    if (typeof body.ownerUid === 'string' && body.ownerUid.trim() !== callerUid) {
      res.status(403).json({
        error: 'Forbidden: cannot request checkout for another user.',
      });
      return;
    }

    const tier = typeof body.tier === 'string' ? body.tier.trim() : '';
    const allowedPaidTiers = ['Five-Day Workload Audit ($750)', 'Workload Watch ($297/mo)'];
    if (!allowedPaidTiers.includes(tier)) {
      res.status(400).json({ error: 'Select a valid paid plan tier.' });
      return;
    }

    const billing = getBillingConfig();
    if (!billing.paymentsEnabled) {
      res.status(503).json({
        ok: false,
        configured: false,
        status: 'not_configured',
        tier,
        error:
          'Online payment processing is not configured on this server (missing Stripe/Polar credentials). No charge was attempted.',
      });
      return;
    }

    res.status(501).json({
      ok: false,
      configured: true,
      status: 'checkout_session_not_implemented',
      tier,
      error:
        'Payment credentials are detected, but live checkout session creation is not enabled in this MVP build. No charge was attempted.',
    });
  });

  // Ensure unknown /api/* paths return JSON 404 instead of SPA index.html
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Catch malformed JSON or oversized payload errors cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'status' in err) {
      const status = Number((err as { status?: number }).status) || 400;
      if (status === 413) {
        res.status(413).json({ error: 'Request payload exceeds the allowed size limit.' });
        return;
      }
      if (status === 400) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Workload Audit server listening on http://0.0.0.0:${port}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  void startServer();
}
