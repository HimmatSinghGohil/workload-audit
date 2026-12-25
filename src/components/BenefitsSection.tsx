import {
  Calculator,
  Clock,
  Gauge,
  Handshake,
  Plug,
  Thermometer,
} from 'lucide-react';
import { BENEFITS_COPY, type BenefitIconKey } from '../data/content';
import { Reveal } from './Reveal';

function BenefitIcon({ icon }: { icon: BenefitIconKey }) {
  const props = {
    className: 'h-6 w-6 text-[var(--color-text-primary)]',
    strokeWidth: 1.75,
    fill: 'none',
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'gauge':
      return <Gauge {...props} />;
    case 'calculator':
      return <Calculator {...props} />;
    case 'plug':
      return <Plug {...props} />;
    case 'handshake':
      return <Handshake {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'thermometer':
      return <Thermometer {...props} />;
  }
}

export function BenefitsSection() {
  return (
    <section
      aria-labelledby="benefits-heading"
      className="section-pad border-t border-[var(--color-border)] bg-[var(--color-background)]"
    >
      <div className="section-container">
        <h2 id="benefits-heading" className="max-w-[640px] text-[var(--color-text-primary)]">
          {BENEFITS_COPY.headline}
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {BENEFITS_COPY.items.map((item, index) => (
            <Reveal key={item.title} delayMs={index * 40} className="flex">
              <article className="flex w-full flex-col gap-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                <BenefitIcon icon={item.icon} />
                <h3>{item.title}</h3>
                <p className="type-body max-w-[56ch] text-[var(--color-text-muted)]">
                  {item.body}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
