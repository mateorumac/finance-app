import { useState, useEffect, useCallback, useRef } from 'react';
import './AppUpdateBanner.css';

const POLL_INTERVAL = 60_000;

function useAppUpdate() {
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
    reload: () => window.location.reload(),
  };
}

export function AppUpdateBanner() {
  const { updateAvailable, dismiss, reload } = useAppUpdate();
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
      <span className="update-banner__text">A new version is available.</span>
      <div className="update-banner__actions">
        <button className="update-banner__btn update-banner__btn--primary" onClick={reload}>
          Refresh
        </button>
        <button className="update-banner__btn update-banner__btn--secondary" onClick={handleDismiss}>
          Later
        </button>
      </div>
    </div>
  );
}
