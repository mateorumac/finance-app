import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CreateSnapshotDTO } from '../types';
import { useAppData } from '../context/AppDataContext';
import { SnapshotWizard } from '../components/snapshot';
import './SnapshotPage.css';

export function SnapshotPage() {
  const [isSaving, setIsSaving] = useState(false);
  const { createSnapshot, snapshots } = useAppData();
  const navigate = useNavigate();
  const existingNames = snapshots.map(s => s.name);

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

  return (
    <div className="snapshot-page">
      <div className="snapshot-page__header">
        <h1>Your Financial Snapshot</h1>
        <p>Build a picture of your current financial situation.</p>
      </div>

      <div className="snapshot-page__wizard">
        <SnapshotWizard onSave={handleSave} isSaving={isSaving} existingNames={existingNames} />
      </div>
    </div>
  );
}
