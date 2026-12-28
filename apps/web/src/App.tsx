import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/Toast';
import { useAuth } from './data/auth';
import { useAppState } from './data/store';
import { useSync } from './data/sync';
import { getLang, setLang, useLang } from './lib/i18n';
import { AddFood } from './pages/AddFood';
import { Loading, Login, ResetPassword, Signup, UpdatePassword, Welcome } from './pages/Auth';
import { Diary } from './pages/Diary';
import { Credits, Disclaimer, Faq, HowWeCalculate, Privacy } from './pages/Info';
import { Report } from './pages/Report';
import { Me } from './pages/Me';
import { Onboarding } from './pages/Onboarding';
import { Progress } from './pages/Progress';
import { Today } from './pages/Today';

/** A new page starts at the top. Back/forward keeps the place, and #links scroll to their section. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== 'POP' && !hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Where a visitor without a profile on this device should go. */
function useEntryRoute(): 'loading' | '/onboarding' | '/welcome' {
  const auth = useAuth();
  const sync = useSync();
  if (auth.status === 'loading') return 'loading';
  if (auth.status === 'signedIn') return sync.ready ? '/onboarding' : 'loading';
  return '/welcome';
}

function RequireProfile({ children }: { children: ReactNode }) {
  const { profile } = useAppState();
  const entry = useEntryRoute();
  if (profile) return children;
  return entry === 'loading' ? <Loading /> : <Navigate to={entry} replace />;
}

function OnboardingGate() {
  const { profile } = useAppState();
  const entry = useEntryRoute();
  if (profile) return <Navigate to="/today" replace />;
  return entry === 'loading' ? <Loading /> : <Onboarding />;
}

function WelcomeGate() {
  const { profile } = useAppState();
  const entry = useEntryRoute();
  if (profile) return <Navigate to="/today" replace />;
  if (entry === 'loading') return <Loading />;
  return entry === '/onboarding' ? <Navigate to="/onboarding" replace /> : <Welcome />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/welcome" element={<WelcomeGate />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/update-password" element={<UpdatePassword />} />
      <Route path="/onboarding" element={<OnboardingGate />} />
      <Route path="/how-we-calculate" element={<HowWeCalculate />} />
      <Route path="/legal/disclaimer" element={<Disclaimer />} />
      <Route path="/legal/privacy" element={<Privacy />} />
      <Route path="/legal/credits" element={<Credits />} />
      <Route path="/help/faq" element={<Faq />} />
      <Route
        path="/me/report"
        element={
          <RequireProfile>
            <Report />
          </RequireProfile>
        }
      />
      <Route
        element={
          <RequireProfile>
            <AppShell />
          </RequireProfile>
        }
      >
        <Route path="/today" element={<Today />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/diary/add" element={<AddFood />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/me" element={<Me />} />
        <Route path="/me/plan" element={<Me mode="plan" />} />
        <Route path="/me/profile" element={<Me mode="profile" />} />
        <Route path="/me/body" element={<Me mode="body" />} />
        <Route path="/me/targets" element={<Me mode="targets" />} />
      </Route>
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
  );
}

export function App() {
  // Switching language redraws every page in the new language.
  const lang = useLang();
  const saved = useAppState().profile?.language;
  useEffect(() => {
    if (saved && saved !== getLang()) setLang(saved);
  }, [saved]);
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <AppRoutes key={lang} />
      </ToastProvider>
    </BrowserRouter>
  );
}
