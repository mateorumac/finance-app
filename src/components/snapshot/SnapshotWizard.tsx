import { useState, useRef } from 'react';
import { AnimatePresence, motion, type Variants, type Transition } from 'framer-motion';
import type { Range, CreateSnapshotDTO } from '../../types';
import { Button, Card, Input } from '../ui';
import { StepIndicator } from '../ui/StepIndicator';
import { useTranslation } from '../../context/I18nContext';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { IncomeStep } from './IncomeStep';
import { ExpensesStep } from './ExpensesStep';
import { DebtsInvestmentsStep } from './DebtsInvestmentsStep';
import { SummaryStep } from './SummaryStep';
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

// Empty initial state for new snapshots
const initialFormData: SnapshotFormData = {
  name: '',
  primaryIncome: { min: 0, max: 0 },
  sideIncome: { min: 0, max: 0 },
  fixedCosts: { min: 0, max: 0 },
  variableCosts: { min: 0, max: 0 },
  liquidSavings: 0,
  investments: 0,
  totalDebt: 0,
  monthlyDebtPayment: { min: 0, max: 0 },
};

const TOTAL_STEPS = 4;

/** The two-value fields on each step, where the minimum must not exceed the maximum. */
const STEP_RANGES = {
  1: ['primaryIncome', 'sideIncome'],
  2: ['fixedCosts', 'variableCosts'],
  3: ['monthlyDebtPayment'],
  4: [],
} as const;

interface SnapshotWizardProps {
  onSave: (data: CreateSnapshotDTO) => Promise<void>;
  isSaving?: boolean;
  existingNames?: string[];
  /** Pre-fill form values from a previous snapshot (name is never pre-filled) */
  initialData?: Partial<Omit<SnapshotFormData, 'name'>>;
  /** When true, shows a subtle banner indicating values are pre-filled */
  isUpdate?: boolean;
}

export function SnapshotWizard({ onSave, isSaving = false, existingNames = [], initialData, isUpdate = false }: SnapshotWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<SnapshotFormData>({
    ...initialFormData,
    ...initialData,
    name: '',  // name is always blank — user picks a new name
  });
  const prefersReducedMotion = usePrefersReducedMotion();
  const contentRef = useRef<HTMLDivElement>(null);
  const { t, lang } = useTranslation();

  const stepTitles = [t.snapshot.stepIncome, t.snapshot.stepExpenses, t.snapshot.stepDebts, t.snapshot.stepSummary];

  const invalidRanges = STEP_RANGES[currentStep as keyof typeof STEP_RANGES]
    .filter(field => formData[field].min > formData[field].max);

  const updateRange = (field: keyof SnapshotFormData) => (value: Range) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateNumber = (field: keyof SnapshotFormData) => (value: number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const goToStep = (step: number) => {
    if (step >= 1 && step <= TOTAL_STEPS) {
      // Smooth scroll content to top, coordinated with step transition
      if (contentRef.current) {
        contentRef.current.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? 'instant' : 'smooth',
        });
      }
      setCurrentStep(step);
    }
  };

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS && invalidRanges.length === 0) {
      goToStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  const handleSave = async () => {
    const dataToSave = { ...formData };
    if (!dataToSave.name.trim()) {
      const now = new Date();
      const day = now.getDate().toString().padStart(2, '0');
      const month = now.toLocaleString(lang === 'hr' ? 'hr-HR' : 'en-US', { month: 'short' });
      const year = now.getFullYear();
      const baseName = `${t.snapshot.autoName} — ${day} ${month} ${year}`;

      // Find unique name by checking existing names
      let candidateName = baseName;
      let suffix = 2;
      while (existingNames.includes(candidateName)) {
        candidateName = `${baseName} (${suffix})`;
        suffix++;
      }
      dataToSave.name = candidateName;
    }
    await onSave(dataToSave);
  };

  // Animation variants - calm fade + subtle scale, coordinated with scroll
  const stepVariants: Variants = {
    enter: {
      opacity: 0,
      scale: 0.985,
    },
    center: {
      opacity: 1,
      scale: 1,
    },
    exit: {
      opacity: 0,
      scale: 0.985,
    },
  };

  const reducedMotionVariants: Variants = {
    enter: { opacity: 0 },
    center: { opacity: 1 },
    exit: { opacity: 0 },
  };

  const variants = prefersReducedMotion ? reducedMotionVariants : stepVariants;
  const transition: Transition = prefersReducedMotion
    ? { duration: 0.15, ease: 'easeOut' }
    : { duration: 0.2, ease: [0.4, 0, 0.2, 1] as const };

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
      {isUpdate && (
        <p className="snapshot-wizard__prefill-banner">
          {t.snapshot.prefillBanner}
        </p>
      )}
      <Card className="snapshot-wizard__card" padding="none">
        {/* Header */}
        <div className="snapshot-wizard__header">
          <h2 className="snapshot-wizard__title">{stepTitles[currentStep - 1]}</h2>
          <StepIndicator
            currentStep={currentStep}
            totalSteps={TOTAL_STEPS}
            labels={stepTitles}
          />
        </div>

        {/* Content */}
        <div ref={contentRef} className="snapshot-wizard__content">
          <div className="snapshot-wizard__content-inner">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentStep}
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

            {/* Footer - inside scrollable content */}
            <div className="snapshot-wizard__footer">
              {invalidRanges.length > 0 && (
                <div className="snapshot-wizard__error" role="alert">
                  {invalidRanges.map(field => (
                    <p key={field}>{t.snapshot.rangeError.replace('{label}', t.snapshot[field])}</p>
                  ))}
                </div>
              )}
              {currentStep === TOTAL_STEPS ? (
                <>
                  <div className="snapshot-wizard__name-input snapshot-wizard__name-input--final">
                    <Input
                      label={t.snapshot.nameLabel}
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={t.snapshot.namePlaceholder}
                    />
                    <p className="snapshot-wizard__name-hint">
                      {t.snapshot.nameHint}
                    </p>
                  </div>
                  <div className="snapshot-wizard__actions">
                    <Button variant="secondary" onClick={handleBack} disabled={isSaving}>
                      {t.snapshot.back}
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                      {isSaving ? t.snapshot.savingBtn : t.snapshot.saveBtn}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="snapshot-wizard__actions">
                  {currentStep > 1 ? (
                    <Button variant="secondary" onClick={handleBack}>
                      {t.snapshot.back}
                    </Button>
                  ) : (
                    <div />
                  )}
                  <Button onClick={handleNext} disabled={invalidRanges.length > 0}>
                    {currentStep === 3 ? t.snapshot.review : t.snapshot.next}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
