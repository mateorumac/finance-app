import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../context/I18nContext';
import { useSettings } from '../../context/SettingsContext';
import { useNavigation } from '../../context/NavigationContext';
import { Button } from './Button';
import './PurchaseCheckModal.css';

interface PurchaseCheckModalProps {
  isOpen: boolean;
  snapshotId: string;
  onClose: () => void;
}

export function PurchaseCheckModal({ isOpen, snapshotId, onClose }: PurchaseCheckModalProps) {
  const { t } = useTranslation();
  const { currencySymbol } = useSettings();
  const navigate = useNavigate();
  const { setNonSwipeIntent } = useNavigation();
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);

  // Start with an empty form every time it opens
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setAmount('');
      setLabel('');
      setError('');
    }
  }

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => amountRef.current?.focus(), 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const handleSubmit = () => {
    const parsed = parseFloat(amount.replace(',', '.'));
    if (!parsed || parsed <= 0 || !isFinite(parsed)) {
      setError(t.purchaseCheck.invalidAmount);
      return;
    }
    setNonSwipeIntent();
    navigate('/purchase-check', {
      state: { amount: parsed, label: label.trim(), snapshotId },
    });
    onClose();
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="purchase-modal__backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={e => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            className="purchase-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t.purchaseCheck.modalTitle}
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.93 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
          >
            <h2 className="purchase-modal__title">{t.purchaseCheck.modalTitle}</h2>

            <div className="input-group">
              <label className="input-label" htmlFor="pc-amount">
                {t.purchaseCheck.amountLabel}
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{currencySymbol}</span>
                <input
                  ref={amountRef}
                  id="pc-amount"
                  className="input input--has-prefix"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder={t.purchaseCheck.amountPlaceholder}
                  value={amount}
                  onChange={e => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
                />
              </div>
              {error && <p className="input-error">{error}</p>}
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="pc-label">
                {t.purchaseCheck.labelLabel}
              </label>
              <div className="input-wrapper">
                <input
                  id="pc-label"
                  className="input"
                  type="text"
                  placeholder={t.purchaseCheck.labelPlaceholder}
                  value={label}
                  maxLength={60}
                  onChange={e => setLabel(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
                />
              </div>
            </div>

            <Button fullWidth onClick={handleSubmit}>
              {t.purchaseCheck.submit}
            </Button>

            <p className="purchase-modal__helper">{t.purchaseCheck.modalHelper}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
