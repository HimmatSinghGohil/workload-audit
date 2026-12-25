import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { WELCOME_EMAILS } from '../../data/hqContent';
import { formatWelcomeEmailForCopy } from '../../utils/hqMetrics';

export function WelcomeEmailsSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    }
  }

  return (
    <section aria-labelledby="hq-emails-heading" className="space-y-6">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          03 / Welcome emails
        </p>
        <h2
          id="hq-emails-heading"
          className="font-heading text-[26px] font-bold leading-[1.2] text-[var(--color-text-primary)]"
        >
          Three-email sequence
        </h2>
      </div>

      <div className="space-y-4">
        {WELCOME_EMAILS.map((email) => {
          const copyText = formatWelcomeEmailForCopy(email.subjectOptions, email.body);
          const isCopied = copiedId === email.id;

          return (
            <article
              key={email.id}
              className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                {email.caption}
              </p>

              <div className="mt-4 max-w-[75ch] space-y-4 text-[16px] leading-[1.6] text-[var(--color-text-primary)]">
                <div className="space-y-1">
                  <p>
                    <span className="text-[var(--color-text-muted)]">Subject A: </span>
                    <span className="font-medium">{email.subjectOptions[0]}</span>
                  </p>
                  <p>
                    <span className="text-[var(--color-text-muted)]">Subject B: </span>
                    <span className="font-medium">{email.subjectOptions[1]}</span>
                  </p>
                </div>

                <div className="whitespace-pre-line">{email.body}</div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => void handleCopy(email.id, copyText)}
                  className="btn-primary px-5 py-2.5"
                >
                  {isCopied ? (
                    <>
                      <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={16} strokeWidth={1.75} aria-hidden="true" />
                      Copy email
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
