import { useId, useState, type FormEvent, type RefObject } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { EMAIL_CAPTURE_COPY } from '../data/content';
import { trackAnalyticsEvent } from '../services/analytics';
import { submitLead } from '../services/leads';
import type { LeadSource, LeadTier } from '../utils/leadValidation';

interface EmailCaptureFormProps {
  source: LeadSource;
  tier?: LeadTier;
  theme?: 'light' | 'dark';
  inputRef?: RefObject<HTMLInputElement | null>;
  idPrefix: string;
  onSuccess?: () => void;
}

export function EmailCaptureForm({
  source,
  tier,
  theme = 'light',
  inputRef,
  idPrefix,
  onSuccess,
}: EmailCaptureFormProps) {
  const generatedId = useId();
  const emailInputId = `${idPrefix}-email-${generatedId}`;
  const honeypotId = `${idPrefix}-website-${generatedId}`;

  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isDark = theme === 'dark';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      const result = await submitLead({
        email,
        source,
        tier,
        honeypot,
      });

      if (!result.ok) {
        setError(result.error ?? 'Could not save your email. Please try again.');
        return;
      }

      if (!result.droppedByHoneypot) {
        void trackAnalyticsEvent('signup', window.location.pathname, {
          ...(tier ? { tier } : {}),
        });
      }

      setSubmitted(true);
      setEmail('');
      if (onSuccess && !result.droppedByHoneypot) {
        onSuccess();
      }
    } catch {
      setError('Could not reserve your spot right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid={`capture-success-${idPrefix}`}
        className={`rounded-[var(--radius)] border p-6 ${
          isDark
            ? 'border-[var(--color-surface)]/25 bg-[var(--color-surface)]/10 text-[var(--color-text-on-accent)]'
            : 'border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-text-primary)]'
        }`}
      >
        <div className="flex items-start gap-4">
          <span
            className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--color-accent)] text-[var(--color-accent)]"
            aria-hidden="true"
          >
            <Check className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <p className="type-small max-w-[60ch]">{EMAIL_CAPTURE_COPY.successMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      data-testid={`capture-form-${idPrefix}`}
      className="w-full"
    >
      {/* Visually hidden honeypot field — bots fill this, real visitors never see it */}
      <div className="sr-honeypot" aria-hidden="true">
        <label htmlFor={honeypotId}>Company website</label>
        <input
          id={honeypotId}
          name="company_website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <label htmlFor={emailInputId} className="sr-only">
          Work email address
        </label>
        <input
          ref={inputRef}
          id={emailInputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          disabled={submitting}
          maxLength={254}
          placeholder={EMAIL_CAPTURE_COPY.placeholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${emailInputId}-error` : `${emailInputId}-privacy`}
          className={`form-input flex-1 ${
            error
              ? 'border-[var(--color-accent)]'
              : isDark
                ? 'border-[var(--color-surface)]'
                : 'border-[var(--color-border)]'
          }`}
        />

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="btn-primary min-h-[48px] shrink-0"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Reserving…</span>
            </>
          ) : (
            EMAIL_CAPTURE_COPY.ctaLabel
          )}
        </button>
      </div>

      {error && (
        <div
          id={`${emailInputId}-error`}
          role="alert"
          className={`type-small mt-2 flex items-start gap-2 rounded-[var(--radius)] border p-2 font-medium ${
            isDark
              ? 'border-[var(--color-surface)]/30 bg-[var(--color-surface)]/10 text-[var(--color-text-on-accent)]'
              : 'border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-accent)]'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <p
        id={`${emailInputId}-privacy`}
        className={`type-small mt-2 max-w-[60ch] ${
          isDark
            ? 'text-[var(--color-text-on-accent)] opacity-75'
            : 'text-[var(--color-text-muted)]'
        }`}
      >
        {EMAIL_CAPTURE_COPY.privacyNote}
      </p>
    </form>
  );
}
