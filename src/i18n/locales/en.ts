// ─── English (default) ────────────────────────────────────────────────────────
//
// This file is the source of truth for all translation keys.
// Every other locale must satisfy the `Translations` type derived from here,
// which guarantees no keys go missing when new strings are added.

export const en = {
  welcome: {
    headlineTop: 'Clarity for your',
    headlineMid: 'biggest',
    headlineBottom: 'decisions.',
    subtitle: "Model your financial future with confidence.",
    cta: 'Get Started',
    privacy: 'Clarity without complexity',
  },

  auth: {
    // ── Mode titles & subtitles ──────────────────────────────────────────────
    loginTitle: 'Welcome back',
    loginSubtitle: 'Pick up where you left off',
    signupTitle: 'Welcome',
    signupSubtitle: 'Start your financial planning',
    magicTitle: 'Sign in with email',
    magicSubtitle: "We'll send you a link. No password needed.",

    // ── Form fields ──────────────────────────────────────────────────────────
    emailLabel: 'Email',
    passwordLabel: 'Password',
    passwordEnter: 'Enter password',
    passwordCreate: 'Create a password',
    passwordHint: 'Use at least 6 characters, including 1 uppercase letter and 1 number.',
    passwordError: 'Password must be at least 6 characters, include 1 uppercase letter and 1 number.',
    invalidCredentials: 'Incorrect email or password. Please try again.',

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
    generate: 'Export',
    generating: 'Generating…',
  },

  // ─── History page ─────────────────────────────────────────────────────────────
  history: {
    // ── Empty state ────────────────────────────────────────────────────────────
    emptyTitle: 'No History Yet',
    emptyDesc: 'Create your first financial snapshot to get started.',
    emptyBtn: 'Create Snapshot',

    // ── Page header ───────────────────────────────────────────────────────────
    pageTitle: 'History',
    pageSubtitle: 'Your financial snapshots and scenarios.',

    // ── Card labels ───────────────────────────────────────────────────────────
    activeBadge: 'Active',
    activeHint: 'All scenarios are based on this snapshot',
    avgIncome: 'Avg Monthly Income',
    savings: 'Savings',
    scenariosLabel: 'Scenarios',
    noScenarios: 'No scenarios yet',

    // ── Aria labels ───────────────────────────────────────────────────────────
    compareAriaLabel: 'Compare scenario',
    deleteScenarioAriaLabel: 'Delete scenario',
    menuAriaLabel: 'Snapshot options',

    // ── Context menu ──────────────────────────────────────────────────────────
    menuRename: 'Rename',
    menuSetActive: 'Set as Active',
    menuDelete: 'Delete',

    // ── Hints ─────────────────────────────────────────────────────────────────
    sparseHint: 'Create a new snapshot when something changes in your income, expenses, or plans.',
    createBtn: 'Create New Snapshot',
    createBtnUpgrade: 'Upgrade for more snapshots',

    // ── Zone badge labels ──────────────────────────────────────────────────────
    zoneSafe: 'Safe',
    zoneCaution: 'Caution',
    zoneStress: 'Stress',
    zoneCritical: 'Critical',

    // ── Delta hints (comparing consecutive snapshots) ─────────────────────────
    deltaZoneImproved: 'Financial zone improved',
    deltaZoneDeclined: 'Financial zone declined',
    deltaIncomeUp: 'Income up {amount}/mo',
    deltaIncomeDown: 'Income down {amount}/mo',
    deltaExpensesUp: 'Expenses up {amount}/mo',
    deltaExpensesDown: 'Expenses down {amount}/mo',
    deltaSavingsUp: 'Saved {amount} more',
    deltaSavingsDown: 'Drew {amount} from savings',
    deltaDebtDown: 'Paid off {amount} in debt',
    deltaDebtUp: 'Debt +{amount}',

    // ── Delete confirmation modal ──────────────────────────────────────────────
    deleteSnapshotTitle: 'Delete snapshot?',
    deleteSnapshotMsg: 'This will remove the snapshot and all its scenarios. This action cannot be undone.',
    deleteScenarioTitle: 'Delete scenario?',
    deleteScenarioMsg: 'This scenario will be permanently removed. This action cannot be undone.',
    deleteConfirm: 'Delete',
    deleteCancel: 'Cancel',

    // ── Rename snapshot modal ─────────────────────────────────────────────────
    renameTitle: 'Rename snapshot',
    renameLabel: 'Snapshot name',
    renameCancel: 'Cancel',
    renameSave: 'Save',

    // ── Rename scenario modal ─────────────────────────────────────────────────
    renameScenarioTitle: 'Rename scenario',
    renameScenarioLabel: 'Scenario name',
    renameScenarioAriaLabel: 'Rename scenario',
  },

  // ─── PDF content (DarkReport in-PDF strings) ──────────────────────────────────
  pdf: {
    // ── Cover ─────────────────────────────────────────────────────────────────
    decisionReport: 'Decision Report',
    decisionSummary: 'Decision Summary',
    tagline: 'A clear overview of your financial position and projected outcomes.',
    financialZone: 'Financial Zone',
    runway: 'Runway',
    netMonthly: 'Net Monthly',
    basedOnSnapshot: 'Based on your snapshot',
    monthlyIncome: 'Monthly Income',
    monthlyExpenses: 'Monthly Expenses',
    liquidAssets: 'Liquid / Investable Assets',
    totalDebt: 'Total Debt',
    none: 'None',
    indefinite: 'Indefinite',
    runwaySuffix: 'runway',
    monthUnit: 'mo',

    // ── Cash flow labels ──────────────────────────────────────────────────────
    monthlySurplus: 'Monthly surplus',
    monthlyDeficit: 'Monthly deficit',

    // ── Stability snapshot (scenario card) ────────────────────────────────────
    riskCritical: 'Risk level: Critical',
    savingsDepletion: 'Savings depletion: Active',
    riskHigh: 'Risk level: High',
    savingsDeclining: 'Savings trajectory: Declining',
    riskModerate: 'Risk level: Moderate',
    savingsStable: 'Savings trajectory: Stable',
    comfortBuffer: 'Comfort buffer: {n} months',

    // ── Scenario insights ─────────────────────────────────────────────────────
    insightSafeLongTerm: 'This path supports long-term financial stability.',
    insightSafePositiveCF: 'Positive cash flow positions this scenario for sustained stability.',
    insightSafeAssets: 'Asset reserves support this path through the projected period.',
    insightCautionBuffer: 'Building a buffer now will reduce long-term financial exposure.',
    insightCautionReserve: 'A stronger reserve would reinforce the resilience of this path.',
    insightStressNegCF: 'Negative cash flow requires adjustment to preserve remaining runway.',
    insightStressRunway: 'Constrained runway warrants early planning to expand available options.',
    insightCritical: 'Immediate stabilization is required.',

    // ── Scenarios page ────────────────────────────────────────────────────────
    scenariosTitle: 'Scenarios',
    scenariosSubtitle: 'These scenarios illustrate how different decisions impact your financial runway.',

    // ── Comparison page ───────────────────────────────────────────────────────
    comparisonSectionName: 'Comparison',
    comparisonTitle: 'Scenario Comparison',
    comparisonSubtitle: 'How these two paths differ in financial structure and outcome.',
    runwayEqual: 'Equal',
    runwayBothUnlimited: 'Both unlimited',
    runwayApproxEqual: '≈ Equal',
    runwaySimilar: 'Similar runway',
    cfApproxEqual: '≈ Equal',
    cfSimilarFlow: 'Similar monthly flow',
    bothScenarios: 'Both scenarios',
    vsZone: 'vs {zone}',
    runwayAdvantage: 'Runway advantage',
    monthlyAdvantage: 'Monthly advantage',
    financialZoneMetric: 'Financial zone',
    bufferStrength: 'Buffer Strength',
    monthlyPosition: 'Monthly Position',
    deltaFromBaseline: 'Delta from baseline',
    financialZoneFallback: 'Financial zone',
    structuralConsequence: 'Structural Consequence',

    // ── Comparison conclusion templates ({betterSubject}, {worseSubject}, etc.) ─
    conclusionBetterZone: '{betterSubject} maintains a {betterZone} financial position. {worseSubject} places you in the {worseZone} zone, a different risk class that reshapes your financial options over the months ahead.',
    conclusionBothIndefinite: 'Both paths are indefinitely sustainable. {strongerSubject} carries stronger monthly reserves, an advantage that compounds quietly but consistently over time.',
    conclusionAIndefinite: '{aSubject} sustains itself indefinitely. {bSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
    conclusionBIndefinite: '{bSubject} sustains itself indefinitely. {aSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
    conclusionSimilarRunway: 'Both scenarios leave you with nearly identical runway. The real distinction is monthly cash flow, a {cashDiff} gap that compounds in one direction or the other over time.',
    conclusionLonger: '{longerSubject} extends your financial stability by approximately {diff}. This represents a meaningfully wider planning horizon, giving you more time to adapt if circumstances shift.',

    // ── Zone labels (shown in PDF badges and metric values) ───────────────────
    zoneLabelSafe: 'Safe',
    zoneLabelCaution: 'Caution',
    zoneLabelStress: 'Stress',
    zoneLabelCritical: 'Critical',

    // ── Zone forms used inline in conclusion sentences ────────────────────────
    zoneInSentenceSafe: 'safe',
    zoneInSentenceCaution: 'caution',
    zoneInSentenceStress: 'stress',
    zoneInSentenceCritical: 'critical',

    // ── Zone explanations (in-PDF prose) ─────────────────────────────────────
    zoneExplanationSafe: 'Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.',
    zoneExplanationCaution: 'You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.',
    zoneExplanationStress: 'Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.',
    zoneExplanationCritical: 'Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.',

    // ── Outcomes page ─────────────────────────────────────────────────────────
    outcomesTitle: 'Range of Outcomes',
    outcomesSubtitle: 'Each scenario shows how your projected runway shifts across optimistic, realistic, and conservative conditions.',
    outcomeSpread: 'Spread',
    outcomeIndefinite: 'Indefinite',
    outcomeNone: 'None',
    outcomeBestCase: 'Best case',
    outcomeRealistic: 'Realistic',
    outcomeWorstCase: 'Worst case',
    outcomeIdentical: 'Best and worst case are identical under current assumptions.',

    // ── Outcome interpretations ───────────────────────────────────────────────
    interpIndefinite: 'Indefinitely sustainable under realistic conditions.',
    interpConservativeStable: 'Stable even under conservative assumptions.',
    interpLowVolatility: 'Low volatility across projections. Outcomes are tightly clustered.',
    interpSafeModerate: 'Stable with moderate upside. Downside remains well-contained.',
    interpSafeStrong: 'Strong upside potential with manageable downside exposure.',
    interpCautionModerate: 'Moderate variability. Buffer margin warrants ongoing attention.',
    interpCautionWide: 'Wide outcome range. Planning flexibility becomes a key advantage.',
    interpStressModerate: 'Notable downside exposure. Buffer is constrained under pressure.',
    interpStressHigh: 'High downside risk with limited recovery margin.',
    interpCritical: 'Extreme outcome range. Immediate planning attention is advised.',

    // ── Timeline page ─────────────────────────────────────────────────────────
    timelineTitle: 'Risk Timeline',
    timelineIntro: 'Key financial milestones based on your current trajectory and scenario assumptions.',
    timelineEmpty: 'No milestones for this scenario.',

    // ── What Needs to Go Right / Resilience ──────────────────────────────────
    resilienceChecksTitle: 'Resilience Checks',
    whatNeedsTitle: 'What Needs to Go Right',
    resilienceIntro: 'Checks to help you sustain your current financial health over time.',
    whatNeedsIntro: 'Key conditions that need to hold for this scenario to work as planned.',

    // ── Combined Insights page ────────────────────────────────────────────────
    insightsSectionName: 'Insights',
    financialPositionTitle: 'Financial Position',
    financialPositionSubtitle: 'A clear view of your financial stability and long-term flexibility.',

    // ── Timeline + Zone combined page ─────────────────────────────────────────
    riskOverviewSectionName: 'Risk Overview',

    // ── Zone Summary page ─────────────────────────────────────────────────────
    zoneSummarySectionName: 'Zone Summary',
    zoneSummaryTitle: 'Zone Summary',

    // ── Invest scenario page ──────────────────────────────────────────────────
    investSectionName: 'Investment Analysis',
    investPageTitle: 'Investment Analysis',
    investPageSubtitle: 'A breakdown of the financial impact of this investing scenario.',
    invest5yrTitle: '5-Year Projection',
    invest5yrSubtitle: 'Illustrative growth at different return rates. Not a guarantee.',
    investTotalLabel: 'Total invested over 5 years',
    investGoodLabel: 'Good',
    investAvgLabel: 'Average',
    investPoorLabel: 'Poor',
    investGoodRate: '~7% / year',
    investAvgRate: '~3.5% / year',
    investPoorRate: '~−1% / year',
    investReturnsNote: 'These are illustrative projections only. Real returns vary and are not guaranteed.',
    investLiquidityTitle: 'Liquidity Impact',
    investLiquiditySubtitle: 'What changes immediately when you move money into investments.',
    investedAmount: 'Amount invested',
    investLiquidAfter: 'Liquid savings remaining',
    investBufferLabel: 'Emergency buffer',
    investBufferUnit: 'months',
    investAssessmentSafe: 'Safe to invest. Your emergency fund stays healthy.',
    investAssessmentBorderline: 'Borderline. Consider investing a slightly smaller amount.',
    investAssessmentRisky: 'Risky. Emergency reserve falls below safe levels.',
    investAssessmentLabel: 'Assessment',
    investMonthlyTitle: 'Monthly Contribution',
    investMonthlySubtitle: 'How your regular investment affects cash flow and runway.',
    investMonthlyAmount: 'Monthly contribution',
    investMonthlyCashFlow: 'Net cash flow',
    investSustainableSafe: 'Sustainable. Fits within income without touching savings.',
    investSustainableTight: 'Manageable, but watch your buffer. Runway: {runway}.',
    investSustainableRisky: 'Too aggressive. Consider a smaller monthly amount.',
    investSustainabilityLabel: 'Monthly sustainability',
    investNoMonthlyTitle: 'One-time investment only',
    investNoMonthlyDesc: 'No monthly contribution was set for this scenario.',
    investZoneLabel: 'Scenario zone',
  },

  // ─── Snapshot page ────────────────────────────────────────────────────────────
  snapshot: {
    // ── Page headers ──────────────────────────────────────────────────────────
    pageTitle: 'Your Financial Snapshot',
    pageSubtitleCreate: 'Build a picture of your current financial situation.',

    // ── Home view (existing snapshot) ─────────────────────────────────────────
    pageTitleView: 'Where you stand today',
    pageSubtitleView: 'Your financial baseline before any decisions',
    lastUpdated: 'Last updated {when}',
    lastUpdatedToday: 'today',
    lastUpdatedYesterday: 'yesterday',
    lastUpdatedDaysAgo: '{n} days ago',
    netMonthly: 'Net monthly',
    insightStable: 'Your income covers expenses without pressure',
    insightCaution: 'Your expenses are close to your income',
    insightStress: 'Your expenses are putting pressure on your runway',
    insightNegative: 'Your expenses currently exceed your income',
    exploreTitle: 'What do you want to explore?',
    exploreQuitJob: 'Quit your job',
    exploreSideIncome: 'Add side income',
    exploreReduceExpenses: 'Reduce expenses',
    exploreScenarios: 'Explore Scenarios',
    updateSnapshot: 'Update snapshot',

    // ── Snapshot view card ────────────────────────────────────────────────────
    createdOn: 'Created',
    labelIncome: 'Income',
    labelExpenses: 'Expenses',
    labelSavings: 'Savings',
    labelDebt: 'Debt',
    noDebt: 'None',
    createNew: 'Create New Snapshot',
    viewScenarios: 'View Scenarios',
    seeHistory: 'See past scenarios',

    // ── Locked snapshot state ──────────────────────────────────────────────────
    lockedBadge: 'Locked snapshot',
    lockedHint: 'Created during your Pro subscription',
    lockedModalTitle: 'This snapshot is locked',
    lockedModalBody: 'This snapshot was created while you had a Pro subscription. Upgrade to Pro to access and switch to it again.',
    lockedModalUpgrade: 'Upgrade to Pro',
    lockedModalDelete: 'Delete Snapshot',
    lockedModalCancel: 'Cancel',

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
    comparedToLast: 'vs. previous snapshot',
    checkInPositive: "You're in a stronger financial position",
    checkInNeutral: 'No significant changes',
    checkInNegative: 'Your financial situation has worsened',
    cashFlow: 'Cash flow',
    checkInRunwayLabel: 'Runway',
    zoneLabel: 'Zone',
    checkInPerMonth: '/ month',
    checkInMonths: 'months',
    rwStable: 'Stable',
    rwLonger: 'Longer',
    rwShorter: 'Shorter',
    zoneSafe: 'Safe',
    zoneStretch: 'Stretch',
    zoneStress: 'Stress',
    checkInCfUp: 'saving more than before',
    checkInCfDown: 'spending more than before',
    checkInRwUp: 'longer savings runway',
    checkInRwDown: 'shorter savings runway',
    checkInRwInfinite: 'fully covered',
    checkInRwLost: 'savings now limited',

    // ── Wizard update banner (pre-filled from previous snapshot) ─────────────
    prefillBanner: 'Pre-filled from your last snapshot — update any values that have changed.',

    // ── Check-in nudge (view mode — prompts user to update snapshot) ──────────
    nudgeTitle: 'Time to check in',
    nudgeBody: 'You created this snapshot {n} days ago. Update it to see how things have changed.',
    nudgeCta: 'Update Snapshot',

    // ── Delta screen (shown after creating a new snapshot) ────────────────────
    deltaSnapshotSaved: 'Snapshot saved',
    deltaContextDays: 'Since your last snapshot {n} days ago',
    deltaContextYesterday: 'Since your last snapshot yesterday',
    deltaContextWeek: 'Since your last snapshot 1 week ago',
    deltaContextWeeks: 'Since your last snapshot {n} weeks ago',
    deltaContextMonth: 'Since your last snapshot 1 month ago',
    deltaContextMonths: 'Since your last snapshot {n} months ago',
    deltaHeadlineImproved: 'Things have improved',
    deltaHeadlineStable: 'Holding steady',
    deltaHeadlineWeakened: 'Things have shifted',
    deltaSubtitleImproved: 'Your finances are in better shape than before.',
    deltaSubtitleStable: 'No major changes from your previous snapshot.',
    deltaSubtitleWeakened: 'Your financial position has weakened.',
    deltaMovement1Month: '+1 month improvement',
    deltaMovementMonths: '+{n} months improvement',
    deltaMovementMinor: 'Minor improvement',
    deltaRunwayLabel: 'Runway',
    deltaZoneLabel: 'Zone',
    deltaCashFlowLabel: 'Cash flow',
    deltaRunwayMonths: '{n} mo',
    deltaDriversTitle: 'What changed',
    deltaDriverIncomeUp: "You're earning {amount} more per month",
    deltaDriverIncomeDown: "You're earning {amount} less per month",
    deltaDriverExpensesUp: "You're spending {amount} more per month",
    deltaDriverExpensesDown: "You're spending {amount} less per month",
    deltaDriverSavingsUp: 'You saved {amount} more',
    deltaDriverSavingsDown: 'You drew {amount} from savings',
    deltaDriverDebtDown: 'You paid off {amount} in debt',
    deltaDriverDebtUp: 'Debt increased by {amount}',
    deltaMeansTitle: 'What this means',
    deltaMeansImproved: 'You have {n} more months of runway.',
    deltaMeansWeakened: 'Your runway is {n} months shorter than before.',
    deltaMeansStable: 'Your situation remains stable.',
    deltaMeansInfinite: 'Your income now fully covers your expenses.',
    deltaMeansLostInfinite: 'Your income no longer covers all your expenses.',
    deltaMeansZoneImproved: 'You moved from {from} to {to} — a meaningful step forward.',
    deltaMeansZoneWeakened: 'You moved from {from} to {to}. Worth keeping an eye on.',
    deltaCtaScenarios: 'Explore Scenarios',
    deltaCtaClose: 'Back to Snapshot',
    deltaZoneSafe: 'Safe',
    deltaZoneCaution: 'Caution',
    deltaZoneStress: 'Stress',
    deltaZoneCritical: 'Critical',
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

  // ─── Scenarios page ───────────────────────────────────────────────────────────
  scenarios: {
    // ── Empty state (no snapshot) ──────────────────────────────────────────────
    noSnapshotTitle: 'No Snapshot Found',
    noSnapshotDesc: 'Create a financial snapshot first to start comparing scenarios.',
    noSnapshotBtn: 'Create Snapshot',

    // ── Page header ────────────────────────────────────────────────────────────
    pageTitle: 'Explore Scenarios',
    // Use {name} as placeholder
    snapshotPill: '{name}',
    pageSubtitle: 'Model different choices and see how they change your runway.',

    // ── Start here section ─────────────────────────────────────────────────────
    startHereTitle: 'Start here',
    startHereQuit: 'Quit your job',
    startHereSideIncome: 'Add side income',
    startHereReduce: 'Reduce expenses',
    recommended: 'Recommended',

    // ── Existing scenarios section ─────────────────────────────────────────────
    yourScenarios: 'Your Scenarios',
    viewResults: 'View Results',
    viewAll: 'View all scenarios',

    // ── Create new section ─────────────────────────────────────────────────────
    createNew: 'Create New Scenario',

    // ── Work & Income category ─────────────────────────────────────────────────
    categoryWork: 'Work & Income',
    stayTitle: 'Stay at Job',
    stayDesc: 'Keep current income, see your runway if nothing changes.',
    quitTitle: 'Quit Job',
    quitDesc: 'Leave your job and see how long your savings can support you.',
    quitSideTitle: 'Quit Job + Side Income',
    quitSideDesc: 'Leave your job, but keep a part-time or side income.',
    raiseTitle: 'New Job / Raise',
    raiseDesc: 'Test how a higher income would change your financial outlook.',

    // ── Work & Income — new scenarios ──────────────────────────────────────────
    reduceHoursTitle: 'Reduced Working Hours',
    reduceHoursDesc: 'Work fewer hours with reduced income but slightly lower expenses.',
    freelanceTitle: 'Freelance / Self-Employed',
    freelanceDesc: 'Replace your stable salary with a more uncertain freelance income range.',

    // ── Life Decisions category ────────────────────────────────────────────────
    categoryLife: 'Life Decisions',
    reduceTitle: 'Cut monthly expenses',
    reduceDesc: 'See how cutting your expenses affects your financial runway.',
    moveTitle: 'Move to a new place',
    moveDesc: 'Test how a move changes your monthly costs and runway.',
    buyTitle: 'Buy something big',
    buyDesc: 'See how a large one-time purchase affects your safety buffer and runway.',
    roommateTitle: 'Share Housing / Roommate',
    roommateDesc: 'Split housing costs with someone and reduce monthly expenses.',

    // ── Financial Decisions category ───────────────────────────────────────────
    categoryFinancial: 'Financial Decisions',
    investTitle: 'Start Investing',
    investDesc: 'Move part of your liquid savings into investments and see the impact on your runway.',
    payDebtTitle: 'Pay Off Part of Your Debt',
    payDebtDesc: 'Use savings to reduce total debt and lower your monthly payment.',

    // ── Risks category ─────────────────────────────────────────────────────────
    categoryRisks: 'Risks',
    inflationTitle: 'Inflation Increase',
    inflationDesc: 'Simulate rising living costs affecting both fixed and variable expenses.',
    emergencyTitle: 'Emergency Expense',
    emergencyDesc: 'Simulate an unexpected one-time cost and see how it affects your runway.',

    // ── FAB / floating CTA ────────────────────────────────────────────────────
    fabAriaLabel: 'Create custom scenario',
    calculating: 'Creating...',
    calculateResults: 'Calculate',
    cancel: 'Cancel',

    // ── Modal: quit-side ──────────────────────────────────────────────────────
    quitSideModalTitle: 'Quit Job + Side Income',
    quitSideModalDesc: 'Leave your job, but keep a part-time or side income.',
    quitSideSideIncomeLabel: 'Expected Side Income',
    quitSideSideIncomeHelp: "Part-time, freelance, or other income you'd keep",

    // ── Modal: reduce ─────────────────────────────────────────────────────────
    reduceModalTitle: 'Cut monthly expenses',
    reduceModalDesc: 'See how cutting your expenses affects your financial runway.',
    reduceBy: 'Reduce expenses by',

    // ── Modal: move ───────────────────────────────────────────────────────────
    moveModalTitle: 'Move to a new place',
    moveModalDesc: 'Test how a move changes your monthly costs and runway.',
    moveUpfrontLabel: 'Upfront moving cost',
    moveUpfrontHelp: 'One-time cost paid from your savings',
    moveMonthlyLabel: 'Monthly cost change',
    moveMonthlyHelp: 'Negative = cheaper, positive = more expensive',

    // ── Modal: buy ────────────────────────────────────────────────────────────
    buyModalTitle: 'Buy something big',
    buyModalDesc: 'See how a large one-time purchase affects your safety buffer and runway.',
    buyUpfrontLabel: 'Upfront purchase cost',
    buyUpfrontHelp: 'One-time cost paid from your savings',
    buyMonthlyLabel: 'Monthly cost change',
    buyMonthlyHelp: 'Ongoing costs like insurance or maintenance',

    // ── Modal: raise ──────────────────────────────────────────────────────────
    raiseModalTitle: 'New Job / Raise',
    raiseModalDesc: 'Test how a higher income would change your financial outlook.',
    raiseIncomeLabel: 'New Monthly Income',
    raiseIncomeHelp: 'Your expected income after the raise or new job',

    // ── Modal: reduce-hours ───────────────────────────────────────────────────
    reduceHoursModalTitle: 'Reduced Working Hours',
    reduceHoursModalDesc: 'Work fewer hours with reduced income. Variable costs will also decrease slightly.',
    reduceHoursBy: 'Reduce income by',
    reduceHoursNote: 'Variable costs will decrease by half of the income reduction rate.',
    reduceHoursLabel20: 'extra day off',
    reduceHoursLabel30: '3-day weeks',
    reduceHoursLabel40: 'half-time',

    // ── Modal: freelance ──────────────────────────────────────────────────────
    freelanceModalTitle: 'Freelance / Self-Employed',
    freelanceModalDesc: 'Replace your salary with freelance income. Side income is zeroed and variable costs increase slightly.',
    freelanceIncomeLabel: 'Freelance Monthly Income',
    freelanceIncomeHelp: 'Set a wider range to reflect freelance income uncertainty',
    freelanceNote: 'Side income will be set to zero. Variable costs increase ~10% for business expenses.',

    // ── Modal: roommate ───────────────────────────────────────────────────────
    roommateModalTitle: 'Share Housing / Roommate',
    roommateModalDesc: 'Split housing costs with someone. Fixed and variable costs both decrease.',
    roommateBy: 'Reduce housing costs by',
    roommateNote: 'Variable costs will also decrease by 10%.',

    // ── Modal: invest ─────────────────────────────────────────────────────────
    investModalTitle: 'Start Investing',
    investModalDesc: 'Move part of your liquid savings into investments, and optionally set a monthly contribution.',
    investAmountLabel: 'One-time amount to invest',
    investAmountHelp: 'This amount moves from liquid savings into investments',
    investMonthlyLabel: 'Monthly contribution',
    investMonthlyHelp: 'Optional: how much you plan to invest each month going forward',
    investNote: 'Investments carry a 30% early withdrawal discount in runway calculations.',

    // ── Modal: pay-debt ───────────────────────────────────────────────────────
    payDebtModalTitle: 'Pay Off Part of Your Debt',
    payDebtModalDesc: 'Use liquid savings to reduce your debt and lower your monthly payment.',
    payDebtAmountLabel: 'Amount to pay off',
    payDebtAmountHelp: 'Reduces total debt and monthly payment proportionally',
    payDebtNoDebt: 'No debt in this snapshot',

    // ── Modal: inflation ──────────────────────────────────────────────────────
    inflationModalTitle: 'Inflation Increase',
    inflationModalDesc: 'Simulate a rise in living costs. Both fixed and variable expenses increase.',
    inflationBy: 'Increase expenses by',
    inflationNote: 'Variable costs increase at the full rate. Fixed costs increase at 60% of that rate.',
    inflationLabel5: 'moderate',
    inflationLabel10: 'high',
    inflationLabel15: 'severe',

    // ── Modal: emergency ──────────────────────────────────────────────────────
    emergencyModalTitle: 'Emergency Expense',
    emergencyModalDesc: 'Simulate an unexpected one-time cost paid from your liquid savings.',
    emergencyAmountLabel: 'Expense amount',
    emergencyAmountHelp: 'This amount is deducted from your liquid savings immediately',

    // ── Modal: custom ─────────────────────────────────────────────────────────
    customModalTitle: 'Custom Scenario',
    customModalDesc: 'Create a custom scenario by adjusting income, expenses, savings or debts to see how your finances could change.',
    customNameDefault: 'Custom Scenario',
    customNameLabel: 'Scenario Name',
    customNamePlaceholder: 'e.g., Part-time + Freelance',
    customPrimaryLabel: 'Primary Income',
    customPrimaryHelp: 'What would your job income become?',
    customSideLabel: 'Side Income',
    customSideHelp: 'Any additional income you expect',
    // ── Custom scenario multi-step modal ──────────────────────────────────────
    customStep1: 'Name',
    customStep2: 'Changes',
    customStep3: 'Configure',
    customFieldsHint: "Fields you don't enable will stay the same as in your current snapshot.",
    customNoChanges: 'Enable at least one field to continue.',
    customGroupIncome: 'Income',
    customGroupExpenses: 'Expenses',
    customGroupSavings: 'Savings & Investments',
    customGroupDebt: 'Debt',
    customFixedLabel: 'Fixed costs',
    customFixedHelp: 'Rent, utilities, subscriptions — regular fixed expenses',
    customVariableLabel: 'Variable costs',
    customVariableHelp: 'Food, transport, entertainment — expenses that vary month to month',
    customLiquidLabel: 'Liquid savings',
    customLiquidHelp: 'Cash and easily accessible funds',
    customInvestmentsLabel: 'Investments',
    customInvestmentsHelp: 'Stocks, pension funds (may have early withdrawal penalties)',
    customTotalDebtLabel: 'Total debt',
    customTotalDebtHelp: 'Credit cards, personal loans (excluding mortgage)',
    customDebtPaymentLabel: 'Monthly debt payment',
    customDebtPaymentHelp: 'Minimum required monthly amounts',
    customBack: 'Back',
    customNext: 'Next',
    customModelingPrefix: 'Modeling:',
    customAutoNameSep: ' + ',

    // ── Scenario creation names ────────────────────────────────────────────────
    // Use {pct} as placeholder for percentage
    nameStay: 'Stay at Current Job',
    nameQuit: 'Quit Job',
    nameQuitSide: 'Quit Job + Side Income',
    nameCutExpenses: 'Cut expenses ({pct}%)',
    nameRaise: 'New Job / Raise',
    nameMove: 'Move to a new place',
    nameBuy: 'Buy something big',
    nameReduceHours: 'Reduced Hours (−{pct}%)',
    nameFreelance: 'Freelance / Self-Employed',
    nameRoommate: 'Share Housing (−{pct}%)',
    nameInvest: 'Start Investing',
    namePayDebt: 'Pay Off Debt',
    nameInflation: 'Inflation (+{pct}%)',
    nameEmergency: 'Emergency Expense',

    // ── Scenario type labels (subtitle badge in scenario list) ────────────────
    typeStay: 'Stay',
    typeQuit: 'Quit',
    typeQuitSide: 'Quit + Side Income',
    typeReduce: 'Cut Expenses',
    typeRaise: 'New Job / Raise',
    typeMove: 'Move',
    typeBuy: 'Purchase',
    typeCustom: 'Custom',
    typeReduceHours: 'Reduced Hours',
    typeFreelance: 'Freelance',
    typeRoommate: 'Roommate',
    typeInvest: 'Invest',
    typePayDebt: 'Debt Payoff',
    typeInflation: 'Inflation',
    typeEmergency: 'Emergency',
  },

  // ─── Results page ─────────────────────────────────────────────────────────────
  results: {
    // ── Empty state ───────────────────────────────────────────────────────────
    notFoundTitle: 'Scenario Not Found',
    notFoundDesc: "The scenario you're looking for doesn't exist.",
    backToScenarios: 'Back to Scenarios',
    yourRunway: 'Your Runway',
    indefinite: 'Indefinite',

    // ── Cash flow warning ─────────────────────────────────────────────────────
    cashFlowNegTitle: "You're cash-flow negative",
    cashFlowNegDesc: 'This means your expenses exceed your income. Your runway is calculated by how long your savings can cover the monthly gap.',

    // ── Zone explanation ──────────────────────────────────────────────────────
    whatThisMeans: 'What This Means',
    zoneSafeBase: 'You have a solid financial cushion.',
    zoneSafeInfinite: " Your income covers your expenses, so you're building wealth over time.",
    // Use {runway} as placeholder (pre-formatted string)
    zoneSafeFinite: ' With {runway} of runway, you have time to make decisions without pressure.',
    zoneCaution: 'Your finances are manageable but could use attention. With {runway} of runway, you have some buffer but should avoid major unexpected expenses.',
    zoneStress: 'Your financial runway is limited. With only {runway} of buffer, consider ways to increase income or reduce expenses before making big changes.',
    zoneCritical: 'Your finances need immediate attention. With {runway} of runway, focus on stabilizing before making any risky decisions.',

    // ── Runway estimates ──────────────────────────────────────────────────────
    runwayEstimatesTitle: 'Runway Estimates',
    runwayEstimatesSubtitle: 'How long your savings will last in each scenario',
    runwayUnifiedDescSafe: 'Your savings are sustainable across all scenarios.',
    runwayUnifiedDescCaution: 'All scenarios lead to the same outcome.',
    runwayUnifiedDescStress: 'All scenarios result in the same limited runway.',
    bestCase: 'Best Case',
    realistic: 'Realistic',
    worstCase: 'Worst Case',
    // Outcome spectrum insight — use {n} for month count
    runwaySpectrumInsightGainOne: 'Best case gives you 1 extra month of runway',
    runwaySpectrumInsightGain: 'Best case gives you +{n} extra months of runway',
    runwaySpectrumInsightSame: 'Your runway is consistent across all scenarios',
    runwaySpectrumInsightInfinite: 'Best case leads to indefinite runway',

    // ── Monthly cash flow ─────────────────────────────────────────────────────
    cashFlowTitle: 'Monthly Cash Flow',
    cashFlowSubtitle: 'Income minus expenses each month',
    cashFlowUnifiedDesc: 'Monthly result based on your exact inputs.',

    // ── Invest scenario: liquidity impact ────────────────────────────────────
    investCardTitle: 'Liquidity Impact',
    investCardSubtitle: 'What changes when you move money into investments',
    investedAmount: 'One-time amount invested',
    investLiquidAfter: 'Liquid savings remaining',
    investBufferLabel: 'Emergency buffer',
    investBufferUnit: 'months',
    investAssessmentSafe: 'Safe to invest. Your emergency fund stays healthy.',
    investAssessmentBorderline: 'Borderline. Consider investing a slightly smaller amount.',
    investAssessmentRisky: 'Risky. Emergency reserve falls below safe levels.',

    // ── Invest scenario: monthly impact ──────────────────────────────────────
    investMonthlyTitle: 'Monthly Investing',
    investMonthlySubtitle: 'How your regular contribution affects cash flow and runway',
    investMonthlyAmount: 'Monthly contribution',
    investMonthlyCashFlow: 'Net cash flow',
    investSustainableSafe: 'Sustainable. Monthly investing fits within your income without touching savings.',
    investSustainableTight: 'Manageable, but watch your buffer. At this rate your runway is {runway}.',
    investSustainableRisky: 'Too aggressive. Consider a smaller monthly amount to protect your reserves.',

    // ── Invest scenario: potential returns ───────────────────────────────────
    investReturnsTitle: 'Potential Returns',
    investReturnsSubtitle: 'A simple 5-year projection at different growth rates',
    investReturnsTotalLabel: 'Total invested over 5 years',
    investReturnsGoodLabel: 'Good',
    investReturnsAvgLabel: 'Average',
    investReturnsPoorLabel: 'Poor',
    investReturnsGoodRate: 'approx. 7% per year',
    investReturnsAvgRate: 'approx. 3.5% per year',
    investReturnsPoorRate: 'approx. -1% per year',
    investReturnsNote: 'These are illustrative projections only. Real returns vary and are not guaranteed.',

    // ── Emergency expense: interpretation block ──────────────────────────────
    emergencyVerdictAbsorb: 'You can absorb this',
    emergencyVerdictBuffer: 'Your buffer is reduced with no active rebuild',
    emergencySavingsLabel: 'Savings',
    emergencyRunwayLabel: 'Runway',
    emergencyRecoveryLabel: 'Recovery',
    emergencyRecoveryMonths: '~{n} months to rebuild at current cash flow',
    emergencyRecoveryNotAuto: 'Not automatic — requires income or expense change',
    // ── Quit job: interpretation block ───────────────────────────────────────
    quitVerdictSafe: 'Your savings cover this period',
    quitVerdictCaution: 'Your buffer covers this, but not indefinitely',
    quitVerdictStress: 'Savings deplete within {n} at current spending',
    quitSavingsLabel: 'Savings',
    quitSavingsUnchanged: 'unchanged',
    quitRunwayLabel: 'Runway',
    quitBreakEvenLabel: 'Break-even income',
    quitBreakEvenValue: '{amount}/month',

    // ── Cut expenses: interpretation block ───────────────────────────────────
    cutVerdictImproved: 'Expense cuts extend your runway',
    cutVerdictSame: 'Runway extends, zone unchanged',
    cutSavingsLabel: 'Savings',
    cutSavingsUnchanged: 'unchanged',
    cutRunwayLabel: 'Runway',
    cutVarCostsLabel: 'Variable costs',
    cutFixedCostsLabel: 'Fixed costs',
    cutCostReductionValue: '-{amount}/mo',
    cutToNextZone: 'To reach {zone}: ~{amount}/month more in reductions',

    // ── Pay off debt: interpretation block ───────────────────────────────────
    payDebtVerdictQuick: 'Upfront cost recovers quickly',
    payDebtVerdictSlow: 'Debt reduced, cash flow improves',
    payDebtSavingsLabel: 'Savings',
    payDebtRunwayLabel: 'Runway',
    payDebtMonthlySavingLabel: 'Monthly saving',
    payDebtMonthlySavingValue: '{amount}/mo',
    payDebtBreakevenText: 'Breakeven in ~{n} months',
    payDebtNoChange: 'No change in payments',

    // ── Buy big: financed purchase note ───────────────────────────────────────
    buyFinancedNote: 'If this is financed, actual debt exposure is higher than this model reflects.',
    reduceHoursCostNote: 'Fewer working days also reduces commuting, food, and other work-related costs.',
    freelanceCostNote: 'Includes ~10% increase in variable costs for tools, software, and admin.',
    raiseGapNote: 'A 1-month gap between jobs would reduce savings by ~{amount}.',

    // ── Inflation: interpretation block ───────────────────────────────────────
    inflationVerdict: 'Rising costs reduce your runway',
    inflationSavingsLabel: 'Savings',
    inflationSavingsUnchanged: 'unchanged',
    inflationRunwayNoGrowthLabel: 'Runway (no wage growth)',
    inflationRunwayWithGrowthLabel: 'Runway (~3% wage growth)',
    inflationCostImpactLabel: 'Cost impact',
    inflationCostImpactValue: '~{amount} extra/month',
    inflationFrame: 'Fixed costs (rent, loans) are partially insulated — variable spending takes the full hit.',

    // ── Start investing: interpretation block ─────────────────────────────────
    investVerdictSafe: 'Savings reduce, but your runway stays safe',
    investVerdictCaution: 'Investing shortens your runway',
    investSavingsLabel: 'Savings',
    investRunwayLabel: 'Runway',
    investCrossoverLabel: 'At 7% annual growth',
    investCrossoverValue: 'covers your expenses in ~{n} years',
    investCrossoverNone: 'portfolio too small to estimate',
    investFrameSafe: 'Runway stays in the Safe zone.',
    investFrameCaution: 'Runway drops to the Caution zone — savings are the trade-off.',

    // ── Actions ───────────────────────────────────────────────────────────────
    compareThis: 'Compare This Scenario',
    tryAnother: 'Try Another Scenario',
  },

  // ─── Compare page ─────────────────────────────────────────────────────────────
  compare: {
    // ── Empty state ───────────────────────────────────────────────────────────
    notEnoughTitle: 'Not enough scenarios',
    notEnoughDesc: 'You need at least two scenarios to compare. Create more scenarios first.',
    backToScenarios: 'Back to Scenarios',
    backAriaLabel: 'Go back',

    // ── Page header ───────────────────────────────────────────────────────────
    pageTitle: 'Compare Scenarios',
    pageSubtitle: 'Side by side, so you can see the difference',

    // ── Selectors ─────────────────────────────────────────────────────────────
    scenarioA: 'Scenario A',
    scenarioB: 'Scenario B',
    choosePlaceholder: 'Choose scenario…',
    selectPrompt: 'Select two different scenarios above to compare them.',

    // ── Compare column metrics ─────────────────────────────────────────────────
    runway: 'Runway',
    monthlyCashFlow: 'Monthly Cash Flow',
    lowestSavingsPoint: 'Lowest Savings Point',

    // ── Delta indicators ──────────────────────────────────────────────────────
    runwayDifference: 'Runway Difference',
    cashFlowLabel: 'Cash Flow',
    recoveryToBaseline: 'Recovery to Baseline',

    // Delta values (use {n} for month counts, {amount} for money)
    noChange: 'No change',
    monthsLonger: '+{n} months',
    monthsShorter: '−{n} months',
    gainsIndefinite: 'No limit',
    runwayBecomesIndefinite: 'Runway now indefinite',
    safetyLimited: 'Safety now limited',
    // Use {n} for month count
    toNMonths: '→ {n} months',
    notRecoverable: 'Not recoverable',
    baselineNotPositive: 'Baseline cash flow is not positive',
    noRecovery: 'No recovery',
    noDip: "Scenario doesn't dip below baseline",
    // Use {n} for month count
    approxMonths: '~{n} months',
    timeToRebuild: 'Time to rebuild baseline',
    // Use {n} for runway month count
    exceedsRunway: 'Over {n}-mo. buffer',
    // Use {amount} for money
    cashFlowMore: '{amount} more',
    cashFlowLess: '{amount} less',
    stabilityImproves: 'Monthly stability improves by {amount}',
    stabilityDrops: 'Monthly stability drops by {amount}',

    // ── Decision Impact ───────────────────────────────────────────────────────
    impactTitle: 'Decision Impact',
    impactSubtitle: 'Overall shift from baseline stability',
    impactAxisLeft: 'Stronger',
    impactAxisCenter: 'Baseline',
    impactAxisRight: 'Higher Risk',

    // Severity labels
    severityUpgrade: 'Significant upgrade',
    severityModeImprove: 'Moderate improvement',
    severitySlightImprove: 'Slight improvement',
    severityNoChange: 'No structural change',
    severitySlightRisk: 'Slight risk increase',
    severityModeRisk: 'Moderate risk increase',
    severityHighRisk: 'Significant risk increase',

    // Impact badge labels
    impactMinor: 'Minor Change',
    impactModerate: 'Moderate Shift',
    impactStructural: 'Structural Difference',

    // Impact explanations
    impactMinorDesc: 'Small adjustments with minimal effect on your financial position.',
    impactModerateDesc: 'Noticeable changes that shift your financial trajectory.',
    impactCashFlowNeg: 'Cash flow turns negative, so savings will decline each month.',
    // Use {n} for month count
    impactRunwayDrops: 'Runway drops from indefinite to {n} months.',
    impactRunwayIndefinite: 'This option upgrades your runway to indefinite.',
    // Use {n} for month count
    impactRebuildYear: 'Rebuilding savings would take over a year (~{n} months).',
    impactFundamental: 'A fundamental shift in your financial position.',
    symmetricInsight: 'Financial structure remains unchanged. This is an optimization decision.',

    // Summary strings (use {n}/{m} for months, {cashDiff} for money, {ratio} for multiplier)
    summaryBothIndefiniteIdentical: 'Both scenarios have identical cash flow and an indefinite buffer.',
    summaryBothIndefiniteImproves: 'Both buffers stay indefinite. Cash flow improves by {cashDiff}/month.',
    summaryBothIndefiniteDrops: 'Both buffers stay indefinite. Cash flow drops by {cashDiff}/month.',
    summaryInfiniteToFinite: 'This shifts you from indefinite safety to {n} months of buffer.',
    summaryFiniteToInfinite: 'This gives you an indefinite buffer with {cashDiff}/month more stability.',
    summaryRecoveryShort: 'Rebuilding takes about {recovery} months, well within your {runway}-month buffer.',
    summaryRecoveryAligned: 'Recovery and buffer are roughly aligned at {n} months, leaving little margin for surprises.',
    summaryRecoveryTight: 'You have {runway} months of buffer, but recovery takes {recovery} months — the margin is tight.',
    summaryRecoveryLong: 'You have {runway} months of buffer, but rebuilding takes roughly {ratio}x longer.',
    summaryCashImproved: 'Cash flow improves by {cashDiff}/month, but your buffer shortens by {n} months.',
    summaryRunwayAdded: 'This adds {n} months to your buffer with a {cashDiff}/month shift in cash flow.',
    summaryIdentical: 'Both scenarios have identical projections.',
    summaryCashShifts: 'Cash flow shifts by {cashDiff}/month with no change to your {runway}-month buffer.',

    // ── Financial Buffer section ───────────────────────────────────────────────
    bufferTitle: 'Financial Buffer',
    bufferSubtitle: 'How your buffer changes under each choice',

    // BreakEven table
    savingsStartDeclining: 'Savings start declining',
    lowestSavingsPoint2: 'Lowest savings point',
    // Use {n} for month number
    monthN: 'Month {n}',
    never: 'Never',
    now: 'Now',

    // Buffer Strength
    bufferStrengthTitle: 'Buffer Strength',
    bufferPreserved: 'Full buffer preserved',
    bufferCollapse: 'Buffer collapse',
    bufferUpgrade: 'Structural upgrade',
    bufferIndefinite: 'Indefinite',
    bufferStable: 'Stable',
    bufferLessThan1Mo: '<1 mo',
    // Use {n} for count
    bufferNMo: '{n} mo',
    bufferNYr: '{n} yr',
    // Use {pct} for percentage
    bufferStronger: '+{pct}% stronger than baseline',
    bufferReduced: 'Reduced to {pct}% of baseline',
  },

  // ─── Scenario Health card ─────────────────────────────────────────────────────
  health: {
    // ── Card title / subtitles ────────────────────────────────────────────────
    title: 'Scenario Health',
    subtitleSafe: 'Stability and resilience over time',
    subtitleRisk: 'How this scenario evolves over time',

    // ── Section titles ────────────────────────────────────────────────────────
    resilienceChecks: 'Resilience checks',
    whatCouldImprove: 'What could improve this',

    // ── Comfort buffer progress indicator ────────────────────────────────────
    // Use {n} for months count
    comfortBufferMonthsOf: '{n} months of expenses',
    comfortBufferStatusLow: 'Below safe level',
    comfortBufferStatusMid: 'Moderate',
    comfortBufferStatusSafe: 'Safe',
    // Use {current} and {target} as placeholders
    comfortBufferProgress: '{current} / {target} months',
    // Use {n} for months away
    comfortBufferInsightLow: "You're {n} months away from a safe buffer",
    // Use {months} for current months
    comfortBufferInsightSafe: 'Your buffer covers {months} months of expenses',
    // Use {n} for months to reach full buffer (shown when cash flow positive and buffer not full)
    comfortBufferProjection: 'At this rate, you will reach a safe buffer in {n} months.',

    // ── Zone labels (used in timeline descriptions) ───────────────────────────
    zoneSafe: 'SAFE',
    zoneCaution: 'CAUTION',
    zoneStress: 'STRESS',
    zoneCritical: 'CRITICAL',

    // ── Timeline milestone labels ─────────────────────────────────────────────
    today: 'Today',
    // Use {n} for month number
    monthN: 'Month {n}',
    in12Months: 'In 12 months',
    comfortBuffer: 'Comfort buffer',
    savingsDepleted: 'Savings depleted',

    // ── Timeline milestone descriptions ───────────────────────────────────────
    // Use {zone} and {runway} as placeholders
    todayDesc: '{runway}',
    indefiniteRunway: 'Indefinite runway',
    // Use {n} for month count
    monthsRunway: '{n} months runway',
    // Use {delta} (sign included) and {amount} for money
    savingsIn12Months: '{delta}{amount} savings (realistic)',
    belowComfortBuffer: 'Below comfort buffer',
    notReachedIn5Years: 'Not reached in 5 years',
    neverBreachedIn5Years: 'Never breached in 5 years',
    // Use {runway} for pre-formatted runway string
    safeRunwayText: '{runway} runway (realistic)',

    // ── What-if conditions ────────────────────────────────────────────────────
    // Use {amount} as placeholder
    sideIncomeCondition: 'If side income reaches {amount}/month',
    expenseDropCondition: 'If expenses drop {amount}/month',
    whatIfSideIncomeTitle: 'Add Side Income',
    whatIfExpenseCutTitle: 'Cut Expenses',
    compareScenario: 'Compare Scenario',
    perMonth: '/month',
    syntheticSideIncomeName: 'With +{amount}/month income',
    syntheticExpenseCutName: 'With −{amount}/month expenses',

    // ── Resilience check labels & descriptions ────────────────────────────────
    breakEvenMarginLabel: 'Break-even margin',
    // Use {amount} as placeholder
    breakEvenCanLose: 'You can lose up to {amount}/month before you leave SAFE.',
    breakEvenAtBreakEven: 'You are at break-even. Any income loss will reduce your zone.',
    stressTestLabel: 'Stress test',
    // Use {amount} and {month} as placeholders
    stressBreaks: 'If costs rise by {amount}/month, your comfort buffer would run out within ~{month} {months}.',
    stressNotBreached: 'If costs rise by {amount}/month, your comfort buffer stays intact for 5+ years.',
    // Slow-burn informational milestones (risk zone but very long horizon)
    bufferHoldsIn5Years: 'Buffer stays above target for 5+ years',
    solventIn5Years: 'Funds last beyond 5 years',
    // Already-below-threshold milestones
    alreadyBelowBuffer: 'Already below safety buffer',
    alreadyDepleted: 'Funds already depleted',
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
    greetingPrefix: 'Hey',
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

  // ─── Currencies ───────────────────────────────────────────────────────────────

  currencies: {
    EUR: 'Euro (€)',
    USD: 'US Dollar ($)',
    GBP: 'British Pound (£)',
    CHF: 'Swiss Franc (CHF)',
    JPY: 'Japanese Yen (¥)',
    CAD: 'Canadian Dollar (CA$)',
    AUD: 'Australian Dollar (A$)',
    SEK: 'Swedish Krona (SEK)',
    NOK: 'Norwegian Krone (NOK)',
    DKK: 'Danish Krone (DKK)',
    PLN: 'Polish Złoty (zł)',
    CZK: 'Czech Koruna (Kč)',
    HUF: 'Hungarian Forint (Ft)',
    RON: 'Romanian Leu (lei)',
  },

  // ─── Support page ─────────────────────────────────────────────────────────────

  support: {
    title: 'Support',
    subtitle: 'How can we help?',
    goBack: 'Go back',
    reasonAccount: 'Account issue',
    reasonScenario: 'Scenario issue',
    reasonBilling: 'Billing issue',
    reasonFeature: 'Feature request',
    reasonBug: 'Report a bug',
    reasonOther: 'Something else',
    messageLabel: 'Describe your issue',
    messagePlaceholder: 'Tell us what\'s happening…',
    attachLabel: 'Attach screenshot (optional)',
    attachRemove: 'Remove attachment',
    send: 'Send',
    sending: 'Sending…',
    successTitle: 'Request sent',
    successMessage: 'Your support request has been submitted successfully. We\'ll get back to you within 24–48 hours.',
    errorTitle: 'Something went wrong',
    errorMessage: 'We couldn\'t send your request right now. Please try again.',
    comingSoon: 'Messaging support will be available soon.',
  },

  // ─── Upgrade modal ────────────────────────────────────────────────────────────
  upgrade: {
    title: 'Unlock Pro',
    proBadge: 'Pro',
    featureUnlimited: 'Unlimited snapshots & scenarios',
    featurePDF: 'PDF export & shareable reports',
    featureCompare: 'Side-by-side scenario comparison',
    cta: 'Upgrade to Pro',
    dismiss: 'Not now',
    reasonSnapshotLimit: "You've reached the snapshot limit on the Free plan.",
    reasonScenarioLimit: "You've reached the scenario limit on the Free plan.",
    reasonPDF: 'Export your decision summary as a PDF, available on Pro.',
    reasonCompare: 'Compare scenarios side by side, available on Pro.',
    reasonDeleteScenario: 'Deleting scenarios is available on Pro. Upgrade to manage your scenarios freely.',
    // Compare page inline locked state
    compareLocked: 'Scenario Comparison',
    compareLockedDesc: 'Compare scenarios side by side and understand the structural difference between paths.',
    compareLearnMore: 'Upgrade to Pro',
  },

  // ─── Welcome to Pro modal ─────────────────────────────────────────────────────
  welcomePro: {
    welcomeTitle: 'Welcome to Pro',
    welcomeSubtitle: 'Model decisions without limits. Move forward with clarity.',
    welcomeCta: 'Continue',
    step1Title: 'Unlimited scenarios',
    step1Desc: 'Create as many snapshots and decision paths as you need.',
    step2Title: 'Side-by-side comparison',
    step2Desc: 'See structural differences between any two scenarios at a glance.',
    step3Title: 'Export your decisions',
    step3Desc: "Generate a clean, shareable report whenever you're ready.",
    ctaContinue: 'Continue',
    ctaFinish: 'Start exploring',
    skip: 'Skip',
  },

  // ─── PWA install banner ───────────────────────────────────────────────────────
  installBanner: {
    text: 'Add to your home screen',
    install: 'Install',
    later: 'Not now',
  },

  // ─── PWA update banner ────────────────────────────────────────────────────────
  updateBanner: {
    text: 'A new version is available',
    refresh: 'Refresh',
    later: 'Later',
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
    renewsOn: 'Renews on',
    expiresOn: 'Expires on',
    noActiveSubscription: 'No active subscription',
    paymentIssue: 'Payment issue — update billing',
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

    // ── Account card ──────────────────────────────────────────────────────────
    accountTitle: 'Account',
    deleteAccount: 'Delete account',
    deleteAccountHint: 'This action permanently removes all your data.',

    // ── Delete account confirmation modal ─────────────────────────────────────
    deleteModalTitle: 'Delete your account?',
    deleteModalBody: 'This action is permanent. All scenarios and data will be deleted.',
    deleteModalInputPlaceholder: 'Type DELETE to confirm',
    deleteModalConfirm: 'Delete permanently',
    deleteModalCancel: 'Cancel',
    deleteAccountComingSoon: 'Account deletion is not yet available in this version.',
    deleteAccountError: 'Something went wrong. Your account was not deleted.',
    deleteAccountDeleting: 'Deleting…',

    // ── App card ──────────────────────────────────────────────────────────────
    appTitle: 'App',
    appInstall: 'Install Easeful',
    appInstallDesc: 'Install the app on your phone for a smoother, more focused experience.',
    appInstalled: 'Easeful is installed on this device',
    appUpdate: 'Update app',
    appUpdateDesc: 'A new version is available. Update to get the latest improvements.',
  },

  // ─── Purchase Check ───────────────────────────────────────────────────────────
  purchaseCheck: {
    // ── Entry card on SnapshotPage ────────────────────────────────────────────
    cardTitle: 'Thinking about a purchase?',
    cardBody: 'Find out how many days of work it costs you.',
    cardCta: 'Calculate',

    // ── Input modal ───────────────────────────────────────────────────────────
    modalTitle: 'What does this really cost you?',
    amountLabel: 'Amount',
    amountPlaceholder: '0',
    labelLabel: 'What are you buying? (optional)',
    labelPlaceholder: 'e.g. new headphones',
    modalHelper: 'Find out how many days of work this costs.',
    submit: 'Calculate',

    // ── Results page ──────────────────────────────────────────────────────────
    pageTitle: 'Purchase Check',
    heroDaysWork: '~{n} days of work',
    heroNoDaysWork: '~0 days of work',
    heroWorkLessThanOne: '< 1 day of work',
    heroSubline: 'Your runway shortens by ~{n} days.',
    heroSublineZero: 'Your runway remains unchanged.',
    runwayLabel: 'State',
    remainingLabel: 'Remaining savings',
    stateNoImpact: 'No impact on your safety.',
    stateMinor: 'Minimal impact on your safety.',
    stateModerate: 'Slight drop in financial safety.',
    stateSignificant: 'Noticeably reduces your safety.',
    stateCritical: 'Brings you below a safe level.',
    recoveryLabel: 'Recovery',
    recoveryValue: "That's {pct}% of your monthly income.",
    recoveryValueLessThanOne: "Less than a day's pay.",
    safetyLabel: 'Safety',
    safetyStillSafe: 'Within safe zone',
    safetyApproachingRisk: 'Approaching risk zone',
    safetyDropsBelow: 'Below safety buffer',
    reframe: 'If you skip this, you gain ~{n} extra days of freedom.',
    checkAnother: 'Try another amount',
    done: 'Done',
    invalidAmount: 'Please enter a valid amount.',
  },
} as const;

// Recursively replaces every leaf string literal with `string`.
// This lets other locales (hr, etc.) satisfy the type with their own strings
// while still enforcing that every key from en.ts is present.
type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

export type Translations = DeepString<typeof en>;
