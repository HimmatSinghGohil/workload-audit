import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { ASSETS, NAV_COPY } from '../../data/content';
import { useAuth } from '../../context/AuthContext';

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/app';
  }
  return raw;
}

export function SignInPage() {
  const { user, authLoading, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = sanitizeNextPath(searchParams.get('next'));

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Sign in — Workload Audit';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(nextPath, { replace: true });
    }
  }, [authLoading, user, nextPath, navigate]);

  async function handleSignIn() {
    if (signingIn) return;
    setSigningIn(true);
    setError(null);
    try {
      await signInWithGoogle();
      navigate(nextPath, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!/popup-closed-by-user/i.test(msg)) {
        setError('Could not complete Google sign-in. Allow popups for this site and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="ops-dark min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-16 max-w-[960px] items-center justify-between px-4 sm:px-6">
          <Link to="/" className="nav-brand-link">
            <img
              src={ASSETS.logoImage}
              alt=""
              aria-hidden="true"
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-[4px] object-contain"
            />
            <span className="font-heading text-[20px] font-bold tracking-[-0.01em] text-[var(--color-text-primary)]">
              {NAV_COPY.wordmark}
            </span>
          </Link>

          <Link
            to="/"
            className="type-small text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
          >
            Back to overview
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[540px] px-4 py-14 sm:px-6 sm:py-20">
        <section
          aria-labelledby="signin-heading"
          className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
        >
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-accent)]">
            Operations Workspace
          </p>
          <h1
            id="signin-heading"
            className="font-heading mt-2 text-[28px] font-bold leading-[1.15] text-[var(--color-text-primary)]"
          >
            Sign in to run your five-day workload audit
          </h1>
          <p className="mt-3 text-[15px] leading-[1.6] text-[var(--color-text-muted)]">
            Log five weekdays of office tasks, save drafts as you go, and compare hiring, part-time support, outsourcing, workflow fixes, or automation under your own assumptions.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-background)] p-3 text-[14px] text-[var(--color-text-primary)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={signingIn || authLoading}
              className="btn-primary w-full min-h-[48px]"
            >
              {signingIn || authLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                  <span>{authLoading ? 'Checking session…' : 'Opening Google sign-in…'}</span>
                </>
              ) : (
                'Sign in with Google'
              )}
            </button>
          </div>

          <div className="mt-6 flex items-start gap-2.5 border-t border-[var(--color-border)] pt-5 text-[13px] leading-[1.55] text-[var(--color-text-muted)]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              Private to your account. No employee keystroke tracking, no spyware, and no live access required to ServiceTitan, Housecall Pro, Jobber, or QuickBooks.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
