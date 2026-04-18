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
  const recoveryDays = dailyIncome > 0 ? Math.round(amount / dailyIncome) : 0;

  return { daysLost, recoveryDays, newZone };
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0, 0.35, 1], delay: i * 0.08 },
  }),
};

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

  const { daysLost, recoveryDays, newZone } = computePurchaseImpact(snapshot, amount);
  const zoneColors = ZONE_COLORS[newZone];

  const heroText =
    daysLost === 0
      ? t.purchaseCheck.heroNoDaysLost
      : t.purchaseCheck.heroDaysLost.replace('{n}', String(daysLost));

  const contextLine = label ? `${label} · ${formatMoney(amount)}` : formatMoney(amount);

  const safetyText =
    newZone === 'safe'
      ? t.purchaseCheck.safetyStillSafe
      : newZone === 'caution'
        ? t.purchaseCheck.safetyApproachingRisk
        : t.purchaseCheck.safetyDropsBelow;

  const safetyIcon =
    newZone === 'safe' ? '✅' : newZone === 'caution' ? '⚠️' : '❌';

  const reframeText = t.purchaseCheck.reframe.replace('{n}', String(daysLost));
  const recoveryText = t.purchaseCheck.recoveryValue.replace('{n}', String(recoveryDays));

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
        </div>
        <div className="purchase-check-hero__fade" />
      </div>

      {/* ── Content ── */}
      <div className="purchase-check-content page-content">
        {/* Stats grid */}
        <motion.div
          className="purchase-check-stats"
          custom={2}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <div className="purchase-check-stats__row">
            <span className="purchase-check-stats__label">{t.purchaseCheck.recoveryLabel}</span>
            <span className="purchase-check-stats__value">{recoveryText}</span>
          </div>
          <div className="purchase-check-stats__divider" />
          <div className="purchase-check-stats__row">
            <span className="purchase-check-stats__label">{t.purchaseCheck.safetyLabel}</span>
            <span className="purchase-check-stats__value">
              {safetyIcon} {safetyText}
            </span>
          </div>
        </motion.div>

        {/* Reframe */}
        {daysLost > 0 && (
          <motion.p
            className="purchase-check-reframe"
            custom={3}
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
          custom={4}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <Button variant="secondary" fullWidth onClick={() => navigate(-1)}>
            {t.purchaseCheck.checkAnother}
          </Button>
          <Button fullWidth onClick={() => navigate('/snapshot')}>
            {t.purchaseCheck.done}
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
