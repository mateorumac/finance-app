import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CreateScenarioDTO, Range } from '../types';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, CardHeader, RangeSlider, Input } from '../components/ui';
import { SLIDER_CONFIGS } from '../constants';
import { createStayScenario, createQuitScenario } from '../utils/calculations';
import './ScenariosPage.css';

type ScenarioType = 'stay' | 'quit' | 'custom';

export function ScenariosPage() {
  const navigate = useNavigate();
  const { snapshots, activeSnapshotId, createScenario, getScenariosForSnapshot } = useAppData();

  const [selectedType, setSelectedType] = useState<ScenarioType | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('Custom Scenario');
  const [customIncome, setCustomIncome] = useState<Range>({ min: 0, max: 0 });
  const [customSideIncome, setCustomSideIncome] = useState<Range>({ min: 0, max: 500 });
  const [isCreating, setIsCreating] = useState(false);

  const activeSnapshot = snapshots.find(s => s.id === activeSnapshotId);
  const existingScenarios = activeSnapshotId ? getScenariosForSnapshot(activeSnapshotId) : [];

  const handleOpenCustomForm = () => {
    setSelectedType('custom');
    setShowCustomForm(true);
  };

  const handleCloseCustomForm = () => {
    setShowCustomForm(false);
    setSelectedType(null);
  };

  const handleCreateScenario = async () => {
    if (!activeSnapshotId) return;

    setIsCreating(true);
    try {
      let scenarioData: CreateScenarioDTO;

      if (selectedType === 'stay') {
        scenarioData = createStayScenario(activeSnapshotId);
      } else if (selectedType === 'quit') {
        scenarioData = createQuitScenario(activeSnapshotId);
      } else {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: customName,
          type: 'custom',
          adjustments: {
            primaryIncome: customIncome,
            sideIncome: customSideIncome,
            fixedCosts: null,
            variableCosts: null,
          },
        };
      }

      const scenario = await createScenario(scenarioData);
      navigate(`/results/${scenario.id}`);
    } catch (error) {
      console.error('Failed to create scenario:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleViewResults = (scenarioId: string) => {
    navigate(`/results/${scenarioId}`);
  };

  if (!activeSnapshot) {
    return (
      <div className="scenarios-page">
        <div className="scenarios-page__empty">
          <h2>No Snapshot Found</h2>
          <p>Create a financial snapshot first to start comparing scenarios.</p>
          <Button onClick={() => navigate('/snapshot')}>Create Snapshot</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="scenarios-page">
      <div className="scenarios-page__header">
        <h1>Compare Scenarios</h1>
        <p>
          Based on: <strong>{activeSnapshot.name}</strong>
        </p>
      </div>

      {existingScenarios.length > 0 && (
        <section className="scenarios-section">
          <h2 className="scenarios-section__title">Your Scenarios</h2>
          <div className="scenarios-list">
            {existingScenarios.map(scenario => (
              <Card key={scenario.id} padding="md" className="scenario-card">
                <div className="scenario-card__content">
                  <div className="scenario-card__info">
                    <h3>{scenario.name}</h3>
                    <span className="scenario-card__type">{scenario.type}</span>
                  </div>
                  <Button size="sm" onClick={() => handleViewResults(scenario.id)}>
                    View Results
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="scenarios-section">
        <h2 className="scenarios-section__title">Create New Scenario</h2>

        <div className="scenario-types">
          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'stay' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('stay'); setShowCustomForm(false); }}
          >
            <h3>Stay at Job</h3>
            <p>Keep current income, see your runway if nothing changes</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'quit' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('quit'); setShowCustomForm(false); }}
          >
            <h3>Quit Job</h3>
            <p>Zero out primary income, see how long savings last</p>
          </Card>
        </div>

        {showCustomForm && (
          <Card padding="lg" className="custom-scenario-form">
            <div className="custom-scenario-form__header">
              <CardHeader title="Custom Scenario" />
              <button
                type="button"
                className="custom-scenario-form__close"
                onClick={handleCloseCustomForm}
                aria-label="Close custom form"
              >
                ×
              </button>
            </div>
            <div className="custom-scenario-fields">
              <Input
                label="Scenario Name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Part-time + Freelance"
              />
              <RangeSlider
                label="New Primary Income"
                value={customIncome}
                onChange={setCustomIncome}
                min={SLIDER_CONFIGS.income.min}
                max={SLIDER_CONFIGS.income.max}
                step={SLIDER_CONFIGS.income.step}
                helpText="What would your job income become?"
              />
              <RangeSlider
                label="Side Income"
                value={customSideIncome}
                onChange={setCustomSideIncome}
                min={SLIDER_CONFIGS.sideIncome.min}
                max={SLIDER_CONFIGS.sideIncome.max}
                step={SLIDER_CONFIGS.sideIncome.step}
                helpText="Any additional income you expect"
              />
            </div>
          </Card>
        )}

        {selectedType && (
          <Button
            size="lg"
            fullWidth
            onClick={handleCreateScenario}
            disabled={isCreating}
          >
            {isCreating ? 'Creating...' : 'Calculate Results'}
          </Button>
        )}
      </section>

      {/* FAB for custom scenario creation */}
      {!showCustomForm && (
        <button
          type="button"
          className="scenarios-fab"
          onClick={handleOpenCustomForm}
          aria-label="Create custom scenario"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}
    </div>
  );
}
