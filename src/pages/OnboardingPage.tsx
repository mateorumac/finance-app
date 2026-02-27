import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Input, Select } from '../components/ui';
import type { SelectOption } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import illustrationLanguage from '../assets/onboarding/language.png';
import illustrationCurrency from '../assets/onboarding/currency.png';
import illustrationProfile from '../assets/onboarding/profile.png';
import './OnboardingPage.css';

// ─── Data ──────────────────────────────────────────────────────────────────

const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: 'en', label: 'English' },
  { value: 'hr', label: 'Hrvatski' },
];

const CURRENCY_OPTIONS: SelectOption[] = [
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'CHF', label: 'CHF — Swiss Franc' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'SEK', label: 'SEK — Swedish Krona' },
  { value: 'NOK', label: 'NOK — Norwegian Krone' },
  { value: 'DKK', label: 'DKK — Danish Krone' },
  { value: 'PLN', label: 'PLN — Polish Złoty' },
  { value: 'CZK', label: 'CZK — Czech Koruna' },
  { value: 'HUF', label: 'HUF — Hungarian Forint' },
  { value: 'RON', label: 'RON — Romanian Leu' },
];

const LOCALE_CURRENCY_MAP: Record<string, string> = {
  'en-US': 'USD', 'en-CA': 'CAD', 'en-AU': 'AUD', 'en-NZ': 'AUD',
  'en-GB': 'GBP', 'en-IE': 'EUR',
  'de-DE': 'EUR', 'de-AT': 'EUR', 'de-CH': 'CHF', 'de': 'EUR',
  'fr-FR': 'EUR', 'fr-CH': 'CHF', 'fr-CA': 'CAD', 'fr': 'EUR',
  'it-IT': 'EUR', 'it-CH': 'CHF', 'it': 'EUR',
  'es-ES': 'EUR', 'es': 'EUR',
  'nl-NL': 'EUR', 'nl': 'EUR',
  'pt-PT': 'EUR', 'pt': 'EUR',
  'sv-SE': 'SEK', 'sv': 'SEK',
  'nb-NO': 'NOK', 'nb': 'NOK', 'no': 'NOK',
  'da-DK': 'DKK', 'da': 'DKK',
  'fi-FI': 'EUR', 'fi': 'EUR',
  'pl-PL': 'PLN', 'pl': 'PLN',
  'cs-CZ': 'CZK', 'cs': 'CZK',
  'hu-HU': 'HUF', 'hu': 'HUF',
  'ro-RO': 'RON', 'ro': 'RON',
  'hr-HR': 'EUR', 'hr': 'EUR',
  'ja-JP': 'JPY', 'ja': 'JPY',
};

// ─── Helpers ───────────────────────────────────────────────────────────────

function getBrowserLanguage(): string {
  const locale = navigator.language ?? navigator.languages?.[0] ?? 'en';
  return locale.startsWith('hr') ? 'hr' : 'en';
}

function getBrowserCurrency(): string {
  const locale = navigator.language ?? 'en';
  const candidate = LOCALE_CURRENCY_MAP[locale] ?? LOCALE_CURRENCY_MAP[locale.split('-')[0]];
  return candidate !== undefined && CURRENCY_OPTIONS.some((c) => c.value === candidate)
    ? candidate
    : 'EUR';
}

// ─── Animation ─────────────────────────────────────────────────────────────

const stepVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 44 : -44,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  },
  exit: {
    opacity: 0,
    x: 0,
    transition: { duration: 0.2, ease: [0.36, 0, 1, 1] as [number, number, number, number] },
  },
};

// ─── Sub-components ────────────────────────────────────────────────────────

interface DotProgressProps {
  total: number;
  current: number;
}

function DotProgress({ total, current }: DotProgressProps) {
  return (
    <div
      className="ob-dots"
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
              'ob-dot',
              idx === current ? 'ob-dot--active' : '',
              idx < current ? 'ob-dot--done' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        );
      })}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState<string>(() => getBrowserLanguage());
  const [currency, setCurrency] = useState<string>(() => getBrowserCurrency());
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tracks slide direction: 1 = forward, -1 = back
  const direction = useRef(1);

  const { profile, updateProfile } = useAuth();
  const navigate = useNavigate();

  // If user already completed onboarding, skip straight to the app
  useEffect(() => {
    if (profile?.onboarding_done) {
      navigate('/snapshot', { replace: true });
    }
  }, [profile, navigate]);

  function goNext() {
    direction.current = 1;
    setStep((s) => Math.min(s + 1, 3));
  }

  function goBack() {
    direction.current = -1;
    setStep((s) => Math.max(s - 1, 1));
  }

  async function handleSubmit(values: { language: string; currency: string; displayName: string }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        language: values.language,
        currency: values.currency,
        display_name: values.displayName || null,
        onboarding_done: true,
      })
      .eq('id', user.id);

    if (!error) {
      if (profile) {
        updateProfile({
          ...profile,
          language: values.language,
          currency: values.currency,
          display_name: values.displayName || null,
          onboarding_done: true,
        });
      }
      navigate('/snapshot', { replace: true });
    }
  }

  function handleContinueOrFinish() {
    if (step < 3) {
      goNext();
      return;
    }
    setIsSubmitting(true);
    handleSubmit({ language, currency, displayName }).finally(() => setIsSubmitting(false));
  }

  function handleSkip() {
    setIsSubmitting(true);
    handleSubmit({ language, currency, displayName: '' }).finally(() => setIsSubmitting(false));
  }

  const ctaLabel = isSubmitting
    ? 'Setting things up…'
    : step === 3
    ? 'Start using Easeful'
    : 'Continue';

  return (
    <div className="onboarding">
      {/* Top bar: back + dots */}
      <div className="ob-top">
        <button
          type="button"
          className={`ob-back${step === 1 ? ' ob-back--hidden' : ''}`}
          onClick={goBack}
          disabled={step === 1 || isSubmitting}
          aria-label="Go back"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M12.5 5L7.5 10L12.5 15"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <DotProgress total={3} current={step} />

        {/* Balancing spacer so dots stay centred */}
        <div className="ob-back ob-back--spacer" aria-hidden="true" />
      </div>

      {/* Body — centres ob-inner when content fits, scrolls when it doesn't */}
      <div className="ob-body">
        <div className="ob-inner">
          {/* Animated step content.
               ob-content min-height prevents ob-inner from collapsing to 0 during
               the brief DOM gap between AnimatePresence unmount/mount cycles, which
               would otherwise cause ob-body's justify-content:center to reflow. */}
          <div className="ob-content">
          {/*
           * initial={false} suppresses the enter animation on the very first
           * mount of the page.  Without it, two problems occur:
           *   1. React 18 StrictMode double-mounts the component in dev,
           *      causing the enter animation to restart mid-play (visible jitter).
           *   2. framer-motion's useLayoutEffect that hides the element
           *      (opacity:0, x:44) may fire after the browser's first paint,
           *      producing a single-frame flash of the step content before the
           *      animation begins.
           * Step transitions are unaffected — enter/exit variants still run
           * normally whenever the key changes after the initial mount.
           */}
          <AnimatePresence mode="wait" custom={direction.current} initial={false}>
            <motion.div
              key={step}
              custom={direction.current}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="ob-step-wrapper"
            >
              {step === 1 && (
                <div className="ob-step">
                  <img className="ob-step__illustration" src={illustrationLanguage} alt="" aria-hidden="true" />
                  <div className="ob-step__head">
                    <h1 className="ob-step__title">Choose your language</h1>
                    <p className="ob-step__subtitle">You can change this anytime.</p>
                  </div>
                  <Select
                    options={LANGUAGE_OPTIONS}
                    value={language}
                    onChange={setLanguage}
                    disabled={isSubmitting}
                  />
                </div>
              )}

              {step === 2 && (
                <div className="ob-step">
                  <img className="ob-step__illustration" src={illustrationCurrency} alt="" aria-hidden="true" />
                  <div className="ob-step__head">
                    <h1 className="ob-step__title">Preferred currency</h1>
                    <p className="ob-step__subtitle">
                      This only affects how numbers are shown.
                    </p>
                  </div>
                  <Select
                    options={CURRENCY_OPTIONS}
                    value={currency}
                    onChange={setCurrency}
                    disabled={isSubmitting}
                  />
                </div>
              )}

              {step === 3 && (
                <div className="ob-step">
                  <img className="ob-step__illustration" src={illustrationProfile} alt="" aria-hidden="true" />
                  <div className="ob-step__head">
                    <h1 className="ob-step__title">How should we call you?</h1>
                    <p className="ob-step__subtitle">Only visible to you.</p>
                  </div>
                  <Input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    disabled={isSubmitting}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          </div>

          {/*
           * CTA lives outside the animation so it never shifts when step
           * content changes height. Skip is always rendered — visibility:hidden
           * on steps 1–2 preserves its space so the primary button never moves.
           */}
          <div className="ob-actions">
            <Button fullWidth disabled={isSubmitting} onClick={handleContinueOrFinish}>
              {ctaLabel}
            </Button>

            <button
              type="button"
              className={`ob-skip${step !== 3 ? ' ob-skip--hidden' : ''}`}
              disabled={isSubmitting}
              onClick={handleSkip}
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
