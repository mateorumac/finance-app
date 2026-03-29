import type { Snapshot, ZoneType } from '../types';
import { calculateMonthlyCashFlow, calculateRunway, determineZone } from './calculations';

export type DeltaTone = 'improved' | 'weakened' | 'stable';

export interface DeltaDriver {
  key: 'income' | 'expenses' | 'savings' | 'debt';
  /** Absolute magnitude of the change (always positive) */
  change: number;
  /** Direction the value moved */
  direction: 'up' | 'down';
  /** Whether this change is financially beneficial */
  isPositive: boolean;
}

export interface SnapshotDelta {
  runwayPrev: number;        // may be Infinity
  runwayCurr: number;        // may be Infinity
  /** Numeric difference when both are finite; null otherwise */
  runwayChange: number | null;
  /** Prev was finite, curr became Infinity */
  runwayBecameInfinite: boolean;
  /** Prev was Infinity, curr is now finite */
  runwayLostInfinite: boolean;
  zonePrev: ZoneType;
  zoneCurr: ZoneType;
  zoneChanged: boolean;
  cashFlowPrev: number;
  cashFlowCurr: number;
  cashFlowChange: number;
  /** Top drivers sorted by magnitude desc, max 4, changes < €10 filtered out */
  drivers: DeltaDriver[];
  tone: DeltaTone;
  /** Full calendar days between snapshot creation dates */
  daysSince: number;
  prevCreatedAt: string;
}

function midpoint(range: { min: number; max: number }): number {
  return (range.min + range.max) / 2;
}

const ZONE_RANK: Record<ZoneType, number> = {
  critical: 1,
  stress: 2,
  caution: 3,
  safe: 4,
};

export function calculateSnapshotDelta(prev: Snapshot, curr: Snapshot): SnapshotDelta {
  const runwayPrev = calculateRunway(prev, 'realistic');
  const runwayCurr = calculateRunway(curr, 'realistic');
  const zonePrev = determineZone(runwayPrev);
  const zoneCurr = determineZone(runwayCurr);
  const cashFlowPrev = calculateMonthlyCashFlow(prev, 'realistic');
  const cashFlowCurr = calculateMonthlyCashFlow(curr, 'realistic');

  const runwayBecameInfinite = runwayPrev !== Infinity && runwayCurr === Infinity;
  const runwayLostInfinite = runwayPrev === Infinity && runwayCurr !== Infinity;
  const runwayChange =
    runwayPrev !== Infinity && runwayCurr !== Infinity
      ? runwayCurr - runwayPrev
      : null;

  // ── Drivers ────────────────────────────────────────────────────────────────
  const incomeChange = midpoint(curr.primaryIncome) + midpoint(curr.sideIncome)
                     - midpoint(prev.primaryIncome) - midpoint(prev.sideIncome);

  const expensesChange = midpoint(curr.fixedCosts) + midpoint(curr.variableCosts)
                       - midpoint(prev.fixedCosts) - midpoint(prev.variableCosts);

  // Savings: simple delta of liquid savings
  const savingsChange = curr.liquidSavings - prev.liquidSavings;

  // Debt: positive = paid down = beneficial
  const debtChange = prev.totalDebt - curr.totalDebt;

  const rawDrivers: DeltaDriver[] = [
    {
      key: 'income' as const,
      change: Math.abs(incomeChange),
      direction: (incomeChange >= 0 ? 'up' : 'down') as 'up' | 'down',
      isPositive: incomeChange > 0,
    },
    {
      key: 'expenses' as const,
      change: Math.abs(expensesChange),
      direction: (expensesChange >= 0 ? 'up' : 'down') as 'up' | 'down',
      isPositive: expensesChange < 0,  // lower expenses = good
    },
    {
      key: 'savings' as const,
      change: Math.abs(savingsChange),
      direction: (savingsChange >= 0 ? 'up' : 'down') as 'up' | 'down',
      isPositive: savingsChange > 0,
    },
    {
      key: 'debt' as const,
      change: Math.abs(debtChange),
      direction: (debtChange >= 0 ? 'down' : 'up') as 'up' | 'down',  // debtChange > 0 = debt went down
      isPositive: debtChange > 0,
    },
  ]
    .filter(d => d.change >= 10)
    .sort((a, b) => b.change - a.change)
    .slice(0, 4);

  // ── Tone ───────────────────────────────────────────────────────────────────
  let tone: DeltaTone;
  if (runwayBecameInfinite || ZONE_RANK[zoneCurr] > ZONE_RANK[zonePrev]) {
    tone = 'improved';
  } else if (runwayLostInfinite || ZONE_RANK[zoneCurr] < ZONE_RANK[zonePrev]) {
    tone = 'weakened';
  } else if (runwayChange !== null) {
    if (runwayChange > 3) tone = 'improved';
    else if (runwayChange < -3) tone = 'weakened';
    else tone = 'stable';
  } else {
    // Both infinite — check cash flow as tiebreaker
    const cfChange = cashFlowCurr - cashFlowPrev;
    tone = cfChange > 100 ? 'improved' : cfChange < -100 ? 'weakened' : 'stable';
  }

  const daysSince = Math.max(
    0,
    Math.floor(
      (new Date(curr.createdAt).getTime() - new Date(prev.createdAt).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );

  return {
    runwayPrev,
    runwayCurr,
    runwayChange,
    runwayBecameInfinite,
    runwayLostInfinite,
    zonePrev,
    zoneCurr,
    zoneChanged: zonePrev !== zoneCurr,
    cashFlowPrev,
    cashFlowCurr,
    cashFlowChange: cashFlowCurr - cashFlowPrev,
    drivers: rawDrivers,
    tone,
    daysSince,
    prevCreatedAt: prev.createdAt,
  };
}
