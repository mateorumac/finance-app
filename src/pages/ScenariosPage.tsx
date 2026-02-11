import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import type { CreateScenarioDTO, Range } from '../types';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, RangeSlider, Input } from '../components/ui';
import { MonthlyCheckIn } from '../components/snapshot';
import { SLIDER_CONFIGS } from '../constants';
import { createStayScenario, createQuitScenario } from '../utils/calculations';
import './ScenariosPage.css';

type ScenarioType = 'stay' | 'quit' | 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom';

export function ScenariosPage() {
  const navigate = useNavigate();
  const { snapshots, activeSnapshotId, createScenario, getScenariosForSnapshot } = useAppData();

  const [selectedType, setSelectedType] = useState<ScenarioType | null>(null);
  const [customName, setCustomName] = useState('Custom Scenario');
  const [customIncome, setCustomIncome] = useState<Range>({ min: 0, max: 0 });
  const [customSideIncome, setCustomSideIncome] = useState<Range>({ min: 0, max: 500 });
  const [isCreating, setIsCreating] = useState(false);

  // Modal state for scenarios with required input
  const [configModalType, setConfigModalType] = useState<'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom' | null>(null);
  const [isModalClosing, setIsModalClosing] = useState(false);

  // Scenario inputs
  const [quitSideIncome, setQuitSideIncome] = useState<Range>({ min: 500, max: 1500 });
  const [expenseReduction, setExpenseReduction] = useState(20); // percentage
  const [newIncome, setNewIncome] = useState<Range>({ min: 3000, max: 4000 });

  // Move scenario inputs
  const [moveUpfrontCost, setMoveUpfrontCost] = useState(5000);
  const [moveMonthlyCostChange, setMoveMonthlyCostChange] = useState(0);

  // Buy scenario inputs
  const [buyUpfrontCost, setBuyUpfrontCost] = useState(10000);
  const [buyMonthlyCostChange, setBuyMonthlyCostChange] = useState(0);

  // Scenarios that require input configuration
  const scenariosWithInput: ScenarioType[] = ['quit-side', 'reduce', 'raise', 'move', 'buy'];

  const activeSnapshot = snapshots.find(s => s.id === activeSnapshotId);
  const existingScenarios = activeSnapshotId ? getScenariosForSnapshot(activeSnapshotId) : [];

  // Find the previous snapshot for the check-in banner (newest first, so index 1 is previous)
  const previousSnapshot = snapshots.length > 1 ? snapshots[1] : null;

  // Show only 2 most recent scenarios (assume array is chronological, take last 2)
  const recentScenarios = existingScenarios.slice(-2).reverse();
  const hasMoreScenarios = existingScenarios.length > 2;

  // Floating CTA should show for simple scenarios (stay/quit) when no modal is open
  const showFloatingCTA = selectedType !== null &&
    !scenariosWithInput.includes(selectedType) &&
    selectedType !== 'custom' &&
    configModalType === null;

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

  const handleOpenCustomModal = () => {
    setSelectedType('custom');
    setConfigModalType('custom');
  };

  const handleScenarioSelect = (type: ScenarioType) => {
    if (scenariosWithInput.includes(type)) {
      // Open modal for scenarios requiring input
      setConfigModalType(type as 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy');
      setSelectedType(type);
    } else {
      // Direct selection for simple scenarios
      setConfigModalType(null);
      setSelectedType(type);
    }
  };

  const handleCloseConfigModal = () => {
    setIsModalClosing(true);
    setTimeout(() => {
      setConfigModalType(null);
      setSelectedType(null);
      setIsModalClosing(false);
    }, 200); // Match animation duration
  };

  const handleConfigModalCreate = () => {
    handleCreateScenario();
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
          name: `Cut expenses (${expenseReduction}%)`,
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
      } else if (selectedType === 'move') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: 'Move to a new place',
          type: 'move',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            savingsAdjustment: moveUpfrontCost,
            monthlyExpenseChange: moveMonthlyCostChange,
          },
        };
      } else if (selectedType === 'buy') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: 'Buy something big',
          type: 'buy',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            savingsAdjustment: buyUpfrontCost,
            monthlyExpenseChange: buyMonthlyCostChange,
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
        <div className="page-content">
          <div className="scenarios-page__empty">
            <h2>No Snapshot Found</h2>
            <p>Create a financial snapshot first to start comparing scenarios.</p>
            <Button onClick={() => navigate('/snapshot')}>Create Snapshot</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`scenarios-page${showFloatingCTA ? ' scenarios-page--with-cta' : ''}`}>
      <div className="page-content">
        <div className="scenarios-page__header">
          <div className="scenarios-page__title-row">
            <h1>Decision Lab</h1>
            <span className="scenarios-page__snapshot-pill">
              Snapshot: {activeSnapshot.name}
            </span>
          </div>
          <p>Model different choices and see how they change your runway.</p>
        </div>

        {/* Snapshot comparison banner - shown when 2+ snapshots exist */}
        {previousSnapshot && activeSnapshot && (
          <MonthlyCheckIn
            currentSnapshot={activeSnapshot}
            previousSnapshot={previousSnapshot}
          />
        )}

        {existingScenarios.length > 0 && (
          <section className="scenarios-section">
          <h2 className="scenarios-section__title">Your Scenarios</h2>
          <div className="scenarios-list">
            {recentScenarios.map(scenario => (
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
          {hasMoreScenarios && (
            <button
              type="button"
              className="scenarios-view-all"
              onClick={() => navigate('/history')}
            >
              View all scenarios
            </button>
          )}
        </section>
      )}

      <section className="scenarios-section">
        <h2 className="scenarios-section__title">Create New Scenario</h2>

        {/* Work & Income category */}
        <h3 className="scenario-category__title">Work & Income</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'stay' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => handleScenarioSelect('stay')}
          >
            <h3>Stay at Job</h3>
            <p>Keep current income, see your runway if nothing changes.</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'quit' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => handleScenarioSelect('quit')}
          >
            <h3>Quit Job</h3>
            <p>Leave your job and see how long your savings can support you.</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('quit-side')}
          >
            <h3>Quit Job + Side Income</h3>
            <p>Leave your job, but keep a part-time or side income.</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('raise')}
          >
            <h3>New Job / Raise</h3>
            <p>Test how a higher income would change your financial outlook.</p>
          </Card>
        </div>

        {/* Life Decisions category */}
        <h3 className="scenario-category__title">Life Decisions</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('reduce')}
          >
            <h3>Cut monthly expenses</h3>
            <p>See how cutting your expenses affects your financial runway.</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('move')}
          >
            <h3>Move to a new place</h3>
            <p>Test how a move changes your monthly costs and runway.</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('buy')}
          >
            <h3>Buy something big</h3>
            <p>See how a large one-time purchase affects your safety buffer and runway.</p>
          </Card>
        </div>
        </section>
      </div>

      {/* FAB for custom scenario creation - hidden when floating CTA is visible */}
      {!configModalType && !showFloatingCTA && (
        <button
          type="button"
          className="scenarios-fab"
          onClick={handleOpenCustomModal}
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

      {/* Floating CTA for simple scenarios (stay/quit) */}
      {showFloatingCTA && (
        <div className="scenarios-floating-cta">
          <button
            type="button"
            className="scenarios-floating-cta__btn"
            onClick={handleCreateScenario}
            disabled={isCreating}
          >
            {isCreating ? 'Creating...' : 'Calculate Results'}
          </button>
        </div>
      )}

      {/* Configuration Modal for scenarios with required input - rendered via portal */}
      {configModalType && createPortal(
        <div
          className={`scenario-modal__backdrop${isModalClosing ? ' scenario-modal__backdrop--closing' : ''}`}
          onClick={handleCloseConfigModal}
        >
          <div
            className={`scenario-modal${isModalClosing ? ' scenario-modal--closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {configModalType === 'quit-side' && (
              <>
                <h2 className="scenario-modal__title">Quit Job + Side Income</h2>
                <p className="scenario-modal__description">
                  Leave your job, but keep a part-time or side income.
                </p>
                <div className="scenario-modal__content">
                  <RangeSlider
                    label="Expected Side Income"
                    value={quitSideIncome}
                    onChange={setQuitSideIncome}
                    min={SLIDER_CONFIGS.sideIncome.min}
                    max={SLIDER_CONFIGS.sideIncome.max}
                    step={SLIDER_CONFIGS.sideIncome.step}
                    helpText="Part-time, freelance, or other income you'd keep"
                  />
                </div>
              </>
            )}

            {configModalType === 'reduce' && (
              <>
                <h2 className="scenario-modal__title">Cut monthly expenses</h2>
                <p className="scenario-modal__description">
                  See how cutting your expenses affects your financial runway.
                </p>
                <div className="scenario-modal__content">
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
                </div>
              </>
            )}

            {configModalType === 'move' && (
              <>
                <h2 className="scenario-modal__title">Move to a new place</h2>
                <p className="scenario-modal__description">
                  Test how a move changes your monthly costs and runway.
                </p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">Upfront moving cost</label>
                    <p className="scenario-input-group__help">One-time cost paid from your savings</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={moveUpfrontCost}
                      onChange={(e) => setMoveUpfrontCost(Math.max(0, Number(e.target.value)))}
                      min={0}
                      step={100}
                    />
                  </div>
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">Monthly cost change</label>
                    <p className="scenario-input-group__help">Negative = cheaper, positive = more expensive</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={moveMonthlyCostChange}
                      onChange={(e) => setMoveMonthlyCostChange(Number(e.target.value))}
                      step={50}
                    />
                  </div>
                </div>
              </>
            )}

            {configModalType === 'buy' && (
              <>
                <h2 className="scenario-modal__title">Buy something big</h2>
                <p className="scenario-modal__description">
                  See how a large one-time purchase affects your safety buffer and runway.
                </p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">Upfront purchase cost</label>
                    <p className="scenario-input-group__help">One-time cost paid from your savings</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={buyUpfrontCost}
                      onChange={(e) => setBuyUpfrontCost(Math.max(0, Number(e.target.value)))}
                      min={0}
                      step={100}
                    />
                  </div>
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">Monthly cost change</label>
                    <p className="scenario-input-group__help">Ongoing costs like insurance or maintenance</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={buyMonthlyCostChange}
                      onChange={(e) => setBuyMonthlyCostChange(Math.max(0, Number(e.target.value)))}
                      min={0}
                      step={10}
                    />
                  </div>
                </div>
              </>
            )}

            {configModalType === 'raise' && (
              <>
                <h2 className="scenario-modal__title">New Job / Raise</h2>
                <p className="scenario-modal__description">
                  Test how a higher income would change your financial outlook.
                </p>
                <div className="scenario-modal__content">
                  <RangeSlider
                    label="New Monthly Income"
                    value={newIncome}
                    onChange={setNewIncome}
                    min={SLIDER_CONFIGS.income.min}
                    max={SLIDER_CONFIGS.income.max}
                    step={SLIDER_CONFIGS.income.step}
                    helpText="Your expected income after the raise or new job"
                  />
                </div>
              </>
            )}

            {configModalType === 'custom' && (
              <>
                <h2 className="scenario-modal__title">Custom Scenario</h2>
                <p className="scenario-modal__description">
                  Create your own scenario with custom income adjustments.
                </p>
                <div className="scenario-modal__content">
                  <Input
                    label="Scenario Name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., Part-time + Freelance"
                  />
                  <RangeSlider
                    label="Primary Income"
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
              </>
            )}

            <div className="scenario-modal__actions">
              <button
                type="button"
                className="scenario-modal__btn scenario-modal__btn--cancel"
                onClick={handleCloseConfigModal}
              >
                Cancel
              </button>
              <Button
                onClick={handleConfigModalCreate}
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : 'Calculate Results'}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
