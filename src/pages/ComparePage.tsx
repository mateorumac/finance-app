import { useState, useMemo, useRef, useEffect } from "react";
import { trackEvent } from "../utils/analytics";
import { AnimatePresence, motion } from "framer-motion";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useTranslation } from "../context/I18nContext";
import { Card, CardContent, CardHeader, UpgradeModal, Button } from "../components/ui";
import { getCapabilities } from "../utils/capabilities";
import {
  calculateScenarioResults,
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyCashFlow,
} from "../utils/calculations";
import { type TimelineData, simulateTimeline } from "../utils/healthCalculations";
import { resolveScenarioLabel } from "../utils/scenarios";
import { formatCurrency, ZONE_COLORS } from "../constants";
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

function getImpactLabel(level: ImpactLevel, tC: Record<string, string>): string {
  switch (level) {
    case "minor":   return tC.impactMinor;
    case "moderate": return tC.impactModerate;
    case "structural": return tC.impactStructural;
  }
}

function getImpactExplanation(
  level: ImpactLevel,
  tC: Record<string, string>,
  resultsA?: CalculationResults,
  resultsB?: CalculationResults,
  recoveryMonths?: number | null,
): string {
  switch (level) {
    case "minor":
      return tC.impactMinorDesc;
    case "moderate":
      return tC.impactModerateDesc;
    case "structural": {
      if (resultsA && resultsB) {
        const cashA = resultsA.monthlyCashFlow.realistic;
        const cashB = resultsB.monthlyCashFlow.realistic;
        const runA = resultsA.runway.realistic;
        const runB = resultsB.runway.realistic;

        if (cashA >= 0 && cashB < 0) {
          return tC.impactCashFlowNeg;
        }
        if (runA === Infinity && runB !== Infinity) {
          return tC.impactRunwayDrops.replace('{n}', String(Math.round(runB)));
        }
        if (runA !== Infinity && runB === Infinity) {
          return tC.impactRunwayIndefinite;
        }
        if (recoveryMonths != null && recoveryMonths > 12) {
          return tC.impactRebuildYear.replace('{n}', String(recoveryMonths));
        }
      }
      return tC.impactFundamental;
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
  tC: Record<string, string> = {},
): string {
  const cashFlowA = resultsA.monthlyCashFlow.realistic;
  const cashFlowB = resultsB.monthlyCashFlow.realistic;
  const runwayA = resultsA.runway.realistic;
  const runwayB = resultsB.runway.realistic;

  const cashDiff = Math.abs(cashFlowB - cashFlowA);

  // Both infinite
  if (runwayA === Infinity && runwayB === Infinity) {
    if (cashDiff === 0)
      return tC.summaryBothIndefiniteIdentical ?? "Both scenarios have identical cash flow and an indefinite buffer.";
    const better = cashFlowB > cashFlowA;
    const key = better ? 'summaryBothIndefiniteImproves' : 'summaryBothIndefiniteDrops';
    return (tC[key] ?? (better
      ? `Both buffers stay indefinite. Cash flow improves by ${fmt(cashDiff)}/month.`
      : `Both buffers stay indefinite. Cash flow drops by ${fmt(cashDiff)}/month.`
    )).replace('{cashDiff}', fmt(cashDiff));
  }

  // Infinite to finite
  if (runwayA === Infinity && runwayB !== Infinity) {
    const months = Math.round(runwayB);
    return (tC.summaryInfiniteToFinite ?? `This shifts you from indefinite safety to ${months} months of buffer.`)
      .replace('{n}', String(months));
  }

  // Finite to infinite
  if (runwayB === Infinity && runwayA !== Infinity) {
    return (tC.summaryFiniteToInfinite ?? `This gives you an indefinite buffer with ${fmt(cashDiff)}/month more stability.`)
      .replace('{cashDiff}', fmt(cashDiff));
  }

  // Both finite: recovery-vs-buffer relationship
  const roundedRunway = Math.round(runwayB);

  if (
    recoveryMonths != null &&
    recoveryMonths > 0 &&
    roundedRunway > 0
  ) {
    const diff = Math.abs(recoveryMonths - roundedRunway);

    // Recovery shorter than buffer
    if (recoveryMonths < roundedRunway) {
      return (tC.summaryRecoveryShort ?? `Rebuilding takes about ${recoveryMonths} months, well within your ${roundedRunway}-month buffer.`)
        .replace('{recovery}', String(recoveryMonths))
        .replace('{runway}', String(roundedRunway));
    }

    // Nearly aligned (within 1 month)
    if (diff <= 1) {
      return (tC.summaryRecoveryAligned ?? `Recovery and buffer are roughly aligned at ${roundedRunway} months, leaving little margin for surprises.`)
        .replace('{n}', String(roundedRunway));
    }

    // Recovery moderately longer (up to 2x)
    const ratio = recoveryMonths / roundedRunway;
    if (ratio <= 2) {
      return (tC.summaryRecoveryTight ?? `You have ${roundedRunway} months of buffer, but recovery takes ${recoveryMonths} months — the margin is tight.`)
        .replace('{runway}', String(roundedRunway))
        .replace('{recovery}', String(recoveryMonths));
    }

    // Recovery significantly longer (over 2x)
    return (tC.summaryRecoveryLong ?? `You have ${roundedRunway} months of buffer, but rebuilding takes roughly ${Math.round(ratio)}x longer.`)
      .replace('{runway}', String(roundedRunway))
      .replace('{ratio}', String(Math.round(ratio)));
  }

  // Both finite, no meaningful recovery data: buffer tradeoff
  const runwayDiff = runwayB - runwayA;
  const absDiff = Math.abs(runwayDiff);

  if (runwayDiff < 0) {
    return (tC.summaryCashImproved ?? `Cash flow improves by ${fmt(cashDiff)}/month, but your buffer shortens by ${Math.round(absDiff)} months.`)
      .replace('{cashDiff}', fmt(cashDiff))
      .replace('{n}', String(Math.round(absDiff)));
  }
  if (runwayDiff > 0) {
    return (tC.summaryRunwayAdded ?? `This adds ${Math.round(absDiff)} months to your buffer with a ${fmt(cashDiff)}/month shift in cash flow.`)
      .replace('{n}', String(Math.round(absDiff)))
      .replace('{cashDiff}', fmt(cashDiff));
  }
  if (cashDiff === 0) return tC.summaryIdentical ?? "Both scenarios have identical projections.";
  return (tC.summaryCashShifts ?? `Cash flow shifts by ${fmt(cashDiff)}/month with no change to your ${roundedRunway}-month buffer.`)
    .replace('{cashDiff}', fmt(cashDiff))
    .replace('{runway}', String(roundedRunway));
}

/* ============================================
   Main component
   ============================================ */

export function ComparePage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const syntheticRight = location.state?.syntheticRight as Scenario | undefined;
  const preferredLeftId = location.state?.preferredLeftId as string | undefined;
  const { scenarios, activeSnapshotId, getSnapshot } = useAppData();
  const { profile } = useAuth();
  const capabilities = getCapabilities(profile?.plan);
  const { t } = useTranslation();
  const [showUpgrade, setShowUpgrade] = useState(false);

  const { formatMoney } = useSettings();
  const availableScenarios = useMemo(
    () =>
      activeSnapshotId
        ? scenarios.filter((s) => s.snapshotId === activeSnapshotId)
        : [],
    [scenarios, activeSnapshotId],
  );

  const defaultLeftId = useMemo(() => {
    if (preferredLeftId && availableScenarios.some((s) => s.id === preferredLeftId)) {
      return preferredLeftId;
    }
    const stay = availableScenarios.find((s) => s.type === "stay");
    return stay?.id ?? availableScenarios[0]?.id ?? "";
  }, [availableScenarios, preferredLeftId]);

  const defaultRightId = scenarioId ?? "";

  const [leftId, setLeftId] = useState<string>(defaultLeftId);
  const [rightId, setRightId] = useState<string>(
    defaultRightId && defaultRightId !== defaultLeftId ? defaultRightId : "",
  );

  const leftScenario = availableScenarios.find((s) => s.id === leftId);
  const rightScenario = syntheticRight ?? availableScenarios.find((s) => s.id === rightId);
  const snapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : undefined;

  const leftResults = useMemo(() => {
    if (!snapshot || !leftScenario) return null;
    return leftScenario.results ?? calculateScenarioResults(snapshot, leftScenario);
  }, [snapshot, leftScenario]);

  const rightResults = useMemo(() => {
    if (!snapshot || !rightScenario) return null;
    return rightScenario.results ?? calculateScenarioResults(snapshot, rightScenario);
  }, [snapshot, rightScenario]);

  const leftTimeline = useMemo(() => {
    if (!leftScenario) return null;
    if (leftScenario.results?.exportModel?.compareTimeline)
      return leftScenario.results.exportModel.compareTimeline;
    if (!snapshot) return null;
    const adjusted = applyAdjustments(snapshot, leftScenario);
    return simulateTimeline(calculateAvailableFunds(adjusted), calculateMonthlyCashFlow(adjusted, "realistic"));
  }, [snapshot, leftScenario]);

  const rightTimeline = useMemo(() => {
    if (!rightScenario) return null;
    if (rightScenario.results?.exportModel?.compareTimeline)
      return rightScenario.results.exportModel.compareTimeline;
    if (!snapshot) return null;
    const adjusted = applyAdjustments(snapshot, rightScenario);
    return simulateTimeline(calculateAvailableFunds(adjusted), calculateMonthlyCashFlow(adjusted, "realistic"));
  }, [snapshot, rightScenario]);

  useEffect(() => {
    if (!leftScenario || !rightScenario || !leftResults || !rightResults) return;
    trackEvent('compare_scenarios_selected', {
      scenario_a_type: leftScenario.type,
      scenario_b_type: rightScenario.type,
    });
  }, [leftId, rightId]); // eslint-disable-line react-hooks/exhaustive-deps

  const tC = t.compare as unknown as Record<string, string>;

  const summary = useMemo(() => {
    if (!leftResults || !rightResults) return null;
    const cashA = leftResults.monthlyCashFlow.realistic;
    const recMonths =
      leftTimeline && rightTimeline && cashA > 0
        ? Math.round(
            (leftTimeline.lowestSavings - rightTimeline.lowestSavings) / cashA,
          )
        : null;
    return buildSummary(leftResults, rightResults, recMonths, formatMoney, tC);
  }, [leftResults, rightResults, leftTimeline, rightTimeline, formatMoney, tC]);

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

  if (!capabilities.canCompareScenarios) {
    return (
      <>
        <div className="compare-page">
          <div className="page-content">
            <div className="compare-page__locked">
              <div className="compare-page__locked-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <div className="compare-page__locked-badge">{t.upgrade.proBadge}</div>
              <h2>{t.upgrade.compareLocked}</h2>
              <p>{t.upgrade.compareLockedDesc}</p>
              <Button
                variant="primary"
                onClick={() => setShowUpgrade(true)}
              >
                {t.upgrade.compareLearnMore}
              </Button>
            </div>
          </div>
        </div>

        <UpgradeModal
          isOpen={showUpgrade}
          reason="compare"
          onClose={() => setShowUpgrade(false)}
        />
      </>
    );
  }

  if (!snapshot || (availableScenarios.length < (syntheticRight ? 1 : 2))) {
    return (
      <div className="compare-page">
        <div className="page-content">
          <div className="compare-page__empty">
            <h2>{t.compare.notEnoughTitle}</h2>
            <p>{t.compare.notEnoughDesc}</p>
            <button
              className="back-button"
              onClick={() => navigate("/scenarios")}
            >
              <ArrowLeftIcon />
              <span>{t.compare.backToScenarios}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="compare-page">
      <div className="page-content">
        {/* Selectors */}
        <div className="compare-page__selectors">
          <ScenarioSelect
            label={t.compare.scenarioA}
            placeholder={t.compare.choosePlaceholder}
            value={leftId}
            options={leftOptions}
            onChange={setLeftId}
          />
          {syntheticRight ? (
            <div className="compare-select">
              <span className="compare-select__label">{t.compare.scenarioB}</span>
              <div className="compare-select__trigger compare-select__trigger--readonly">
                <span className="compare-select__text">{syntheticRight.name_override ?? syntheticRight.name}</span>
              </div>
            </div>
          ) : (
            <ScenarioSelect
              label={t.compare.scenarioB}
              placeholder={t.compare.choosePlaceholder}
              value={rightId}
              options={rightOptions}
              onChange={setRightId}
            />
          )}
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

            {/* Analysis sections — animate together when either scenario changes */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${leftId}-${syntheticRight?.id ?? rightId}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.25, 0, 0.35, 1] }}
              >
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
                    title={t.compare.bufferTitle}
                    subtitle={t.compare.bufferSubtitle}
                  />
                  <CardContent>
                    <BreakEvenTable
                      leftName={resolveScenarioLabel(leftScenario, t)}
                      rightName={resolveScenarioLabel(rightScenario, t)}
                      leftTimeline={leftTimeline}
                      rightTimeline={rightTimeline}
                    />

                    <BufferStrength
                      baselineRunway={leftResults.runway.realistic}
                      scenarioRunway={rightResults.runway.realistic}
                      scenarioName={resolveScenarioLabel(rightScenario, t)}
                    />
                  </CardContent>
                </Card>

                {/* Closing hero: structural difference — no card, flows with the page */}
                {impactLevel && (
                  <div className={`compare-insight compare-insight--${impactLevel}`}>
                    <div className="compare-insight__top">
                      <span className={`compare-insight__label compare-insight__label--${impactLevel}`}>
                        {getImpactLabel(impactLevel, tC)}
                      </span>
                    </div>
                    <p className="compare-insight__body">
                      {symmetric
                        ? t.compare.symmetricInsight
                        : getImpactExplanation(
                            impactLevel,
                            tC,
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
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          <div className="compare-page__prompt">
            <p>{t.compare.selectPrompt}</p>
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
  placeholder,
  value,
  options,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  options: Scenario[];
  onChange: (id: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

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

  const selectedScenario = options.find((s) => s.id === value);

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
          className={`compare-select__text ${!selectedScenario ? "compare-select__text--placeholder" : ""}`}
        >
          {selectedScenario ? resolveScenarioLabel(selectedScenario, t) : placeholder}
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
              {resolveScenarioLabel(s, t)}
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
  const { t } = useTranslation();
  const zoneColors = ZONE_COLORS[results.zone];
  const cashFlow = results.monthlyCashFlow.realistic;
  const runway = results.runway.realistic;

  const fmtMonths = (m: number): string => {
    if (m === Infinity) return t.results.indefinite;
    if (m >= 12) return t.snapshot.runwayYears.replace('{n}', (m / 12).toFixed(1));
    return t.snapshot.runwayMonths.replace('{n}', String(Math.round(m)));
  };

  return (
    <div
      className="compare-col"
      style={
        {
          "--zone-bg": zoneColors.bg,
          "--zone-text": zoneColors.text,
          "--zone-border": zoneColors.border,
        } as React.CSSProperties
      }
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={scenario.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: [0.25, 0, 0.35, 1] }}
        >
          <div className="compare-col__name">{resolveScenarioLabel(scenario, t)}</div>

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
            {({ safe: t.health.zoneSafe, caution: t.health.zoneCaution, stress: t.health.zoneStress, critical: t.health.zoneCritical } as Record<string, string>)[results.zone]}
          </div>

          <div className="compare-col__metrics">
            <div className="compare-col__metric">
              <span className="compare-col__metric-label">{t.compare.runway}</span>
              <span className="compare-col__metric-value">
                {fmtMonths(runway)}
              </span>
            </div>
            <div className="compare-col__metric">
              <span className="compare-col__metric-label">{t.compare.monthlyCashFlow}</span>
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
                {t.compare.lowestSavingsPoint}
              </span>
              <span className="compare-col__metric-value">
                {formatMoney(lowestSavings)}
              </span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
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
  const { t } = useTranslation();
  const tC = t.compare as unknown as Record<string, string>;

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
        runwayDiffValue = tC.noChange;
      } else if (diff > 0) {
        runwayDiffValue = tC.monthsLonger.replace('{n}', String(rounded));
        runwayDiffDirection = "positive";
      } else {
        runwayDiffValue = tC.monthsShorter.replace('{n}', String(rounded));
        runwayDiffDirection = "negative";
      }
    } else if (runwayA === Infinity) {
      runwayDiffValue = tC.toNMonths.replace('{n}', String(Math.round(runwayB)));
      runwayDiffSubtext = tC.safetyLimited;
      runwayDiffDirection = "negative";
    } else {
      runwayDiffValue = tC.gainsIndefinite;
      runwayDiffSubtext = tC.runwayBecomesIndefinite;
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
    recoveryValue = tC.notRecoverable;
    recoverySubtext = tC.baselineNotPositive;
    recoveryDirection = "negative";
  } else if (recoveryGap <= 0) {
    recoveryValue = tC.noRecovery;
    recoverySubtext = tC.noDip;
    recoveryDirection = "positive";
  } else {
    const recoveryMonths = Math.round(recoveryGap / baselineSurplus);
    recoveryValue = tC.approxMonths.replace('{n}', String(recoveryMonths));
    recoverySubtext = tC.timeToRebuild;
    recoveryDirection = recoveryMonths > 6 ? "negative" : "neutral";

    if (runwayB !== Infinity && recoveryMonths > runwayB) {
      recoveryWarning = tC.exceedsRunway.replace('{n}', String(Math.round(runwayB)));
    }
  }

  // Cash Flow delta — absolute difference, no percentages
  let cashFlowValue: string;
  let cashFlowSubtext: string | undefined;
  let cashFlowDirection: "positive" | "negative" | "neutral" = "neutral";

  if (cashDiff === 0) {
    cashFlowValue = tC.noChange;
  } else {
    const absCashDiff = Math.abs(cashDiff);
    if (cashDiff < 0) {
      cashFlowValue = tC.cashFlowLess.replace('{amount}', formatMoney(absCashDiff));
      cashFlowSubtext = tC.stabilityDrops.replace('{amount}', formatMoney(absCashDiff));
      cashFlowDirection = "negative";
    } else {
      cashFlowValue = tC.cashFlowMore.replace('{amount}', formatMoney(absCashDiff));
      cashFlowSubtext = tC.stabilityImproves.replace('{amount}', formatMoney(absCashDiff));
      cashFlowDirection = "positive";
    }
  }

  return (
    <div
      className={`compare-deltas${bothInfinite ? " compare-deltas--two" : ""}`}
    >
      {!bothInfinite && (
        <DeltaBadge
          label={tC.runwayDifference}
          value={runwayDiffValue}
          direction={runwayDiffDirection}
          annotation={runwayDiffSubtext}
        />
      )}
      <DeltaBadge
        label={tC.cashFlowLabel}
        value={cashFlowValue}
        direction={cashFlowDirection}
        annotation={cashFlowSubtext}
      />
      <DeltaBadge
        label={tC.recoveryToBaseline}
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
  const { t } = useTranslation();
  const tC = t.compare as unknown as Record<string, string>;

  function monthLabel(month: number | null): string {
    if (month === null) return tC.never;
    if (month === 0) return tC.now;
    return tC.monthN.replace('{n}', String(month));
  }

  const rows: { label: string; left: string; right: string }[] = [
    {
      label: tC.savingsStartDeclining,
      left: monthLabel(leftTimeline.monthDeclineStarts),
      right: monthLabel(rightTimeline.monthDeclineStarts),
    },
    {
      label: tC.lowestSavingsPoint2,
      left:
        leftTimeline.monthOfLowest === 0
          ? tC.now
          : tC.monthN.replace('{n}', String(leftTimeline.monthOfLowest)),
      right:
        rightTimeline.monthOfLowest === 0
          ? tC.now
          : tC.monthN.replace('{n}', String(rightTimeline.monthOfLowest)),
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

function getSeverityLabel(score: number, tC: Record<string, string>): string {
  if (score <= -0.5) return tC.severityUpgrade;
  if (score <= -0.2) return tC.severityModeImprove;
  if (score < -0.05) return tC.severitySlightImprove;
  if (score <= 0.05) return tC.severityNoChange;
  if (score < 0.2) return tC.severitySlightRisk;
  if (score < 0.5) return tC.severityModeRisk;
  return tC.severityHighRisk;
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
  const { t } = useTranslation();
  const tC = t.compare as unknown as Record<string, string>;
  const score = computeImpactScore(resultsA, resultsB, timelineA, timelineB);
  const posPct = Math.max(5, Math.min(50 + score * 45, 95));
  const severityLabel = getSeverityLabel(score, tC);

  const labelAlign =
    posPct < 20 ? "left" : posPct > 80 ? "right" : "center";

  return (
    <Card className="decision-impact">
      <CardHeader
        title={t.compare.impactTitle}
        subtitle={t.compare.impactSubtitle}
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
            <span className="decision-impact__label">{t.compare.impactAxisLeft}</span>
            <span className="decision-impact__label decision-impact__label--center">
              {t.compare.impactAxisCenter}
            </span>
            <span className="decision-impact__label">{t.compare.impactAxisRight}</span>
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
  const { t } = useTranslation();
  const tC = t.compare as unknown as Record<string, string>;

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
    if (m === Infinity) return tC.bufferIndefinite;
    if (m < 1) return tC.bufferLessThan1Mo;
    if (m < 12) return tC.bufferNMo.replace('{n}', String(Math.round(m)));
    const y = m / 12;
    if (y < 2) return tC.bufferNMo.replace('{n}', String(Math.round(m)));
    return tC.bufferNYr.replace('{n}', y.toFixed(1));
  };

  if (bothInfinite) {
    label = tC.bufferPreserved;
    description = `${scenarioName} ${tC.bufferPreserved.toLowerCase()}.`;
    barPct = 100;
    tone = "positive";
    inlineLabel = tC.bufferStable;
  } else if (baselineInfinite) {
    label = tC.bufferCollapse;
    description = `${scenarioName}: ${shortMonths(scenarioRunway)}.`;
    barPct = 15;
    tone = "negative";
    inlineLabel = shortMonths(scenarioRunway);
  } else if (scenarioInfinite) {
    label = tC.bufferUpgrade;
    description = `${scenarioName}: ${shortMonths(baselineRunway)} → ${tC.bufferIndefinite}.`;
    barPct = 100;
    tone = "positive";
    inlineLabel = tC.bufferIndefinite;
  } else {
    const ratio = scenarioRunway / baselineRunway;
    const pct = Math.round(ratio * 100);
    barPct = Math.max(5, Math.min(pct, 100));

    if (ratio >= 1) {
      label = tC.bufferStronger.replace('{pct}', String(pct - 100));
      tone = "positive";
    } else {
      label = tC.bufferReduced.replace('{pct}', String(pct));
      tone = "negative";
    }
    description = `${scenarioName}: ${shortMonths(scenarioRunway)} vs ${shortMonths(baselineRunway)}.`;
    inlineLabel = shortMonths(scenarioRunway);
  }

  // Place label inside the fill when there's enough room (≥35%), outside otherwise
  const labelInside = barPct >= 35;

  return (
    <div className="buffer-strength">
      <div className="buffer-strength__header">
        <span className="buffer-strength__title">{tC.bufferStrengthTitle}</span>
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
