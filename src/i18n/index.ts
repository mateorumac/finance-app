import { en } from './locales/en';
import { hr } from './locales/hr';
import type { Translations } from './locales/en';

export type { Translations } from './locales/en';

export type SupportedLocale = 'en' | 'hr';

const locales: Record<SupportedLocale, Translations> = { en, hr };

/**
 * Returns the translation object for `lang`.
 * Falls back to English if `lang` is unrecognised or missing.
 */
export function getTranslations(lang: string): Translations {
  return locales[lang as SupportedLocale] ?? en;
}
