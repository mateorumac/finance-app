import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from '../../context/I18nContext';
import { Button } from './Button';
import illustrationStep0 from '../../assets/pro/step0.png';
import illustrationStep1 from '../../assets/pro/step1.png';
import illustrationStep2 from '../../assets/pro/step2.png';
import illustrationStep3 from '../../assets/pro/step3.png';
import './WelcomeProModal.css';

interface WelcomeProModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Step 0 = Welcome screen (no dots, no skip)
// Steps 1-3 = feature steps (dots, skip)
const TOTAL_STEPS = 3;

// Premium easing — cubic-bezier, no bounce
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Horizontal slide for feature step transitions (matches OnboardingPage)
const stepVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 44 : -44,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.42, ease: EASE },
  },
  exit: {
    opacity: 0,
    x: 0,
    transition: {
      duration: 0.2,
      ease: [0.36, 0, 1, 1] as [number, number, number, number],
    },
  },
};

function DotProgress({ total, current }: { total: number; current: number }) {
  return (
    <div
      className="wpm-dots"
      role="progressbar"
      aria-valuenow={current}
      aria-valuemax={total}
      aria-label={`Step ${current} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => {
        const idx = i + 1;
        return (
          <span
            key={i}
            className={[
              'wpm-dot',
              idx === current ? 'wpm-dot--active' : '',
              idx < current ? 'wpm-dot--done' : '',
            ].filter(Boolean).join(' ')}
          />
        );
      })}
    </div>
  );
}

export function WelcomeProModal({ isOpen, onClose }: WelcomeProModalProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const direction = useRef(1);

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
      setStep(0);
      direction.current = 1;
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => onClose(), 200);
  }, [onClose]);

  const handleNext = useCallback(() => {
    if (step < TOTAL_STEPS) {
      direction.current = 1;
      setStep(s => s + 1);
    } else {
      handleClose();
    }
  }, [step, handleClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const illustrations = [illustrationStep1, illustrationStep2, illustrationStep3];

  const steps = [
    { title: t.welcomePro.step1Title, desc: t.welcomePro.step1Desc },
    { title: t.welcomePro.step2Title, desc: t.welcomePro.step2Desc },
    { title: t.welcomePro.step3Title, desc: t.welcomePro.step3Desc },
  ];

  const isLastStep = step === TOTAL_STEPS;

  return createPortal(
    <div className={`wpm-screen${isClosing ? ' wpm-screen--closing' : ''}`}>
      {/* ── Top bar — dots only on feature steps ── */}
      <div className="wpm-top">
        <div className="wpm-spacer" aria-hidden="true" />
        {step > 0 && <DotProgress total={TOTAL_STEPS} current={step} />}
        <div className="wpm-spacer" aria-hidden="true" />
      </div>

      {/*
       * Body — AnimatePresence at this level lets the welcome branch and the
       * feature-step branch be completely independent layouts. Welcome uses
       * staggered individual motion elements; steps use a single horizontal slide.
       */}
      <div className="wpm-body">
        <AnimatePresence mode="wait" custom={direction.current}>
          {step === 0 ? (
            /* ── Welcome: staggered premium reveal ── */
            <motion.div
              key="welcome"
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              className="wpm-inner wpm-inner--welcome"
            >
              {/* Illustration — step0 asset, 10 % larger than feature steps */}
              <div className="wpm-content wpm-content--welcome">
                <div className="wpm-welcome-wrap">
                  <motion.img
                    className="wpm-welcome__illustration"
                    src={illustrationStep0}
                    alt=""
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.08, ease: EASE }}
                  />

                  {/* Badge + title + subtitle */}
                  <div className="wpm-welcome__text">
                    <motion.span
                      className="wpm-badge"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.12, ease: EASE }}
                    >
                      {t.upgrade.proBadge}
                    </motion.span>

                    <motion.h1
                      className="wpm-welcome__title"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.16, ease: EASE }}
                    >
                      {t.welcomePro.welcomeTitle}
                    </motion.h1>

                    <motion.p
                      className="wpm-welcome__subtitle"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.20, ease: EASE }}
                    >
                      {t.welcomePro.welcomeSubtitle}
                    </motion.p>
                  </div>
                </div>
              </div>

              {/* CTA */}
              <motion.div
                className="wpm-actions wpm-welcome__actions"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.26, ease: EASE }}
              >
                <Button fullWidth onClick={handleNext}>
                  {t.welcomePro.welcomeCta}
                </Button>
                <span className="wpm-skip wpm-skip--placeholder" aria-hidden="true" />
              </motion.div>
            </motion.div>
          ) : (
            /* ── Feature steps: horizontal slide ── */
            <motion.div
              key={step}
              custom={direction.current}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="wpm-inner"
            >
              <div className="wpm-content">
                <div className="wpm-step">
                  <img
                    className="wpm-step__illustration"
                    src={illustrations[step - 1]}
                    alt=""
                    aria-hidden="true"
                  />
                  <div className="wpm-step__head">
                    <h1 className="wpm-step__title">{steps[step - 1].title}</h1>
                    <p className="wpm-step__desc">{steps[step - 1].desc}</p>
                  </div>
                </div>
              </div>

              <div className="wpm-actions">
                <Button fullWidth onClick={handleNext}>
                  {isLastStep ? t.welcomePro.ctaFinish : t.welcomePro.ctaContinue}
                </Button>
                <button type="button" className="wpm-skip" onClick={handleClose}>
                  {t.welcomePro.skip}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>,
    document.body
  );
}
