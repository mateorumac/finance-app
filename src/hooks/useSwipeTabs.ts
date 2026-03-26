import { useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useNavigation, TAB_ORDER, type NavigationDirection } from '../context/NavigationContext';

// Swipe detection thresholds
const SWIPE_CONFIG = {
  minHorizontalDistance: 70,  // Minimum horizontal swipe distance (px)
  maxVerticalDrift: 35,       // Maximum vertical drift allowed (px)
  maxDuration: 500,           // Maximum swipe duration (ms)
} as const;

// Only block swipe on form fields and explicitly opted-out elements.
// Buttons are intentionally excluded — the 70px horizontal threshold already
// prevents accidental swipes from registering as taps.
const INTERACTIVE_SELECTORS = [
  'input',
  'textarea',
  'select',
  '[data-no-tab-swipe="true"]',
];

interface SwipeState {
  startX: number;
  startY: number;
  startTime: number;
  isTracking: boolean;
}

interface UseSwipeTabsOptions {
  disabled?: boolean;
}

export function useSwipeTabs(options: UseSwipeTabsOptions = {}) {
  const { disabled = false } = options;
  const { navigateWithSwipe } = useNavigation();
  const location = useLocation();
  const swipeRef = useRef<SwipeState>({
    startX: 0,
    startY: 0,
    startTime: 0,
    isTracking: false,
  });
  const containerRef = useRef<HTMLElement | null>(null);

  // Get current tab index
  const getCurrentTabIndex = useCallback((): number => {
    const path = location.pathname;
    const index = TAB_ORDER.findIndex(tab => path === tab || path.startsWith(tab + '/'));
    return index >= 0 ? index : -1;
  }, [location.pathname]);

  // Check if the target element should block swipe
  const shouldBlockSwipe = useCallback((target: EventTarget | null): boolean => {
    if (!target || !(target instanceof Element)) return false;

    // Check if target or any parent matches interactive selectors
    for (const selector of INTERACTIVE_SELECTORS) {
      if (target.closest(selector)) {
        return true;
      }
    }

    return false;
  }, []);

  // Navigate to adjacent tab with swipe animation
  const navigateToTab = useCallback((swipeDir: 'left' | 'right') => {
    const currentIndex = getCurrentTabIndex();
    if (currentIndex < 0) return;

    let nextIndex: number;
    let animationDirection: NavigationDirection;

    if (swipeDir === 'left') {
      // Swipe left = go to next tab (higher index) = slide left (direction: 1)
      nextIndex = currentIndex + 1;
      animationDirection = 1;
    } else {
      // Swipe right = go to previous tab (lower index) = slide right (direction: -1)
      nextIndex = currentIndex - 1;
      animationDirection = -1;
    }

    // Check bounds and navigate with swipe intent
    if (nextIndex >= 0 && nextIndex < TAB_ORDER.length) {
      navigateWithSwipe(TAB_ORDER[nextIndex], animationDirection);
    }
  }, [getCurrentTabIndex, navigateWithSwipe]);

  // Pointer event handlers
  const handlePointerDown = useCallback((e: PointerEvent) => {
    if (disabled) return;
    if (shouldBlockSwipe(e.target)) return;

    // Only track primary pointer (touch or mouse button 0)
    if (!e.isPrimary) return;

    swipeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      isTracking: true,
    };
  }, [disabled, shouldBlockSwipe]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    if (!swipeRef.current.isTracking) return;
    if (!e.isPrimary) return;

    const { startX, startY, startTime } = swipeRef.current;
    const endX = e.clientX;
    const endY = e.clientY;
    const endTime = Date.now();

    // Reset tracking state
    swipeRef.current.isTracking = false;

    // Calculate deltas
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    const duration = endTime - startTime;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    // Validate swipe gesture
    if (absX < SWIPE_CONFIG.minHorizontalDistance) return; // Too short
    if (absY > SWIPE_CONFIG.maxVerticalDrift) return;      // Too much vertical drift
    if (duration > SWIPE_CONFIG.maxDuration) return;        // Too slow

    // Determine direction and navigate
    if (deltaX < 0) {
      // Swiped left (finger moved right to left)
      navigateToTab('left');
    } else {
      // Swiped right (finger moved left to right)
      navigateToTab('right');
    }
  }, [navigateToTab]);

  const handlePointerCancel = useCallback(() => {
    swipeRef.current.isTracking = false;
  }, []);

  // Set up event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return;

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [disabled, handlePointerDown, handlePointerUp, handlePointerCancel]);

  // Return ref to attach to the swipeable container
  const setSwipeRef = useCallback((element: HTMLElement | null) => {
    containerRef.current = element;
  }, []);

  return {
    swipeRef: setSwipeRef,
    currentTabIndex: getCurrentTabIndex(),
  };
}
