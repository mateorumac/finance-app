/**
 * Centralised billing helpers.
 * All upgrade and subscription management CTAs in the app should use these
 * helpers so the destination is always consistent and easy to change.
 */

const BASE_URL = 'https://tryeaseful.com';
const SUPPORTED_LANGS = ['en', 'hr'] as const;

/** Returns a validated lang segment for billing URLs, falling back to 'en'. */
function billingLang(lang: string): string {
  return (SUPPORTED_LANGS as readonly string[]).includes(lang) ? lang : 'en';
}

/** Opens the website checkout page in a new tab. */
export function openCheckout(lang: string): void {
  window.open(`${BASE_URL}/${billingLang(lang)}/billing/checkout`, '_blank', 'noopener,noreferrer');
}

/** Opens the website subscription management page in a new tab. */
export function openManage(lang: string): void {
  window.open(`${BASE_URL}/${billingLang(lang)}/billing/manage`, '_blank', 'noopener,noreferrer');
}
