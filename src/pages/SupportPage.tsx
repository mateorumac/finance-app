import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, Card, CardContent } from '../components/ui';
import { useTranslation } from '../context/I18nContext';
import { useNavigation } from '../context/NavigationContext';
import { submitSupportRequest } from '../services/supportService';
import './SupportPage.css';

const MAX_ATTACHMENTS = 3;

// ─── Icons ────────────────────────────────────────────────────────────────────

function ArrowLeftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function PaperclipIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function XSmallIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// ─── Animation variants ────────────────────────────────────────────────────────

const revealVariants = {
  enter: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] as const },
  },
  exit: {
    opacity: 0,
    y: 4,
    transition: { duration: 0.15, ease: [0.4, 0, 1, 1] as const },
  },
};

const toastVariants = {
  enter: { opacity: 0, y: 12, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] as const },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.97,
    transition: { duration: 0.18, ease: [0.4, 0, 1, 1] as const },
  },
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface Attachment {
  file: File;
  url: string;
}

type ToastState = { kind: 'success' | 'error'; title: string; message: string } | null;

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SupportPage() {
  const { navigateBack } = useNavigation();
  const { t } = useTranslation();

  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track latest attachments for cleanup on unmount
  const attachmentsRef = useRef<Attachment[]>([]);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach(a => URL.revokeObjectURL(a.url));
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const reasons = [
    { id: 'account',  label: t.support.reasonAccount  },
    { id: 'scenario', label: t.support.reasonScenario },
    { id: 'billing',  label: t.support.reasonBilling  },
    { id: 'feature',  label: t.support.reasonFeature  },
    { id: 'bug',      label: t.support.reasonBug      },
    { id: 'other',    label: t.support.reasonOther    },
  ];

  const canSend = reason !== '' && message.trim() !== '' && !isSubmitting;

  function showToast(next: ToastState, durationMs = 4000) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(next);
    if (next) {
      toastTimerRef.current = setTimeout(() => setToast(null), durationMs);
    }
  }

  function resetForm() {
    setReason('');
    setMessage('');
    attachmentsRef.current.forEach(a => URL.revokeObjectURL(a.url));
    setAttachments([]);
  }

  async function handleSend() {
    if (!canSend) return;

    setIsSubmitting(true);
    try {
      await submitSupportRequest({
        reason,
        message,
        files: attachments.map(a => a.file),
      });

      resetForm();
      showToast({
        kind: 'success',
        title: 'Request sent',
        message: 'Your support request has been submitted successfully. We\'ll get back to you within 24–48 hours.',
      }, 5000);
    } catch {
      showToast({
        kind: 'error',
        title: 'Something went wrong',
        message: 'We couldn\'t send your request right now. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const remaining = MAX_ATTACHMENTS - attachments.length;
    const toAdd: Attachment[] = files
      .slice(0, remaining)
      .map(file => ({ file, url: URL.createObjectURL(file) }));
    setAttachments(prev => [...prev, ...toAdd]);
    e.target.value = '';
  }

  function removeAttachment(idx: number) {
    setAttachments(prev => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  }

  return (
    <div className="support-page">
      <div className="page-content">

        {/* ── Header ── */}
        <div className="support-page__header">
          <button
            className="back-button back-button--icon"
            onClick={() => navigateBack()}
            aria-label={t.support.goBack}
          >
            <ArrowLeftIcon />
          </button>
          <div className="support-page__header-text">
            <h1>{t.support.title}</h1>
            <p>{t.support.subtitle}</p>
          </div>
        </div>

        {/* ── Reason list ── */}
        <Card className="support-card">
          <CardContent>
            <ul className="support-reasons" role="listbox" aria-label={t.support.title}>
              {reasons.map((r, idx) => (
                <li key={r.id} className={idx < reasons.length - 1 ? 'support-reasons__item--bordered' : ''}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={reason === r.id}
                    className={`support-reason${reason === r.id ? ' support-reason--selected' : ''}`}
                    onClick={() => setReason(r.id)}
                    disabled={isSubmitting}
                  >
                    <span>{r.label}</span>
                    {reason === r.id && <CheckIcon />}
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* ── Message + attachments + Send (reveal after reason selected) ── */}
        <AnimatePresence>
          {reason && (
            <motion.div
              key="message-block"
              variants={revealVariants}
              initial="enter"
              animate="visible"
              exit="exit"
            >
              <Card className="support-card">
                <CardContent>
                  <div className="support-message-field">
                    <label className="support-message-label">{t.support.messageLabel}</label>
                    <textarea
                      className="support-textarea"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.support.messagePlaceholder}
                      rows={5}
                      aria-label={t.support.messageLabel}
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* ── Attachments ── */}
                  <div className="support-attach">
                    {attachments.length < MAX_ATTACHMENTS && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="support-attach__input"
                          onChange={handleFileChange}
                          tabIndex={-1}
                          aria-hidden="true"
                          disabled={isSubmitting}
                        />
                        <button
                          type="button"
                          className="support-attach__trigger"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isSubmitting}
                        >
                          <PaperclipIcon />
                          {t.support.attachLabel}
                        </button>
                      </>
                    )}

                    {attachments.length > 0 && (
                      <div className="support-attach__thumbnails">
                        {attachments.map((att, idx) => (
                          <div key={att.url} className="support-attach__thumb">
                            <img src={att.url} alt={att.file.name} />
                            <button
                              type="button"
                              className="support-attach__remove"
                              onClick={() => removeAttachment(idx)}
                              aria-label={t.support.attachRemove}
                              disabled={isSubmitting}
                            >
                              <XSmallIcon />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="support-actions">
                <Button fullWidth disabled={!canSend} onClick={handleSend}>
                  {isSubmitting ? t.support.sending : t.support.send}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* ── Toast notification ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="support-toast"
            className={`support-toast support-toast--${toast.kind}`}
            variants={toastVariants}
            initial="enter"
            animate="visible"
            exit="exit"
            role="status"
            aria-live="polite"
          >
            <p className="support-toast__title">{toast.title}</p>
            <p className="support-toast__message">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
