import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CreateScenarioDTO, Range } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useTranslation } from '../context/I18nContext';
import { Button, Card, RangeSlider, RangeErrors, Input, StepIndicator } from '../components/ui';
import { isReversed } from '../utils/ranges';
import { MonthlyCheckIn } from '../components/snapshot';
import { SLIDER_CONFIGS } from '../constants';
import { createStayScenario, createQuitScenario } from '../utils/calculations';
import { resolveScenarioLabel, resolveScenarioTypeLabel } from '../utils/scenarios';
import './ScenariosPage.css';

type ScenarioType = 'stay' | 'quit' | 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom' | 'reduce-hours' | 'freelance' | 'roommate' | 'invest' | 'pay-debt' | 'inflation' | 'emergency';
type CustomStep = 1 | 2 | 3;


const CUSTOM_STEP_TRANSITION = { duration: 0.18, ease: [0.4, 0, 0.2, 1] as const };
const customStepVariants = {
  enter: { opacity: 0, scale: 0.985 },
  center: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.985 },
};

export function ScenariosPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { snapshots, activeSnapshotId, createScenario, getScenariosForSnapshot } = useAppData();
  const { t } = useTranslation();

  const [selectedType, setSelectedType] = useState<ScenarioType | null>(null);
  const [customName, setCustomName] = useState(t.scenarios.customNameDefault);
  const [isCreating, setIsCreating] = useState(false);

  // Modal state for scenarios with required input
  const [configModalType, setConfigModalType] = useState<'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'custom' | 'reduce-hours' | 'freelance' | 'roommate' | 'invest' | 'pay-debt' | 'inflation' | 'emergency' | null>(null);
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
  const [buyMonthlyCostChange, setBuyMonthlyCostChange] = useState<string>('0');

  // ── Reduce hours inputs ───────────────────────────────────────────────────
  const [hoursReduction, setHoursReduction] = useState<20 | 30 | 40>(20);

  // ── Freelance inputs ──────────────────────────────────────────────────────
  const [freelanceIncome, setFreelanceIncome] = useState<Range>({ min: 2000, max: 4000 });

  // ── Roommate inputs ───────────────────────────────────────────────────────
  const [roommateReduction, setRoommateReduction] = useState<25 | 40 | 50>(40);

  // ── Invest inputs ─────────────────────────────────────────────────────────
  const [investAmount, setInvestAmount] = useState(0);
  const [investMonthly, setInvestMonthly] = useState(0);

  // ── Pay-debt inputs ───────────────────────────────────────────────────────
  const [debtPayoffAmount, setDebtPayoffAmount] = useState(0);

  // ── Inflation inputs ──────────────────────────────────────────────────────
  const [inflationRate, setInflationRate] = useState<5 | 10 | 15>(10);

  // ── Emergency expense inputs ──────────────────────────────────────────────
  const [emergencyAmount, setEmergencyAmount] = useState(0);

  // ── Custom scenario multi-step state ──────────────────────────────────────
  const [customStep, setCustomStep] = useState<CustomStep>(1);
  const [customEnabledFields, setCustomEnabledFields] = useState<Set<string>>(new Set());
  // Field values — initialised from the active snapshot when the modal opens
  const [customPrimaryIncome, setCustomPrimaryIncome] = useState<Range>({ min: 0, max: 0 });
  const [customSideIncome, setCustomSideIncome] = useState<Range>({ min: 0, max: 0 });
  const [customFixedCosts, setCustomFixedCosts] = useState<Range>({ min: 0, max: 0 });
  const [customVariableCosts, setCustomVariableCosts] = useState<Range>({ min: 0, max: 0 });
  const [customLiquidSavings, setCustomLiquidSavings] = useState(0);
  const [customInvestments, setCustomInvestments] = useState(0);
  const [customTotalDebt, setCustomTotalDebt] = useState(0);
  const [customMonthlyDebtPayment, setCustomMonthlyDebtPayment] = useState<Range>({ min: 0, max: 0 });

  // Scenarios that require input configuration
  const scenariosWithInput: ScenarioType[] = ['quit-side', 'reduce', 'raise', 'move', 'buy', 'reduce-hours', 'freelance', 'roommate', 'invest', 'pay-debt', 'inflation', 'emergency'];

  const activeSnapshot = snapshots.find(s => s.id === activeSnapshotId);
  const existingScenarios = activeSnapshotId ? getScenariosForSnapshot(activeSnapshotId) : [];

  // Find the snapshot immediately before the active one (snapshots are newest-first)
  const activeIndex = snapshots.findIndex(s => s.id === activeSnapshotId);
  const previousSnapshot = activeIndex !== -1 && activeIndex + 1 < snapshots.length
    ? snapshots[activeIndex + 1]
    : null;

  // Show only 2 most recent scenarios (newest first)
  const recentScenarios = existingScenarios.slice(0, 2);
  const hasMoreScenarios = existingScenarios.length > 2;

  // Recommended scenarios — hide each card once that template has been created,
  // hide the whole section once all 3 are done or user has 3+ total scenarios.
  const doneTemplates = new Set(existingScenarios.map(s => s.template_key));
  const recommendedCards = [
    { type: 'quit'     as const, templateKey: 'quit_job',             title: t.scenarios.startHereQuit,        desc: t.scenarios.quitDesc },
    { type: 'quit-side'as const, templateKey: 'quit_job_side_income', title: t.scenarios.startHereSideIncome,  desc: t.scenarios.quitSideDesc },
    { type: 'reduce'   as const, templateKey: 'cut_expenses',         title: t.scenarios.startHereReduce,      desc: t.scenarios.reduceDesc },
  ].filter(c => !doneTemplates.has(c.templateKey));
  const showStartHere = recommendedCards.length > 0 && existingScenarios.length < 3;

  // Floating CTA should show for simple scenarios (stay/quit) when no modal is open
  const showFloatingCTA = selectedType !== null &&
    !scenariosWithInput.includes(selectedType) &&
    selectedType !== 'custom' &&
    configModalType === null;

  // Auto-open scenario from ?start= param (e.g. from Snapshot homepage quick actions)
  const didAutoStart = useRef(false);
  useEffect(() => {
    if (didAutoStart.current || !activeSnapshot) return;
    const startType = searchParams.get('start') as ScenarioType | null;
    const validTypes: ScenarioType[] = ['quit', 'stay', 'quit-side', 'reduce', 'raise', 'move', 'buy', 'custom', 'reduce-hours', 'freelance', 'roommate', 'invest', 'pay-debt', 'inflation', 'emergency'];
    if (startType && validTypes.includes(startType)) {
      didAutoStart.current = true;
      handleScenarioSelect(startType);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSnapshot]);

  // Initialize income-based modal defaults when snapshot changes
  useEffect(() => {
    if (activeSnapshot) {
      const currentMin = activeSnapshot.primaryIncome.min;
      const currentMax = activeSnapshot.primaryIncome.max;
      // Raise: default to ~20% increase
      setNewIncome({
        min: Math.round(currentMin * 1.2 / 100) * 100,
        max: Math.round(currentMax * 1.2 / 100) * 100,
      });
      // Freelance: start from current income (user adjusts range wider)
      setFreelanceIncome({ min: currentMin, max: currentMax });
    }
  }, [activeSnapshot]);

  const handleOpenCustomModal = () => {
    // Initialise field values from the active snapshot
    if (activeSnapshot) {
      setCustomPrimaryIncome(activeSnapshot.primaryIncome);
      setCustomSideIncome(activeSnapshot.sideIncome);
      setCustomFixedCosts(activeSnapshot.fixedCosts);
      setCustomVariableCosts(activeSnapshot.variableCosts);
      setCustomLiquidSavings(activeSnapshot.liquidSavings);
      setCustomInvestments(activeSnapshot.investments);
      setCustomTotalDebt(activeSnapshot.totalDebt);
      setCustomMonthlyDebtPayment(activeSnapshot.monthlyDebtPayment);
    }
    setCustomStep(1);
    setCustomEnabledFields(new Set());
    setCustomName(t.scenarios.customNameDefault);
    setSelectedType('custom');
    setConfigModalType('custom');
  };

  const handleScenarioSelect = (type: ScenarioType) => {
    if (scenariosWithInput.includes(type)) {
      setConfigModalType(type as 'quit-side' | 'reduce' | 'raise' | 'move' | 'buy' | 'reduce-hours' | 'freelance' | 'roommate' | 'invest' | 'pay-debt' | 'inflation' | 'emergency');
      setSelectedType(type);
    } else {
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
      setCustomStep(1);
      setCustomEnabledFields(new Set());
    }, 200);
  };

  // ── Custom modal step navigation ──────────────────────────────────────────
  const toggleCustomField = (field: string) => {
    setCustomEnabledFields(prev => {
      const next = new Set(prev);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const handleCustomNext = () => {
    if (customStep === 2 && customEnabledFields.size === 0) return;
    if (customStep === 2 && customName === t.scenarios.customNameDefault && autoCustomName) {
      setCustomName(autoCustomName);
    }
    setCustomStep(s => (s + 1) as CustomStep);
  };

  const handleCustomBack = () => {
    setCustomStep(s => (s - 1) as CustomStep);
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
          template_key: 'quit_job_side_income',
          name_override: null,
          type: 'quit-side',
          adjustments: {
            primaryIncome: { min: 0, max: 0 },
            sideIncome: quitSideIncome,
            fixedCosts: null,
            variableCosts: null,
          },
        };
      } else if (selectedType === 'reduce') {
        const pct = expenseReduction;
        // Asymmetric split: fixed costs absorb 30% of the cut, variable costs absorb the rest.
        // A 20% "cut expenses" → fixed -6%, variable -28% (much more realistic than equal reduction).
        const fixedFactor = 1 - (pct * 0.30) / 100;
        const varFactor = 1 - (pct * 1.40) / 100;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'cut_expenses',
          name_override: null,
          type: 'reduce',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: {
              min: Math.round(activeSnapshot.fixedCosts.min * fixedFactor),
              max: Math.round(activeSnapshot.fixedCosts.max * fixedFactor),
            },
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * varFactor),
              max: Math.round(activeSnapshot.variableCosts.max * varFactor),
            },
            reductionPct: pct,
          },
        };
      } else if (selectedType === 'raise') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'new_job_raise',
          name_override: null,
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
          template_key: 'move',
          name_override: null,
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
          template_key: 'buy_big',
          name_override: null,
          type: 'buy',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            savingsAdjustment: buyUpfrontCost,
            monthlyExpenseChange: Math.max(0, Number(buyMonthlyCostChange) || 0),
          },
        };
      } else if (selectedType === 'reduce-hours') {
        const pct = hoursReduction;
        const factor = 1 - pct / 100;
        const varFactor = 1 - (pct / 2) / 100;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'reduce_hours',
          name_override: null,
          type: 'reduce-hours',
          adjustments: {
            primaryIncome: {
              min: Math.round(activeSnapshot.primaryIncome.min * factor),
              max: Math.round(activeSnapshot.primaryIncome.max * factor),
            },
            sideIncome: null,
            fixedCosts: null,
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * varFactor),
              max: Math.round(activeSnapshot.variableCosts.max * varFactor),
            },
            reductionPct: pct,
          },
        };
      } else if (selectedType === 'freelance') {
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'freelance',
          name_override: null,
          type: 'freelance',
          adjustments: {
            primaryIncome: freelanceIncome,
            sideIncome: { min: 0, max: 0 },
            fixedCosts: null,
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * 1.1),
              max: Math.round(activeSnapshot.variableCosts.max * 1.1),
            },
          },
        };
      } else if (selectedType === 'roommate') {
        const pct = roommateReduction;
        const factor = 1 - pct / 100;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'roommate',
          name_override: null,
          type: 'roommate',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: {
              min: Math.round(activeSnapshot.fixedCosts.min * factor),
              max: Math.round(activeSnapshot.fixedCosts.max * factor),
            },
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * 0.9),
              max: Math.round(activeSnapshot.variableCosts.max * 0.9),
            },
            reductionPct: pct,
          },
        };
      } else if (selectedType === 'invest') {
        const amount = Math.min(investAmount, activeSnapshot.liquidSavings);
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'start_investing',
          name_override: null,
          type: 'invest',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            liquidSavings: Math.max(0, activeSnapshot.liquidSavings - amount),
            investments: activeSnapshot.investments + amount,
            monthlyInvestment: investMonthly > 0 ? investMonthly : null,
          },
        };
      } else if (selectedType === 'pay-debt') {
        const payoff = Math.min(debtPayoffAmount, activeSnapshot.liquidSavings, activeSnapshot.totalDebt);
        const newTotalDebt = Math.max(0, activeSnapshot.totalDebt - payoff);
        const paymentRatio = activeSnapshot.totalDebt > 0 ? newTotalDebt / activeSnapshot.totalDebt : 0;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'pay_off_debt',
          name_override: null,
          type: 'pay-debt',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            liquidSavings: Math.max(0, activeSnapshot.liquidSavings - payoff),
            totalDebt: newTotalDebt,
            monthlyDebtPayment: {
              min: Math.round(activeSnapshot.monthlyDebtPayment.min * paymentRatio),
              max: Math.round(activeSnapshot.monthlyDebtPayment.max * paymentRatio),
            },
          },
        };
      } else if (selectedType === 'inflation') {
        const pct = inflationRate;
        // Fixed costs (rent, subscriptions) respond more slowly to inflation
        const fixedFactor = 1 + (pct * 0.6) / 100;
        // Variable costs (food, transport, fuel) track inflation more directly
        const varFactor = 1 + pct / 100;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'inflation',
          name_override: null,
          type: 'inflation',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: {
              min: Math.round(activeSnapshot.fixedCosts.min * fixedFactor),
              max: Math.round(activeSnapshot.fixedCosts.max * fixedFactor),
            },
            variableCosts: {
              min: Math.round(activeSnapshot.variableCosts.min * varFactor),
              max: Math.round(activeSnapshot.variableCosts.max * varFactor),
            },
            reductionPct: pct,
          },
        };
      } else if (selectedType === 'emergency') {
        const expense = Math.min(emergencyAmount, activeSnapshot.liquidSavings);
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'emergency_expense',
          name_override: null,
          type: 'emergency',
          adjustments: {
            primaryIncome: null,
            sideIncome: null,
            fixedCosts: null,
            variableCosts: null,
            liquidSavings: Math.max(0, activeSnapshot.liquidSavings - expense),
          },
        };
      } else {
        // custom — only include fields that were enabled by the user
        const enabled = customEnabledFields;
        scenarioData = {
          snapshotId: activeSnapshotId,
          template_key: 'custom',
          name_override: customName || null,
          type: 'custom',
          adjustments: {
            primaryIncome: enabled.has('primaryIncome') ? customPrimaryIncome : null,
            sideIncome: enabled.has('sideIncome') ? customSideIncome : null,
            fixedCosts: enabled.has('fixedCosts') ? customFixedCosts : null,
            variableCosts: enabled.has('variableCosts') ? customVariableCosts : null,
            liquidSavings: enabled.has('liquidSavings') ? customLiquidSavings : null,
            investments: enabled.has('investments') ? customInvestments : null,
            totalDebt: enabled.has('totalDebt') ? customTotalDebt : null,
            monthlyDebtPayment: enabled.has('monthlyDebtPayment') ? customMonthlyDebtPayment : null,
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

  // ── Custom modal field definitions ────────────────────────────────────────
  const customFieldGroups = [
    {
      titleKey: t.scenarios.customGroupIncome,
      fields: [
        { key: 'primaryIncome', label: t.scenarios.customPrimaryLabel },
        { key: 'sideIncome', label: t.scenarios.customSideLabel },
      ],
    },
    {
      titleKey: t.scenarios.customGroupExpenses,
      fields: [
        { key: 'fixedCosts', label: t.scenarios.customFixedLabel },
        { key: 'variableCosts', label: t.scenarios.customVariableLabel },
      ],
    },
    {
      titleKey: t.scenarios.customGroupSavings,
      fields: [
        { key: 'liquidSavings', label: t.scenarios.customLiquidLabel },
        { key: 'investments', label: t.scenarios.customInvestmentsLabel },
      ],
    },
    {
      titleKey: t.scenarios.customGroupDebt,
      fields: [
        { key: 'totalDebt', label: t.scenarios.customTotalDebtLabel },
        { key: 'monthlyDebtPayment', label: t.scenarios.customDebtPaymentLabel },
      ],
    },
  ] as const;

  // Enabled group names for step 3 summary + auto-name
  const enabledGroupNames = customFieldGroups
    .filter(g => g.fields.some(f => customEnabledFields.has(f.key)))
    .map(g => g.titleKey);
  const autoCustomName = enabledGroupNames.join(t.scenarios.customAutoNameSep);

  // Ordered list of enabled fields for step 3 rendering
  const orderedEnabledFields = [
    'primaryIncome', 'sideIncome',
    'fixedCosts', 'variableCosts',
    'liquidSavings', 'investments',
    'totalDebt', 'monthlyDebtPayment',
  ].filter(f => customEnabledFields.has(f));

  // The two-value fields in the open form: none may have its minimum above its maximum
  const formRanges =
    configModalType === 'quit-side' ? [{ label: t.scenarios.quitSideSideIncomeLabel, value: quitSideIncome }]
    : configModalType === 'raise' ? [{ label: t.scenarios.raiseIncomeLabel, value: newIncome }]
    : configModalType === 'freelance' ? [{ label: t.scenarios.freelanceIncomeLabel, value: freelanceIncome }]
    : configModalType === 'custom' && customStep === 3 ? [
        { key: 'primaryIncome', label: t.scenarios.customPrimaryLabel, value: customPrimaryIncome },
        { key: 'sideIncome', label: t.scenarios.customSideLabel, value: customSideIncome },
        { key: 'fixedCosts', label: t.scenarios.customFixedLabel, value: customFixedCosts },
        { key: 'variableCosts', label: t.scenarios.customVariableLabel, value: customVariableCosts },
        { key: 'monthlyDebtPayment', label: t.scenarios.customDebtPaymentLabel, value: customMonthlyDebtPayment },
      ].filter(field => customEnabledFields.has(field.key))
    : [];
  const hasReversed = formRanges.some(field => isReversed(field.value));

  const renderCustomFieldInput = (fieldKey: string) => {
    switch (fieldKey) {
      case 'primaryIncome':
        return (
          <RangeSlider
            key="primaryIncome"
            label={t.scenarios.customPrimaryLabel}
            value={customPrimaryIncome}
            onChange={setCustomPrimaryIncome}
            min={SLIDER_CONFIGS.income.min}
            max={SLIDER_CONFIGS.income.max}
            step={SLIDER_CONFIGS.income.step}
            helpText={t.scenarios.customPrimaryHelp}
          />
        );
      case 'sideIncome':
        return (
          <RangeSlider
            key="sideIncome"
            label={t.scenarios.customSideLabel}
            value={customSideIncome}
            onChange={setCustomSideIncome}
            min={SLIDER_CONFIGS.sideIncome.min}
            max={SLIDER_CONFIGS.sideIncome.max}
            step={SLIDER_CONFIGS.sideIncome.step}
            helpText={t.scenarios.customSideHelp}
          />
        );
      case 'fixedCosts':
        return (
          <RangeSlider
            key="fixedCosts"
            label={t.scenarios.customFixedLabel}
            value={customFixedCosts}
            onChange={setCustomFixedCosts}
            min={SLIDER_CONFIGS.fixedCosts.min}
            max={SLIDER_CONFIGS.fixedCosts.max}
            step={SLIDER_CONFIGS.fixedCosts.step}
            helpText={t.scenarios.customFixedHelp}
          />
        );
      case 'variableCosts':
        return (
          <RangeSlider
            key="variableCosts"
            label={t.scenarios.customVariableLabel}
            value={customVariableCosts}
            onChange={setCustomVariableCosts}
            min={SLIDER_CONFIGS.variableCosts.min}
            max={SLIDER_CONFIGS.variableCosts.max}
            step={SLIDER_CONFIGS.variableCosts.step}
            helpText={t.scenarios.customVariableHelp}
          />
        );
      case 'liquidSavings':
        return (
          <div key="liquidSavings" className="scenario-input-group">
            <label className="scenario-input-group__label">{t.scenarios.customLiquidLabel}</label>
            <p className="scenario-input-group__help">{t.scenarios.customLiquidHelp}</p>
            <input
              type="number"
              className="scenario-input-group__input"
              value={customLiquidSavings}
              onChange={e => setCustomLiquidSavings(Math.max(0, Number(e.target.value)))}
              onFocus={e => e.target.select()}
              min={0}
              step={SLIDER_CONFIGS.savings.step}
            />
          </div>
        );
      case 'investments':
        return (
          <div key="investments" className="scenario-input-group">
            <label className="scenario-input-group__label">{t.scenarios.customInvestmentsLabel}</label>
            <p className="scenario-input-group__help">{t.scenarios.customInvestmentsHelp}</p>
            <input
              type="number"
              className="scenario-input-group__input"
              value={customInvestments}
              onChange={e => setCustomInvestments(Math.max(0, Number(e.target.value)))}
              onFocus={e => e.target.select()}
              min={0}
              step={SLIDER_CONFIGS.investments.step}
            />
          </div>
        );
      case 'totalDebt':
        return (
          <div key="totalDebt" className="scenario-input-group">
            <label className="scenario-input-group__label">{t.scenarios.customTotalDebtLabel}</label>
            <p className="scenario-input-group__help">{t.scenarios.customTotalDebtHelp}</p>
            <input
              type="number"
              className="scenario-input-group__input"
              value={customTotalDebt}
              onChange={e => setCustomTotalDebt(Math.max(0, Number(e.target.value)))}
              onFocus={e => e.target.select()}
              min={0}
              step={SLIDER_CONFIGS.debt.step}
            />
          </div>
        );
      case 'monthlyDebtPayment':
        return (
          <RangeSlider
            key="monthlyDebtPayment"
            label={t.scenarios.customDebtPaymentLabel}
            value={customMonthlyDebtPayment}
            onChange={setCustomMonthlyDebtPayment}
            min={SLIDER_CONFIGS.debtPayment.min}
            max={SLIDER_CONFIGS.debtPayment.max}
            step={SLIDER_CONFIGS.debtPayment.step}
            helpText={t.scenarios.customDebtPaymentHelp}
          />
        );
      default:
        return null;
    }
  };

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
                    <h3>{resolveScenarioLabel(scenario, t)}</h3>
                    <span className="scenario-card__type">{resolveScenarioTypeLabel(scenario, t)}</span>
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

        {/* Start here — shown until all 3 recommended scenarios are done or user has 3+ total */}
        {showStartHere && (
          <section className="scenarios-section scenarios-section--start-here">
            <h2 className="scenarios-section__title">{t.scenarios.startHereTitle}</h2>
            <div className="scenario-types">
              {recommendedCards.map(card => (
                <Card
                  key={card.templateKey}
                  padding="md"
                  className="scenario-type-card scenario-type-card--featured"
                  onClick={() => handleScenarioSelect(card.type)}
                >
                  <div className="scenario-type-card__header-row">
                    <h3>{card.title}</h3>
                    <span className="scenario-type-card__badge">{t.scenarios.recommended}</span>
                  </div>
                  <p>{card.desc}</p>
                </Card>
              ))}
            </div>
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

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('reduce-hours')}
          >
            <h3>{t.scenarios.reduceHoursTitle}</h3>
            <p>{t.scenarios.reduceHoursDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('freelance')}
          >
            <h3>{t.scenarios.freelanceTitle}</h3>
            <p>{t.scenarios.freelanceDesc}</p>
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

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('roommate')}
          >
            <h3>{t.scenarios.roommateTitle}</h3>
            <p>{t.scenarios.roommateDesc}</p>
          </Card>
        </div>

        {/* Financial Decisions category */}
        <h3 className="scenario-category__title">{t.scenarios.categoryFinancial}</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('invest')}
          >
            <h3>{t.scenarios.investTitle}</h3>
            <p>{t.scenarios.investDesc}</p>
          </Card>

          <Card
            padding="md"
            className={`scenario-type-card${activeSnapshot && activeSnapshot.totalDebt === 0 ? ' scenario-type-card--disabled' : ''}`}
            onClick={() => activeSnapshot && activeSnapshot.totalDebt > 0 && handleScenarioSelect('pay-debt')}
          >
            <h3>{t.scenarios.payDebtTitle}</h3>
            <p>{t.scenarios.payDebtDesc}</p>
            {activeSnapshot && activeSnapshot.totalDebt === 0 && (
              <p className="scenario-type-card__no-data">{t.scenarios.payDebtNoDebt}</p>
            )}
          </Card>
        </div>

        {/* Risks category */}
        <h3 className="scenario-category__title">{t.scenarios.categoryRisks}</h3>
        <div className="scenario-types">
          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('inflation')}
          >
            <h3>{t.scenarios.inflationTitle}</h3>
            <p>{t.scenarios.inflationDesc}</p>
          </Card>

          <Card
            padding="md"
            className="scenario-type-card"
            onClick={() => handleScenarioSelect('emergency')}
          >
            <h3>{t.scenarios.emergencyTitle}</h3>
            <p>{t.scenarios.emergencyDesc}</p>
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
            className={`scenario-modal${configModalType === 'custom' ? ' scenario-modal--custom' : ''}${isModalClosing ? ' scenario-modal--closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* ── Non-custom modals ───────────────────────────────────────────── */}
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
                      onFocus={e => e.target.select()}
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
                      onFocus={e => e.target.select()}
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
                      onFocus={e => e.target.select()}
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
                      onChange={(e) => setBuyMonthlyCostChange(e.target.value)}
                      onBlur={(e) => {
                        const n = Math.max(0, Number(e.target.value) || 0);
                        setBuyMonthlyCostChange(String(n));
                      }}
                      onFocus={e => e.target.select()}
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

            {/* ── Reduce hours ─────────────────────────────────────────────────── */}
            {configModalType === 'reduce-hours' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.reduceHoursModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.reduceHoursModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="expense-presets">
                    <span className="expense-presets__label">{t.scenarios.reduceHoursBy}</span>
                    <div className="expense-presets__options">
                      {([20, 30, 40] as const).map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          className={`expense-preset expense-preset--labeled ${hoursReduction === pct ? 'expense-preset--selected' : ''}`}
                          onClick={() => setHoursReduction(pct)}
                        >
                          <span className="expense-preset__value">{pct}%</span>
                          <span className="expense-preset__label">
                            {pct === 20 ? t.scenarios.reduceHoursLabel20
                              : pct === 30 ? t.scenarios.reduceHoursLabel30
                              : t.scenarios.reduceHoursLabel40}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="scenario-input-group__help" style={{ marginTop: '0.75rem' }}>
                    {t.scenarios.reduceHoursNote}
                  </p>
                </div>
              </>
            )}

            {/* ── Freelance ─────────────────────────────────────────────────────── */}
            {configModalType === 'freelance' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.freelanceModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.freelanceModalDesc}</p>
                <div className="scenario-modal__content">
                  <RangeSlider
                    label={t.scenarios.freelanceIncomeLabel}
                    value={freelanceIncome}
                    onChange={setFreelanceIncome}
                    min={SLIDER_CONFIGS.income.min}
                    max={SLIDER_CONFIGS.income.max}
                    step={SLIDER_CONFIGS.income.step}
                    helpText={t.scenarios.freelanceIncomeHelp}
                  />
                  <p className="scenario-input-group__help" style={{ marginTop: '0.75rem' }}>
                    {t.scenarios.freelanceNote}
                  </p>
                </div>
              </>
            )}

            {/* ── Roommate ──────────────────────────────────────────────────────── */}
            {configModalType === 'roommate' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.roommateModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.roommateModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="expense-presets">
                    <span className="expense-presets__label">{t.scenarios.roommateBy}</span>
                    <div className="expense-presets__options">
                      {([25, 40, 50] as const).map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          className={`expense-preset ${roommateReduction === pct ? 'expense-preset--selected' : ''}`}
                          onClick={() => setRoommateReduction(pct)}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="scenario-input-group__help" style={{ marginTop: '0.75rem' }}>
                    {t.scenarios.roommateNote}
                  </p>
                </div>
              </>
            )}

            {/* ── Start Investing ───────────────────────────────────────────────── */}
            {configModalType === 'invest' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.investModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.investModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.investAmountLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.investAmountHelp}</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={investAmount}
                      onChange={(e) => setInvestAmount(Math.max(0, Math.min(Number(e.target.value), activeSnapshot.liquidSavings)))}
                      onFocus={e => e.target.select()}
                      min={0}
                      max={activeSnapshot.liquidSavings}
                      step={SLIDER_CONFIGS.savings.step}
                    />
                  </div>
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.investMonthlyLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.investMonthlyHelp}</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={investMonthly}
                      onChange={(e) => setInvestMonthly(Math.max(0, Number(e.target.value)))}
                      onFocus={e => e.target.select()}
                      min={0}
                      step={SLIDER_CONFIGS.savings.step}
                    />
                  </div>
                  <p className="scenario-input-group__help">{t.scenarios.investNote}</p>
                </div>
              </>
            )}

            {/* ── Pay Off Debt ──────────────────────────────────────────────────── */}
            {configModalType === 'pay-debt' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.payDebtModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.payDebtModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.payDebtAmountLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.payDebtAmountHelp}</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={debtPayoffAmount}
                      onChange={(e) => setDebtPayoffAmount(Math.max(0, Number(e.target.value)))}
                      onFocus={e => e.target.select()}
                      min={0}
                      step={SLIDER_CONFIGS.debt.step}
                    />
                  </div>
                </div>
              </>
            )}

            {/* ── Inflation ─────────────────────────────────────────────────────── */}
            {configModalType === 'inflation' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.inflationModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.inflationModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="expense-presets">
                    <span className="expense-presets__label">{t.scenarios.inflationBy}</span>
                    <div className="expense-presets__options">
                      {([5, 10, 15] as const).map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          className={`expense-preset expense-preset--labeled ${inflationRate === pct ? 'expense-preset--selected' : ''}`}
                          onClick={() => setInflationRate(pct)}
                        >
                          <span className="expense-preset__value">{pct}%</span>
                          <span className="expense-preset__label">
                            {pct === 5 ? t.scenarios.inflationLabel5
                              : pct === 10 ? t.scenarios.inflationLabel10
                              : t.scenarios.inflationLabel15}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="scenario-input-group__help" style={{ marginTop: '0.75rem' }}>
                    {t.scenarios.inflationNote}
                  </p>
                </div>
              </>
            )}

            {/* ── Emergency Expense ─────────────────────────────────────────────── */}
            {configModalType === 'emergency' && (
              <>
                <h2 className="scenario-modal__title">{t.scenarios.emergencyModalTitle}</h2>
                <p className="scenario-modal__description">{t.scenarios.emergencyModalDesc}</p>
                <div className="scenario-modal__content">
                  <div className="scenario-input-group">
                    <label className="scenario-input-group__label">{t.scenarios.emergencyAmountLabel}</label>
                    <p className="scenario-input-group__help">{t.scenarios.emergencyAmountHelp}</p>
                    <input
                      type="number"
                      className="scenario-input-group__input"
                      value={emergencyAmount}
                      onChange={(e) => setEmergencyAmount(Math.max(0, Math.min(Number(e.target.value), activeSnapshot.liquidSavings)))}
                      onFocus={e => e.target.select()}
                      min={0}
                      max={activeSnapshot.liquidSavings}
                      step={SLIDER_CONFIGS.savings.step}
                    />
                  </div>
                </div>
              </>
            )}

            {/* ── Custom scenario 3-step flow ─────────────────────────────────── */}
            {configModalType === 'custom' && (
              <>
                <StepIndicator
                  currentStep={customStep}
                  totalSteps={3}
                  labels={[t.scenarios.customStep1, t.scenarios.customStep2, t.scenarios.customStep3]}
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={customStep}
                    variants={customStepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={CUSTOM_STEP_TRANSITION}
                    className="scenario-modal__step"
                  >
                    {/* Step 1 — Name */}
                    {customStep === 1 && (
                      <>
                        <h2 className="scenario-modal__title">{t.scenarios.customModalTitle}</h2>
                        <p className="scenario-modal__description">{t.scenarios.customModalDesc}</p>
                        <div className="scenario-modal__content">
                          <Input
                            label={t.scenarios.customNameLabel}
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder={t.scenarios.customNamePlaceholder}
                          />
                        </div>
                      </>
                    )}

                    {/* Step 2 — Choose What Changes */}
                    {customStep === 2 && (
                      <>
                        <h2 className="scenario-modal__title">{t.scenarios.customStep2}</h2>
                        <p className="scenario-modal__description custom-step-hint">
                          {t.scenarios.customFieldsHint}
                        </p>
                        <div className="scenario-modal__content">
                          <div className="custom-field-groups">
                            {customFieldGroups.map(group => (
                              <div key={group.titleKey} className="custom-field-group">
                                <span className="custom-field-group__title">{group.titleKey}</span>
                                {group.fields.map(field => (
                                  <label key={field.key} className="custom-field-toggle">
                                    <input
                                      type="checkbox"
                                      className="custom-field-toggle__input"
                                      checked={customEnabledFields.has(field.key)}
                                      onChange={() => toggleCustomField(field.key)}
                                    />
                                    <span className="custom-field-toggle__track" />
                                    <span className="custom-field-toggle__label">{field.label}</span>
                                  </label>
                                ))}
                              </div>
                            ))}
                          </div>
                          {customEnabledFields.size === 0 && (
                            <p className="custom-step-empty">{t.scenarios.customNoChanges}</p>
                          )}
                        </div>
                      </>
                    )}

                    {/* Step 3 — Configure Changes */}
                    {customStep === 3 && (
                      <>
                        <h2 className="scenario-modal__title">{t.scenarios.customStep3}</h2>
                        {enabledGroupNames.length > 0 && (
                          <p className="scenario-modal__description custom-step-summary">
                            {t.scenarios.customModelingPrefix} {enabledGroupNames.join(t.scenarios.customAutoNameSep)}
                          </p>
                        )}
                        <div className="scenario-modal__content">
                          {orderedEnabledFields.map(fieldKey => renderCustomFieldInput(fieldKey))}
                        </div>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </>
            )}

            <RangeErrors fields={formRanges} />

            {/* ── Actions ──────────────────────────────────────────────────────── */}
            <div className="scenario-modal__actions">
              {/* Left button: Cancel on step 1 / non-custom; Back on steps 2-3 */}
              {configModalType === 'custom' && customStep > 1 ? (
                <button
                  type="button"
                  className="scenario-modal__btn scenario-modal__btn--cancel"
                  onClick={handleCustomBack}
                >
                  {t.scenarios.customBack}
                </button>
              ) : (
                <button
                  type="button"
                  className="scenario-modal__btn scenario-modal__btn--cancel"
                  onClick={handleCloseConfigModal}
                >
                  {t.scenarios.cancel}
                </button>
              )}

              {/* Right button: Next on steps 1-2; Calculate on step 3 / non-custom */}
              {configModalType === 'custom' && customStep < 3 ? (
                <Button
                  onClick={handleCustomNext}
                  disabled={customStep === 2 && customEnabledFields.size === 0}
                >
                  {t.scenarios.customNext}
                </Button>
              ) : (
                <Button
                  onClick={handleConfigModalCreate}
                  disabled={isCreating || hasReversed}
                >
                  {isCreating ? t.scenarios.calculating : t.scenarios.calculateResults}
                </Button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
