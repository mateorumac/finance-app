import type { Snapshot, ZoneType } from '../../types';
import {
  calculateRunway,
  calculateMonthlyCashFlow,
  determineZone,
} from '../../utils/calculations';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';
import './MonthlyCheckIn.css';

interface MonthlyCheckInProps {
  currentSnapshot: Snapshot;
  previousSnapshot: Snapshot;
}

export function MonthlyCheckIn({ currentSnapshot, previousSnapshot }: MonthlyCheckInProps) {
  const { formatMoney } = useSettings();
  const { t } = useTranslation();

  const zoneLabels: Record<ZoneType, string> = {
    safe: t.history.zoneSafe,
    caution: t.history.zoneCaution,
    stress: t.history.zoneStress,
    critical: t.history.zoneCritical,
  };
  // Calculate values for current snapshot (baseline = "Stay at Job")
  const currentRunway = calculateRunway(currentSnapshot, 'realistic');
  const currentCashFlow = calculateMonthlyCashFlow(currentSnapshot, 'realistic');
  const currentZone = determineZone(currentRunway);

  // Calculate values for previous snapshot
  const previousRunway = calculateRunway(previousSnapshot, 'realistic');
  const previousCashFlow = calculateMonthlyCashFlow(previousSnapshot, 'realistic');

  // --- Cash flow ---
  // Dot: green if improved, orange if declined, current zone color if stable
  const cfDelta = currentCashFlow - previousCashFlow;
  const cfChanged = Math.abs(cfDelta) >= 1;
  const cfDotColor = cfChanged
    ? (cfDelta > 0 ? 'improved' : 'declined')
    : `zone-${currentZone}`;
  const cfDeltaText = cfChanged
    ? `${cfDelta >= 0 ? '+' : ''}${formatMoney(cfDelta)}`
    : null;

  // --- Runway ---
  // Dot: green if improved, orange if declined, current zone color if stable
  const currentBecameInfinite = currentRunway === Infinity && previousRunway !== Infinity;
  const previousWasInfinite = previousRunway === Infinity && currentRunway !== Infinity;
  const bothFinite = currentRunway !== Infinity && previousRunway !== Infinity;
  const rwDelta = bothFinite ? currentRunway - previousRunway : 0;

  let rwDotColor = `zone-${currentZone}`;
  let rwDeltaText: string | null = null;
  let rwStatusWord = t.snapshot.rwStable;

  if (currentBecameInfinite) {
    rwDotColor = 'improved';
    rwStatusWord = t.snapshot.rwLonger;
  } else if (previousWasInfinite) {
    rwDotColor = 'declined';
    rwStatusWord = t.snapshot.rwShorter;
  } else if (bothFinite && Math.abs(rwDelta) >= 0.1) {
    rwDotColor = rwDelta > 0 ? 'improved' : 'declined';
    rwStatusWord = rwDelta > 0 ? t.snapshot.rwLonger : t.snapshot.rwShorter;
    rwDeltaText = `${rwDelta >= 0 ? '+' : ''}${rwDelta.toFixed(1)}mo`;
  }

  // --- Zone (dot always reflects current zone) ---

  return (
    <div className="snapshot-banner">
      <span className="snapshot-banner__label">{t.snapshot.comparedToLast}</span>
      <span className="snapshot-banner__summary">
        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--${cfDotColor}`} />
          <span>{t.snapshot.cashFlow}</span>
          {cfDeltaText && <strong>{cfDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--${rwDotColor}`} />
          <span>{t.snapshot.runwayPrefix} {rwStatusWord}</span>
          {rwDeltaText && <strong>{rwDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--zone-${currentZone}`} />
          <span>{t.snapshot.zonePrefix} {zoneLabels[currentZone]}</span>
        </span>
      </span>
    </div>
  );
}
