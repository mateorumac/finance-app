import { createContext, useContext, useReducer, useEffect, useRef, useCallback, type ReactNode } from 'react';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import type { User, AuthState } from '../types';
import { supabase } from '../lib/supabase';
import { DEFAULT_PREFERENCES } from '../constants';
import { normalizePlan } from '../utils/capabilities';

// ─── Dev-only logger ─────────────────────────────────────────────────────────

const log = import.meta.env.DEV
  ? (...args: unknown[]) => console.log('[Auth]', ...args)
  : () => {};

// ─── Profile (mirrors public.profiles table) ──────────────────────────────────

export interface Profile {
  id: string;
  email: string | null;
  plan: string;
  onboarding_done: boolean;
  display_name: string | null;
  language: string;
  currency: string | null;
  created_at?: string;
}

// ─── Context value ────────────────────────────────────────────────────────────

interface FullAuthState extends AuthState {
  profile: Profile | null;
  didUpgradeToPro: boolean;
}

interface AuthContextValue extends FullAuthState {
  logout: () => Promise<void>;
  updateProfile: (profile: Profile) => void;
  clearProUpgrade: () => void;
}

// ─── Reducer ──────────────────────────────────────────────────────────────────

type AuthAction =
  | { type: 'SET_USER'; payload: { user: User; profile: Profile } }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_PROFILE'; payload: Profile }
  | { type: 'PLAN_UPGRADED_TO_PRO'; payload: Profile }
  | { type: 'CLEAR_PRO_UPGRADE' };

const initialState: FullAuthState = {
  isAuthenticated: false,
  user: null,
  // Start as loading so ProtectedRoute shows a spinner (not a redirect) while
  // the Supabase session is being resolved on page load.
  isLoading: true,
  profile: null,
  didUpgradeToPro: false,
};

function authReducer(state: FullAuthState, action: AuthAction): FullAuthState {
  switch (action.type) {
    case 'SET_USER':
      return {
        user: action.payload.user,
        profile: action.payload.profile,
        isAuthenticated: true,
        isLoading: false,
        didUpgradeToPro: false,
      };
    case 'LOGOUT':
      return {
        user: null,
        profile: null,
        isAuthenticated: false,
        isLoading: false,
        didUpgradeToPro: false,
      };
    case 'UPDATE_PROFILE':
      if (!state.user) return state;
      return {
        ...state,
        profile: action.payload,
        user: {
          ...state.user,
          name: action.payload.display_name ?? state.user.email.split('@')[0],
        },
      };
    case 'PLAN_UPGRADED_TO_PRO':
      if (!state.user) return state;
      return {
        ...state,
        profile: action.payload,
        user: {
          ...state.user,
          name: action.payload.display_name ?? state.user.email.split('@')[0],
        },
        didUpgradeToPro: true,
      };
    case 'CLEAR_PRO_UPGRADE':
      return { ...state, didUpgradeToPro: false };
    default:
      return state;
  }
}

// ─── Locale helpers ───────────────────────────────────────────────────────────

const LOCALE_CURRENCY_MAP: Record<string, string> = {
  'en-US': 'USD', 'en-CA': 'CAD', 'en-AU': 'AUD', 'en-NZ': 'AUD',
  'en-GB': 'GBP', 'en-IE': 'EUR',
  'de-DE': 'EUR', 'de-AT': 'EUR', 'de-CH': 'CHF', 'de': 'EUR',
  'fr-FR': 'EUR', 'fr-CH': 'CHF', 'fr-CA': 'CAD', 'fr': 'EUR',
  'it-IT': 'EUR', 'it-CH': 'CHF', 'it': 'EUR',
  'es-ES': 'EUR', 'es': 'EUR',
  'nl-NL': 'EUR', 'nl': 'EUR',
  'pt-PT': 'EUR', 'pt': 'EUR',
  'sv-SE': 'SEK', 'sv': 'SEK',
  'nb-NO': 'NOK', 'nb': 'NOK', 'no': 'NOK',
  'da-DK': 'DKK', 'da': 'DKK',
  'fi-FI': 'EUR', 'fi': 'EUR',
  'pl-PL': 'PLN', 'pl': 'PLN',
  'cs-CZ': 'CZK', 'cs': 'CZK',
  'hu-HU': 'HUF', 'hu': 'HUF',
  'ro-RO': 'RON', 'ro': 'RON',
  'hr-HR': 'EUR', 'hr': 'EUR',
  'ja-JP': 'JPY', 'ja': 'JPY',
};

const VALID_CURRENCIES = new Set([
  'EUR','USD','GBP','CHF','JPY','CAD','AUD','SEK','NOK','DKK','PLN','CZK','HUF','RON',
]);

function getDefaultLanguage(): string {
  const locale = navigator.language ?? 'en';
  return locale.startsWith('hr') ? 'hr' : 'en';
}

function getDefaultCurrency(): string {
  const locale = navigator.language ?? 'en';
  const candidate = LOCALE_CURRENCY_MAP[locale] ?? LOCALE_CURRENCY_MAP[locale.split('-')[0]];
  return candidate && VALID_CURRENCIES.has(candidate) ? candidate : 'EUR';
}

// ─── Auth callback detection ──────────────────────────────────────────────────

// Returns true when we're on an OAuth / magic-link callback URL.
// In this case the Supabase SDK will exchange the code and fire SIGNED_IN shortly;
// we must NOT dispatch LOGOUT for the interim null-session INITIAL_SESSION event,
// or ProtectedRoute would briefly redirect protected pages to /auth.
function isAuthCallback(): boolean {
  return (
    new URLSearchParams(window.location.search).has('code') ||
    window.location.hash.includes('access_token=')
  );
}

// ─── Profile helpers ──────────────────────────────────────────────────────────

function makeFallbackProfile(user: SupabaseUser): Profile {
  return {
    id: user.id,
    email: user.email ?? null,
    plan: 'free',
    onboarding_done: false,
    display_name: null,
    language: 'en',
    currency: 'EUR',
  };
}

async function ensureProfile(supabaseUser: SupabaseUser): Promise<Profile> {
  log('ensureProfile: fetching for', supabaseUser.id);

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', supabaseUser.id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (existing) {
    log('ensureProfile: found', { onboarding_done: existing.onboarding_done, plan: existing.plan });
    // Normalize plan to lowercase canonical form so the rest of the app never
    // has to deal with 'Pro', 'PRO', etc. coming from manual DB edits.
    return { ...existing, plan: normalizePlan(existing.plan) } as Profile;
  }

  // First sign-in — create the profile row.
  // upsert (ignoreDuplicates) is safe if two concurrent calls race
  // (can happen in React StrictMode without the ignore flag).
  log('ensureProfile: creating new profile');
  const newProfile: Profile = {
    id: supabaseUser.id,
    email: supabaseUser.email ?? null,
    plan: 'free',
    onboarding_done: false,
    display_name: null,
    language: getDefaultLanguage(),
    currency: getDefaultCurrency(),
  };

  const { data: upserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(newProfile, { onConflict: 'id', ignoreDuplicates: true })
    .select()
    .single();

  if (upsertError) throw upsertError;
  log('ensureProfile: created', upserted);
  return upserted as Profile;
}

function toLocalUser(supabaseUser: SupabaseUser, profile: Profile): User {
  return {
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    name: profile.display_name ?? supabaseUser.email?.split('@')[0] ?? '',
    createdAt: supabaseUser.created_at,
    preferences: DEFAULT_PREFERENCES,
  };
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Track current plan in a ref so the Realtime callback always has a fresh
  // value without needing it as a reactive dependency.
  const currentPlanRef = useRef<string | null>(null);
  useEffect(() => {
    currentPlanRef.current = state.profile?.plan ?? null;
  }, [state.profile?.plan]);

  useEffect(() => {
    // `ignore` is the StrictMode guard.  React 18 mounts → cleanup → remounts.
    // Without it the async ensureProfile from the first (cleaned-up) subscription
    // keeps running and dispatches a stale SET_USER after cleanup.
    // We check `ignore` both BEFORE the await and AFTER (the cleanup can fire
    // during the DB round-trips).
    let ignore = false;

    async function handleSession(session: Session | null) {
      if (ignore) return;

      if (!session) {
        // No session.  If this is an OAuth / magic-link callback, the Supabase
        // SDK is mid-exchange — SIGNED_IN will fire shortly.  Don't dispatch
        // LOGOUT here or ProtectedRoute will briefly redirect to /auth.
        if (!isAuthCallback()) {
          log('handleSession: no session, not a callback → LOGOUT');
          dispatch({ type: 'LOGOUT' });
        } else {
          log('handleSession: no session but auth callback detected — waiting for SIGNED_IN');
        }
        return;
      }

      log('handleSession: session present, user =', session.user.email);
      try {
        const profile = await ensureProfile(session.user);
        if (ignore) return; // cleanup fired while we were awaiting DB
        log('handleSession: SET_USER, onboarding_done =', profile.onboarding_done);
        dispatch({ type: 'SET_USER', payload: { user: toLocalUser(session.user, profile), profile } });
      } catch (err) {
        if (ignore) return;
        log('handleSession: ensureProfile error (using fallback)', err);
        const fallback = makeFallbackProfile(session.user);
        dispatch({ type: 'SET_USER', payload: { user: toLocalUser(session.user, fallback), profile: fallback } });
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Bail immediately if this subscription has been cleaned up.
        if (ignore) return;

        log('onAuthStateChange:', event, '| session:', session ? 'present' : 'null');

        // SIGNED_OUT is always synchronous — dispatch directly, no DB needed.
        if (event === 'SIGNED_OUT') {
          dispatch({ type: 'LOGOUT' });
          return;
        }

        // All other events (INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED, …):
        // schedule the async work via setTimeout so it runs OUTSIDE the
        // onAuthStateChange callback body.  This is required because Supabase JS
        // v2 pauses its own state machine while the callback is executing;
        // making additional Supabase calls (ensureProfile) inside the callback
        // can dead-lock or produce duplicate events.
        setTimeout(() => handleSession(session), 0);
      }
    );

    log('onAuthStateChange: subscribed');

    return () => {
      log('onAuthStateChange: cleanup (StrictMode re-mount or unmount)');
      ignore = true;
      subscription.unsubscribe();
    };
  }, []); // empty deps — intentional, runs exactly once per mount cycle

  // Subscribe to Realtime changes on the current user's profile row.
  // Detects plan upgrades (free → pro) and updates app state immediately.
  const userId = state.user?.id;
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`profile-plan:${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        (payload) => {
          log('Realtime: raw payload received', payload);
          const rawProfile = payload.new as Profile;
          // Normalize plan so 'Pro' / 'PRO' / 'pro' all compare correctly.
          const newProfile = { ...rawProfile, plan: normalizePlan(rawProfile.plan) };
          const prevPlan = normalizePlan(currentPlanRef.current);
          const newPlan = newProfile.plan;
          log('Realtime: plan transition', { prevPlan, newPlan });
          if (prevPlan !== 'pro' && newPlan === 'pro') {
            log('Realtime: free → pro upgrade detected, dispatching PLAN_UPGRADED_TO_PRO');
            dispatch({ type: 'PLAN_UPGRADED_TO_PRO', payload: newProfile });
          } else {
            log('Realtime: profile updated via Realtime (no plan upgrade)');
            dispatch({ type: 'UPDATE_PROFILE', payload: newProfile });
          }
        }
      )
      .subscribe();

    log('Realtime: subscribed to profile changes for', userId);

    return () => {
      log('Realtime: unsubscribing from profile changes');
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const logout = async () => {
    log('logout called');
    await supabase.auth.signOut();
    // The SIGNED_OUT event from onAuthStateChange will dispatch LOGOUT.
  };

  const updateProfile = (profile: Profile) => {
    dispatch({ type: 'UPDATE_PROFILE', payload: profile });
  };

  // useCallback with empty deps: dispatch is guaranteed stable by React,
  // so this function never changes reference across renders.
  const clearProUpgrade = useCallback(() => {
    dispatch({ type: 'CLEAR_PRO_UPGRADE' });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, logout, updateProfile, clearProUpgrade }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
