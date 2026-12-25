import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ASSETS, NAV_COPY } from '../data/content';

interface NavbarProps {
  onCtaClick: () => void;
}

export function Navbar({ onCtaClick }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-background)]">
      <div className="section-container flex h-16 items-center justify-between gap-4 md:gap-8">
        <a href="#" className="nav-brand-link shrink-0 whitespace-nowrap">
          <img
            src={ASSETS.logoImage}
            alt="Workload Audit manifold gauge emblem"
            width={24}
            height={24}
            referrerPolicy="no-referrer"
            className="h-6 w-6 shrink-0 object-contain mix-blend-multiply"
          />
          <span className="font-heading text-[22px] font-bold leading-none tracking-tight text-[var(--color-text-primary)]">
            {NAV_COPY.wordmark}
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {NAV_COPY.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link type-small shrink-0 whitespace-nowrap font-medium"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onCtaClick}
            className="btn-primary hidden sm:inline-flex"
          >
            {NAV_COPY.ctaLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="icon-btn md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] md:hidden">
          <div className="section-container flex flex-col gap-4 py-4">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
              {NAV_COPY.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="nav-link type-body font-medium text-[var(--color-text-primary)]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onCtaClick();
              }}
              className="btn-primary w-full"
            >
              {NAV_COPY.ctaLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
