import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { Card, CardHeader, CardContent, ScenarioHealthCard } from '../components/ui';
import { calculateScenarioResults } from '../utils/calculations';
import { formatMonths as formatMonthsBase, ZONE_COLORS } from '../constants';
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
  const { t } = useTranslation();

  const fmtMonths = (m: number) => m === Infinity ? t.results.indefinite : formatMonthsBase(m);

  const resolveScenarioName = (name: string) => {
    const map: Record<string, string> = {
      'Stay at Current Job': t.scenarios.nameStay,
      'Stay': t.scenarios.nameStay,
      'Quit Job': t.scenarios.nameQuit,
      'Quit': t.scenarios.nameQuit,
      'Quit Job + Side Income': t.scenarios.nameQuitSide,
      'New Job / Raise': t.scenarios.nameRaise,
      'Move to a new place': t.scenarios.nameMove,
      'Buy something big': t.scenarios.nameBuy,
    };
    return map[name] ?? name;
  };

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
            <h2>{t.results.notFoundTitle}</h2>
            <p>{t.results.notFoundDesc}</p>
            <button className="back-button" onClick={() => navigate('/scenarios')}>
              <ArrowLeftIcon />
              <span>{t.results.backToScenarios}</span>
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
          aria-label={t.results.backAriaLabel}
        >
          <ArrowLeftIcon />
        </button>
        <div className="results-page__header-text">
          <h1>{resolveScenarioName(scenario.name)}</h1>
          <p>{t.results.basedOn.replace('{name}', snapshot.name)}</p>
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
            <span className="zone-card__label">{t.results.financialZone}</span>
            <span className="zone-card__zone">
              {({ safe: t.health.zoneSafe, caution: t.health.zoneCaution, stress: t.health.zoneStress, critical: t.health.zoneCritical } as Record<string, string>)[results.zone]}
            </span>
          </div>
          <div className="zone-card__runway">
            <span className="zone-card__runway-label">{t.results.yourRunway}</span>
            <span className="zone-card__runway-value">
              {fmtMonths(runwayRealistic)}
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
                <p className="cashflow-note__title">{t.results.cashFlowNegTitle}</p>
                <p className="cashflow-note__desc">{t.results.cashFlowNegDesc}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scenario Health - Timeline and What-ifs */}
      <ScenarioHealthCard snapshot={snapshot} scenario={scenario} />

      {/* Zone Explanation */}
      <Card padding="lg">
        <CardHeader title={t.results.whatThisMeans} />
        <CardContent>
          <div className="zone-explanation">
            {results.zone === 'safe' && (
              <p>
                {t.results.zoneSafeBase}
                {isInfinite
                  ? t.results.zoneSafeInfinite
                  : t.results.zoneSafeFinite.replace('{runway}', fmtMonths(runwayRealistic))}
              </p>
            )}
            {results.zone === 'caution' && (
              <p>
                {t.results.zoneCaution.replace('{runway}', fmtMonths(runwayRealistic))}
              </p>
            )}
            {results.zone === 'stress' && (
              <p>
                {t.results.zoneStress.replace('{runway}', fmtMonths(runwayRealistic))}
              </p>
            )}
            {results.zone === 'critical' && (
              <p>
                {t.results.zoneCritical.replace('{runway}', fmtMonths(runwayRealistic))}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Runway Details */}
      <Card>
        <CardHeader
          title={t.results.runwayEstimatesTitle}
          subtitle={results.runway.optimistic === results.runway.realistic && results.runway.realistic === results.runway.pessimistic
            ? undefined
            : t.results.runwayEstimatesSubtitle}
        />
        <CardContent>
          {results.runway.optimistic === results.runway.realistic && results.runway.realistic === results.runway.pessimistic ? (
            <div className="runway-unified">
              <span className="runway-unified__value">
                {fmtMonths(results.runway.realistic)}
              </span>
              <p className="runway-unified__desc">
                {t.results.runwayUnifiedDesc}
              </p>
              <p className="runway-unified__note">
                {t.results.runwayUnifiedNote}
              </p>
            </div>
          ) : (
            <>
              <div className="runway-estimates">
                <div className="runway-estimate">
                  <span className="runway-estimate__label">{t.results.bestCase}</span>
                  <span className="runway-estimate__value runway-estimate__value--optimistic">
                    {fmtMonths(results.runway.optimistic)}
                  </span>
                  <span className="runway-estimate__desc">{t.results.bestCaseDesc}</span>
                </div>
                <div className="runway-estimate runway-estimate--highlight">
                  <span className="runway-estimate__label">{t.results.realistic}</span>
                  <span className="runway-estimate__value">
                    {fmtMonths(results.runway.realistic)}
                  </span>
                  <span className="runway-estimate__desc">{t.results.realisticDesc}</span>
                </div>
                <div className="runway-estimate">
                  <span className="runway-estimate__label">{t.results.worstCase}</span>
                  <span className="runway-estimate__value runway-estimate__value--pessimistic">
                    {fmtMonths(results.runway.pessimistic)}
                  </span>
                  <span className="runway-estimate__desc">{t.results.worstCaseDesc}</span>
                </div>
              </div>
              <p className="runway-estimates__helper">
                {t.results.runwayHelper}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Cash Flow */}
      <Card>
        <CardHeader
          title={t.results.cashFlowTitle}
          subtitle={results.monthlyCashFlow.optimistic === results.monthlyCashFlow.realistic && results.monthlyCashFlow.realistic === results.monthlyCashFlow.pessimistic
            ? undefined
            : t.results.cashFlowSubtitle}
        />
        <CardContent>
          {results.monthlyCashFlow.optimistic === results.monthlyCashFlow.realistic && results.monthlyCashFlow.realistic === results.monthlyCashFlow.pessimistic ? (
            <div className="cashflow-unified">
              <span className={`cashflow-unified__value ${results.monthlyCashFlow.realistic >= 0 ? 'positive' : 'negative'}`}>
                {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                {formatMoney(results.monthlyCashFlow.realistic)}
              </span>
              <p className="cashflow-unified__desc">
                {t.results.cashFlowUnifiedDesc}
              </p>
              <p className="cashflow-unified__note">
                {t.results.cashFlowUnifiedNote}
              </p>
            </div>
          ) : (
            <div className="cash-flow">
              <div className="cash-flow__row">
                <span>{t.results.bestCase}</span>
                <span className={results.monthlyCashFlow.optimistic >= 0 ? 'positive' : 'negative'}>
                  {results.monthlyCashFlow.optimistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.optimistic)}
                </span>
              </div>
              <div className="cash-flow__row cash-flow__row--main">
                <span>{t.results.realistic}</span>
                <span className={results.monthlyCashFlow.realistic >= 0 ? 'positive' : 'negative'}>
                  {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.realistic)}
                </span>
              </div>
              <div className="cash-flow__row">
                <span>{t.results.worstCase}</span>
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
            {t.results.compareThis}
          </button>
          <button className="results-action-btn results-action-btn--ghost" onClick={() => navigate('/scenarios')}>
            {t.results.tryAnother}
          </button>
        </div>

      </div>
    </div>
  );
}
