import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Tab order for determining navigation direction
export const TAB_ORDER = ['/snapshot', '/scenarios', '/history'] as const;

type NavigationDirection = 1 | -1 | 0;

interface NavigationContextValue {
  direction: NavigationDirection;
  setDirection: (dir: NavigationDirection) => void;
  navigateWithDirection: (targetPath: string) => NavigationDirection;
  prefersReducedMotion: boolean;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [direction, setDirection] = useState<NavigationDirection>(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const location = useLocation();

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Get tab index from path
  const getTabIndex = useCallback((path: string): number => {
    return TAB_ORDER.findIndex(tab => path === tab || path.startsWith(tab + '/'));
  }, []);

  // Calculate direction based on current and target paths
  const navigateWithDirection = useCallback((targetPath: string): NavigationDirection => {
    const currentIndex = getTabIndex(location.pathname);
    const targetIndex = getTabIndex(targetPath);

    if (currentIndex < 0 || targetIndex < 0 || currentIndex === targetIndex) {
      return 0;
    }

    const dir: NavigationDirection = targetIndex > currentIndex ? 1 : -1;
    setDirection(dir);
    return dir;
  }, [location.pathname, getTabIndex]);

  const value = useMemo(() => ({
    direction,
    setDirection,
    navigateWithDirection,
    prefersReducedMotion,
  }), [direction, navigateWithDirection, prefersReducedMotion]);

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
}
