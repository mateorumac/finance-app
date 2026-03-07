import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from '../../context/I18nContext';
import { useInstallPrompt, isInstalledPWA } from '../../hooks/useInstallPrompt';
import './AppUpdateBanner.css';

const COOLDOWN_KEY = 'easeful_install_dismissed';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const INTERACTION_THRESHOLD = 6;
const TIME_THRESHOLD_MS = 10_000;
const AUTO_SHOW_MS = 45_000;

function isInCooldown() {
  const stored = localStorage.getItem(COOLDOWN_KEY);
  if (!stored) return false;
  return Date.now() - parseInt(stored, 10) < COOLDOWN_MS;
}

export function AppInstallBanner() {
  const { isInstallable, install } = useInstallPrompt();
  const { t } = useTranslation();
  const [shouldShow, setShouldShow] = useState(false);
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const interactionCount = useRef(0);
  const startTime = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tryShow = useCallback(() => {
    if (isInstalledPWA() || isInCooldown()) return;
    setShouldShow(true);
  }, []);

  useEffect(() => {
    if (isInstalledPWA() || isInCooldown()) return;

    timerRef.current = setTimeout(tryShow, AUTO_SHOW_MS);

    const handleInteraction = () => {
      interactionCount.current += 1;
      if (
        interactionCount.current >= INTERACTION_THRESHOLD &&
        Date.now() - startTime.current >= TIME_THRESHOLD_MS
      ) {
        tryShow();
      }
    };
    document.addEventListener('click', handleInteraction, { passive: true });
    document.addEventListener('touchstart', handleInteraction, { passive: true });

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('touchstart', handleInteraction);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [tryShow]);

  useEffect(() => {
    if (shouldShow && isInstallable) setVisible(true);
  }, [shouldShow, isInstallable]);

  const animateOut = useCallback((onDone: () => void) => {
    setExiting(true);
    const el = bannerRef.current;
    if (el) {
      const onEnd = () => {
        el.removeEventListener('animationend', onEnd);
        setVisible(false);
        setExiting(false);
        onDone();
      };
      el.addEventListener('animationend', onEnd);
    } else {
      setVisible(false);
      onDone();
    }
  }, []);

  const handleInstall = useCallback(() => {
    animateOut(() => install());
  }, [animateOut, install]);

  const handleDismiss = useCallback(() => {
    animateOut(() => {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      setShouldShow(false);
    });
  }, [animateOut]);

  if (!visible) return null;

  return (
    <div
      ref={bannerRef}
      className={`update-banner${exiting ? ' update-banner--exit' : ''}`}
    >
      <span className="update-banner__text">{t.installBanner.text}</span>
      <div className="update-banner__actions">
        <button className="update-banner__btn update-banner__btn--primary" onClick={handleInstall}>
          {t.installBanner.install}
        </button>
        <button className="update-banner__btn update-banner__btn--secondary" onClick={handleDismiss}>
          {t.installBanner.later}
        </button>
      </div>
    </div>
  );
}
