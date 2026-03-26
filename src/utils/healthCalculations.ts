import type { Snapshot, ZoneType } from '../types';
import {
  calculateMonthlyCashFlow,
  calculateMonthlyExpenses,
  calculateRunway,
  determineZone,
} from './calculations';
import { formatCurrency, formatMonths, DEFAULT_THRESHOLDS } from '../constants';

// ============================================
// Types
// ============================================

export type MilestoneType = 'today' | 'warning' | 'critical' | 'success' | 'info' | 'growth' | 'decline';

/**
 * Translated string templates for health timeline / what-if / resilience builders.
 * Each builder function accepts an optional `strings` parameter; when omitted the
 * hardcoded English strings are used as a fallback.
 * Use {zone}, {runway}, {n}, {amount}, {delta}, {month} as placeholders.
 */
export interface HealthStrings {
  zoneSafe: string;
  zoneCaution: string;
  zoneStress: string;
  zoneCritical: string;
  today: string;
  monthN: string;
  in12Months: string;
  comfortBuffer: string;
  savingsDepleted: string;
  todayDesc: string;
  indefiniteRunway: string;
  monthsRunway: string;
  savingsIn12Months: string;
  belowComfortBuffer: string;
  notReachedIn5Years: string;
  neverBreachedIn5Years: string;
  safeRunwayText: string;
  sideIncomeCondition: string;
  expenseDropCondition: string;
  breakEvenMarginLabel: string;
  breakEvenCanLose: string;
  breakEvenAtBreakEven: string;
  stressTestLabel: string;
  stressBreaks: string;
  stressNotBreached: string;
  // Slow-burn risk milestones (informational, not success)
  bufferHoldsIn5Years: string;
  solventIn5Years: string;
  // Already-below-threshold milestones
  alreadyBelowBuffer: string;
  alreadyDepleted: string;
}

export const DEFAULT_HEALTH_STRINGS: HealthStrings = {
  zoneSafe: 'SAFE',
  zoneCaution: 'CAUTION',
  zoneStress: 'STRESS',
  zoneCritical: 'CRITICAL',
  today: 'Today',
  monthN: 'Month {n}',
  in12Months: 'In 12 months',
  comfortBuffer: 'Comfort buffer',
  savingsDepleted: 'Savings depleted',
  todayDesc: '{zone} — {runway}',
  indefiniteRunway: 'Indefinite runway',
  monthsRunway: '{n} months runway',
  savingsIn12Months: '{delta}{amount} savings (realistic)',
  belowComfortBuffer: 'Below comfort buffer',
  notReachedIn5Years: 'Not reached in 5 years',
  neverBreachedIn5Years: 'Never breached in 5 years',
  safeRunwayText: '{runway} runway (realistic)',
  sideIncomeCondition: 'If side income reaches {amount}/month',
  expenseDropCondition: 'If expenses drop {amount}/month',
  breakEvenMarginLabel: 'Break-even margin',
  breakEvenCanLose: 'You can lose up to {amount}/month before you leave SAFE.',
  breakEvenAtBreakEven: 'You are at break-even. Any income loss will reduce your zone.',
  stressTestLabel: 'Stress test',
  stressBreaks: 'If expenses rose by {amount}/month, buffer would break at Month {month}.',
  stressNotBreached: 'If expenses rose by {amount}/month, buffer stays safe for 5+ years.',
  bufferHoldsIn5Years: 'Buffer stays above target for 5+ years',
  solventIn5Years: 'Funds last beyond 5 years',
  alreadyBelowBuffer: 'Already below safety buffer',
  alreadyDepleted: 'Funds already depleted',
};

export interface TimelineMilestone {
  label: string;
  description: string;
  type: MilestoneType;
  zone?: ZoneType;
}

/**
 * Numeric-only timeline data for the Compare page.
 * Stored in exportModel.compareTimeline; read directly without reconstruction.
 */
export interface TimelineData {
  lowestSavings: number;
  /** Month when savings first start declining (first negative delta). null = never. */
  monthDeclineStarts: number | null;
  /** Month when the lowest savings point occurs. */
  monthOfLowest: number;
  /** Month when savings hit 0. null = never depleted within 60-month horizon. */
  monthDepleted: number | null;
  /** First month after lowest where savings trend turns positive. null = never recovers. */
  monthRecoveryBegins: number | null;
}

/**
 * Simulate savings month-by-month over a 60-month horizon.
 * Used by Compare page and stored in exportModel.compareTimeline.
 */
export function simulateTimeline(
  availableFunds: number,
  monthlyCashFlow: number,
): TimelineData {
  // Positive cash flow — savings only grow
  if (monthlyCashFlow >= 0) {
    return {
      lowestSavings: availableFunds,
      monthDeclineStarts: null,
      monthOfLowest: 0,
      monthDepleted: null,
      monthRecoveryBegins: null,
    };
  }

  let lowest = availableFunds;
  let monthOfLowest = 0;
  let monthDepleted: number | null = null;

  for (let month = 1; month <= TIMELINE_HORIZON_MONTHS; month++) {
    const savings = availableFunds + month * monthlyCashFlow;

    if (savings < lowest) {
      lowest = savings;
      monthOfLowest = month;
    }

    if (savings <= 0) {
      monthDepleted = month;
      break;
    }
  }

  // Constant negative cash flow — savings never recover
  return {
    lowestSavings: Math.max(0, lowest),
    monthDeclineStarts: 1,
    monthOfLowest,
    monthDepleted,
    monthRecoveryBegins: null,
  };
}

export interface WhatIfResult {
  type: 'side-income' | 'expense-cut';
  condition: string;
  zone: ZoneType;
  label: string;
  runway?: number;
  amount: number;
}

export interface ResilienceCheck {
  label: string;
  description: string;
  type: 'margin' | 'stress';
}

// ============================================
// Constants
// ============================================

export const ZONE_LABEL: Record<ZoneType, string> = {
  safe: 'SAFE',
  caution: 'CAUTION',
  stress: 'STRESS',
  critical: 'CRITICAL',
};

export function getZoneLabel(zone: ZoneType, strings: HealthStrings): string {
  switch (zone) {
    case 'safe': return strings.zoneSafe;
    case 'caution': return strings.zoneCaution;
    case 'stress': return strings.zoneStress;
    case 'critical': return strings.zoneCritical;
  }
}

export const TIMELINE_HORIZON_MONTHS = 60;
export const PROJECTION_MONTHS = 12;
export const COMFORT_BUFFER_MONTHS = DEFAULT_THRESHOLDS.stress;
export const WHATIF_ROUNDING = 50;
export const WHATIF_ROUNDING_SIDE_INCOME = 25;

export function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

// ============================================
// Simulation helpers
// ============================================

export function simulateSavingsOverTime(
  availableFunds: number,
  monthlyCashFlow: number,
  comfortBuffer: number,
  horizonMonths: number = TIMELINE_HORIZON_MONTHS
): {
  lowestSavings: number;
  monthBelowBuffer: number | null;
  savingsAt12Months: number;
} {
  let lowestSavings = availableFunds;
  let monthBelowBuffer: number | null = null;
  let savingsAt12Months = availableFunds;

  for (let month = 1; month <= horizonMonths; month++) {
    const savings = availableFunds + month * monthlyCashFlow;

    if (savings < lowestSavings) {
      lowestSavings = savings;
    }

    if (monthBelowBuffer === null && savings < comfortBuffer) {
      monthBelowBuffer = month;
    }

    if (month === PROJECTION_MONTHS) {
      savingsAt12Months = savings;
    }
  }

  return { lowestSavings, monthBelowBuffer, savingsAt12Months };
}

export function simulateStressScenario(
  availableFunds: number,
  stressCashFlow: number,
  comfortBuffer: number,
  horizonMonths: number = TIMELINE_HORIZON_MONTHS
): {
  monthBelowBuffer: number | null;
  monthDepleted: number | null;
} {
  let monthBelowBuffer: number | null = null;
  let monthDepleted: number | null = null;

  for (let month = 1; month <= horizonMonths; month++) {
    const savings = availableFunds + month * stressCashFlow;

    if (monthBelowBuffer === null && savings < comfortBuffer) {
      monthBelowBuffer = month;
    }

    if (monthDepleted === null && savings <= 0) {
      monthDepleted = month;
      break;
    }
  }

  return { monthBelowBuffer, monthDepleted };
}

export function calculateMonthBelowBuffer(
  availableFunds: number,
  realisticCashFlow: number,
  comfortBufferAmount: number
): number | null {
  if (realisticCashFlow >= 0) return null;
  if (availableFunds < comfortBufferAmount) return 0;

  const monthlyBurn = Math.abs(realisticCashFlow);
  const monthsUntilBuffer = (availableFunds - comfortBufferAmount) / monthlyBurn;

  if (monthsUntilBuffer > TIMELINE_HORIZON_MONTHS) return null;
  return Math.round(monthsUntilBuffer);
}

export function calculateMonthDepleted(
  availableFunds: number,
  realisticCashFlow: number
): number | null {
  if (realisticCashFlow >= 0) return null;
  if (availableFunds <= 0) return 0;

  const monthlyBurn = Math.abs(realisticCashFlow);
  const monthsUntilDepleted = availableFunds / monthlyBurn;

  if (monthsUntilDepleted > TIMELINE_HORIZON_MONTHS) return null;
  return Math.round(monthsUntilDepleted);
}

// ============================================
// What-if calculations
// ============================================

export function calculateSideIncomeWhatIf(
  adjusted: Snapshot,
  additionalIncome: number,
  fmt: (v: number) => string = formatCurrency,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): WhatIfResult | null {
  const withSideIncome: Snapshot = {
    ...adjusted,
    sideIncome: {
      min: adjusted.sideIncome.min + additionalIncome,
      max: adjusted.sideIncome.max + additionalIncome,
    },
  };

  const newRunway = calculateRunway(withSideIncome, 'realistic');
  const newZone = determineZone(newRunway);
  const currentZone = determineZone(calculateRunway(adjusted, 'realistic'));

  if (newZone === currentZone) return null;

  return {
    type: 'side-income',
    condition: strings.sideIncomeCondition.replace('{amount}', fmt(additionalIncome)),
    zone: newZone,
    label: getZoneLabel(newZone, strings),
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
    amount: additionalIncome,
  };
}

export function calculateExpenseReductionWhatIf(
  adjusted: Snapshot,
  fmt: (v: number) => string = formatCurrency,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): WhatIfResult | null {
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');

  if (realisticCashFlow >= 0) return null;

  const reductionNeeded = Math.abs(realisticCashFlow);
  const roundedReduction = Math.ceil(reductionNeeded / WHATIF_ROUNDING) * WHATIF_ROUNDING;

  const currentExpenses = calculateMonthlyExpenses(adjusted, 'realistic');
  if (roundedReduction > currentExpenses * 0.5) return null;

  const withReducedExpenses: Snapshot = {
    ...adjusted,
    variableCosts: {
      min: Math.max(0, adjusted.variableCosts.min - roundedReduction),
      max: Math.max(0, adjusted.variableCosts.max - roundedReduction),
    },
  };

  const newRunway = calculateRunway(withReducedExpenses, 'realistic');
  const newZone = determineZone(newRunway);

  return {
    type: 'expense-cut',
    condition: strings.expenseDropCondition.replace('{amount}', fmt(roundedReduction)),
    zone: newZone,
    label: getZoneLabel(newZone, strings),
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
    amount: roundedReduction,
  };
}

// ============================================
// Timeline builders
// ============================================

export function buildRiskTimeline(
  currentZone: ZoneType,
  realisticRunway: number,
  realisticCashFlow: number,
  availableFunds: number,
  comfortBufferAmount: number,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): TimelineMilestone[] {
  const runwayText = realisticRunway === Infinity
    ? strings.indefiniteRunway
    : strings.monthsRunway.replace('{n}', String(Math.round(realisticRunway)));

  const monthBelowBuffer = calculateMonthBelowBuffer(
    availableFunds,
    realisticCashFlow,
    comfortBufferAmount
  );
  const monthDepleted = calculateMonthDepleted(availableFunds, realisticCashFlow);

  const timed: Array<{ t: number; milestone: TimelineMilestone }> = [];

  timed.push({
    t: 0,
    milestone: {
      label: strings.today,
      description: strings.todayDesc
        .replace('{zone}', getZoneLabel(currentZone, strings))
        .replace('{runway}', runwayText),
      type: 'today',
      zone: currentZone,
    },
  });

  if (monthBelowBuffer === 0) {
    // Already below the buffer threshold today
    timed.push({
      t: 0.5,
      milestone: {
        label: strings.comfortBuffer,
        description: strings.alreadyBelowBuffer,
        type: 'warning',
      },
    });
  } else if (monthBelowBuffer !== null) {
    // Will breach buffer at month N
    timed.push({
      t: monthBelowBuffer,
      milestone: {
        label: strings.monthN.replace('{n}', String(monthBelowBuffer)),
        description: strings.belowComfortBuffer,
        type: 'warning',
      },
    });
  } else if (realisticCashFlow < 0) {
    // Slow burn — buffer never breached in 5 years (informational, not a success)
    timed.push({
      t: Infinity,
      milestone: {
        label: strings.comfortBuffer,
        description: strings.bufferHoldsIn5Years,
        type: 'info',
      },
    });
  }

  if (monthDepleted === 0) {
    // Funds already exhausted today (debt > savings)
    timed.push({
      t: 1,
      milestone: {
        label: strings.savingsDepleted,
        description: strings.alreadyDepleted,
        type: 'critical',
      },
    });
  } else if (monthDepleted !== null) {
    // Funds deplete at month N
    timed.push({
      t: monthDepleted,
      milestone: {
        label: strings.monthN.replace('{n}', String(monthDepleted)),
        description: strings.savingsDepleted,
        type: 'critical',
      },
    });
  } else if (realisticCashFlow < 0) {
    // Slow burn — funds last beyond 5 years (informational, not a success)
    timed.push({
      t: Infinity,
      milestone: {
        label: strings.savingsDepleted,
        description: strings.solventIn5Years,
        type: 'info',
      },
    });
  }

  timed.sort((a, b) => a.t - b.t);
  return timed.map(({ milestone }) => milestone);
}

export function buildSafeTimeline(
  availableFunds: number,
  realisticCashFlow: number,
  comfortBufferAmount: number,
  realisticRunway: number,
  fmt: (v: number) => string = formatCurrency,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): TimelineMilestone[] {
  const runwayText = realisticRunway === Infinity
    ? strings.indefiniteRunway
    : strings.safeRunwayText.replace('{runway}', formatMonths(realisticRunway));

  const simulation = simulateSavingsOverTime(
    availableFunds,
    realisticCashFlow,
    comfortBufferAmount
  );

  const savingsDelta = simulation.savingsAt12Months - availableFunds;
  const deltaSign = savingsDelta >= 0 ? '+' : '';

  const timed: Array<{ t: number; milestone: TimelineMilestone }> = [];

  timed.push({
    t: 0,
    milestone: {
      label: strings.today,
      description: strings.todayDesc
        .replace('{zone}', strings.zoneSafe)
        .replace('{runway}', runwayText),
      type: 'today',
      zone: 'safe',
    },
  });

  timed.push({
    t: 12,
    milestone: {
      label: strings.in12Months,
      description: strings.savingsIn12Months
        .replace('{delta}', deltaSign)
        .replace('{amount}', fmt(Math.abs(savingsDelta))),
      type: savingsDelta > 0 ? 'growth' : savingsDelta < 0 ? 'decline' : 'info',
    },
  });

  if (simulation.monthBelowBuffer !== null) {
    timed.push({
      t: simulation.monthBelowBuffer,
      milestone: {
        label: strings.monthN.replace('{n}', String(simulation.monthBelowBuffer)),
        description: strings.belowComfortBuffer,
        type: 'warning',
      },
    });
  } else {
    timed.push({
      t: Infinity,
      milestone: {
        label: strings.comfortBuffer,
        description: strings.neverBreachedIn5Years,
        type: 'success',
      },
    });
  }

  timed.sort((a, b) => a.t - b.t);
  return timed.map(({ milestone }) => milestone);
}

// ============================================
// What-if / resilience builders
// ============================================

export function buildRiskWhatIfs(
  adjusted: Snapshot,
  scenarioType: string,
  fmt: (v: number) => string = formatCurrency,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): WhatIfResult[] {
  const whatIfs: WhatIfResult[] = [];
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');

  // Show side-income what-if for all scenario types when cash flow is negative
  const breakEvenGap = Math.abs(Math.min(0, realisticCashFlow));
  if (breakEvenGap > 0) {
    // Round up to nearest €25 so the suggested amount always covers the gap with better precision
    const sideIncomeAmount = Math.ceil(breakEvenGap / WHATIF_ROUNDING_SIDE_INCOME) * WHATIF_ROUNDING_SIDE_INCOME;
    const sideIncomeWhatIf = calculateSideIncomeWhatIf(adjusted, sideIncomeAmount, fmt, strings);
    if (sideIncomeWhatIf) {
      whatIfs.push(sideIncomeWhatIf);
    }
  }

  const expenseWhatIf = calculateExpenseReductionWhatIf(adjusted, fmt, strings);
  if (expenseWhatIf) {
    whatIfs.push(expenseWhatIf);
  }

  return whatIfs;
}

export function buildSafeResilienceChecks(
  realisticCashFlow: number,
  realisticExpenses: number,
  availableFunds: number,
  comfortBufferAmount: number,
  fmt: (v: number) => string = formatCurrency,
  strings: HealthStrings = DEFAULT_HEALTH_STRINGS
): ResilienceCheck[] {
  const checks: ResilienceCheck[] = [];

  // Use floor so "you can lose up to X" is never an overstatement
  const breakEvenMargin = Math.floor(Math.max(0, realisticCashFlow));

  checks.push({
    label: strings.breakEvenMarginLabel,
    description: breakEvenMargin > 0
      ? strings.breakEvenCanLose.replace('{amount}', fmt(breakEvenMargin))
      : strings.breakEvenAtBreakEven,
    type: 'margin',
  });

  // Stress test: expense shock — what if monthly costs rose by 25%?
  // This is additive on current CF, making it a distinct dimension from income-loss (break-even).
  // A healthy CF can absorb a moderate shock; this shows exactly how much buffer you have.
  const expenseShock = Math.max(
    roundToNearest(realisticExpenses * 0.25, WHATIF_ROUNDING),
    200
  );

  const stressCashFlow = realisticCashFlow - expenseShock;
  const stressSimulation = simulateStressScenario(
    availableFunds,
    stressCashFlow,
    comfortBufferAmount
  );

  let stressDescription: string;
  if (stressSimulation.monthBelowBuffer !== null) {
    stressDescription = strings.stressBreaks
      .replace('{amount}', fmt(expenseShock))
      .replace('{month}', String(stressSimulation.monthBelowBuffer));
  } else {
    stressDescription = strings.stressNotBreached
      .replace('{amount}', fmt(expenseShock));
  }

  checks.push({
    label: strings.stressTestLabel,
    description: stressDescription,
    type: 'stress',
  });

  return checks;
}
