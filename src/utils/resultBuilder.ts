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
  COMFORT_BUFFER_MONTHS,
  WHATIF_ROUNDING,
  MIN_STRESS_TEST_AMOUNT,
  STRESS_TEST_EXPENSE_MULTIPLIER,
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
  const breakEvenMargin = roundToNearest(Math.max(0, realisticCashFlow), WHATIF_ROUNDING);
  const stressAmount = Math.max(
    roundToNearest(realisticExpenses * STRESS_TEST_EXPENSE_MULTIPLIER, WHATIF_ROUNDING),
    100,
  );
  const { monthBelowBuffer } = simulateStressScenario(availableFunds, -stressAmount, comfortBuffer);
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

  const sideIncomeRelevantTypes = ['quit', 'quit-side', 'reduce', 'custom'];
  if (sideIncomeRelevantTypes.includes(scenarioType)) {
    const breakEvenGap = Math.abs(Math.min(0, realisticCashFlow));
    const amount = Math.max(MIN_STRESS_TEST_AMOUNT, roundToNearest(breakEvenGap, WHATIF_ROUNDING));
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
  const comfortBuffer = realisticExpenses * COMFORT_BUFFER_MONTHS;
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
