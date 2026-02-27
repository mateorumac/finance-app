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

  // ─── Export modal ─────────────────────────────────────────────────────────────
  export: {
    // ── Loader ────────────────────────────────────────────────────────────────
    loaderPreparing: 'Preparing your Decision Summary…',
    loaderFinalizing: 'Finalizing your report…',

    // ── Modal header ──────────────────────────────────────────────────────────
    title: 'Export Decision Summary',
    subtitle: 'Choose what you want to include.',

    // ── Section checkboxes ────────────────────────────────────────────────────
    snapshot: 'My Current Situation',
    scenariosGroup: 'Scenarios',
    scenarioComparison: 'Scenario Comparison',
    outcomes: 'Range of Outcomes',
    timeline: 'Risk Timeline',
    whatIfs: 'What Needs to Go Right',
    zone: 'Zone Summary',

    // ── Appearance ────────────────────────────────────────────────────────────
    appearance: 'Appearance',
    darkLabel: 'Dark (App style)',
    darkHint: 'Recommended',
    lightLabel: 'Light (Print friendly)',
    lightHint: 'Better for printing and saving ink.',

    // ── Actions ───────────────────────────────────────────────────────────────
    cancel: 'Cancel',
    generate: 'Generate PDF',
    generating: 'Generating…',
  },

  // ─── Snapshot page ────────────────────────────────────────────────────────────
  snapshot: {
    // ── Page headers ──────────────────────────────────────────────────────────
    pageTitle: 'Your Financial Snapshot',
    pageSubtitleView: 'This is your current financial state.',
    pageSubtitleCreate: 'Build a picture of your current financial situation.',

    // ── Snapshot view card ────────────────────────────────────────────────────
    createdOn: 'Created',
    labelIncome: 'Income',
    labelExpenses: 'Expenses',
    labelSavings: 'Savings',
    labelDebt: 'Debt',
    noDebt: 'None',
    createNew: 'Create New Snapshot',
    viewScenarios: 'View Scenarios',
    manageSnapshots: 'Manage snapshots',

    // ── Wizard step titles ────────────────────────────────────────────────────
    stepIncome: 'Income',
    stepExpenses: 'Expenses',
    stepDebts: 'Debts & Savings',
    stepSummary: 'Summary',

    // ── Wizard navigation & name input ────────────────────────────────────────
    back: 'Back',
    next: 'Next',
    review: 'Review',
    saveBtn: 'Save & Continue',
    savingBtn: 'Saving...',
    nameLabel: 'Snapshot Name',
    namePlaceholder: 'Give this snapshot a name (optional)',
    nameHint: 'e.g. "current situation", "before quitting", "after raise"',
    // Prefix used for auto-generated names when left blank
    autoName: 'Snapshot',

    // ── Income step ───────────────────────────────────────────────────────────
    incomeIntro: "Let's start with your income. Enter a range if your income varies, or use exact mode for fixed amounts.",
    primaryIncome: 'Primary Income',
    primaryIncomeHelp: 'Your regular salary or main income source (after taxes)',
    sideIncome: 'Side Income',
    sideIncomeHelp: 'Freelance work, rental income, dividends, etc.',
    optional: 'Optional',

    // ── Expenses step ─────────────────────────────────────────────────────────
    expensesIntro: "Now let's look at your monthly expenses. Ranges help capture months where spending varies.",
    fixedCosts: 'Fixed Costs',
    fixedCostsHelp: 'Rent, utilities, insurance, subscriptions – costs that stay the same',
    variableCosts: 'Variable Costs',
    variableCostsHelp: 'Food, transport, entertainment – costs that change month to month',

    // ── Debts & Investments step ──────────────────────────────────────────────
    debtsIntro: 'This step is optional. Add your savings and debts to get a more complete picture of your runway.',
    savingsSection: 'Savings & Investments',
    liquidSavings: 'Liquid Savings',
    liquidSavingsHelp: 'Cash and easily accessible funds',
    investments: 'Investments',
    investmentsHelp: 'Stocks, retirement accounts (may have withdrawal penalties)',
    debtsSection: 'Debts',
    totalDebt: 'Total Debt',
    totalDebtHelp: 'Credit cards, personal loans (not mortgage)',
    monthlyDebtPayment: 'Monthly Debt Payments',
    monthlyDebtPaymentHelp: 'Minimum required monthly payments',

    // ── Summary step ──────────────────────────────────────────────────────────
    summaryIntro: "Here's your financial snapshot. This is your current situation at a glance.",
    monthlyIncome: 'Monthly Income',
    primaryLabel: 'Primary',
    averageTotal: 'Average Total',
    monthlyExpenses: 'Monthly Expenses',
    debtPayments: 'Debt Payments',
    monthlyBalance: 'Monthly Balance',
    surplus: 'Surplus',
    deficit: 'Deficit',
    assetsDebts: 'Assets & Debts',
    netPosition: 'Net Position',
    financialRunway: 'Financial Runway',
    runwayLabel: 'before savings run out',
    // Use {n} as placeholder for the number
    runwayYears: '{n} years',
    runwayMonths: '{n} months',

    // ── Monthly check-in comparison banner ────────────────────────────────────
    comparedToLast: 'Compared to last snapshot',
    cashFlow: 'Cash flow',
    runwayPrefix: 'Runway:',
    zonePrefix: 'Zone:',
    rwStable: 'Stable',
    rwLonger: 'Longer',
    rwShorter: 'Shorter',
    zoneSafe: 'Safe',
    zoneStretch: 'Stretch',
    zoneStress: 'Stress',
  },

  // ─── Shared UI component strings ──────────────────────────────────────────────
  ui: {
    // ── RangeSlider / SingleSlider ────────────────────────────────────────────
    sliderRange: 'Range',
    sliderExact: 'Exact',
    sliderMin: 'Min',
    sliderMax: 'Max',
    sliderValue: 'Value',
    // Use {label} as placeholder for the field label
    sliderAriaMin: '{label} minimum',
    sliderAriaMax: '{label} maximum',
    sliderAriaExact: '{label}',
    // ── Step indicator ────────────────────────────────────────────────────────
    // Use {step} and {total} as placeholders
    stepProgress: 'Step {step} of {total}',
    // Use {step} as placeholder; parent appends ': <label>' when labels provided
    stepAriaLabel: 'Step {step}',
  },

  // ─── Bottom navigation ───────────────────────────────────────────────────────
  nav: {
    snapshot: 'Snapshot',
    scenarios: 'Scenarios',
    history: 'History',
  },

  // ─── Header / profile dropdown ───────────────────────────────────────────────
  header: {
    exportSummary: 'Export summary',
    profileMenu: 'Profile menu',
    myProfile: 'My Profile',
    logOut: 'Log out',
  },

  // ─── Onboarding ───────────────────────────────────────────────────────────────
  onboarding: {
    // ── Progress indicator ────────────────────────────────────────────────────
    // Use {step} and {total} as placeholders — replaced in JSX via .replace()
    stepProgress: 'Step {step} of {total}',
    goBack: 'Go back',

    // ── Step 1: Language ──────────────────────────────────────────────────────
    languageTitle: 'Choose your language',
    languageSubtitle: 'You can change this anytime.',

    // ── Step 2: Currency ──────────────────────────────────────────────────────
    currencyTitle: 'Preferred currency',
    currencySubtitle: 'This only affects how numbers are shown.',

    // ── Step 3: Name ──────────────────────────────────────────────────────────
    nameTitle: 'How should we call you?',
    nameSubtitle: 'Only visible to you.',
    namePlaceholder: 'Your name',

    // ── Actions ───────────────────────────────────────────────────────────────
    continue: 'Continue',
    finish: 'Start using Easeful',
    submitting: 'Setting things up…',
    skip: 'Skip for now',
  },

  // ─── Profile page ─────────────────────────────────────────────────────────────
  profile: {
    // ── Page header ──────────────────────────────────────────────────────────
    title: 'Profile',
    description: 'Manage your account details, subscription and personal preferences in one place.',
    goBack: 'Go back',
    settingsAriaLabel: 'Settings',
    editDisplayName: 'Edit display name',

    // ── User card ─────────────────────────────────────────────────────────────
    freePlan: 'Free Plan',
    memberSince: 'Member since',

    // ── Subscription card ─────────────────────────────────────────────────────
    subscriptionTitle: 'Subscription',
    planFree: 'Free',
    planActive: 'Active',
    nextBilling: 'Next billing',
    noUpcomingCharges: 'No upcoming charges',
    upgradePlan: 'Upgrade Plan',
    manageSubscription: 'Manage Subscription',
    subscriptionComingSoon: 'Subscription management coming soon.',

    // ── Support card ──────────────────────────────────────────────────────────
    supportTitle: 'Support',
    contactSupport: 'Contact support',
    supportHint: 'We usually reply within 24-48h.',
    supportComingSoon: 'Support inbox coming soon.',

    // ── Log out ───────────────────────────────────────────────────────────────
    logOut: 'Log out',

    // ── Log out confirmation modal ────────────────────────────────────────────
    logOutTitle: 'Log out?',
    logOutMessage: "You'll need to sign in again to access your data.",
    logOutConfirm: 'Log out',
    cancel: 'Cancel',

    // ── Settings modal ────────────────────────────────────────────────────────
    settingsTitle: 'Settings',
    close: 'Close',
    languageLabel: 'Language',
    currencyLabel: 'Currency',
    savedToast: 'Saved.',
    saveFailedToast: 'Failed to save. Please try again.',

    // ── Edit name modal ───────────────────────────────────────────────────────
    editNameTitle: 'Edit name',
    namePlaceholder: 'Your name',
    nameTooLong: 'Name must be 40 characters or fewer.',
    nameUpdatedToast: 'Name updated.',
    saveBtn: 'Save',
    savingBtn: 'Saving…',
  },
} as const;

// Recursively replaces every leaf string literal with `string`.
// This lets other locales (hr, etc.) satisfy the type with their own strings
// while still enforcing that every key from en.ts is present.
type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

export type Translations = DeepString<typeof en>;
