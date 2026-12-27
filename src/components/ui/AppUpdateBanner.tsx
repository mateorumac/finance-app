import { useState, useCallback, useRef } from 'react';
import { useTranslation } from '../../context/I18nContext';
import { useAppUpdate } from '../../hooks/useAppUpdate';
import './AppUpdateBanner.css';

export function AppUpdateBanner() {
  const { updateAvailable, dismiss, reload } = useAppUpdate();
  const { t } = useTranslation();
  const [exiting, setExiting] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  const handleDismiss = useCallback(() => {
    setExiting(true);
    const el = bannerRef.current;
    if (el) {
      const onEnd = () => {
        el.removeEventListener('animationend', onEnd);
        setExiting(false);
        dismiss();
      };
      el.addEventListener('animationend', onEnd);
    } else {
      dismiss();
    }
  }, [dismiss]);

  if (!updateAvailable) return null;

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
