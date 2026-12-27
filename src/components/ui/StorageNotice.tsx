import { useTranslation } from '../../context/I18nContext';
import { useStore } from '../../context/useStore';
import { dismissSaveProblem } from '../../services';
import './AppUpdateBanner.css';

/** Tells the user when the last change could not be saved. */
export function StorageNotice() {
  const { saveProblem } = useStore();
  const { t } = useTranslation();
  if (!saveProblem) return null;

  return (
    <div className="update-banner" role="alert">
      <span className="update-banner__text">
        {saveProblem === 'full' ? t.storage.full : t.storage.failed}
      </span>
      <div className="update-banner__actions">
        <button className="update-banner__btn update-banner__btn--secondary" onClick={dismissSaveProblem}>
          {t.storage.dismiss}
        </button>
      </div>
    </div>
  );
}
