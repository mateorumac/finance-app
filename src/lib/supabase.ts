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
  },
});
