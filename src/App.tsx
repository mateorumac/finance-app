import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { trackEvent, trackPageView } from './utils/analytics';
import { AppDataProvider } from './context/AppDataContext';
import { NavigationProvider } from './context/NavigationContext';
import { SettingsProvider } from './context/SettingsContext';
import { I18nProvider } from './context/I18nContext';
import { AppShell, ProtectedRoute } from './components/layout';
import {
  WelcomePage,
  AuthPage,
  OnboardingPage,
  SnapshotPage,
  ScenariosPage,
  ResultsPage,
  HistoryPage,
  ComparePage,
  ProfilePage,
  SupportPage,
  PurchaseCheckPage,
} from './pages';
import { AppUpdateBanner } from './components/ui/AppUpdateBanner';
import { AppInstallBanner } from './components/ui/AppInstallBanner';
import './App.css';

function RouteTracker() {
  const location = useLocation();
  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);
  return null;
}

function App() {
  useEffect(() => {
    if (!sessionStorage.getItem('easeful_app_opened')) {
      sessionStorage.setItem('easeful_app_opened', '1');
      trackEvent('app_opened');
    }
  }, []);

  return (
    <AuthProvider>
      <SettingsProvider>
      <I18nProvider>
      <AppDataProvider>
        <BrowserRouter>
          <NavigationProvider>
            <RouteTracker />
            <AppUpdateBanner />
            <AppInstallBanner />
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<WelcomePage />} />
              <Route path="/auth" element={<AuthPage />} />

              {/* Protected onboarding — auth required, no app chrome */}
              <Route element={<ProtectedRoute />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>

              {/* Protected app routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppShell />}>
                  <Route path="/snapshot" element={<SnapshotPage />} />
                  <Route path="/scenarios" element={<ScenariosPage />} />
                  <Route path="/results/:scenarioId" element={<ResultsPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/compare/:scenarioId?" element={<ComparePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/purchase-check" element={<PurchaseCheckPage />} />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NavigationProvider>
        </BrowserRouter>
      </AppDataProvider>
      </I18nProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
