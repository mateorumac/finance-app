import type { Snapshot, Scenario, ZoneType } from '../../types';
import {
  applyAdjustments,
  calculateMonthlyCashFlow,
  calculateMonthlyExpenses,
  calculateAvailableFunds,
  calculateRunway,
  determineZone,
} from '../../utils/calculations';
import { formatCurrency, DEFAULT_THRESHOLDS } from '../../constants';
import { Card, CardHeader, CardContent } from './Card';
import './ScenarioHealthCard.css';

interface ScenarioHealthCardProps {
  snapshot: Snapshot;
  scenario: Scenario;
}

// ============================================
// SVG Icon Components (16px, using color tokens)
// ============================================

function IconCircleFilled({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <circle cx="8" cy="8" r="5" />
    </svg>
  );
}

function IconWarning({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 5.5v3" />
      <path d="M8 11h.01" />
      <path d="M6.86 2.58a1.27 1.27 0 0 1 2.28 0l4.6 9.2A1.27 1.27 0 0 1 12.6 14H3.4a1.27 1.27 0 0 1-1.14-1.82l4.6-9.6Z" />
    </svg>
  );
}

function IconStop({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M10 6L6 10" />
      <path d="M6 6l4 4" />
    </svg>
  );
}

function IconCheck({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

// Zone labels for display
const ZONE_LABEL: Record<ZoneType, string> = {
  safe: 'SAFE',
  caution: 'CAUTION',
  stress: 'STRESS',
  critical: 'CRITICAL',
};

/**
 * Timeline horizon: 60 months (5 years)
 * Rationale: Beyond 5 years, projections become less meaningful
 * for personal financial planning. This provides a reasonable
 * forward-looking window without implying unrealistic precision.
 */
const TIMELINE_HORIZON_MONTHS = 60;

/**
 * Projection milestone: 12 months
 * Used for safe mode to show savings change over 1 year.
 */
const PROJECTION_MONTHS = 12;

/**
 * Comfort buffer: 3 months of expenses
 * This matches the "stress" zone threshold - having less than 3 months
 * of runway is considered the point where comfort becomes concern.
 */
const COMFORT_BUFFER_MONTHS = DEFAULT_THRESHOLDS.stress;

/**
 * Rounding for what-if amounts: nearest €50
 * Rationale: Makes the number feel more actionable and less precise,
 * matching the app's philosophy of clarity over precision.
 */
const WHATIF_ROUNDING = 50;

/**
 * Minimum what-if stress test amount for safe mode: €300/month
 * Rationale: Even if cash flow is very high, we want a meaningful
 * stress test that represents a real-world income loss scenario.
 */
const MIN_STRESS_TEST_AMOUNT = 300;

/**
 * Maximum what-if amount cap: €2000/month
 * Rationale: Prevents unrealistically large what-if amounts that
 * wouldn't be actionable or meaningful.
 */
const MAX_WHATIF_AMOUNT = 2000;

/**
 * Round value to nearest step (e.g., nearest 50)
 */
function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

type MilestoneType = 'today' | 'warning' | 'critical' | 'success' | 'info';

interface TimelineMilestone {
  label: string;
  description: string;
  type: MilestoneType;
  zone?: ZoneType;
}

interface WhatIfResult {
  condition: string;
  zone: ZoneType;
  label: string;
  runway?: number;
}

/**
 * Simulate savings over time and find key metrics
 * Returns: lowestSavings, monthBelowBuffer (if any), savingsAt12Months
 */
function simulateSavingsOverTime(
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

/**
 * Calculate month when savings fall below comfort buffer
 * Uses realistic case monthly cash flow
 */
function calculateMonthBelowBuffer(
  availableFunds: number,
  realisticCashFlow: number,
  comfortBufferAmount: number
): number | null {
  // If cash flow is positive or zero, never goes below buffer
  if (realisticCashFlow >= 0) return null;

  // If already below buffer, return 0
  if (availableFunds < comfortBufferAmount) return 0;

  const monthlyBurn = Math.abs(realisticCashFlow);
  const monthsUntilBuffer = (availableFunds - comfortBufferAmount) / monthlyBurn;

  if (monthsUntilBuffer > TIMELINE_HORIZON_MONTHS) return null;
  return Math.floor(monthsUntilBuffer);
}

/**
 * Calculate month when savings are depleted (reach 0)
 */
function calculateMonthDepleted(
  availableFunds: number,
  realisticCashFlow: number
): number | null {
  // If cash flow is positive or zero, never depletes
  if (realisticCashFlow >= 0) return null;

  // If already depleted, return 0
  if (availableFunds <= 0) return 0;

  const monthlyBurn = Math.abs(realisticCashFlow);
  const monthsUntilDepleted = availableFunds / monthlyBurn;

  if (monthsUntilDepleted > TIMELINE_HORIZON_MONTHS) return null;
  return Math.floor(monthsUntilDepleted);
}

/**
 * Calculate what-if stress test amount for safe mode
 * Rule: max(MIN_STRESS_TEST_AMOUNT, roundToNearest(cashFlow * 2, 50))
 * Capped at MAX_WHATIF_AMOUNT
 */
function calculateStressTestAmount(realisticCashFlow: number): number {
  if (realisticCashFlow <= 0) return MIN_STRESS_TEST_AMOUNT;

  const amount = Math.max(
    MIN_STRESS_TEST_AMOUNT,
    roundToNearest(realisticCashFlow * 2, WHATIF_ROUNDING)
  );

  return Math.min(amount, MAX_WHATIF_AMOUNT);
}

/**
 * Calculate what-if scenario for additional side income (risk mode)
 */
function calculateSideIncomeWhatIf(
  adjusted: Snapshot,
  additionalIncome: number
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

  // Only show if it improves the situation
  if (newZone === currentZone) return null;

  return {
    condition: `If side income reaches ${formatCurrency(additionalIncome)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
  };
}

/**
 * Calculate what-if scenario for expense reduction (risk mode)
 */
function calculateExpenseReductionWhatIf(
  adjusted: Snapshot
): WhatIfResult | null {
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');

  // Only relevant if cash flow is negative
  if (realisticCashFlow >= 0) return null;

  const reductionNeeded = Math.abs(realisticCashFlow);
  const roundedReduction = Math.ceil(reductionNeeded / WHATIF_ROUNDING) * WHATIF_ROUNDING;

  // Don't show if reduction is unrealistically large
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
    condition: `If expenses drop ${formatCurrency(roundedReduction)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
  };
}

/**
 * Calculate what-if scenario for income drop (safe mode resilience check)
 */
function calculateIncomeDropWhatIf(
  adjusted: Snapshot,
  incomeDrop: number
): WhatIfResult | null {
  // Reduce primary income (main income source)
  const withReducedIncome: Snapshot = {
    ...adjusted,
    primaryIncome: {
      min: Math.max(0, adjusted.primaryIncome.min - incomeDrop),
      max: Math.max(0, adjusted.primaryIncome.max - incomeDrop),
    },
  };

  const newRunway = calculateRunway(withReducedIncome, 'realistic');
  const newZone = determineZone(newRunway);

  return {
    condition: `If income drops ${formatCurrency(incomeDrop)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
  };
}

/**
 * Calculate what-if scenario for expense increase (safe mode resilience check)
 */
function calculateExpenseIncreaseWhatIf(
  adjusted: Snapshot,
  expenseIncrease: number
): WhatIfResult | null {
  const withIncreasedExpenses: Snapshot = {
    ...adjusted,
    variableCosts: {
      min: adjusted.variableCosts.min + expenseIncrease,
      max: adjusted.variableCosts.max + expenseIncrease,
    },
  };

  const newRunway = calculateRunway(withIncreasedExpenses, 'realistic');
  const newZone = determineZone(newRunway);

  return {
    condition: `If expenses rise ${formatCurrency(expenseIncrease)}/month`,
    zone: newZone,
    label: ZONE_LABEL[newZone],
    runway: newRunway === Infinity ? undefined : Math.round(newRunway),
  };
}

// Render the appropriate icon for a milestone type
function MilestoneIcon({ type, zone }: { type: MilestoneType; zone?: ZoneType }) {
  if (type === 'today' && zone) {
    return <IconCircleFilled className={`scenario-health__icon scenario-health__icon--${zone}`} />;
  }
  if (type === 'warning') {
    return <IconWarning className="scenario-health__icon scenario-health__icon--warning" />;
  }
  if (type === 'critical') {
    return <IconStop className="scenario-health__icon scenario-health__icon--critical" />;
  }
  if (type === 'success') {
    return <IconCheck className="scenario-health__icon scenario-health__icon--success" />;
  }
  if (type === 'info') {
    return <IconCircleFilled className="scenario-health__icon scenario-health__icon--info" />;
  }
  return <IconCircleFilled className="scenario-health__icon" />;
}

// Render zone icon for what-if results
function ZoneIcon({ zone }: { zone: ZoneType }) {
  return <IconCircleFilled className={`scenario-health__icon scenario-health__icon--${zone}`} />;
}

/**
 * Build timeline for RISK mode (caution/stress/critical zones)
 * Shows: Today status, below comfort buffer milestone, savings depleted milestone
 */
function buildRiskTimeline(
  currentZone: ZoneType,
  realisticRunway: number,
  realisticCashFlow: number,
  availableFunds: number,
  comfortBufferAmount: number
): TimelineMilestone[] {
  const timeline: TimelineMilestone[] = [];

  // Today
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

  // Below comfort buffer milestone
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

  // Savings depleted milestone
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

/**
 * Build timeline for SAFE mode
 * Shows: Today status, 12-month projection, lowest point + buffer status
 */
function buildSafeTimeline(
  availableFunds: number,
  realisticCashFlow: number,
  comfortBufferAmount: number
): TimelineMilestone[] {
  const timeline: TimelineMilestone[] = [];

  // Today - SAFE with indefinite runway
  timeline.push({
    label: 'Today',
    description: 'SAFE — Indefinite runway',
    type: 'today',
    zone: 'safe',
  });

  // Simulate savings over time
  const simulation = simulateSavingsOverTime(
    availableFunds,
    realisticCashFlow,
    comfortBufferAmount
  );

  // 12-month projection
  const savingsDelta = simulation.savingsAt12Months - availableFunds;
  const deltaSign = savingsDelta >= 0 ? '+' : '';
  timeline.push({
    label: 'In 12 months',
    description: `${deltaSign}${formatCurrency(savingsDelta)} savings (realistic)`,
    type: 'info',
  });

  // Lowest point - check if ever below comfort buffer
  if (simulation.monthBelowBuffer !== null) {
    // Will drop below buffer at some point
    timeline.push({
      label: `Month ${simulation.monthBelowBuffer}`,
      description: 'Below comfort buffer',
      type: 'warning',
    });
  } else {
    // Never drops below buffer
    timeline.push({
      label: 'Comfort buffer',
      description: 'Never breached in 5 years',
      type: 'success',
    });
  }

  return timeline;
}

/**
 * Build what-ifs for RISK mode
 * Shows improvement scenarios: side income, expense reduction
 */
function buildRiskWhatIfs(
  adjusted: Snapshot,
  scenarioType: string
): WhatIfResult[] {
  const whatIfs: WhatIfResult[] = [];
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');

  // Side income what-if (only for relevant scenario types)
  const sideIncomeRelevantTypes = ['quit', 'quit-side', 'reduce', 'custom'];
  if (sideIncomeRelevantTypes.includes(scenarioType)) {
    // Calculate amount needed to improve: break-even gap rounded to nearest 50
    const breakEvenGap = Math.abs(Math.min(0, realisticCashFlow));
    const sideIncomeAmount = Math.max(
      MIN_STRESS_TEST_AMOUNT,
      roundToNearest(breakEvenGap, WHATIF_ROUNDING)
    );

    const sideIncomeWhatIf = calculateSideIncomeWhatIf(adjusted, sideIncomeAmount);
    if (sideIncomeWhatIf) {
      whatIfs.push(sideIncomeWhatIf);
    }
  }

  // Expense reduction what-if
  const expenseWhatIf = calculateExpenseReductionWhatIf(adjusted);
  if (expenseWhatIf) {
    whatIfs.push(expenseWhatIf);
  }

  return whatIfs;
}

/**
 * Build what-ifs for SAFE mode (resilience checks)
 * Shows stress test scenarios: income drop, expense rise
 */
function buildSafeWhatIfs(adjusted: Snapshot): WhatIfResult[] {
  const whatIfs: WhatIfResult[] = [];
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
  const stressTestAmount = calculateStressTestAmount(realisticCashFlow);

  // Income drop what-if
  const incomeDropWhatIf = calculateIncomeDropWhatIf(adjusted, stressTestAmount);
  if (incomeDropWhatIf) {
    whatIfs.push(incomeDropWhatIf);
  }

  // Expense rise what-if
  const expenseRiseWhatIf = calculateExpenseIncreaseWhatIf(adjusted, stressTestAmount);
  if (expenseRiseWhatIf) {
    whatIfs.push(expenseRiseWhatIf);
  }

  return whatIfs;
}

/**
 * Get appropriate what-if section title based on mode and count
 * - 1 item: "Sensitivity"
 * - 2+ items safe mode: "Resilience checks"
 * - 2+ items risk mode: "What could improve this"
 */
function getWhatIfTitle(isSafeMode: boolean, count: number): string {
  if (count === 1) return 'Sensitivity';
  return isSafeMode ? 'Resilience checks' : 'What could improve this';
}

export function ScenarioHealthCard({ snapshot, scenario }: ScenarioHealthCardProps) {
  // Apply scenario adjustments
  const adjusted = applyAdjustments(snapshot, scenario);

  // Calculate key values
  const availableFunds = calculateAvailableFunds(adjusted);
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
  const realisticExpenses = calculateMonthlyExpenses(adjusted, 'realistic');
  const realisticRunway = calculateRunway(adjusted, 'realistic');
  const currentZone = determineZone(realisticRunway);

  // Comfort buffer in currency (3 months of expenses)
  const comfortBufferAmount = realisticExpenses * COMFORT_BUFFER_MONTHS;

  // Determine mode: safe vs risk
  const isSafeMode = currentZone === 'safe';

  // Build timeline based on mode
  const timeline = isSafeMode
    ? buildSafeTimeline(availableFunds, realisticCashFlow, comfortBufferAmount)
    : buildRiskTimeline(
        currentZone,
        realisticRunway,
        realisticCashFlow,
        availableFunds,
        comfortBufferAmount
      );

  // Build what-ifs based on mode
  const whatIfs = isSafeMode
    ? buildSafeWhatIfs(adjusted)
    : buildRiskWhatIfs(adjusted, scenario.type);

  // Get subtitle based on mode
  const subtitle = isSafeMode
    ? 'Stability and resilience over time (based on your realistic case)'
    : 'How this scenario evolves over time (based on your realistic case)';

  // Get what-if section title
  const whatIfTitle = getWhatIfTitle(isSafeMode, whatIfs.length);

  return (
    <Card className="scenario-health">
      <CardHeader
        title="Scenario Health"
        subtitle={subtitle}
      />
      <CardContent>
        {/* Timeline */}
        <div className="scenario-health__timeline">
          {timeline.map((milestone, index) => (
            <div
              key={index}
              className={`scenario-health__milestone ${
                index === 0 ? 'scenario-health__milestone--first' : ''
              } ${
                index === timeline.length - 1 ? 'scenario-health__milestone--last' : ''
              }`}
            >
              <div className="scenario-health__milestone-marker">
                <div className="scenario-health__milestone-icon">
                  <MilestoneIcon type={milestone.type} zone={milestone.zone} />
                </div>
              </div>
              <div className="scenario-health__milestone-content">
                <span className="scenario-health__milestone-label">
                  {milestone.label}
                </span>
                <span className="scenario-health__milestone-desc">
                  {milestone.description}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* What-ifs / Resilience checks */}
        {whatIfs.length > 0 && (
          <div className="scenario-health__whatifs">
            <div className="scenario-health__whatifs-title">{whatIfTitle}</div>
            {whatIfs.map((whatIf, index) => (
              <div key={index} className="scenario-health__whatif">
                <span className="scenario-health__whatif-condition">
                  {whatIf.condition}:
                </span>
                <span className={`scenario-health__whatif-result scenario-health__whatif-result--${whatIf.zone}`}>
                  <ZoneIcon zone={whatIf.zone} />
                  {whatIf.label}
                  {whatIf.runway !== undefined && (
                    <span className="scenario-health__whatif-runway">
                      ({whatIf.runway}mo)
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Comfort buffer reference (subtle) */}
        <div className="scenario-health__buffer-note">
          Comfort buffer: {formatCurrency(comfortBufferAmount)} ({COMFORT_BUFFER_MONTHS} months of expenses)
        </div>
      </CardContent>
    </Card>
  );
}
