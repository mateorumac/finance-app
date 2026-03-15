import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

const onProductionDomain =
  window.location.hostname === 'tryeaseful.com' ||
  window.location.hostname.endsWith('.tryeaseful.com');

const cookieStorage = {
  getItem(key: string): string | null {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${key}=`));
    if (!match) return null;
    return decodeURIComponent(match.split('=').slice(1).join('='));
  },
  setItem(key: string, value: string): void {
    document.cookie = [
      `${key}=${encodeURIComponent(value)}`,
      'domain=.tryeaseful.com',
      'path=/',
      'max-age=34560000',
      'SameSite=Lax',
      'Secure',
    ].join('; ');
  },
  removeItem(key: string): void {
    document.cookie = [
      `${key}=`,
      'domain=.tryeaseful.com',
      'path=/',
      'max-age=0',
      'SameSite=Lax',
      'Secure',
    ].join('; ');
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: onProductionDomain ? cookieStorage : localStorage,
    // When using cookie storage the SDK strips the user object out of the
    // cookie and stores it here instead.  This keeps the shared cookie small
    // (tokens only, ~1 KB) so it never exceeds the 4096-byte browser limit.
    // On localhost cookieStorage is not used, so this has no effect there.
    userStorage: onProductionDomain ? localStorage : undefined,
  },
});
