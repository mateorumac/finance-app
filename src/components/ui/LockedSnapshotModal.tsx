import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from '../../context/I18nContext';
import { Button } from './Button';
import './LockedSnapshotModal.css';

interface LockedSnapshotModalProps {
  isOpen: boolean;
  onUpgrade: () => void;
  onDelete: () => void;
  onClose: () => void;
}

function LockIcon() {
  return (
    <svg
      className="lmodal__lock-icon"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function LockedSnapshotModal({ isOpen, onUpgrade, onDelete, onClose }: LockedSnapshotModalProps) {
  const { t } = useTranslation();

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="lmodal__backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="lmodal"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="lmodal__icon-wrap">
              <LockIcon />
            </div>

            <h2 className="lmodal__title">{t.snapshot.lockedModalTitle}</h2>
            <p className="lmodal__body">{t.snapshot.lockedModalBody}</p>

            <div className="lmodal__actions">
              <Button fullWidth onClick={onUpgrade}>
                {t.snapshot.lockedModalUpgrade}
              </Button>
              <Button fullWidth variant="ghost" onClick={onDelete} className="lmodal__delete-btn">
                {t.snapshot.lockedModalDelete}
              </Button>
              <button className="lmodal__cancel" onClick={onClose}>
                {t.snapshot.lockedModalCancel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
