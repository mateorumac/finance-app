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

export type MilestoneType = 'today' | 'warning' | 'critical' | 'success' | 'info';

export interface TimelineMilestone {
  label: string;
  description: string;
  type: MilestoneType;
  zone?: ZoneType;
}

export interface WhatIfResult {
  condition: string;
  zone: ZoneType;
  label: string;
  runway?: number;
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

export const TIMELINE_HORIZON_MONTHS = 60;
export const PROJECTION_MONTHS = 12;
export const COMFORT_BUFFER_MONTHS = DEFAULT_THRESHOLDS.stress;
export const WHATIF_ROUNDING = 50;
export const MIN_STRESS_TEST_AMOUNT = 300;
export const STRESS_TEST_EXPENSE_MULTIPLIER = 0.25;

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
  return Math.floor(monthsUntilBuffer);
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
  return Math.floor(monthsUntilDepleted);
}

// ============================================
// What-if calculations
// ============================================

export function calculateSideIncomeWhatIf(
  adjusted: Snapshot,
  additionalIncome: number,
  fmt: (v: number) => string = formatCurrency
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
    condition: `If side income reaches ${fmt(additionalIncome)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
  };
}

export function calculateExpenseReductionWhatIf(
  adjusted: Snapshot,
  fmt: (v: number) => string = formatCurrency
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
    condition: `If expenses drop ${fmt(roundedReduction)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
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
  comfortBufferAmount: number
): TimelineMilestone[] {
  const timeline: TimelineMilestone[] = [];

  const runwayText = realisticRunway === Infinity
    ? 'Indefinite runway'
    : `${Math.round(realisticRunway)} months runway`;
  timeline.push({
    label: 'Today',
    description: `${ZONE_LABEL[currentZone]} — ${runwayText}`,
    type: 'today',
    zone: currentZone,
  });

  const monthBelowBuffer = calculateMonthBelowBuffer(
    availableFunds,
    realisticCashFlow,
    comfortBufferAmount
  );
  const monthDepleted = calculateMonthDepleted(availableFunds, realisticCashFlow);

  if (monthBelowBuffer !== null && monthBelowBuffer > 0) {
    timeline.push({
      label: `Month ${monthBelowBuffer}`,
      description: 'Below comfort buffer',
      type: 'warning',
    });
  } else if (realisticCashFlow < 0 && monthBelowBuffer === null) {
    timeline.push({
      label: 'Comfort buffer',
      description: 'Not reached in 5 years',
      type: 'success',
    });
  }

  if (monthDepleted !== null && monthDepleted > 0) {
    timeline.push({
      label: `Month ${monthDepleted}`,
      description: 'Savings depleted',
      type: 'critical',
    });
  } else if (realisticCashFlow < 0 && monthDepleted === null) {
    timeline.push({
      label: 'Savings depleted',
      description: 'Not reached in 5 years',
      type: 'success',
    });
  }

  return timeline;
}

export function buildSafeTimeline(
  availableFunds: number,
  realisticCashFlow: number,
  comfortBufferAmount: number,
  realisticRunway: number,
  fmt: (v: number) => string = formatCurrency
): TimelineMilestone[] {
  const timeline: TimelineMilestone[] = [];

  const runwayText = realisticRunway === Infinity
    ? 'Indefinite runway'
    : `${formatMonths(realisticRunway)} runway (realistic)`;

  timeline.push({
    label: 'Today',
    description: `SAFE — ${runwayText}`,
    type: 'today',
    zone: 'safe',
  });

  const simulation = simulateSavingsOverTime(
    availableFunds,
    realisticCashFlow,
    comfortBufferAmount
  );

  const savingsDelta = simulation.savingsAt12Months - availableFunds;
  const deltaSign = savingsDelta >= 0 ? '+' : '';
  timeline.push({
    label: 'In 12 months',
    description: `${deltaSign}${fmt(savingsDelta)} savings (realistic)`,
    type: 'info',
  });

  if (simulation.monthBelowBuffer !== null) {
    timeline.push({
      label: `Month ${simulation.monthBelowBuffer}`,
      description: 'Below comfort buffer',
      type: 'warning',
    });
  } else {
    timeline.push({
      label: 'Comfort buffer',
      description: 'Never breached in 5 years',
      type: 'success',
    });
  }

  return timeline;
}

// ============================================
// What-if / resilience builders
// ============================================

export function buildRiskWhatIfs(
  adjusted: Snapshot,
  scenarioType: string,
  fmt: (v: number) => string = formatCurrency
): WhatIfResult[] {
  const whatIfs: WhatIfResult[] = [];
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');

  const sideIncomeRelevantTypes = ['quit', 'quit-side', 'reduce', 'custom'];
  if (sideIncomeRelevantTypes.includes(scenarioType)) {
    const breakEvenGap = Math.abs(Math.min(0, realisticCashFlow));
    const sideIncomeAmount = Math.max(
      MIN_STRESS_TEST_AMOUNT,
      roundToNearest(breakEvenGap, WHATIF_ROUNDING)
    );

    const sideIncomeWhatIf = calculateSideIncomeWhatIf(adjusted, sideIncomeAmount, fmt);
    if (sideIncomeWhatIf) {
      whatIfs.push(sideIncomeWhatIf);
    }
  }

  const expenseWhatIf = calculateExpenseReductionWhatIf(adjusted, fmt);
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
  fmt: (v: number) => string = formatCurrency
): ResilienceCheck[] {
  const checks: ResilienceCheck[] = [];

  const breakEvenMargin = roundToNearest(Math.max(0, realisticCashFlow), WHATIF_ROUNDING);

  checks.push({
    label: 'Break-even margin',
    description: breakEvenMargin > 0
      ? `You can lose up to ${fmt(breakEvenMargin)}/month before you leave SAFE.`
      : 'You are at break-even. Any income loss will reduce your zone.',
    type: 'margin',
  });

  const stressAmount = roundToNearest(
    realisticExpenses * STRESS_TEST_EXPENSE_MULTIPLIER,
    WHATIF_ROUNDING
  );

  const effectiveStress = Math.max(stressAmount, 100);

  const stressCashFlow = -effectiveStress;
  const stressSimulation = simulateStressScenario(
    availableFunds,
    stressCashFlow,
    comfortBufferAmount
  );

  let stressDescription: string;
  if (stressSimulation.monthBelowBuffer !== null) {
    stressDescription = `If cash flow becomes −${fmt(effectiveStress)}/month, comfort buffer breaks in Month ${stressSimulation.monthBelowBuffer}.`;
  } else {
    stressDescription = `If cash flow becomes −${fmt(effectiveStress)}/month, comfort buffer not breached in 5 years.`;
  }

  checks.push({
    label: 'Stress test',
    description: stressDescription,
    type: 'stress',
  });

  return checks;
}
