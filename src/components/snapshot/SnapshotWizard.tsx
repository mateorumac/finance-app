import { useState, useEffect } from 'react';
import { AnimatePresence, motion, type Variants, type Transition } from 'framer-motion';
import type { Range, CreateSnapshotDTO } from '../../types';
import { Button, Card, Input } from '../ui';
import { StepIndicator } from '../ui/StepIndicator';
import { IncomeStep } from './IncomeStep';
import { ExpensesStep } from './ExpensesStep';
import { DebtsInvestmentsStep } from './DebtsInvestmentsStep';
import { SummaryStep } from './SummaryStep';
import { SLIDER_CONFIGS } from '../../constants';
import './SnapshotWizard.css';

interface SnapshotFormData {
  name: string;
  primaryIncome: Range;
  sideIncome: Range;
  fixedCosts: Range;
  variableCosts: Range;
  liquidSavings: number;
  investments: number;
  totalDebt: number;
  monthlyDebtPayment: Range;
}

const initialFormData: SnapshotFormData = {
  name: 'My Financial Snapshot',
  primaryIncome: SLIDER_CONFIGS.income.defaultRange,
  sideIncome: SLIDER_CONFIGS.sideIncome.defaultRange,
  fixedCosts: SLIDER_CONFIGS.fixedCosts.defaultRange,
  variableCosts: SLIDER_CONFIGS.variableCosts.defaultRange,
  liquidSavings: SLIDER_CONFIGS.savings.default,
  investments: SLIDER_CONFIGS.investments.default,
  totalDebt: SLIDER_CONFIGS.debt.default,
  monthlyDebtPayment: SLIDER_CONFIGS.debtPayment.defaultRange,
};

const STEP_TITLES = ['Income', 'Expenses', 'Debts & Savings', 'Summary'];
const TOTAL_STEPS = 4;

interface SnapshotWizardProps {
  onSave: (data: CreateSnapshotDTO) => Promise<void>;
  isSaving?: boolean;
}

export function SnapshotWizard({ onSave, isSaving = false }: SnapshotWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState(0);
  const [formData, setFormData] = useState<SnapshotFormData>(initialFormData);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const updateRange = (field: keyof SnapshotFormData) => (value: Range) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateNumber = (field: keyof SnapshotFormData) => (value: number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const goToStep = (step: number) => {
    if (step >= 1 && step <= TOTAL_STEPS) {
      setDirection(step > currentStep ? 1 : -1);
      setCurrentStep(step);
    }
  };

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  const handleSave = async () => {
    await onSave(formData);
  };

  // Animation variants
  const slideVariants: Variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 50 : -50,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -50 : 50,
      opacity: 0,
    }),
  };

  const fadeVariants: Variants = {
    enter: { opacity: 0 },
    center: { opacity: 1 },
    exit: { opacity: 0 },
  };

  const variants = prefersReducedMotion ? fadeVariants : slideVariants;
  const transition: Transition = prefersReducedMotion
    ? { duration: 0.15, ease: 'easeOut' }
    : { duration: 0.25, ease: [0.25, 0.1, 0.25, 1] as const };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <IncomeStep
            primaryIncome={formData.primaryIncome}
            sideIncome={formData.sideIncome}
            onPrimaryIncomeChange={updateRange('primaryIncome')}
            onSideIncomeChange={updateRange('sideIncome')}
          />
        );
      case 2:
        return (
          <ExpensesStep
            fixedCosts={formData.fixedCosts}
            variableCosts={formData.variableCosts}
            onFixedCostsChange={updateRange('fixedCosts')}
            onVariableCostsChange={updateRange('variableCosts')}
          />
        );
      case 3:
        return (
          <DebtsInvestmentsStep
            liquidSavings={formData.liquidSavings}
            investments={formData.investments}
            totalDebt={formData.totalDebt}
            monthlyDebtPayment={formData.monthlyDebtPayment}
            onLiquidSavingsChange={updateNumber('liquidSavings')}
            onInvestmentsChange={updateNumber('investments')}
            onTotalDebtChange={updateNumber('totalDebt')}
            onMonthlyDebtPaymentChange={updateRange('monthlyDebtPayment')}
          />
        );
      case 4:
        return (
          <SummaryStep
            primaryIncome={formData.primaryIncome}
            sideIncome={formData.sideIncome}
            fixedCosts={formData.fixedCosts}
            variableCosts={formData.variableCosts}
            liquidSavings={formData.liquidSavings}
            investments={formData.investments}
            totalDebt={formData.totalDebt}
            monthlyDebtPayment={formData.monthlyDebtPayment}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="snapshot-wizard">
      <Card className="snapshot-wizard__card" padding="none">
        {/* Header */}
        <div className="snapshot-wizard__header">
          <h2 className="snapshot-wizard__title">{STEP_TITLES[currentStep - 1]}</h2>
          <StepIndicator
            currentStep={currentStep}
            totalSteps={TOTAL_STEPS}
            labels={STEP_TITLES}
          />
        </div>

        {/* Content */}
        <div className="snapshot-wizard__content">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
              className="snapshot-wizard__step"
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="snapshot-wizard__footer">
          {currentStep === TOTAL_STEPS ? (
            <>
              <div className="snapshot-wizard__name-input">
                <Input
                  label="Snapshot Name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., January 2024"
                />
              </div>
              <div className="snapshot-wizard__actions">
                <Button variant="ghost" onClick={handleBack} disabled={isSaving}>
                  Back
                </Button>
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save & Continue'}
                </Button>
              </div>
            </>
          ) : (
            <div className="snapshot-wizard__actions">
              {currentStep > 1 ? (
                <Button variant="ghost" onClick={handleBack}>
                  Back
                </Button>
              ) : (
                <div />
              )}
              <Button onClick={handleNext}>
                {currentStep === 3 ? 'Review' : 'Next'}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
