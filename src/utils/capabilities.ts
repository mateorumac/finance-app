// ─── Tier capability model ────────────────────────────────────────────────────
//
// Single source of truth for what each plan can do.
// Import `getCapabilities(profile?.plan)` wherever a limit or gate is needed —
// never scatter `if (plan === 'pro')` checks across components.

export interface Capabilities {
  /** Maximum number of snapshots the user may create. Infinity = unlimited. */
  maxSnapshots: number;
  /** Maximum number of scenarios per snapshot. Infinity = unlimited. */
  maxScenariosPerSnapshot: number;
  canExportPDF: boolean;
  canCompareScenarios: boolean;
  canAccessHistory: boolean;
  /** Whether the user can delete scenarios from the history screen. */
  canDeleteScenarios: boolean;
}

const FREE: Capabilities = {
  maxSnapshots: 1,
  maxScenariosPerSnapshot: 3,
  canExportPDF: false,
  canCompareScenarios: false,
  canAccessHistory: true,
  canDeleteScenarios: false,
};

const PRO: Capabilities = {
  maxSnapshots: Infinity,
  maxScenariosPerSnapshot: Infinity,
  canExportPDF: true,
  canCompareScenarios: true,
  canAccessHistory: true,
  canDeleteScenarios: true,
};

/**
 * Normalizes a raw plan string from the DB to a canonical lowercase value.
 * Handles 'Pro', 'PRO', 'pro' → 'pro'. Anything else → 'free'.
 */
export function normalizePlan(plan: string | null | undefined): 'free' | 'pro' {
  return (plan ?? '').toLowerCase() === 'pro' ? 'pro' : 'free';
}

/** Returns capabilities for the given plan string. Defaults to FREE for unknown/null plans. */
export function getCapabilities(plan: string | null | undefined): Capabilities {
  return normalizePlan(plan) === 'pro' ? PRO : FREE;
}

/**
 * Returns a display-ready plan label for UI surfaces.
 * 'pro' → 'Pro'  (product tier name — intentionally not translated)
 * anything else → 'Free'
 * Use t.profile.planFree / t.profile.freePlan for the Free plan's *translated* label.
 */
export function formatPlan(plan: string | null | undefined): string {
  return normalizePlan(plan) === 'pro' ? 'Pro' : 'Free';
}
