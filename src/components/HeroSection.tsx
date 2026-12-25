import { useState, type RefObject } from 'react';
import { FileText } from 'lucide-react';
import { ASSETS, HERO_COPY } from '../data/content';
import { EmailCaptureForm } from './EmailCaptureForm';
import { Reveal } from './Reveal';

interface HeroSectionProps {
  heroInputRef: RefObject<HTMLInputElement | null>;
  onHeroCaptureSuccess?: () => void;
}

export function HeroSection({ heroInputRef, onHeroCaptureSuccess }: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      id="hero-capture"
      className="section-pad scroll-mt-16 bg-[var(--color-background)]"
    >
      <div className="section-container grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.12fr_0.88fr]">
        <div className="flex flex-col gap-6">
          <Reveal immediate delayMs={0}>
            <h1 className="max-w-[580px] text-[var(--color-text-primary)]">
              {HERO_COPY.headline}
            </h1>
          </Reveal>

          <Reveal immediate delayMs={50}>
            <p className="type-body max-w-[54ch] text-[var(--color-text-muted)]">
              {HERO_COPY.subheadline}
            </p>
          </Reveal>

          <Reveal immediate delayMs={100} className="max-w-[560px]">
            <EmailCaptureForm
              source="hero"
              inputRef={heroInputRef}
              idPrefix="hero"
              onSuccess={onHeroCaptureSuccess}
            />
          </Reveal>

          <Reveal immediate delayMs={150}>
            <p className="type-small max-w-[58ch] border-t border-[var(--color-border)] pt-4 text-[var(--color-text-muted)] tabular-nums">
              {HERO_COPY.credibilityLine}
            </p>
          </Reveal>
        </div>

        <Reveal immediate delayMs={120} className="w-full">
          {!imageFailed ? (
            <img
              src={ASSETS.heroImage}
              alt={HERO_COPY.imageAlt}
              width={1200}
              height={900}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="aspect-[4/3] w-full rounded-[var(--radius)] border border-[var(--color-border)] object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
              <FileText
                className="h-10 w-10 text-[var(--color-text-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p className="type-small max-w-[36ch] text-[var(--color-text-muted)]">
                One-page Workload Audit verdict comparing dispatcher payroll against existing software automation.
              </p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
