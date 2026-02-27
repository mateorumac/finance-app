import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Button, Card, Input } from '../components/ui';
import logoIcon from '../assets/logo.png';
import './AuthPage.css';

type AuthMode = 'login' | 'signup' | 'magic';

// ─── Google icon (inline SVG — no extra dep) ────────────────────────────────

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [signupPending, setSignupPending] = useState(false);

  const { isAuthenticated, isLoading, profile } = useAuth();
  const navigate = useNavigate();
  // Guard: only navigate once, even if state dispatches fire more than once
  // (can happen in React StrictMode or from concurrent onAuthStateChange events).
  const navigated = useRef(false);

  // Single redirect handler for all auth methods (email/password, magic link, OAuth).
  // Waits for both auth initialisation (isLoading: false) AND profile to be present
  // before deciding where to send the user.
  useEffect(() => {
    if (!isLoading && isAuthenticated && profile !== null && !navigated.current) {
      navigated.current = true;
      const dest = profile.onboarding_done ? '/snapshot' : '/onboarding';
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, isLoading, profile, navigate]);

  // ── Email + password ──────────────────────────────────────────────────────

  const handleEmailPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        // onAuthStateChange → context update → useEffect above → navigate
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name || email.split('@')[0] } },
        });
        if (err) throw err;
        // If email confirmation is required, session will be null
        if (!data.session) {
          setSignupPending(true);
        }
        // If confirmation disabled, session fires → context → useEffect navigates
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Magic link ────────────────────────────────────────────────────────────

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { error: err } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth` },
      });
      if (err) throw err;
      setMagicLinkSent(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Google OAuth ──────────────────────────────────────────────────────────

  const handleGoogle = async () => {
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    if (err) setError(err.message);
    // Browser redirects away; on return, Supabase SDK + onAuthStateChange handles session
  };

  // ── Helpers ───────────────────────────────────────────────────────────────

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setMagicLinkSent(false);
    setSignupPending(false);
  };

  // ── Loading splash ────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  // ── Success states ────────────────────────────────────────────────────────

  if (magicLinkSent) {
    return (
      <div className="auth">
        <div className="auth__content page-content">
          <div className="auth__header">
            <img src={logoIcon} alt="Easeful" className="auth__logo" width={56} height={56} loading="eager" decoding="async" />
            <h1 className="auth__title">Check your inbox</h1>
            <p className="auth__subtitle">
              We sent a sign-in link to <strong>{email}</strong>. Click it to continue.
            </p>
          </div>
          <p className="auth__toggle">
            <button onClick={() => switchMode('login')} className="auth__toggle-btn" type="button">
              Back to sign in
            </button>
          </p>
        </div>
      </div>
    );
  }

  if (signupPending) {
    return (
      <div className="auth">
        <div className="auth__content page-content">
          <div className="auth__header">
            <img src={logoIcon} alt="Easeful" className="auth__logo" width={56} height={56} loading="eager" decoding="async" />
            <h1 className="auth__title">Confirm your email</h1>
            <p className="auth__subtitle">
              We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account.
            </p>
          </div>
          <p className="auth__toggle">
            <button onClick={() => switchMode('login')} className="auth__toggle-btn" type="button">
              Back to sign in
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ── Titles per mode ───────────────────────────────────────────────────────

  const titles: Record<AuthMode, { title: string; subtitle: string }> = {
    login: { title: 'Welcome back', subtitle: 'Pick up where you left off' },
    signup: { title: 'Create your account', subtitle: 'Start planning your financial future' },
    magic: { title: 'Sign in with email', subtitle: "We'll send you a link. No password needed." },
  };
  const { title, subtitle } = titles[mode];

  // ── Main form ─────────────────────────────────────────────────────────────

  return (
    <div className="auth">
      <div className="auth__content page-content">
        <div className="auth__header">
          <img
            src={logoIcon}
            alt="Easeful"
            className="auth__logo"
            width={56}
            height={56}
            loading="eager"
            decoding="async"
          />
          <h1 className="auth__title">{title}</h1>
          <p className="auth__subtitle">{subtitle}</p>
        </div>

        <Card padding="lg">
          {mode === 'magic' ? (
            <form onSubmit={handleMagicLink} className="auth__form">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />

              {error && <p className="auth__error">{error}</p>}

              <Button type="submit" fullWidth disabled={isSubmitting}>
                {isSubmitting ? 'Sending…' : 'Send magic link'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleEmailPassword} className="auth__form">
              {mode === 'signup' && (
                <Input
                  label="Name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                />
              )}

              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />

              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Create a password' : 'Enter password'}
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />

              {error && <p className="auth__error">{error}</p>}

              <div className="auth__form-actions">
                <Button type="submit" fullWidth disabled={isSubmitting}>
                  {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
                </Button>
                {mode === 'login' && (
                  <button
                    type="button"
                    className="auth__magic-link-btn"
                    onClick={() => switchMode('magic')}
                    disabled={isSubmitting}
                  >
                    Use magic link instead
                  </button>
                )}
              </div>
            </form>
          )}
        </Card>

        {/* Mode toggles */}
        <p className="auth__toggle">
          {mode === 'login' && (
            <>
              Don&apos;t have an account?{' '}
              <button onClick={() => switchMode('signup')} className="auth__toggle-btn" type="button">
                Sign up
              </button>
            </>
          )}
          {mode === 'signup' && (
            <>
              Already have an account?{' '}
              <button onClick={() => switchMode('login')} className="auth__toggle-btn" type="button">
                Sign in
              </button>
            </>
          )}
          {mode === 'magic' && (
            <>
              Use password instead?{' '}
              <button onClick={() => switchMode('login')} className="auth__toggle-btn" type="button">
                Sign in
              </button>
            </>
          )}
        </p>

        {/* "or" divider + Google OAuth */}
        <div className="auth__divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="auth__oauth-btn"
          onClick={handleGoogle}
          disabled={isSubmitting}
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <p className="auth__note">Your data is securely stored and accessible only to you.</p>
      </div>
    </div>
  );
}
