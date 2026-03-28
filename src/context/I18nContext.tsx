import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { getTranslations, type Translations, type SupportedLocale } from '../i18n';

// ─── Storage / cookie helpers ─────────────────────────────────────────────────

const STORAGE_KEY = 'easeful_lang';
const SUPPORTED_LOCALES: SupportedLocale[] = ['en', 'hr'];

/**
 * Read the `lang` cookie set by the marketing site (tryeaseful.com).
 * The cookie is scoped to `.tryeaseful.com` so it's readable on app.tryeaseful.com.
 * Returns null if the cookie is absent or contains an unsupported locale (e.g. 'de').
 */
function readCookieLang(): SupportedLocale | null {
  try {
    const match = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('lang='));
    if (!match) return null;
    const value = match.slice('lang='.length).trim();
    return SUPPORTED_LOCALES.includes(value as SupportedLocale)
      ? (value as SupportedLocale)
      : null;
  } catch {
    return null;
  }
}

function readStoredLang(): SupportedLocale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED_LOCALES.includes(stored as SupportedLocale)) {
      return stored as SupportedLocale;
    }
    // No explicit app preference — fall back to the marketing-site cookie
    return readCookieLang() ?? 'en';
  } catch {
    // localStorage unavailable (private browsing quota, sandboxed iframe, etc.)
    return readCookieLang() ?? 'en';
  }
}

function writeStoredLang(lang: SupportedLocale): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Silently ignore — UI still works, persistence just won't survive the session
  }
}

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
  /**
   * Imperatively switch the active language and persist it to localStorage.
   * Used by OnboardingPage to reflect the selection immediately before the
   * profile has been saved to the database.
   */
  setLang: (lang: SupportedLocale) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const { profile, isLoading } = useAuth();

  // ── Bootstrap from localStorage ──────────────────────────────────────────
  // Initialise lang from localStorage so that public pages (Welcome, Auth)
  // render in the correct language on the very first paint — before the
  // Supabase session has resolved and profile is available.
  const [lang, setLangState] = useState<SupportedLocale>(readStoredLang);

  // ── Public setter — also persists to localStorage ─────────────────────────
  // Used by OnboardingPage so selecting a language immediately switches the UI
  // without waiting for the profile to be saved to the database.
  const setLang = useCallback((newLang: SupportedLocale) => {
    setLangState(newLang);
    writeStoredLang(newLang);
  }, []);

  // ── Sync with DB when auth resolves ──────────────────────────────────────
  useEffect(() => {
    // While auth is still loading, don't touch lang.  ProtectedRoute shows a
    // spinner for protected pages, and public pages are already rendering
    // correctly from localStorage — no action needed yet.
    if (isLoading) return;

    if (!profile) {
      // Logged out: keep whatever localStorage says (already applied via
      // useState above).  If the user visits the Welcome/Auth page after
      // logging out, they see the last-used language without any flicker.
      return;
    }

    // Authenticated: the database is the source of truth.
    // Apply the DB language and sync localStorage so it matches for the
    // next logged-out visit.
    const profileLang = (profile.language ?? 'en') as SupportedLocale;
    setLang(profileLang);
  }, [profile?.language, isLoading, setLang]);
  // Note: `profile?.language` (not `profile`) as the dep so the effect only
  // fires when the actual language string changes — not on every profile
  // object reference change (e.g. display_name update).

  // ── Value ─────────────────────────────────────────────────────────────────
  // Memoize on `lang` — only rebuilds when the language actually changes.
  const value = useMemo<I18nContextValue>(
    () => ({ lang, t: getTranslations(lang), setLang }),
    [lang, setLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useTranslation must be used within I18nProvider');
  return ctx;
}
