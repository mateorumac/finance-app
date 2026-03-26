import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from '../../context/I18nContext';
import { openCheckout } from '../../utils/billing';
import { trackEvent } from '../../utils/analytics';
import './UpgradeModal.css';

export type UpgradeReason = 'snapshot-limit' | 'scenario-limit' | 'pdf' | 'compare' | 'delete-scenario';

interface UpgradeModalProps {
  isOpen: boolean;
  reason: UpgradeReason;
  onClose: () => void;
}

function LockIcon() {
  return (
    <svg
      className="upgrade-modal__lock-icon"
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

function CheckIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function UpgradeModal({ isOpen, reason, onClose }: UpgradeModalProps) {
  const { t, lang } = useTranslation();

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleUpgrade = useCallback(() => {
    trackEvent('upgrade_clicked', { reason });
    // TODO: track checkout_completed once Stripe webhook / post-payment redirect is wired up
    trackEvent('checkout_started', { reason });
    onClose();
    openCheckout(lang);
  }, [onClose, lang, reason]);

  useEffect(() => {
    if (!isOpen) return;
    trackEvent('upgrade_prompt_shown', { reason });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose, reason]);

  const reasonText: Record<UpgradeReason, string> = {
    'snapshot-limit':   t.upgrade.reasonSnapshotLimit,
    'scenario-limit':   t.upgrade.reasonScenarioLimit,
    'pdf':              t.upgrade.reasonPDF,
    'compare':          t.upgrade.reasonCompare,
    'delete-scenario':  t.upgrade.reasonDeleteScenario,
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="upgrade-modal__backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            className="upgrade-modal"
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.93 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-modal-title"
          >
            <div className="upgrade-modal__icon">
              <LockIcon />
            </div>

            <div className="upgrade-modal__badge">{t.upgrade.proBadge}</div>

            <h2 id="upgrade-modal-title" className="upgrade-modal__title">
              {t.upgrade.title}
            </h2>

            <p className="upgrade-modal__reason">{reasonText[reason]}</p>

            <ul className="upgrade-modal__features">
              <li>
                <CheckIcon />
                <span>{t.upgrade.featureUnlimited}</span>
              </li>
              <li>
                <CheckIcon />
                <span>{t.upgrade.featurePDF}</span>
              </li>
              <li>
                <CheckIcon />
                <span>{t.upgrade.featureCompare}</span>
              </li>
            </ul>

            <div className="upgrade-modal__actions">
              <button type="button" className="upgrade-modal__cta" onClick={handleUpgrade}>
                {t.upgrade.cta}
              </button>
              <button type="button" className="upgrade-modal__secondary" onClick={handleClose}>
                {t.upgrade.dismiss}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
