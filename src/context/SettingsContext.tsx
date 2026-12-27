import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { change, type Settings } from '../services';
import { useStore } from './useStore';

// ─── Symbol map ───────────────────────────────────────────────────────────────

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: '€',
  USD: '$',
  GBP: '£',
  CHF: 'CHF',
  JPY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
  SEK: 'kr',
  NOK: 'kr',
  DKK: 'kr',
  PLN: 'zł',
  CZK: 'Kč',
  HUF: 'Ft',
  RON: 'lei',
};

// ─── Context types ────────────────────────────────────────────────────────────

interface SettingsContextValue {
  settings: Settings;
  /** Active currency code, e.g. "USD". */
  currency: string;
  /** Pre-derived symbol from CURRENCY_SYMBOLS map. */
  currencySymbol: string;
  /** Format a value in the chosen currency and language. */
  formatMoney: (value: number) => string;
  /** Saves the given settings. Rejects if they can't be stored. */
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { settings } = useStore().data;
  const { currency, language } = settings;
  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? '€';

  const formatMoney = useCallback(
    (value: number) =>
      new Intl.NumberFormat(language === 'hr' ? 'hr-HR' : 'en-IE', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value),
    [currency, language],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) =>
      change(data => ({ ...data, settings: { ...data.settings, ...patch } })),
    [],
  );

  const value = useMemo(
    () => ({ settings, currency, currencySymbol, formatMoney, updateSettings }),
    [settings, currency, currencySymbol, formatMoney, updateSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
