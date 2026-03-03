import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../context/I18nContext';
import './UpgradeModal.css';

export type UpgradeReason = 'snapshot-limit' | 'scenario-limit' | 'pdf' | 'compare';

interface UpgradeModalProps {
  isOpen: boolean;
  reason: UpgradeReason;
  onClose: () => void;
}

function LockIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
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
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function UpgradeModal({ isOpen, reason, onClose }: UpgradeModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isClosing, setIsClosing] = useState(false);

  // Reset closing state each time the modal opens
  useEffect(() => {
    if (isOpen) setIsClosing(false);
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => onClose(), 180);
  }, [onClose]);

  const handleUpgrade = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
      navigate('/profile');
    }, 180);
  }, [onClose, navigate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const reasonText: Record<UpgradeReason, string> = {
    'snapshot-limit': t.upgrade.reasonSnapshotLimit,
    'scenario-limit': t.upgrade.reasonScenarioLimit,
    'pdf':            t.upgrade.reasonPDF,
    'compare':        t.upgrade.reasonCompare,
  };

  return createPortal(
    <div
      className={`upgrade-modal__backdrop${isClosing ? ' upgrade-modal__backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`upgrade-modal${isClosing ? ' upgrade-modal--closing' : ''}`}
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
      </div>
    </div>,
    document.body
  );
}
