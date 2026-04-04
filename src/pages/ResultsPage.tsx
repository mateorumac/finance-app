import { useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';
import { useAppData } from '../context/AppDataContext';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { ScenarioHealthCard, Button } from '../components/ui';
import { calculateScenarioResults, calculateMonthlyExpenses, calculateMonthlyIncome, calculateAvailableFunds, calculateRunway, determineZone } from '../utils/calculations';
import type { ZoneType } from '../types';
import { ZONE_COLORS } from '../constants';
import './ResultsPage.css';

/** Compound growth projection: lump sum + optional monthly contributions */
function projectValue(principal: number, monthly: number, annualRate: number, years: number): number {
  const n = years * 12;
  const r = annualRate / 12;
  const fvLump = principal * Math.pow(1 + annualRate, years);
  const fvMonthly = monthly > 0
    ? (Math.abs(r) < 0.0001 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r))
    : 0;
  return fvLump + fvMonthly;
}

function InfoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </svg>
  );
}

export function ResultsPage() {
  const { scenarioId } = useParams<{ scenarioId: string }>();
  const navigate = useNavigate();
  const { getScenario, getSnapshot } = useAppData();
  const { t, lang } = useTranslation();
  const { formatMoney } = useSettings();

  const fmtMonths = (m: number): string => {
    if (m === Infinity) return t.results.indefinite;
    if (m >= 12) return t.snapshot.runwayYears.replace('{n}', (m / 12).toFixed(1));
    return t.snapshot.runwayMonths.replace('{n}', String(Math.round(m)));
  };

  // "Neograničeno" is wider than other values in the segment grid.
  // Reduce font size slightly only for that case to prevent column overflow.
  const segmentValueClass = (m: number) =>
    lang === 'hr' && m === Infinity
      ? 'results-segment__value results-segment__value--long'
      : 'results-segment__value';

  const scenario = scenarioId ? getScenario(scenarioId) : undefined;
  const snapshot = scenario ? getSnapshot(scenario.snapshotId) : undefined;

  const results = useMemo(() => {
    if (!snapshot || !scenario) return null;
    return scenario.results ?? calculateScenarioResults(snapshot, scenario);
  }, [snapshot, scenario]);

  // Invest scenario: liquidity impact + monthly investing metrics
  // Must be declared before the early return to satisfy Rules of Hooks
  const isInvestScenario = scenario?.type === 'invest';
  const investMetrics = useMemo(() => {
    if (!isInvestScenario || !scenario || !snapshot) return null;

    // Liquidity impact (one-time)
    const amount = (scenario.adjustments.investments ?? 0) - (snapshot.investments ?? 0);
    const liquidAfter = scenario.adjustments.liquidSavings ?? 0;
    const monthlyExpenses = calculateMonthlyExpenses(snapshot, 'realistic');
    const bufferMonths = monthlyExpenses > 0 ? liquidAfter / monthlyExpenses : Infinity;
    const assessment: 'safe' | 'borderline' | 'risky' =
      bufferMonths >= 6 ? 'safe' : bufferMonths >= 3 ? 'borderline' : 'risky';

    // Monthly investing impact
    const monthlyInvestment = scenario.adjustments.monthlyInvestment ?? 0;

    return { amount, liquidAfter, bufferMonths, assessment, monthlyInvestment };
  }, [isInvestScenario, scenario, snapshot]);

  const investInterpretation = useMemo(() => {
    if (!isInvestScenario || !scenario || !snapshot || !results) return null;

    const savingsBefore = snapshot.liquidSavings;
    const savingsAfter = scenario.adjustments.liquidSavings ?? savingsBefore;
    const runwayBefore = calculateRunway(snapshot, 'realistic');
    const runwayAfter = results.runway.realistic;
    const bufferStaysSafe = results.zone === 'safe';

    // FI crossover: years until portfolio returns sustain current annual expenses at 7%
    const portfolio = scenario.adjustments.investments ?? 0;
    const annualExpenses = calculateMonthlyExpenses(snapshot, 'realistic') * 12;
    const crossoverYears = portfolio > 0 && annualExpenses > 0
      ? Math.log(1 + annualExpenses / portfolio) / Math.log(1.07)
      : null;

    return { savingsBefore, savingsAfter, runwayBefore, runwayAfter, bufferStaysSafe, crossoverYears };
  }, [isInvestScenario, scenario, snapshot, results]);

  const isQuitScenario = scenario?.type === 'quit';
  const quitInterpretation = useMemo(() => {
    if (!isQuitScenario || !results) return null;
    return {
      runway: results.runway.realistic,
      breakEvenIncome: Math.abs(results.monthlyCashFlow.realistic),
      zone: results.zone,
    };
  }, [isQuitScenario, results]);

  const isEmergencyScenario = scenario?.type === 'emergency';
  const emergencyInterpretation = useMemo(() => {
    if (!isEmergencyScenario || !snapshot || !scenario || !results) return null;
    const savingsBefore = snapshot.liquidSavings;
    // emergency stores the post-expense absolute value in adjustments.liquidSavings
    const savingsAfter = scenario.adjustments.liquidSavings ?? savingsBefore;
    const amount = savingsBefore - savingsAfter;
    const runwayBefore = calculateRunway(snapshot, 'realistic');
    const cashFlow = results.monthlyCashFlow.realistic;
    const canAbsorb = cashFlow > 0;
    const recoveryMonths = canAbsorb && amount > 0 ? Math.round(amount / cashFlow) : null;
    return { savingsBefore, savingsAfter, runwayBefore, runwayAfter: results.runway.realistic, canAbsorb, recoveryMonths };
  }, [isEmergencyScenario, snapshot, scenario, results]);

  const isCutScenario = scenario?.type === 'reduce';
  const cutInterpretation = useMemo(() => {
    if (!isCutScenario || !snapshot || !scenario || !results) return null;
    const runwayBefore = calculateRunway(snapshot, 'realistic');
    const zoneBefore = determineZone(runwayBefore);
    const zoneRank: Record<ZoneType, number> = { safe: 4, caution: 3, stress: 2, critical: 1 };
    const zoneImproved = zoneRank[results.zone] > zoneRank[zoneBefore];

    // Actual savings amounts per cost type
    const origFixed = (snapshot.fixedCosts.min + snapshot.fixedCosts.max) / 2;
    const origVar = (snapshot.variableCosts.min + snapshot.variableCosts.max) / 2;
    const adjFixed = scenario.adjustments.fixedCosts;
    const adjVar = scenario.adjustments.variableCosts;
    const newFixed = adjFixed ? (adjFixed.min + adjFixed.max) / 2 : origFixed;
    const newVar = adjVar ? (adjVar.min + adjVar.max) / 2 : origVar;
    const fixedSaving = Math.round(origFixed - newFixed);
    const varSaving = Math.round(origVar - newVar);

    let toNextZoneAmount: number | null = null;
    if (!zoneImproved && results.zone !== 'safe') {
      const nextZoneThreshold: Partial<Record<ZoneType, keyof typeof results.zoneThresholds>> = {
        critical: 'stress', stress: 'caution', caution: 'safe',
      };
      const thresholdKey = nextZoneThreshold[results.zone];
      const cashFlow = results.monthlyCashFlow.realistic;
      const availableFunds = results.exportModel?.availableFunds ?? 0;
      if (thresholdKey && cashFlow < 0 && availableFunds > 0) {
        const targetBurn = availableFunds / results.zoneThresholds[thresholdKey];
        const extra = Math.abs(cashFlow) - targetBurn;
        toNextZoneAmount = extra > 0 ? Math.ceil(extra / 50) * 50 : null;
      }
    }

    return {
      runwayBefore, runwayAfter: results.runway.realistic,
      zoneImproved, toNextZoneAmount, fixedSaving, varSaving,
      nextZone: !zoneImproved && results.zone !== 'safe'
        ? ({ critical: 'stress', stress: 'caution', caution: 'safe' } as Partial<Record<ZoneType, ZoneType>>)[results.zone] ?? null
        : null,
    };
  }, [isCutScenario, snapshot, scenario, results]);

  const isReduceHoursScenario = scenario?.type === 'reduce-hours';
  const isFreelanceScenario = scenario?.type === 'freelance';
  const isRaiseScenario = scenario?.type === 'raise';
  const raiseGapAmount = isRaiseScenario && snapshot
    ? Math.round(calculateMonthlyExpenses(snapshot, 'realistic'))
    : null;

  const isInflationScenario = scenario?.type === 'inflation';
  const inflationInterpretation = useMemo(() => {
    if (!isInflationScenario || !snapshot || !results) return null;

    // Track 1 (no wage growth) = results.runway.realistic already computed
    const runwayBefore = calculateRunway(snapshot, 'realistic');
    const runwayNoGrowth = results.runway.realistic;

    // Monthly cost impact: expenses after inflation minus baseline
    const expensesBefore = calculateMonthlyExpenses(snapshot, 'realistic');
    // Inflate income by 3% and recalculate runway against inflated expenses
    const incomeBase = calculateMonthlyIncome(snapshot, 'realistic');
    const incomeWithGrowth = incomeBase * 1.03;
    // Inflated expenses: use midpoint of adjusted fixed + variable + unchanged debt
    const adjFixed = scenario?.adjustments.fixedCosts;
    const adjVar = scenario?.adjustments.variableCosts;
    const fixedAfter = adjFixed ? (adjFixed.min + adjFixed.max) / 2 : (snapshot.fixedCosts.min + snapshot.fixedCosts.max) / 2;
    const varAfter = adjVar ? (adjVar.min + adjVar.max) / 2 : (snapshot.variableCosts.min + snapshot.variableCosts.max) / 2;
    const debtMid = (snapshot.monthlyDebtPayment.min + snapshot.monthlyDebtPayment.max) / 2;
    const expensesAfter = fixedAfter + varAfter + debtMid;
    const monthlyCostImpact = Math.round(expensesAfter - expensesBefore);

    // Track 2: cash flow with wage growth vs inflated expenses
    const cashFlowWithGrowth = incomeWithGrowth - expensesAfter;
    const availableFunds = calculateAvailableFunds(snapshot);
    const runwayWithGrowth = cashFlowWithGrowth >= 0
      ? Infinity
      : Math.max(0, availableFunds / Math.abs(cashFlowWithGrowth));

    return { runwayBefore, runwayNoGrowth, runwayWithGrowth, monthlyCostImpact };
  }, [isInflationScenario, snapshot, scenario, results]);

  const isBuyScenario = scenario?.type === 'buy';
  const buyShowFinancedNote = isBuyScenario && (scenario?.adjustments.monthlyExpenseChange ?? 0) > 0;

  const isPayDebtScenario = scenario?.type === 'pay-debt';
  const payDebtInterpretation = useMemo(() => {
    if (!isPayDebtScenario || !snapshot || !scenario || !results) return null;
    const savingsBefore = snapshot.liquidSavings;
    const savingsAfter = scenario.adjustments.liquidSavings ?? savingsBefore;
    const payoffAmount = savingsBefore - savingsAfter;
    if (payoffAmount <= 0) return null;

    const origDebt = (snapshot.monthlyDebtPayment.min + snapshot.monthlyDebtPayment.max) / 2;
    const adj = scenario.adjustments.monthlyDebtPayment;
    const newDebt = adj ? (adj.min + adj.max) / 2 : origDebt;
    const monthlySaving = Math.round(origDebt - newDebt);
    const breakevenMonths = monthlySaving > 0 ? Math.round(payoffAmount / monthlySaving) : null;

    return {
      savingsBefore,
      savingsAfter,
      runwayBefore: calculateRunway(snapshot, 'realistic'),
      runwayAfter: results.runway.realistic,
      monthlySaving,
      breakevenMonths,
      isQuickBreakeven: breakevenMonths !== null && breakevenMonths < 12,
    };
  }, [isPayDebtScenario, snapshot, scenario, results]);

  useEffect(() => {
    if (!scenario || !results) return;
    trackEvent('results_viewed', {
      scenario_type: scenario.type,
      zone: results.zone,
      runway_months: results.runway.realistic === Infinity ? null : Math.round(results.runway.realistic),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  if (!scenario || !snapshot || !results) {
    return (
      <div className="results-page">
        <div className="page-content results-empty">
          <h2>{t.results.notFoundTitle}</h2>
          <p>{t.results.notFoundDesc}</p>
          <button className="results-back-inline" onClick={() => navigate('/scenarios')}>
            {t.results.backToScenarios}
          </button>
        </div>
      </div>
    );
  }

  const zoneColors = ZONE_COLORS[results.zone];
  const runwayRealistic = results.runway.realistic;
  const isInfinite = runwayRealistic === Infinity;
  const isNegativeCashFlow = results.monthlyCashFlow.realistic < 0;

  const zoneLabel = ({
    safe: t.health.zoneSafe,
    caution: t.health.zoneCaution,
    stress: t.health.zoneStress,
    critical: t.health.zoneCritical,
  } as Record<string, string>)[results.zone];

  const zoneTagline =
    results.zone === 'safe'
      ? t.results.zoneSafeBase +
        (isInfinite
          ? t.results.zoneSafeInfinite
          : t.results.zoneSafeFinite.replace('{runway}', fmtMonths(runwayRealistic)))
      : results.zone === 'caution'
        ? t.results.zoneCaution.replace('{runway}', fmtMonths(runwayRealistic))
        : results.zone === 'stress'
          ? t.results.zoneStress.replace('{runway}', fmtMonths(runwayRealistic))
          : t.results.zoneCritical.replace('{runway}', fmtMonths(runwayRealistic));

  const isUnifiedRunway =
    results.runway.optimistic === results.runway.realistic &&
    results.runway.realistic === results.runway.pessimistic;

  // All three scenarios are unlimited — section adds no information
  const allRunwayInfinite = isUnifiedRunway && results.runway.realistic === Infinity;

  // Outcome insight
  const gainMonths = !isUnifiedRunway
    ? (results.runway.optimistic === Infinity && results.runway.realistic !== Infinity
        ? Infinity
        : Math.floor(results.runway.optimistic - results.runway.realistic))
    : 0;

  const spectrumInsight = isUnifiedRunway
    ? t.results.runwaySpectrumInsightSame
    : gainMonths === Infinity
      ? t.results.runwaySpectrumInsightInfinite
      : gainMonths === 1
        ? t.results.runwaySpectrumInsightGainOne
        : gainMonths > 0
          ? t.results.runwaySpectrumInsightGain.replace('{n}', String(gainMonths))
          : t.results.runwaySpectrumInsightSame;

  const isUnifiedCashFlow =
    results.monthlyCashFlow.optimistic === results.monthlyCashFlow.realistic &&
    results.monthlyCashFlow.realistic === results.monthlyCashFlow.pessimistic;

  const heroStyle = {
    '--zone-color': zoneColors.text,
    '--zone-bg': zoneColors.bg,
    '--zone-border': zoneColors.border,
  } as React.CSSProperties;

  return (
    <div className="results-page" style={heroStyle}>

      {/* ── Hero ── */}
      <div className="results-hero">
        <div className="results-hero__glow" aria-hidden="true" />
        <div className="results-hero__glow results-hero__glow--secondary" aria-hidden="true" />

        <div className="results-hero__inner">
          <div className="results-hero__badge">
            <span className="results-hero__badge-dot" />
            <span className="results-hero__badge-text">{zoneLabel}</span>
          </div>

          <p className="results-hero__eyebrow">{t.results.yourRunway}</p>
          <p className="results-hero__number">{fmtMonths(runwayRealistic)}</p>
          <p className="results-hero__what-label">{t.results.whatThisMeans}</p>
          <p className="results-hero__tagline">{zoneTagline}</p>
        </div>

        <div className="results-hero__fade" aria-hidden="true" />
      </div>

      {/* ── Content ── */}
      <div className="results-stream page-content">

        {/* Negative cash flow warning — always directly below hero */}
        {isNegativeCashFlow && (
          <div className="results-notice">
            <span className="results-notice__icon"><InfoIcon /></span>
            <div>
              <p className="results-notice__title">{t.results.cashFlowNegTitle}</p>
              <p className="results-notice__desc">{t.results.cashFlowNegDesc}</p>
            </div>
          </div>
        )}

        {/* ScenarioHealthCard — before data for standard scenarios, after for invest */}
        {!isInvestScenario && <ScenarioHealthCard snapshot={snapshot} scenario={scenario} />}

        {/* ── Secondary data ── */}
        <div className={`results-data${isInvestScenario && !isNegativeCashFlow ? ' results-data--no-alert' : ''}`}>

          {/* ── INVEST ORDER: returns → liquidity → monthly → cash flow → runway ── */}

          {/* 1. Potential returns — the hook: show upside first */}
          {isInvestScenario && investMetrics && (investMetrics.amount > 0 || investMetrics.monthlyInvestment > 0) && (() => {
            const YEARS = 5;
            const { amount, monthlyInvestment } = investMetrics;
            const totalInvested = amount + monthlyInvestment * 12 * YEARS;
            const outcomes = [
              { key: 'good', rate: 0.07,  label: t.results.investReturnsGoodLabel, rateLabel: t.results.investReturnsGoodRate },
              { key: 'avg',  rate: 0.035, label: t.results.investReturnsAvgLabel,  rateLabel: t.results.investReturnsAvgRate  },
              { key: 'poor', rate: -0.01, label: t.results.investReturnsPoorLabel, rateLabel: t.results.investReturnsPoorRate },
            ] as const;
            return (
              <div className="results-invest-returns">
                <p className="results-data__label">{t.results.investReturnsTitle}</p>
                <p className="results-data__subtitle">{t.results.investReturnsSubtitle}</p>
                <div className="results-invest-returns__total">
                  <span className="results-data__row-label">{t.results.investReturnsTotalLabel}</span>
                  <span className="results-data__row-value">{formatMoney(Math.round(totalInvested))}</span>
                </div>
                <div className="results-invest-returns__grid">
                  {outcomes.map(({ key, rate, label, rateLabel }) => {
                    const value = projectValue(amount, monthlyInvestment, rate, YEARS);
                    const delta = value - totalInvested;
                    return (
                      <div key={key} className={`results-invest-returns__outcome results-invest-returns__outcome--${key}`}>
                        <span className="results-invest-returns__outcome-label">{label}</span>
                        <span className="results-invest-returns__outcome-value">{formatMoney(Math.round(value))}</span>
                        <span className="results-invest-returns__outcome-rate">{rateLabel}</span>
                        <span className="results-invest-returns__outcome-delta">
                          {delta >= 0 ? '+' : ''}{formatMoney(Math.round(delta))}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="results-invest-returns__note">{t.results.investReturnsNote}</p>
              </div>
            );
          })()}

          {/* 2. Liquidity impact — what the user gives up */}
          {isInvestScenario && investMetrics && (
            <div className="results-invest-section">
              <p className="results-data__label">{t.results.investCardTitle}</p>
              <p className="results-data__subtitle">{t.results.investCardSubtitle}</p>
              <div className="results-data__rows">
                <div className="results-data__row">
                  <span className="results-data__row-label">{t.results.investedAmount}</span>
                  <span className="results-data__row-value">
                    {formatMoney(investMetrics.amount)}
                  </span>
                </div>
                <div className="results-data__row results-data__row--primary">
                  <span className="results-data__row-label">{t.results.investLiquidAfter}</span>
                  <span className="results-data__row-value">
                    {formatMoney(investMetrics.liquidAfter)}
                  </span>
                </div>
                <div className="results-data__row">
                  <span className="results-data__row-label">{t.results.investBufferLabel}</span>
                  <span className="results-data__row-value">
                    {investMetrics.bufferMonths === Infinity
                      ? t.results.indefinite
                      : `${Math.round(investMetrics.bufferMonths)} ${t.results.investBufferUnit}`}
                  </span>
                </div>
              </div>
              <div className={`results-invest-assessment results-invest-assessment--${investMetrics.assessment}`}>
                {t.results[`investAssessment${investMetrics.assessment.charAt(0).toUpperCase() + investMetrics.assessment.slice(1)}` as keyof typeof t.results]}
              </div>
            </div>
          )}

          {/* 3. Monthly investing — ongoing contribution and its effect */}
          {isInvestScenario && investMetrics && investMetrics.monthlyInvestment > 0 && (() => {
            const netCashFlow = results.monthlyCashFlow.realistic;
            const sustainability: 'safe' | 'tight' | 'risky' =
              netCashFlow >= 0 ? 'safe'
              : results.runway.realistic > 12 ? 'tight'
              : 'risky';
            const sustainabilityText = sustainability === 'safe'
              ? t.results.investSustainableSafe
              : sustainability === 'tight'
                ? t.results.investSustainableTight.replace('{runway}', fmtMonths(results.runway.realistic))
                : t.results.investSustainableRisky;
            return (
              <div className="results-invest-section results-invest-monthly-section">
                <p className="results-data__label">{t.results.investMonthlyTitle}</p>
                <p className="results-data__subtitle">{t.results.investMonthlySubtitle}</p>
                <div className="results-data__rows">
                  <div className="results-data__row">
                    <span className="results-data__row-label">{t.results.investMonthlyAmount}</span>
                    <span className="results-data__row-value">
                      {formatMoney(investMetrics.monthlyInvestment)}
                    </span>
                  </div>
                  <div className="results-data__row results-data__row--primary">
                    <span className="results-data__row-label">{t.results.investMonthlyCashFlow}</span>
                    <span className={`results-data__row-value ${netCashFlow >= 0 ? 'results-data__row-value--pos' : 'results-data__row-value--neg'}`}>
                      {netCashFlow >= 0 ? '+' : ''}{formatMoney(netCashFlow)}
                    </span>
                  </div>
                </div>
                <div className={`results-invest-assessment results-invest-assessment--${sustainability}`}>
                  {sustainabilityText}
                </div>
              </div>
            );
          })()}

          {/* Runway estimates — non-invest only: stays inside results-data (original position) */}
          {!isInvestScenario && !allRunwayInfinite && <div className="results-runway-section">
            <p className="results-data__label">{t.results.runwayEstimatesTitle}</p>
            <p className="results-data__subtitle">{t.results.runwayEstimatesSubtitle}</p>
            {isUnifiedRunway ? (
              <div className="results-data__unified">
                <span className={`results-data__big results-data__big--${results.zone}`}>
                  {fmtMonths(results.runway.realistic)}
                </span>
                <span className="results-data__unified-note">
                  {results.zone === 'safe'
                    ? t.results.runwayUnifiedDescSafe
                    : results.zone === 'caution'
                      ? t.results.runwayUnifiedDescCaution
                      : t.results.runwayUnifiedDescStress}
                </span>
              </div>
            ) : (
              <>
                <div className="results-segments">
                  <div className="results-segment results-segment--best">
                    <span className="results-segment__case">{t.results.bestCase}</span>
                    <span className={segmentValueClass(results.runway.optimistic)}>{fmtMonths(results.runway.optimistic)}</span>
                  </div>
                  <div className="results-segment results-segment--realistic">
                    <span className="results-segment__case">{t.results.realistic}</span>
                    <span className={segmentValueClass(results.runway.realistic)}>{fmtMonths(results.runway.realistic)}</span>
                  </div>
                  <div className="results-segment results-segment--worst">
                    <span className="results-segment__case">{t.results.worstCase}</span>
                    <span className={segmentValueClass(results.runway.pessimistic)}>{fmtMonths(results.runway.pessimistic)}</span>
                  </div>
                </div>
                <p className="results-segments__insight">{spectrumInsight}</p>
              </>
            )}
          </div>}

          {/* 4. Monthly cash flow */}
          <div className="results-cashflow-card">
            <p className="results-data__label">{t.results.cashFlowTitle}</p>
            <p className="results-data__subtitle">{t.results.cashFlowSubtitle}</p>

            {isUnifiedCashFlow ? (
              <div className="results-data__unified">
                <span className={`results-data__big ${results.monthlyCashFlow.realistic >= 0 ? 'results-data__big--pos' : 'results-data__big--neg'}`}>
                  {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                  {formatMoney(results.monthlyCashFlow.realistic)}
                </span>
                <span className="results-data__unified-note">{t.results.cashFlowUnifiedDesc}</span>
              </div>
            ) : (
              <div className="results-data__rows">
                <div className="results-data__row">
                  <span className="results-data__row-label">{t.results.bestCase}</span>
                  <span className={`results-data__row-value ${results.monthlyCashFlow.optimistic >= 0 ? 'results-data__row-value--pos' : 'results-data__row-value--neg'}`}>
                    {results.monthlyCashFlow.optimistic >= 0 ? '+' : ''}
                    {formatMoney(results.monthlyCashFlow.optimistic)}
                  </span>
                </div>
                <div className="results-data__row results-data__row--primary">
                  <span className="results-data__row-label">{t.results.realistic}</span>
                  <span className={`results-data__row-value ${results.monthlyCashFlow.realistic >= 0 ? 'results-data__row-value--pos' : 'results-data__row-value--neg'}`}>
                    {results.monthlyCashFlow.realistic >= 0 ? '+' : ''}
                    {formatMoney(results.monthlyCashFlow.realistic)}
                  </span>
                </div>
                <div className="results-data__row">
                  <span className="results-data__row-label">{t.results.worstCase}</span>
                  <span className={`results-data__row-value ${results.monthlyCashFlow.pessimistic >= 0 ? 'results-data__row-value--pos' : 'results-data__row-value--neg'}`}>
                    {results.monthlyCashFlow.pessimistic >= 0 ? '+' : ''}
                    {formatMoney(results.monthlyCashFlow.pessimistic)}
                  </span>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* ScenarioHealthCard — after data sections for invest scenario */}
        {isInvestScenario && (
          <div className="results-invest-health-gap">
            <ScenarioHealthCard snapshot={snapshot} scenario={scenario} />
          </div>
        )}

        {/* Runway estimates — invest only: placed last before CTA, after ScenarioHealthCard */}
        {isInvestScenario && !allRunwayInfinite && <div className="results-runway-section">
          <p className="results-data__label">{t.results.runwayEstimatesTitle}</p>
          <p className="results-data__subtitle">{t.results.runwayEstimatesSubtitle}</p>

          {isUnifiedRunway ? (
            <div className="results-data__unified">
              <span className={`results-data__big results-data__big--${results.zone}`}>
                {fmtMonths(results.runway.realistic)}
              </span>
              <span className="results-data__unified-note">
                {results.zone === 'safe'
                  ? t.results.runwayUnifiedDescSafe
                  : results.zone === 'caution'
                    ? t.results.runwayUnifiedDescCaution
                    : t.results.runwayUnifiedDescStress}
              </span>
            </div>
          ) : (
            <>
              <div className="results-segments">
                <div className="results-segment results-segment--best">
                  <span className="results-segment__case">{t.results.bestCase}</span>
                  <span className={segmentValueClass(results.runway.optimistic)}>{fmtMonths(results.runway.optimistic)}</span>
                </div>
                <div className="results-segment results-segment--realistic">
                  <span className="results-segment__case">{t.results.realistic}</span>
                  <span className={segmentValueClass(results.runway.realistic)}>{fmtMonths(results.runway.realistic)}</span>
                </div>
                <div className="results-segment results-segment--worst">
                  <span className="results-segment__case">{t.results.worstCase}</span>
                  <span className={segmentValueClass(results.runway.pessimistic)}>{fmtMonths(results.runway.pessimistic)}</span>
                </div>
              </div>
              <p className="results-segments__insight">{spectrumInsight}</p>
            </>
          )}
        </div>}

        {/* ── Start investing: interpretation block ── */}
        {investInterpretation && (() => {
          const { savingsBefore, savingsAfter, runwayBefore, runwayAfter, bufferStaysSafe, crossoverYears } = investInterpretation;
          return (
            <>
              <p className="results-insight">
                {bufferStaysSafe ? t.results.investVerdictSafe : t.results.investVerdictCaution}
              </p>
              <div className="results-interpretation">
                <div className="results-interpretation__rows">
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.investSavingsLabel}</span>
                    <span className="results-interpretation__row-value">
                      {savingsBefore === savingsAfter
                        ? formatMoney(savingsAfter)
                        : `${formatMoney(savingsBefore)} → ${formatMoney(savingsAfter)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.investRunwayLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {runwayBefore === runwayAfter
                        ? fmtMonths(runwayAfter)
                        : `${fmtMonths(runwayBefore)} → ${fmtMonths(runwayAfter)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row results-interpretation__row--separator">
                    <span className="results-interpretation__row-label">{t.results.investCrossoverLabel}</span>
                    <span className="results-interpretation__row-value">
                      {crossoverYears !== null
                        ? t.results.investCrossoverValue.replace('{n}', Math.round(crossoverYears).toString())
                        : t.results.investCrossoverNone}
                    </span>
                  </div>
                </div>
                {!bufferStaysSafe && (
                  <p className="results-interpretation__recovery">{t.results.investFrameCaution}</p>
                )}
              </div>
            </>
          );
        })()}

        {/* ── Emergency expense interpretation block ── */}
        {emergencyInterpretation && (
          <>
            <p className="results-insight">
              {emergencyInterpretation.canAbsorb ? t.results.emergencyVerdictAbsorb : t.results.emergencyVerdictBuffer}
            </p>
            <div className="results-interpretation">
              <div className="results-interpretation__rows">
                <div className="results-interpretation__row">
                  <span className="results-interpretation__row-label">{t.results.emergencySavingsLabel}</span>
                  <span className="results-interpretation__row-value">
                    {emergencyInterpretation.savingsBefore === emergencyInterpretation.savingsAfter
                      ? formatMoney(emergencyInterpretation.savingsAfter)
                      : `${formatMoney(emergencyInterpretation.savingsBefore)} → ${formatMoney(emergencyInterpretation.savingsAfter)}`}
                  </span>
                </div>
                <div className="results-interpretation__row">
                  <span className="results-interpretation__row-label">{t.results.emergencyRunwayLabel}</span>
                  <span className="results-interpretation__row-value">
                    {emergencyInterpretation.runwayBefore === emergencyInterpretation.runwayAfter
                      ? fmtMonths(emergencyInterpretation.runwayAfter)
                      : `${fmtMonths(emergencyInterpretation.runwayBefore)} → ${fmtMonths(emergencyInterpretation.runwayAfter)}`}
                  </span>
                </div>
              </div>
              <p className="results-interpretation__recovery">
                {t.results.emergencyRecoveryLabel}:{' '}
                {emergencyInterpretation.canAbsorb
                  ? t.results.emergencyRecoveryMonths.replace('{n}', String(emergencyInterpretation.recoveryMonths))
                  : t.results.emergencyRecoveryNotAuto}
              </p>
            </div>
          </>
        )}

        {/* ── Quit job interpretation block ── */}
        {quitInterpretation && (() => {
          const { runway, breakEvenIncome, zone } = quitInterpretation;
          const verdict =
            zone === 'safe' ? t.results.quitVerdictSafe
            : zone === 'caution' ? t.results.quitVerdictCaution
            : t.results.quitVerdictStress.replace('{n}', fmtMonths(runway));
          return (
            <>
              <p className="results-insight">{verdict}</p>
              <div className="results-interpretation">
                <div className="results-interpretation__rows">
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.quitSavingsLabel}</span>
                    <span className="results-interpretation__row-value">{t.results.quitSavingsUnchanged}</span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.quitRunwayLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {fmtMonths(runway)}
                    </span>
                  </div>
                  <div className="results-interpretation__row results-interpretation__row--separator">
                    <span className="results-interpretation__row-label">{t.results.quitBreakEvenLabel}</span>
                    <span className="results-interpretation__row-value">
                      {t.results.quitBreakEvenValue.replace('{amount}', formatMoney(Math.round(breakEvenIncome)))}
                    </span>
                  </div>
                </div>
              </div>
            </>
          );
        })()}

        {/* ── Cut expenses interpretation block ── */}
        {cutInterpretation && (() => {
          const { runwayBefore, runwayAfter, zoneImproved, toNextZoneAmount, nextZone, fixedSaving, varSaving } = cutInterpretation;
          const verdict = zoneImproved ? t.results.cutVerdictImproved : t.results.cutVerdictSame;
          const nextZoneLabel = nextZone ? ({
            stress: t.health.zoneStress,
            caution: t.health.zoneCaution,
            safe: t.health.zoneSafe,
          } as Record<string, string>)[nextZone] : '';
          const toNextZoneText = !zoneImproved && toNextZoneAmount
            ? t.results.cutToNextZone.replace('{zone}', nextZoneLabel).replace('{amount}', formatMoney(toNextZoneAmount))
            : null;
          return (
            <>
              <p className="results-insight">{verdict}</p>
              <div className="results-interpretation">
                <div className="results-interpretation__rows">
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.cutSavingsLabel}</span>
                    <span className="results-interpretation__row-value">{t.results.cutSavingsUnchanged}</span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.cutRunwayLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {runwayBefore === runwayAfter
                        ? fmtMonths(runwayAfter)
                        : `${fmtMonths(runwayBefore)} → ${fmtMonths(runwayAfter)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row results-interpretation__row--separator">
                    <span className="results-interpretation__row-label">{t.results.cutVarCostsLabel}</span>
                    <span className="results-interpretation__row-value">
                      {t.results.cutCostReductionValue.replace('{amount}', formatMoney(varSaving))}
                    </span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.cutFixedCostsLabel}</span>
                    <span className="results-interpretation__row-value">
                      {t.results.cutCostReductionValue.replace('{amount}', formatMoney(fixedSaving))}
                    </span>
                  </div>
                </div>
                {toNextZoneText && (
                  <p className="results-interpretation__recovery">{toNextZoneText}</p>
                )}
              </div>
            </>
          );
        })()}

        {/* ── Pay off debt interpretation block ── */}
        {payDebtInterpretation && (() => {
          const { savingsBefore, savingsAfter, runwayBefore, runwayAfter, monthlySaving, breakevenMonths, isQuickBreakeven } = payDebtInterpretation;
          const verdict = isQuickBreakeven ? t.results.payDebtVerdictQuick : t.results.payDebtVerdictSlow;
          return (
            <>
              <p className="results-insight">{verdict}</p>
              <div className="results-interpretation">
                <div className="results-interpretation__rows">
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.payDebtSavingsLabel}</span>
                    <span className="results-interpretation__row-value">
                      {savingsBefore === savingsAfter
                        ? formatMoney(savingsAfter)
                        : `${formatMoney(savingsBefore)} → ${formatMoney(savingsAfter)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.payDebtRunwayLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {runwayBefore === runwayAfter
                        ? fmtMonths(runwayAfter)
                        : `${fmtMonths(runwayBefore)} → ${fmtMonths(runwayAfter)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row results-interpretation__row--separator">
                    <span className="results-interpretation__row-label">{t.results.payDebtMonthlySavingLabel}</span>
                    <span className="results-interpretation__row-value">
                      {monthlySaving > 0
                        ? t.results.payDebtMonthlySavingValue.replace('{amount}', formatMoney(monthlySaving))
                        : t.results.payDebtNoChange}
                    </span>
                  </div>
                </div>
                {breakevenMonths !== null && monthlySaving > 0 && (
                  <p className="results-interpretation__recovery">
                    {t.results.payDebtBreakevenText.replace('{n}', fmtMonths(breakevenMonths))}
                  </p>
                )}
              </div>
            </>
          );
        })()}

        {/* inflation: dual-track interpretation block */}
        {isInflationScenario && inflationInterpretation && (() => {
          const { runwayBefore, runwayNoGrowth, runwayWithGrowth, monthlyCostImpact } = inflationInterpretation;
          return (
            <>
              <p className="results-insight">{t.results.inflationVerdict}</p>
              <div className="results-interpretation">
                <div className="results-interpretation__rows">
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.inflationSavingsLabel}</span>
                    <span className="results-interpretation__row-value">{t.results.inflationSavingsUnchanged}</span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.inflationRunwayNoGrowthLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {runwayBefore === runwayNoGrowth
                        ? fmtMonths(runwayNoGrowth)
                        : `${fmtMonths(runwayBefore)} → ${fmtMonths(runwayNoGrowth)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row">
                    <span className="results-interpretation__row-label">{t.results.inflationRunwayWithGrowthLabel}</span>
                    <span className="results-interpretation__row-value results-interpretation__row-value--accent">
                      {runwayBefore === runwayWithGrowth
                        ? fmtMonths(runwayWithGrowth)
                        : `${fmtMonths(runwayBefore)} → ${fmtMonths(runwayWithGrowth)}`}
                    </span>
                  </div>
                  <div className="results-interpretation__row results-interpretation__row--separator">
                    <span className="results-interpretation__row-label">{t.results.inflationCostImpactLabel}</span>
                    <span className="results-interpretation__row-value">
                      {t.results.inflationCostImpactValue.replace('{amount}', formatMoney(monthlyCostImpact))}
                    </span>
                  </div>
                </div>
                <p className="results-interpretation__recovery">{t.results.inflationFrame}</p>
              </div>
            </>
          );
        })()}

        {/* new_job_raise: job gap sensitivity note */}
        {isRaiseScenario && raiseGapAmount !== null && (
          <p className="results-financed-note">
            {t.results.raiseGapNote.replace('{amount}', formatMoney(raiseGapAmount))}
          </p>
        )}

        {/* reduce_hours: work-related cost reduction note */}
        {isReduceHoursScenario && (
          <p className="results-financed-note">{t.results.reduceHoursCostNote}</p>
        )}

        {/* freelance: hidden cost assumption note */}
        {isFreelanceScenario && (
          <p className="results-financed-note">{t.results.freelanceCostNote}</p>
        )}

        {/* buy_big: financed purchase note */}
        {buyShowFinancedNote && (
          <p className="results-financed-note">{t.results.buyFinancedNote}</p>
        )}

        {/* ── Actions ── */}
        <div className="results-actions">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => { trackEvent('compare_from_results', { scenario_type: scenario.type }); navigate(`/compare/${scenarioId}`); }}
          >
            {t.results.compareThis}
          </Button>
          <button
            className="results-btn results-btn--ghost"
            onClick={() => navigate('/scenarios')}
          >
            {t.results.tryAnother}
          </button>
        </div>

      </div>
    </div>
  );
}
