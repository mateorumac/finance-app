import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { CreateSnapshotDTO, Snapshot } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { SnapshotWizard } from '../components/snapshot';
import { Button, Card, UpgradeModal } from '../components/ui';
import { getCapabilities, normalizePlan } from '../utils/capabilities';
import { trackEvent } from '../utils/analytics';
import './SnapshotPage.css';

const pageContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.04 } },
};

const pageItem = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

const cardContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.28 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

function formatDate(dateString: string, lang: string): string {
  return new Date(dateString).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });
}

interface SnapshotViewProps {
  snapshot: Snapshot;
  onCreateNew: () => void;
  fromAuth: boolean;
}

function SnapshotView({ snapshot, onCreateNew, fromAuth }: SnapshotViewProps) {
  const navigate = useNavigate();
  const { formatMoney } = useSettings();
  const { t, lang } = useTranslation();
  const formatRange = (min: number, max: number) =>
    min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`;

  const totalIncome = {
    min: snapshot.primaryIncome.min + snapshot.sideIncome.min,
    max: snapshot.primaryIncome.max + snapshot.sideIncome.max,
  };

  const totalExpenses = {
    min: snapshot.fixedCosts.min + snapshot.variableCosts.min + snapshot.monthlyDebtPayment.min,
    max: snapshot.fixedCosts.max + snapshot.variableCosts.max + snapshot.monthlyDebtPayment.max,
  };

  const totalSavings = snapshot.liquidSavings + snapshot.investments;

  return (
    <Card className="snapshot-view" padding="none">
      <motion.div variants={cardContainer} initial={fromAuth ? "hidden" : false} animate="visible">
        {/* Meta header */}
        <motion.div className="snapshot-view__meta" variants={cardItem}>
          <span className="snapshot-view__name">{snapshot.name}</span>
          <span className="snapshot-view__date">{t.snapshot.createdOn} {formatDate(snapshot.createdAt, lang)}</span>
        </motion.div>

        {/* Summary rows */}
        <motion.div className="snapshot-view__summary" variants={cardItem}>
          <div className="snapshot-view__row">
            <span className="snapshot-view__label">{t.snapshot.labelIncome}</span>
            <span className="snapshot-view__value snapshot-view__value--positive">
              {formatRange(totalIncome.min, totalIncome.max)}
            </span>
          </div>
          <div className="snapshot-view__row">
            <span className="snapshot-view__label">{t.snapshot.labelExpenses}</span>
            <span className="snapshot-view__value snapshot-view__value--negative">
              {formatRange(totalExpenses.min, totalExpenses.max)}
            </span>
          </div>
          <div className="snapshot-view__row">
            <span className="snapshot-view__label">{t.snapshot.labelSavings}</span>
            <span className="snapshot-view__value">{formatMoney(totalSavings)}</span>
          </div>
          <div className="snapshot-view__row">
            <span className="snapshot-view__label">{t.snapshot.labelDebt}</span>
            <span className="snapshot-view__value">
              {snapshot.totalDebt > 0 ? formatMoney(snapshot.totalDebt) : t.snapshot.noDebt}
            </span>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div className="snapshot-view__actions" variants={cardItem}>
          <Button onClick={onCreateNew}>{t.snapshot.createNew}</Button>
          <Button variant="secondary" onClick={() => navigate('/scenarios')}>
            {t.snapshot.viewScenarios}
          </Button>
        </motion.div>

        <motion.div className="snapshot-view__footer" variants={cardItem}>
          <Link to="/history" className="snapshot-view__link">
            {t.snapshot.manageSnapshots}
          </Link>
        </motion.div>
      </motion.div>
    </Card>
  );
}

export function SnapshotPage() {
  const { createSnapshot, snapshots, activeSnapshotId, getSnapshot, isLoading } = useAppData();
  const { profile } = useAuth();
  const capabilities = getCapabilities(profile?.plan);
  const navigate = useNavigate();
  const location = useLocation();
  const fromAuth = location.state?.fromAuth === true;
  const { t } = useTranslation();
  const existingNames = snapshots.map(s => s.name);

  const activeSnapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : null;

  // Derive mode from data rather than storing it — this way the page
  // automatically shows 'view' once Supabase resolves with an existing snapshot,
  // and users can explicitly request 'create' with a local flag.
  const [forceCreate, setForceCreate] = useState(false);
  const showCreate = forceCreate || !activeSnapshot;

  const [isSaving, setIsSaving] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const handleCreateNew = () => {
    // Free users: count only unlocked snapshots against the limit.
    // Locked snapshots are inaccessible on Free but should not consume the slot.
    const plan = normalizePlan(profile?.plan);
    const countAgainstLimit =
      plan === 'free'
        ? snapshots.filter(s => !s.isLocked).length
        : snapshots.length;

    if (countAgainstLimit >= capabilities.maxSnapshots) {
      setShowUpgrade(true);
      return;
    }
    setForceCreate(true);
  };

  // While the initial load is in flight (no cache, first boot) show nothing —
  // avoids the wizard flashing before the existing snapshot arrives.
  if (isLoading && snapshots.length === 0) {
    return (
      <div className="snapshot-page">
        <div className="page-content">
          <div className="snapshot-page__header">
            <h1>{t.snapshot.pageTitle}</h1>
          </div>
        </div>
      </div>
    );
  }

  const handleSave = async (data: CreateSnapshotDTO) => {
    setIsSaving(true);
    try {
      const isFirst = snapshots.length === 0;
      await createSnapshot(data);
      trackEvent('snapshot_created');
      if (isFirst && profile?.id) {
        const key = `easeful_first_snapshot_${profile.id}`;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, '1');
          trackEvent('first_snapshot_created');
        }
      }
      navigate('/scenarios');
    } catch (error) {
      console.error('Failed to save snapshot:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // VIEW mode
  if (!showCreate && activeSnapshot) {
    return (
      <>
        <div className="snapshot-page">
          <motion.div
            className="page-content"
            variants={pageContainer}
            initial={fromAuth ? "hidden" : false}
            animate="visible"
          >
            <motion.div className="snapshot-page__header" variants={pageItem}>
              <h1>{t.snapshot.pageTitle}</h1>
              <p>{t.snapshot.pageSubtitleView}</p>
            </motion.div>

            <motion.div className="snapshot-page__content" variants={pageItem}>
              <SnapshotView snapshot={activeSnapshot} onCreateNew={handleCreateNew} fromAuth={fromAuth} />
            </motion.div>
          </motion.div>
        </div>

        <UpgradeModal
          isOpen={showUpgrade}
          reason="snapshot-limit"
          onClose={() => setShowUpgrade(false)}
        />
      </>
    );
  }

  // CREATE mode
  return (
    <div className="snapshot-page">
      <motion.div
        className="page-content"
        variants={pageContainer}
        initial={fromAuth ? "hidden" : false}
        animate="visible"
      >
        <motion.div className="snapshot-page__header" variants={pageItem}>
          <h1>{t.snapshot.pageTitle}</h1>
          <p>{t.snapshot.pageSubtitleCreate}</p>
        </motion.div>

        <motion.div className="snapshot-page__wizard" variants={pageItem}>
          <SnapshotWizard onSave={handleSave} isSaving={isSaving} existingNames={existingNames} />
        </motion.div>
      </motion.div>
    </div>
  );
}
