import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import type { CreateScenarioDTO, Range } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useTranslation } from '../context/I18nContext';
import { Button, Card, RangeSlider, Input } from '../components/ui';
import { MonthlyCheckIn } from '../components/snapshot';
import { SLIDER_CONFIGS } from '../constants';
import { createStayScenario, createQuitScenario } from '../utils/calculations';
import './ScenariosPage.css';

type ScenarioType = 'stay' | 'quit' | 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom';

export function ScenariosPage() {
  const navigate = useNavigate();
  const { snapshots, activeSnapshotId, createScenario, getScenariosForSnapshot } = useAppData();
  const { t } = useTranslation();

  const resolveScenarioName = (name: string) => {
    const map: Record<string, string> = {
      'Stay at Current Job': t.scenarios.nameStay,
      'Stay': t.scenarios.nameStay,
      'Quit Job': t.scenarios.nameQuit,
      'Quit': t.scenarios.nameQuit,
      'Quit Job + Side Income': t.scenarios.nameQuitSide,
      'New Job / Raise': t.scenarios.nameRaise,
      'Move to a new place': t.scenarios.nameMove,
      'Buy something big': t.scenarios.nameBuy,
    };
    return map[name] ?? name;
  };

  const resolveScenarioType = (type: string) => {
    const map: Record<string, string> = {
      'stay': t.scenarios.typeStay,
      'quit': t.scenarios.typeQuit,
      'quit-side': t.scenarios.typeQuitSide,
      'reduce': t.scenarios.typeReduce,
      'raise': t.scenarios.typeRaise,
      'move': t.scenarios.typeMove,
      'buy': t.scenarios.typeBuy,
      'custom': t.scenarios.typeCustom,
    };
    return map[type] ?? type;
  };

  const [selectedType, setSelectedType] = useState<ScenarioType | null>(null);
  const [customName, setCustomName] = useState(t.scenarios.customNameDefault);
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
        scenarioData = { ...createStayScenario(activeSnapshotId), name: t.scenarios.nameStay };
      } else if (selectedType === 'quit') {
        scenarioData = { ...createQuitScenario(activeSnapshotId), name: t.scenarios.nameQuit };
      } else if (selectedType === 'quit-side') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          name: t.scenarios.nameQuitSide,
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
          name: t.scenarios.nameCutExpenses.replace('{pct}', String(expenseReduction)),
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
          name: t.scenarios.nameRaise,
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
          name: t.scenarios.nameMove,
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
          name: t.scenarios.nameBuy,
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
            <h2>{t.scenarios.noSnapshotTitle}</h2>
            <p>{t.scenarios.noSnapshotDesc}</p>
            <Button onClick={() => navigate('/snapshot')}>{t.scenarios.noSnapshotBtn}</Button>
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
            <h1>{t.scenarios.pageTitle}</h1>
            <span className="scenarios-page__snapshot-pill">
              {t.scenarios.snapshotPill.replace('{name}', activeSnapshot.name)}
            </span>
          </div>
          <p>{t.scenarios.pageSubtitle}</p>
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
          <h2 className="scenarios-section__title">{t.scenarios.yourScenarios}</h2>
          <div className="scenarios-list">
            {recentScenarios.map(scenario => (
              <Card key={scenario.id} padding="md" className="scenario-card">
                <div className="scenario-card__content">
                  <div className="scenario-card__info">
                    <h3>{resolveScenarioName(scenario.name)}</h3>
                    <span className="scenario-card__type">{resolveScenarioType(scenario.type)}</span>
                  </div>
                  <Button size="sm" onClick={() => handleViewResults(scenario.id)}>
                    {t.scenarios.viewResults}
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
              {t.scenarios.viewAll}
            </button>
          )}
        </section>
      )}

      <section className="scenarios-section">
        <h2 className="scenarios-section__title">{t.scenarios.createNew}</h2>

        {/* Work & Income category */}
        <h3 className="scenario-category__title">{t.scenarios.categoryWork}</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'stay' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => handleScenarioSelect('stay')}
          >
            <h3>{t.scenarios.stayTitle}</h3>
            <p>{t.scenarios.stayDesc}</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card ${selectedType === 'quit' ? 'scenario-type-card--selected' : ''}`}
            onClick={() => handleScenarioSelect('quit')}
          >
            <h3>{t.scenarios.quitTitle}</h3>
            <p>{t.scenarios.quitDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('quit-side')}
          >
            <h3>{t.scenarios.quitSideTitle}</h3>
            <p>{t.scenarios.quitSideDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('raise')}
          >
            <h3>{t.scenarios.raiseTitle}</h3>
            <p>{t.scenarios.raiseDesc}</p>
          </Card>
        </div>

        {/* Life Decisions category */}
        <h3 className="scenario-category__title">{t.scenarios.categoryLife}</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('reduce')}
          >
            <h3>{t.scenarios.reduceTitle}</h3>
            <p>{t.scenarios.reduceDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('move')}
          >
            <h3>{t.scenarios.moveTitle}</h3>
            <p>{t.scenarios.moveDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('buy')}
          >
            <h3>{t.scenarios.buyTitle}</h3>
            <p>{t.scenarios.buyDesc}</p>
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
          aria-label={t.scenarios.fabAriaLabel}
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
            {isCreating ? t.scenarios.calculating : t.scenarios.calculateResults}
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
                <h2 className="scenario-modal__title">{t.scenarios.quitSideModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.quitSideModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <RangeSlider
                    label={t.scenarios.quitSideSideIncomeLabel}
                    value={quitSideIncome}
                    onChange={setQuitSideIncome}
                    min={SLIDER_CONFIGS.sideIncome.min}
                    max={SLIDER_CONFIGS.sideIncome.max}
                    step={SLIDER_CONFIGS.sideIncome.step}
                    helpText={t.scenarios.quitSideSideIncomeHelp}
                  />
                </div>
              </>
            )}

            {configModalType === 'reduce' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.reduceModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.reduceModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <div className="expense-presets">
                    <span className="expense-presets__label">{t.scenarios.reduceBy}</span>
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
                <h2 className="scenario-modal__title">{t.scenarios.moveModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.moveModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.moveUpfrontLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.moveUpfrontHelp}</p>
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
                    <label className="scenario-input-group__label">{t.scenarios.moveMonthlyLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.moveMonthlyHelp}</p>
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
                <h2 className="scenario-modal__title">{t.scenarios.buyModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.buyModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.buyUpfrontLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.buyUpfrontHelp}</p>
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
                    <label className="scenario-input-group__label">{t.scenarios.buyMonthlyLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.buyMonthlyHelp}</p>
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
                <h2 className="scenario-modal__title">{t.scenarios.raiseModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.raiseModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <RangeSlider
                    label={t.scenarios.raiseIncomeLabel}
                    value={newIncome}
                    onChange={setNewIncome}
                    min={SLIDER_CONFIGS.income.min}
                    max={SLIDER_CONFIGS.income.max}
                    step={SLIDER_CONFIGS.income.step}
                    helpText={t.scenarios.raiseIncomeHelp}
                  />
                </div>
              </>
            )}

            {configModalType === 'custom' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.customModalTitle}</h2>
                <p className="scenario-modal__description">
                  {t.scenarios.customModalDesc}
                </p>
                <div className="scenario-modal__content">
                  <Input
                    label={t.scenarios.customNameLabel}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={t.scenarios.customNamePlaceholder}
                  />
                  <RangeSlider
                    label={t.scenarios.customPrimaryLabel}
                    value={customIncome}
                    onChange={setCustomIncome}
                    min={SLIDER_CONFIGS.income.min}
                    max={SLIDER_CONFIGS.income.max}
                    step={SLIDER_CONFIGS.income.step}
                    helpText={t.scenarios.customPrimaryHelp}
                  />
                  <RangeSlider
                    label={t.scenarios.customSideLabel}
                    value={customSideIncome}
                    onChange={setCustomSideIncome}
                    min={SLIDER_CONFIGS.sideIncome.min}
                    max={SLIDER_CONFIGS.sideIncome.max}
                    step={SLIDER_CONFIGS.sideIncome.step}
                    helpText={t.scenarios.customSideHelp}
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
                {t.scenarios.cancel}
              </button>
              <Button
                onClick={handleConfigModalCreate}
                disabled={isCreating}
              >
                {isCreating ? t.scenarios.calculating : t.scenarios.calculateResults}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
