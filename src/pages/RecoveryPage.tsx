import { useState } from 'react';
import { Button, ConfirmModal } from '../components/ui';
import { useTranslation } from '../context/I18nContext';
import { deleteAllData, downloadFile, type StoreState } from '../services';
import './ScenariosPage.css';
import './RecoveryPage.css';

/** Shown instead of the app when the stored data can't be read. Nothing is overwritten. */
export function RecoveryPage({ raw, reason }: NonNullable<StoreState['unreadable']>) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="scenarios-page">
      <div className="page-content">
        <div className="scenarios-page__empty">
          <h2>{t.storage.unreadableTitle}</h2>
          <p>{reason === 'newer' ? t.storage.newerDesc : t.storage.unreadableDesc}</p>
          <div className="recovery__actions">
            <Button onClick={() => downloadFile('easeful-unreadable.json', raw)}>
              {t.storage.download}
            </Button>
            {reason === 'newer' ? (
              <Button variant="ghost" onClick={() => window.location.reload()}>
                {t.storage.reload}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirming(true)}>
                {t.storage.startFresh}
              </Button>
            )}
          </div>
        </div>
      </div>
      <ConfirmModal
        isOpen={confirming}
        title={t.storage.startFreshTitle}
        message={t.storage.startFreshDesc}
        confirmLabel={t.storage.startFresh}
        cancelLabel={t.profile.cancel}
        variant="destructive"
        onConfirm={() => { void deleteAllData(); }}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
