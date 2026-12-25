import { ASSETS, NAV_COPY } from '../../data/content';

interface AdminHeaderProps {
  userEmail?: string | null;
  onSignOut?: () => void;
}

export function AdminHeader({ userEmail, onSignOut }: AdminHeaderProps) {
  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex h-16 max-w-[780px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={ASSETS.logoImage}
            alt=""
            aria-hidden="true"
            width={24}
            height={24}
            className="h-6 w-6 shrink-0 rounded-[4px] object-contain"
          />
          <span className="font-heading truncate text-[19px] font-bold tracking-[-0.01em] text-[var(--color-text-primary)]">
            {NAV_COPY.wordmark}
          </span>
          <span
            aria-hidden="true"
            className="text-[var(--color-border)]"
          >
            /
          </span>
          <span className="type-small truncate text-[var(--color-text-muted)]">
            Launch HQ
          </span>
        </div>

        {userEmail && onSignOut && (
          <div className="flex shrink-0 items-center gap-3">
            <span className="type-small hidden text-[var(--color-text-muted)] sm:inline">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="type-small min-h-[36px] cursor-pointer rounded-[var(--radius)] border border-[var(--color-border)] bg-transparent px-3 py-1.5 font-medium text-[var(--color-text-primary)] transition-opacity duration-150 hover:opacity-80 active:scale-[0.98]"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
