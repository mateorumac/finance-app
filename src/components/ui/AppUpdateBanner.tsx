import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from '../../context/I18nContext';
import './AppUpdateBanner.css';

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
  const isDev = import.meta.env.DEV;

  const checkForUpdate = useCallback(async () => {
    if (isDev || updateAvailable) return;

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

export function AppUpdateBanner() {
  const { updateAvailable, dismiss, reload } = useAppUpdate();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (updateAvailable) setVisible(true);
  }, [updateAvailable]);

  const handleDismiss = useCallback(() => {
    setExiting(true);
    const el = bannerRef.current;
    if (el) {
      const onEnd = () => {
        el.removeEventListener('animationend', onEnd);
        setVisible(false);
        setExiting(false);
        dismiss();
      };
      el.addEventListener('animationend', onEnd);
    } else {
      setVisible(false);
      dismiss();
    }
  }, [dismiss]);

  if (!visible) return null;

  return (
    <div
      ref={bannerRef}
      className={`update-banner${exiting ? ' update-banner--exit' : ''}`}
    >
      <span className="update-banner__text">{t.updateBanner.text}</span>
      <div className="update-banner__actions">
        <button className="update-banner__btn update-banner__btn--primary" onClick={reload}>
          {t.updateBanner.refresh}
        </button>
        <button className="update-banner__btn update-banner__btn--secondary" onClick={handleDismiss}>
          {t.updateBanner.later}
        </button>
      </div>
    </div>
  );
}
