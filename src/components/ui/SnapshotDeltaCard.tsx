import { motion } from 'framer-motion';
import type { SnapshotDelta } from '../../utils/snapshotDelta';
import type { ZoneType } from '../../types';
import { useTranslation } from '../../context/I18nContext';
import { useSettings } from '../../context/SettingsContext';
import { Button } from './Button';
import './SnapshotDeltaCard.css';

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.02 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

function ZoneBadge({ zone, labels }: { zone: ZoneType; labels: Record<ZoneType, string> }) {
  return (
    <span className={`delta-zone-badge delta-zone-badge--${zone}`}>
      <span className="delta-zone-badge__dot" />
      {labels[zone]}
    </span>
  );
}

interface SnapshotDeltaCardProps {
  delta: SnapshotDelta;
  onClose: () => void;
  onScenarios: () => void;
}

export function SnapshotDeltaCard({ delta, onClose, onScenarios }: SnapshotDeltaCardProps) {
  const { t } = useTranslation();
  const { formatMoney } = useSettings();
  const s = t.snapshot;
  const indefinite = t.results.indefinite;  // "Indefinite" / "Neograničeno"

  // ── Time badge + context line ──────────────────────────────────────────────
  const timeContext: string | null = (() => {
    const n = delta.daysSince;
    if (n === 0) return null;
    if (n === 1) return s.deltaContextYesterday;
    if (n < 7)  return s.deltaContextDays.replace('{n}', String(n));
    if (n < 14) return s.deltaContextWeek;
    if (n < 30) return s.deltaContextWeeks.replace('{n}', String(Math.floor(n / 7)));
    if (n < 60) return s.deltaContextMonth;
    return s.deltaContextMonths.replace('{n}', String(Math.round(n / 30)));
  })();

  // ── Headline + subtitle ────────────────────────────────────────────────────
  const headline =
    delta.tone === 'improved' ? s.deltaHeadlineImproved
    : delta.tone === 'weakened' ? s.deltaHeadlineWeakened
    : s.deltaHeadlineStable;

  const subtitle =
    delta.tone === 'improved' ? s.deltaSubtitleImproved
    : delta.tone === 'weakened' ? s.deltaSubtitleWeakened
    : s.deltaSubtitleStable;

  // ── Zone labels (reused across stats + meaning) ────────────────────────────
  const zoneLabels: Record<ZoneType, string> = {
    safe: s.deltaZoneSafe, caution: s.deltaZoneCaution,
    stress: s.deltaZoneStress, critical: s.deltaZoneCritical,
  };

  // ── Runway stat ────────────────────────────────────────────────────────────
  const runwayValue = delta.runwayCurr === Infinity ? indefinite
    : s.deltaRunwayMonths.replace('{n}', String(Math.round(delta.runwayCurr)));

  let runwayChange: string | null = null;
  let runwayChangeDir: 'pos' | 'neg' | 'neutral' = 'neutral';
  if (delta.runwayBecameInfinite) {
    runwayChange = `↑ ${indefinite}`;
    runwayChangeDir = 'pos';
  } else if (delta.runwayLostInfinite) {
    runwayChange = `↓ ${indefinite}`;
    runwayChangeDir = 'neg';
  } else if (delta.runwayChange !== null) {
    const n = Math.round(Math.abs(delta.runwayChange));
    if (n >= 1) {
      runwayChange = delta.runwayChange > 0 ? `+${n} mo` : `−${n} mo`;
      runwayChangeDir = delta.runwayChange > 0 ? 'pos' : 'neg';
    }
  }

  // ── Subtle movement signal (stable tone only, positive runway change) ───────
  const movementSignal: string | null = (() => {
    if (delta.tone !== 'stable') return null;
    if (delta.runwayChange === null || delta.runwayChange <= 0) return null;
    const n = Math.round(delta.runwayChange);
    if (n >= 2) return s.deltaMovementMonths.replace('{n}', String(n));
    if (n === 1) return s.deltaMovement1Month;
    return s.deltaMovementMinor;
  })();

  // ── Cash flow stat ─────────────────────────────────────────────────────────
  const cfValue = `${delta.cashFlowCurr >= 0 ? '+' : '−'}${formatMoney(Math.abs(delta.cashFlowCurr))}`;
  const cfChange = delta.cashFlowChange;
  const cfChangeTxt = Math.abs(cfChange) >= 5
    ? (cfChange > 0 ? `+${formatMoney(Math.abs(cfChange))}` : `−${formatMoney(Math.abs(cfChange))}`)
    : null;

  // ── Driver label builder ───────────────────────────────────────────────────
  function driverLabel(key: SnapshotDelta['drivers'][number]['key'], direction: 'up' | 'down', amount: string): string {
    switch (key) {
      case 'income':   return direction === 'up'   ? s.deltaDriverIncomeUp.replace('{amount}', amount)   : s.deltaDriverIncomeDown.replace('{amount}', amount);
      case 'expenses': return direction === 'up'   ? s.deltaDriverExpensesUp.replace('{amount}', amount) : s.deltaDriverExpensesDown.replace('{amount}', amount);
      case 'savings':  return direction === 'up'   ? s.deltaDriverSavingsUp.replace('{amount}', amount)  : s.deltaDriverSavingsDown.replace('{amount}', amount);
      case 'debt':     return direction === 'down' ? s.deltaDriverDebtDown.replace('{amount}', amount)   : s.deltaDriverDebtUp.replace('{amount}', amount);
    }
  }

  // ── "What this means" ──────────────────────────────────────────────────────
  function buildMeaning(): string {
    if (delta.runwayBecameInfinite) return s.deltaMeansInfinite;
    if (delta.runwayLostInfinite)   return s.deltaMeansLostInfinite;
    if (delta.zoneChanged) {
      const tpl = delta.tone === 'improved' ? s.deltaMeansZoneImproved : s.deltaMeansZoneWeakened;
      return tpl.replace('{from}', zoneLabels[delta.zonePrev]).replace('{to}', zoneLabels[delta.zoneCurr]);
    }
    if (delta.runwayChange !== null) {
      const n = Math.round(Math.abs(delta.runwayChange));
      if (n >= 1) {
        const tpl = delta.tone === 'improved' ? s.deltaMeansImproved
          : delta.tone === 'weakened' ? s.deltaMeansWeakened
          : s.deltaMeansStable;
        return tpl.replace('{n}', String(n));
      }
    }
    return s.deltaMeansStable;
  }

  return (
    <div className={`delta-page delta-page--${delta.tone}`}>
      <motion.div variants={container} initial="hidden" animate="visible">

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <div className="delta-hero">
          <div className="delta-hero__glow" aria-hidden="true" />
          <div className="delta-hero__glow delta-hero__glow--secondary" aria-hidden="true" />

          <motion.div className="delta-hero__inner" variants={fadeUp}>
            <div className="delta-hero__time">
              <span className="delta-hero__time-dot" />
              {s.deltaSnapshotSaved}
            </div>
            <h1 className="delta-hero__headline">{headline}</h1>
            {movementSignal && (
              <p className="delta-hero__movement">{movementSignal}</p>
            )}
            {timeContext && (
              <p className="delta-hero__context">{timeContext}</p>
            )}
            <p className="delta-hero__subtitle">{subtitle}</p>
          </motion.div>

          <div className="delta-hero__fade" aria-hidden="true" />
        </div>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div className="delta-content">

          {/* Stats — floating, no card box */}
          <motion.div variants={fadeUp}>
            <div className="delta-stats">
              <div className="delta-stat">
                <span className="delta-stat__label">{s.deltaRunwayLabel}</span>
                <span className="delta-stat__value">{runwayValue}</span>
                {runwayChange && (
                  <span className={`delta-stat__change delta-stat__change--${runwayChangeDir}`}>
                    {runwayChange}
                  </span>
                )}
              </div>
              <div className="delta-stat">
                <span className="delta-stat__label">{s.deltaZoneLabel}</span>
                <ZoneBadge zone={delta.zoneCurr} labels={zoneLabels} />
                {delta.zoneChanged && (
                  <span className={`delta-stat__change delta-stat__change--${delta.tone === 'improved' ? 'pos' : 'neg'}`}>
                    {delta.tone === 'improved' ? '↑' : '↓'}
                  </span>
                )}
              </div>
              <div className="delta-stat">
                <span className="delta-stat__label">{s.deltaCashFlowLabel}</span>
                <span className="delta-stat__value" style={{ color: delta.cashFlowCurr >= 0 ? 'var(--color-safe)' : 'var(--color-stress)' }}>
                  {cfValue}
                </span>
                {cfChangeTxt && (
                  <span className={`delta-stat__change delta-stat__change--${cfChange > 0 ? 'pos' : 'neg'}`}>
                    {cfChangeTxt}
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Drivers — open rows, no enclosing card */}
          {delta.drivers.length > 0 && (
            <motion.div className="delta-drivers" variants={fadeUp}>
              <p className="delta-section__title">{s.deltaDriversTitle}</p>
              <div className="delta-driver-list">
                {delta.drivers.map(d => (
                  <div key={d.key} className={`delta-driver delta-driver--${d.isPositive ? 'pos' : 'neg'}`}>
                    <span className="delta-driver__bar" />
                    <span className="delta-driver__label">
                      {driverLabel(d.key, d.direction, formatMoney(d.change))}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* What this means — plain text, left accent only */}
          <motion.div className="delta-meaning" variants={fadeUp}>
            <p className="delta-section__title">{s.deltaMeansTitle}</p>
            <p className="delta-meaning__body">{buildMeaning()}</p>
          </motion.div>

          {/* CTAs */}
          <motion.div className="delta-actions" variants={fadeUp}>
            <Button fullWidth onClick={onScenarios}>{s.deltaCtaScenarios}</Button>
            <Button fullWidth variant="secondary" onClick={onClose}>{s.deltaCtaClose}</Button>
          </motion.div>

        </div>
      </motion.div>
    </div>
  );
}
