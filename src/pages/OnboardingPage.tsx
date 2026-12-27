import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Input, Select } from "../components/ui";
import type { SelectOption } from "../components/ui";
import { CURRENCIES } from "../services";
import { useSettings } from "../context/SettingsContext";
import { useTranslation } from "../context/I18nContext";
import type { SupportedLocale } from "../i18n";
import illustrationLanguage from "../assets/onboarding/language.png";
import illustrationCurrency from "../assets/onboarding/currency.png";
import illustrationProfile from "../assets/onboarding/profile.png";
import "./OnboardingPage.css";

// ─── Data ──────────────────────────────────────────────────────────────────

const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: "en", label: "English" },
  { value: "hr", label: "Hrvatski" },
];

// ─── Animation ─────────────────────────────────────────────────────────────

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

// ─── Sub-components ────────────────────────────────────────────────────────

interface DotProgressProps {
  total: number;
  current: number;
  ariaLabel: string;
}

function DotProgress({ total, current, ariaLabel }: DotProgressProps) {
  return (
    <div
      className="ob-dots"
      role="progressbar"
      aria-valuenow={current}
      aria-valuemax={total}
      aria-label={ariaLabel}
    >
      {Array.from({ length: total }, (_, i) => {
        const idx = i + 1;
        return (
          <span
            key={i}
            className={[
              "ob-dot",
              idx === current ? "ob-dot--active" : "",
              idx < current ? "ob-dot--done" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        );
      })}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tracks slide direction: 1 = forward, -1 = back
  const [direction, setDirection] = useState(1);

  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const currencyOptions = CURRENCIES.map((code) => ({ value: code, label: t.currencies[code] }));

  function goNext() {
    setDirection(1);
    setStep((s) => Math.min(s + 1, 3));
  }

  function goBack() {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  }

  // If saving fails, StorageNotice says why and this step stays open.
  function finish(name: string) {
    setIsSubmitting(true);
    updateSettings({ displayName: name.trim() || null, onboardingDone: true }).then(
      () => navigate("/snapshot", { replace: true }),
      () => setIsSubmitting(false),
    );
  }

  function handleContinueOrFinish() {
    if (step < 3) {
      goNext();
      return;
    }
    finish(displayName);
  }

  if (settings.onboardingDone) return <Navigate to="/snapshot" replace />;

  const ctaLabel = isSubmitting
    ? t.onboarding.submitting
    : step === 3
      ? t.onboarding.finish
      : t.onboarding.continue;

  const progressAriaLabel = t.onboarding.stepProgress
    .replace("{step}", String(step))
    .replace("{total}", "3");

  return (
    <div className="onboarding">
      {/* Top bar: back + dots */}
      <div className="ob-top">
        <button
          type="button"
          className={`ob-back${step === 1 ? " ob-back--hidden" : ""}`}
          onClick={goBack}
          disabled={step === 1 || isSubmitting}
          aria-label={t.onboarding.goBack}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12.5 5L7.5 10L12.5 15"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <DotProgress total={3} current={step} ariaLabel={progressAriaLabel} />

        {/* Balancing spacer so dots stay centred */}
        <div className="ob-back ob-back--spacer" aria-hidden="true" />
      </div>

      {/* Body */}
      <div className="ob-body">
        <div className="ob-inner">
          <div className="ob-content">
            <AnimatePresence
              mode="wait"
              custom={direction}
              initial={false}
            >
              <motion.div
                key={step}
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="ob-step-wrapper"
              >
                {step === 1 && (
                  <div className="ob-step">
                    <img
                      className="ob-step__illustration"
                      src={illustrationLanguage}
                      alt=""
                      aria-hidden="true"
                    />
                    <div className="ob-step__head">
                      <h1 className="ob-step__title">{t.onboarding.languageTitle}</h1>
                      <p className="ob-step__subtitle">
                        {t.onboarding.languageSubtitle}
                      </p>
                    </div>
                    <Select
                      options={LANGUAGE_OPTIONS}
                      value={settings.language}
                      onChange={(val) => { updateSettings({ language: val as SupportedLocale }).catch(() => {}); }}
                      disabled={isSubmitting}
                    />
                  </div>
                )}

                {step === 2 && (
                  <div className="ob-step">
                    <img
                      className="ob-step__illustration"
                      src={illustrationCurrency}
                      alt=""
                      aria-hidden="true"
                    />
                    <div className="ob-step__head">
                      <h1 className="ob-step__title">{t.onboarding.currencyTitle}</h1>
                      <p className="ob-step__subtitle">
                        {t.onboarding.currencySubtitle}
                      </p>
                    </div>
                    <Select
                      options={currencyOptions}
                      value={settings.currency}
                      onChange={(val) => { updateSettings({ currency: val }).catch(() => {}); }}
                      disabled={isSubmitting}
                    />
                  </div>
                )}

                {step === 3 && (
                  <div className="ob-step">
                    <img
                      className="ob-step__illustration"
                      src={illustrationProfile}
                      alt=""
                      aria-hidden="true"
                    />
                    <div className="ob-step__head">
                      <h1 className="ob-step__title">
                        {t.onboarding.nameTitle}
                      </h1>
                      <p className="ob-step__subtitle">{t.onboarding.nameSubtitle}</p>
                    </div>
                    <Input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.onboarding.namePlaceholder}
                      maxLength={40}
                      disabled={isSubmitting}
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="ob-actions">
            <Button
              fullWidth
              disabled={isSubmitting}
              onClick={handleContinueOrFinish}
            >
              {ctaLabel}
            </Button>

            <button
              type="button"
              className={`ob-skip${step !== 3 ? " ob-skip--hidden" : ""}`}
              disabled={isSubmitting}
              onClick={() => finish("")}
            >
              {t.onboarding.skip}
            </button>

            <p className={`ob-note${step !== 3 ? " ob-note--hidden" : ""}`}>{t.onboarding.dataNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
