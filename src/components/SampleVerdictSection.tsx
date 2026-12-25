import { SAMPLE_VERDICT_COPY } from '../data/content';
import { EmailCaptureForm } from './EmailCaptureForm';
import { Reveal } from './Reveal';

export function SampleVerdictSection() {
  const { leftCard, rightCard } = SAMPLE_VERDICT_COPY;

  return (
    <section
      id="sample-verdict"
      aria-labelledby="sample-verdict-heading"
      className="section-pad scroll-mt-16 border-t border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div className="section-container">
        <div className="max-w-[640px]">
          <h2 id="sample-verdict-heading" className="text-[var(--color-text-primary)]">
            {SAMPLE_VERDICT_COPY.headline}
          </h2>
          <p className="type-body mt-4 max-w-[60ch] text-[var(--color-text-muted)] tabular-nums">
            {SAMPLE_VERDICT_COPY.intro}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          {/* LEFT CARD — Plain intake log */}
          <Reveal delayMs={0} className="flex lg:col-span-5">
            <article className="flex w-full flex-col justify-between rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] p-6 md:p-8">
              <div>
                <div className="border-b border-[var(--color-border)] pb-4">
                  <h3 className="text-[var(--color-text-primary)]">{leftCard.label}</h3>
                </div>

                <dl className="mt-6 flex flex-col gap-4">
                  <div className="border-b border-[var(--color-border)] pb-4">
                    <dt className="type-small font-semibold text-[var(--color-text-primary)]">
                      {leftCard.shopLabel}
                    </dt>
                    <dd className="type-body mt-2 text-[var(--color-text-muted)] tabular-nums">
                      {leftCard.shopValue}
                    </dd>
                  </div>

                  <div className="border-b border-[var(--color-border)] pb-4">
                    <dt className="type-small font-semibold text-[var(--color-text-primary)]">
                      {leftCard.softwareLabel}
                    </dt>
                    <dd className="type-body mt-2 text-[var(--color-text-muted)]">
                      {leftCard.softwareValue}
                    </dd>
                  </div>

                  <div>
                    <dt className="type-small font-semibold text-[var(--color-text-primary)]">
                      {leftCard.logLabel}
                    </dt>
                    <dd className="mt-2">
                      <ul className="m-0 flex list-none flex-col gap-2 p-0">
                        {leftCard.logItems.map((item) => (
                          <li
                            key={item}
                            className="type-body flex items-start gap-2 text-[var(--color-text-primary)] tabular-nums"
                          >
                            <span aria-hidden="true" className="text-[var(--color-text-muted)]">
                              •
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 border-t border-[var(--color-border)] pt-4">
                <p className="type-body text-[var(--color-text-primary)] tabular-nums">
                  <span className="font-semibold">{leftCard.totalLabel}</span>{' '}
                  <span className="font-bold text-[var(--color-accent)]">
                    {leftCard.totalHighlight}
                  </span>{' '}
                  <span className="text-[var(--color-text-muted)]">{leftCard.totalSuffix}</span>
                </p>
              </div>
            </article>
          </Reveal>

          {/* RIGHT CARD — Printed one-page report with copper stamp box */}
          <Reveal delayMs={60} className="flex lg:col-span-7">
            <article className="flex w-full flex-col rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 md:p-8">
              <div className="border-b border-[var(--color-border)] pb-4">
                <h3 className="text-[var(--color-text-primary)]">{rightCard.label}</h3>
              </div>

              {/* Copper stamp-style verdict box */}
              <div className="verdict-stamp mt-6 p-4 md:p-6">
                <p className="type-body font-semibold text-[var(--color-text-primary)] tabular-nums">
                  <span className="font-heading mr-2 text-[22px] font-bold tracking-wide text-[var(--color-accent)]">
                    {rightCard.verdictStampLead}
                  </span>{' '}
                  {rightCard.verdictStampRest}
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-6">
                <div>
                  <p className="type-body max-w-[60ch] text-[var(--color-text-primary)] tabular-nums">
                    <span className="font-semibold">{rightCard.whyLabel}</span>{' '}
                    {rightCard.whyBody}
                  </p>
                </div>

                <div className="border-t border-[var(--color-border)] pt-4">
                  <p className="type-small font-semibold text-[var(--color-text-primary)]">
                    {rightCard.planLabel}
                  </p>
                  <ol className="m-0 mt-2 flex list-none flex-col gap-4 p-0">
                    {rightCard.planItems.map((item, idx) => (
                      <li
                        key={item}
                        className="type-body flex items-start gap-2 text-[var(--color-text-primary)] tabular-nums"
                      >
                        <span className="shrink-0 font-bold text-[var(--color-accent)]">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="border-t border-[var(--color-border)] pt-4">
                  <p className="type-body max-w-[60ch] text-[var(--color-text-primary)] tabular-nums">
                    <span className="font-semibold">{rightCard.mathLabel}</span>{' '}
                    {rightCard.mathBody}
                  </p>
                </div>

                <div className="border-t border-[var(--color-border)] pt-4">
                  <p className="type-body max-w-[60ch] text-[var(--color-text-primary)] tabular-nums">
                    <span className="font-semibold">{rightCard.roadmapLabel}</span>{' '}
                    {rightCard.roadmapBody}
                  </p>
                </div>
              </div>
            </article>
          </Reveal>
        </div>

        {/* Post-verdict email capture immediately after Sample Verdict */}
        <div className="mt-12 border-t border-[var(--color-border)] pt-12">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <p className="type-body max-w-[46ch] font-medium text-[var(--color-text-primary)]">
                {SAMPLE_VERDICT_COPY.postVerdictPrompt}
              </p>
            </div>
            <div className="lg:col-span-7">
              <EmailCaptureForm source="sample_verdict" idPrefix="verdict" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
