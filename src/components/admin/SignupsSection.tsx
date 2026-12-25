import { useMemo } from 'react';
import {
  computeDailyCounts,
  formatLeadTimestamp,
  SOURCE_LABELS,
  type LeadRecord,
} from '../../utils/hqMetrics';

interface SignupsSectionProps {
  leads: LeadRecord[];
  loading: boolean;
  error: string | null;
}

export function SignupsSection({ leads, loading, error }: SignupsSectionProps) {
  const dailyBuckets = useMemo(() => computeDailyCounts(leads, new Date(), 7), [leads]);

  return (
    <section aria-labelledby="hq-signups-heading" className="space-y-4">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          01 / Scoreboard
        </p>
        <h1
          id="hq-signups-heading"
          className="font-heading text-[28px] font-bold leading-[1.15] text-[var(--color-text-primary)]"
        >
          Signups
        </h1>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              Total signups
            </p>
            <p className="font-heading tabular-nums mt-1 text-[44px] font-bold leading-none text-[var(--color-text-primary)]">
              {loading ? '—' : leads.length}
            </p>
          </div>
          <p className="type-small text-[var(--color-text-muted)]">
            Live from Firestore, newest first
          </p>
        </div>

        <div className="border-t border-[var(--color-border)] py-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Count per day (last 7 days)
          </p>
          <div className="mt-3 grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-7">
            {dailyBuckets.map((bucket) => (
              <div key={bucket.dateKey} className="min-w-0">
                <p className="truncate text-[12px] text-[var(--color-text-muted)]">
                  {bucket.label}
                </p>
                <p className="font-heading tabular-nums mt-1 text-[22px] font-bold leading-tight text-[var(--color-text-primary)]">
                  {loading ? '—' : bucket.count}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[var(--color-border)] pt-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Recent leads
          </p>

          {error && (
            <p role="alert" className="type-small mt-3 text-[var(--color-text-primary)]">
              Could not load signups: {error}
            </p>
          )}

          {!error && loading && (
            <p className="type-small mt-3 text-[var(--color-text-muted)]">
              Loading signups…
            </p>
          )}

          {!error && !loading && leads.length === 0 && (
            <p className="type-small mt-3 text-[var(--color-text-muted)]">
              No signups yet. Once someone submits an email on the landing page, it appears here immediately.
            </p>
          )}

          {!error && !loading && leads.length > 0 && (
            <ul className="mt-3 divide-y divide-[var(--color-border)]">
              {leads.map((lead) => {
                const sourceLabel = SOURCE_LABELS[lead.source] ?? lead.source;
                return (
                  <li
                    key={lead.id}
                    className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                        {lead.email}
                      </p>
                      <p className="text-[13px] text-[var(--color-text-muted)]">
                        {sourceLabel}
                        {lead.tier ? ` · ${lead.tier}` : ''}
                      </p>
                    </div>
                    <time className="tabular-nums shrink-0 text-[13px] text-[var(--color-text-muted)]">
                      {formatLeadTimestamp(lead.timestampMs)}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
