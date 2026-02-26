import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import type { CreateSnapshotDTO, Snapshot } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useSettings } from '../context/SettingsContext';
import { SnapshotWizard } from '../components/snapshot';
import { Button, Card } from '../components/ui';
import './SnapshotPage.css';

type PageMode = 'view' | 'create';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

interface SnapshotViewProps {
  snapshot: Snapshot;
  onCreateNew: () => void;
}

function SnapshotView({ snapshot, onCreateNew }: SnapshotViewProps) {
  const navigate = useNavigate();
  const { formatMoney } = useSettings();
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
          <span className="snapshot-view__date">Created {formatDate(snapshot.createdAt)}</span>
        </div>

      {/* Summary rows */}
      <div className="snapshot-view__summary">
        <div className="snapshot-view__row">
          <span className="snapshot-view__label">Income</span>
          <span className="snapshot-view__value snapshot-view__value--positive">
            {formatRange(totalIncome.min, totalIncome.max)}
          </span>
        </div>
        <div className="snapshot-view__row">
          <span className="snapshot-view__label">Expenses</span>
          <span className="snapshot-view__value snapshot-view__value--negative">
            {formatRange(totalExpenses.min, totalExpenses.max)}
          </span>
        </div>
        <div className="snapshot-view__row">
          <span className="snapshot-view__label">Savings</span>
          <span className="snapshot-view__value">{formatMoney(totalSavings)}</span>
        </div>
        <div className="snapshot-view__row">
          <span className="snapshot-view__label">Debt</span>
          <span className="snapshot-view__value">
            {snapshot.totalDebt > 0 ? formatMoney(snapshot.totalDebt) : 'None'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="snapshot-view__actions">
        <Button onClick={onCreateNew}>Create New Snapshot</Button>
        <Button variant="secondary" onClick={() => navigate('/scenarios')}>
          View Scenarios
        </Button>
      </div>

      <div className="snapshot-view__footer">
        <Link to="/history" className="snapshot-view__link">
          Manage snapshots
        </Link>
      </div>
    </Card>
  );
}

export function SnapshotPage() {
  const { createSnapshot, snapshots, activeSnapshotId, getSnapshot } = useAppData();
  const navigate = useNavigate();
  const existingNames = snapshots.map(s => s.name);

  const activeSnapshot = activeSnapshotId ? getSnapshot(activeSnapshotId) : null;
  const hasActiveSnapshot = !!activeSnapshot;

  const [mode, setMode] = useState<PageMode>(hasActiveSnapshot ? 'view' : 'create');
  const [isSaving, setIsSaving] = useState(false);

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

  const handleCreateNew = () => {
    setMode('create');
  };

  // VIEW mode
  if (mode === 'view' && activeSnapshot) {
    return (
      <div className="snapshot-page">
        <div className="page-content">
          <div className="snapshot-page__header">
            <h1>Your Financial Snapshot</h1>
            <p>This is your current financial state.</p>
          </div>

          <div className="snapshot-page__content">
            <SnapshotView snapshot={activeSnapshot} onCreateNew={handleCreateNew} />
          </div>
        </div>
      </div>
    );
  }

  // CREATE mode
  return (
    <div className="snapshot-page">
      <div className="page-content">
        <div className="snapshot-page__header">
          <h1>Your Financial Snapshot</h1>
          <p>Build a picture of your current financial situation.</p>
        </div>

        <div className="snapshot-page__wizard">
          <SnapshotWizard onSave={handleSave} isSaving={isSaving} existingNames={existingNames} />
        </div>
      </div>
    </div>
  );
}
