import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessDataSufficiency,
  buildInsufficientDataVerdict,
  buildPlainTextReport,
  buildSafeCsvReport,
  computeWorkloadTotals,
  createEmptyDays,
  createRateLimiter,
  DEFAULT_ASSUMPTIONS,
  neutralizeCsvText,
  normalizeModelVerdict,
  parseWorkloadCsv,
  validateAuditIntake,
  type AuditIntakeInput,
  type StoredAudit,
} from './auditSchema.ts';

function makeValidIntake(): AuditIntakeInput {
  const days = createEmptyDays().map((d) => ({
    ...d,
    inboundCalls: 52,
    callHandlingHours: 2.5,
    dispatchSchedulingHours: 1.5,
    invoiceChasingHours: 1.2,
    estimateFollowUpHours: 0.8,
    afterHoursCallbackHours: 0.6,
  }));

  return {
    shopName: 'Summit Air & Heat',
    techCount: 11,
    targetRole: 'Dispatcher',
    loadedAnnualSalary: 59590,
    softwareStack: ['ServiceTitan', 'QuickBooks Online'],
    notes: 'Phone spikes on Mondays above 90 calls.',
    days,
    dataSource: 'observed',
    seasonContext: 'Peak season (heatwave / cold snap)',
    assessmentPeriod: 'Week of Dec 7, 2026',
    assumptions: { ...DEFAULT_ASSUMPTIONS },
  };
}

test('validateAuditIntake accepts clean 5-day workload input, supports drafts, and rejects malformed inputs', () => {
  const valid = validateAuditIntake(makeValidIntake());
  assert.equal(valid.ok, true);

  // Empty shop name rejected
  assert.equal(validateAuditIntake({ ...makeValidIntake(), shopName: ' ' }).ok, false);

  // Zero hours rejected for final submission, allowed when allowDraft=true
  assert.equal(validateAuditIntake({ ...makeValidIntake(), days: createEmptyDays() }).ok, false);
  assert.equal(
    validateAuditIntake({ ...makeValidIntake(), days: createEmptyDays() }, { allowDraft: true }).ok,
    true,
  );

  // Oversized notes (>2000 chars) rejected
  assert.equal(validateAuditIntake({ ...makeValidIntake(), notes: 'x'.repeat(2005) }).ok, false);

  // Single day exceeding 24 hours rejected
  const badDays = createEmptyDays();
  badDays[0].callHandlingHours = 15;
  badDays[0].dispatchSchedulingHours = 12;
  assert.equal(validateAuditIntake({ ...makeValidIntake(), days: badDays }).ok, false);
});

test('assessDataSufficiency returns INSUFFICIENT_DATA when fewer than 3 weekdays are logged', () => {
  const sparseDays = createEmptyDays();
  sparseDays[0].callHandlingHours = 5;
  sparseDays[0].inboundCalls = 30;
  const intake: AuditIntakeInput = { ...makeValidIntake(), days: sparseDays };

  const suff = assessDataSufficiency(intake.days, intake.dataSource, intake.seasonContext);
  assert.equal(suff.sufficient, false);
  assert.equal(suff.loggedDaysCount, 1);

  const verdict = buildInsufficientDataVerdict(intake);
  assert.equal(verdict.decision, 'INSUFFICIENT_DATA');
  assert.ok(verdict.missingDataGuidance.length > 0);
  assert.equal(verdict.roadmap90Days.length, 0);
});

test('normalizeModelVerdict supports all 6 outcomes, clamps hallucinations, and avoids false savings labels', () => {
  const intake = makeValidIntake();
  const totals = computeWorkloadTotals(intake.days);
  assert.equal(totals.totalWeeklyHours, 33);
  assert.equal(totals.totalWeeklyCalls, 260);
  assert.equal(totals.loggedDaysCount, 5);

  const rawModel = {
    decision: 'OUTSOURCE_TASKS',
    headline: 'Outsource peak overflow calls and turn on ServiceTitan booking first.',
    automatableHours: 999, // inflated — must clamp to totalWeeklyHours
    whySummary: 'Most office pressure is repetitive call intake and invoice chasing.',
    decisionFactors: ['Monday call spikes exceed single-desk capacity.'],
    automationPlan: [
      {
        title: 'Enable ServiceTitan online booking & SMS confirmations',
        tool: 'ServiceTitan',
        monthlyCostUsd: 0,
        hoursRecoveredPerWeek: 11,
        alreadyIncluded: true,
      },
      {
        title: 'Use overflow call handling during heatwaves',
        tool: 'HVAC Call Overflow',
        monthlyCostUsd: 320,
        hoursRecoveredPerWeek: 10.5,
        alreadyIncluded: false,
      },
    ],
    mathComparison: {
      summary: '$59,590/yr estimated role cost vs. $3,840/yr workflow/tool estimate.',
    },
    roadmap90Days: [
      { phase: 'Days 1–30', title: 'Turn on included tools', action: 'Activate SMS reminders.' },
      { phase: 'Days 31–60', title: 'Trial overflow calls', action: 'Route peak overflow.' },
      { phase: 'Days 61–90', title: 'Re-audit capacity', action: 'Measure remaining hours.' },
    ],
  };

  const normalized = normalizeModelVerdict(rawModel, intake, 'gemini-4-hydrogen');
  assert.equal(normalized.decision, 'OUTSOURCE_TASKS');
  assert.equal(normalized.totalWeeklyHours, 33);
  assert.equal(normalized.automatableHours, 33);
  assert.equal(normalized.remainingHumanHours, 0);
  assert.equal(normalized.mathComparison.annualHireCostUsd, 59590);
  assert.equal(normalized.mathComparison.annualAutomationCostUsd, 3840);
  assert.equal(normalized.mathComparison.estimatedCostDifferenceUsd, 55750);
  assert.equal(normalized.confidenceLevel, 'Higher');
  assert.equal(normalized.roadmap90Days.length, 3);
  assert.match(normalized.aiDisclaimer, /not professional HR/i);
});

test('parseWorkloadCsv validates rows, rejects formulas/binary/bad numbers, and neutralizes injection', () => {
  const csv = [
    'day,calls,call_hours,dispatch_hours,invoice_hours,estimate_hours,after_hours',
    '=CMD|calc,74,3,2,1.5,1,0.5',
    'Tue,55,2.5,1.5,1,0.5,0.5',
    'Wed,61,2.5,1.5,1,0.5,0.5',
    'Thu,48,2,1,1,0.5,0',
    'Fri,52,2,1.5,1,1,0.5',
  ].join('\n');

  const parsed = parseWorkloadCsv(csv);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.rowsImported, 5);
    assert.equal(parsed.days[0].dayLabel, "'=CMD|calc");
    assert.equal(parsed.days[0].inboundCalls, 74);
  }

  // Formula inside numeric column rejected
  assert.equal(parseWorkloadCsv('day,calls\nMon,=SUM(1,2)').ok, false);
  // Binary null bytes rejected
  assert.equal(parseWorkloadCsv('day,calls\nMon,10\0bad').ok, false);
  // Negative values rejected
  assert.equal(parseWorkloadCsv('day,calls\nMon,-5').ok, false);
  // Empty and unrecognized columns rejected
  assert.equal(parseWorkloadCsv('').ok, false);
  assert.equal(parseWorkloadCsv('foo,bar\n1,2').ok, false);
  assert.equal(neutralizeCsvText('+1+1'), "'+1+1");
});

test('report builders produce clean plain-text and formula-safe CSV exports', () => {
  const intake = makeValidIntake();
  const verdict = buildInsufficientDataVerdict({ ...intake, days: createEmptyDays() });
  const audit: StoredAudit = {
    id: 'audit_1',
    ownerUid: 'owner_1',
    status: 'completed',
    ...intake,
    shopName: '=SUM(A1:A2) HVAC',
    verdict,
    roadmapCompleted: [],
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };

  const txt = buildPlainTextReport(audit);
  assert.match(txt, /WORKLOAD AUDIT REPORT/);
  assert.match(txt, /DISCLAIMER:/);

  const csvOut = buildSafeCsvReport(audit);
  assert.match(csvOut, /'=SUM\(A1:A2\) HVAC/);
});

test('createRateLimiter enforces sliding window quota and reports retryAfterSeconds', () => {
  const limiter = createRateLimiter(2, 60_000);
  assert.equal(limiter.check('user_1', 1000).allowed, true);
  assert.equal(limiter.check('user_1', 2000).allowed, true);
  const blocked = limiter.check('user_1', 3000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);
  assert.equal(limiter.check('user_2', 3000).allowed, true);
  assert.equal(limiter.check('user_1', 62_000).allowed, true);
});
