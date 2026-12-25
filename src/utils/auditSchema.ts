export type TargetRole = 'Dispatcher' | 'CSR' | 'Office Admin';

export type VerdictDecision =
  | 'HIRE_FULL_TIME'
  | 'HIRE_PART_TIME'
  | 'OUTSOURCE_TASKS'
  | 'IMPROVE_WORKFLOW'
  | 'AUTOMATE_WORKFLOWS'
  | 'WAIT_AND_GATHER'
  | 'INSUFFICIENT_DATA'
  | 'DONT_HIRE'; // legacy compatibility for previously saved audits

export type DataSourceType = 'estimate' | 'observed' | 'csv_import';

export type SeasonContext =
  | 'Normal week'
  | 'Peak season (heatwave / cold snap)'
  | 'Shoulder / slow season';

export type AuditStatus = 'draft' | 'completed';

export type ConfidenceLevel = 'Low' | 'Moderate' | 'Higher';

export interface CostAssumptions {
  baseAnnualSalaryUsd: number;
  payrollBurdenMultiplier: number;
  partTimeFactor: number;
  workWeeksPerYear: number;
}

export interface DailyWorkloadInput {
  dayLabel: string;
  inboundCalls: number;
  callHandlingHours: number;
  dispatchSchedulingHours: number;
  invoiceChasingHours: number;
  estimateFollowUpHours: number;
  afterHoursCallbackHours: number;
}

export interface AuditIntakeInput {
  ownerUid?: string;
  shopName: string;
  techCount: number;
  targetRole: TargetRole;
  loadedAnnualSalary: number;
  softwareStack: string[];
  notes: string;
  days: DailyWorkloadInput[];
  dataSource: DataSourceType;
  seasonContext: SeasonContext;
  assessmentPeriod: string;
  assumptions: CostAssumptions;
}

export interface AutomationStep {
  title: string;
  tool: string;
  monthlyCostUsd: number;
  hoursRecoveredPerWeek: number;
  alreadyIncluded: boolean;
}

export interface RoadmapPhase {
  phase: 'Days 1–30' | 'Days 31–60' | 'Days 61–90';
  title: string;
  action: string;
}

export interface NormalizedVerdict {
  decision: VerdictDecision;
  headline: string;
  totalWeeklyHours: number;
  totalWeeklyCalls: number;
  automatableHours: number;
  remainingHumanHours: number;
  whySummary: string;
  decisionFactors: string[];
  missingDataGuidance: string[];
  confidenceLevel: ConfidenceLevel;
  uncertaintySummary: string;
  automationPlan: AutomationStep[];
  mathComparison: {
    annualHireCostUsd: number;
    annualAutomationCostUsd: number;
    estimatedCostDifferenceUsd: number;
    /** @deprecated kept only for backward compatibility with existing saved docs */
    estimatedNetSavingsUsd?: number;
    effectiveHourlyRoleCostUsd: number;
    formulaSummary: string;
    summary: string;
  };
  roadmap90Days: RoadmapPhase[];
  aiDisclaimer: string;
  generatedAtIso: string;
  modelUsed: string;
}

export interface StoredAudit {
  id: string;
  ownerUid: string;
  status: AuditStatus;
  shopName: string;
  techCount: number;
  targetRole: TargetRole;
  loadedAnnualSalary: number;
  softwareStack: string[];
  notes: string;
  days: DailyWorkloadInput[];
  dataSource: DataSourceType;
  seasonContext: SeasonContext;
  assessmentPeriod: string;
  assumptions: CostAssumptions;
  verdict: NormalizedVerdict | null;
  roadmapCompleted: boolean[];
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export const TARGET_ROLES: readonly TargetRole[] = ['Dispatcher', 'CSR', 'Office Admin'];

export const SEASON_OPTIONS: readonly SeasonContext[] = [
  'Normal week',
  'Peak season (heatwave / cold snap)',
  'Shoulder / slow season',
];

export const DATA_SOURCE_LABELS: Record<DataSourceType, string> = {
  estimate: 'Owner / staff estimates',
  observed: 'Observed five-day office log',
  csv_import: 'Imported CSV export (manual upload)',
};

export const SALARY_REFERENCE_NOTE =
  'Research reference: U.S. HVAC dispatcher base pay estimates range roughly $47,480–$53,799/year across sources with differing methodologies. Actual compensation varies widely by location, role scope, benefits, and employer—adjust these assumptions to match your local market.';

export const AI_NON_ADVISORY_DISCLAIMER =
  'Decision-support note: AI-generated interpretation is derived strictly from your submitted numbers and is not professional HR, legal, accounting, or staffing advice. Cost figures are rough estimates based on your stated assumptions—not guaranteed savings or operational outcomes.';

export const DEFAULT_ASSUMPTIONS: CostAssumptions = {
  baseAnnualSalaryUsd: 50_500,
  payrollBurdenMultiplier: 1.18,
  partTimeFactor: 0.5,
  workWeeksPerYear: 52,
};

export const SOFTWARE_OPTIONS: readonly string[] = [
  'ServiceTitan',
  'Housecall Pro',
  'Jobber',
  'FieldEdge',
  'QuickBooks Online',
  'RingCentral / OpenPhone',
  'Answering Service',
  'Spreadsheets / Paper',
];

export const DEFAULT_WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

export const DECISION_META: Record<
  VerdictDecision,
  { badge: string; label: string; tone: 'copper' | 'slate' | 'amber' }
> = {
  HIRE_FULL_TIME: {
    badge: 'HIRE FULL-TIME',
    label: 'Hire a full-time employee',
    tone: 'copper',
  },
  HIRE_PART_TIME: {
    badge: 'ADD PART-TIME',
    label: 'Add part-time support',
    tone: 'copper',
  },
  OUTSOURCE_TASKS: {
    badge: 'OUTSOURCE TASKS',
    label: 'Outsource specific work',
    tone: 'copper',
  },
  IMPROVE_WORKFLOW: {
    badge: 'IMPROVE WORKFLOW',
    label: 'Improve workflow or software configuration',
    tone: 'copper',
  },
  AUTOMATE_WORKFLOWS: {
    badge: 'AUTOMATE WORKFLOWS',
    label: 'Automate appropriate tasks',
    tone: 'copper',
  },
  WAIT_AND_GATHER: {
    badge: 'WAIT & GATHER DATA',
    label: 'Wait and gather more information',
    tone: 'amber',
  },
  INSUFFICIENT_DATA: {
    badge: 'INSUFFICIENT DATA',
    label: 'Insufficient information to recommend',
    tone: 'slate',
  },
  DONT_HIRE: {
    badge: 'IMPROVE / AUTOMATE FIRST',
    label: 'Improve workflow or automate before hiring',
    tone: 'copper',
  },
};

export function createEmptyDays(): DailyWorkloadInput[] {
  return DEFAULT_WEEKDAYS.map((dayLabel) => ({
    dayLabel,
    inboundCalls: 0,
    callHandlingHours: 0,
    dispatchSchedulingHours: 0,
    invoiceChasingHours: 0,
    estimateFollowUpHours: 0,
    afterHoursCallbackHours: 0,
  }));
}

export function computeLoadedAnnualCost(assumptions: CostAssumptions): number {
  return Math.round(assumptions.baseAnnualSalaryUsd * assumptions.payrollBurdenMultiplier);
}

function clampNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function cleanString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

/**
 * Neutralizes CSV/spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR)
 * so untrusted CSV imports or exports cannot execute formulas in Excel/Sheets.
 */
export function neutralizeCsvText(raw: string): string {
  const cleaned = raw.replace(/\0/g, '').trim();
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function escapeCsvCell(value: string | number | boolean): string {
  const str = neutralizeCsvText(String(value));
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function computeDayTotalHours(day: DailyWorkloadInput): number {
  return round1(
    day.callHandlingHours +
      day.dispatchSchedulingHours +
      day.invoiceChasingHours +
      day.estimateFollowUpHours +
      day.afterHoursCallbackHours,
  );
}

export function computeWorkloadTotals(days: DailyWorkloadInput[]): {
  totalWeeklyHours: number;
  totalWeeklyCalls: number;
  loggedDaysCount: number;
  callHandlingHours: number;
  dispatchSchedulingHours: number;
  invoiceChasingHours: number;
  estimateFollowUpHours: number;
  afterHoursCallbackHours: number;
} {
  let totalWeeklyCalls = 0;
  let loggedDaysCount = 0;
  let callHandlingHours = 0;
  let dispatchSchedulingHours = 0;
  let invoiceChasingHours = 0;
  let estimateFollowUpHours = 0;
  let afterHoursCallbackHours = 0;

  for (const d of days) {
    const dayHours = computeDayTotalHours(d);
    if (dayHours > 0 || d.inboundCalls > 0) {
      loggedDaysCount += 1;
    }
    totalWeeklyCalls += d.inboundCalls;
    callHandlingHours += d.callHandlingHours;
    dispatchSchedulingHours += d.dispatchSchedulingHours;
    invoiceChasingHours += d.invoiceChasingHours;
    estimateFollowUpHours += d.estimateFollowUpHours;
    afterHoursCallbackHours += d.afterHoursCallbackHours;
  }

  const totalWeeklyHours = round1(
    callHandlingHours +
      dispatchSchedulingHours +
      invoiceChasingHours +
      estimateFollowUpHours +
      afterHoursCallbackHours,
  );

  return {
    totalWeeklyHours,
    totalWeeklyCalls: Math.round(totalWeeklyCalls),
    loggedDaysCount,
    callHandlingHours: round1(callHandlingHours),
    dispatchSchedulingHours: round1(dispatchSchedulingHours),
    invoiceChasingHours: round1(invoiceChasingHours),
    estimateFollowUpHours: round1(estimateFollowUpHours),
    afterHoursCallbackHours: round1(afterHoursCallbackHours),
  };
}

export function assessDataSufficiency(
  days: DailyWorkloadInput[],
  dataSource: DataSourceType,
  seasonContext: SeasonContext,
): {
  sufficient: boolean;
  loggedDaysCount: number;
  confidenceLevel: ConfidenceLevel;
  missingItems: string[];
  uncertaintySummary: string;
} {
  const totals = computeWorkloadTotals(days);
  const missingItems: string[] = [];

  if (totals.loggedDaysCount < 3) {
    missingItems.push(
      `Only ${totals.loggedDaysCount} of 5 weekdays contain logged workload. Record at least 3 representative weekdays (ideally all 5) before making a staffing commitment.`,
    );
  }
  if (totals.totalWeeklyHours < 4) {
    missingItems.push(
      `Total logged office workload is ${totals.totalWeeklyHours} hours. Log all core administrative tasks (calls, dispatch, invoicing, estimates, callbacks) so capacity pressure is visible.`,
    );
  }
  if (totals.totalWeeklyCalls === 0 && totals.callHandlingHours > 0) {
    missingItems.push(
      'Inbound call counts are 0 even though call-handling hours were entered. Adding approximate daily call volume improves phone/answering cost estimates.',
    );
  }

  const sufficient = totals.loggedDaysCount >= 3 && totals.totalWeeklyHours >= 4;

  let confidenceLevel: ConfidenceLevel = 'Low';
  if (sufficient) {
    if (totals.loggedDaysCount === 5 && dataSource !== 'estimate') {
      confidenceLevel = 'Higher';
    } else if (totals.loggedDaysCount >= 4 || dataSource !== 'estimate') {
      confidenceLevel = 'Moderate';
    } else {
      confidenceLevel = 'Low';
    }
  }

  const seasonNote =
    seasonContext === 'Peak season (heatwave / cold snap)'
      ? 'Captured during peak season—staffing for peak weeks alone can create idle payroll during shoulder months.'
      : seasonContext === 'Shoulder / slow season'
        ? 'Captured during shoulder/slow season—peak summer or winter call surges will likely add pressure beyond these figures.'
        : 'Captured during a normal week—compare against peak summer/winter call volume before finalizing annual payroll.';

  const sourceNote =
    dataSource === 'estimate'
      ? 'Based on owner/staff estimates rather than a timed or exported log.'
      : dataSource === 'csv_import'
        ? 'Based on manually uploaded CSV figures.'
        : 'Based on observed daily office entries.';

  return {
    sufficient,
    loggedDaysCount: totals.loggedDaysCount,
    confidenceLevel,
    missingItems,
    uncertaintySummary: `${sourceNote} ${totals.loggedDaysCount}/5 weekdays logged. ${seasonNote}`,
  };
}

export function normalizeAssumptions(
  raw: unknown,
  fallbackLoadedSalary?: number,
): CostAssumptions {
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const payrollBurdenMultiplier =
    Math.round(clampNumber(obj.payrollBurdenMultiplier, 1.0, 1.5, DEFAULT_ASSUMPTIONS.payrollBurdenMultiplier) * 100) /
    100;
  const fallbackBase =
    typeof fallbackLoadedSalary === 'number' && Number.isFinite(fallbackLoadedSalary)
      ? Math.round(fallbackLoadedSalary / payrollBurdenMultiplier)
      : DEFAULT_ASSUMPTIONS.baseAnnualSalaryUsd;

  return {
    baseAnnualSalaryUsd: Math.round(clampNumber(obj.baseAnnualSalaryUsd, 20_000, 140_000, fallbackBase)),
    payrollBurdenMultiplier,
    partTimeFactor:
      Math.round(clampNumber(obj.partTimeFactor, 0.25, 0.75, DEFAULT_ASSUMPTIONS.partTimeFactor) * 100) /
      100,
    workWeeksPerYear: Math.round(clampNumber(obj.workWeeksPerYear, 48, 52, DEFAULT_ASSUMPTIONS.workWeeksPerYear)),
  };
}

export type ValidationResult =
  | { ok: true; data: AuditIntakeInput }
  | { ok: false; error: string };

export function validateAuditIntake(
  raw: unknown,
  options: { allowDraft?: boolean } = {},
): ValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Audit request body must be a JSON object.' };
  }

  const input = raw as Record<string, unknown>;
  const shopName = cleanString(input.shopName, 120);
  if (shopName.length < 2) {
    return { ok: false, error: 'Enter your shop name (at least 2 characters).' };
  }

  const techCount = Number(input.techCount);
  if (!Number.isFinite(techCount) || techCount < 1 || techCount > 100) {
    return { ok: false, error: 'Technician count must be between 1 and 100.' };
  }

  const targetRole = input.targetRole;
  if (typeof targetRole !== 'string' || !TARGET_ROLES.includes(targetRole as TargetRole)) {
    return { ok: false, error: 'Select a target role: Dispatcher, CSR, or Office Admin.' };
  }

  const assumptions = normalizeAssumptions(
    input.assumptions,
    typeof input.loadedAnnualSalary === 'number' ? input.loadedAnnualSalary : undefined,
  );
  const computedLoaded = computeLoadedAnnualCost(assumptions);
  const loadedAnnualSalary =
    typeof input.loadedAnnualSalary === 'number' && Number.isFinite(input.loadedAnnualSalary)
      ? Math.round(input.loadedAnnualSalary)
      : computedLoaded;

  if (loadedAnnualSalary < 25_000 || loadedAnnualSalary > 180_000) {
    return {
      ok: false,
      error: 'Estimated loaded annual role cost must be between $25,000 and $180,000.',
    };
  }

  if (!Array.isArray(input.softwareStack) || input.softwareStack.length === 0) {
    return { ok: false, error: 'Select at least one tool in your current software stack.' };
  }

  const softwareStack = Array.from(
    new Set(
      input.softwareStack
        .map((item) => cleanString(item, 60))
        .filter((item) => item.length > 0),
    ),
  ).slice(0, 10);

  if (softwareStack.length === 0) {
    return { ok: false, error: 'Select at least one tool in your current software stack.' };
  }

  if (typeof input.notes === 'string' && input.notes.length > 2000) {
    return { ok: false, error: 'Shop notes must be 2,000 characters or fewer.' };
  }
  const notes = cleanString(input.notes ?? '', 2000);

  const rawDataSource = input.dataSource;
  const dataSource: DataSourceType =
    rawDataSource === 'observed' || rawDataSource === 'csv_import' || rawDataSource === 'estimate'
      ? rawDataSource
      : 'estimate';

  const rawSeason = input.seasonContext;
  const seasonContext: SeasonContext = SEASON_OPTIONS.includes(rawSeason as SeasonContext)
    ? (rawSeason as SeasonContext)
    : 'Normal week';

  const assessmentPeriod = cleanString(input.assessmentPeriod, 80) || 'Recent 5-weekday sample';

  if (!Array.isArray(input.days) || input.days.length !== 5) {
    return { ok: false, error: 'Provide workload rows for all 5 weekdays.' };
  }

  const days: DailyWorkloadInput[] = [];
  for (let i = 0; i < 5; i += 1) {
    const rawDay = input.days[i];
    if (!rawDay || typeof rawDay !== 'object' || Array.isArray(rawDay)) {
      return { ok: false, error: `Day ${i + 1} workload entry is invalid.` };
    }
    const d = rawDay as Record<string, unknown>;
    const dayLabel = neutralizeCsvText(cleanString(d.dayLabel, 24) || DEFAULT_WEEKDAYS[i]);
    const inboundCalls = Number(d.inboundCalls ?? 0);
    const callHandlingHours = Number(d.callHandlingHours ?? 0);
    const dispatchSchedulingHours = Number(d.dispatchSchedulingHours ?? 0);
    const invoiceChasingHours = Number(d.invoiceChasingHours ?? 0);
    const estimateFollowUpHours = Number(d.estimateFollowUpHours ?? 0);
    const afterHoursCallbackHours = Number(d.afterHoursCallbackHours ?? 0);

    const fields = [
      callHandlingHours,
      dispatchSchedulingHours,
      invoiceChasingHours,
      estimateFollowUpHours,
      afterHoursCallbackHours,
    ];
    if (
      !Number.isFinite(inboundCalls) ||
      inboundCalls < 0 ||
      inboundCalls > 2000 ||
      fields.some((n) => !Number.isFinite(n) || n < 0 || n > 24)
    ) {
      return {
        ok: false,
        error: `${dayLabel}: enter valid non-negative call counts (0–2000) and task hours (0–24).`,
      };
    }

    const daySum = fields.reduce((acc, n) => acc + n, 0);
    if (daySum > 24) {
      return {
        ok: false,
        error: `${dayLabel}: total logged office hours (${round1(daySum)}h) cannot exceed 24 hours in a single day.`,
      };
    }

    days.push({
      dayLabel,
      inboundCalls: Math.round(inboundCalls),
      callHandlingHours: round1(callHandlingHours),
      dispatchSchedulingHours: round1(dispatchSchedulingHours),
      invoiceChasingHours: round1(invoiceChasingHours),
      estimateFollowUpHours: round1(estimateFollowUpHours),
      afterHoursCallbackHours: round1(afterHoursCallbackHours),
    });
  }

  const totals = computeWorkloadTotals(days);
  if (!options.allowDraft && totals.totalWeeklyHours <= 0) {
    return {
      ok: false,
      error: 'Log at least 1 hour of office workload across the five days (or save as draft to finish later).',
    };
  }

  const ownerUid =
    typeof input.ownerUid === 'string' && input.ownerUid.trim().length > 0
      ? input.ownerUid.trim().slice(0, 128)
      : undefined;

  return {
    ok: true,
    data: {
      ...(ownerUid ? { ownerUid } : {}),
      shopName,
      techCount: Math.round(techCount),
      targetRole: targetRole as TargetRole,
      loadedAnnualSalary,
      softwareStack,
      notes,
      days,
      dataSource,
      seasonContext,
      assessmentPeriod,
      assumptions,
    },
  };
}

/**
 * Deterministic result returned whenever submitted data is too sparse to support
 * a responsible staffing or workflow recommendation.
 */
export function buildInsufficientDataVerdict(intake: AuditIntakeInput): NormalizedVerdict {
  const totals = computeWorkloadTotals(intake.days);
  const sufficiency = assessDataSufficiency(intake.days, intake.dataSource, intake.seasonContext);
  const annualHireCostUsd = Math.round(intake.loadedAnnualSalary);
  const effectiveHourlyRoleCostUsd = Math.round(
    (annualHireCostUsd / (intake.assumptions.workWeeksPerYear * 40)) * 100,
  ) / 100;

  return {
    decision: 'INSUFFICIENT_DATA',
    headline: 'Insufficient workload data — finish logging at least 3 full weekdays before deciding.',
    totalWeeklyHours: totals.totalWeeklyHours,
    totalWeeklyCalls: totals.totalWeeklyCalls,
    automatableHours: 0,
    remainingHumanHours: totals.totalWeeklyHours,
    whySummary: `Only ${totals.loggedDaysCount} weekday(s) and ${totals.totalWeeklyHours} office hours were logged. Rather than guess on a major staffing or software change, gather a fuller 5-day sample first.`,
    decisionFactors: [
      `${totals.loggedDaysCount} of 5 weekdays logged (${totals.totalWeeklyHours} total office hours).`,
      `Data source: ${DATA_SOURCE_LABELS[intake.dataSource]}.`,
      `Seasonal context: ${intake.seasonContext}.`,
    ],
    missingDataGuidance:
      sufficiency.missingItems.length > 0
        ? sufficiency.missingItems
        : ['Log at least 3–5 representative weekdays across calls, dispatch, invoicing, estimates, and after-hours callbacks.'],
    confidenceLevel: 'Low',
    uncertaintySummary: sufficiency.uncertaintySummary,
    automationPlan: [],
    mathComparison: {
      annualHireCostUsd,
      annualAutomationCostUsd: 0,
      estimatedCostDifferenceUsd: 0,
      effectiveHourlyRoleCostUsd,
      formulaSummary: `Loaded role cost = $${intake.assumptions.baseAnnualSalaryUsd.toLocaleString('en-US')} base × ${intake.assumptions.payrollBurdenMultiplier}x burden = $${annualHireCostUsd.toLocaleString('en-US')}/yr (~$${effectiveHourlyRoleCostUsd}/hr across ${intake.assumptions.workWeeksPerYear} wks × 40h).`,
      summary: `Estimated full-time ${intake.targetRole} cost is ~$${annualHireCostUsd.toLocaleString('en-US')}/yr under your assumptions. Complete at least 3 weekdays of workload entries to compare alternative options.`,
    },
    roadmap90Days: [],
    aiDisclaimer: AI_NON_ADVISORY_DISCLAIMER,
    generatedAtIso: new Date().toISOString(),
    modelUsed: 'deterministic-sufficiency-check',
  };
}

const VALID_NEW_DECISIONS: readonly VerdictDecision[] = [
  'HIRE_FULL_TIME',
  'HIRE_PART_TIME',
  'OUTSOURCE_TASKS',
  'IMPROVE_WORKFLOW',
  'AUTOMATE_WORKFLOWS',
  'WAIT_AND_GATHER',
  'INSUFFICIENT_DATA',
];

const ROADMAP_PHASES: readonly RoadmapPhase['phase'][] = [
  'Days 1–30',
  'Days 31–60',
  'Days 61–90',
];

/**
 * Normalizes untrusted AI JSON output against a strict, deterministic schema so
 * malformed fields, fabricated savings claims, or hallucinated math never reach the UI.
 */
export function normalizeModelVerdict(
  rawModel: unknown,
  intake: AuditIntakeInput,
  modelUsed: string,
): NormalizedVerdict {
  const sufficiency = assessDataSufficiency(intake.days, intake.dataSource, intake.seasonContext);
  if (!sufficiency.sufficient) {
    return buildInsufficientDataVerdict(intake);
  }

  const totals = computeWorkloadTotals(intake.days);
  const obj =
    rawModel && typeof rawModel === 'object' && !Array.isArray(rawModel)
      ? (rawModel as Record<string, unknown>)
      : {};

  const rawPlan = Array.isArray(obj.automationPlan) ? obj.automationPlan : [];
  const automationPlan: AutomationStep[] = rawPlan
    .slice(0, 5)
    .map((entry): AutomationStep | null => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
      const e = entry as Record<string, unknown>;
      const title = cleanString(e.title, 140);
      const tool = cleanString(e.tool, 80);
      if (!title || !tool) return null;
      return {
        title,
        tool,
        monthlyCostUsd: Math.round(clampNumber(e.monthlyCostUsd, 0, 5000, 0)),
        hoursRecoveredPerWeek: round1(
          clampNumber(e.hoursRecoveredPerWeek, 0.5, totals.totalWeeklyHours, 2),
        ),
        alreadyIncluded: Boolean(e.alreadyIncluded),
      };
    })
    .filter((item): item is AutomationStep => item !== null);

  if (automationPlan.length === 0) {
    throw new Error('Model response did not include actionable workflow or automation options.');
  }

  const rawSumRecovered = automationPlan.reduce((sum, step) => sum + step.hoursRecoveredPerWeek, 0);
  const automatableHours = round1(
    Math.min(
      totals.totalWeeklyHours,
      clampNumber(obj.automatableHours, 0, totals.totalWeeklyHours, rawSumRecovered),
    ),
  );
  const remainingHumanHours = round1(Math.max(0, totals.totalWeeklyHours - automatableHours));

  let decision: VerdictDecision;
  if (
    typeof obj.decision === 'string' &&
    VALID_NEW_DECISIONS.includes(obj.decision as VerdictDecision)
  ) {
    decision = obj.decision as VerdictDecision;
  } else if (remainingHumanHours >= 30) {
    decision = 'HIRE_FULL_TIME';
  } else if (remainingHumanHours >= 15) {
    decision = 'HIRE_PART_TIME';
  } else if (automationPlan.every((s) => s.alreadyIncluded)) {
    decision = 'IMPROVE_WORKFLOW';
  } else {
    decision = 'AUTOMATE_WORKFLOWS';
  }

  const annualHireCostUsd = Math.round(intake.loadedAnnualSalary);
  const monthlyAutomationSum = automationPlan.reduce((sum, s) => sum + s.monthlyCostUsd, 0);
  const annualAutomationCostUsd = Math.round(monthlyAutomationSum * 12);
  const partTimeAnnualUsd = Math.round(annualHireCostUsd * intake.assumptions.partTimeFactor);
  const effectiveHourlyRoleCostUsd =
    Math.round((annualHireCostUsd / (intake.assumptions.workWeeksPerYear * 40)) * 100) / 100;

  const estimatedAlternativeCostUsd =
    decision === 'HIRE_FULL_TIME'
      ? annualHireCostUsd + annualAutomationCostUsd
      : decision === 'HIRE_PART_TIME'
        ? partTimeAnnualUsd + annualAutomationCostUsd
        : annualAutomationCostUsd;

  const estimatedCostDifferenceUsd = Math.round(annualHireCostUsd - estimatedAlternativeCostUsd);

  const defaultHeadline = `${DECISION_META[decision].label} based on ${totals.totalWeeklyHours}h/wk logged (${remainingHumanHours}h/wk requiring human judgment).`;
  const headline = cleanString(obj.headline, 180) || defaultHeadline;

  const whySummary =
    cleanString(obj.whySummary, 900) ||
    `Across ${totals.loggedDaysCount} logged weekdays (${totals.totalWeeklyHours} office hours and ${totals.totalWeeklyCalls} inbound calls), an estimated ${automatableHours}h/week may be addressed via workflow improvements or automation, leaving ${remainingHumanHours}h/week requiring direct human judgment.`;

  const rawFactors = Array.isArray(obj.decisionFactors) ? obj.decisionFactors : [];
  const decisionFactors = rawFactors
    .slice(0, 5)
    .map((f) => cleanString(f, 180))
    .filter((f) => f.length > 0);
  if (decisionFactors.length === 0) {
    decisionFactors.push(
      `Total logged workload: ${totals.totalWeeklyHours}h/week across ${totals.loggedDaysCount} weekdays.`,
      `Largest time block: Call handling (${totals.callHandlingHours}h) & dispatch (${totals.dispatchSchedulingHours}h).`,
      `Seasonal context: ${intake.seasonContext}.`,
    );
  }

  const rawMissing = Array.isArray(obj.missingDataGuidance) ? obj.missingDataGuidance : [];
  const missingDataGuidance = Array.from(
    new Set([
      ...sufficiency.missingItems,
      ...rawMissing
        .slice(0, 3)
        .map((m) => cleanString(m, 200))
        .filter((m) => m.length > 0),
    ]),
  ).slice(0, 4);

  const formulaSummary = `Loaded role estimate = $${intake.assumptions.baseAnnualSalaryUsd.toLocaleString('en-US')} base × ${intake.assumptions.payrollBurdenMultiplier}x burden = $${annualHireCostUsd.toLocaleString('en-US')}/yr (~$${effectiveHourlyRoleCostUsd}/hr for ${intake.assumptions.workWeeksPerYear} wks × 40h). Alternative software/workflow estimate = $${monthlyAutomationSum.toLocaleString('en-US')}/mo × 12 = $${annualAutomationCostUsd.toLocaleString('en-US')}/yr.`;

  const rawMath =
    obj.mathComparison &&
    typeof obj.mathComparison === 'object' &&
    !Array.isArray(obj.mathComparison)
      ? (obj.mathComparison as Record<string, unknown>)
      : {};

  const mathSummary =
    cleanString(rawMath.summary, 420) ||
    `Estimated full-time ${intake.targetRole} cost ($${annualHireCostUsd.toLocaleString('en-US')}/yr) compared against estimated alternative workflow/tool spend ($${estimatedAlternativeCostUsd.toLocaleString('en-US')}/yr) reflects an estimated annual cost difference of $${Math.abs(estimatedCostDifferenceUsd).toLocaleString('en-US')} under stated assumptions (not guaranteed savings).`;

  const rawRoadmap = Array.isArray(obj.roadmap90Days) ? obj.roadmap90Days : [];
  const roadmap90Days: RoadmapPhase[] = ROADMAP_PHASES.map((phase, idx) => {
    const rawPhase = rawRoadmap[idx];
    const p =
      rawPhase && typeof rawPhase === 'object' && !Array.isArray(rawPhase)
        ? (rawPhase as Record<string, unknown>)
        : {};
    return {
      phase,
      title: cleanString(p.title, 100) || `Phase ${idx + 1} actions`,
      action:
        cleanString(p.action, 360) ||
        'Implement the highest-priority workflow step, track actual weekly office hours for two weeks, and review capacity before adding fixed payroll.',
    };
  });

  return {
    decision,
    headline,
    totalWeeklyHours: totals.totalWeeklyHours,
    totalWeeklyCalls: totals.totalWeeklyCalls,
    automatableHours,
    remainingHumanHours,
    whySummary,
    decisionFactors,
    missingDataGuidance,
    confidenceLevel: sufficiency.confidenceLevel,
    uncertaintySummary: sufficiency.uncertaintySummary,
    automationPlan,
    mathComparison: {
      annualHireCostUsd,
      annualAutomationCostUsd,
      estimatedCostDifferenceUsd,
      effectiveHourlyRoleCostUsd,
      formulaSummary,
      summary: mathSummary,
    },
    roadmap90Days,
    aiDisclaimer: AI_NON_ADVISORY_DISCLAIMER,
    generatedAtIso: new Date().toISOString(),
    modelUsed,
  };
}

export type CsvParseResult =
  | {
      ok: true;
      days: DailyWorkloadInput[];
      rowsImported: number;
      warnings: string[];
    }
  | { ok: false; error: string };

const MAX_CSV_ROWS = 500;
const MAX_CSV_CHARS = 512 * 1024;

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Validates and parses a 5-day CSV export on client or server.
 * Rejects binary/null bytes, oversized files, excessive rows, missing columns,
 * and malformed negative/non-numeric entries while neutralizing CSV formulas.
 */
export function parseWorkloadCsv(csvText: string): CsvParseResult {
  if (typeof csvText !== 'string') {
    return { ok: false, error: 'CSV content must be UTF-8 plain text.' };
  }
  if (csvText.includes('\0')) {
    return {
      ok: false,
      error: 'Binary or non-text file detected. Upload a plain UTF-8 .csv file.',
    };
  }
  if (csvText.length > MAX_CSV_CHARS) {
    return {
      ok: false,
      error: 'CSV text exceeds the 512 KB limit. Export a single 5-day summary.',
    };
  }

  const trimmed = csvText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return { ok: false, error: 'The CSV file is empty.' };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: 'CSV must contain a header row plus at least one weekday data row.',
    };
  }

  if (lines.length - 1 > MAX_CSV_ROWS) {
    return {
      ok: false,
      error: `CSV contains ${lines.length - 1} rows (maximum supported is ${MAX_CSV_ROWS}). Upload a 5-day summary export.`,
    };
  }

  const headers = splitCsvRow(lines[0]).map((h) =>
    h.trim().toLowerCase().replace(/[^a-z0-9_]/g, ''),
  );
  const findCol = (aliases: string[]): number =>
    headers.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));

  const colDay = findCol(['day', 'weekday', 'date']);
  const colCalls = findCol(['calls', 'inboundcalls', 'inbound_calls', 'phone']);
  const colCallHrs = findCol(['call_hours', 'callhours', 'callhandling', 'phones']);
  const colDispatch = findCol(['dispatch_hours', 'dispatchhours', 'dispatch', 'scheduling']);
  const colInvoice = findCol(['invoice_hours', 'invoicehours', 'invoice', 'billing']);
  const colEstimate = findCol(['estimate_hours', 'estimatehours', 'estimate', 'followup', 'quote']);
  const colAfter = findCol(['after_hours', 'afterhours', 'callback', 'evening']);

  const matchedMetricCols = [colCalls, colCallHrs, colDispatch, colInvoice, colEstimate, colAfter].filter(
    (idx) => idx >= 0,
  );
  if (matchedMetricCols.length === 0) {
    return {
      ok: false,
      error:
        'Unrecognized CSV columns. Required headers include at least one workload column such as: day, calls, call_hours, dispatch_hours, invoice_hours, estimate_hours, after_hours.',
    };
  }

  const warnings: string[] = [];
  if (lines.length - 1 > 5) {
    warnings.push(
      `File had ${lines.length - 1} data rows; only the first 5 weekday rows were imported for the five-day audit.`,
    );
  }

  const days = createEmptyDays();
  const dataLines = lines.slice(1, 6);

  for (let i = 0; i < dataLines.length; i += 1) {
    const cells = splitCsvRow(dataLines[i]);
    const rawLabel = colDay >= 0 && cells[colDay] ? cells[colDay].slice(0, 24) : DEFAULT_WEEKDAYS[i];
    const dayLabel = neutralizeCsvText(rawLabel);

    const parseNumericCell = (
      col: number,
      max: number,
      colName: string,
    ): { ok: true; value: number } | { ok: false; error: string } => {
      if (col < 0 || cells[col] === undefined || cells[col] === '') {
        return { ok: true, value: 0 };
      }
      const rawCell = cells[col].trim();
      if (/^[=@]/.test(rawCell)) {
        return {
          ok: false,
          error: `Row ${i + 2} (${colName}): spreadsheet formulas are not allowed. Export values only.`,
        };
      }
      const parsed = Number(rawCell);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > max) {
        return {
          ok: false,
          error: `Row ${i + 2} (${colName}): "${rawCell}" must be a number between 0 and ${max}.`,
        };
      }
      return { ok: true, value: parsed };
    };

    const calls = parseNumericCell(colCalls, 2000, 'calls');
    const callHrs = parseNumericCell(colCallHrs, 24, 'call_hours');
    const dispatchHrs = parseNumericCell(colDispatch, 24, 'dispatch_hours');
    const invoiceHrs = parseNumericCell(colInvoice, 24, 'invoice_hours');
    const estimateHrs = parseNumericCell(colEstimate, 24, 'estimate_hours');
    const afterHrs = parseNumericCell(colAfter, 24, 'after_hours');

    for (const check of [calls, callHrs, dispatchHrs, invoiceHrs, estimateHrs, afterHrs]) {
      if (!check.ok) {
        return { ok: false, error: check.error };
      }
    }

    const rowDay: DailyWorkloadInput = {
      dayLabel,
      inboundCalls: Math.round((calls as { ok: true; value: number }).value),
      callHandlingHours: round1((callHrs as { ok: true; value: number }).value),
      dispatchSchedulingHours: round1((dispatchHrs as { ok: true; value: number }).value),
      invoiceChasingHours: round1((invoiceHrs as { ok: true; value: number }).value),
      estimateFollowUpHours: round1((estimateHrs as { ok: true; value: number }).value),
      afterHoursCallbackHours: round1((afterHrs as { ok: true; value: number }).value),
    };

    const daySum = computeDayTotalHours(rowDay);
    if (daySum > 24) {
      return {
        ok: false,
        error: `Row ${i + 2} (${dayLabel}): total daily office hours (${daySum}h) exceed 24 hours.`,
      };
    }

    days[i] = rowDay;
  }

  return { ok: true, days, rowsImported: dataLines.length, warnings };
}

/**
 * Generates a clean plain-text audit report containing inputs, formulas,
 * findings, recommendation, uncertainty, and disclaimers — zero internal prompts or secrets.
 */
export function buildPlainTextReport(audit: StoredAudit): string {
  const verdict = audit.verdict;
  const totals = computeWorkloadTotals(audit.days);
  const decisionMeta = verdict ? DECISION_META[verdict.decision] : null;

  const dayRows = audit.days
    .map(
      (d) =>
        `  ${d.dayLabel}: ${d.inboundCalls} calls | Calls ${d.callHandlingHours}h | Dispatch ${d.dispatchSchedulingHours}h | Invoices ${d.invoiceChasingHours}h | Estimates ${d.estimateFollowUpHours}h | After-hours ${d.afterHoursCallbackHours}h (Total ${computeDayTotalHours(d)}h)`,
    )
    .join('\n');

  const lines: string[] = [
    `WORKLOAD AUDIT REPORT — ${audit.shopName}`,
    `Assessment Period: ${audit.assessmentPeriod}`,
    `Role Evaluated: ${audit.targetRole} | Technicians: ${audit.techCount}`,
    `Data Source: ${DATA_SOURCE_LABELS[audit.dataSource]} | Season: ${audit.seasonContext}`,
    `Software Stack Reported: ${audit.softwareStack.join(', ')}`,
    '',
    '1. SUBMITTED FIVE-DAY WORKLOAD (USER-PROVIDED FACTS)',
    dayRows,
    `  Weekly Total: ${totals.totalWeeklyHours} office hours across ${totals.totalWeeklyCalls} inbound calls (${totals.loggedDaysCount}/5 weekdays logged)`,
    '',
  ];

  if (!verdict) {
    lines.push('STATUS: DRAFT (No analysis generated yet)');
    return lines.join('\n');
  }

  lines.push(
    '2. RECOMMENDATION (AI-GENERATED INTERPRETATION — NOT HR/LEGAL/ACCOUNTING ADVICE)',
    `  Outcome: ${decisionMeta?.badge ?? verdict.decision} (${decisionMeta?.label ?? verdict.decision})`,
    `  Summary: ${verdict.headline}`,
    `  Confidence: ${verdict.confidenceLevel} — ${verdict.uncertaintySummary}`,
    `  Reasoning: ${verdict.whySummary}`,
    '',
    '3. TRANSPARENT COST CALCULATIONS & ASSUMPTIONS',
    `  ${verdict.mathComparison.formulaSummary}`,
    `  Estimated full-time role cost: $${verdict.mathComparison.annualHireCostUsd.toLocaleString('en-US')}/yr`,
    `  Estimated workflow/tool cost: $${verdict.mathComparison.annualAutomationCostUsd.toLocaleString('en-US')}/yr`,
    `  Estimated annual cost difference (not guaranteed savings): $${Math.abs(verdict.mathComparison.estimatedCostDifferenceUsd).toLocaleString('en-US')}/yr`,
    `  Reference note: ${SALARY_REFERENCE_NOTE}`,
    '',
  );

  if (verdict.automationPlan.length > 0) {
    lines.push('4. WORKFLOW & AUTOMATION OPTIONS');
    verdict.automationPlan.forEach((step, idx) => {
      lines.push(
        `  ${idx + 1}. ${step.title} (${step.tool}) — ${
          step.alreadyIncluded ? '$0/mo (existing plan)' : `~$${step.monthlyCostUsd}/mo`
        }, est. ${step.hoursRecoveredPerWeek}h/wk`,
      );
    });
    lines.push('');
  }

  if (verdict.roadmap90Days.length > 0) {
    lines.push('5. 90-DAY ACTION PLAN (NOT GUARANTEED OUTCOMES)');
    verdict.roadmap90Days.forEach((phase, idx) => {
      const done = audit.roadmapCompleted[idx] ? '[x]' : '[ ]';
      lines.push(`  ${done} ${phase.phase} — ${phase.title}: ${phase.action}`);
    });
    lines.push('');
  }

  if (verdict.missingDataGuidance.length > 0) {
    lines.push('6. DATA GAPS & UNCERTAINTY');
    verdict.missingDataGuidance.forEach((gap) => lines.push(`  - ${gap}`));
    lines.push('');
  }

  lines.push(`DISCLAIMER: ${verdict.aiDisclaimer}`);
  return lines.join('\n');
}

/**
 * Generates a formula-injection-safe CSV export of the five-day task ledger + summary.
 */
export function buildSafeCsvReport(audit: StoredAudit): string {
  const rows: Array<Array<string | number | boolean>> = [
    ['Shop', audit.shopName, 'Assessment Period', audit.assessmentPeriod, 'Data Source', DATA_SOURCE_LABELS[audit.dataSource]],
    ['Role', audit.targetRole, 'Technicians', audit.techCount, 'Season', audit.seasonContext],
    [],
    ['Day', 'Inbound Calls', 'Call Handling (h)', 'Dispatch (h)', 'Invoices (h)', 'Estimates (h)', 'After-Hours (h)', 'Daily Total (h)'],
    ...audit.days.map((d) => [
      d.dayLabel,
      d.inboundCalls,
      d.callHandlingHours,
      d.dispatchSchedulingHours,
      d.invoiceChasingHours,
      d.estimateFollowUpHours,
      d.afterHoursCallbackHours,
      computeDayTotalHours(d),
    ]),
  ];

  if (audit.verdict) {
    rows.push(
      [],
      ['Recommendation', DECISION_META[audit.verdict.decision]?.label ?? audit.verdict.decision],
      ['Confidence', audit.verdict.confidenceLevel],
      ['Estimated Full-Time Role Cost (USD/yr)', audit.verdict.mathComparison.annualHireCostUsd],
      ['Estimated Workflow/Tool Cost (USD/yr)', audit.verdict.mathComparison.annualAutomationCostUsd],
      ['Disclaimer', audit.verdict.aiDisclaimer],
    );
  }

  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\n');
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, nowMs: number = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
      const cutoff = nowMs - windowMs;
      const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

      if (existing.length >= maxRequests) {
        const oldest = existing[0];
        const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
        buckets.set(key, existing);
        return { allowed: false, retryAfterSeconds };
      }

      existing.push(nowMs);
      buckets.set(key, existing);
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
