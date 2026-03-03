import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from '../../context/I18nContext';
import { Button } from './Button';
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

// Same timing/easing as OnboardingPage
const stepVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 44 : -44,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.42,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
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
  // Start at 0 (Welcome screen); steps 1-3 are feature steps
  const [step, setStep] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const direction = useRef(1);

  // Reset to Welcome screen whenever the flow opens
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

  // Escape key + body scroll lock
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

  const isWelcome = step === 0;
  const isLastStep = step === TOTAL_STEPS;

  const ctaLabel = isWelcome
    ? t.welcomePro.welcomeCta
    : isLastStep
      ? t.welcomePro.ctaFinish
      : t.welcomePro.ctaContinue;

  return createPortal(
    <div className={`wpm-screen${isClosing ? ' wpm-screen--closing' : ''}`}>
      {/* ── Top bar: spacer · dots (feature steps only) · spacer ── */}
      <div className="wpm-top">
        <div className="wpm-spacer" aria-hidden="true" />
        {!isWelcome && <DotProgress total={TOTAL_STEPS} current={step} />}
        <div className="wpm-spacer" aria-hidden="true" />
      </div>

      {/* ── Body ── */}
      <div className="wpm-body">
        <div className="wpm-inner">
          {/* ── Animated content area ── */}
          <div className="wpm-content">
            {/*
             * initial={false}: the welcome screen skips its enter animation on
             * first mount — the wpm-screen fade-in handles the overall appearance.
             * Subsequent step transitions animate normally.
             */}
            <AnimatePresence mode="wait" custom={direction.current} initial={false}>
              {isWelcome ? (
                <motion.div
                  key="welcome"
                  custom={direction.current}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="wpm-step-wrapper"
                >
                  <div className="wpm-welcome">
                    <span className="wpm-badge">{t.upgrade.proBadge}</span>
                    <h1 className="wpm-welcome__title">{t.welcomePro.welcomeTitle}</h1>
                    <p className="wpm-welcome__subtitle">{t.welcomePro.welcomeSubtitle}</p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={step}
                  custom={direction.current}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="wpm-step-wrapper"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Actions ── */}
          <div className="wpm-actions">
            <Button fullWidth onClick={handleNext}>
              {ctaLabel}
            </Button>
            {/* Always rendered; invisible on welcome to preserve button-row height */}
            <button
              type="button"
              className={`wpm-skip${isWelcome ? ' wpm-skip--hidden' : ''}`}
              onClick={handleClose}
              tabIndex={isWelcome ? -1 : undefined}
              aria-hidden={isWelcome}
            >
              {t.welcomePro.skip}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
