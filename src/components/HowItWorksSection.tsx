import { HOW_IT_WORKS_COPY } from '../data/content';
import { Reveal } from './Reveal';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="section-pad scroll-mt-16 border-t border-[var(--color-border)] bg-[var(--color-background)]"
    >
      <div className="section-container">
        <h2 id="how-it-works-heading" className="max-w-[640px] text-[var(--color-text-primary)]">
          {HOW_IT_WORKS_COPY.headline}
        </h2>

        <ol className="mt-12 grid list-none grid-cols-1 gap-8 p-0 md:grid-cols-3 md:gap-12">
          {HOW_IT_WORKS_COPY.steps.map((step, index) => (
            <li key={step.number}>
              <Reveal delayMs={index * 60} className="flex flex-col gap-4 border-t border-[var(--color-border)] pt-6">
                <span className="font-heading text-[28px] font-bold leading-none text-[var(--color-accent)] tabular-nums">
                  {step.number}
                </span>
                <h3>{step.title}</h3>
                <p className="type-body max-w-[56ch] text-[var(--color-text-muted)]">
                  {step.body}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
