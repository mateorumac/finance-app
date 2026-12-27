import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppDataProvider } from './context/AppDataContext';
import { NavigationProvider } from './context/NavigationContext';
import { SettingsProvider } from './context/SettingsContext';
import { I18nProvider } from './context/I18nContext';
import { useStore } from './context/useStore';
import { AppShell, RequireOnboarding } from './components/layout';
import {
  WelcomePage,
  OnboardingPage,
  SnapshotPage,
  ScenariosPage,
  ResultsPage,
  HistoryPage,
  ComparePage,
  ProfilePage,
  PurchaseCheckPage,
  RecoveryPage,
} from './pages';
import { AppUpdateBanner } from './components/ui/AppUpdateBanner';
import { AppInstallBanner } from './components/ui/AppInstallBanner';
import { StorageNotice } from './components/ui/StorageNotice';
import './App.css';

function AppRoutes() {
  const { unreadable } = useStore();
  if (unreadable) return <RecoveryPage {...unreadable} />;

  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />

      <Route element={<RequireOnboarding />}>
        <Route element={<AppShell />}>
          <Route path="/snapshot" element={<SnapshotPage />} />
          <Route path="/scenarios" element={<ScenariosPage />} />
          <Route path="/results/:scenarioId" element={<ResultsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/compare/:scenarioId?" element={<ComparePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/purchase-check" element={<PurchaseCheckPage />} />
        </Route>
      </Route>

      {/* Removed pages (/auth, /support) and anything unknown */}
      <Route path="/support" element={<Navigate to="/profile" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <SettingsProvider>
      <I18nProvider>
        <AppDataProvider>
          <BrowserRouter>
            <NavigationProvider>
              <AppUpdateBanner />
              <AppInstallBanner />
              <StorageNotice />
              <AppRoutes />
            </NavigationProvider>
          </BrowserRouter>
        </AppDataProvider>
      </I18nProvider>
    </SettingsProvider>
  );
}

export default App;
