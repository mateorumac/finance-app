/**
 * Thin wrapper around window.gtag.
 * Fails silently if GA has not loaded yet (e.g. ad-blocker, slow network).
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackEvent(name: string, params?: Record<string, unknown>): void {
  try {
    window.gtag?.('event', name, params);
  } catch {
    // GA not available — fail silently
  }
}

export function trackPageView(path: string): void {
  trackEvent('page_view', { page_path: path });
}
