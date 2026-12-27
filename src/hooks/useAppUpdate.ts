import { useState, useEffect, useCallback, useRef } from 'react';

const POLL_INTERVAL = 60_000;

/**
 * Activate the waiting Service Worker and reload once it takes control.
 * Falls back to a plain reload if no SW or no waiting worker is found.
 */
export async function activateAndReload() {
  if (!('serviceWorker' in navigator)) {
    window.location.reload();
    return;
  }

  const registration = await navigator.serviceWorker.getRegistration();

  // If update() hasn't run yet or SW is still installing, trigger it now
  if (!registration?.waiting && registration) {
    await registration.update().catch(() => {});
  }

  const waiting = registration?.waiting;

  if (waiting) {
    // Listen for the new SW to take control, then reload
    const onControllerChange = () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    // Safety: reload anyway after 3s if controllerchange never fires
    setTimeout(() => window.location.reload(), 3000);

    // Tell the waiting worker to skipWaiting
    waiting.postMessage({ type: 'SKIP_WAITING' });
  } else {
    // No waiting worker — just reload (SW may have already activated)
    window.location.reload();
  }
}

export function useAppUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const currentVersion = useRef(__APP_VERSION__);
  const abortRef = useRef<AbortController | null>(null);

  const checkForUpdate = useCallback(async () => {
    if (import.meta.env.DEV || updateAvailable) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/version.json', {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.version && data.version !== currentVersion.current) {
        setUpdateAvailable(true);

        // Trigger SW update check so the new SW installs and enters waiting
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          reg?.update().catch(() => {/* ignore */});
        }
      }
    } catch {
      // offline or aborted — ignore
    }
  }, [updateAvailable]);

  useEffect(() => {
    // Initial check after a short delay
    const timeout = setTimeout(checkForUpdate, 5_000);
    // Poll
    const interval = setInterval(checkForUpdate, POLL_INTERVAL);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      abortRef.current?.abort();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkForUpdate]);

  return {
    updateAvailable: updateAvailable && !dismissed,
    dismiss: () => setDismissed(true),
    reload: activateAndReload,
  };
}
