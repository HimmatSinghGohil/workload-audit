import { ASSETS, FINAL_CTA_COPY, NAV_COPY } from '../data/content';
import { EmailCaptureForm } from './EmailCaptureForm';

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="bg-[var(--color-text-primary)] text-[var(--color-text-on-accent)]"
    >
      <div className="section-container section-pad">
        <div className="max-w-[680px]">
          <h2 id="final-cta-heading" className="ink-heading">
            {FINAL_CTA_COPY.headline}
          </h2>

          <p className="type-body mt-4 max-w-[60ch] text-[var(--color-text-on-accent)] opacity-85">
            {FINAL_CTA_COPY.riskReversal}
          </p>

          <div className="mt-8 max-w-[560px]">
            <EmailCaptureForm
              source="final_cta"
              theme="dark"
              idPrefix="final-cta"
            />
          </div>
        </div>
      </div>

      <footer className="border-t border-[var(--color-surface)]/15">
        <div className="section-container flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
          <a
            href="#"
            className="footer-link inline-flex shrink-0 items-center gap-2 whitespace-nowrap opacity-100"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--color-surface)] p-0.5">
              <img
                src={ASSETS.logoImage}
                alt="Workload Audit manifold gauge emblem"
                width={24}
                height={24}
                referrerPolicy="no-referrer"
                className="h-6 w-6 object-contain"
              />
            </span>
            <span className="font-heading text-[20px] font-bold leading-none tracking-tight text-[var(--color-text-on-accent)]">
              {NAV_COPY.wordmark}
            </span>
          </a>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
            {NAV_COPY.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="footer-link type-small"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="type-small text-[var(--color-text-on-accent)] opacity-70">
            © 2026 Workload Audit
          </p>
        </div>
      </footer>
    </section>
  );
}
