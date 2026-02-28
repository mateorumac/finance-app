import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Tab order for determining navigation direction
export const TAB_ORDER = ['/snapshot', '/scenarios', '/history'] as const;

export type NavigationDirection = 1 | -1 | 0;
export type NavigationIntent = 'swipe' | 'nonSwipe';

interface NavigationContextValue {
  direction: NavigationDirection;
  intent: NavigationIntent;
  prefersReducedMotion: boolean;
  navigateWithSwipe: (targetPath: string, swipeDirection: NavigationDirection) => void;
  navigateNonSwipe: (targetPath: string) => void;
  /** Go back in browser history with a slide-right (reverse) animation. */
  navigateBack: () => void;
  setNonSwipeIntent: () => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [direction, setDirection] = useState<NavigationDirection>(0);
  const [intent, setIntent] = useState<NavigationIntent>('nonSwipe');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const navigate = useNavigate();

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

  // Navigate with swipe intent (horizontal slide animation)
  const navigateWithSwipe = useCallback((targetPath: string, swipeDirection: NavigationDirection) => {
    setIntent('swipe');
    setDirection(swipeDirection);
    navigate(targetPath);
  }, [navigate]);

  // Navigate with non-swipe intent (fade animation)
  const navigateNonSwipe = useCallback((targetPath: string) => {
    setIntent('nonSwipe');
    setDirection(0);
    navigate(targetPath);
  }, [navigate]);

  // Navigate back in browser history with a slide-right (backward) animation
  const navigateBack = useCallback(() => {
    setIntent('swipe');
    setDirection(-1);
    navigate(-1);
  }, [navigate]);

  // Set non-swipe intent (for NavLink clicks that use their own navigation)
  const setNonSwipeIntent = useCallback(() => {
    setIntent('nonSwipe');
    setDirection(0);
  }, []);

  const value = useMemo(() => ({
    direction,
    intent,
    prefersReducedMotion,
    navigateWithSwipe,
    navigateNonSwipe,
    navigateBack,
    setNonSwipeIntent,
  }), [direction, intent, prefersReducedMotion, navigateWithSwipe, navigateNonSwipe, navigateBack, setNonSwipeIntent]);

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
