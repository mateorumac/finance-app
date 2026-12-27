// Removes what earlier versions left in the browser: sign-in tokens, a few flags
// and Google Analytics cookies. Can be deleted once old visitors have been back.

const ANALYTICS_COOKIE = '_ga_1K6L5BHL4Y';

function expireCookie(name: string, domain?: string): void {
  document.cookie = `${name}=; path=/; max-age=0${domain ? `; domain=${domain}` : ''}`;
}

export function removeOldTraces(): void {
  try {
    Object.keys(localStorage)
      .filter(key => /^(sb-.+-auth-token|easeful_pro_welcome_shown_|easeful_first_snapshot_)/.test(key))
      .forEach(key => localStorage.removeItem(key));

    if (!document.cookie.includes('_ga')) return;
    const parts = window.location.hostname.split('.');
    const domains = parts.map((_, i) => parts.slice(i).join('.')).filter(d => d.includes('.'));
    expireCookie(ANALYTICS_COOKIE);
    domains.forEach(domain => expireCookie(ANALYTICS_COOKIE, domain));
    // `_ga` on mateorumac.com is shared with the portfolio, so it is left alone.
    expireCookie('_ga');
    domains.filter(d => d !== 'mateorumac.com').forEach(domain => expireCookie('_ga', domain));
  } catch { /* storage is blocked: nothing to clean */ }
}
