import { Navigate, Outlet } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';

/** The app opens after the short setup. Until then every address leads to the start. */
export function RequireOnboarding() {
  const { settings } = useSettings();
  return settings.onboardingDone ? <Outlet /> : <Navigate to="/" replace />;
}
