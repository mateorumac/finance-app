import type { Snapshot, Scenario, CalculationResults, ExportModel, ZoneType } from '../types';
import {
  calculateScenarioResults,
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyExpenses,
} from './calculations';
import {
  simulateTimeline,
  simulateStressScenario,
  WHATIF_ROUNDING,
  WHATIF_ROUNDING_SIDE_INCOME,
  roundToNearest,
  calculateSideIncomeWhatIf,
  calculateExpenseReductionWhatIf,
} from './healthCalculations';

export const CALC_VERSION = 1;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildResilienceModel(
  realisticCashFlow: number,
  realisticExpenses: number,
  availableFunds: number,
  comfortBuffer: number,
): NonNullable<ExportModel['resilience']> {
  const breakEvenMargin = Math.floor(Math.max(0, realisticCashFlow));
  const stressAmount = Math.max(
    roundToNearest(realisticExpenses * 0.25, WHATIF_ROUNDING),
    200,
  );
  const stressCashFlow = realisticCashFlow - stressAmount;
  const { monthBelowBuffer } = simulateStressScenario(availableFunds, stressCashFlow, comfortBuffer);
  return { breakEvenMargin, stressAmount, stressMonthBelowBuffer: monthBelowBuffer };
}

function buildWhatIfsModel(
  adjusted: Snapshot,
  scenarioType: string,
  realisticCashFlow: number,
): NonNullable<ExportModel['whatIfs']> {
  type WhatIfEntry = { amount: number; zone: ZoneType; runway: number | null } | null;
  let sideIncome: WhatIfEntry = null;
  let expenseReduction: WhatIfEntry = null;

  const breakEvenGap = Math.abs(Math.min(0, realisticCashFlow));
  if (breakEvenGap > 0) {
    const amount = Math.ceil(breakEvenGap / WHATIF_ROUNDING_SIDE_INCOME) * WHATIF_ROUNDING_SIDE_INCOME;
    const result = calculateSideIncomeWhatIf(adjusted, amount);
    if (result) {
      sideIncome = { amount, zone: result.zone, runway: result.runway ?? null };
    }
  }

  const erResult = calculateExpenseReductionWhatIf(adjusted);
  if (erResult) {
    // Re-derive the rounded amount using the same formula as calculateExpenseReductionWhatIf
    const reductionNeeded = Math.abs(Math.min(0, realisticCashFlow));
    const amount = Math.ceil(reductionNeeded / WHATIF_ROUNDING) * WHATIF_ROUNDING;
    expenseReduction = { amount, zone: erResult.zone, runway: erResult.runway ?? null };
  }

  return { sideIncome, expenseReduction };
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Compute complete CalculationResults including exportModel.
 * All data needed by Compare and PDF is persisted — no recalculation needed at render time.
 */
export function buildFullResults(snapshot: Snapshot, scenario: Scenario): CalculationResults {
  // 1. Base results (runway, cashFlow, zone, thresholds)
  const base = calculateScenarioResults(snapshot, scenario);

  // 2. Adjusted snapshot for exportModel fields
  const adjusted = applyAdjustments(snapshot, scenario);
  const availableFunds = calculateAvailableFunds(adjusted);
  const realisticExpenses = calculateMonthlyExpenses(adjusted, 'realistic');
  const SAFE_BUFFER_MONTHS = 6;
  const comfortBuffer = realisticExpenses * SAFE_BUFFER_MONTHS;
  const cashFlow = base.monthlyCashFlow.realistic;
  const isSafeMode = base.zone === 'safe';

  // 3. Compare timeline — stored directly; ComparePage reads without reconstruction
  const compareTimeline = simulateTimeline(availableFunds, cashFlow);

  // 4. What-ifs (risk zone only) / resilience (safe zone only)
  const whatIfs = isSafeMode ? null : buildWhatIfsModel(adjusted, scenario.type, cashFlow);
  const resilience = isSafeMode
    ? buildResilienceModel(cashFlow, realisticExpenses, availableFunds, comfortBuffer)
    : null;

  const exportModel: ExportModel = {
    availableFunds,
    realisticExpenses,
    isSafeMode,
    compareTimeline,
    whatIfs,
    resilience,
  };

  return {
    ...base,
    calc_version: CALC_VERSION,
    computed_at: new Date().toISOString(),
    exportModel,
  };
}
