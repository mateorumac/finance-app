import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { getTranslations, type Translations, type SupportedLocale } from '../i18n';

// ─── Context type ─────────────────────────────────────────────────────────────

interface I18nContextValue {
  /** Active locale code, e.g. "hr". Defaults to "en". */
  lang: SupportedLocale;
  /**
   * Fully-typed translation object.
   * Usage: `const { t } = useTranslation(); t.welcome.subtitle`
   *
   * Adding a new screen: add a section to en.ts + hr.ts, then access it here.
   * TypeScript will error on missing keys in any locale file.
   */
  t: Translations;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();

  // Derive lang from profile. Falls back to 'en' when:
  //  - profile is not yet loaded (isLoading state)
  //  - profile.language is null/undefined
  //  - profile.language is an unsupported code (getTranslations handles this)
  const lang = (profile?.language ?? 'en') as SupportedLocale;

  // Memoize on lang string — only rebuilds the translation object when the
  // language actually changes, not on every profile object reference change.
  const value = useMemo<I18nContextValue>(
    () => ({ lang, t: getTranslations(lang) }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useTranslation must be used within I18nProvider');
  return ctx;
}
