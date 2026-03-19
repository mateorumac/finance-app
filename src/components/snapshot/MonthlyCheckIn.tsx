import type { Snapshot, ZoneType } from '../../types';
import {
  calculateRunway,
  calculateMonthlyCashFlow,
  determineZone,
} from '../../utils/calculations';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';
import './MonthlyCheckIn.css';

type Dir = 'up' | 'down' | 'neutral';

const zoneRank: Record<ZoneType, number> = {
  critical: 1,
  stress: 2,
  caution: 3,
  safe: 4,
};

function dirArrow(dir: Dir): string {
  return dir === 'up' ? '↑' : dir === 'down' ? '↓' : '→';
}

interface MonthlyCheckInProps {
  currentSnapshot: Snapshot;
  previousSnapshot: Snapshot | null;
}

export function MonthlyCheckIn({ currentSnapshot, previousSnapshot }: MonthlyCheckInProps) {
  if (!previousSnapshot) return null;
  const { formatMoney } = useSettings();
  const { t } = useTranslation();

  const zoneLabels: Record<ZoneType, string> = {
    safe: t.history.zoneSafe,
    caution: t.history.zoneCaution,
    stress: t.history.zoneStress,
    critical: t.history.zoneCritical,
  };

  const currentRunway = calculateRunway(currentSnapshot, 'realistic');
  const currentCashFlow = calculateMonthlyCashFlow(currentSnapshot, 'realistic');
  const currentZone = determineZone(currentRunway);

  const previousRunway = calculateRunway(previousSnapshot, 'realistic');
  const previousCashFlow = calculateMonthlyCashFlow(previousSnapshot, 'realistic');
  const previousZone = determineZone(previousRunway);

  // ── Cash flow ──────────────────────────────────────────────────────────────
  const cfDelta = currentCashFlow - previousCashFlow;
  const cfChanged = Math.abs(cfDelta) >= 1;
  const cfDir: Dir = cfChanged ? (cfDelta > 0 ? 'up' : 'down') : 'neutral';
  const cfDeltaText = cfChanged
    ? `${cfDelta > 0 ? '+' : ''}${formatMoney(cfDelta)}`
    : null;

  // ── Runway ─────────────────────────────────────────────────────────────────
  const currentBecameInfinite = currentRunway === Infinity && previousRunway !== Infinity;
  const previousWasInfinite = previousRunway === Infinity && currentRunway !== Infinity;
  const bothFinite = currentRunway !== Infinity && previousRunway !== Infinity;
  const rwDelta = bothFinite ? currentRunway - previousRunway : 0;
  const rwChanged = currentBecameInfinite || previousWasInfinite || (bothFinite && Math.abs(rwDelta) >= 0.1);
  const rwDir: Dir = rwChanged
    ? (currentBecameInfinite || rwDelta > 0 ? 'up' : 'down')
    : 'neutral';
  const rwDeltaText = rwChanged && bothFinite
    ? `${rwDelta > 0 ? '+' : ''}${Math.round(rwDelta)}${t.snapshot.checkInMonths}`
    : null;

  // ── Zone ───────────────────────────────────────────────────────────────────
  const zoneDir: Dir =
    zoneRank[currentZone] > zoneRank[previousZone] ? 'up' :
    zoneRank[currentZone] < zoneRank[previousZone] ? 'down' : 'neutral';

  return (
    <div className="snapshot-banner">
      <span className="snapshot-banner__label">{t.snapshot.comparedToLast}</span>
      <span className="snapshot-banner__summary">
        <span className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.cashFlow}</span>
          <span className={`snapshot-banner__arrow snapshot-banner__arrow--${cfDir}`}>{dirArrow(cfDir)}</span>
          {cfDeltaText && <strong className={`snapshot-banner__delta snapshot-banner__delta--${cfDir}`}>{cfDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__sep" aria-hidden="true">·</span>

        <span className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.checkInRunwayLabel}</span>
          <span className={`snapshot-banner__arrow snapshot-banner__arrow--${rwDir}`}>{dirArrow(rwDir)}</span>
          {rwDeltaText && <strong className={`snapshot-banner__delta snapshot-banner__delta--${rwDir}`}>{rwDeltaText}</strong>}
        </span>

        <span className="snapshot-banner__sep" aria-hidden="true">·</span>

        <span className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.zoneLabel}</span>
          <span className={`snapshot-banner__arrow snapshot-banner__arrow--${zoneDir}`}>{dirArrow(zoneDir)}</span>
          <span className={`snapshot-banner__zone snapshot-banner__zone--${currentZone}`}>{zoneLabels[currentZone]}</span>
        </span>
      </span>
    </div>
  );
}
