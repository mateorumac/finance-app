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
} as const;

export type Translations = typeof en;
