import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CreateScenarioDTO, Range } from '../types';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, CardHeader, RangeSlider, Input } from '../components/ui';
import { SLIDER_CONFIGS } from '../constants';
import { createStayScenario, createQuitScenario } from '../utils/calculations';
import './ScenariosPage.css';

type ScenarioType = 'stay' | 'quit' | 'quit-side' | 'reduce' | 'raise' | 'custom';

export function ScenariosPage() {
  const navigate = useNavigate();
  const { snapshots, activeSnapshotId, createScenario, getScenariosForSnapshot } = useAppData();

  const [selectedType, setSelectedType] = useState<ScenarioType | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('Custom Scenario');
  const [customIncome, setCustomIncome] = useState<Range>({ min: 0, max: 0 });
  const [customSideIncome, setCustomSideIncome] = useState<Range>({ min: 0, max: 500 });
  const [isCreating, setIsCreating] = useState(false);

  // New scenario inputs
  const [quitSideIncome, setQuitSideIncome] = useState<Range>({ min: 500, max: 1500 });
  const [expenseReduction, setExpenseReduction] = useState(20); // percentage
  const [newIncome, setNewIncome] = useState<Range>({ min: 3000, max: 4000 });

  const activeSnapshot = snapshots.find(s => s.id === activeSnapshotId);
  const existingScenarios = activeSnapshotId ? getScenariosForSnapshot(activeSnapshotId) : [];

  // Initialize new income based on current income (with a modest increase)
  useEffect(() => {
    if (activeSnapshot) {
      const currentMin = activeSnapshot.primaryIncome.min;
      const currentMax = activeSnapshot.primaryIncome.max;
      // Default to ~20% increase
      setNewIncome({
        min: Math.round(currentMin * 1.2 / 100) * 100,
        max: Math.round(currentMax * 1.2 / 100) * 100,
      });
    }
  }, [activeSnapshot]);

  const handleOpenCustomForm = () => {
    setSelectedType('custom');
    setShowCustomForm(true);
  };

  const handleCloseCustomForm = () => {
    setShowCustomForm(false);
    setSelectedType(null);
  };

  const handleCreateScenario = async () => {
    if (!activeSnapshotId || !activeSnapshot) return;

    setIsCreating(true);
    try {
      let scenarioData: CreateScenarioDTO;

      if (selectedType === 'stay') {
        scenarioData = createStayScenario(activeSnapshotId);
      } else if (selectedType === 'quit') {
        scenarioData = createQuitScenario(activeSnapshotId);
      } else if (selectedType === 'quit-side') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: 'Quit Job + Side Income',
          type: 'quit-side',
          adjustments: {
            primaryIncome: { min: 0, max: 0 },
            sideIncome: quitSideIncome,
            fixedCosts: null,
            variableCosts: null,
          },
        };
      } else if (selectedType === 'reduce') {
        // Apply percentage reduction to both fixed and variable costs
        const reductionFactor = 1 - expenseReduction / 100;
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: `Reduce Expenses (${expenseReduction}%)`,
          type: 'reduce',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: {
              min: Math.round(activeSnapshot.fixedCosts.min * reductionFactor),
              max: Math.round(activeSnapshot.fixedCosts.max * reductionFactor),
            },
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * reductionFactor),
              max: Math.round(activeSnapshot.variableCosts.max * reductionFactor),
            },
          },
        };
      } else if (selectedType === 'raise') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: 'New Job / Raise',
          type: 'raise',
          adjustments: {
            primaryIncome: newIncome,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
          },
        };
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
            <p>Keep current income, see your runway if nothing changes.</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'quit' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('quit'); setShowCustomForm(false); }}
          >
            <h3>Quit Job</h3>
            <p>Leave your job and see how long your savings can support you.</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'quit-side' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('quit-side'); setShowCustomForm(false); }}
          >
            <h3>Quit Job + Side Income</h3>
            <p>Leave your job, but keep a part-time or side income.</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'reduce' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('reduce'); setShowCustomForm(false); }}
          >
            <h3>Reduce Expenses</h3>
            <p>See how cutting your expenses affects your financial runway.</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'raise' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => { setSelectedType('raise'); setShowCustomForm(false); }}
          >
            <h3>New Job / Raise</h3>
            <p>Test how a higher income would change your financial outlook.</p>
          </Card>
        </div>

        {/* Inline adjustments for scenarios that need them */}
        {selectedType === 'quit-side' && (
          <Card padding="md" className="scenario-adjustments">
            <RangeSlider
              label="Expected Side Income"
              value={quitSideIncome}
              onChange={setQuitSideIncome}
              min={SLIDER_CONFIGS.sideIncome.min}
              max={SLIDER_CONFIGS.sideIncome.max}
              step={SLIDER_CONFIGS.sideIncome.step}
              helpText="Part-time, freelance, or other income you'd keep"
            />
          </Card>
        )}

        {selectedType === 'reduce' && (
          <Card padding="md" className="scenario-adjustments">
            <div className="expense-presets">
              <span className="expense-presets__label">Reduce expenses by</span>
              <div className="expense-presets__options">
                {[10, 20, 30].map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    className={`expense-preset ${expenseReduction === percent ? 'expense-preset--selected' : ''}`}
                    onClick={() => setExpenseReduction(percent)}
                  >
                    {percent}%
                  </button>
                ))}
              </div>
            </div>
          </Card>
        )}

        {selectedType === 'raise' && (
          <Card padding="md" className="scenario-adjustments">
            <RangeSlider
              label="New Monthly Income"
              value={newIncome}
              onChange={setNewIncome}
              min={SLIDER_CONFIGS.income.min}
              max={SLIDER_CONFIGS.income.max}
              step={SLIDER_CONFIGS.income.step}
              helpText="Your expected income after the raise or new job"
            />
          </Card>
        )}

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
