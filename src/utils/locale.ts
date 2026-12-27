import type { SupportedLocale } from '../i18n';

const LOCALE_CURRENCY_MAP: Record<string, string> = {
  'en-US': 'USD', 'en-CA': 'CAD', 'en-AU': 'AUD', 'en-NZ': 'AUD', 'en-GB': 'GBP',
  'de-CH': 'CHF', 'fr-CH': 'CHF', 'it-CH': 'CHF', 'fr-CA': 'CAD',
  sv: 'SEK', nb: 'NOK', no: 'NOK', da: 'DKK', pl: 'PLN', cs: 'CZK', hu: 'HUF', ro: 'RON', ja: 'JPY',
};

export function getBrowserLanguage(): SupportedLocale {
  return (navigator.language ?? 'en').startsWith('hr') ? 'hr' : 'en';
}

export function getBrowserCurrency(): string {
  const locale = navigator.language ?? 'en';
  return LOCALE_CURRENCY_MAP[locale] ?? LOCALE_CURRENCY_MAP[locale.split('-')[0]] ?? 'EUR';
}
