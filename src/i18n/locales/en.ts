// ─── English (default) ────────────────────────────────────────────────────────
//
// This file is the source of truth for all translation keys.
// Every other locale must satisfy the `Translations` type derived from here,
// which guarantees no keys go missing when new strings are added.

export const en = {
  welcome: {
    subtitle: "Financial clarity for life's big decisions",
    jobTitle: 'Can I afford to quit my job?',
    jobDesc: 'See exactly how many months you can sustain yourself',
    citiesTitle: 'What if I move cities?',
    citiesDesc: 'Compare scenarios to understand the real impact',
    businessTitle: 'Should I start a side business?',
    businessDesc: 'Model different income streams and see your safety margin',
    valueProp1: 'No bank connections. No complex budgets.',
    valueProp2: 'Just honest numbers that help you decide.',
    cta: 'Get Started',
    privacy: 'Designed to help you think clearly.',
  },

  auth: {
    // ── Mode titles & subtitles ──────────────────────────────────────────────
    loginTitle: 'Welcome back',
    loginSubtitle: 'Pick up where you left off',
    signupTitle: 'Create your account',
    signupSubtitle: 'Start planning your financial future',
    magicTitle: 'Sign in with email',
    magicSubtitle: "We'll send you a link. No password needed.",

    // ── Form fields ──────────────────────────────────────────────────────────
    emailLabel: 'Email',
    passwordLabel: 'Password',
    passwordEnter: 'Enter password',
    passwordCreate: 'Create a password',

    // ── Submit buttons ───────────────────────────────────────────────────────
    submitLogin: 'Sign in',
    submitSignup: 'Create account',
    submitMagic: 'Send magic link',
    submitting: 'Please wait…',
    submittingMagic: 'Sending…',

    // ── Secondary actions ────────────────────────────────────────────────────
    magicLinkBtn: 'Use magic link instead',
    usePasswordPre: 'Use password instead?',

    // ── Mode toggles ─────────────────────────────────────────────────────────
    noAccountPre: "Don't have an account?",
    signUp: 'Sign up',
    haveAccountPre: 'Already have an account?',
    signIn: 'Sign in',

    // ── OAuth ────────────────────────────────────────────────────────────────
    or: 'or',
    continueGoogle: 'Continue with Google',

    // ── Bottom note ──────────────────────────────────────────────────────────
    privacyNote: 'Your data is securely stored and accessible only to you.',

    // ── Magic link sent state ────────────────────────────────────────────────
    // magicSentPre + <email> + ". " + magicSentPost
    magicSentTitle: 'Check your inbox',
    magicSentPre: 'We sent a sign-in link to',
    magicSentPost: 'Click it to continue.',
    backToSignIn: 'Back to sign in',

    // ── Signup pending (email confirmation required) ──────────────────────────
    // signupPendingPre + <email> + ". " + signupPendingPost
    signupPendingTitle: 'Confirm your email',
    signupPendingPre: 'We sent a confirmation link to',
    signupPendingPost: 'Click it to activate your account.',
  },
} as const;

export type Translations = typeof en;
