import { useState, useMemo, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
import { useSettings } from "../context/SettingsContext";
import { Card, CardContent, CardHeader } from "../components/ui";
import {
  calculateScenarioResults,
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyCashFlow,
} from "../utils/calculations";
import { formatCurrency, formatMonths, ZONE_COLORS } from "../constants";
import type { Scenario, CalculationResults } from "../types";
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

        if (cashA >= 0 && cashB < 0) {
          return "Cash flow turns negative, so savings will decline each month.";
        }
        if (runA === Infinity && runB !== Infinity) {
          return `Runway drops from indefinite to ${Math.round(runB)} months.`;
        }
        if (runA !== Infinity && runB === Infinity) {
          return "This option upgrades your runway to indefinite.";
        }
        if (recoveryMonths != null && recoveryMonths > 12) {
          return `Rebuilding savings would take over a year (~${recoveryMonths} months).`;
        }
      }
      return "A fundamental shift in your financial position.";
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
  fmt: (v: number) => string = formatCurrency,
): string {
  const cashFlowA = resultsA.monthlyCashFlow.realistic;
  const cashFlowB = resultsB.monthlyCashFlow.realistic;
  const runwayA = resultsA.runway.realistic;
  const runwayB = resultsB.runway.realistic;

  const cashDiff = Math.abs(cashFlowB - cashFlowA);

  // Both infinite
  if (runwayA === Infinity && runwayB === Infinity) {
    if (cashDiff === 0)
      return "Both scenarios have identical cash flow and an indefinite buffer.";
    const better = cashFlowB > cashFlowA;
    return `Both buffers stay indefinite. Cash flow ${better ? "improves" : "drops"} by ${fmt(cashDiff)}/month.`;
  }

  // Infinite to finite
  if (runwayA === Infinity && runwayB !== Infinity) {
    const months = Math.round(runwayB);
    const article = [8, 11, 18].includes(months) ? "an" : "a";
    return `This shifts you from indefinite safety to ${article} ${months}-month buffer.`;
  }

  // Finite to infinite
  if (runwayB === Infinity && runwayA !== Infinity) {
    return `This gives you an indefinite buffer with ${fmt(cashDiff)}/month more stability.`;
  }

  // Both finite: recovery-vs-buffer relationship
  const roundedRunway = Math.round(runwayB);
  const bufferArticle = [8, 11, 18].includes(roundedRunway) ? "an" : "a";

  if (
    recoveryMonths != null &&
    recoveryMonths > 0 &&
    roundedRunway > 0
  ) {
    const diff = Math.abs(recoveryMonths - roundedRunway);

    // Recovery shorter than buffer
    if (recoveryMonths < roundedRunway) {
      return `Rebuilding takes about ${recoveryMonths} months, well within your ${roundedRunway}-month buffer.`;
    }

    // Nearly aligned (within 1 month)
    if (diff <= 1) {
      return `Recovery and buffer are roughly aligned at ${roundedRunway} months, leaving little margin for surprises.`;
    }

    // Recovery moderately longer (up to 2x)
    const ratio = recoveryMonths / roundedRunway;
    if (ratio <= 2) {
      return `You have ${bufferArticle} ${roundedRunway}-month buffer, but recovery takes ${recoveryMonths} months — the margin is tight.`;
    }

    // Recovery significantly longer (over 2x)
    return `You have ${bufferArticle} ${roundedRunway}-month buffer, but rebuilding takes roughly ${Math.round(ratio)}x longer.`;
  }

  // Both finite, no meaningful recovery data: buffer tradeoff
  const runwayDiff = runwayB - runwayA;
  const absDiff = Math.abs(runwayDiff);

  if (runwayDiff < 0) {
    return `Cash flow improves by ${fmt(cashDiff)}/month, but your buffer shortens by ${Math.round(absDiff)} months.`;
  }
  if (runwayDiff > 0) {
    return `This adds ${Math.round(absDiff)} months to your buffer with a ${fmt(cashDiff)}/month shift in cash flow.`;
  }
  if (cashDiff === 0) return "Both scenarios have identical projections.";
  return `Cash flow shifts by ${fmt(cashDiff)}/month with no change to your ${roundedRunway}-month buffer.`;
}

/* ============================================
   Main component
   ============================================ */

export function ComparePage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { scenarios, activeSnapshotId, getSnapshot } = useAppData();

  const { formatMoney } = useSettings();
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
    return buildSummary(leftResults, rightResults, recMonths, formatMoney);
  }, [leftResults, rightResults, leftTimeline, rightTimeline, formatMoney]);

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
          <div
            className="compare-page__results"
            style={{
              "--compare-accent": ZONE_COLORS[rightResults.zone].text,
              "--compare-accent-bg": ZONE_COLORS[rightResults.zone].bg,
              "--compare-accent-border": ZONE_COLORS[rightResults.zone].border,
            } as React.CSSProperties}
          >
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

            {/* Decision Impact */}
            <DecisionImpact
              resultsA={leftResults}
              resultsB={rightResults}
              timelineA={leftTimeline}
              timelineB={rightTimeline}
            />

            {/* Risk Over Time */}
            <Card className="compare-page__risk-section">
              <CardHeader
                title="Financial Buffer"
                subtitle="How your buffer changes under each choice"
              />
              <CardContent>
                <BreakEvenTable
                  leftName={leftScenario.name}
                  rightName={rightScenario.name}
                  leftTimeline={leftTimeline}
                  rightTimeline={rightTimeline}
                />

                <BufferStrength
                  baselineRunway={leftResults.runway.realistic}
                  scenarioRunway={rightResults.runway.realistic}
                  scenarioName={rightScenario.name}
                />
              </CardContent>
            </Card>

            {/* Insight card: impact + summary */}
            {impactLevel && (
              <Card className="compare-insight" padding="md">
                <div className="compare-insight__top">
                  <span
                    className={`compare-impact__badge compare-impact__badge--${impactLevel}`}
                  >
                    {getImpactLabel(impactLevel)}
                  </span>
                </div>
                <p className="compare-insight__body">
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
                {summary && (
                  <>
                    <div className="compare-insight__divider" />
                    <p className="compare-insight__summary">{summary}</p>
                  </>
                )}
              </Card>
            )}
          </div>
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
  const { formatMoney } = useSettings();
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
            {formatMoney(cashFlow)}
          </span>
        </div>
        <div className="compare-col__metric">
          <span className="compare-col__metric-label">
            Lowest Savings Point
          </span>
          <span className="compare-col__metric-value">
            {formatMoney(lowestSavings)}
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
  const { formatMoney } = useSettings();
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
      cashFlowValue = `${formatMoney(absCashDiff)} less`;
      cashFlowSubtext = `Monthly stability drops by ${formatMoney(absCashDiff)}`;
      cashFlowDirection = "negative";
    } else {
      cashFlowValue = `${formatMoney(absCashDiff)} more`;
      cashFlowSubtext = `Monthly stability improves by ${formatMoney(absCashDiff)}`;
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
   Decision Impact — symmetrical horizontal axis
   ============================================ */

/**
 * Returns a score in [-1, +1].
 * Negative = improvement over baseline.
 * Positive = more risk than baseline.
 */
function computeImpactScore(
  resultsA: CalculationResults,
  resultsB: CalculationResults,
  timelineA: TimelineData,
  timelineB: TimelineData,
): number {
  const runA = resultsA.runway.realistic;
  const runB = resultsB.runway.realistic;
  const cashA = resultsA.monthlyCashFlow.realistic;
  const cashB = resultsB.monthlyCashFlow.realistic;

  let score = 0;

  // 1. Runway shift (signed)
  if (runA === Infinity && runB !== Infinity) {
    score += 0.6; // lost indefinite safety
  } else if (runA !== Infinity && runB === Infinity) {
    score -= 0.6; // gained indefinite safety
  } else if (runA !== Infinity && runB !== Infinity && runA > 0) {
    const ratio = runB / runA;
    // ratio < 1 = shorter runway (risk), ratio > 1 = longer (improvement)
    if (ratio < 0.5) score += 0.5;
    else if (ratio < 0.75) score += 0.3;
    else if (ratio < 0.9) score += 0.15;
    else if (ratio > 2) score -= 0.4;
    else if (ratio > 1.5) score -= 0.25;
    else if (ratio > 1.1) score -= 0.1;
  }

  // 2. Cash flow direction change (signed)
  if (cashA >= 0 && cashB < 0) {
    score += 0.25; // turned negative
  } else if (cashA < 0 && cashB >= 0) {
    score -= 0.25; // turned positive
  } else if (cashA !== 0) {
    const delta = (cashB - cashA) / Math.abs(cashA);
    // delta > 0 = cash flow improved, delta < 0 = worsened
    if (delta < -0.5) score += 0.15;
    else if (delta < -0.25) score += 0.08;
    else if (delta > 0.5) score -= 0.15;
    else if (delta > 0.25) score -= 0.08;
  }

  // 3. Savings floor shift (signed)
  const floorA = timelineA.lowestSavings;
  const floorB = timelineB.lowestSavings;
  if (floorA > 0) {
    const floorRatio = floorB / floorA;
    if (floorRatio < 0.3) score += 0.15;
    else if (floorRatio < 0.6) score += 0.08;
    else if (floorRatio > 1.5) score -= 0.1;
    else if (floorRatio > 1.2) score -= 0.05;
  }

  return Math.max(-1, Math.min(score, 1));
}

function getSeverityLabel(score: number): string {
  if (score <= -0.5) return "Significant upgrade";
  if (score <= -0.2) return "Moderate improvement";
  if (score < -0.05) return "Slight improvement";
  if (score <= 0.05) return "No structural change";
  if (score < 0.2) return "Slight risk increase";
  if (score < 0.5) return "Moderate risk increase";
  return "Significant risk increase";
}

function DecisionImpact({
  resultsA,
  resultsB,
  timelineA,
  timelineB,
}: {
  resultsA: CalculationResults;
  resultsB: CalculationResults;
  timelineA: TimelineData;
  timelineB: TimelineData;
}) {
  const score = computeImpactScore(resultsA, resultsB, timelineA, timelineB);
  const posPct = Math.max(5, Math.min(50 + score * 45, 95));
  const severityLabel = getSeverityLabel(score);

  const labelAlign =
    posPct < 20 ? "left" : posPct > 80 ? "right" : "center";

  return (
    <Card className="decision-impact">
      <CardHeader
        title="Decision Impact"
        subtitle="Overall shift from baseline stability"
      />
      <CardContent>
        <div className="decision-impact__axis">
          <div className="decision-impact__track">
            <div className="decision-impact__center-tick" />
            <div
              className="decision-impact__pip"
              style={{ left: `${posPct}%` }}
            >
              <span
                className={`decision-impact__severity decision-impact__severity--${labelAlign}`}
              >
                {severityLabel}
              </span>
              <div className="decision-impact__marker" />
            </div>
          </div>
          <div className="decision-impact__labels">
            <span className="decision-impact__label">Stronger</span>
            <span className="decision-impact__label decision-impact__label--center">
              Baseline
            </span>
            <span className="decision-impact__label">Higher Risk</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ============================================
   Buffer Strength — runway ratio visualization
   ============================================ */

function BufferStrength({
  baselineRunway,
  scenarioRunway,
  scenarioName,
}: {
  baselineRunway: number;
  scenarioRunway: number;
  scenarioName: string;
}) {
  const bothInfinite = baselineRunway === Infinity && scenarioRunway === Infinity;
  const baselineInfinite = baselineRunway === Infinity && scenarioRunway !== Infinity;
  const scenarioInfinite = baselineRunway !== Infinity && scenarioRunway === Infinity;

  let label: string;
  let description: string;
  let barPct: number;
  let tone: "positive" | "negative";
  let inlineLabel: string;

  // Short format for bar label: "8 mo", "1.5 yr", etc.
  const shortMonths = (m: number) => {
    if (m === Infinity) return "Indefinite";
    if (m < 1) return "<1 mo";
    if (m < 12) return `${Math.round(m)} mo`;
    const y = m / 12;
    if (y < 2) return `${Math.round(m)} mo`;
    return `${y.toFixed(1)} yr`;
  };

  if (bothInfinite) {
    label = "Full buffer preserved";
    description = `${scenarioName} maintains the same indefinite buffer.`;
    barPct = 100;
    tone = "positive";
    inlineLabel = "Stable";
  } else if (baselineInfinite) {
    label = "Buffer collapse";
    description = `${scenarioName} moves from indefinite to ${formatMonths(scenarioRunway)}.`;
    barPct = 15;
    tone = "negative";
    inlineLabel = shortMonths(scenarioRunway);
  } else if (scenarioInfinite) {
    label = "Structural upgrade";
    description = `${scenarioName} gains indefinite buffer from ${formatMonths(baselineRunway)}.`;
    barPct = 100;
    tone = "positive";
    inlineLabel = "Indefinite";
  } else {
    const ratio = scenarioRunway / baselineRunway;
    const pct = Math.round(ratio * 100);
    barPct = Math.max(5, Math.min(pct, 100));

    if (ratio >= 1) {
      label = `+${pct - 100}% stronger than baseline`;
      tone = "positive";
    } else {
      label = `Reduced to ${pct}% of baseline`;
      tone = "negative";
    }
    description = `${scenarioName} has ${formatMonths(scenarioRunway)} vs ${formatMonths(baselineRunway)} baseline.`;
    inlineLabel = shortMonths(scenarioRunway);
  }

  // Place label inside the fill when there's enough room (≥35%), outside otherwise
  const labelInside = barPct >= 35;

  return (
    <div className="buffer-strength">
      <div className="buffer-strength__header">
        <span className="buffer-strength__title">Buffer Strength</span>
        <span className={`buffer-strength__state buffer-strength__state--${tone}`}>
          {label}
        </span>
      </div>
      <div
        className="buffer-strength__track"
        style={{ "--fill-width": `${barPct}%` } as React.CSSProperties}
      >
        <div
          className={`buffer-strength__fill buffer-strength__fill--${tone}`}
          style={{ width: `${barPct}%` }}
        >
          {labelInside && (
            <span className="buffer-strength__inline-label buffer-strength__inline-label--inside">
              {inlineLabel}
            </span>
          )}
        </div>
        {!labelInside && (
          <span className="buffer-strength__inline-label buffer-strength__inline-label--outside">
            {inlineLabel}
          </span>
        )}
      </div>
      <p className="buffer-strength__desc">{description}</p>
    </div>
  );
}
