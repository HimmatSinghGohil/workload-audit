import { useEffect } from 'react';
import {
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { ClipboardList, CreditCard, FilePlus2, LogOut } from 'lucide-react';
import { ASSETS, NAV_COPY } from '../../data/content';
import { useAuth } from '../../context/AuthContext';

function getAreaTitle(pathname: string): string {
  if (pathname.startsWith('/app/new')) return 'Five-Day Assessment';
  if (pathname.startsWith('/app/audits/')) return 'Audit Report';
  if (pathname.startsWith('/app/billing')) return 'Plan & Billing';
  return 'Saved Audits';
}

const SIDEBAR_ITEMS = [
  { to: '/app', label: 'Saved Audits', end: true, icon: ClipboardList },
  { to: '/app/new', label: 'New Assessment', end: false, icon: FilePlus2 },
  { to: '/app/billing', label: 'Plan & Billing', end: false, icon: CreditCard },
] as const;

export function AppLayout() {
  const { user, authLoading, signOutUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const areaTitle = getAreaTitle(location.pathname);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${areaTitle} — Workload Audit`;
    return () => {
      document.title = previousTitle;
    };
  }, [areaTitle]);

  if (authLoading) {
    return (
      <div className="ops-dark min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)]">
        <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-2.5 px-4 sm:px-6">
            <img
              src={ASSETS.logoImage}
              alt=""
              aria-hidden="true"
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-[4px] object-contain"
            />
            <span className="font-heading text-[19px] font-bold tracking-[-0.01em]">
              {NAV_COPY.wordmark}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-[640px] px-4 py-16">
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <p className="type-small text-[var(--color-text-muted)]">
              Checking your session…
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    const target = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/signin?next=${target}`} replace />;
  }

  async function handleSignOut() {
    await signOutUser();
    navigate('/signin', { replace: true });
  }

  return (
    <div className="ops-dark min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)]">
      {/* Compact single app header — dark navy operations chrome */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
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
            <span aria-hidden="true" className="text-[var(--color-border)]">
              /
            </span>
            <span className="type-small truncate text-[var(--color-text-muted)]">
              {areaTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="type-small hidden max-w-[220px] truncate text-[var(--color-text-muted)] sm:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="type-small inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-muted)] active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile tab bar */}
      <nav
        aria-label="Workspace navigation"
        className="border-b border-[var(--color-border)] bg-[var(--color-surface)] md:hidden"
      >
        <div className="mx-auto flex max-w-[1120px] gap-1.5 overflow-x-auto px-4 py-2">
          {SIDEBAR_ITEMS.map(({ to, label, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `type-small inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-[var(--radius)] px-3 py-2 font-medium transition-colors ${
                  isActive
                    ? 'border border-[var(--color-accent)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]'
                    : 'border border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Main shell: desktop sidebar + active route content */}
      <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:grid-cols-[224px_minmax(0,1fr)] md:py-10">
        <aside className="hidden md:block">
          <nav aria-label="Workspace sidebar" className="sticky top-24 flex flex-col gap-1.5">
            {SIDEBAR_ITEMS.map(({ to, label, end, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `type-small flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius)] border px-3.5 py-2.5 font-medium transition-colors ${
                    isActive
                      ? 'border-[var(--color-accent)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]'
                      : 'border-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'
                  }`
                }
              >
                <Icon
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
