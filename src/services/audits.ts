import { type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AI_NON_ADVISORY_DISCLAIMER,
  computeWorkloadTotals,
  DEFAULT_ASSUMPTIONS,
  normalizeAssumptions,
  SEASON_OPTIONS,
  type AuditIntakeInput,
  type AuditStatus,
  type DailyWorkloadInput,
  type DataSourceType,
  type NormalizedVerdict,
  type SeasonContext,
  type StoredAudit,
} from '../utils/auditSchema';
import { trackAnalyticsEvent } from './analytics';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  shopName: string;
  plan: 'snapshot_free' | 'audit_750' | 'watch_297';
}

export interface BillingStatus {
  stripeConfigured: boolean;
  webhookConfigured: boolean;
  polarConfigured: boolean;
  paymentsEnabled: boolean;
}

export interface ServerCsvParseResponse {
  days: DailyWorkloadInput[];
  rowsImported: number;
  warnings: string[];
}

const USERS_COLLECTION = 'users';
const AUDITS_COLLECTION = 'audits';
const AUDITS_LIMIT = 50;

function toMillis(raw: unknown): number | null {
  if (raw instanceof Timestamp) return raw.toMillis();
  if (
    raw &&
    typeof raw === 'object' &&
    typeof (raw as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Ensures a user profile document exists under `/users/{uid}`.
 * Explicitly passes `user.displayName ?? null` so Google accounts without a
 * display name always succeed.
 */
export async function ensureUserProfile(user: User): Promise<{
  profile: UserProfile;
  created: boolean;
}> {
  const ref = doc(db, USERS_COLLECTION, user.uid);
  const email = user.email ?? `${user.uid}@users.local`;
  const displayName =
    typeof user.displayName === 'string' && user.displayName.trim().length > 0
      ? user.displayName.trim().slice(0, 120)
      : null;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const profile: UserProfile = {
        uid: user.uid,
        email,
        displayName,
        shopName: '',
        plan: 'snapshot_free',
      };
      await setDoc(ref, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void trackAnalyticsEvent('signup', window.location.pathname, { userId: user.uid });
      return { profile, created: true };
    }

    const data = snap.data();
    return {
      created: false,
      profile: {
        uid: user.uid,
        email: typeof data.email === 'string' ? data.email : email,
        displayName:
          typeof data.displayName === 'string' ? data.displayName : null,
        shopName: typeof data.shopName === 'string' ? data.shopName : '',
        plan:
          data.plan === 'audit_750' || data.plan === 'watch_297'
            ? data.plan
            : 'snapshot_free',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${user.uid}`);
  }
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google to use Workload Audit.');
  }
  const idToken = await currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

/**
 * Validates and parses a manually uploaded CSV file on the Express backend
 * (formula-injection defense, binary check, row/size/range validation).
 */
export async function parseCsvOnServer(csvText: string): Promise<ServerCsvParseResponse> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google to upload a CSV.');
  }

  const headers = await getBearerHeaders();
  const response = await fetch('/api/audits/parse-csv', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ownerUid: currentUser.uid,
      csvText,
    }),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : `CSV validation failed (HTTP ${response.status}). Check your file format.`,
    );
  }

  return {
    days: Array.isArray(payload.days) ? (payload.days as DailyWorkloadInput[]) : [],
    rowsImported: Number(payload.rowsImported ?? 0),
    warnings: Array.isArray(payload.warnings) ? payload.warnings.map(String) : [],
  };
}

/**
 * Calls the secure Express backend to process the 5-day workload intake with
 * Gemini (or return a deterministic INSUFFICIENT_DATA result if <3 weekdays logged).
 */
export async function requestServerVerdict(intake: AuditIntakeInput): Promise<{
  intake: AuditIntakeInput;
  verdict: NormalizedVerdict;
}> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google to generate your analysis.');
  }

  const headers = await getBearerHeaders();
  const response = await fetch('/api/audits/verdict', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...intake,
      ownerUid: currentUser.uid,
    }),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Handle non-JSON upstream responses gracefully
  }

  if (!response.ok) {
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : `Analysis request failed (HTTP ${response.status}). Please retry.`;
    throw new Error(message);
  }

  return {
    intake: payload.intake as AuditIntakeInput,
    verdict: payload.verdict as NormalizedVerdict,
  };
}

/**
 * Saves or updates a five-day assessment draft in Firestore `/audits`.
 */
export async function saveAuditDraft(
  intake: AuditIntakeInput,
  existingAuditId?: string,
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in before saving a draft.');
  }

  const payload = {
    ownerUid: currentUser.uid,
    status: 'draft' as AuditStatus,
    shopName: intake.shopName,
    techCount: intake.techCount,
    targetRole: intake.targetRole,
    loadedAnnualSalary: intake.loadedAnnualSalary,
    softwareStack: intake.softwareStack,
    notes: intake.notes,
    days: intake.days,
    dataSource: intake.dataSource,
    seasonContext: intake.seasonContext,
    assessmentPeriod: intake.assessmentPeriod,
    assumptions: intake.assumptions,
    verdict: null,
    roadmapCompleted: [] as boolean[],
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingAuditId) {
      const ref = doc(db, AUDITS_COLLECTION, existingAuditId);
      await updateDoc(ref, payload);
      return existingAuditId;
    }
    const docRef = await addDoc(collection(db, AUDITS_COLLECTION), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingAuditId ? OperationType.UPDATE : OperationType.CREATE,
      existingAuditId ? `${AUDITS_COLLECTION}/${existingAuditId}` : AUDITS_COLLECTION,
    );
  }
}

/**
 * Persists a completed, server-normalized audit into Firestore `/audits`.
 * If `existingAuditId` is supplied (resumed draft), updates that document in place.
 */
export async function saveCompletedAudit(
  intake: AuditIntakeInput,
  verdict: NormalizedVerdict,
  existingAuditId?: string,
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in before saving an audit.');
  }

  const payload = {
    ownerUid: currentUser.uid,
    status: 'completed' as AuditStatus,
    shopName: intake.shopName,
    techCount: intake.techCount,
    targetRole: intake.targetRole,
    loadedAnnualSalary: intake.loadedAnnualSalary,
    softwareStack: intake.softwareStack,
    notes: intake.notes,
    days: intake.days,
    dataSource: intake.dataSource,
    seasonContext: intake.seasonContext,
    assessmentPeriod: intake.assessmentPeriod,
    assumptions: intake.assumptions,
    verdict,
    roadmapCompleted: verdict.roadmap90Days.map(() => false),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingAuditId) {
      const ref = doc(db, AUDITS_COLLECTION, existingAuditId);
      await updateDoc(ref, payload);
      void trackAnalyticsEvent('hero_feature_used', '/app/new', { userId: currentUser.uid });
      return existingAuditId;
    }
    const docRef = await addDoc(collection(db, AUDITS_COLLECTION), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    void trackAnalyticsEvent('hero_feature_used', '/app/new', { userId: currentUser.uid });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingAuditId ? OperationType.UPDATE : OperationType.CREATE,
      existingAuditId ? `${AUDITS_COLLECTION}/${existingAuditId}` : AUDITS_COLLECTION,
    );
  }
}

function hydrateVerdict(
  raw: unknown,
  loadedAnnualSalary: number,
  days: DailyWorkloadInput[],
): NormalizedVerdict | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const v = raw as Record<string, unknown>;
  const math =
    v.mathComparison && typeof v.mathComparison === 'object' && !Array.isArray(v.mathComparison)
      ? (v.mathComparison as Record<string, unknown>)
      : {};
  const totals = computeWorkloadTotals(days);
  const annualHireCostUsd = Number(math.annualHireCostUsd ?? loadedAnnualSalary);
  const annualAutomationCostUsd = Number(math.annualAutomationCostUsd ?? 0);
  const estimatedCostDifferenceUsd = Number(
    math.estimatedCostDifferenceUsd ??
      math.estimatedNetSavingsUsd ??
      annualHireCostUsd - annualAutomationCostUsd,
  );
  const effectiveHourlyRoleCostUsd = Number(
    math.effectiveHourlyRoleCostUsd ??
      Math.round((annualHireCostUsd / (DEFAULT_ASSUMPTIONS.workWeeksPerYear * 40)) * 100) / 100,
  );

  return {
    decision: (v.decision as NormalizedVerdict['decision']) ?? 'WAIT_AND_GATHER',
    headline: String(v.headline ?? ''),
    totalWeeklyHours: Number(v.totalWeeklyHours ?? totals.totalWeeklyHours),
    totalWeeklyCalls: Number(v.totalWeeklyCalls ?? totals.totalWeeklyCalls),
    automatableHours: Number(v.automatableHours ?? 0),
    remainingHumanHours: Number(v.remainingHumanHours ?? totals.totalWeeklyHours),
    whySummary: String(v.whySummary ?? ''),
    decisionFactors: Array.isArray(v.decisionFactors) ? v.decisionFactors.map(String) : [],
    missingDataGuidance: Array.isArray(v.missingDataGuidance)
      ? v.missingDataGuidance.map(String)
      : [],
    confidenceLevel:
      v.confidenceLevel === 'Low' || v.confidenceLevel === 'Moderate' || v.confidenceLevel === 'Higher'
        ? v.confidenceLevel
        : 'Moderate',
    uncertaintySummary:
      typeof v.uncertaintySummary === 'string' && v.uncertaintySummary.length > 0
        ? v.uncertaintySummary
        : `${totals.loggedDaysCount}/5 weekdays logged. Review seasonal demand before making fixed payroll commitments.`,
    automationPlan: Array.isArray(v.automationPlan)
      ? (v.automationPlan as NormalizedVerdict['automationPlan'])
      : [],
    mathComparison: {
      annualHireCostUsd,
      annualAutomationCostUsd,
      estimatedCostDifferenceUsd,
      effectiveHourlyRoleCostUsd,
      formulaSummary:
        typeof math.formulaSummary === 'string' && math.formulaSummary.length > 0
          ? math.formulaSummary
          : `Estimated annual role cost ($${annualHireCostUsd.toLocaleString('en-US')}/yr) vs. estimated annual workflow/tool spend ($${annualAutomationCostUsd.toLocaleString('en-US')}/yr).`,
      summary: String(math.summary ?? ''),
    },
    roadmap90Days: Array.isArray(v.roadmap90Days)
      ? (v.roadmap90Days as NormalizedVerdict['roadmap90Days'])
      : [],
    aiDisclaimer:
      typeof v.aiDisclaimer === 'string' && v.aiDisclaimer.length > 0
        ? v.aiDisclaimer
        : AI_NON_ADVISORY_DISCLAIMER,
    generatedAtIso: String(v.generatedAtIso ?? ''),
    modelUsed: String(v.modelUsed ?? ''),
  };
}

function mapDocToAudit(id: string, data: Record<string, unknown>): StoredAudit {
  const days = Array.isArray(data.days) ? (data.days as DailyWorkloadInput[]) : [];
  const loadedAnnualSalary = Number(data.loadedAnnualSalary ?? 0);
  const verdict = hydrateVerdict(data.verdict, loadedAnnualSalary, days);
  const status: AuditStatus =
    data.status === 'draft' || data.status === 'completed'
      ? data.status
      : verdict
        ? 'completed'
        : 'draft';
  const dataSource: DataSourceType =
    data.dataSource === 'observed' || data.dataSource === 'csv_import' || data.dataSource === 'estimate'
      ? data.dataSource
      : 'estimate';
  const seasonContext: SeasonContext = SEASON_OPTIONS.includes(data.seasonContext as SeasonContext)
    ? (data.seasonContext as SeasonContext)
    : 'Normal week';

  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    status,
    shopName: String(data.shopName ?? ''),
    techCount: Number(data.techCount ?? 0),
    targetRole: (data.targetRole as StoredAudit['targetRole']) ?? 'Dispatcher',
    loadedAnnualSalary,
    softwareStack: Array.isArray(data.softwareStack) ? data.softwareStack.map(String) : [],
    notes: typeof data.notes === 'string' ? data.notes : '',
    days,
    dataSource,
    seasonContext,
    assessmentPeriod:
      typeof data.assessmentPeriod === 'string' && data.assessmentPeriod.trim().length > 0
        ? data.assessmentPeriod
        : 'Five-weekday sample',
    assumptions: normalizeAssumptions(data.assumptions, loadedAnnualSalary || undefined),
    verdict,
    roadmapCompleted: Array.isArray(data.roadmapCompleted)
      ? data.roadmapCompleted.map(Boolean)
      : verdict?.roadmap90Days.map(() => false) ?? [],
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

/**
 * Subscribes to the signed-in user's saved audits & drafts (bounded, owner-filtered).
 * Sorted newest-first in memory so no composite index is required.
 */
export function subscribeToUserAudits(
  uid: string,
  onUpdate: (audits: StoredAudit[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, AUDITS_COLLECTION),
    where('ownerUid', '==', uid),
    limit(AUDITS_LIMIT),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const audits = snapshot.docs
        .map((docSnap) => mapDocToAudit(docSnap.id, docSnap.data()))
        .sort(
          (a, b) =>
            (b.updatedAtMs ?? b.createdAtMs ?? Date.now()) -
            (a.updatedAtMs ?? a.createdAtMs ?? Date.now()),
        );
      onUpdate(audits);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, AUDITS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function getUserAuditById(auditId: string): Promise<StoredAudit | null> {
  const ref = doc(db, AUDITS_COLLECTION, auditId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return mapDocToAudit(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${AUDITS_COLLECTION}/${auditId}`);
  }
}

export async function updateAuditRoadmapProgress(
  auditId: string,
  roadmapCompleted: boolean[],
): Promise<void> {
  const ref = doc(db, AUDITS_COLLECTION, auditId);
  try {
    await updateDoc(ref, {
      roadmapCompleted: roadmapCompleted.slice(0, 12).map(Boolean),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${AUDITS_COLLECTION}/${auditId}`);
  }
}

export async function deleteUserAudit(auditId: string): Promise<void> {
  const ref = doc(db, AUDITS_COLLECTION, auditId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${AUDITS_COLLECTION}/${auditId}`);
  }
}

export async function fetchBillingStatus(): Promise<BillingStatus> {
  const headers = await getBearerHeaders();
  const response = await fetch('/api/billing/status', {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Could not check payment configuration status (HTTP ${response.status}).`);
  }

  const payload = (await response.json()) as Partial<BillingStatus>;
  return {
    stripeConfigured: Boolean(payload.stripeConfigured),
    webhookConfigured: Boolean(payload.webhookConfigured),
    polarConfigured: Boolean(payload.polarConfigured),
    paymentsEnabled: Boolean(payload.paymentsEnabled),
  };
}

export async function requestCheckoutIntent(tier: string): Promise<{
  status: string;
  message: string;
}> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first.');
  }

  void trackAnalyticsEvent('checkout_clicked', '/app/billing', {
    tier,
    userId: currentUser.uid,
  });

  const headers = await getBearerHeaders();
  const response = await fetch('/api/billing/checkout-intent', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ownerUid: currentUser.uid,
      tier,
    }),
  });

  const payload = (await response.json()) as {
    status?: string;
    message?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error ?? 'Online checkout is not configured on this server.');
  }

  return {
    status: payload.status ?? 'not_configured',
    message:
      payload.message ??
      'Online checkout is not configured on this server. No charge was attempted.',
  };
}
