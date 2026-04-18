import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { CreateSnapshotDTO, Snapshot } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { SnapshotWizard } from '../components/snapshot';
import { Button, UpgradeModal, SnapshotDeltaCard, PurchaseCheckModal } from '../components/ui';
import { getCapabilities, normalizePlan } from '../utils/capabilities';
import { trackEvent } from '../utils/analytics';
import { calculateMonthlyCashFlow, calculateRunway, determineZone } from '../utils/calculations';
import { calculateSnapshotDelta } from '../utils/snapshotDelta';
import type { SnapshotDelta } from '../utils/snapshotDelta';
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
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.18 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0, 0.35, 1] as [number, number, number, number] } },
};

// Premium app-open entrance — only plays when skipping the welcome screen.
// Uses imperative animate-state flip (hidden→visible via useEffect) to bypass
// AnimatePresence initial={false} which would otherwise suppress all initial animations.
const appOpenEase = [0.16, 1, 0.3, 1] as [number, number, number, number];

const appOpenCardContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, ease: appOpenEase, staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const appOpenCardItem = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.55, ease: appOpenEase },
  },
};

function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}

function getLastUpdated(
  snapshot: Snapshot,
  t: { lastUpdated: string; lastUpdatedToday: string; lastUpdatedYesterday: string; lastUpdatedDaysAgo: string }
): string {
  const date = new Date(snapshot.createdAt);
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return t.lastUpdated.replace('{when}', t.lastUpdatedToday);
  if (diffDays === 1) return t.lastUpdated.replace('{when}', t.lastUpdatedYesterday);
  return t.lastUpdated.replace('{when}', t.lastUpdatedDaysAgo.replace('{n}', String(diffDays)));
}

interface SnapshotViewProps {
  snapshot: Snapshot;
  onCreateNew: () => void;
  fromAppOpen: boolean;
  onOpenPurchaseCheck: () => void;
}

const NUDGE_THRESHOLD_DAYS = 14;

function SnapshotView({ snapshot, onCreateNew, fromAppOpen, onOpenPurchaseCheck }: SnapshotViewProps) {
  const navigate = useNavigate();
  const { formatMoney } = useSettings();
  const { t } = useTranslation();

  // Imperative animate flip: start at 'hidden', advance to 'visible' after one paint.
  // This bypasses AnimatePresence initial={false} which suppresses declarative initial= animations.
  const [cardAnimate, setCardAnimate] = useState<'hidden' | 'visible'>(
    fromAppOpen ? 'hidden' : 'visible'
  );
  useEffect(() => {
    if (!fromAppOpen) return;
    const raf = requestAnimationFrame(() => setCardAnimate('visible'));
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const daysSince = Math.floor(
    (Date.now() - new Date(snapshot.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  const showNudge = daysSince >= NUDGE_THRESHOLD_DAYS;

  const realisticCashFlow = calculateMonthlyCashFlow(snapshot, 'realistic');
  const zone = determineZone(calculateRunway(snapshot, 'realistic'));

  const totalIncome = {
    min: snapshot.primaryIncome.min + snapshot.sideIncome.min,
    max: snapshot.primaryIncome.max + snapshot.sideIncome.max,
  };
  const totalExpenses = {
    min: snapshot.fixedCosts.min + snapshot.variableCosts.min + snapshot.monthlyDebtPayment.min,
    max: snapshot.fixedCosts.max + snapshot.variableCosts.max + snapshot.monthlyDebtPayment.max,
  };
  const totalSavings = snapshot.liquidSavings + snapshot.investments;

  const formatRange = (min: number, max: number) =>
    min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`;

  const zoneLabel = {
    safe: t.health.zoneSafe,
    caution: t.health.zoneCaution,
    stress: t.health.zoneStress,
    critical: t.health.zoneCritical,
  }[zone];

  const lastUpdatedStr = getLastUpdated(snapshot, t.snapshot);

  const insight =
    zone === 'safe' && realisticCashFlow >= 0
      ? t.snapshot.insightStable
      : zone === 'safe' || zone === 'caution'
        ? t.snapshot.insightCaution
        : realisticCashFlow < 0
          ? t.snapshot.insightNegative
          : t.snapshot.insightStress;

  const exploreActions: { label: string; start: string }[] = [
    { label: t.snapshot.exploreQuitJob, start: 'quit' },
    { label: t.snapshot.exploreSideIncome, start: 'quit-side' },
    { label: t.snapshot.exploreReduceExpenses, start: 'reduce' },
  ];

  const itemV = fromAppOpen ? appOpenCardItem : cardItem;

  return (
    <motion.div
      className={`snapshot-home snapshot-home--${zone}`}
      variants={fromAppOpen ? appOpenCardContainer : cardContainer}
      animate={cardAnimate}
    >
      {/* Hero */}
      <motion.div className="snapshot-home__hero" variants={itemV}>
        <div className="snapshot-home__title-row">
          <h1 className="snapshot-home__title">{t.snapshot.pageTitleView}</h1>
          <div className={`snapshot-home__zone-badge snapshot-home__zone-badge--${zone}`}>
            <span className="snapshot-home__zone-dot" />
            {zoneLabel}
          </div>
        </div>
        <p className="snapshot-home__subtitle">{t.snapshot.pageSubtitleView}</p>
        <span className="snapshot-home__last-updated">{lastUpdatedStr}</span>
      </motion.div>

      {/* Recap */}
      <motion.div className="snapshot-home__recap" variants={itemV}>
        <div className="snapshot-home__pair">
          <div className="snapshot-home__pair-row">
            <span className="snapshot-home__pair-label">{t.snapshot.labelIncome}</span>
            <span className="snapshot-home__pair-value snapshot-home__pair-value--income">
              {formatRange(totalIncome.min, totalIncome.max)}
            </span>
          </div>
          <div className="snapshot-home__pair-row">
            <span className="snapshot-home__pair-label">{t.snapshot.labelExpenses}</span>
            <span className="snapshot-home__pair-value">
              {formatRange(totalExpenses.min, totalExpenses.max)}
            </span>
          </div>
        </div>

        <div className="snapshot-home__net">
          <span className="snapshot-home__net-label">{t.snapshot.netMonthly}</span>
          <span className={`snapshot-home__net-value snapshot-home__net-value--${realisticCashFlow >= 0 ? 'pos' : 'neg'}`}>
            {realisticCashFlow >= 0 ? '+' : ''}{formatMoney(realisticCashFlow)}
          </span>
        </div>

        <div className="snapshot-home__divider" />

        <div className="snapshot-home__savings-row">
          <span className="snapshot-home__savings-label">{t.snapshot.labelSavings}</span>
          <span className="snapshot-home__savings-value">{formatMoney(totalSavings)}</span>
        </div>

        <div className="snapshot-home__debt-row">
          <span className="snapshot-home__debt-label">{t.snapshot.labelDebt}</span>
          <span className="snapshot-home__debt-value">
            {snapshot.totalDebt > 0 ? formatMoney(snapshot.totalDebt) : t.snapshot.noDebt}
          </span>
        </div>
      </motion.div>

      {/* Insight */}
      <motion.p className="snapshot-home__insight" variants={itemV}>
        {insight}
      </motion.p>

      {/* Purchase Check card */}
      <motion.button
        className="snapshot-home__purchase-card"
        variants={itemV}
        onClick={onOpenPurchaseCheck}
      >
        <div className="snapshot-home__purchase-card-text">
          <span className="snapshot-home__purchase-card-title">{t.purchaseCheck.cardTitle}</span>
          <span className="snapshot-home__purchase-card-body">{t.purchaseCheck.cardBody}</span>
        </div>
        <span className="snapshot-home__purchase-card-cta">
          {t.purchaseCheck.cardCta}
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3l5 5-5 5" />
          </svg>
        </span>
      </motion.button>

      {/* Explore */}
      <motion.div className="snapshot-home__explore" variants={itemV}>
        <p className="snapshot-home__explore-title">{t.snapshot.exploreTitle}</p>
        <div className="snapshot-home__explore-list">
          {exploreActions.map(({ label, start }) => (
            <button
              key={start}
              className="snapshot-home__explore-row"
              onClick={() => navigate(`/scenarios?start=${start}`)}
            >
              <span className="snapshot-home__explore-label">{label}</span>
              <ChevronRight />
            </button>
          ))}
        </div>
      </motion.div>

      {/* Check-in nudge */}
      {showNudge && (
        <motion.div className="snapshot-home__nudge" variants={itemV}>
          <div>
            <p className="snapshot-home__nudge-title">{t.snapshot.nudgeTitle}</p>
            <p className="snapshot-home__nudge-body">
              {t.snapshot.nudgeBody.replace('{n}', String(daysSince))}
            </p>
          </div>
          <Button variant="secondary" fullWidth onClick={onCreateNew}>
            {t.snapshot.nudgeCta}
          </Button>
        </motion.div>
      )}

      {/* CTAs */}
      <motion.div className="snapshot-home__cta" variants={itemV}>
        <Button onClick={() => navigate('/scenarios')}>{t.snapshot.exploreScenarios}</Button>
        {!showNudge && (
          <Button variant="secondary" onClick={onCreateNew}>{t.snapshot.updateSnapshot}</Button>
        )}
        <div className="snapshot-home__footer">
          <Link to="/history" className="snapshot-home__footer-link">
            {t.snapshot.seeHistory}
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function SnapshotPage() {
  const { createSnapshot, snapshots, activeSnapshotId, getSnapshot, isLoading } = useAppData();
  const { profile } = useAuth();
  const capabilities = getCapabilities(profile?.plan);
  const navigate = useNavigate();
  const location = useLocation();
  const fromAppOpen = location.state?.fromAppOpen === true;
  const { t } = useTranslation();
  const existingNames = snapshots.map(s => s.name);

  const activeSnapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : null;
  const zone = activeSnapshot ? determineZone(calculateRunway(activeSnapshot, 'realistic')) : null;

  type PageMode = 'view' | 'create' | 'delta';
  const [pageMode, setPageMode] = useState<PageMode>(
    !isLoading && !activeSnapshot ? 'create' : 'view'
  );
  const [deltaContext, setDeltaContext] = useState<SnapshotDelta | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showPurchaseCheck, setShowPurchaseCheck] = useState(false);

  const handleCreateNew = () => {
    const plan = normalizePlan(profile?.plan);
    const countAgainstLimit =
      plan === 'free'
        ? snapshots.filter(s => !s.isLocked).length
        : snapshots.length;

    if (countAgainstLimit >= capabilities.maxSnapshots) {
      setShowUpgrade(true);
      return;
    }
    setPageMode('create');
  };

  // Show nothing until data is fully ready. Covers:
  // - still fetching (isLoading)
  // - snapshots arrived but activeSnapshotId not yet dispatched (transient race)
  if (isLoading || (snapshots.length > 0 && !activeSnapshot)) return null;

  const handleSave = async (data: CreateSnapshotDTO) => {
    setIsSaving(true);
    try {
      const isFirst = snapshots.length === 0;
      const prevSnapshot = activeSnapshot;
      const newSnapshot = await createSnapshot(data);
      trackEvent('snapshot_created');
      if (isFirst && profile?.id) {
        const key = `easeful_first_snapshot_${profile.id}`;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, '1');
          trackEvent('first_snapshot_created');
        }
      }
      if (prevSnapshot) {
        // Show delta screen. Replace location state so Header re-runs its
        // scroll-listener effect and attaches to .delta-page instead of
        // .snapshot-page__content (same path, mode change only).
        navigate('/snapshot', { replace: true, state: { deltaMode: true } });
        const delta = calculateSnapshotDelta(prevSnapshot, newSnapshot);
        setDeltaContext(delta);
        setPageMode('delta');
      } else {
        // First snapshot ever — go straight to scenarios
        navigate('/scenarios');
      }
    } catch (error) {
      console.error('Failed to save snapshot:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // DELTA mode — show comparison after creating a new snapshot
  if (pageMode === 'delta' && deltaContext) {
    return (
      <div className="snapshot-page snapshot-page--delta">
        <SnapshotDeltaCard
          delta={deltaContext}
          onClose={() => {
            navigate('/snapshot', { replace: true, state: {} });
            setPageMode('view');
          }}
          onScenarios={() => navigate('/scenarios')}
        />
      </div>
    );
  }

  // VIEW mode — homepage experience
  if (pageMode === 'view' && activeSnapshot) {
    return (
      <>
        <div className={`snapshot-page snapshot-page--view${zone ? ` snapshot-page--${zone}` : ''}`}>
          <motion.div
            className="snapshot-page__content page-content"
            variants={pageContainer}
            initial={false}
            animate="visible"
          >
            <SnapshotView
              snapshot={activeSnapshot}
              onCreateNew={handleCreateNew}
              fromAppOpen={fromAppOpen}
              onOpenPurchaseCheck={() => setShowPurchaseCheck(true)}
            />
          </motion.div>
        </div>

        <UpgradeModal
          isOpen={showUpgrade}
          reason="snapshot-limit"
          onClose={() => setShowUpgrade(false)}
        />
        <PurchaseCheckModal
          isOpen={showPurchaseCheck}
          snapshotId={activeSnapshot.id}
          onClose={() => setShowPurchaseCheck(false)}
        />
      </>
    );
  }

  // Build initialData from active snapshot for pre-fill
  const wizardInitialData = activeSnapshot ? {
    primaryIncome: activeSnapshot.primaryIncome,
    sideIncome: activeSnapshot.sideIncome,
    fixedCosts: activeSnapshot.fixedCosts,
    variableCosts: activeSnapshot.variableCosts,
    liquidSavings: activeSnapshot.liquidSavings,
    investments: activeSnapshot.investments,
    totalDebt: activeSnapshot.totalDebt,
    monthlyDebtPayment: activeSnapshot.monthlyDebtPayment,
  } : undefined;

  // CREATE mode — wizard with optional pre-fill
  return (
    <div className="snapshot-page">
      <motion.div
        className="page-content"
        variants={pageContainer}
        initial={false}
        animate="visible"
      >
        <motion.div className="snapshot-page__header" variants={pageItem}>
          <h1>{t.snapshot.pageTitle}</h1>
          <p>{t.snapshot.pageSubtitleCreate}</p>
        </motion.div>

        <motion.div className="snapshot-page__wizard" variants={pageItem}>
          <SnapshotWizard
            onSave={handleSave}
            isSaving={isSaving}
            existingNames={existingNames}
            initialData={wizardInitialData}
            isUpdate={!!activeSnapshot}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}
