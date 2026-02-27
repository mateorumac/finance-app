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
  COMFORT_BUFFER_MONTHS,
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
  if (type === 'info') {
    return <IconCircleFilled className="scenario-health__icon scenario-health__icon--info" />;
  }
  return <IconCircleFilled className="scenario-health__icon" />;
}

// Render zone icon for what-if results
function ZoneIcon({ zone }: { zone: ZoneType }) {
  return <IconCircleFilled className={`scenario-health__icon scenario-health__icon--${zone}`} />;
}

export function ScenarioHealthCard({ snapshot, scenario }: ScenarioHealthCardProps) {
  const { formatMoney } = useSettings();
  const { t } = useTranslation();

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
  };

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

  return (
    <Card className="scenario-health">
      <CardHeader
        title={t.health.title}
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
            <div className="scenario-health__whatifs-title">{t.health.resilienceChecks}</div>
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
            <div className="scenario-health__whatifs-title">{t.health.whatCouldImprove}</div>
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
          {t.health.comfortBufferNote
            .replace('{amount}', formatMoney(comfortBufferAmount))
            .replace('{months}', String(COMFORT_BUFFER_MONTHS))}
        </div>
      </CardContent>
    </Card>
  );
}
