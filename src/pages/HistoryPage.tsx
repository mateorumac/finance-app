import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, ConfirmModal } from '../components/ui';
import { formatCurrency } from '../constants';
import './HistoryPage.css';

interface DeleteTarget {
  type: 'snapshot' | 'scenario';
  id: string;
  name: string;
}

export function HistoryPage() {
  const navigate = useNavigate();
  const {
    snapshots,
    activeSnapshotId,
    setActiveSnapshot,
    deleteSnapshot,
    deleteScenario,
    getScenariosForSnapshot,
  } = useAppData();

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const handleSelectSnapshot = (id: string) => {
    setActiveSnapshot(id);
  };

  const handleDeleteSnapshotClick = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget({ type: 'snapshot', id, name });
  };

  const handleDeleteScenarioClick = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget({ type: 'scenario', id, name });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'snapshot') {
      await deleteSnapshot(deleteTarget.id);
    } else {
      await deleteScenario(deleteTarget.id);
    }

    setDeleteTarget(null);
  };

  const handleCancelDelete = () => {
    setDeleteTarget(null);
  };

  const handleViewResults = (scenarioId: string) => {
    navigate(`/results/${scenarioId}`);
  };

  if (snapshots.length === 0) {
    return (
      <div className="history-page">
        <div className="history-page__empty">
          <h2>No History Yet</h2>
          <p>Create your first financial snapshot to get started.</p>
          <Button onClick={() => navigate('/snapshot')}>Create Snapshot</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <div className="history-page__header">
        <h1>History</h1>
        <p>Your financial snapshots and scenarios</p>
      </div>

      <div className="history-list">
        {snapshots.map(snapshot => {
          const snapshotScenarios = getScenariosForSnapshot(snapshot.id);
          const isActive = snapshot.id === activeSnapshotId;
          const avgIncome =
            (snapshot.primaryIncome.min + snapshot.primaryIncome.max) / 2 +
            (snapshot.sideIncome.min + snapshot.sideIncome.max) / 2;

          return (
            <Card
              key={snapshot.id}
              className={`history-card ${isActive ? 'history-card--active' : ''}`}
              onClick={() => handleSelectSnapshot(snapshot.id)}
            >
              <div className="history-card__header">
                <div className="history-card__info">
                  <h3>{snapshot.name}</h3>
                  <span className="history-card__date">
                    {new Date(snapshot.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="history-card__actions">
                  {isActive && <span className="history-card__badge">Active</span>}
                  <button
                    className="history-card__delete"
                    onClick={(e) => handleDeleteSnapshotClick(snapshot.id, snapshot.name, e)}
                    aria-label="Delete snapshot"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="history-card__summary">
                <span>Avg Monthly Income: {formatCurrency(avgIncome)}</span>
                <span>Savings: {formatCurrency(snapshot.liquidSavings)}</span>
              </div>

              {snapshotScenarios.length > 0 && (
                <div className="history-card__scenarios">
                  <span className="history-card__scenarios-label">Scenarios:</span>
                  <div className="history-card__scenario-list">
                    {snapshotScenarios.map(scenario => (
                      <div
                        key={scenario.id}
                        className="history-scenario"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewResults(scenario.id);
                        }}
                      >
                        <span className="history-scenario__name">{scenario.name}</span>
                        <button
                          className="history-scenario__delete"
                          onClick={(e) => handleDeleteScenarioClick(scenario.id, scenario.name, e)}
                          aria-label="Delete scenario"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <div className="history-page__actions">
        <Button fullWidth onClick={() => navigate('/snapshot')}>
          Create New Snapshot
        </Button>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteTarget !== null}
        title={
          deleteTarget?.type === 'snapshot'
            ? 'Delete snapshot?'
            : 'Delete scenario?'
        }
        message={
          deleteTarget?.type === 'snapshot'
            ? 'This will remove the snapshot and all its scenarios. This action cannot be undone.'
            : 'This scenario will be permanently removed. This action cannot be undone.'
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}
