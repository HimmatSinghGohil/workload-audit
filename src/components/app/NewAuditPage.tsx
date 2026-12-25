import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  getUserAuditById,
  parseCsvOnServer,
  requestServerVerdict,
  saveAuditDraft,
  saveCompletedAudit,
  type ServerCsvParseResponse,
} from '../../services/audits';
import {
  computeDayTotalHours,
  computeLoadedAnnualCost,
  computeWorkloadTotals,
  createEmptyDays,
  DATA_SOURCE_LABELS,
  DEFAULT_ASSUMPTIONS,
  SALARY_REFERENCE_NOTE,
  SEASON_OPTIONS,
  SOFTWARE_OPTIONS,
  TARGET_ROLES,
  validateAuditIntake,
  type AuditIntakeInput,
  type CostAssumptions,
  type DailyWorkloadInput,
  type DataSourceType,
  type SeasonContext,
  type TargetRole,
} from '../../utils/auditSchema';

const MAX_CSV_BYTES = 512 * 1024; // 512 KB matches server parser cap

const SAMPLE_CSV_CONTENT = [
  'day,calls,call_hours,dispatch_hours,invoice_hours,estimate_hours,after_hours',
  'Monday,78,3.5,2.0,1.5,1.0,1.0',
  'Tuesday,58,2.5,1.5,1.5,0.5,0.5',
  'Wednesday,64,2.5,2.0,1.0,1.0,0.5',
  'Thursday,51,2.0,1.5,1.5,0.5,0.5',
  'Friday,60,2.5,1.5,1.0,1.0,0.5',
].join('\n');

export function NewAuditPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const draftIdParam = searchParams.get('draft');
  const [activeDraftId, setActiveDraftId] = useState<string | null>(draftIdParam);
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftIdParam));
  const [draftLoadError, setDraftLoadError] = useState<string | null>(null);

  const [shopName, setShopName] = useState('');
  const [techCount, setTechCount] = useState('10');
  const [targetRole, setTargetRole] = useState<TargetRole>('Dispatcher');
  const [assessmentPeriod, setAssessmentPeriod] = useState('Recent 5-weekday sample');
  const [dataSource, setDataSource] = useState<DataSourceType>('estimate');
  const [seasonContext, setSeasonContext] = useState<SeasonContext>('Normal week');
  const [assumptions, setAssumptions] = useState<CostAssumptions>(() => ({
    ...DEFAULT_ASSUMPTIONS,
  }));
  const [softwareStack, setSoftwareStack] = useState<string[]>(['ServiceTitan']);
  const [notes, setNotes] = useState('');
  const [days, setDays] = useState<DailyWorkloadInput[]>(() => createEmptyDays());

  const [csvParsing, setCsvParsing] = useState(false);
  const [csvPreview, setCsvPreview] = useState<{
    fileName: string;
    result: ServerCsvParseResponse;
  } | null>(null);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!draftIdParam) {
      setActiveDraftId(null);
      setLoadingDraft(false);
      setDraftLoadError(null);
      setShopName('');
      setTechCount('10');
      setTargetRole('Dispatcher');
      setAssessmentPeriod('Recent 5-weekday sample');
      setDataSource('estimate');
      setSeasonContext('Normal week');
      setAssumptions({ ...DEFAULT_ASSUMPTIONS });
      setSoftwareStack(['ServiceTitan']);
      setNotes('');
      setDays(createEmptyDays());
      setCsvPreview(null);
      setCsvFeedback(null);
      setCsvError(null);
      setDraftSavedNotice(null);
      setFormError(null);
      setApiError(null);
      return;
    }

    let cancelled = false;
    setLoadingDraft(true);
    setDraftLoadError(null);

    void getUserAuditById(draftIdParam)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setDraftLoadError('That draft could not be found or belongs to another account.');
        } else {
          setActiveDraftId(found.id);
          setShopName(found.shopName);
          setTechCount(String(found.techCount || 10));
          setTargetRole(found.targetRole);
          setAssessmentPeriod(found.assessmentPeriod);
          setDataSource(found.dataSource);
          setSeasonContext(found.seasonContext);
          setAssumptions(found.assumptions);
          setSoftwareStack(found.softwareStack.length > 0 ? found.softwareStack : ['ServiceTitan']);
          setNotes(found.notes);
          setDays(found.days.length === 5 ? found.days : createEmptyDays());
        }
        setLoadingDraft(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDraftLoadError('Could not load saved draft right now.');
        setLoadingDraft(false);
      });

    return () => {
      cancelled = true;
    };
  }, [draftIdParam]);

  const totals = computeWorkloadTotals(days);
  const loadedAnnualSalary = computeLoadedAnnualCost(assumptions);
  const safeWeeks =
    assumptions.workWeeksPerYear > 0
      ? assumptions.workWeeksPerYear
      : DEFAULT_ASSUMPTIONS.workWeeksPerYear;
  const effectiveHourlyRate =
    Math.round((loadedAnnualSalary / (safeWeeks * 40)) * 100) / 100;
  const isSalaryOutOfRange = loadedAnnualSalary < 25000 || loadedAnnualSalary > 180000;
  const partTimeEstimateUsd = Math.round(loadedAnnualSalary * assumptions.partTimeFactor);
  const progressPercent = Math.round((totals.loggedDaysCount / 5) * 100);

  function buildRawInput(): AuditIntakeInput {
    return {
      shopName,
      techCount: Number(techCount),
      targetRole,
      loadedAnnualSalary,
      softwareStack,
      notes,
      days,
      dataSource,
      seasonContext,
      assessmentPeriod,
      assumptions,
    };
  }

  function updateAssumption<K extends keyof CostAssumptions>(key: K, raw: string) {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    setAssumptions((prev) => ({ ...prev, [key]: parsed }));
    if (draftSavedNotice) setDraftSavedNotice(null);
    if (formError) setFormError(null);
  }

  function toggleSoftware(tool: string) {
    setSoftwareStack((prev) =>
      prev.includes(tool) ? prev.filter((item) => item !== tool) : [...prev, tool],
    );
    if (draftSavedNotice) setDraftSavedNotice(null);
    if (formError) setFormError(null);
  }

  function updateDayField(
    index: number,
    field: keyof Omit<DailyWorkloadInput, 'dayLabel'>,
    rawValue: string,
  ) {
    const cleaned = rawValue === '' ? 0 : Number(rawValue);
    const safeVal = Number.isFinite(cleaned) && cleaned >= 0 ? cleaned : 0;
    setDays((prev) =>
      prev.map((day, i) => (i === index ? { ...day, [field]: safeVal } : day)),
    );
    if (draftSavedNotice) setDraftSavedNotice(null);
    if (formError) setFormError(null);
  }

  function handleDownloadTemplate() {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'workload-audit-5-day-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleCsvUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setCsvError(null);
    setCsvFeedback(null);
    setCsvPreview(null);

    const lowerName = file.name.toLowerCase();
    const isCsvMime =
      file.type === 'text/csv' ||
      file.type === 'application/vnd.ms-excel' ||
      file.type === 'text/plain' ||
      lowerName.endsWith('.csv');

    if (!isCsvMime || !lowerName.endsWith('.csv')) {
      setCsvError(
        `Unsupported file "${file.name}". Upload a plain UTF-8 .csv export (max 512 KB) or enter daily hours manually below.`,
      );
      return;
    }

    if (file.size > MAX_CSV_BYTES) {
      setCsvError(
        `File "${file.name}" is too large (${Math.round(file.size / 1024)} KB). Upload a 5-day .csv export under 512 KB.`,
      );
      return;
    }

    setCsvParsing(true);
    try {
      const text = await file.text();
      const parsed = await parseCsvOnServer(text);
      setCsvPreview({ fileName: file.name, result: parsed });
      setFormError(null);
    } catch (err) {
      setCsvError(
        err instanceof Error
          ? err.message
          : 'Could not validate that CSV file on the server. Check the format and retry.',
      );
    } finally {
      setCsvParsing(false);
    }
  }

  function handleApplyCsvPreview() {
    if (!csvPreview) return;
    setDays(csvPreview.result.days);
    setDataSource('csv_import');
    setDraftSavedNotice(null);
    setCsvFeedback(
      `Applied ${csvPreview.result.rowsImported} validated weekday row(s) from "${csvPreview.fileName}". Review hours below before saving or running analysis.`,
    );
    setCsvPreview(null);
  }

  async function handleSaveDraft() {
    if (savingDraft || submitting) return;
    setFormError(null);
    setApiError(null);
    setDraftSavedNotice(null);

    const validated = validateAuditIntake(buildRawInput(), { allowDraft: true });
    if (!validated.ok) {
      setFormError(validated.error);
      return;
    }

    setSavingDraft(true);
    try {
      const savedId = await saveAuditDraft(validated.data, activeDraftId ?? undefined);
      setActiveDraftId(savedId);
      setSearchParams({ draft: savedId }, { replace: true });
      setDraftSavedNotice(
        `Draft saved (${totals.loggedDaysCount}/5 weekdays logged). You can close this page and continue later from Saved Audits.`,
      );
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not save your draft right now. Please try again.',
      );
    } finally {
      setSavingDraft(false);
    }
  }

  async function runVerdictSubmission() {
    setFormError(null);
    setApiError(null);
    setDraftSavedNotice(null);

    const validated = validateAuditIntake(buildRawInput());
    if (!validated.ok) {
      setFormError(validated.error);
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestServerVerdict(validated.data);
      const auditId = await saveCompletedAudit(
        result.intake,
        result.verdict,
        activeDraftId ?? undefined,
      );
      navigate(`/app/audits/${auditId}`);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not generate your workload analysis right now. Your inputs are preserved—click Retry.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || savingDraft) return;
    void runVerdictSubmission();
  }

  if (loadingDraft) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
        <p className="type-small text-[var(--color-text-muted)]">Loading saved draft…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
          Five-Day Workload Assessment
        </p>
        <h1 className="font-heading mt-1 text-[30px] font-bold leading-[1.15] text-[var(--color-text-primary)]">
          {activeDraftId ? 'Continue Five-Day Assessment' : 'New Five-Day Office Assessment'}
        </h1>
        <p className="type-body mt-2 max-w-[66ch] text-[var(--color-text-muted)]">
          Log five weekdays of administrative workload, verify your local cost assumptions, and compare hiring full-time, part-time support, outsourcing, workflow improvements, automation, or waiting for more data.
        </p>
      </div>

      {/* Privacy & No-Surveillance Notice */}
      <aside className="flex items-start gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="space-y-1 text-[13px] leading-[1.55] text-[var(--color-text-muted)]">
          <p className="font-semibold text-[var(--color-text-primary)]">
            No employee surveillance or live software sync required
          </p>
          <p>
            You only enter aggregated daily task hours and call counts for your office. Minute-by-minute tracking, screen recording, or individual employee monitoring are unnecessary. CSV upload is a manual file import—this workspace does not connect live to ServiceTitan, Housecall Pro, Jobber, or QuickBooks.
          </p>
        </div>
      </aside>

      {draftLoadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-primary)]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{draftLoadError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Section 1: Shop context, provenance & software stack */}
        <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            1 / Shop, Season &amp; Data Source
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="audit-shop-name"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                HVAC shop name
              </label>
              <input
                id="audit-shop-name"
                type="text"
                required
                maxLength={120}
                value={shopName}
                onChange={(e) => {
                  setShopName(e.target.value);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Summit Air & Heat"
                className="form-input mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="audit-tech-count"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Field technicians
              </label>
              <input
                id="audit-tech-count"
                type="number"
                min={1}
                max={100}
                value={techCount}
                onChange={(e) => {
                  setTechCount(e.target.value);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                }}
                className="form-input mt-1.5 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="audit-target-role"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Role being evaluated
              </label>
              <select
                id="audit-target-role"
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value as TargetRole);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                }}
                className="form-input mt-1.5"
              >
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="audit-period"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Assessment week / period
              </label>
              <input
                id="audit-period"
                type="text"
                maxLength={80}
                value={assessmentPeriod}
                onChange={(e) => {
                  setAssessmentPeriod(e.target.value);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                }}
                placeholder="e.g. Week of May 4–8"
                className="form-input mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="audit-data-source"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                How were these workload numbers gathered?
              </label>
              <select
                id="audit-data-source"
                value={dataSource}
                onChange={(e) => {
                  setDataSource(e.target.value as DataSourceType);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                }}
                className="form-input mt-1.5"
              >
                {(Object.keys(DATA_SOURCE_LABELS) as DataSourceType[]).map((key) => (
                  <option key={key} value={key}>
                    {DATA_SOURCE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="audit-season"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Seasonal demand context
              </label>
              <select
                id="audit-season"
                value={seasonContext}
                onChange={(e) => {
                  setSeasonContext(e.target.value as SeasonContext);
                  if (draftSavedNotice) setDraftSavedNotice(null);
                }}
                className="form-input mt-1.5"
              >
                {SEASON_OPTIONS.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <fieldset className="mt-6 border-t border-[var(--color-border)] pt-6">
            <legend className="type-small font-semibold text-[var(--color-text-primary)]">
              Current software stack (check tools you already pay for)
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {SOFTWARE_OPTIONS.map((tool) => {
                const checked = softwareStack.includes(tool);
                return (
                  <label
                    key={tool}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[var(--radius)] border px-3 py-2 text-[14px] transition-colors ${
                      checked
                        ? 'border-[var(--color-accent)] bg-[var(--color-surface-subtle)] font-medium text-[var(--color-text-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSoftware(tool)}
                      className="h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                    />
                    <span className="truncate">{tool}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6 border-t border-[var(--color-border)] pt-6">
            <label
              htmlFor="audit-notes"
              className="type-small block font-semibold text-[var(--color-text-primary)]"
            >
              Operational bottleneck notes (optional)
            </label>
            <textarea
              id="audit-notes"
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (draftSavedNotice) setDraftSavedNotice(null);
              }}
              placeholder="e.g. Calls spike on hot Mondays, we miss calls after 4pm, and estimates sit without follow-up."
              className="form-input mt-1.5 min-h-[96px]"
            />
            <p className="mt-1 text-[12px] text-[var(--color-text-muted)] tabular-nums">
              {notes.length} / 2,000 characters
            </p>
          </div>
        </section>

        {/* Section 2: Transparent Cost Assumptions */}
        <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            2 / Cost Calculation Assumptions (Editable)
          </p>
          <p className="mt-2 flex items-start gap-2 text-[13px] leading-[1.55] text-[var(--color-text-muted)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <span>{SALARY_REFERENCE_NOTE}</span>
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="assumption-base-salary"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Base annual salary (USD)
              </label>
              <input
                id="assumption-base-salary"
                type="number"
                min={20000}
                max={140000}
                step={500}
                value={assumptions.baseAnnualSalaryUsd}
                onChange={(e) => updateAssumption('baseAnnualSalaryUsd', e.target.value)}
                className="form-input mt-1.5 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="assumption-burden"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Payroll burden multiplier
              </label>
              <input
                id="assumption-burden"
                type="number"
                min={1.0}
                max={1.5}
                step={0.01}
                value={assumptions.payrollBurdenMultiplier}
                onChange={(e) => updateAssumption('payrollBurdenMultiplier', e.target.value)}
                className="form-input mt-1.5 tabular-nums"
              />
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                e.g. 1.18 = +18% taxes &amp; benefits
              </p>
            </div>

            <div>
              <label
                htmlFor="assumption-part-time"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Part-time cost factor
              </label>
              <input
                id="assumption-part-time"
                type="number"
                min={0.25}
                max={0.75}
                step={0.05}
                value={assumptions.partTimeFactor}
                onChange={(e) => updateAssumption('partTimeFactor', e.target.value)}
                className="form-input mt-1.5 tabular-nums"
              />
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                0.50 = 20h/wk equivalent
              </p>
            </div>

            <div>
              <label
                htmlFor="assumption-weeks"
                className="type-small block font-semibold text-[var(--color-text-primary)]"
              >
                Paid weeks / year
              </label>
              <input
                id="assumption-weeks"
                type="number"
                min={48}
                max={52}
                step={1}
                value={assumptions.workWeeksPerYear}
                onChange={(e) => updateAssumption('workWeeksPerYear', e.target.value)}
                className="form-input mt-1.5 tabular-nums"
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4 sm:grid-cols-3 tabular-nums">
            <div>
              <p className="text-[12px] uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                Est. loaded full-time cost
              </p>
              <p className="font-heading mt-1 text-[22px] font-bold text-[var(--color-text-primary)]">
                ${loadedAnnualSalary.toLocaleString('en-US')}/yr
              </p>
            </div>
            <div>
              <p className="text-[12px] uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                Est. part-time equivalent
              </p>
              <p className="font-heading mt-1 text-[22px] font-bold text-[var(--color-text-primary)]">
                ${partTimeEstimateUsd.toLocaleString('en-US')}/yr
              </p>
            </div>
            <div>
              <p className="text-[12px] uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                Implied hourly rate (40h/wk)
              </p>
              <p className="font-heading mt-1 text-[22px] font-bold text-[var(--color-text-primary)]">
                ${effectiveHourlyRate.toFixed(2)}/hr
              </p>
            </div>
          </div>

          {isSalaryOutOfRange && (
            <p
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface-subtle)] p-3 text-[13px] leading-[1.5] text-[var(--color-text-primary)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                Estimated loaded annual salary (${loadedAnnualSalary.toLocaleString('en-US')}) is outside the supported range ($25,000–$180,000). Adjust base salary or payroll burden multiplier before saving or generating your verdict.
              </span>
            </p>
          )}
        </section>

        {/* Section 3: Five-day workload log + server-validated CSV upload */}
        <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                3 / Five-Day Office Workload Log
              </p>
              <p className="type-small mt-1 text-[var(--color-text-muted)]">
                Record daily inbound calls and hours across core administrative categories—or upload a manual CSV export for server validation and preview.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvUpload(e)}
                className="sr-only"
                aria-label="Import five-day workload CSV"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={csvParsing}
                className="btn-secondary px-3.5 py-2 text-[13px]"
              >
                {csvParsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                    <span>Validating CSV…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Import CSV</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="type-small inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>CSV template</span>
              </button>
            </div>
          </div>

          {/* 5-day progress indicator */}
          <div className="mt-5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] tabular-nums">
              <span className="font-semibold text-[var(--color-text-primary)]">
                Five-day logging progress: {totals.loggedDaysCount} of 5 weekdays logged
              </span>
              <span className="text-[var(--color-text-muted)]">{progressPercent}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className="h-full bg-[var(--color-accent)] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {totals.loggedDaysCount < 3 && (
              <p className="mt-2 text-[12px] text-[var(--color-text-muted)]">
                Tip: Log at least 3 representative weekdays (ideally all 5) for a full recommendation. You can save a draft today and return after each weekday.
              </p>
            )}
          </div>

          {csvError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-background)] p-3.5 text-[14px] text-[var(--color-text-primary)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{csvError}</span>
            </div>
          )}

          {/* Server-validated CSV Preview & Confirm Panel */}
          {csvPreview && (
            <div className="mt-4 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-background)] p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    Validated CSV Preview — {csvPreview.fileName} ({csvPreview.result.rowsImported} row(s))
                  </p>
                  <p className="text-[12px] text-[var(--color-text-muted)]">
                    Server validated file safety, column bounds, and formula neutralization. Confirm to replace the table below.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyCsvPreview}
                    className="btn-primary px-3.5 py-2 text-[13px]"
                  >
                    Apply to 5-day log
                  </button>
                  <button
                    type="button"
                    onClick={() => setCsvPreview(null)}
                    className="btn-secondary px-3.5 py-2 text-[13px]"
                  >
                    Discard
                  </button>
                </div>
              </div>

              {csvPreview.result.warnings.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-[12px] text-[var(--color-text-muted)]">
                  {csvPreview.result.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              )}

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-[13px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                      <th className="py-1.5 pr-2">Day</th>
                      <th className="px-2 py-1.5">Calls</th>
                      <th className="px-2 py-1.5">Calls (h)</th>
                      <th className="px-2 py-1.5">Dispatch (h)</th>
                      <th className="px-2 py-1.5">Invoices (h)</th>
                      <th className="px-2 py-1.5">Estimates (h)</th>
                      <th className="px-2 py-1.5">After-hrs (h)</th>
                      <th className="pl-2 py-1.5">Total (h)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {csvPreview.result.days.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-2 font-medium text-[var(--color-text-primary)]">
                          {row.dayLabel}
                        </td>
                        <td className="px-2 py-1.5">{row.inboundCalls}</td>
                        <td className="px-2 py-1.5">{row.callHandlingHours}</td>
                        <td className="px-2 py-1.5">{row.dispatchSchedulingHours}</td>
                        <td className="px-2 py-1.5">{row.invoiceChasingHours}</td>
                        <td className="px-2 py-1.5">{row.estimateFollowUpHours}</td>
                        <td className="px-2 py-1.5">{row.afterHoursCallbackHours}</td>
                        <td className="pl-2 py-1.5 font-semibold">{computeDayTotalHours(row)}h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {csvFeedback && (
            <p
              role="status"
              className="mt-4 flex items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] px-3.5 py-2.5 text-[14px] text-[var(--color-text-primary)]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{csvFeedback}</span>
            </p>
          )}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
                  <th className="py-2.5 pr-3">Day</th>
                  <th className="px-2 py-2.5">Calls</th>
                  <th className="px-2 py-2.5">Call handling (h)</th>
                  <th className="px-2 py-2.5">Dispatch (h)</th>
                  <th className="px-2 py-2.5">Invoices (h)</th>
                  <th className="px-2 py-2.5">Estimates (h)</th>
                  <th className="px-2 py-2.5">After-hrs (h)</th>
                  <th className="pl-2 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {days.map((day, idx) => (
                  <tr key={`${day.dayLabel}-${idx}`}>
                    <td className="py-3 pr-3 text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {day.dayLabel}
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        step={1}
                        aria-label={`${day.dayLabel} inbound calls`}
                        value={day.inboundCalls === 0 ? '' : day.inboundCalls}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'inboundCalls', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        aria-label={`${day.dayLabel} call handling hours`}
                        value={day.callHandlingHours === 0 ? '' : day.callHandlingHours}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'callHandlingHours', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        aria-label={`${day.dayLabel} dispatch hours`}
                        value={day.dispatchSchedulingHours === 0 ? '' : day.dispatchSchedulingHours}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'dispatchSchedulingHours', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        aria-label={`${day.dayLabel} invoice chasing hours`}
                        value={day.invoiceChasingHours === 0 ? '' : day.invoiceChasingHours}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'invoiceChasingHours', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        aria-label={`${day.dayLabel} estimate follow-up hours`}
                        value={day.estimateFollowUpHours === 0 ? '' : day.estimateFollowUpHours}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'estimateFollowUpHours', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        aria-label={`${day.dayLabel} after-hours callback hours`}
                        value={day.afterHoursCallbackHours === 0 ? '' : day.afterHoursCallbackHours}
                        placeholder="0"
                        onChange={(e) => updateDayField(idx, 'afterHoursCallbackHours', e.target.value)}
                        className="form-input min-h-[40px] px-2.5 py-1.5 text-[15px] tabular-nums"
                      />
                    </td>
                    <td className="pl-2 py-2 text-right text-[14px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                      {computeDayTotalHours(day)}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4 tabular-nums">
            <p className="type-small text-[var(--color-text-muted)]">
              5-day total:{' '}
              <span className="font-semibold text-[var(--color-text-primary)]">
                {totals.totalWeeklyHours} office hours
              </span>{' '}
              across{' '}
              <span className="font-semibold text-[var(--color-text-primary)]">
                {totals.totalWeeklyCalls} inbound calls
              </span>
            </p>
            <p className="text-[13px] text-[var(--color-text-muted)]">
              Calls {totals.callHandlingHours}h · Dispatch {totals.dispatchSchedulingHours}h · Invoices{' '}
              {totals.invoiceChasingHours}h · Estimates {totals.estimateFollowUpHours}h · After-hrs{' '}
              {totals.afterHoursCallbackHours}h
            </p>
          </div>
        </section>

        {draftSavedNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-primary)]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{draftSavedNotice}</span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-4 text-[14px] font-medium text-[var(--color-text-primary)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="space-y-3">
                <p className="type-small font-medium text-[var(--color-text-primary)]">
                  {apiError}
                </p>
                <button
                  type="button"
                  onClick={() => void runVerdictSubmission()}
                  disabled={submitting}
                  className="btn-secondary px-4 py-2 text-[13px]"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Retry analysis</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting || savingDraft}
            aria-busy={submitting}
            className="btn-primary min-h-[50px] px-7"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Analyzing five-day workload…</span>
              </>
            ) : (
              <span>Generate Workload Recommendation</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleSaveDraft()}
            disabled={savingDraft || submitting}
            className="btn-secondary min-h-[50px] px-5"
          >
            {savingDraft ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Saving draft…</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Save draft</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
