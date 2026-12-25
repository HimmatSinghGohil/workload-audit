import { PROBLEM_COPY } from '../data/content';
import { Reveal } from './Reveal';

export function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-heading"
      className="section-pad border-t border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div className="section-container">
        <h2 id="problem-heading" className="max-w-[640px] text-[var(--color-text-primary)]">
          {PROBLEM_COPY.headline}
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
          {PROBLEM_COPY.pains.map((pain, index) => (
            <Reveal key={pain} delayMs={index * 50}>
              <div className="pain-accent-border pl-6">
                <p className="type-body max-w-[58ch] text-[var(--color-text-primary)] tabular-nums">
                  {pain}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
