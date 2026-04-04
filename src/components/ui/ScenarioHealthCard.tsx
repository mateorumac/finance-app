import { useNavigate } from 'react-router-dom';
import type { Snapshot, Scenario, ZoneType } from '../../types';
import {
  applyAdjustments,
  calculateMonthlyCashFlow,
  calculateMonthlyExpenses,
  calculateAvailableFunds,
  calculateRunway,
  determineZone,
} from '../../utils/calculations';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';
import {
  type MilestoneType,
  type HealthStrings,
  type WhatIfResult,
  buildRiskTimeline,
  buildSafeTimeline,
  buildRiskWhatIfs,
  buildSafeResilienceChecks,
} from '../../utils/healthCalculations';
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
  if (type === 'growth') {
    return <IconTrendUp className="scenario-health__icon scenario-health__icon--growth" />;
  }
  if (type === 'decline') {
    return <IconTrendDown className="scenario-health__icon scenario-health__icon--decline" />;
  }
  if (type === 'info') {
    return <IconCircleFilled className="scenario-health__icon scenario-health__icon--info" />;
  }
  return <IconCircleFilled className="scenario-health__icon" />;
}

function IconLightbulbRays() {
  return (
    <svg
      className="scenario-health__whatif-bulb-icon"
      width="30"
      height="30"
      viewBox="0 0 1707 1707"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bulb body */}
      <path
        d="m675 1424c-12 0-22-10-23-22-20-229-94-336-159-432-53-76-98-143-98-251 0-253 206-458 458-458 253 0 459 205 459 458 0 108-46 174-98 250-66 94-140 202-160 433-1 13-12 23-25 22-13-2-22-13-21-25h-310c1 12-8 23-21 25-1 0-1 0-2 0z"
        fill="#ffd15c"
      />
      {/* Base bars — 2 only, amber tinted */}
      <path
        d="m1075 1413h-443c-13 0-24-10-24-23s11-24 24-24h443c13 0 23 11 23 24s-10 23-23 23z"
        fill="#8a9baa"
      />
      <path
        d="m1075 1499h-443c-13 0-24-11-24-24 0-12 11-23 24-23h443c13 0 23 11 23 23 0 13-10 24-23 24z"
        fill="#8a9baa"
      />
      {/* Rays */}
      <path d="m853 200c-13 0-23-10-23-23v-153c0-13 10-23 23-23s24 10 24 23v153c0 13-11 23-24 23z" fill="#ffd15c" />
      <path d="m1186 290c-4 0-8-1-12-4-11-6-15-20-8-31l76-133c7-11 21-15 32-9 11 7 15 21 9 32l-77 133c-4 7-12 12-20 12z" fill="#ffd15c" />
      <path d="m1429 533c-8 0-16-4-20-12-6-11-3-25 9-32l132-76c11-7 25-3 32 8 6 12 3 26-9 32l-132 77c-4 2-8 3-12 3z" fill="#ffd15c" />
      <path d="m1671 865h-153c-13 0-23-10-23-23s10-23 23-23h153c13 0 24 10 24 23s-11 23-24 23z" fill="#ffd15c" />
      <path d="m521 290c-8 0-16-5-20-12l-77-133c-6-11-2-25 9-32 11-6 25-2 32 9l76 133c7 11 3 25-8 31-4 3-8 4-12 4z" fill="#ffd15c" />
      <path d="m277 533c-3 0-7-1-11-3l-133-77c-11-6-15-20-8-32 6-11 20-15 32-8l132 76c11 7 15 21 9 32-5 8-12 12-21 12z" fill="#ffd15c" />
      <path d="m188 865h-153c-13 0-23-10-23-23s10-23 23-23h153c13 0 24 10 24 23s-11 23-24 23z" fill="#ffd15c" />
    </svg>
  );
}


function IconTrendDown({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
      <polyline points="16 17 22 17 22 11" />
    </svg>
  );
}

function IconTrendUp({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}


export function ScenarioHealthCard({ snapshot, scenario }: ScenarioHealthCardProps) {
  const { formatMoney } = useSettings();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const healthStrings: HealthStrings = {
    zoneSafe: t.health.zoneSafe,
    zoneCaution: t.health.zoneCaution,
    zoneStress: t.health.zoneStress,
    zoneCritical: t.health.zoneCritical,
    today: t.health.today,
    monthN: t.health.monthN,
    in12Months: t.health.in12Months,
    comfortBuffer: t.health.comfortBuffer,
    savingsDepleted: t.health.savingsDepleted,
    todayDesc: t.health.todayDesc,
    indefiniteRunway: t.health.indefiniteRunway,
    monthsRunway: t.health.monthsRunway,
    savingsIn12Months: t.health.savingsIn12Months,
    belowComfortBuffer: t.health.belowComfortBuffer,
    notReachedIn5Years: t.health.notReachedIn5Years,
    neverBreachedIn5Years: t.health.neverBreachedIn5Years,
    safeRunwayText: t.health.safeRunwayText,
    sideIncomeCondition: t.health.sideIncomeCondition,
    expenseDropCondition: t.health.expenseDropCondition,
    breakEvenMarginLabel: t.health.breakEvenMarginLabel,
    breakEvenCanLose: t.health.breakEvenCanLose,
    breakEvenAtBreakEven: t.health.breakEvenAtBreakEven,
    stressTestLabel: t.health.stressTestLabel,
    stressBreaks: t.health.stressBreaks,
    stressNotBreached: t.health.stressNotBreached,
    bufferHoldsIn5Years: t.health.bufferHoldsIn5Years,
    solventIn5Years: t.health.solventIn5Years,
    alreadyBelowBuffer: t.health.alreadyBelowBuffer,
    alreadyDepleted: t.health.alreadyDepleted,
  };

  // Apply scenario adjustments
  const adjusted = applyAdjustments(snapshot, scenario);

  // Calculate key values
  const availableFunds = calculateAvailableFunds(adjusted);
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
  const realisticExpenses = calculateMonthlyExpenses(adjusted, 'realistic');
  const realisticRunway = calculateRunway(adjusted, 'realistic');
  const currentZone = determineZone(realisticRunway);

  const SAFE_BUFFER_MONTHS = 6;

  // Comfort buffer in currency: use the same 6-month target as the progress bar
  const comfortBufferAmount = realisticExpenses * SAFE_BUFFER_MONTHS;

  // Determine mode: safe vs risk
  const isSafeMode = currentZone === 'safe';

  // Build timeline based on mode
  const timeline = isSafeMode
    ? buildSafeTimeline(availableFunds, realisticCashFlow, comfortBufferAmount, realisticRunway, formatMoney, healthStrings)
    : buildRiskTimeline(
        currentZone,
        realisticRunway,
        realisticCashFlow,
        availableFunds,
        comfortBufferAmount,
        healthStrings
      );

  // Build what-ifs (risk mode) or resilience checks (safe mode)
  const whatIfs = isSafeMode
    ? [] // Safe mode uses resilience checks instead
    : buildRiskWhatIfs(adjusted, scenario.type, formatMoney, healthStrings);

  const resilienceChecks = isSafeMode
    ? buildSafeResilienceChecks(realisticCashFlow, realisticExpenses, availableFunds, comfortBufferAmount, formatMoney, healthStrings)
    : [];

  // Get subtitle based on mode
  const subtitle = isSafeMode
    ? t.health.subtitleSafe
    : t.health.subtitleRisk;

  // Comfort buffer progress indicator
  // Floor (pessimistic): 4.9 months → shows "4 months", not 5
  const rawBufferMonths = realisticExpenses > 0 ? availableFunds / realisticExpenses : SAFE_BUFFER_MONTHS;
  const currentBufferMonths = Math.max(0, Math.min(rawBufferMonths, 99));
  const bufferPct = Math.min(currentBufferMonths / SAFE_BUFFER_MONTHS, 1);
  const bufferMonthsDisplay = Math.floor(currentBufferMonths);
  const bufferStatus = bufferMonthsDisplay >= SAFE_BUFFER_MONTHS ? 'safe' : bufferMonthsDisplay >= 3 ? 'mid' : 'low';
  const monthsToSafe = Math.max(0, SAFE_BUFFER_MONTHS - bufferMonthsDisplay);

  // Ghost projection: show forward path when cash flow is positive and buffer not yet full
  const showGhost = realisticCashFlow > 0 && bufferStatus !== 'safe';
  const monthsToFullBuffer = showGhost
    ? Math.ceil(Math.max(0, realisticExpenses * SAFE_BUFFER_MONTHS - availableFunds) / realisticCashFlow)
    : 0;

  const handleCompareClick = (whatIf: WhatIfResult) => {
    const syntheticAdjustments = {
      ...scenario.adjustments,
      ...(whatIf.type === 'side-income'
        ? {
            sideIncome: {
              min: adjusted.sideIncome.min + whatIf.amount,
              max: adjusted.sideIncome.max + whatIf.amount,
            },
          }
        : {
            variableCosts: {
              min: Math.max(0, adjusted.variableCosts.min - whatIf.amount),
              max: Math.max(0, adjusted.variableCosts.max - whatIf.amount),
            },
          }),
    };

    const now = new Date().toISOString();
    const syntheticRight = {
      ...scenario,
      id: crypto.randomUUID(),
      name_override:
        whatIf.type === 'side-income'
          ? t.health.syntheticSideIncomeName.replace('{amount}', formatMoney(whatIf.amount))
          : t.health.syntheticExpenseCutName.replace('{amount}', formatMoney(whatIf.amount)),
      results: undefined,
      createdAt: now,
      updatedAt: now,
      adjustments: syntheticAdjustments,
    };

    navigate('/compare', { state: { syntheticRight, preferredLeftId: scenario.id } });
  };

  return (
    <Card className="scenario-health">
      <CardHeader
        title={t.health.title}
        subtitle={subtitle}
      />
      <CardContent>
        {/* Horizontal timeline */}
        <div
          className="scenario-health__timeline"
          style={{ '--n': timeline.length } as React.CSSProperties}
        >
          <div className="scenario-health__track" aria-hidden="true" />
          {timeline.map((milestone, index) => (
            <div key={index} className="scenario-health__milestone">
              <div className="scenario-health__node">
                <MilestoneIcon type={milestone.type} zone={milestone.zone} />
              </div>
              <div className="scenario-health__milestone-text">
                <span className="scenario-health__milestone-label">{milestone.label}</span>
                <span className="scenario-health__milestone-desc">{milestone.description}</span>
              </div>
            </div>
          ))}
        </div>

        {/* SAFE mode: Resilience checks */}
        {isSafeMode && resilienceChecks.length > 0 && (
          <div className="scenario-health__whatifs">
            <div className="scenario-health__whatifs-title">{t.health.resilienceChecks}</div>
            {resilienceChecks.map((check, index) => (
              <div key={index} className={`scenario-health__resilience-check scenario-health__resilience-check--${check.type}`}>
                <div className="scenario-health__resilience-icon-wrap">
                  {check.type === 'margin' ? (
                    <IconShield className="scenario-health__icon scenario-health__icon--safe" />
                  ) : (
                    <IconWarning className="scenario-health__icon scenario-health__icon--caution" />
                  )}
                </div>
                <div className="scenario-health__resilience-body">
                  <span className="scenario-health__resilience-label">{check.label}</span>
                  <p className="scenario-health__resilience-desc">{check.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* RISK mode: What-ifs */}
        {!isSafeMode && whatIfs.map((whatIf, index) => (
          <div key={index} className="scenario-health__whatif-card">
            <div className="scenario-health__whatif-card-header">
              <IconLightbulbRays />
              <span className="scenario-health__whatif-card-heading">{t.health.whatCouldImprove}</span>
            </div>
            <div className="scenario-health__whatif-card-body">
              <div className="scenario-health__whatif-card-top">
                <span className="scenario-health__whatif-card-title">
                  {whatIf.type === 'side-income' ? t.health.whatIfSideIncomeTitle : t.health.whatIfExpenseCutTitle}
                </span>
              </div>
              <div className="scenario-health__whatif-card-amount">
                <span className="scenario-health__whatif-card-delta">+{formatMoney(whatIf.amount)}{t.health.perMonth}</span>
                <span className="scenario-health__whatif-card-arrow"> → </span>
                <span className={`scenario-health__whatif-card-zone scenario-health__whatif-card-zone--${whatIf.zone}`}>
                  {whatIf.label}
                </span>
              </div>
            </div>
            <button
              className="scenario-health__whatif-compare-btn"
              onClick={() => handleCompareClick(whatIf)}
            >
              {t.health.compareScenario}
              <IconChevronRight />
            </button>
          </div>
        ))}

        {/* Comfort buffer progress indicator */}
        <div className={`scenario-health__buffer-indicator scenario-health__buffer-indicator--${bufferStatus}`}>
          <div className="scenario-health__buffer-header">
            <span className="scenario-health__buffer-title">{t.health.comfortBuffer}</span>
            <span className={`scenario-health__buffer-status-badge scenario-health__buffer-status-badge--${bufferStatus}`}>
              {bufferStatus === 'safe'
                ? t.health.comfortBufferStatusSafe
                : bufferStatus === 'mid'
                  ? t.health.comfortBufferStatusMid
                  : t.health.comfortBufferStatusLow}
            </span>
          </div>

          <div className="scenario-health__buffer-value-row">
            <span className="scenario-health__buffer-amount">{formatMoney(availableFunds)}</span>
            <span className="scenario-health__buffer-months-sub">
              {t.health.comfortBufferMonthsOf.replace('{n}', String(bufferMonthsDisplay))}
            </span>
          </div>

          {/* Current state: solid bar */}
          <div
            className="scenario-health__buffer-bar-track"
            role="progressbar"
            aria-valuenow={bufferMonthsDisplay}
            aria-valuemin={0}
            aria-valuemax={SAFE_BUFFER_MONTHS}
          >
            <div
              className="scenario-health__buffer-bar-unfill"
              style={{ left: `${Math.round(bufferPct * 100)}%` }}
            />
          </div>

          {/* Current state text group */}
          <div className={`scenario-health__buffer-current-group${showGhost ? ' scenario-health__buffer-current-group--with-projection' : ''}`}>
            <span className={`scenario-health__buffer-bar-current scenario-health__buffer-bar-current--${bufferStatus}`}>
              {t.health.comfortBufferProgress
                .replace('{current}', String(bufferMonthsDisplay))
                .replace('{target}', String(SAFE_BUFFER_MONTHS))}
            </span>
            <p className={`scenario-health__buffer-insight scenario-health__buffer-insight--${bufferStatus}`}>
              {bufferStatus === 'safe'
                ? t.health.comfortBufferInsightSafe.replace('{months}', String(bufferMonthsDisplay))
                : t.health.comfortBufferInsightLow.replace('{n}', String(monthsToSafe))}
            </p>
          </div>

          {/* Projection: dashed bar + text */}
          {showGhost && (
            <>
              <div className="scenario-health__buffer-bar-projection-track">
                <div
                  className="scenario-health__buffer-bar-projection-mask"
                  style={{ width: `${Math.round(bufferPct * 100)}%` }}
                />
                <div
                  className="scenario-health__buffer-bar-projection-dash"
                  style={{ left: `${Math.round(bufferPct * 100)}%` }}
                />
              </div>

              {monthsToFullBuffer > 0 && (
                <p className={`scenario-health__buffer-projection scenario-health__buffer-projection--${bufferStatus}`}>
                  {t.health.comfortBufferProjection.replace('{n}', String(monthsToFullBuffer))}
                </p>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
