import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { NavigationProvider } from './context/NavigationContext';
import { AppShell, ProtectedRoute } from './components/layout';
import {
  WelcomePage,
  AuthPage,
  SnapshotPage,
  ScenariosPage,
  ResultsPage,
  HistoryPage,
  ComparePage,
  ProfilePage,
} from './pages';
import { AppUpdateBanner } from './components/ui/AppUpdateBanner';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <BrowserRouter>
          <NavigationProvider>
            <AppUpdateBanner />
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<WelcomePage />} />
              <Route path="/auth" element={<AuthPage />} />

              {/* Protected routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppShell />}>
                  <Route path="/snapshot" element={<SnapshotPage />} />
                  <Route path="/scenarios" element={<ScenariosPage />} />
                  <Route path="/results/:scenarioId" element={<ResultsPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/compare/:scenarioId?" element={<ComparePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NavigationProvider>
        </BrowserRouter>
      </AppDataProvider>
    </AuthProvider>
  );
}

export default App;
