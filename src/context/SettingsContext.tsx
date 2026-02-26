import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

// ─── Symbol map ───────────────────────────────────────────────────────────────

export const CURRENCY_SYMBOLS: Record<string, string> = {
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

// ─── Locale helper ────────────────────────────────────────────────────────────

/**
 * Returns a BCP-47 locale string suitable for Intl.NumberFormat.
 * Priority: profile language → browser → "en".
 */
function resolveLocale(language?: string | null): string {
  if (language === 'hr') return 'hr-HR';
  if (language === 'en') return 'en-IE';
  return navigator.language ?? 'en';
}

// ─── Context types ────────────────────────────────────────────────────────────

interface SettingsContextValue {
  /** Active currency code, e.g. "USD". Defaults to "EUR". */
  currency: string;
  /** Pre-derived symbol from CURRENCY_SYMBOLS map. */
  currencySymbol: string;
  /**
   * Format a numeric value as currency using Intl.NumberFormat.
   * Respects the user's profile currency and language.
   */
  formatMoney: (value: number) => string;
  /**
   * Optimistically updates currency in context and persists to Supabase.
   * Reverts on error.
   */
  setCurrency: (code: string) => Promise<{ error: string | null }>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { profile, updateProfile } = useAuth();

  // Local state — initialises from profile, stays in sync via useEffect
  const [currency, setCurrencyState] = useState<string>(
    profile?.currency ?? 'EUR'
  );

  // Sync whenever the profile changes (e.g. initial load, profile update)
  useEffect(() => {
    setCurrencyState(profile?.currency ?? 'EUR');
  }, [profile?.currency]);

  const currencySymbol = CURRENCY_SYMBOLS[currency] ?? '€';

  const locale = resolveLocale(profile?.language);

  const formatMoney = (value: number): string => {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      // Fallback if Intl fails for an unexpected code
      return `${currencySymbol}${Math.round(value).toLocaleString()}`;
    }
  };

  const setCurrency = async (code: string): Promise<{ error: string | null }> => {
    if (!profile) return { error: 'Not logged in' };

    const previous = currency;
    // Optimistic update
    setCurrencyState(code);

    const { error } = await supabase
      .from('profiles')
      .update({ currency: code })
      .eq('id', profile.id);

    if (error) {
      // Revert
      setCurrencyState(previous);
      return { error: error.message };
    }

    // Keep AuthContext profile in sync
    updateProfile({ ...profile, currency: code });
    return { error: null };
  };

  return (
    <SettingsContext.Provider value={{ currency, currencySymbol, formatMoney, setCurrency }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
