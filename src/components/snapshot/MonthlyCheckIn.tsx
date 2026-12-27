import type { ReactNode } from 'react';
import type { Snapshot } from '../../types';
import {
  calculateRunway,
  calculateMonthlyCashFlow,
} from '../../utils/calculations';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';
import './MonthlyCheckIn.css';

type Dir = 'up' | 'down';

interface MonthlyCheckInProps {
  currentSnapshot: Snapshot;
  previousSnapshot: Snapshot | null;
}

export function MonthlyCheckIn({ currentSnapshot, previousSnapshot }: MonthlyCheckInProps) {
  const { formatMoney } = useSettings();
  const { t } = useTranslation();
  if (!previousSnapshot) return null;

  const currentRunway    = calculateRunway(currentSnapshot,  'realistic');
  const currentCashFlow  = calculateMonthlyCashFlow(currentSnapshot,  'realistic');
  const previousRunway   = calculateRunway(previousSnapshot, 'realistic');
  const previousCashFlow = calculateMonthlyCashFlow(previousSnapshot, 'realistic');

  // ── Cash flow ──────────────────────────────────────────────────────────────
  const cfDelta   = currentCashFlow - previousCashFlow;
  const cfChanged = Math.abs(cfDelta) >= 1;
  const cfDir: Dir = cfDelta >= 0 ? 'up' : 'down';

  // ── Runway ─────────────────────────────────────────────────────────────────
  const bothFinite     = currentRunway !== Infinity && previousRunway !== Infinity;
  const becameInfinite = previousRunway !== Infinity && currentRunway === Infinity;
  const lostInfinite   = previousRunway === Infinity && currentRunway !== Infinity;
  const rwDelta        = bothFinite ? currentRunway - previousRunway : 0;
  const rwChanged      = becameInfinite || lostInfinite || (bothFinite && Math.abs(rwDelta) >= 0.5);
  const rwDir: Dir     = becameInfinite || rwDelta >= 0 ? 'up' : 'down';

  // ── Metric nodes ───────────────────────────────────────────────────────────
  const metrics: ReactNode[] = [];

  if (cfChanged) {
    metrics.push(
      <span key="cf" className="snapshot-banner__metric">
        <span className="snapshot-banner__metric-name">{t.snapshot.cashFlow}</span>
        <span className={`snapshot-banner__arrow snapshot-banner__arrow--${cfDir}`}>
          {cfDir === 'up' ? '↑' : '↓'}
        </span>
        <strong className={`snapshot-banner__delta snapshot-banner__delta--${cfDir}`}>
          {cfDelta > 0 ? '+' : ''}{formatMoney(cfDelta)}
        </strong>
      </span>
    );
  }

  if (rwChanged) {
    let rwNode: ReactNode;
    if (bothFinite) {
      rwNode = (
        <span key="rw" className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.checkInRunwayLabel}</span>
          <strong className={`snapshot-banner__delta snapshot-banner__delta--${rwDir}`}>
            {Math.round(previousRunway)} → {Math.round(currentRunway)}{' '}
            <span className="snapshot-banner__unit">{t.snapshot.checkInMonths}</span>
          </strong>
        </span>
      );
    } else if (becameInfinite) {
      rwNode = (
        <span key="rw" className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.checkInRunwayLabel}</span>
          <span className="snapshot-banner__arrow snapshot-banner__arrow--up">↑</span>
          <strong className="snapshot-banner__delta snapshot-banner__delta--up">∞</strong>
        </span>
      );
    } else {
      rwNode = (
        <span key="rw" className="snapshot-banner__metric">
          <span className="snapshot-banner__metric-name">{t.snapshot.checkInRunwayLabel}</span>
          <span className="snapshot-banner__arrow snapshot-banner__arrow--down">↓</span>
          <strong className="snapshot-banner__delta snapshot-banner__delta--down">
            {Math.round(currentRunway)}{' '}
            <span className="snapshot-banner__unit">{t.snapshot.checkInMonths}</span>
          </strong>
        </span>
      );
    }
    metrics.push(rwNode);
  }

  // ── Interpretation: runway takes priority over cash flow ───────────────────
  let interpretation: string | null = null;
  if (rwChanged) {
    if (becameInfinite)    interpretation = t.snapshot.checkInRwInfinite;
    else if (lostInfinite) interpretation = t.snapshot.checkInRwLost;
    else                   interpretation = rwDir === 'up' ? t.snapshot.checkInRwUp : t.snapshot.checkInRwDown;
  } else if (cfChanged) {
    interpretation = cfDir === 'up' ? t.snapshot.checkInCfUp : t.snapshot.checkInCfDown;
  }

  const hasMetrics = metrics.length > 0;

  return (
    <div className="snapshot-banner">
      <span className="snapshot-banner__label">{t.snapshot.comparedToLast}</span>

      <div className="snapshot-banner__summary">
        {!hasMetrics ? (
          <span className="snapshot-banner__neutral">{t.snapshot.checkInNeutral}</span>
        ) : (
          metrics.map((m, i) => (
            <span key={i} className="snapshot-banner__metric-wrap">
              {i > 0 && <span className="snapshot-banner__sep" aria-hidden="true">·</span>}
              {m}
            </span>
          ))
        )}
      </div>

      {interpretation && hasMetrics && (
        <span className="snapshot-banner__interpretation">{interpretation}</span>
      )}
    </div>
  );
}
