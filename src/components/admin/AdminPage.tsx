import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../../firebase';
import {
  DEFAULT_CHECKLIST,
  type ChecklistKey,
  type ChecklistState,
} from '../../data/hqContent';
import {
  claimOrLoadHqSettings,
  saveHqSettingsPatch,
  signInWithGoogle,
  signOutAdmin,
  subscribeToLeads,
} from '../../services/hq';
import {
  sanitizeLiveUrl,
  sanitizeVisitorsInput,
  type LeadRecord,
} from '../../utils/hqMetrics';
import { AdminHeader } from './AdminHeader';
import { SignupsSection } from './SignupsSection';
import { LaunchKitSection } from './LaunchKitSection';
import { WelcomeEmailsSection } from './WelcomeEmailsSection';
import { ChecklistSection } from './ChecklistSection';
import { VerdictSection } from './VerdictSection';

type AccessState = 'loading_auth' | 'signed_out' | 'checking_owner' | 'owner' | 'denied';

export function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [accessState, setAccessState] = useState<AccessState>('loading_auth');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  const [liveUrl, setLiveUrl] = useState('');
  const [visitorsInput, setVisitorsInput] = useState('');
  const [checklist, setChecklist] = useState<ChecklistState>({ ...DEFAULT_CHECKLIST });

  const [savingUrl, setSavingUrl] = useState(false);
  const [savingVisitors, setSavingVisitors] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const lastSavedUrlRef = useRef('');
  const lastSavedVisitorsRef = useRef(0);
  const urlTimerRef = useRef<number | null>(null);
  const visitorsTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Launch HQ — Workload Audit';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setAccessState('signed_out');
        setLeads([]);
        setLeadsLoading(true);
        setLeadsError(null);
        return;
      }

      setAccessState('checking_owner');
      void claimOrLoadHqSettings(nextUser)
        .then((result) => {
          if (result.status === 'denied') {
            setAccessState('denied');
            return;
          }
          setLiveUrl(result.settings.liveUrl);
          lastSavedUrlRef.current = result.settings.liveUrl;
          setVisitorsInput(result.settings.visitors > 0 ? String(result.settings.visitors) : '');
          lastSavedVisitorsRef.current = result.settings.visitors;
          setChecklist(result.settings.checklist);
          setAccessState('owner');
        })
        .catch((err) => {
          setAuthError(err instanceof Error ? err.message : 'Unable to verify Launch HQ access.');
          setAccessState('denied');
        });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (accessState !== 'owner') return undefined;

    setLeadsLoading(true);
    setLeadsError(null);
    const unsubscribe = subscribeToLeads(
      (nextLeads) => {
        setLeads(nextLeads);
        setLeadsLoading(false);
      },
      (err) => {
        setLeadsError(err.message);
        setLeadsLoading(false);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [accessState]);

  useEffect(() => {
    return () => {
      if (urlTimerRef.current !== null) window.clearTimeout(urlTimerRef.current);
      if (visitorsTimerRef.current !== null) window.clearTimeout(visitorsTimerRef.current);
    };
  }, []);

  const persistLiveUrl = useCallback(async (raw: string) => {
    const cleaned = sanitizeLiveUrl(raw);
    if (cleaned === lastSavedUrlRef.current) return;
    setSavingUrl(true);
    setSaveError(null);
    try {
      await saveHqSettingsPatch({ liveUrl: cleaned });
      lastSavedUrlRef.current = cleaned;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save live URL.');
    } finally {
      setSavingUrl(false);
    }
  }, []);

  const persistVisitors = useCallback(async (raw: string) => {
    const nextNum = sanitizeVisitorsInput(raw);
    if (nextNum === lastSavedVisitorsRef.current) return;
    setSavingVisitors(true);
    setSaveError(null);
    try {
      await saveHqSettingsPatch({ visitors: nextNum });
      lastSavedVisitorsRef.current = nextNum;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save visitor count.');
    } finally {
      setSavingVisitors(false);
    }
  }, []);

  const handleLiveUrlChange = useCallback(
    (next: string) => {
      setLiveUrl(next);
      if (urlTimerRef.current !== null) window.clearTimeout(urlTimerRef.current);
      urlTimerRef.current = window.setTimeout(() => {
        void persistLiveUrl(next);
      }, 1000);
    },
    [persistLiveUrl],
  );

  const handleLiveUrlBlur = useCallback(() => {
    if (urlTimerRef.current !== null) {
      window.clearTimeout(urlTimerRef.current);
      urlTimerRef.current = null;
    }
    void persistLiveUrl(liveUrl);
  }, [liveUrl, persistLiveUrl]);

  const handleVisitorsChange = useCallback(
    (raw: string) => {
      const cleanedDisplay = raw.replace(/[^\d]/g, '').slice(0, 8);
      setVisitorsInput(cleanedDisplay);
      if (visitorsTimerRef.current !== null) window.clearTimeout(visitorsTimerRef.current);
      visitorsTimerRef.current = window.setTimeout(() => {
        void persistVisitors(cleanedDisplay);
      }, 1000);
    },
    [persistVisitors],
  );

  const handleVisitorsBlur = useCallback(() => {
    if (visitorsTimerRef.current !== null) {
      window.clearTimeout(visitorsTimerRef.current);
      visitorsTimerRef.current = null;
    }
    void persistVisitors(visitorsInput);
  }, [visitorsInput, persistVisitors]);

  const handleToggleChecklist = useCallback(
    (key: ChecklistKey) => {
      const previous = checklist;
      const next: ChecklistState = {
        ...previous,
        [key]: !previous[key],
      };
      setChecklist(next);
      setSaveError(null);
      void saveHqSettingsPatch({ checklist: next }).catch((err) => {
        setChecklist(previous);
        setSaveError(err instanceof Error ? err.message : 'Could not save checklist change.');
      });
    },
    [checklist],
  );

  const handleGoogleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!/popup-closed-by-user/i.test(message)) {
        setAuthError(message);
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(() => {
    setAuthError(null);
    void signOutAdmin();
  }, []);

  const visitorsNumeric = sanitizeVisitorsInput(visitorsInput);

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)]">
      <AdminHeader
        userEmail={user?.email ?? null}
        onSignOut={user ? handleSignOut : undefined}
      />

      <main className="mx-auto max-w-[780px] px-4 py-10 sm:px-6 sm:py-12">
        {(accessState === 'loading_auth' || accessState === 'checking_owner') && (
          <section className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              Launch HQ
            </p>
            <p className="mt-3 text-[16px] leading-[1.6] text-[var(--color-text-muted)]">
              {accessState === 'loading_auth'
                ? 'Checking session…'
                : 'Verifying owner access…'}
            </p>
          </section>
        )}

        {accessState === 'signed_out' && (
          <section
            aria-labelledby="hq-signin-heading"
            className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              Private dashboard
            </p>
            <h1
              id="hq-signin-heading"
              className="font-heading mt-2 text-[28px] font-bold leading-[1.15] text-[var(--color-text-primary)]"
            >
              Sign in to Launch HQ
            </h1>
            <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.6] text-[var(--color-text-muted)]">
              Sign in with Google to view live signups, copy launch posts and welcome emails, and track your validation verdict. The first account to sign in claims ownership; all other accounts are blocked.
            </p>

            {authError && (
              <p role="alert" className="mt-4 text-[14px] text-[var(--color-text-primary)]">
                {authError}
              </p>
            )}

            <div className="mt-6">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={signingIn}
                className="btn-primary"
              >
                {signingIn ? 'Opening Google sign-in…' : 'Sign in with Google'}
              </button>
            </div>
          </section>
        )}

        {accessState === 'denied' && (
          <section
            aria-labelledby="hq-denied-heading"
            className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              Access restricted
            </p>
            <h1
              id="hq-denied-heading"
              className="font-heading mt-2 text-[28px] font-bold leading-[1.15] text-[var(--color-text-primary)]"
            >
              This Launch HQ is claimed by another account
            </h1>
            <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.6] text-[var(--color-text-muted)]">
              Only the owner account that first claimed this dashboard can read signups or update launch settings. Sign out and switch to the owner Google account.
            </p>
            {authError && (
              <p role="alert" className="mt-4 text-[14px] text-[var(--color-text-muted)]">
                {authError}
              </p>
            )}
            <div className="mt-6">
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-secondary"
              >
                Sign out
              </button>
            </div>
          </section>
        )}

        {accessState === 'owner' && (
          <div className="space-y-12">
            {saveError && (
              <p
                role="alert"
                className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-[14px] text-[var(--color-text-primary)]"
              >
                {saveError}
              </p>
            )}

            <SignupsSection
              leads={leads}
              loading={leadsLoading}
              error={leadsError}
            />

            <LaunchKitSection
              liveUrl={liveUrl}
              onLiveUrlChange={handleLiveUrlChange}
              onLiveUrlBlur={handleLiveUrlBlur}
              savingUrl={savingUrl}
            />

            <WelcomeEmailsSection />

            <ChecklistSection
              checklist={checklist}
              onToggle={handleToggleChecklist}
            />

            <VerdictSection
              signupsCount={leads.length}
              visitorsInput={visitorsInput}
              visitorsNumeric={visitorsNumeric}
              onVisitorsChange={handleVisitorsChange}
              onVisitorsBlur={handleVisitorsBlur}
              savingVisitors={savingVisitors}
            />
          </div>
        )}
      </main>
    </div>
  );
}
