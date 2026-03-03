import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import type { CreateSnapshotDTO, Snapshot } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTranslation } from '../context/I18nContext';
import { SnapshotWizard } from '../components/snapshot';
import { Button, Card, UpgradeModal } from '../components/ui';
import { getCapabilities } from '../utils/capabilities';
import './SnapshotPage.css';

function formatDate(dateString: string, lang: string): string {
  return new Date(dateString).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });
}

interface SnapshotViewProps {
  snapshot: Snapshot;
  onCreateNew: () => void;
}

function SnapshotView({ snapshot, onCreateNew }: SnapshotViewProps) {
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
        {/* Meta header */}
        <div className="snapshot-view__meta">
          <span className="snapshot-view__name">{snapshot.name}</span>
          <span className="snapshot-view__date">{t.snapshot.createdOn} {formatDate(snapshot.createdAt, lang)}</span>
        </div>

      {/* Summary rows */}
      <div className="snapshot-view__summary">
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
      </div>

      {/* Actions */}
      <div className="snapshot-view__actions">
        <Button onClick={onCreateNew}>{t.snapshot.createNew}</Button>
        <Button variant="secondary" onClick={() => navigate('/scenarios')}>
          {t.snapshot.viewScenarios}
        </Button>
      </div>

      <div className="snapshot-view__footer">
        <Link to="/history" className="snapshot-view__link">
          {t.snapshot.manageSnapshots}
        </Link>
      </div>
    </Card>
  );
}

export function SnapshotPage() {
  const { createSnapshot, snapshots, activeSnapshotId, getSnapshot, isLoading } = useAppData();
  const { profile } = useAuth();
  const capabilities = getCapabilities(profile?.plan);
  const navigate = useNavigate();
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
    if (snapshots.length >= capabilities.maxSnapshots) {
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
      await createSnapshot(data);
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
          <div className="page-content">
            <div className="snapshot-page__header">
              <h1>{t.snapshot.pageTitle}</h1>
              <p>{t.snapshot.pageSubtitleView}</p>
            </div>

            <div className="snapshot-page__content">
              <SnapshotView snapshot={activeSnapshot} onCreateNew={handleCreateNew} />
            </div>
          </div>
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
      <div className="page-content">
        <div className="snapshot-page__header">
          <h1>{t.snapshot.pageTitle}</h1>
          <p>{t.snapshot.pageSubtitleCreate}</p>
        </div>

        <div className="snapshot-page__wizard">
          <SnapshotWizard onSave={handleSave} isSaving={isSaving} existingNames={existingNames} />
        </div>
      </div>
    </div>
  );
}
