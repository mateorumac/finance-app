import type { Snapshot, ZoneType } from '../../types';
import {
  calculateRunway,
  calculateMonthlyCashFlow,
  determineZone,
} from '../../utils/calculations';
import { formatCurrency } from '../../constants';
import './MonthlyCheckIn.css';

interface MonthlyCheckInProps {
  currentSnapshot: Snapshot;
  previousSnapshot: Snapshot;
}

function formatZoneLabel(zone: ZoneType): string {
  return zone.charAt(0).toUpperCase() + zone.slice(1);
}

export function MonthlyCheckIn({ currentSnapshot, previousSnapshot }: MonthlyCheckInProps) {
  // Calculate values for current snapshot (baseline = "Stay at Job")
  const currentRunway = calculateRunway(currentSnapshot, 'realistic');
  const currentCashFlow = calculateMonthlyCashFlow(currentSnapshot, 'realistic');
  const currentZone = determineZone(currentRunway);

  // Calculate values for previous snapshot
  const previousRunway = calculateRunway(previousSnapshot, 'realistic');
  const previousCashFlow = calculateMonthlyCashFlow(previousSnapshot, 'realistic');
  const previousZone = determineZone(previousRunway);

  // --- Cash flow ---
  // Dot: green if improved, orange if declined, current zone color if stable
  const cfDelta = currentCashFlow - previousCashFlow;
  const cfChanged = Math.abs(cfDelta) >= 1;
  const cfDotColor = cfChanged
    ? (cfDelta > 0 ? 'improved' : 'declined')
    : `zone-${currentZone}`;
  const cfDeltaText = cfChanged
    ? `${cfDelta >= 0 ? '+' : ''}${formatCurrency(cfDelta)}`
    : null;

  // --- Runway ---
  // Dot: green if improved, orange if declined, current zone color if stable
  const currentBecameInfinite = currentRunway === Infinity && previousRunway !== Infinity;
  const previousWasInfinite = previousRunway === Infinity && currentRunway !== Infinity;
  const bothFinite = currentRunway !== Infinity && previousRunway !== Infinity;
  const rwDelta = bothFinite ? currentRunway - previousRunway : 0;

  let rwDotColor = `zone-${currentZone}`;
  let rwDeltaText: string | null = null;
  let rwStatusWord = 'Stable';

  if (currentBecameInfinite) {
    rwDotColor = 'improved';
    rwStatusWord = 'Longer';
  } else if (previousWasInfinite) {
    rwDotColor = 'declined';
    rwStatusWord = 'Shorter';
  } else if (bothFinite && Math.abs(rwDelta) >= 0.1) {
    rwDotColor = rwDelta > 0 ? 'improved' : 'declined';
    rwStatusWord = rwDelta > 0 ? 'Longer' : 'Shorter';
    rwDeltaText = `${rwDelta >= 0 ? '+' : ''}${rwDelta.toFixed(1)}mo`;
  }

  // --- Zone (dot always reflects current zone) ---

  return (
    <div className="snapshot-banner">
      <span className="snapshot-banner__label">Compared to last snapshot</span>
      <span className="snapshot-banner__summary">
        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--${cfDotColor}`} />
          <span>Cash flow</span>
          {cfDeltaText && <strong>{cfDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--${rwDotColor}`} />
          <span>Runway: {rwStatusWord}</span>
          {rwDeltaText && <strong>{rwDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__metric">
          <span className={`snapshot-banner__indicator snapshot-banner__indicator--zone-${currentZone}`} />
          <span>Zone: {formatZoneLabel(currentZone)}</span>
        </span>
      </span>
    </div>
  );
}
