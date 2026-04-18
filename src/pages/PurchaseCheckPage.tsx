import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAppData } from '../context/AppDataContext';
import { useTranslation } from '../context/I18nContext';
import { useSettings } from '../context/SettingsContext';
import {
  calculateRunway,
  calculateMonthlyIncome,
  determineZone,
} from '../utils/calculations';
import { ZONE_COLORS } from '../constants';
import { Button } from '../components/ui';
import type { Snapshot } from '../types';
import './PurchaseCheckPage.css';

interface PurchaseCheckState {
  amount: number;
  label: string;
  snapshotId: string;
}

function computePurchaseImpact(snapshot: Snapshot, amount: number) {
  const currentRunway = calculateRunway(snapshot, 'realistic');
  const monthlyIncome = calculateMonthlyIncome(snapshot, 'realistic');

  const modifiedSnapshot: Snapshot = {
    ...snapshot,
    liquidSavings: Math.max(0, snapshot.liquidSavings - amount),
  };
  const newRunway = calculateRunway(modifiedSnapshot, 'realistic');
  const newZone = determineZone(newRunway);

  const runwayLossMonths =
    currentRunway === Infinity ? 0 : Math.max(0, currentRunway - newRunway);
  const daysLost = Math.round(runwayLossMonths * 30);

  const dailyIncome = monthlyIncome / 30;
  const rawRecoveryDays = dailyIncome > 0 ? amount / dailyIncome : 0;
  const recoveryDays = Math.round(rawRecoveryDays);
  const recoveryLessThanOne = dailyIncome > 0 && rawRecoveryDays > 0 && rawRecoveryDays < 1;

  return { daysLost, recoveryDays, recoveryLessThanOne, newZone };
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0, 0.35, 1] as [number, number, number, number], delay: i * 0.08 },
  }),
};

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="2,7 5.5,10.5 12,3.5" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 2L12.5 11.5H1.5L7 2Z" />
      <line x1="7" y1="6" x2="7" y2="8.5" />
      <circle cx="7" cy="10.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" />
      <line x1="5" y1="5" x2="9" y2="9" />
      <line x1="9" y1="5" x2="5" y2="9" />
    </svg>
  );
}

export function PurchaseCheckPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { formatMoney } = useSettings();
  const { getSnapshot, activeSnapshotId } = useAppData();

  const state = location.state as PurchaseCheckState | null;
  const { amount, label, snapshotId } = state ?? {};

  useEffect(() => {
    if (!amount || !snapshotId) {
      navigate('/snapshot', { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const snapshot = getSnapshot(snapshotId ?? activeSnapshotId ?? '');

  if (!snapshot || !amount) return null;

  const { daysLost, recoveryDays, recoveryLessThanOne, newZone } = computePurchaseImpact(snapshot, amount);
  const zoneColors = ZONE_COLORS[newZone];
  const monthlyIncome = calculateMonthlyIncome(snapshot, 'realistic');
  const incomePct = monthlyIncome > 0 ? Math.round((amount / monthlyIncome) * 100) : null;

  const heroText = recoveryLessThanOne
    ? t.purchaseCheck.heroWorkLessThanOne
    : recoveryDays === 0
      ? t.purchaseCheck.heroNoDaysWork
      : t.purchaseCheck.heroDaysWork.replace('{n}', String(recoveryDays));

  const stateText =
    daysLost === 0
      ? t.purchaseCheck.stateNoImpact
      : newZone === 'safe'
        ? t.purchaseCheck.stateMinor
        : newZone === 'caution'
          ? t.purchaseCheck.stateModerate
          : newZone === 'stress'
            ? t.purchaseCheck.stateSignificant
            : t.purchaseCheck.stateCritical;

  const contextLine = label ? `${label} · ${formatMoney(amount)}` : formatMoney(amount);

  const safetyText =
    newZone === 'safe'
      ? t.purchaseCheck.safetyStillSafe
      : newZone === 'caution'
        ? t.purchaseCheck.safetyApproachingRisk
        : t.purchaseCheck.safetyDropsBelow;

  const SafetyIcon = newZone === 'safe' ? CheckIcon : newZone === 'caution' ? WarningIcon : ErrorIcon;

  const recoverySubline = (() => {
    if (recoveryLessThanOne) return <>{t.purchaseCheck.recoveryValueLessThanOne}</>;
    if (incomePct === null) return null;
    const [before, after] = t.purchaseCheck.recoveryValue.split('{pct}');
    return <>{before}<span className="purchase-check-hero__subline-pct">{incomePct}%</span>{after.slice(1)}</>;
  })();

  const remainingSavings = Math.max(0, snapshot.liquidSavings - amount);
  const reframeText = t.purchaseCheck.reframe.replace('{n}', String(daysLost));

  return (
    <div
      className="purchase-check-page"
      style={{
        '--pc-zone-color': zoneColors.text,
        '--pc-zone-bg': zoneColors.bg,
        '--pc-zone-border': zoneColors.border,
      } as React.CSSProperties}
    >
      {/* ── Hero ── */}
      <div className="purchase-check-hero">
        <div className="purchase-check-hero__glow" />
        <div className="purchase-check-hero__inner">
          <motion.p
            className="purchase-check-hero__context"
            custom={0}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            {contextLine}
          </motion.p>
          <motion.p
            className="purchase-check-hero__number"
            custom={1}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            {heroText}
          </motion.p>
          {recoverySubline && (
            <motion.p
              className="purchase-check-hero__subline"
              custom={2}
              variants={fadeUp}
              initial="hidden"
              animate="visible"
            >
              {recoverySubline}
            </motion.p>
          )}
        </div>
        <div className="purchase-check-hero__fade" />
      </div>

      {/* ── Content ── */}
      <div className="purchase-check-content">

        {/* Inline stats — no card */}
        <motion.div
          className="purchase-check-stats"
          custom={3}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <div className="purchase-check-stat">
            <span className="purchase-check-stat__label">{t.purchaseCheck.runwayLabel}</span>
            <span className="purchase-check-stat__value">{stateText}</span>
          </div>
          <div className="purchase-check-stat">
            <span className="purchase-check-stat__label">{t.purchaseCheck.remainingLabel}</span>
            <span className="purchase-check-stat__value">{formatMoney(remainingSavings)}</span>
          </div>
          <div className="purchase-check-stat">
            <span className="purchase-check-stat__label">{t.purchaseCheck.safetyLabel}</span>
            <span className="purchase-check-stat__value purchase-check-stat__value--zone">
              <SafetyIcon />
              {safetyText}
            </span>
          </div>
        </motion.div>

        {/* Reframe */}
        {daysLost > 0 && (
          <motion.p
            className="purchase-check-reframe"
            custom={4}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            {reframeText}
          </motion.p>
        )}

        {/* CTAs */}
        <motion.div
          className="purchase-check-actions"
          custom={5}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <Button fullWidth onClick={() => navigate(-1)}>
            {t.purchaseCheck.checkAnother}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => navigate('/snapshot')}>
            {t.purchaseCheck.done}
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
