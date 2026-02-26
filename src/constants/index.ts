import type { UserPreferences } from '../types';

// Storage
export const STORAGE_KEY = 'runway-calculator-data';
export const STORAGE_VERSION = 1;

// ============================================
// Currency Configuration (centralized)
// ============================================
export const CURRENCY_CONFIG = {
  code: 'EUR',
  symbol: '€',
  locale: 'de-DE', // German locale uses comma for decimals, period for thousands
} as const;

// Zone thresholds (in months)
export const DEFAULT_THRESHOLDS = {
  safe: 12,     // 12+ months = safe
  caution: 6,   // 6-12 months = caution
  stress: 3,    // 3-6 months = stress
  // Below 3 months = critical
};

// Default user preferences
export const DEFAULT_PREFERENCES: UserPreferences = {
  currency: CURRENCY_CONFIG.code,
  safeZoneMonths: 12,
  cautionZoneMonths: 6,
  stressZoneMonths: 3,
};

// Slider configurations - generous limits to accommodate all income levels
export const SLIDER_CONFIGS = {
  income: {
    min: 0,
    max: 50000,
    step: 100,
    defaultRange: { min: 3000, max: 5000 },
  },
  sideIncome: {
    min: 0,
    max: 25000,
    step: 100,
    defaultRange: { min: 0, max: 500 },
  },
  fixedCosts: {
    min: 0,
    max: 30000,
    step: 100,
    defaultRange: { min: 1500, max: 2000 },
  },
  variableCosts: {
    min: 0,
    max: 20000,
    step: 100,
    defaultRange: { min: 500, max: 1000 },
  },
  savings: {
    min: 0,
    max: 1000000,
    step: 1000,
    default: 10000,
  },
  investments: {
    min: 0,
    max: 2000000,
    step: 1000,
    default: 0,
  },
  debt: {
    min: 0,
    max: 500000,
    step: 1000,
    default: 0,
  },
  debtPayment: {
    min: 0,
    max: 10000,
    step: 50,
    defaultRange: { min: 0, max: 0 },
  },
};

// Scenario presets
export const SCENARIO_PRESETS = {
  stay: {
    name: 'Stay at Current Job',
    type: 'stay' as const,
    adjustments: {
      primaryIncome: null,
      sideIncome: null,
      fixedCosts: null,
      variableCosts: null,
    },
  },
  quit: {
    name: 'Quit Job',
    type: 'quit' as const,
    adjustments: {
      primaryIncome: { min: 0, max: 0 },
      sideIncome: null,
      fixedCosts: null,
      variableCosts: null,
    },
  },
  reduce: {
    name: 'Reduce Hours (50%)',
    type: 'reduce' as const,
    adjustments: {
      primaryIncome: null, // Calculated at runtime
      sideIncome: null,
      fixedCosts: null,
      variableCosts: null,
    },
  },
};

// Zone colors for UI - dark theme, soft and calm
export const ZONE_COLORS = {
  safe: {
    bg: 'rgba(110, 231, 183, 0.12)',
    text: '#6ee7b7',
    border: 'rgba(110, 231, 183, 0.25)',
  },
  caution: {
    bg: 'rgba(252, 211, 77, 0.10)',
    text: '#fcd34d',
    border: 'rgba(252, 211, 77, 0.20)',
  },
  stress: {
    bg: 'rgba(253, 186, 116, 0.10)',
    text: '#fdba74',
    border: 'rgba(253, 186, 116, 0.20)',
  },
  critical: {
    bg: 'rgba(252, 165, 165, 0.10)',
    text: '#fca5a5',
    border: 'rgba(252, 165, 165, 0.20)',
  },
};

// Currency formatter - uses centralized config by default.
// Pass an explicit `currency` code to override (used by PDF utilities that
// receive the user's currency as a plain string rather than via context).
export const formatCurrency = (value: number, currency: string = CURRENCY_CONFIG.code): string => {
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Months formatter
export const formatMonths = (months: number): string => {
  if (months === Infinity) return 'Indefinite';
  if (months < 1) return 'Less than 1 month';
  if (months < 12) return `${Math.round(months)} month${months >= 1.5 ? 's' : ''}`;
  const years = months / 12;
  if (years < 2) return `${Math.round(months)} months`;
  return `${years.toFixed(1)} years`;
};
