import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Info,
  Printer,
  Trash2,
} from 'lucide-react';
import {
  deleteUserAudit,
  getUserAuditById,
  updateAuditRoadmapProgress,
} from '../../services/audits';
import {
  buildPlainTextReport,
  buildSafeCsvReport,
  computeDayTotalHours,
  computeWorkloadTotals,
  DATA_SOURCE_LABELS,
  DECISION_META,
  SALARY_REFERENCE_NOTE,
  type StoredAudit,
} from '../../utils/auditSchema';

const HEATMAP_CATEGORIES = [
  { key: 'callHandlingHours', label: 'Calls' },
  { key: 'dispatchSchedulingHours', label: 'Dispatch' },
  { key: 'invoiceChasingHours', label: 'Invoices' },
  { key: 'estimateFollowUpHours', label: 'Estimates' },
  { key: 'afterHoursCallbackHours', label: 'After-hrs' },
] as const;

function getHeatCellStyle(hours: number, maxCellHours: number): string {
  if (hours <= 0 || maxCellHours <= 0) {
    return 'bg-[#0B121C] text-[var(--color-text-muted)] border-[var(--color-border)]';
  }
  const ratio = hours / maxCellHours;
  if (ratio >= 0.75) {
    return 'bg-[#D96B27]/40 text-white border-[#D96B27] font-semibold';
  }
  if (ratio >= 0.45) {
    return 'bg-[#D96B27]/22 text-[var(--color-text-primary)] border-[#D96B27]/60 font-medium';
  }
  return 'bg-[#1C293D] text-[var(--color-text-primary)] border-[var(--color-border)]';
}

function triggerFileDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function makeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'workload-audit'
  );
}

export function AuditDetailPage() {
  const { auditId } = useParams<{ auditId: string }>();
  const navigate = useNavigate();

  const [audit, setAudit] = useState<StoredAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!auditId) {
      setLoading(false);
      setError('No audit ID provided.');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    void getUserAuditById(auditId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setError('This audit was not found or belongs to another account.');
        } else {
          setAudit(found);
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Could not load this audit. You may not have access to it.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [auditId]);

  useEffect(() => {
    if (!audit) return;
    const prevTitle = document.title;
    document.title = `${audit.shopName || 'Audit Report'} — Workload Audit`;
    return () => {
      document.title = prevTitle;
    };
  }, [audit]);

  async function handleCopyReport() {
    if (!audit) return;
    const text = buildPlainTextReport(audit);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadTxt() {
    if (!audit) return;
    const text = buildPlainTextReport(audit);
    triggerFileDownload(text, `${makeSlug(audit.shopName)}-report.txt`, 'text/plain;charset=utf-8');
  }

  function handleDownloadCsv() {
    if (!audit) return;
    const csv = buildSafeCsvReport(audit);
    triggerFileDownload(csv, `${makeSlug(audit.shopName)}-ledger.csv`, 'text/csv;charset=utf-8');
  }

  async function handleToggleRoadmap(index: number) {
    if (!audit || !audit.verdict || savingStep) return;
    const previous = [...audit.roadmapCompleted];
    const next = audit.verdict.roadmap90Days.map((_, idx) =>
      idx === index ? !previous[idx] : Boolean(previous[idx]),
    );
    setAudit({ ...audit, roadmapCompleted: next });
    setSavingStep(true);
    try {
      await updateAuditRoadmapProgress(audit.id, next);
    } catch {
      setAudit({ ...audit, roadmapCompleted: previous });
    } finally {
      setSavingStep(false);
    }
  }

  async function handleConfirmDelete() {
    if (!audit || deleting) return;
    setDeleting(true);
    try {
      await deleteUserAudit(audit.id);
      navigate('/app', { replace: true });
    } catch {
      setError('Could not delete this audit right now.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
        <p className="type-small text-[var(--color-text-muted)]">Loading audit report…</p>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="space-y-4">
        <Link
          to="/app"
          className="type-small inline-flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to saved audits</span>
        </Link>

        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-6"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div>
            <h1 className="font-heading text-[22px] font-bold text-[var(--color-text-primary)]">
              Audit unavailable
            </h1>
            <p className="type-small mt-1 text-[var(--color-text-muted)]">
              {error ?? 'This audit does not exist.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Handle saved draft opened directly via URL
  if (!audit.verdict) {
    const totals = computeWorkloadTotals(audit.days);
    return (
      <div className="space-y-6">
        <Link
          to="/app"
          className="type-small inline-flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to saved audits</span>
        </Link>

        <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
            Draft Assessment ({totals.loggedDaysCount}/5 weekdays logged)
          </p>
          <h1 className="font-heading mt-1 text-[28px] font-bold text-[var(--color-text-primary)]">
            {audit.shopName || 'Untitled shop'} — {audit.targetRole}
          </h1>
          <p className="type-body mt-2 max-w-[64ch] text-[var(--color-text-muted)]">
            This assessment has not been analyzed yet. Continue adding weekday task hours and click Generate Workload Recommendation when ready.
          </p>
          <div className="mt-6">
            <Link to={`/app/new?draft=${audit.id}`} className="btn-primary">
              <Edit3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Continue editing draft</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const { verdict } = audit;
  const totals = computeWorkloadTotals(audit.days);
  const decisionMeta = DECISION_META[verdict.decision];
  const isInsufficient = verdict.decision === 'INSUFFICIENT_DATA';

  let maxHeatHours = 0;
  for (const day of audit.days) {
    for (const cat of HEATMAP_CATEGORIES) {
      if (day[cat.key] > maxHeatHours) maxHeatHours = day[cat.key];
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          to="/app"
          className="type-small inline-flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to saved audits</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="btn-primary px-4 py-2.5"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Download .txt report</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="btn-secondary px-3.5 py-2.5"
          >
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Export .csv</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="btn-secondary px-3.5 py-2.5"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Copy text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary px-3.5 py-2.5"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Print</span>
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] px-2.5 py-1.5">
              <span className="text-[12px] font-medium text-[var(--color-text-primary)]">
                Delete?
              </span>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="cursor-pointer rounded bg-[var(--color-accent)] px-2 py-1 text-[12px] font-semibold text-white disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="cursor-pointer px-1.5 py-1 text-[12px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete this audit"
              className="icon-btn"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Report Card */}
      <article className="space-y-8 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
        {/* Header + Provenance */}
        <header className="border-b border-[var(--color-border)] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
              Five-Day Workload Audit Report
            </p>
            <span className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-text-muted)]">
              Confidence: <strong className="text-[var(--color-text-primary)]">{verdict.confidenceLevel}</strong>
            </span>
          </div>
          <h1 className="font-heading mt-1.5 text-[30px] font-bold leading-[1.15] text-[var(--color-text-primary)]">
            {audit.shopName} — {audit.targetRole}
          </h1>
          <p className="type-small mt-1.5 text-[var(--color-text-muted)] tabular-nums">
            {audit.techCount} technicians · Period: {audit.assessmentPeriod} · Source:{' '}
            {DATA_SOURCE_LABELS[audit.dataSource]} · Season: {audit.seasonContext}
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
            Reported stack: {audit.softwareStack.join(', ')}
          </p>
        </header>

        {/* SECTION 1: AI-GENERATED INTERPRETATION */}
        <section className="space-y-5 border-b border-[var(--color-border)] pb-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              1 / Recommendation (AI-Generated Interpretation — Not HR/Legal/Accounting Advice)
            </p>
          </div>

          <div
            className={`rounded-[var(--radius)] border-2 p-5 ${
              isInsufficient
                ? 'border-[var(--color-border)] bg-[var(--color-background)]'
                : 'border-[var(--color-accent)] bg-[var(--color-background)]'
            }`}
          >
            <div className="flex flex-wrap items-baseline gap-3">
              <span
                className={`font-heading text-[22px] font-bold tracking-wide ${
                  isInsufficient ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-accent)]'
                }`}
              >
                {decisionMeta?.badge ?? verdict.decision}
              </span>
              <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
                ({decisionMeta?.label ?? verdict.decision})
              </span>
            </div>
            <p className="type-body mt-2 font-semibold text-[var(--color-text-primary)]">
              {verdict.headline}
            </p>
            <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">
              {verdict.uncertaintySummary}
            </p>
            {isInsufficient && (
              <div className="mt-4">
                <Link to={`/app/new?draft=${audit.id}`} className="btn-primary px-4 py-2 text-[13px]">
                  <Edit3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Add remaining weekdays &amp; re-run</span>
                </Link>
              </div>
            )}
          </div>

          {/* Numeric Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                Logged weekly hrs
              </p>
              <p className="font-heading mt-1 text-[26px] font-bold leading-none text-[var(--color-text-primary)]">
                {verdict.totalWeeklyHours}h
              </p>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                {totals.loggedDaysCount}/5 weekdays
              </p>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                Est. recoverable
              </p>
              <p className="font-heading mt-1 text-[26px] font-bold leading-none text-[var(--color-accent)]">
                {verdict.automatableHours}h
              </p>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                Workflow / tools
              </p>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                Human judgment
              </p>
              <p className="font-heading mt-1 text-[26px] font-bold leading-none text-[var(--color-text-primary)]">
                {verdict.remainingHumanHours}h
              </p>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                Remaining / wk
              </p>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                Est. cost difference
              </p>
              <p className="font-heading mt-1 text-[26px] font-bold leading-none text-[var(--color-text-primary)]">
                {verdict.mathComparison.estimatedCostDifferenceUsd >= 0 ? '$' : '-$'}
                {Math.abs(verdict.mathComparison.estimatedCostDifferenceUsd).toLocaleString('en-US')}
              </p>
              <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                Not guaranteed savings
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
              Reasoning
            </h2>
            <p className="type-body mt-1.5 max-w-[74ch] text-[var(--color-text-primary)]">
              {verdict.whySummary}
            </p>
          </div>

          {verdict.decisionFactors.length > 0 && (
            <div>
              <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                Key Decision Factors
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-[var(--color-text-primary)]">
                {verdict.decisionFactors.map((factor, idx) => (
                  <li key={idx}>{factor}</li>
                ))}
              </ul>
            </div>
          )}

          {verdict.missingDataGuidance.length > 0 && (
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                Data gaps &amp; what to gather next
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-[var(--color-text-muted)]">
                {verdict.missingDataGuidance.map((gap, idx) => (
                  <li key={idx}>{gap}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* SECTION 2: SUBMITTED FACTS — 5×5 HEATMAP + TASK LEDGER */}
        <section className="space-y-4 border-b border-[var(--color-border)] pb-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              2 / Submitted Five-Day Workload Heatmap &amp; Ledger (Your Recorded Facts)
            </p>
            <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums">
              {totals.totalWeeklyCalls} inbound calls · {totals.totalWeeklyHours}h total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-1.5 text-left text-[13px] tabular-nums">
              <thead>
                <tr className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                  <th className="px-2 py-1.5">Day</th>
                  <th className="px-2 py-1.5 text-right">Calls</th>
                  {HEATMAP_CATEGORIES.map((cat) => (
                    <th key={cat.key} className="px-2 py-1.5 text-center">
                      {cat.label} (h)
                    </th>
                  ))}
                  <th className="px-2 py-1.5 text-right">Day total</th>
                </tr>
              </thead>
              <tbody>
                {audit.days.map((day, idx) => (
                  <tr key={`${day.dayLabel}-${idx}`}>
                    <td className="px-2 py-2 font-semibold text-[var(--color-text-primary)]">
                      {day.dayLabel}
                    </td>
                    <td className="px-2 py-2 text-right text-[var(--color-text-muted)]">
                      {day.inboundCalls}
                    </td>
                    {HEATMAP_CATEGORIES.map((cat) => {
                      const val = day[cat.key];
                      return (
                        <td
                          key={cat.key}
                          className={`rounded-[4px] border px-2 py-2 text-center ${getHeatCellStyle(val, maxHeatHours)}`}
                        >
                          {val}h
                        </td>
                      );
                    })}
                    <td className="px-2 py-2 text-right font-semibold text-[var(--color-text-primary)]">
                      {computeDayTotalHours(day)}h
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--color-border)] font-semibold text-[var(--color-text-primary)]">
                  <td className="px-2 pt-2.5">Weekly</td>
                  <td className="px-2 pt-2.5 text-right">{totals.totalWeeklyCalls}</td>
                  <td className="px-2 pt-2.5 text-center">{totals.callHandlingHours}h</td>
                  <td className="px-2 pt-2.5 text-center">{totals.dispatchSchedulingHours}h</td>
                  <td className="px-2 pt-2.5 text-center">{totals.invoiceChasingHours}h</td>
                  <td className="px-2 pt-2.5 text-center">{totals.estimateFollowUpHours}h</td>
                  <td className="px-2 pt-2.5 text-center">{totals.afterHoursCallbackHours}h</td>
                  <td className="px-2 pt-2.5 text-right text-[var(--color-accent)]">
                    {totals.totalWeeklyHours}h
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {audit.notes && (
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-3.5 text-[13px] text-[var(--color-text-muted)]">
              <span className="font-semibold text-[var(--color-text-primary)]">Shop notes: </span>
              {audit.notes}
            </div>
          )}
        </section>

        {/* SECTION 3: TRANSPARENT COST CALCULATIONS & ASSUMPTIONS */}
        <section className="space-y-4 border-b border-[var(--color-border)] pb-7">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            3 / Transparent Cost Calculations &amp; Assumptions
          </p>

          <p className="type-body max-w-[74ch] text-[var(--color-text-primary)] tabular-nums">
            {verdict.mathComparison.summary}
          </p>

          <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-[13px] leading-[1.6] text-[var(--color-text-muted)] tabular-nums">
            <p className="font-semibold text-[var(--color-text-primary)]">Formula &amp; inputs used</p>
            <p className="mt-1">{verdict.mathComparison.formulaSummary}</p>
            <p className="mt-2">
              Base salary: ${audit.assumptions.baseAnnualSalaryUsd.toLocaleString('en-US')}/yr · Burden:{' '}
              {audit.assumptions.payrollBurdenMultiplier}x · Part-time factor:{' '}
              {audit.assumptions.partTimeFactor}x · Paid weeks: {audit.assumptions.workWeeksPerYear}/yr · Implied hourly:{' '}
              ${verdict.mathComparison.effectiveHourlyRoleCostUsd.toFixed(2)}/hr
            </p>
          </div>

          <p className="flex items-start gap-2 text-[12px] leading-[1.55] text-[var(--color-text-muted)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <span>{SALARY_REFERENCE_NOTE}</span>
          </p>
        </section>

        {/* SECTION 4: WORKFLOW & AUTOMATION OPTIONS */}
        <section className="space-y-4 border-b border-[var(--color-border)] pb-7">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            4 / Workflow, Outsourcing &amp; Automation Options
          </p>
          {verdict.automationPlan.length === 0 ? (
            <p className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-[14px] text-[var(--color-text-muted)]">
              No workflow or tool recommendations are listed because fewer than 3 representative weekdays were logged. Add the remaining days to generate tailored options.
            </p>
          ) : (
            <ol className="divide-y divide-[var(--color-border)]">
              {verdict.automationPlan.map((step, idx) => (
                <li
                  key={`${step.title}-${idx}`}
                  className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
                      <span className="mr-2 font-bold text-[var(--color-accent)]">{idx + 1}.</span>
                      {step.title}
                    </p>
                    <p className="type-small text-[var(--color-text-muted)]">
                      {step.tool}
                      {step.alreadyIncluded ? ' · Included in your existing plan' : ''}
                    </p>
                  </div>
                  <p className="type-small shrink-0 font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {step.alreadyIncluded
                      ? '$0/mo'
                      : `~$${step.monthlyCostUsd.toLocaleString('en-US')}/mo`}{' '}
                    · est. {step.hoursRecoveredPerWeek}h/wk
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* SECTION 5: 90-DAY ACTION PLAN */}
        <section className="space-y-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            5 / 90-Day Action Plan (Check Off As Completed)
          </p>
          {verdict.roadmap90Days.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-5">
              <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                90-day plan unavailable until more days are logged
              </p>
              <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                Complete at least 3 weekdays of workload entries (4+ total hours) so the action plan reflects a representative week instead of guesswork.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {verdict.roadmap90Days.map((item, idx) => {
                const checked = Boolean(audit.roadmapCompleted[idx]);
                return (
                  <li key={item.phase} className="py-3.5">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={savingStep}
                        onChange={() => void handleToggleRoadmap(idx)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-[15px] font-semibold ${
                            checked
                              ? 'text-[var(--color-text-muted)] line-through'
                              : 'text-[var(--color-text-primary)]'
                          }`}
                        >
                          {item.phase}: {item.title}
                        </p>
                        <p className="type-small mt-0.5 max-w-[70ch] text-[var(--color-text-muted)]">
                          {item.action}
                        </p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Explicit Non-Advisory Disclaimer */}
        <footer className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-[12px] leading-[1.55] text-[var(--color-text-muted)]">
          {verdict.aiDisclaimer}
        </footer>
      </article>
    </div>
  );
}
