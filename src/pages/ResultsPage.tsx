import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useSettings } from '../context/SettingsContext';
import { Card, CardHeader, CardContent, ScenarioHealthCard } from '../components/ui';
import { calculateScenarioResults } from '../utils/calculations';
import { formatMonths, ZONE_COLORS } from '../constants';
import './ResultsPage.css';

// Arrow left icon component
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

export function ResultsPage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { getScenario, getSnapshot } = useAppData();

  const scenario = scenarioId ? getScenario(scenarioId) : undefined;
  const snapshot = scenario ? getSnapshot(scenario.snapshotId) : undefined;
  const { formatMoney } = useSettings();

  const results = useMemo(() => {
    if (!snapshot || !scenario) return null;
    return calculateScenarioResults(snapshot, scenario);
  }, [snapshot, scenario]);

  if (!scenario || !snapshot || !results) {
    return (
      <div className="results-page">
        <div className="page-content">
          <div className="results-page__empty">
            <h2>Scenario Not Found</h2>
            <p>The scenario you're looking for doesn't exist.</p>
            <button className="back-button" onClick={() => navigate('/scenarios')}>
              <ArrowLeftIcon />
              <span>Back to Scenarios</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const zoneColors = ZONE_COLORS[results.zone];
  const runwayRealistic = results.runway.realistic;
  const isInfinite = runwayRealistic === Infinity;
  const isNegativeCashFlow = results.monthlyCashFlow.realistic < 0;

  return (
    <div className="results-page">
      <div className="page-content">
        <div className="results-page__header">
        <button
          className="back-button back-button--icon"
          onClick={() => navigate('/scenarios')}
          aria-label="Back to scenarios"
        >
          <ArrowLeftIcon />
        </button>
        <div className="results-page__header-text">
          <h1>{scenario.name}</h1>
          <p>Based on: {snapshot.name}</p>
        </div>
      </div>

      {/* Main Zone Indicator */}
      <Card
        className="zone-card"
        style={{
          '--zone-bg': zoneColors.bg,
          '--zone-text': zoneColors.text,
          '--zone-border': zoneColors.border,
        } as React.CSSProperties}
      >
        <div className="zone-card__content">
          <div className="zone-card__status">
            <span className="zone-card__label">Financial Zone</span>
            <span className="zone-card__zone">{results.zone.toUpperCase()}</span>
          </div>
          <div className="zone-card__runway">
            <span className="zone-card__runway-label">Your Runway</span>
            <span className="zone-card__runway-value">
              {formatMonths(runwayRealistic)}
            </span>
          </div>
        </div>
      </Card>

      {/* Cash Flow Warning - if negative */}
      {isNegativeCashFlow && (
        <Card className="cashflow-note">
          <CardContent>
            <div className="cashflow-note__content">
              <span className="cashflow-note__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4" />
                  <path d="M12 8h.01" />
                </svg>
              </span>
              <div className="cashflow-note__text">
                <p className="cashflow-note__title">You're cash-flow negative in the realistic case</p>
                <p className="cashflow-note__desc">
                  This means your expenses exceed your income. Your runway is calculated by how long your savings can cover the monthly gap.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scenario Health - Timeline and What-ifs */}
      <ScenarioHealthCard snapshot={snapshot} scenario={scenario} />

      {/* Zone Explanation */}
      <Card padding="lg">
        <CardHeader title="What This Means" />
        <CardContent>
          <div className="zone-explanation">
            {results.zone === 'safe' && (
              <p>
                You have a solid financial cushion.
                {isInfinite
                  ? " Your income covers your expenses, so you're building wealth over time."
                  : ` With ${formatMonths(runwayRealistic)} of runway, you have time to make decisions without pressure.`}
              </p>
            )}
            {results.zone === 'caution' && (
              <p>
                Your finances are manageable but could use attention.
                With {formatMonths(runwayRealistic)} of runway, you have some buffer
                but should avoid major unexpected expenses.
              </p>
            )}
            {results.zone === 'stress' && (
              <p>
                Your financial runway is limited.
                With only {formatMonths(runwayRealistic)} of buffer, consider
                ways to increase income or reduce expenses before making big changes.
              </p>
            )}
            {results.zone === 'critical' && (
              <p>
                Your finances need immediate attention.
                With {formatMonths(runwayRealistic)} of runway, focus on
                stabilizing before making any risky decisions.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Runway Details */}
      <Card>
        <CardHeader
          title="Runway Estimates"
          subtitle={results.runway.optimistic === results.runway.realistic && results.runway.realistic === results.runway.pessimistic
            ? undefined
            : "How long your savings will last in each scenario"}
        />
        <CardContent>
          {results.runway.optimistic === results.runway.realistic && results.runway.realistic === results.runway.pessimistic ? (
            <div className="runway-unified">
              <span className="runway-unified__value">
                {formatMonths(results.runway.realistic)}
              </span>
              <p className="runway-unified__desc">
                Your savings are sustainable across all scenarios.
              </p>
              <p className="runway-unified__note">
                This result is consistent in best, realistic and worst case projections.
              </p>
            </div>
          ) : (
            <>
              <div className="runway-estimates">
                <div className="runway-estimate">
                  <span className="runway-estimate__label">Best Case</span>
                  <span className="runway-estimate__value runway-estimate__value--optimistic">
                    {formatMonths(results.runway.optimistic)}
                  </span>
                  <span className="runway-estimate__desc">Highest income, lowest expenses</span>
                </div>
                <div className="runway-estimate runway-estimate--highlight">
                  <span className="runway-estimate__label">Realistic</span>
                  <span className="runway-estimate__value">
                    {formatMonths(results.runway.realistic)}
                  </span>
                  <span className="runway-estimate__desc">Median of your ranges</span>
                </div>
                <div className="runway-estimate">
                  <span className="runway-estimate__label">Worst Case</span>
                  <span className="runway-estimate__value runway-estimate__value--pessimistic">
                    {formatMonths(results.runway.pessimistic)}
                  </span>
                  <span className="runway-estimate__desc">Lowest income, highest expenses</span>
                </div>
              </div>
              <p className="runway-estimates__helper">
                Best = your max income + min expenses. Worst = your min income + max expenses.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Cash Flow */}
      <Card>
        <CardHeader
          title="Monthly Cash Flow"
          subtitle={results.monthlyCashFlow.optimistic === results.monthlyCashFlow.realistic && results.monthlyCashFlow.realistic === results.monthlyCashFlow.pessimistic
            ? undefined
            : "Income minus expenses each month"}
        />
        <CardContent>
          {results.monthlyCashFlow.optimistic === results.monthlyCashFlow.realistic && results.monthlyCashFlow.realistic === results.monthlyCashFlow.pessimistic ? (
            <div className="cashflow-unified">
              <span className={`cashflow-unified__value ${results.monthlyCashFlow.realistic >= 0 ? 'positive' : 'negative'}`}>
                {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                {formatMoney(results.monthlyCashFlow.realistic)}
              </span>
              <p className="cashflow-unified__desc">
                Monthly result based on your exact inputs.
              </p>
              <p className="cashflow-unified__note">
                No income or expense range applied.
              </p>
            </div>
          ) : (
            <div className="cash-flow">
              <div className="cash-flow__row">
                <span>Best Case</span>
                <span className={results.monthlyCashFlow.optimistic >= 0 ? 'positive' : 'negative'}>
                  {results.monthlyCashFlow.optimistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.optimistic)}
                </span>
              </div>
              <div className="cash-flow__row cash-flow__row--main">
                <span>Realistic</span>
                <span className={results.monthlyCashFlow.realistic >= 0 ? 'positive' : 'negative'}>
                  {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.realistic)}
                </span>
              </div>
              <div className="cash-flow__row">
                <span>Worst Case</span>
                <span className={results.monthlyCashFlow.pessimistic >= 0 ? 'positive' : 'negative'}>
                  {results.monthlyCashFlow.pessimistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.pessimistic)}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

        {/* Actions */}
        <div className="results-actions">
          <button className="results-action-btn" onClick={() => navigate(`/compare/${scenarioId}`)}>
            Compare This Scenario
          </button>
          <button className="results-action-btn results-action-btn--ghost" onClick={() => navigate('/scenarios')}>
            Try Another Scenario
          </button>
        </div>

      </div>
    </div>
  );
}
