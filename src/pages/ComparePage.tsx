import { useState, useMemo, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
import { Card, CardContent, CardHeader } from "../components/ui";
import {
  calculateScenarioResults,
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyCashFlow,
} from "../utils/calculations";
import { formatCurrency, formatMonths, ZONE_COLORS } from "../constants";
import type { Scenario, CalculationResults, ZoneType } from "../types";
import "./ComparePage.css";

function ArrowLeftIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** Timeline horizon for lowest savings simulation */
const TIMELINE_HORIZON_MONTHS = 60;

/* ============================================
   Timeline simulation — richer than before
   ============================================ */

interface TimelineData {
  lowestSavings: number;
  /** Month when savings start declining (first negative delta). null = never declines */
  monthDeclineStarts: number | null;
  /** Month when lowest savings point occurs */
  monthOfLowest: number;
  /** Month when savings hit 0. null = never depleted within horizon */
  monthDepleted: number | null;
  /** First month after lowest point where savings trend turns positive. null = never recovers */
  monthRecoveryBegins: number | null;
}

/**
 * Simulate savings month-by-month.
 * Same linear projection as ScenarioHealthCard's simulateSavingsOverTime.
 */
function simulateTimeline(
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

  // With constant negative cash flow, savings never recover
  return {
    lowestSavings: Math.max(0, lowest),
    monthDeclineStarts: 1,
    monthOfLowest,
    monthDepleted,
    monthRecoveryBegins: null,
  };
}

/* ============================================
   Impact Level + Risk Symmetry (PART 1 & 2)
   ============================================ */

type ImpactLevel = "minor" | "moderate" | "structural";

function getImpactLevel(
  resultsA: CalculationResults,
  resultsB: CalculationResults,
): ImpactLevel {
  const runA = resultsA.runway.realistic;
  const runB = resultsB.runway.realistic;
  const cashA = resultsA.monthlyCashFlow.realistic;
  const cashB = resultsB.monthlyCashFlow.realistic;

  // Runway difference (finite values)
  const runwayDiff =
    runA === Infinity && runB === Infinity
      ? 0
      : runA === Infinity || runB === Infinity
        ? Infinity
        : Math.abs(runB - runA);

  // Cash flow % delta relative to A (baseline)
  const cashFlowPctDelta =
    cashA === 0
      ? cashB === 0
        ? 0
        : 100
      : Math.abs(((cashB - cashA) / Math.abs(cashA)) * 100);

  // Structural: >6 months OR >25%
  if (runwayDiff > 6 || cashFlowPctDelta > 25) return "structural";
  // Moderate: 2-6 months OR 10-25%
  if (runwayDiff >= 2 || cashFlowPctDelta >= 10) return "moderate";
  // Minor: <2 months AND <10%
  return "minor";
}

function getImpactLabel(level: ImpactLevel): string {
  switch (level) {
    case "minor":
      return "Minor Change";
    case "moderate":
      return "Moderate Shift";
    case "structural":
      return "Structural Difference";
  }
}

function getImpactExplanation(
  level: ImpactLevel,
  resultsA?: CalculationResults,
  resultsB?: CalculationResults,
  recoveryMonths?: number | null,
): string {
  switch (level) {
    case "minor":
      return "Small adjustments with minimal effect on your financial position.";
    case "moderate":
      return "Noticeable changes that shift your financial trajectory.";
    case "structural": {
      if (resultsA && resultsB) {
        const cashA = resultsA.monthlyCashFlow.realistic;
        const cashB = resultsB.monthlyCashFlow.realistic;
        const runA = resultsA.runway.realistic;
        const runB = resultsB.runway.realistic;

        // Priority 1: cash flow turns negative
        if (cashA >= 0 && cashB < 0) {
          return "Cash flow turns negative: savings will decline every month.";
        }
        // Priority 2: loses indefinite buffer
        if (runA === Infinity && runB !== Infinity) {
          return `Runway shifts from indefinite to ${Math.round(runB)} months.`;
        }
        // Priority 3: recovery takes over 12 months
        if (recoveryMonths != null && recoveryMonths > 12) {
          return `Recovery takes over a year (~${recoveryMonths} months) to rebuild savings.`;
        }
      }
      return "Significant shift that fundamentally changes your financial outlook.";
    }
  }
}

function isRiskSymmetric(
  resultsA: CalculationResults,
  resultsB: CalculationResults,
  lowestA: number,
  lowestB: number,
): boolean {
  return (
    resultsA.runway.realistic === Infinity &&
    resultsB.runway.realistic === Infinity &&
    resultsA.zone === resultsB.zone &&
    lowestA === lowestB
  );
}

/* ============================================
   Summary & insight builders
   ============================================ */

function buildSummary(
  resultsA: CalculationResults,
  resultsB: CalculationResults,
  recoveryMonths: number | null,
): string {
  const cashFlowA = resultsA.monthlyCashFlow.realistic;
  const cashFlowB = resultsB.monthlyCashFlow.realistic;
  const runwayA = resultsA.runway.realistic;
  const runwayB = resultsB.runway.realistic;

  const cashDiff = Math.abs(cashFlowB - cashFlowA);

  // Priority 1: recovery exceeds runway — biggest risk
  if (
    recoveryMonths != null &&
    recoveryMonths > 0 &&
    runwayB !== Infinity &&
    recoveryMonths > runwayB
  ) {
    return `You have ${Math.round(runwayB)} months of runway, but rebuilding takes roughly ${Math.round(recoveryMonths / runwayB)} times longer.`;
  }

  // Priority 2: infinite → finite trade
  if (runwayA === Infinity && runwayB !== Infinity) {
    return `This decision moves you from indefinite safety to a ${Math.round(runwayB)}-month runway.`;
  }

  // Both infinite
  if (runwayA === Infinity && runwayB === Infinity) {
    if (cashDiff === 0)
      return "Both scenarios have identical cash flow and indefinite runway.";
    const better = cashFlowB > cashFlowA;
    return `Both runways stay indefinite. Cash flow ${better ? "improves" : "drops"} by ${formatCurrency(cashDiff)}/month.`;
  }

  // Finite → infinite gain
  if (runwayB === Infinity && runwayA !== Infinity) {
    return `This decision gains indefinite runway with ${formatCurrency(cashDiff)}/month more stability.`;
  }

  // Both finite — tradeoff style without %
  const runwayDiff = runwayB - runwayA;
  const absDiff = Math.abs(runwayDiff);

  if (runwayDiff < 0) {
    return `You gain ${formatCurrency(cashDiff)}/month in cash flow, but lose ${Math.round(absDiff)} months of runway.`;
  }
  if (runwayDiff > 0) {
    return `This decision adds ${Math.round(absDiff)} months of runway with a ${formatCurrency(cashDiff)}/month shift in cash flow.`;
  }
  if (cashDiff === 0) return "Both scenarios have identical projections.";
  return `Cash flow shifts by ${formatCurrency(cashDiff)}/month with no change to your ${Math.round(runwayA)}-month runway.`;
}

/* ============================================
   Main component
   ============================================ */

export function ComparePage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { scenarios, activeSnapshotId, getSnapshot } = useAppData();

  const availableScenarios = useMemo(
    () =>
      activeSnapshotId
        ? scenarios.filter((s) => s.snapshotId === activeSnapshotId)
        : [],
    [scenarios, activeSnapshotId],
  );

  const defaultLeftId = useMemo(() => {
    const stay = availableScenarios.find((s) => s.type === "stay");
    return stay?.id ?? availableScenarios[0]?.id ?? "";
  }, [availableScenarios]);

  const defaultRightId = scenarioId ?? "";

  const [leftId, setLeftId] = useState<string>(defaultLeftId);
  const [rightId, setRightId] = useState<string>(
    defaultRightId && defaultRightId !== defaultLeftId ? defaultRightId : "",
  );

  const leftScenario = availableScenarios.find((s) => s.id === leftId);
  const rightScenario = availableScenarios.find((s) => s.id === rightId);
  const snapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : undefined;

  const leftResults = useMemo(() => {
    if (!snapshot || !leftScenario) return null;
    return calculateScenarioResults(snapshot, leftScenario);
  }, [snapshot, leftScenario]);

  const rightResults = useMemo(() => {
    if (!snapshot || !rightScenario) return null;
    return calculateScenarioResults(snapshot, rightScenario);
  }, [snapshot, rightScenario]);

  const leftTimeline = useMemo(() => {
    if (!snapshot || !leftScenario) return null;
    const adjusted = applyAdjustments(snapshot, leftScenario);
    const funds = calculateAvailableFunds(adjusted);
    const cashFlow = calculateMonthlyCashFlow(adjusted, "realistic");
    return simulateTimeline(funds, cashFlow);
  }, [snapshot, leftScenario]);

  const rightTimeline = useMemo(() => {
    if (!snapshot || !rightScenario) return null;
    const adjusted = applyAdjustments(snapshot, rightScenario);
    const funds = calculateAvailableFunds(adjusted);
    const cashFlow = calculateMonthlyCashFlow(adjusted, "realistic");
    return simulateTimeline(funds, cashFlow);
  }, [snapshot, rightScenario]);

  const summary = useMemo(() => {
    if (!leftResults || !rightResults) return null;
    const cashA = leftResults.monthlyCashFlow.realistic;
    const recMonths =
      leftTimeline && rightTimeline && cashA > 0
        ? Math.round(
            (leftTimeline.lowestSavings - rightTimeline.lowestSavings) / cashA,
          )
        : null;
    return buildSummary(leftResults, rightResults, recMonths);
  }, [leftResults, rightResults, leftTimeline, rightTimeline]);

  const impactLevel = useMemo(() => {
    if (!leftResults || !rightResults) return null;
    return getImpactLevel(leftResults, rightResults);
  }, [leftResults, rightResults]);

  const symmetric = useMemo(() => {
    if (!leftResults || !rightResults || !leftTimeline || !rightTimeline)
      return false;
    return isRiskSymmetric(
      leftResults,
      rightResults,
      leftTimeline.lowestSavings,
      rightTimeline.lowestSavings,
    );
  }, [leftResults, rightResults, leftTimeline, rightTimeline]);

  const leftOptions = availableScenarios.filter((s) => s.id !== rightId);
  const rightOptions = availableScenarios.filter((s) => s.id !== leftId);

  const bothReady =
    leftResults &&
    rightResults &&
    leftScenario &&
    rightScenario &&
    leftTimeline &&
    rightTimeline;

  if (!snapshot || availableScenarios.length < 2) {
    return (
      <div className="compare-page">
        <div className="page-content">
          <div className="compare-page__empty">
            <h2>Not enough scenarios</h2>
            <p>
              You need at least two scenarios to compare. Create more scenarios
              first.
            </p>
            <button
              className="back-button"
              onClick={() => navigate("/scenarios")}
            >
              <ArrowLeftIcon />
              <span>Back to Scenarios</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="compare-page">
      <div className="page-content">
        {/* Header */}
        <div className="compare-page__header">
          <button
            className="back-button back-button--icon"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeftIcon />
          </button>
          <div className="compare-page__header-text">
            <h1>Compare Scenarios</h1>
            <p>Side by side, so you can see the difference</p>
          </div>
        </div>

        {/* Selectors */}
        <div className="compare-page__selectors">
          <ScenarioSelect
            label="Scenario A"
            value={leftId}
            options={leftOptions}
            onChange={setLeftId}
          />
          <ScenarioSelect
            label="Scenario B"
            value={rightId}
            options={rightOptions}
            onChange={setRightId}
          />
        </div>

        {bothReady ? (
          <>
            {/* Comparison columns */}
            <div className="compare-page__columns">
              <CompareColumn
                scenario={leftScenario}
                results={leftResults}
                lowestSavings={leftTimeline.lowestSavings}
              />
              <CompareColumn
                scenario={rightScenario}
                results={rightResults}
                lowestSavings={rightTimeline.lowestSavings}
              />
            </div>

            {/* Delta indicators */}
            <DeltaIndicators
              leftResults={leftResults}
              rightResults={rightResults}
              leftLowest={leftTimeline.lowestSavings}
              rightLowest={rightTimeline.lowestSavings}
            />

            {/* Risk Over Time */}
            <Card className="compare-page__risk-section">
              <CardHeader
                title="Risk Over Time"
                subtitle="How each scenario evolves over 5 years"
              />
              <CardContent>
                <BreakEvenTable
                  leftName={leftScenario.name}
                  rightName={rightScenario.name}
                  leftTimeline={leftTimeline}
                  rightTimeline={rightTimeline}
                />

                <TimelineLegend />

                <div className="compare-timelines">
                  <MiniTimeline
                    label={leftScenario.name}
                    zone={leftResults.zone}
                    timeline={leftTimeline}
                    isBaseline
                  />
                  <MiniTimeline
                    label={rightScenario.name}
                    zone={rightResults.zone}
                    timeline={rightTimeline}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Impact Level + Risk Symmetry */}
            {impactLevel && (
              <div className="compare-impact">
                <div
                  className={`compare-impact__badge compare-impact__badge--${impactLevel}`}
                >
                  {getImpactLabel(impactLevel)}
                </div>
                <p className="compare-impact__explanation">
                  {symmetric
                    ? "Financial structure remains unchanged. This is an optimization decision."
                    : getImpactExplanation(
                        impactLevel,
                        leftResults,
                        rightResults,
                        leftTimeline &&
                          rightTimeline &&
                          leftResults.monthlyCashFlow.realistic > 0
                          ? Math.round(
                              (leftTimeline.lowestSavings -
                                rightTimeline.lowestSavings) /
                                leftResults.monthlyCashFlow.realistic,
                            )
                          : null,
                      )}
                </p>
              </div>
            )}

            {/* Summary */}
            {summary && (
              <Card className="compare-page__summary">
                <CardContent>
                  <p className="compare-page__summary-text">{summary}</p>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <div className="compare-page__prompt">
            <p>Select two different scenarios above to compare them.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================
   Scenario Selector (custom dropdown)
   ============================================ */

function ScenarioSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Scenario[];
  onChange: (id: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const selectedName = options.find((s) => s.id === value)?.name;

  return (
    <div className="compare-select" ref={wrapperRef}>
      <span className="compare-select__label">{label}</span>
      <button
        type="button"
        className={`compare-select__trigger ${isOpen ? "compare-select__trigger--open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span
          className={`compare-select__text ${!selectedName ? "compare-select__text--placeholder" : ""}`}
        >
          {selectedName ?? "Choose scenario…"}
        </span>
        <ChevronDownIcon />
      </button>
      {isOpen && (
        <div className="compare-select__dropdown" role="listbox">
          {options.map((s) => (
            <button
              key={s.id}
              type="button"
              role="option"
              aria-selected={s.id === value}
              className={`compare-select__option ${s.id === value ? "compare-select__option--selected" : ""}`}
              onClick={() => {
                onChange(s.id);
                setIsOpen(false);
              }}
            >
              {s.name}
              {s.id === value && (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================
   Compare Column (unchanged from Part 1)
   ============================================ */

function CompareColumn({
  scenario,
  results,
  lowestSavings,
}: {
  scenario: Scenario;
  results: CalculationResults;
  lowestSavings: number;
}) {
  const zoneColors = ZONE_COLORS[results.zone];
  const cashFlow = results.monthlyCashFlow.realistic;
  const runway = results.runway.realistic;

  return (
    <div className="compare-col">
      <div className="compare-col__name">{scenario.name}</div>

      <div
        className="compare-col__zone"
        style={
          {
            "--zone-bg": zoneColors.bg,
            "--zone-text": zoneColors.text,
            "--zone-border": zoneColors.border,
          } as React.CSSProperties
        }
      >
        {results.zone.toUpperCase()}
      </div>

      <div className="compare-col__metrics">
        <div className="compare-col__metric">
          <span className="compare-col__metric-label">Runway</span>
          <span className="compare-col__metric-value">
            {formatMonths(runway)}
          </span>
        </div>
        <div className="compare-col__metric">
          <span className="compare-col__metric-label">Monthly Cash Flow</span>
          <span
            className={`compare-col__metric-value ${
              cashFlow >= 0 ? "positive" : "negative"
            }`}
          >
            {cashFlow >= 0 ? "+" : ""}
            {formatCurrency(cashFlow)}
          </span>
        </div>
        <div className="compare-col__metric">
          <span className="compare-col__metric-label">
            Lowest Savings Point
          </span>
          <span className="compare-col__metric-value">
            {formatCurrency(lowestSavings)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================
   Delta Indicators
   ============================================ */

function DeltaIndicators({
  leftResults,
  rightResults,
  leftLowest,
  rightLowest,
}: {
  leftResults: CalculationResults;
  rightResults: CalculationResults;
  leftLowest: number;
  rightLowest: number;
}) {
  const runwayA = leftResults.runway.realistic;
  const runwayB = rightResults.runway.realistic;
  const cashA = leftResults.monthlyCashFlow.realistic;
  const cashB = rightResults.monthlyCashFlow.realistic;
  const cashDiff = cashB - cashA;

  // A) Runway Difference
  const bothInfinite = runwayA === Infinity && runwayB === Infinity;

  let runwayDiffValue = "";
  let runwayDiffSubtext: string | undefined;
  let runwayDiffDirection: "positive" | "negative" | "neutral" = "neutral";

  if (!bothInfinite) {
    if (runwayA !== Infinity && runwayB !== Infinity) {
      const diff = runwayB - runwayA;
      const rounded = Math.round(Math.abs(diff));
      if (diff === 0) {
        runwayDiffValue = "No change";
      } else if (diff > 0) {
        runwayDiffValue = `${rounded} months longer`;
        runwayDiffDirection = "positive";
      } else {
        runwayDiffValue = `${rounded} months shorter`;
        runwayDiffDirection = "negative";
      }
    } else if (runwayA === Infinity) {
      runwayDiffValue = `→ ${Math.round(runwayB)} months`;
      runwayDiffSubtext = "Safety becomes time-limited";
      runwayDiffDirection = "negative";
    } else {
      runwayDiffValue = "Gains indefinite buffer";
      runwayDiffSubtext = "Runway becomes indefinite";
      runwayDiffDirection = "positive";
    }
  }

  // B) Recovery to Baseline
  const baselineSurplus = cashA;
  const recoveryGap = leftLowest - rightLowest;

  let recoveryValue: string;
  let recoverySubtext: string;
  let recoveryDirection: "positive" | "negative" | "neutral" = "neutral";
  let recoveryWarning: string | undefined;

  if (baselineSurplus <= 0) {
    recoveryValue = "Not recoverable";
    recoverySubtext = "Baseline cash flow is not positive";
    recoveryDirection = "negative";
  } else if (recoveryGap <= 0) {
    recoveryValue = "No recovery";
    recoverySubtext = "Scenario doesn't dip below baseline";
    recoveryDirection = "positive";
  } else {
    const recoveryMonths = Math.round(recoveryGap / baselineSurplus);
    recoveryValue = `~${recoveryMonths} months`;
    recoverySubtext = "Time to rebuild baseline buffer";
    recoveryDirection = recoveryMonths > 6 ? "negative" : "neutral";

    if (runwayB !== Infinity && recoveryMonths > runwayB) {
      recoveryWarning = `Exceeds ${Math.round(runwayB)}-month runway`;
    }
  }

  // Cash Flow delta — absolute difference, no percentages
  let cashFlowValue: string;
  let cashFlowSubtext: string | undefined;
  let cashFlowDirection: "positive" | "negative" | "neutral" = "neutral";

  if (cashDiff === 0) {
    cashFlowValue = "No change";
  } else {
    const absCashDiff = Math.abs(cashDiff);
    if (cashDiff < 0) {
      cashFlowValue = `${formatCurrency(absCashDiff)} less`;
      cashFlowSubtext = `Monthly stability drops by ${formatCurrency(absCashDiff)}`;
      cashFlowDirection = "negative";
    } else {
      cashFlowValue = `${formatCurrency(absCashDiff)} more`;
      cashFlowSubtext = `Monthly stability improves by ${formatCurrency(absCashDiff)}`;
      cashFlowDirection = "positive";
    }
  }

  return (
    <div
      className={`compare-deltas${bothInfinite ? " compare-deltas--two" : ""}`}
    >
      {!bothInfinite && (
        <DeltaBadge
          label="Runway Difference"
          value={runwayDiffValue}
          direction={runwayDiffDirection}
          annotation={runwayDiffSubtext}
        />
      )}
      <DeltaBadge
        label="Cash Flow"
        value={cashFlowValue}
        direction={cashFlowDirection}
        annotation={cashFlowSubtext}
      />
      <DeltaBadge
        label="Recovery to Baseline"
        value={recoveryValue}
        direction={recoveryDirection}
        annotation={recoverySubtext}
        warning={recoveryWarning}
      />
    </div>
  );
}

function DeltaBadge({
  label,
  value,
  direction,
  annotation,
  warning,
}: {
  label: string;
  value: string;
  direction: "positive" | "negative" | "neutral";
  annotation?: string;
  warning?: string;
}) {
  return (
    <div className={`compare-delta compare-delta--${direction}`}>
      <span className="compare-delta__label">{label}</span>
      <span className="compare-delta__value">{value}</span>
      {annotation && (
        <span className="compare-delta__annotation">{annotation}</span>
      )}
      {warning && (
        <span className="compare-delta__annotation compare-delta__annotation--warning">
          {warning}
        </span>
      )}
    </div>
  );
}

/* ============================================
   Break-even Timeline Table
   ============================================ */

function BreakEvenTable({
  leftName,
  rightName,
  leftTimeline,
  rightTimeline,
}: {
  leftName: string;
  rightName: string;
  leftTimeline: TimelineData;
  rightTimeline: TimelineData;
}) {
  function monthLabel(month: number | null): string {
    if (month === null) return "Never";
    if (month === 0) return "Now";
    return `Month ${month}`;
  }

  function recoveryLabel(timeline: TimelineData): string {
    // Never declined → no recovery needed
    if (timeline.monthDeclineStarts === null) return "Never";
    // Recovers at a specific month
    if (timeline.monthRecoveryBegins !== null)
      return `Month ${timeline.monthRecoveryBegins}`;
    // Declined but never recovers within projection
    return "No recovery in projection";
  }

  const rows: { label: string; left: string; right: string }[] = [
    {
      label: "Savings start declining",
      left: monthLabel(leftTimeline.monthDeclineStarts),
      right: monthLabel(rightTimeline.monthDeclineStarts),
    },
    {
      label: "Lowest savings point",
      left:
        leftTimeline.monthOfLowest === 0
          ? "Now"
          : `Month ${leftTimeline.monthOfLowest}`,
      right:
        rightTimeline.monthOfLowest === 0
          ? "Now"
          : `Month ${rightTimeline.monthOfLowest}`,
    },
    {
      label: "Recovery begins",
      left: recoveryLabel(leftTimeline),
      right: recoveryLabel(rightTimeline),
    },
  ];

  return (
    <div className="compare-breakeven">
      {/* Header row (hidden on small screens via CSS) */}
      <div className="compare-breakeven__row compare-breakeven__row--header">
        <span className="compare-breakeven__cell compare-breakeven__cell--label" />
        <span className="compare-breakeven__cell compare-breakeven__cell--name">
          {leftName}
        </span>
        <span className="compare-breakeven__cell compare-breakeven__cell--name">
          {rightName}
        </span>
      </div>
      {rows.map((row) => (
        <div key={row.label} className="compare-breakeven__row">
          <span className="compare-breakeven__cell compare-breakeven__cell--label">
            {row.label}
          </span>
          <span className="compare-breakeven__cell">
            <span className="compare-breakeven__cell-name">{leftName}:</span>{" "}
            {row.left}
          </span>
          <span className="compare-breakeven__cell">
            <span className="compare-breakeven__cell-name">{rightName}:</span>{" "}
            {row.right}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ============================================
   Mini Timeline — icons, legend, phases
   ============================================ */

/** Small inline SVG marker icons */
function DeclineIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <circle cx="5" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
    </svg>
  );
}

function LowestIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <path d="M5 1.5 L8 5 L5 8.5 L2 5 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

function RecoveryIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <path d="M3 7 L5 3 L7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Compact inline legend row */
function TimelineLegend() {
  return (
    <div className="compare-tl-legend">
      <span className="compare-tl-legend__item" style={{ color: "var(--color-text-secondary)" }}>
        <DeclineIcon size={8} /> Decline
      </span>
      <span className="compare-tl-legend__item" style={{ color: "var(--color-stress)" }}>
        <LowestIcon size={8} /> Lowest
      </span>
      <span className="compare-tl-legend__item" style={{ color: "var(--color-safe, var(--color-primary))" }}>
        <RecoveryIcon size={8} /> Recovery
      </span>
    </div>
  );
}

function MiniTimeline({
  label,
  zone,
  timeline,
  isBaseline,
}: {
  label: string;
  zone: ZoneType;
  timeline: TimelineData;
  isBaseline?: boolean;
}) {
  const zoneColors = ZONE_COLORS[zone];
  const horizon = TIMELINE_HORIZON_MONTHS;

  function toPct(month: number): number {
    return Math.min((month / horizon) * 100, 100);
  }

  const depletedPct = timeline.monthDepleted ? toPct(timeline.monthDepleted) : null;

  // Runway pill: avoid redundancy when lowest == depleted
  let runwayPill: string;
  let runwayPillFinite = false;
  if (timeline.monthDepleted) {
    if (timeline.monthOfLowest === timeline.monthDepleted) {
      runwayPill = `Lowest at month ${timeline.monthDepleted}`;
    } else {
      runwayPill = `Ends at month ${timeline.monthDepleted}`;
    }
    runwayPillFinite = true;
  } else {
    runwayPill = "Stable across 5 years";
  }

  // Phase segments
  const declineStart = timeline.monthDeclineStarts;
  const lowestMonth = timeline.monthOfLowest;
  const recoveryMonth = timeline.monthRecoveryBegins;

  // Phase A: 0 → decline start (or full bar if no decline)
  const phaseAEnd = declineStart !== null ? toPct(declineStart) : 100;

  // Phase B: decline start → lowest
  const phaseBStart = declineStart !== null ? toPct(declineStart) : 0;
  const phaseBEnd = lowestMonth > 0 ? toPct(lowestMonth) : phaseBStart;

  // Phase C: lowest → recovery (or lowest → end if no recovery)
  const phaseCStart = phaseBEnd;
  const phaseCEnd = recoveryMonth !== null
    ? toPct(recoveryMonth)
    : depletedPct ?? 100;
  const hasRecovery = recoveryMonth !== null;

  // Build milestone markers with collision handling
  type Marker = { month: number; pct: number; type: "decline" | "lowest" | "recovery" };
  const markers: Marker[] = [];

  if (declineStart !== null) {
    markers.push({ month: declineStart, pct: toPct(declineStart), type: "decline" });
  }
  if (lowestMonth > 0) {
    markers.push({ month: lowestMonth, pct: toPct(lowestMonth), type: "lowest" });
  }
  if (recoveryMonth !== null) {
    markers.push({ month: recoveryMonth, pct: toPct(recoveryMonth), type: "recovery" });
  }

  function getVerticalOffset(marker: Marker): number {
    const sameMonth = markers.filter((m) => m.month === marker.month);
    if (sameMonth.length <= 1) return 0;
    const idx = sameMonth.indexOf(marker);
    return idx === 0 ? -8 : 8;
  }

  const markerIcon = (type: "decline" | "lowest" | "recovery") => {
    switch (type) {
      case "decline": return <DeclineIcon />;
      case "lowest": return <LowestIcon />;
      case "recovery": return <RecoveryIcon />;
    }
  };

  const markerColor = (type: "decline" | "lowest" | "recovery") => {
    switch (type) {
      case "decline": return "var(--color-text-secondary)";
      case "lowest": return "var(--color-stress)";
      case "recovery": return "var(--color-safe, var(--color-primary))";
    }
  };

  return (
    <div className="compare-mini-tl">
      <div className="compare-mini-tl__header">
        <span className="compare-mini-tl__label">{label}</span>
        {isBaseline && (
          <span className="compare-mini-tl__baseline-tag">Baseline</span>
        )}
        <span className={`compare-mini-tl__runway-pill${runwayPillFinite ? " compare-mini-tl__runway-pill--finite" : ""}`}>
          {runwayPill}
        </span>
      </div>
      <div className="compare-mini-tl__track">
        {/* Phase segments (clipped to track shape) */}
        <div className="compare-mini-tl__phases">
          {/* Phase A: stable / pre-decline */}
          {phaseAEnd > 0 && (
            <div
              className="compare-mini-tl__phase compare-mini-tl__phase--stable"
              style={{ left: "0%", width: `${phaseAEnd}%`, background: zoneColors.border }}
            />
          )}

          {/* Phase B: declining (decline start → lowest) */}
          {phaseBEnd > phaseBStart && (
            <div
              className="compare-mini-tl__phase compare-mini-tl__phase--decline"
              style={{ left: `${phaseBStart}%`, width: `${phaseBEnd - phaseBStart}%` }}
            />
          )}

          {/* Phase C: rebuild or continued decline */}
          {phaseCEnd > phaseCStart && (
            <div
              className={`compare-mini-tl__phase ${hasRecovery ? "compare-mini-tl__phase--rebuild" : "compare-mini-tl__phase--fading"}`}
              style={{ left: `${phaseCStart}%`, width: `${phaseCEnd - phaseCStart}%` }}
            />
          )}
        </div>

        {/* Milestone markers (above clip wrapper) */}
        {markers.map((m) => (
          <div
            key={m.type}
            className={`compare-mini-tl__marker compare-mini-tl__marker--${m.type}`}
            style={{
              left: `${m.pct}%`,
              color: markerColor(m.type),
              transform: `translate(-50%, calc(-50% + ${getVerticalOffset(m)}px))`,
            }}
            title={`${m.type === "decline" ? "Decline starts" : m.type === "lowest" ? "Lowest point" : "Recovery begins"} at month ${m.month}`}
          >
            {markerIcon(m.type)}
          </div>
        ))}
      </div>
      <div className="compare-mini-tl__legend">
        <span>0</span>
        <span>{horizon} mo</span>
      </div>
    </div>
  );
}
