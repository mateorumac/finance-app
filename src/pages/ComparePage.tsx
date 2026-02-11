import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { Card, CardContent } from '../components/ui';
import {
  calculateScenarioResults,
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyCashFlow,
} from '../utils/calculations';
import { formatCurrency, formatMonths, ZONE_COLORS } from '../constants';
import type { Scenario, CalculationResults } from '../types';
import './ComparePage.css';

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

/**
 * Simulate savings month-by-month to find the lowest point.
 * Reuses the same logic pattern as ScenarioHealthCard's simulateSavingsOverTime.
 */
function findLowestSavings(
  availableFunds: number,
  monthlyCashFlow: number
): number {
  // If cash flow is positive, savings only grow — lowest is today
  if (monthlyCashFlow >= 0) return availableFunds;

  let lowest = availableFunds;
  for (let month = 1; month <= TIMELINE_HORIZON_MONTHS; month++) {
    const savings = availableFunds + month * monthlyCashFlow;
    if (savings < lowest) lowest = savings;
    if (savings <= 0) break;
  }
  return Math.max(0, lowest);
}

/**
 * Build the deterministic summary sentence comparing two results.
 */
function buildSummary(
  resultsA: CalculationResults,
  resultsB: CalculationResults
): string {
  const cashFlowA = resultsA.monthlyCashFlow.realistic;
  const cashFlowB = resultsB.monthlyCashFlow.realistic;
  const runwayA = resultsA.runway.realistic;
  const runwayB = resultsB.runway.realistic;

  const cashDiff = Math.abs(cashFlowB - cashFlowA);
  const runwayDiff = runwayB - runwayA;

  // Both infinite — no meaningful trade-off
  if (runwayA === Infinity && runwayB === Infinity) {
    if (cashDiff === 0) return 'Both scenarios have identical cash flow and indefinite runway.';
    const more = cashFlowB > cashFlowA;
    return `This decision ${more ? 'adds' : 'trades'} ${formatCurrency(cashDiff)}/month in cash flow with no change to your indefinite runway.`;
  }

  // One is infinite
  if (runwayA === Infinity && runwayB !== Infinity) {
    return `This decision trades ${formatCurrency(cashDiff)}/month stability for ${Math.round(runwayB)} months of runway.`;
  }
  if (runwayB === Infinity && runwayA !== Infinity) {
    return `This decision gains indefinite runway with ${formatCurrency(cashDiff)}/month more stability.`;
  }

  // Both finite
  const absDiff = Math.abs(runwayDiff);
  if (runwayDiff < 0) {
    return `This decision trades ${formatCurrency(cashDiff)}/month stability for ${Math.round(absDiff)} fewer months of runway.`;
  }
  if (runwayDiff > 0) {
    return `This decision adds ${Math.round(absDiff)} months of runway with a ${formatCurrency(cashDiff)}/month change in cash flow.`;
  }
  // Same runway
  if (cashDiff === 0) return 'Both scenarios have identical projections.';
  return `This decision shifts ${formatCurrency(cashDiff)}/month in cash flow with no change to your ${Math.round(runwayA)}-month runway.`;
}

export function ComparePage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { scenarios, activeSnapshotId, getSnapshot } = useAppData();

  // Filter scenarios for the active snapshot
  const availableScenarios = useMemo(
    () => (activeSnapshotId ? scenarios.filter(s => s.snapshotId === activeSnapshotId) : []),
    [scenarios, activeSnapshotId]
  );

  // Default: left = first "stay" scenario, right = the scenarioId from URL
  const defaultLeftId = useMemo(() => {
    const stay = availableScenarios.find(s => s.type === 'stay');
    return stay?.id ?? availableScenarios[0]?.id ?? '';
  }, [availableScenarios]);

  const defaultRightId = scenarioId ?? '';

  const [leftId, setLeftId] = useState<string>(defaultLeftId);
  const [rightId, setRightId] = useState<string>(
    defaultRightId && defaultRightId !== defaultLeftId ? defaultRightId : ''
  );

  // Resolve scenarios
  const leftScenario = availableScenarios.find(s => s.id === leftId);
  const rightScenario = availableScenarios.find(s => s.id === rightId);
  const snapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : undefined;

  // Calculate results
  const leftResults = useMemo(() => {
    if (!snapshot || !leftScenario) return null;
    return calculateScenarioResults(snapshot, leftScenario);
  }, [snapshot, leftScenario]);

  const rightResults = useMemo(() => {
    if (!snapshot || !rightScenario) return null;
    return calculateScenarioResults(snapshot, rightScenario);
  }, [snapshot, rightScenario]);

  // Lowest savings for each side
  const leftLowest = useMemo(() => {
    if (!snapshot || !leftScenario) return null;
    const adjusted = applyAdjustments(snapshot, leftScenario);
    const funds = calculateAvailableFunds(adjusted);
    const cashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
    return findLowestSavings(funds, cashFlow);
  }, [snapshot, leftScenario]);

  const rightLowest = useMemo(() => {
    if (!snapshot || !rightScenario) return null;
    const adjusted = applyAdjustments(snapshot, rightScenario);
    const funds = calculateAvailableFunds(adjusted);
    const cashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
    return findLowestSavings(funds, cashFlow);
  }, [snapshot, rightScenario]);

  // Summary
  const summary = useMemo(() => {
    if (!leftResults || !rightResults) return null;
    return buildSummary(leftResults, rightResults);
  }, [leftResults, rightResults]);

  // Filter out opposing scenario from each dropdown
  const leftOptions = availableScenarios.filter(s => s.id !== rightId);
  const rightOptions = availableScenarios.filter(s => s.id !== leftId);

  if (!snapshot || availableScenarios.length < 2) {
    return (
      <div className="compare-page">
        <div className="page-content">
          <div className="compare-page__empty">
            <h2>Not enough scenarios</h2>
            <p>You need at least two scenarios to compare. Create more scenarios first.</p>
            <button className="back-button" onClick={() => navigate('/scenarios')}>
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

        {/* Comparison columns */}
        {leftResults && rightResults && leftScenario && rightScenario ? (
          <>
            <div className="compare-page__columns">
              <CompareColumn
                scenario={leftScenario}
                results={leftResults}
                lowestSavings={leftLowest!}
              />
              <CompareColumn
                scenario={rightScenario}
                results={rightResults}
                lowestSavings={rightLowest!}
              />
            </div>

            {/* Summary sentence */}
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
   Scenario Selector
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
  return (
    <div className="compare-select">
      <span className="compare-select__label">{label}</span>
      <div className="compare-select__wrapper">
        <select
          className="compare-select__input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" disabled>
            Choose scenario…
          </option>
          {options.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <ChevronDownIcon />
      </div>
    </div>
  );
}

/* ============================================
   Compare Column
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
      {/* Scenario name */}
      <div className="compare-col__name">{scenario.name}</div>

      {/* Zone badge */}
      <div
        className="compare-col__zone"
        style={{
          '--zone-bg': zoneColors.bg,
          '--zone-text': zoneColors.text,
          '--zone-border': zoneColors.border,
        } as React.CSSProperties}
      >
        {results.zone.toUpperCase()}
      </div>

      {/* Metrics */}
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
              cashFlow >= 0 ? 'positive' : 'negative'
            }`}
          >
            {cashFlow >= 0 ? '+' : ''}
            {formatCurrency(cashFlow)}
          </span>
        </div>
        <div className="compare-col__metric">
          <span className="compare-col__metric-label">Lowest Savings Point</span>
          <span className="compare-col__metric-value">
            {formatCurrency(lowestSavings)}
          </span>
        </div>
      </div>
    </div>
  );
}
