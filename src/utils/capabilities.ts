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
}

const FREE: Capabilities = {
  maxSnapshots: 1,
  maxScenariosPerSnapshot: 3,
  canExportPDF: false,
  canCompareScenarios: false,
  canAccessHistory: true,
};

const PRO: Capabilities = {
  maxSnapshots: Infinity,
  maxScenariosPerSnapshot: Infinity,
  canExportPDF: true,
  canCompareScenarios: true,
  canAccessHistory: true,
};

/** Returns capabilities for the given plan string. Defaults to FREE for unknown/null plans. */
export function getCapabilities(plan: string | null | undefined): Capabilities {
  return plan === 'pro' ? PRO : FREE;
}
