import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Input, Select } from "../components/ui";
import type { SelectOption } from "../components/ui";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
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


const LOCALE_CURRENCY_MAP: Record<string, string> = {
  "en-US": "USD",
  "en-CA": "CAD",
  "en-AU": "AUD",
  "en-NZ": "AUD",
  "en-GB": "GBP",
  "en-IE": "EUR",
  "de-DE": "EUR",
  "de-AT": "EUR",
  "de-CH": "CHF",
  de: "EUR",
  "fr-FR": "EUR",
  "fr-CH": "CHF",
  "fr-CA": "CAD",
  fr: "EUR",
  "it-IT": "EUR",
  "it-CH": "CHF",
  it: "EUR",
  "es-ES": "EUR",
  es: "EUR",
  "nl-NL": "EUR",
  nl: "EUR",
  "pt-PT": "EUR",
  pt: "EUR",
  "sv-SE": "SEK",
  sv: "SEK",
  "nb-NO": "NOK",
  nb: "NOK",
  no: "NOK",
  "da-DK": "DKK",
  da: "DKK",
  "fi-FI": "EUR",
  fi: "EUR",
  "pl-PL": "PLN",
  pl: "PLN",
  "cs-CZ": "CZK",
  cs: "CZK",
  "hu-HU": "HUF",
  hu: "HUF",
  "ro-RO": "RON",
  ro: "RON",
  "hr-HR": "EUR",
  hr: "EUR",
  "ja-JP": "JPY",
  ja: "JPY",
};

// ─── Helpers ───────────────────────────────────────────────────────────────

function getBrowserLanguage(): string {
  const locale = navigator.language ?? navigator.languages?.[0] ?? "en";
  return locale.startsWith("hr") ? "hr" : "en";
}

const SUPPORTED_CURRENCIES = new Set([
  "EUR", "USD", "GBP", "CHF", "JPY", "CAD", "AUD",
  "SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "RON",
]);

function getBrowserCurrency(): string {
  const locale = navigator.language ?? "en";
  const candidate =
    LOCALE_CURRENCY_MAP[locale] ?? LOCALE_CURRENCY_MAP[locale.split("-")[0]];
  return candidate !== undefined && SUPPORTED_CURRENCIES.has(candidate)
    ? candidate
    : "EUR";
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
  const [language, setLanguage] = useState<string>(() => getBrowserLanguage());
  const [currency, setCurrency] = useState<string>(() => getBrowserCurrency());
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tracks slide direction: 1 = forward, -1 = back
  const direction = useRef(1);

  const { profile, updateProfile } = useAuth();
  const { t, setLang } = useTranslation();
  const navigate = useNavigate();

  const CURRENCY_OPTIONS: SelectOption[] = [
    { value: "EUR", label: t.currencies.EUR },
    { value: "USD", label: t.currencies.USD },
    { value: "GBP", label: t.currencies.GBP },
    { value: "CHF", label: t.currencies.CHF },
    { value: "JPY", label: t.currencies.JPY },
    { value: "CAD", label: t.currencies.CAD },
    { value: "AUD", label: t.currencies.AUD },
    { value: "SEK", label: t.currencies.SEK },
    { value: "NOK", label: t.currencies.NOK },
    { value: "DKK", label: t.currencies.DKK },
    { value: "PLN", label: t.currencies.PLN },
    { value: "CZK", label: t.currencies.CZK },
    { value: "HUF", label: t.currencies.HUF },
    { value: "RON", label: t.currencies.RON },
  ];

  // If user already completed onboarding, skip straight to the app
  useEffect(() => {
    if (profile?.onboarding_done) {
      navigate("/snapshot", { replace: true });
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

  async function handleSubmit(values: {
    language: string;
    currency: string;
    displayName: string;
  }) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from("profiles")
      .update({
        language: values.language,
        currency: values.currency,
        display_name: values.displayName || null,
        onboarding_done: true,
      })
      .eq("id", user.id);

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
      navigate("/snapshot", { replace: true });
    }
  }

  function handleContinueOrFinish() {
    if (step < 3) {
      goNext();
      return;
    }
    setIsSubmitting(true);
    handleSubmit({ language, currency, displayName }).finally(() =>
      setIsSubmitting(false),
    );
  }

  function handleSkip() {
    setIsSubmitting(true);
    handleSubmit({ language, currency, displayName: "" }).finally(() =>
      setIsSubmitting(false),
    );
  }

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
              custom={direction.current}
              initial={false}
            >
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
                      value={language}
                      onChange={(val) => {
                        setLanguage(val);
                        setLang(val as SupportedLocale);
                      }}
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
                      options={CURRENCY_OPTIONS}
                      value={currency}
                      onChange={setCurrency}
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
              onClick={handleSkip}
            >
              {t.onboarding.skip}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
