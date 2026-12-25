import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { PRICING_COPY, type PricingTier } from '../data/content';
import { trackAnalyticsEvent } from '../services/analytics';
import type { LeadTier } from '../utils/leadValidation';
import { Reveal } from './Reveal';

interface PricingSectionProps {
  onSelectTier: (tierLabel: LeadTier, tier: PricingTier) => void;
}

const TIER_TO_LEAD_TIER: Record<PricingTier['id'], LeadTier> = {
  snapshot: 'Workload Snapshot (Free)',
  audit: 'Five-Day Workload Audit ($750)',
  watch: 'Workload Watch ($297/mo)',
};

export function PricingSection({ onSelectTier }: PricingSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackedRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || trackedRef.current || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !trackedRef.current) {
          trackedRef.current = true;
          void trackAnalyticsEvent('pricing_viewed', '/');
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="pricing"
      aria-labelledby="pricing-heading"
      className="section-pad scroll-mt-16 border-t border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div className="section-container">
        <h2 id="pricing-heading" className="max-w-[720px] text-[var(--color-text-primary)]">
          {PRICING_COPY.headline}
        </h2>

        <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {PRICING_COPY.tiers.map((tier, index) => (
            <Reveal key={tier.id} delayMs={index * 50} className="flex">
              <article
                className={`${
                  tier.recommended ? 'tier-card-recommended' : 'tier-card-default'
                } relative flex w-full flex-col bg-[var(--color-surface)] p-6 md:p-8`}
              >
                {tier.recommended && (
                  <span className="type-small absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-1 font-semibold text-[var(--color-text-on-accent)]">
                    {PRICING_COPY.recommendedLabel}
                  </span>
                )}

                <div>
                  <h3>{tier.name}</h3>
                  <p
                    className={`font-heading mt-2 text-[40px] font-bold leading-none tabular-nums ${
                      tier.recommended
                        ? 'text-[var(--color-accent)]'
                        : 'text-[var(--color-text-primary)]'
                    }`}
                  >
                    {tier.price}
                  </p>
                  <p className="type-small mt-4 text-[var(--color-text-muted)] lg:min-h-[63px]">
                    {tier.bestFor}
                  </p>
                </div>

                <ul className="m-0 mt-6 flex list-none flex-col gap-4 border-t border-[var(--color-border)] p-0 pt-6">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className="type-body flex items-start gap-2 text-[var(--color-text-primary)]"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-[var(--color-text-primary)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <button
                    type="button"
                    onClick={() => onSelectTier(TIER_TO_LEAD_TIER[tier.id], tier)}
                    className={`${tier.recommended ? 'btn-primary' : 'btn-secondary'} w-full`}
                  >
                    {tier.buttonLabel}
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
