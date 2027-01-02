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
import { setLanguage } from './data/actions';
import { update, useAppState } from './data/store';
import { useSync } from './data/sync';
import { chosenLang, getLang, rememberChoice, setLang, useLang } from './lib/i18n';
import { usePageMotion } from './lib/motion';
import { useRememberPages } from './lib/nav';
import { AddFood } from './pages/AddFood';
import {
  ChangePassword,
  Loading,
  Login,
  ResetPassword,
  Signup,
  UpdatePassword,
  Welcome,
} from './pages/Auth';
import { Credits, Disclaimer, HowWeCalculate } from './pages/Info';
import { Privacy, Terms } from './pages/Legal';
import { Report } from './pages/Report';
import { Me } from './pages/Me';
import { Onboarding } from './pages/Onboarding';
import { Progress } from './pages/Progress';
import { Today } from './pages/Today';

/** A new page starts at the top. Back/forward keeps the place, and #links scroll to their section. */
export function ScrollToTop() {
  useRememberPages();
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== 'POP' && !hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Page changes slide or fade (see lib/motion.ts). After the routes, so the new page is there. */
function PageMotion() {
  usePageMotion();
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

/** The diary is now part of the day page; old links and bookmarks still open the right day. */
function DiaryRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/today${search}`} replace />;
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
      <Route path="/legal/terms" element={<Terms />} />
      <Route path="/legal/credits" element={<Credits />} />
      <Route path="/help/faq" element={<Navigate to="/me/help" replace />} />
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
        <Route path="/diary" element={<DiaryRedirect />} />
        <Route path="/diary/add" element={<AddFood />} />
        <Route path="/progress" element={<Progress />} />
        {/* The keys: each page starts from the saved profile, not from another page's draft. */}
        <Route path="/me" element={<Me key="me" />} />
        <Route path="/me/plan" element={<Me key="plan" mode="plan" />} />
        <Route path="/me/profile" element={<Me key="profile" mode="profile" />} />
        <Route path="/me/body" element={<Navigate to="/me/plan" replace />} />
        <Route path="/me/targets" element={<Me key="targets" mode="targets" />} />
        <Route path="/me/weights" element={<Me key="weights" mode="weights" />} />
        <Route path="/me/reminders" element={<Me key="reminders" mode="reminders" />} />
        <Route path="/me/data" element={<Me key="data" mode="data" />} />
        <Route path="/me/about" element={<Me key="about" mode="about" />} />
        <Route path="/me/password" element={<ChangePassword />} />
        <Route path="/me/help" element={<Me key="help" mode="help" />} />
        {/* Settings are part of Me now; old links still work. */}
        <Route path="/me/settings" element={<Navigate to="/me" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
  );
}

export function App() {
  // Switching language redraws every page in the new language.
  const lang = useLang();
  const { profile, ownerId } = useAppState();
  const saved = profile?.language;
  useEffect(() => {
    if (!saved) return;
    // A language tapped on the way in wins and is saved with the account; otherwise the account's.
    const chosen = chosenLang();
    if (chosen) {
      if (chosen !== saved) update((s) => setLanguage(s, chosen));
      if (ownerId) rememberChoice(null);
    } else if (saved !== getLang()) setLang(saved);
  }, [saved, ownerId, lang]);
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <AppRoutes key={lang} />
        <PageMotion />
      </ToastProvider>
    </BrowserRouter>
  );
}
