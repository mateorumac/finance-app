// Core domain types for the financial decision-support app

/**
 * Range represents a min-max financial value for uncertain inputs
 */
export interface Range {
  min: number;
  max: number;
}

/**
 * Financial snapshot at a point in time
 * All monetary values are monthly amounts
 */
export interface Snapshot {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;

  // Income (monthly)
  primaryIncome: Range;
  sideIncome: Range;

  // Expenses (monthly)
  fixedCosts: Range;
  variableCosts: Range;

  // Assets & Liabilities
  liquidSavings: number;
  investments: number;
  totalDebt: number;
  monthlyDebtPayment: Range;

  // Plan gating — set server-side; optional so cached data pre-migration stays valid
  isLocked?: boolean;
}

/**
 * Scenario represents a "what-if" calculation
 */
export interface Scenario {
  id: string;
  snapshotId: string;
  createdAt: string;
  updatedAt: string;
  /** Stable i18n key (e.g. 'stay_current_job', 'quit_job'). Never localised. */
  template_key: string;
  /** User-supplied rename. Overrides the translated template_key label. */
  name_override: string | null;
  /** Backward-compat display name — derived by the service mapper, not stored. */
  name: string;
  type: 'stay' | 'quit' | 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom' | 'reduce-hours' | 'freelance' | 'roommate' | 'invest' | 'pay-debt' | 'inflation' | 'emergency';
  description?: string;
  /** Persisted computation result. Source of truth; recomputed on the fly only if absent. */
  results?: CalculationResults;

  // Adjustments override snapshot values (null = use snapshot value)
  adjustments: {
    primaryIncome: Range | null;
    sideIncome: Range | null;
    fixedCosts: Range | null;
    variableCosts: Range | null;
    // One-time deduction from savings (for move/buy scenarios)
    savingsAdjustment?: number;
    // Monthly expense change (positive = more expensive, negative = cheaper)
    monthlyExpenseChange?: number;
    // Percentage stored for label reconstruction (cut_expenses, reduce_hours, roommate, inflation)
    reductionPct?: number;
    // Custom scenario: absolute value overrides (null = use snapshot value)
    liquidSavings?: number | null;
    investments?: number | null;
    totalDebt?: number | null;
    monthlyDebtPayment?: Range | null;
    // Invest scenario: recurring monthly contribution (reduces cash flow each month)
    monthlyInvestment?: number | null;
  };
}

export type EstimateType = 'optimistic' | 'realistic' | 'pessimistic';
export type ZoneType = 'safe' | 'caution' | 'stress' | 'critical';

/**
 * Export-ready model stored inside CalculationResults.
 * Contains all numeric/key data needed by Compare and PDF without recalculation.
 * No localized strings — i18n applied at render time.
 */
export interface ExportModel {
  /** calculateAvailableFunds(adjustedSnapshot) */
  availableFunds: number;
  /** calculateMonthlyExpenses(adjustedSnapshot, 'realistic') */
  realisticExpenses: number;
  /** zone === 'safe' */
  isSafeMode: boolean;

  /** Compare page timeline — read directly, no reconstruction needed */
  compareTimeline: {
    lowestSavings: number;
    monthDeclineStarts: number | null;
    monthOfLowest: number;
    monthDepleted: number | null;
    monthRecoveryBegins: number | null;
  };

  /**
   * PDF what-ifs (risk zone only; null when isSafeMode = true).
   * runway: null means Infinity/indefinite; strings built at render time.
   */
  whatIfs: {
    sideIncome:       { amount: number; zone: ZoneType; runway: number | null } | null;
    expenseReduction: { amount: number; zone: ZoneType; runway: number | null } | null;
  } | null;

  /** PDF resilience checks (safe zone only; null when isSafeMode = false) */
  resilience: {
    breakEvenMargin: number;
    stressAmount: number;
    stressMonthBelowBuffer: number | null;
  } | null;
}

/**
 * Results from financial calculations
 */
export interface CalculationResults {
  scenarioId: string;
  /** Legacy timestamp field — kept for backward compat. Prefer computed_at. */
  calculatedAt: string;
  /** Schema version. 0 = legacy row (no exportModel). 1 = current. */
  calc_version: number;
  /** ISO timestamp of when results were computed. */
  computed_at: string;

  runway: {
    optimistic: number;
    realistic: number;
    pessimistic: number;
  };

  monthlyCashFlow: {
    optimistic: number;
    realistic: number;
    pessimistic: number;
  };

  zone: ZoneType;
  zoneThresholds: {
    safe: number;
    caution: number;
    stress: number;
  };

  comparison?: {
    baselineScenarioId: string;
    runwayDifference: number;
    riskChange: 'lower' | 'same' | 'higher';
  };

  /** Complete export-ready payload. Undefined on legacy rows — triggers self-heal. */
  exportModel?: ExportModel;
}

/**
 * User preferences
 */
export interface UserPreferences {
  currency: string;
  safeZoneMonths: number;
  cautionZoneMonths: number;
  stressZoneMonths: number;
}

/**
 * Mocked user for localStorage persistence
 */
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  preferences: UserPreferences;
}

/**
 * Auth state
 */
export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
}

/**
 * Complete app data structure for localStorage
 */
export interface AppData {
  version: number;
  user: User | null;
  snapshots: Snapshot[];
  scenarios: Scenario[];
  activeSnapshotId: string | null;
}

/**
 * App state for context
 */
export interface AppState {
  snapshots: Snapshot[];
  scenarios: Scenario[];
  activeSnapshotId: string | null;
  isLoading: boolean;
  error: string | null;
}

// DTOs for create/update operations
// isLocked is server-managed — never supplied by callers
export type CreateSnapshotDTO = Omit<Snapshot, 'id' | 'createdAt' | 'updatedAt' | 'isLocked'>;
export type UpdateSnapshotDTO = Partial<Omit<Snapshot, 'id' | 'createdAt'>>;
// name and updatedAt are DB-managed; name is derived from template_key + name_override
export type CreateScenarioDTO = Omit<Scenario, 'id' | 'createdAt' | 'updatedAt' | 'name'>;
