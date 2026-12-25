import { computeLaunchVerdict } from '../../utils/hqMetrics';

interface VerdictSectionProps {
  signupsCount: number;
  visitorsInput: string;
  visitorsNumeric: number;
  onVisitorsChange: (raw: string) => void;
  onVisitorsBlur: () => void;
  savingVisitors: boolean;
}

export function VerdictSection({
  signupsCount,
  visitorsInput,
  visitorsNumeric,
  onVisitorsChange,
  onVisitorsBlur,
  savingVisitors,
}: VerdictSectionProps) {
  const verdict = computeLaunchVerdict(signupsCount, visitorsNumeric);

  return (
    <section aria-labelledby="hq-verdict-heading" className="space-y-4">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          05 / Verdict
        </p>
        <h2
          id="hq-verdict-heading"
          className="font-heading text-[26px] font-bold leading-[1.2] text-[var(--color-text-primary)]"
        >
          Read the numbers
        </h2>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
        <div>
          <label
            htmlFor="hq-visitors"
            className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]"
          >
            Approximate visitors
          </label>
          <input
            id="hq-visitors"
            type="text"
            inputMode="numeric"
            value={visitorsInput}
            onChange={(e) => onVisitorsChange(e.target.value)}
            onBlur={onVisitorsBlur}
            placeholder="e.g. 100"
            className="form-input mt-2 max-w-[240px] border-[var(--color-border)] tabular-nums"
          />
          <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">
            {savingVisitors
              ? 'Saving…'
              : `Formula: ${signupsCount} signups ÷ ${visitorsNumeric > 0 ? visitorsNumeric : 'visitors'}.`}
          </p>
        </div>

        <div className="mt-6 border-t border-[var(--color-border)] pt-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Verdict
          </p>

          {verdict.band === 'empty' ? (
            <p className="mt-3 max-w-[75ch] text-[16px] leading-[1.6] text-[var(--color-text-muted)]">
              Enter your approximate visitor count above to compute conversion rate and see your verdict.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              <p className="font-heading tabular-nums text-[36px] font-bold leading-none text-[var(--color-accent)]">
                {verdict.conversionRatePct}%
              </p>
              <p className="max-w-[75ch] text-[18px] font-semibold leading-[1.5] text-[var(--color-accent)]">
                {verdict.verdictText}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
