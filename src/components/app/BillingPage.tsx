import { useEffect, useState } from 'react';
import { AlertCircle, Check, Info, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchBillingStatus,
  requestCheckoutIntent,
  type BillingStatus,
} from '../../services/audits';
import type { LeadTier } from '../../utils/leadValidation';

interface PlanOption {
  id: 'audit' | 'watch';
  tierLabel: LeadTier;
  name: string;
  price: string;
  summary: string;
  features: string[];
}

const PAID_PLANS: PlanOption[] = [
  {
    id: 'audit',
    tierLabel: 'Five-Day Workload Audit ($750)',
    name: 'Five-Day Workload Audit',
    price: '$750 one-time',
    summary: 'Full 50-task audit + 45-minute walkthrough call for shops with an active dispatcher or office-admin posting.',
    features: [
      'Up to 50 office tasks mapped and evaluated',
      'Ranked workflow & automation plan with vendor pricing',
      '45-minute walkthrough call with your team',
    ],
  },
  {
    id: 'watch',
    tierLabel: 'Workload Watch ($297/mo)',
    name: 'Workload Watch',
    price: '$297/month',
    summary: 'Ongoing seasonal capacity tracking and quarterly report refreshes for peak-swing HVAC shops.',
    features: [
      'Monthly workload-vs-capacity comparisons',
      'Peak heatwave and shoulder-season reviews',
      'Quarterly recommendation refresh & email support',
    ],
  },
];

export function BillingPage() {
  const { user } = useAuth();
  const [statusLoading, setStatusLoading] = useState(true);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [submittingTier, setSubmittingTier] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatusLoading(true);
    setStatusError(null);
    void fetchBillingStatus()
      .then((res) => {
        if (!cancelled) {
          setBillingStatus(res);
          setStatusLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatusError(
            err instanceof Error
              ? err.message
              : 'Could not verify payment processor configuration.',
          );
          setStatusLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const paymentsEnabled = Boolean(billingStatus?.paymentsEnabled);

  async function handleCheckoutClick(plan: PlanOption) {
    if (!paymentsEnabled || submittingTier) return;
    setSubmittingTier(plan.id);
    setCheckoutError(null);

    try {
      await requestCheckoutIntent(plan.tierLabel);
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : 'Online payment checkout is not enabled on this server.',
      );
    } finally {
      setSubmittingTier(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
          Account &amp; Plan
        </p>
        <h1 className="font-heading mt-1 text-[30px] font-bold leading-[1.15] text-[var(--color-text-primary)]">
          Plan &amp; Billing
        </h1>
      </div>

      <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          Current Workspace Access
        </p>
        <p className="font-heading mt-1 text-[24px] font-bold text-[var(--color-text-primary)]">
          Workload Snapshot — Free Beta
        </p>
        <p className="type-small mt-1 text-[var(--color-text-muted)]">
          Signed in as {user?.email}. You can save five-day workload drafts, generate analyses, and export reports at no charge while payment processing is unconfigured.
        </p>
      </section>

      {/* Live server payment configuration banner */}
      {statusLoading ? (
        <div className="flex items-center gap-2.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          <span>Checking server payment processor status…</span>
        </div>
      ) : statusError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-primary)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" strokeWidth={1.75} aria-hidden="true" />
          <span>{statusError}</span>
        </div>
      ) : !paymentsEnabled ? (
        <section
          aria-label="Payment configuration status"
          className="flex items-start gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              Online Checkout: Not configured
            </p>
            <p className="type-small text-[var(--color-text-muted)]">
              Online payment processing (Stripe or Polar) is not configured on this server. Paid checkout buttons are disabled and no charges or subscriptions can be processed.
            </p>
          </div>
        </section>
      ) : null}

      {checkoutError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] p-4 text-[14px] text-[var(--color-text-primary)]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{checkoutError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {PAID_PLANS.map((plan) => {
          const isBusy = submittingTier === plan.id;
          const isDisabled = statusLoading || !paymentsEnabled || Boolean(submittingTier);

          return (
            <article
              key={plan.id}
              className="flex flex-col rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-[22px] font-bold text-[var(--color-text-primary)]">
                  {plan.name}
                </h2>
                {!statusLoading && !paymentsEnabled && (
                  <span className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                    Not configured
                  </span>
                )}
              </div>

              <p className="font-heading mt-1.5 text-[32px] font-bold leading-none text-[var(--color-text-primary)] tabular-nums">
                {plan.price}
              </p>
              <p className="type-small mt-3 text-[var(--color-text-muted)]">
                {plan.summary}
              </p>

              <ul className="mt-5 flex flex-col gap-2.5 border-t border-[var(--color-border)] pt-5">
                {plan.features.map((feat) => (
                  <li key={feat} className="type-small flex items-start gap-2 text-[var(--color-text-primary)]">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-6">
                <button
                  type="button"
                  onClick={() => void handleCheckoutClick(plan)}
                  disabled={isDisabled}
                  className="btn-secondary w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {statusLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                      <span>Checking availability…</span>
                    </>
                  ) : !paymentsEnabled ? (
                    <>
                      <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Checkout unavailable — Not configured</span>
                    </>
                  ) : isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                      <span>Checking checkout…</span>
                    </>
                  ) : (
                    <span>Continue to checkout</span>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
