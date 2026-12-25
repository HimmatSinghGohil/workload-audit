import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { PricingTier } from '../data/content';
import type { LeadTier } from '../utils/leadValidation';
import { EmailCaptureForm } from './EmailCaptureForm';

interface TierCaptureModalProps {
  tierLabel: LeadTier;
  tier: PricingTier;
  onClose: () => void;
}

export function TierCaptureModal({
  tierLabel,
  tier,
  onClose,
}: TierCaptureModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tier-modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-text-primary)]/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-enter w-full max-w-[540px] rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <p className="type-small font-semibold text-[var(--color-accent)]">
              {tier.name} · {tier.price}
            </p>
            <h2 id="tier-modal-heading" className="mt-2 text-[var(--color-text-primary)]">
              Reserve your spot — pay nothing today.
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservation form"
            className="icon-btn shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <p className="type-body mt-4 max-w-[54ch] text-[var(--color-text-muted)]">
          Online checkout is coming soon — pay nothing today. Leave your email and we&apos;ll reserve your spot for {tierLabel} and send your founding access link.
        </p>

        <div className="mt-6">
          <EmailCaptureForm
            source="pricing_tier"
            tier={tierLabel}
            inputRef={inputRef}
            idPrefix={`tier-${tier.id}`}
          />
        </div>
      </div>
    </div>
  );
}
