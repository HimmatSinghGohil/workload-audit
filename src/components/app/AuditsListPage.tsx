import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteUserAudit,
  subscribeToUserAudits,
} from '../../services/audits';
import {
  computeWorkloadTotals,
  DATA_SOURCE_LABELS,
  DECISION_META,
  type StoredAudit,
} from '../../utils/auditSchema';

type StatusFilter = 'all' | 'completed' | 'draft';

function formatDate(ms: number | null): string {
  if (ms === null) return 'Just now';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AuditsListPage() {
  const { user } = useAuth();
  const [audits, setAudits] = useState<StoredAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user) return undefined;
    setLoading(true);
    setError(null);
    const unsubscribe = subscribeToUserAudits(
      user.uid,
      (nextAudits) => {
        setAudits(nextAudits);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [user]);

  const counts = useMemo(() => {
    let completed = 0;
    let draft = 0;
    for (const a of audits) {
      if (a.status === 'draft' || !a.verdict) draft += 1;
      else completed += 1;
    }
    return { all: audits.length, completed, draft };
  }, [audits]);

  const filteredAudits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return audits.filter((audit) => {
      const isDraft = audit.status === 'draft' || !audit.verdict;
      if (statusFilter === 'draft' && !isDraft) return false;
      if (statusFilter === 'completed' && isDraft) return false;
      if (!q) return true;
      const haystack = `${audit.shopName} ${audit.targetRole} ${audit.assessmentPeriod} ${audit.softwareStack.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [audits, statusFilter, searchQuery]);

  async function handleConfirmDelete(auditId: string) {
    setDeletingId(auditId);
    setDeleteError(null);
    try {
      await deleteUserAudit(auditId);
      setConfirmDeleteId(null);
    } catch {
      setDeleteError('Could not delete that assessment right now. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
            Operations Workspace
          </p>
          <h1 className="font-heading mt-1 text-[30px] font-bold leading-[1.15] text-[var(--color-text-primary)]">
            Saved Workload Audits
          </h1>
        </div>

        <Link to="/app/new" className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New five-day assessment</span>
        </Link>
      </div>

      {deleteError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-primary)]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{deleteError}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-[18px] font-semibold text-[var(--color-text-primary)]">
                Could not load your saved assessments
              </h2>
              <p className="type-small mt-1 text-[var(--color-text-muted)]">
                {error}
              </p>
            </div>
          </div>
        </div>
      )}

      {!error && loading && (
        <div className="space-y-4" aria-busy="true" aria-label="Loading saved audits">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
            >
              <div className="h-5 w-48 animate-pulse rounded bg-[var(--color-border)]" />
              <div className="mt-3 h-4 w-72 animate-pulse rounded bg-[var(--color-border)]/60" />
            </div>
          ))}
        </div>
      )}

      {!error && !loading && audits.length === 0 && (
        <section
          aria-labelledby="empty-audits-heading"
          className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-10"
        >
          <div className="max-w-[58ch] space-y-4">
            <ClipboardList
              className="h-8 w-8 text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <h2
              id="empty-audits-heading"
              className="font-heading text-[26px] font-bold leading-[1.2] text-[var(--color-text-primary)]"
            >
              No workload assessments yet
            </h2>
            <p className="type-body text-[var(--color-text-muted)]">
              Log five weekdays of office hours—or upload a manual CSV export—along with your shop&apos;s software stack and compensation assumptions. Save drafts as you collect days, then generate a neutral staffing and workflow report.
            </p>
            <div className="pt-2">
              <Link to="/app/new" className="btn-primary">
                <span>Start your first five-day assessment</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {!error && !loading && audits.length > 0 && (
        <>
          {/* Filter + Search Bar */}
          <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter assessments by status">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'completed', label: `Completed (${counts.completed})` },
                  { id: 'draft', label: `Drafts (${counts.draft})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`type-small min-h-[36px] cursor-pointer rounded-[var(--radius)] border px-3 py-1.5 font-medium transition-colors tabular-nums ${
                    statusFilter === tab.id
                      ? 'border-[var(--color-accent)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]'
                      : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:max-w-[260px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shop, role, software…"
                aria-label="Search saved assessments"
                className="form-input min-h-[38px] py-1.5 pl-9 pr-8 text-[14px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {filteredAudits.length === 0 ? (
            <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
              <p className="font-heading text-[20px] font-bold text-[var(--color-text-primary)]">
                No matching assessments
              </p>
              <p className="type-small mt-1 text-[var(--color-text-muted)]">
                Adjust your status filter or clear the search query to see all {audits.length} saved item(s).
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="btn-secondary mt-4 px-4 py-2 text-[13px]"
              >
                Reset filters
              </button>
            </section>
          ) : (
            <div className="space-y-4">
              {filteredAudits.map((audit) => {
                const isDraft = audit.status === 'draft' || !audit.verdict;
                const totals = computeWorkloadTotals(audit.days);
                const decisionMeta = audit.verdict
                  ? DECISION_META[audit.verdict.decision]
                  : null;
                const completedSteps = audit.roadmapCompleted.filter(Boolean).length;
                const totalSteps = audit.verdict?.roadmap90Days.length ?? 0;
                const isConfirming = confirmDeleteId === audit.id;

                return (
                  <article
                    key={audit.id}
                    className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {isDraft ? (
                            <span className="font-heading rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-2.5 py-0.5 text-[13px] font-bold tracking-wide text-[var(--color-text-muted)]">
                              DRAFT ({totals.loggedDaysCount}/5 DAYS)
                            </span>
                          ) : (
                            <span
                              className={`font-heading rounded-[var(--radius)] border px-2.5 py-0.5 text-[13px] font-bold tracking-wide ${
                                decisionMeta?.tone === 'slate'
                                  ? 'border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                                  : 'border-[var(--color-accent)] text-[var(--color-accent)]'
                              }`}
                            >
                              {decisionMeta?.badge ?? audit.verdict?.decision}
                            </span>
                          )}

                          {!isDraft && audit.verdict && (
                            <span className="text-[12px] font-medium text-[var(--color-text-muted)]">
                              Confidence: {audit.verdict.confidenceLevel}
                            </span>
                          )}

                          <span className="type-small text-[var(--color-text-muted)] tabular-nums">
                            · {formatDate(audit.updatedAtMs ?? audit.createdAtMs)}
                          </span>
                        </div>

                        <h2 className="font-heading text-[22px] font-bold leading-[1.2] text-[var(--color-text-primary)]">
                          {audit.shopName || 'Untitled shop'} — {audit.targetRole}
                        </h2>

                        <p className="type-small max-w-[66ch] text-[var(--color-text-muted)]">
                          {isDraft
                            ? `In-progress five-day log (${audit.assessmentPeriod}). Finish logging weekdays and run the recommendation when ready.`
                            : audit.verdict?.headline}
                        </p>

                        <p className="text-[13px] pt-1 text-[var(--color-text-muted)] tabular-nums">
                          {audit.techCount} techs · {totals.totalWeeklyHours}h/wk logged ({totals.loggedDaysCount}/5 days) ·{' '}
                          {DATA_SOURCE_LABELS[audit.dataSource]}
                          {!isDraft && totalSteps > 0 ? ` · Plan ${completedSteps}/${totalSteps}` : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {isDraft ? (
                          <Link
                            to={`/app/new?draft=${audit.id}`}
                            className="btn-secondary px-4 py-2.5"
                          >
                            <Edit3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Continue draft</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/app/audits/${audit.id}`}
                            className="btn-secondary px-4 py-2.5"
                          >
                            <span>Open report</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          </Link>
                        )}

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-background)] px-2.5 py-1.5">
                            <span className="text-[12px] font-medium text-[var(--color-text-primary)]">
                              Delete?
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleConfirmDelete(audit.id)}
                              disabled={deletingId === audit.id}
                              className="cursor-pointer rounded bg-[var(--color-accent)] px-2 py-1 text-[12px] font-semibold text-white disabled:opacity-60"
                            >
                              {deletingId === audit.id ? 'Deleting…' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer px-1.5 py-1 text-[12px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(audit.id)}
                            aria-label={`Delete assessment for ${audit.shopName}`}
                            className="icon-btn shrink-0"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
