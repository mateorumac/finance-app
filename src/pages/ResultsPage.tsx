import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, CardHeader, CardContent } from '../components/ui';
import { calculateScenarioResults } from '../utils/calculations';
import { formatCurrency, formatMonths, ZONE_COLORS } from '../constants';
import './ResultsPage.css';

export function ResultsPage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { getScenario, getSnapshot } = useAppData();

  const scenario = scenarioId ? getScenario(scenarioId) : undefined;
  const snapshot = scenario ? getSnapshot(scenario.snapshotId) : undefined;

  const results = useMemo(() => {
    if (!snapshot || !scenario) return null;
    return calculateScenarioResults(snapshot, scenario);
  }, [snapshot, scenario]);

  if (!scenario || !snapshot || !results) {
    return (
      <div className="results-page">
        <div className="results-page__empty">
          <h2>Scenario Not Found</h2>
          <p>The scenario you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/scenarios')}>Back to Scenarios</Button>
        </div>
      </div>
    );
  }

  const zoneColors = ZONE_COLORS[results.zone];
  const runwayRealistic = results.runway.realistic;
  const isInfinite = runwayRealistic === Infinity;

  return (
    <div className="results-page">
      <div className="results-page__header">
        <Button variant="ghost" size="sm" onClick={() => navigate('/scenarios')}>
          ← Back
        </Button>
        <h1>{scenario.name}</h1>
        <p>Based on: {snapshot.name}</p>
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

      {/* Runway Details */}
      <Card>
        <CardHeader
          title="Runway Estimates"
          subtitle="Based on your income and expense ranges"
        />
        <CardContent>
          <div className="runway-estimates">
            <div className="runway-estimate">
              <span className="runway-estimate__label">Best Case</span>
              <span className="runway-estimate__value runway-estimate__value--optimistic">
                {formatMonths(results.runway.optimistic)}
              </span>
              <span className="runway-estimate__desc">Max income, min expenses</span>
            </div>
            <div className="runway-estimate runway-estimate--highlight">
              <span className="runway-estimate__label">Realistic</span>
              <span className="runway-estimate__value">
                {formatMonths(results.runway.realistic)}
              </span>
              <span className="runway-estimate__desc">Middle of your ranges</span>
            </div>
            <div className="runway-estimate">
              <span className="runway-estimate__label">Worst Case</span>
              <span className="runway-estimate__value runway-estimate__value--pessimistic">
                {formatMonths(results.runway.pessimistic)}
              </span>
              <span className="runway-estimate__desc">Min income, max expenses</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cash Flow */}
      <Card>
        <CardHeader
          title="Monthly Cash Flow"
          subtitle="What comes in vs what goes out"
        />
        <CardContent>
          <div className="cash-flow">
            <div className="cash-flow__row">
              <span>Best Case</span>
              <span className={results.monthlyCashFlow.optimistic >= 0 ? 'positive' : 'negative'}>
                {results.monthlyCashFlow.optimistic >= 0 ? '+' : ''}
                {formatCurrency(results.monthlyCashFlow.optimistic)}
              </span>
            </div>
            <div className="cash-flow__row cash-flow__row--main">
              <span>Realistic</span>
              <span className={results.monthlyCashFlow.realistic >= 0 ? 'positive' : 'negative'}>
                {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                {formatCurrency(results.monthlyCashFlow.realistic)}
              </span>
            </div>
            <div className="cash-flow__row">
              <span>Worst Case</span>
              <span className={results.monthlyCashFlow.pessimistic >= 0 ? 'positive' : 'negative'}>
                {results.monthlyCashFlow.pessimistic >= 0 ? '+' : ''}
                {formatCurrency(results.monthlyCashFlow.pessimistic)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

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

      {/* Actions */}
      <div className="results-actions">
        <Button variant="secondary" fullWidth onClick={() => navigate('/scenarios')}>
          Compare Another Scenario
        </Button>
        <Button variant="ghost" fullWidth onClick={() => navigate('/history')}>
          View All History
        </Button>
      </div>
    </div>
  );
}
