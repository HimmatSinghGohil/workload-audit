import { useCallback, useRef, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import type { PricingTier } from './data/content';
import type { LeadTier } from './utils/leadValidation';
import { AuthProvider, useAuth } from './context/AuthContext';
import { trackAnalyticsEvent } from './services/analytics';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProblemSection } from './components/ProblemSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { SampleVerdictSection } from './components/SampleVerdictSection';
import { BenefitsSection } from './components/BenefitsSection';
import { PricingSection } from './components/PricingSection';
import { FaqSection } from './components/FaqSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { TierCaptureModal } from './components/TierCaptureModal';
import { AdminPage } from './components/admin/AdminPage';
import { SignInPage } from './components/app/SignInPage';
import { AppLayout } from './components/app/AppLayout';
import { AuditsListPage } from './components/app/AuditsListPage';
import { NewAuditPage } from './components/app/NewAuditPage';
import { AuditDetailPage } from './components/app/AuditDetailPage';
import { BillingPage } from './components/app/BillingPage';

function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedTier, setSelectedTier] = useState<{
    tierLabel: LeadTier;
    tier: PricingTier;
  } | null>(null);

  const openFreeAppFlow = useCallback(() => {
    if (user) {
      navigate('/app/new');
    } else {
      navigate('/signin?next=%2Fapp%2Fnew');
    }
  }, [navigate, user]);

  const handleSelectTier = useCallback(
    (tierLabel: LeadTier, tier: PricingTier) => {
      if (tier.id === 'snapshot') {
        openFreeAppFlow();
        return;
      }
      void trackAnalyticsEvent('checkout_clicked', '/', { tier: tierLabel });
      setSelectedTier({ tierLabel, tier });
    },
    [openFreeAppFlow],
  );

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)]">
      <Navbar onCtaClick={openFreeAppFlow} />

      <main>
        <HeroSection
          heroInputRef={heroInputRef}
          onHeroCaptureSuccess={openFreeAppFlow}
        />
        <ProblemSection />
        <HowItWorksSection />
        <SampleVerdictSection />
        <BenefitsSection />
        <PricingSection onSelectTier={handleSelectTier} />
        <FaqSection />
        <FinalCtaSection />
      </main>

      {selectedTier && (
        <TierCaptureModal
          tierLabel={selectedTier.tierLabel}
          tier={selectedTier.tier}
          onClose={() => setSelectedTier(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<AuditsListPage />} />
              <Route path="new" element={<NewAuditPage />} />
              <Route path="audits/:auditId" element={<AuditDetailPage />} />
              <Route path="billing" element={<BillingPage />} />
            </Route>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
