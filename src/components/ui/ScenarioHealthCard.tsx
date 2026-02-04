import type { Snapshot, Scenario, ZoneType } from '../../types';
import {
  applyAdjustments,
  calculateMonthlyCashFlow,
  calculateMonthlyExpenses,
  calculateAvailableFunds,
  calculateRunway,
  determineZone,
} from '../../utils/calculations';
import { formatCurrency, formatMonths, DEFAULT_THRESHOLDS } from '../../constants';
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

// Shield icon for break-even margin
function IconShield({ className }: { className?: string }) {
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
      <path d="M8 14s5-2.5 5-6.5V4L8 2 3 4v3.5C3 11.5 8 14 8 14z" />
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
 * Minimum what-if stress test amount for risk mode: €300/month
 */
const MIN_STRESS_TEST_AMOUNT = 300;

/**
 * Stress test multiplier for SAFE mode: 25% of monthly expenses
 * Rationale: A 25% expense shock is meaningful but not catastrophic,
 * representing scenarios like unexpected repairs, medical costs, etc.
 */
const STRESS_TEST_EXPENSE_MULTIPLIER = 0.25;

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
 * SAFE-mode resilience check item
 * Different structure from risk-mode what-ifs
 */
interface ResilienceCheck {
  label: string;
  description: string;
  type: 'margin' | 'stress';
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
 * Simulate stress scenario: find when comfort buffer breaks
 * with a fixed negative cash flow (shock simulation)
 */
function simulateStressScenario(
  availableFunds: number,
  stressCashFlow: number, // negative value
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
      break; // No need to continue after depletion
    }
  }

  return { monthBelowBuffer, monthDepleted };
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
  comfortBufferAmount: number,
  realisticRunway: number
): TimelineMilestone[] {
  const timeline: TimelineMilestone[] = [];

  // Today - SAFE with runway info
  // Show "Indefinite runway" only when runway is truly infinite (cash flow >= 0)
  // Otherwise show actual runway (e.g., "3.3 years runway")
  const runwayText = realisticRunway === Infinity
    ? 'Indefinite runway'
    : `${formatMonths(realisticRunway)} runway (realistic)`;

  timeline.push({
    label: 'Today',
    description: `SAFE — ${runwayText}`,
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
 * Build resilience checks for SAFE mode
 *
 * Check A - Break-even margin (robustness):
 *   Shows how much cash flow can drop before leaving SAFE zone.
 *   X = roundToNearest(realisticCashFlow, 50)
 *
 * Check B - Stress test (shock simulation):
 *   Shows what happens if cash flow becomes negative by a fixed amount.
 *   Y = roundToNearest(realisticExpenses * 0.25, 50)
 *   Simulates month-by-month to find when comfort buffer breaks.
 */
function buildSafeResilienceChecks(
  realisticCashFlow: number,
  realisticExpenses: number,
  availableFunds: number,
  comfortBufferAmount: number
): ResilienceCheck[] {
  const checks: ResilienceCheck[] = [];

  // Check A: Break-even margin
  // For SAFE scenarios, cash flow is >= 0
  // The margin is how much can be lost before leaving SAFE
  const breakEvenMargin = roundToNearest(Math.max(0, realisticCashFlow), WHATIF_ROUNDING);

  checks.push({
    label: 'Break-even margin',
    description: breakEvenMargin > 0
      ? `You can lose up to ${formatCurrency(breakEvenMargin)}/month before you leave SAFE.`
      : 'You are at break-even. Any income loss will reduce your zone.',
    type: 'margin',
  });

  // Check B: Stress test
  // Y = 25% of monthly expenses, rounded to nearest 50
  const stressAmount = roundToNearest(
    realisticExpenses * STRESS_TEST_EXPENSE_MULTIPLIER,
    WHATIF_ROUNDING
  );

  // Ensure minimum stress test of €100
  const effectiveStress = Math.max(stressAmount, 100);

  // Simulate with negative cash flow of -Y
  const stressCashFlow = -effectiveStress;
  const stressSimulation = simulateStressScenario(
    availableFunds,
    stressCashFlow,
    comfortBufferAmount
  );

  let stressDescription: string;
  if (stressSimulation.monthBelowBuffer !== null) {
    stressDescription = `If cash flow becomes −${formatCurrency(effectiveStress)}/month, comfort buffer breaks in Month ${stressSimulation.monthBelowBuffer}.`;
  } else {
    stressDescription = `If cash flow becomes −${formatCurrency(effectiveStress)}/month, comfort buffer not breached in 5 years.`;
  }

  checks.push({
    label: 'Stress test',
    description: stressDescription,
    type: 'stress',
  });

  return checks;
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
    ? buildSafeTimeline(availableFunds, realisticCashFlow, comfortBufferAmount, realisticRunway)
    : buildRiskTimeline(
        currentZone,
        realisticRunway,
        realisticCashFlow,
        availableFunds,
        comfortBufferAmount
      );

  // Build what-ifs (risk mode) or resilience checks (safe mode)
  const whatIfs = isSafeMode
    ? [] // Safe mode uses resilience checks instead
    : buildRiskWhatIfs(adjusted, scenario.type);

  const resilienceChecks = isSafeMode
    ? buildSafeResilienceChecks(realisticCashFlow, realisticExpenses, availableFunds, comfortBufferAmount)
    : [];

  // Get subtitle based on mode
  const subtitle = isSafeMode
    ? 'Stability and resilience over time (based on your realistic case)'
    : 'How this scenario evolves over time (based on your realistic case)';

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

        {/* SAFE mode: Resilience checks */}
        {isSafeMode && resilienceChecks.length > 0 && (
          <div className="scenario-health__whatifs">
            <div className="scenario-health__whatifs-title">Resilience checks</div>
            {resilienceChecks.map((check, index) => (
              <div key={index} className="scenario-health__resilience-check">
                <div className="scenario-health__resilience-header">
                  {check.type === 'margin' ? (
                    <IconShield className="scenario-health__icon scenario-health__icon--safe" />
                  ) : (
                    <IconWarning className="scenario-health__icon scenario-health__icon--caution" />
                  )}
                  <span className="scenario-health__resilience-label">{check.label}</span>
                </div>
                <p className="scenario-health__resilience-desc">{check.description}</p>
              </div>
            ))}
          </div>
        )}

        {/* RISK mode: What-ifs */}
        {!isSafeMode && whatIfs.length > 0 && (
          <div className="scenario-health__whatifs">
            <div className="scenario-health__whatifs-title">What could improve this</div>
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
