import type { Snapshot, Scenario, Range, CalculationResults, EstimateType, ZoneType, CreateScenarioDTO } from '../types';
import { DEFAULT_THRESHOLDS } from '../constants';

/**
 * Get value from range based on estimate type
 */
export function getRangeValue(range: Range, estimate: EstimateType): number {
  switch (estimate) {
    case 'optimistic':
      return range.max;
    case 'pessimistic':
      return range.min;
    case 'realistic':
    default:
      return (range.min + range.max) / 2;
  }
}

/**
 * Apply scenario adjustments to snapshot values
 */
export function applyAdjustments(snapshot: Snapshot, scenario: Scenario): Snapshot {
  // Start with base adjustments
  let fixedCosts = scenario.adjustments.fixedCosts ?? snapshot.fixedCosts;

  // Apply monthly expense change (for move/buy scenarios)
  let moveVariableCostDelta = 0;
  if (scenario.adjustments.monthlyExpenseChange) {
    const change = scenario.adjustments.monthlyExpenseChange;
    if (scenario.type === 'move') {
      // CoL change: housing (fixed) absorbs 70%, variable spending absorbs 30%
      fixedCosts = {
        min: fixedCosts.min + change * 0.7,
        max: fixedCosts.max + change * 0.7,
      };
      moveVariableCostDelta = change * 0.3;
    } else {
      fixedCosts = {
        min: fixedCosts.min + change,
        max: fixedCosts.max + change,
      };
    }
  }

  // Apply monthly investment contribution (invest scenario)
  // Treated as a recurring fixed outflow — reduces cash flow and shortens runway
  if (scenario.adjustments.monthlyInvestment) {
    const mi = scenario.adjustments.monthlyInvestment;
    fixedCosts = {
      min: fixedCosts.min + mi,
      max: fixedCosts.max + mi,
    };
  }

  // Apply one-time savings adjustment (move/buy scenarios)
  let liquidSavings = snapshot.liquidSavings;
  if (scenario.adjustments.savingsAdjustment) {
    liquidSavings = Math.max(0, liquidSavings - scenario.adjustments.savingsAdjustment);
  }
  // Absolute savings override (custom scenarios — applied after delta)
  if (scenario.adjustments.liquidSavings != null) {
    liquidSavings = scenario.adjustments.liquidSavings;
  }

  // quit_job: auto-reduce variable costs by 7% to reflect dropped work-related spending
  // (commute, lunches, clothes, memberships). Makes the scenario less alarming and more realistic.
  // move: +30% of monthlyExpenseChange applied to variable costs (CoL split — see above).
  const baseVariableCosts = scenario.adjustments.variableCosts ?? snapshot.variableCosts;
  const variableCosts = scenario.type === 'quit'
    ? { min: baseVariableCosts.min * 0.93, max: baseVariableCosts.max * 0.93 }
    : moveVariableCostDelta !== 0
      ? { min: baseVariableCosts.min + moveVariableCostDelta, max: baseVariableCosts.max + moveVariableCostDelta }
      : baseVariableCosts;

  return {
    ...snapshot,
    primaryIncome: scenario.adjustments.primaryIncome ?? snapshot.primaryIncome,
    sideIncome: scenario.adjustments.sideIncome ?? snapshot.sideIncome,
    fixedCosts,
    variableCosts,
    liquidSavings,
    investments: scenario.adjustments.investments ?? snapshot.investments,
    totalDebt: scenario.adjustments.totalDebt ?? snapshot.totalDebt,
    monthlyDebtPayment: scenario.adjustments.monthlyDebtPayment ?? snapshot.monthlyDebtPayment,
  };
}

/**
 * Calculate monthly income from all sources
 */
export function calculateMonthlyIncome(snapshot: Snapshot, estimate: EstimateType): number {
  const primary = getRangeValue(snapshot.primaryIncome, estimate);
  const side = getRangeValue(snapshot.sideIncome, estimate);
  return primary + side;
}

/**
 * Calculate monthly expenses
 * Note: For expenses, optimistic means spending LESS (so we flip the estimate)
 */
export function calculateMonthlyExpenses(snapshot: Snapshot, estimate: EstimateType): number {
  // For expenses, optimistic = min spending, pessimistic = max spending
  const expenseEstimate: EstimateType =
    estimate === 'optimistic' ? 'pessimistic' :
    estimate === 'pessimistic' ? 'optimistic' :
    'realistic';

  const fixed = getRangeValue(snapshot.fixedCosts, expenseEstimate);
  const variable = getRangeValue(snapshot.variableCosts, expenseEstimate);
  const debt = getRangeValue(snapshot.monthlyDebtPayment, expenseEstimate);

  return fixed + variable + debt;
}

/**
 * Calculate monthly net cash flow
 */
export function calculateMonthlyCashFlow(snapshot: Snapshot, estimate: EstimateType): number {
  const income = calculateMonthlyIncome(snapshot, estimate);
  const expenses = calculateMonthlyExpenses(snapshot, estimate);
  return income - expenses;
}

/**
 * Calculate total available funds
 * Investments are discounted by 30% for potential penalties/taxes
 */
export function calculateAvailableFunds(snapshot: Snapshot): number {
  const liquidSavings = snapshot.liquidSavings;
  const investmentsDiscounted = snapshot.investments * 0.7;
  const debt = snapshot.totalDebt;

  return liquidSavings + investmentsDiscounted - debt;
}

/**
 * Calculate runway in months
 * Returns Infinity if cash flow is positive (sustainable)
 */
export function calculateRunway(snapshot: Snapshot, estimate: EstimateType): number {
  const cashFlow = calculateMonthlyCashFlow(snapshot, estimate);

  // Positive or zero cash flow = sustainable indefinitely
  if (cashFlow >= 0) {
    return Infinity;
  }

  const availableFunds = calculateAvailableFunds(snapshot);
  const monthlyBurn = Math.abs(cashFlow);

  return Math.max(0, availableFunds / monthlyBurn);
}

/**
 * Determine financial zone based on runway
 */
export function determineZone(
  runwayMonths: number,
  thresholds = DEFAULT_THRESHOLDS
): ZoneType {
  if (runwayMonths === Infinity || runwayMonths >= thresholds.safe) {
    return 'safe';
  }
  if (runwayMonths >= thresholds.caution) {
    return 'caution';
  }
  if (runwayMonths >= thresholds.stress) {
    return 'stress';
  }
  return 'critical';
}

/**
 * Calculate full results for a scenario
 */
export function calculateScenarioResults(
  snapshot: Snapshot,
  scenario: Scenario,
  thresholds = DEFAULT_THRESHOLDS
): CalculationResults {
  // Apply scenario adjustments
  const adjusted = applyAdjustments(snapshot, scenario);

  // Calculate runway for each estimate
  const runway = {
    optimistic: calculateRunway(adjusted, 'optimistic'),
    realistic: calculateRunway(adjusted, 'realistic'),
    pessimistic: calculateRunway(adjusted, 'pessimistic'),
  };

  // Calculate cash flow for each estimate
  const monthlyCashFlow = {
    optimistic: calculateMonthlyCashFlow(adjusted, 'optimistic'),
    realistic: calculateMonthlyCashFlow(adjusted, 'realistic'),
    pessimistic: calculateMonthlyCashFlow(adjusted, 'pessimistic'),
  };

  // Determine zone based on realistic estimate
  const zone = determineZone(runway.realistic, thresholds);

  return {
    scenarioId: scenario.id,
    calculatedAt: new Date().toISOString(),
    calc_version: 1,
    computed_at: new Date().toISOString(),
    runway,
    monthlyCashFlow,
    zone,
    zoneThresholds: thresholds,
  };
}

/**
 * Compare two scenarios
 */
export function compareScenarios(
  baseline: CalculationResults,
  comparison: CalculationResults
): CalculationResults['comparison'] {
  const runwayDiff = comparison.runway.realistic - baseline.runway.realistic;

  const zoneRanks: Record<ZoneType, number> = {
    safe: 4,
    caution: 3,
    stress: 2,
    critical: 1,
  };

  const baselineRank = zoneRanks[baseline.zone];
  const comparisonRank = zoneRanks[comparison.zone];

  let riskChange: 'lower' | 'same' | 'higher';
  if (comparisonRank > baselineRank) {
    riskChange = 'lower';
  } else if (comparisonRank < baselineRank) {
    riskChange = 'higher';
  } else {
    riskChange = 'same';
  }

  return {
    baselineScenarioId: baseline.scenarioId,
    runwayDifference: runwayDiff,
    riskChange,
  };
}

/**
 * Create a "Stay" scenario from a snapshot (no changes)
 */
export function createStayScenario(snapshotId: string): CreateScenarioDTO {
  return {
    snapshotId,
    template_key: 'stay_current_job',
    name_override: null,
    type: 'stay',
    adjustments: {
      primaryIncome: null,
      sideIncome: null,
      fixedCosts: null,
      variableCosts: null,
    },
  };
}

/**
 * Create a "Quit" scenario from a snapshot (zero primary income)
 */
export function createQuitScenario(snapshotId: string): CreateScenarioDTO {
  return {
    snapshotId,
    template_key: 'quit_job',
    name_override: null,
    type: 'quit',
    adjustments: {
      primaryIncome: { min: 0, max: 0 },
      sideIncome: null,
      fixedCosts: null,
      variableCosts: null,
    },
  };
}
