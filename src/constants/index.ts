import type { UserPreferences } from '../types';

// Storage
export const STORAGE_KEY = 'runway-calculator-data';
export const STORAGE_VERSION = 1;

// Zone thresholds (in months)
export const DEFAULT_THRESHOLDS = {
  safe: 12,     // 12+ months = safe
  caution: 6,   // 6-12 months = caution
  stress: 3,    // 3-6 months = stress
  // Below 3 months = critical
};

// Default user preferences
export const DEFAULT_PREFERENCES: UserPreferences = {
  currency: 'USD',
  safeZoneMonths: 12,
  cautionZoneMonths: 6,
  stressZoneMonths: 3,
};

// Slider configurations
export const SLIDER_CONFIGS = {
  income: {
    min: 0,
    max: 25000,
    step: 100,
    defaultRange: { min: 3000, max: 5000 },
  },
  sideIncome: {
    min: 0,
    max: 10000,
    step: 50,
    defaultRange: { min: 0, max: 500 },
  },
  fixedCosts: {
    min: 0,
    max: 10000,
    step: 50,
    defaultRange: { min: 1500, max: 2000 },
  },
  variableCosts: {
    min: 0,
    max: 5000,
    step: 50,
    defaultRange: { min: 500, max: 1000 },
  },
  savings: {
    min: 0,
    max: 500000,
    step: 1000,
    default: 10000,
  },
  investments: {
    min: 0,
    max: 1000000,
    step: 1000,
    default: 0,
  },
  debt: {
    min: 0,
    max: 200000,
    step: 1000,
    default: 0,
  },
  debtPayment: {
    min: 0,
    max: 3000,
    step: 25,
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

// Zone colors for UI
export const ZONE_COLORS = {
  safe: {
    bg: '#dcfce7',
    text: '#166534',
    border: '#86efac',
  },
  caution: {
    bg: '#fef9c3',
    text: '#854d0e',
    border: '#fde047',
  },
  stress: {
    bg: '#fed7aa',
    text: '#c2410c',
    border: '#fdba74',
  },
  critical: {
    bg: '#fecaca',
    text: '#dc2626',
    border: '#f87171',
  },
};

// Currency formatter
export const formatCurrency = (value: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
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
