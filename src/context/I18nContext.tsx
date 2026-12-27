import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useSettings } from './SettingsContext';
import { getTranslations, type Translations, type SupportedLocale } from '../i18n';

interface I18nContextValue {
  /** Active locale code, e.g. "hr". */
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

const I18nContext = createContext<I18nContextValue | null>(null);

/** The language is a setting. Change it with `updateSettings({ language })`. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const lang = useSettings().settings.language;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nContextValue>(() => ({ lang, t: getTranslations(lang) }), [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useTranslation must be used within I18nProvider');
  return ctx;
}
