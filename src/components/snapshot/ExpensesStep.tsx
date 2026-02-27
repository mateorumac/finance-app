import type { Range } from '../../types';
import { RangeSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';
import { useTranslation } from '../../context/I18nContext';

interface ExpensesStepProps {
  fixedCosts: Range;
  variableCosts: Range;
  onFixedCostsChange: (value: Range) => void;
  onVariableCostsChange: (value: Range) => void;
}

export function ExpensesStep({
  fixedCosts,
  variableCosts,
  onFixedCostsChange,
  onVariableCostsChange,
}: ExpensesStepProps) {
  const { t } = useTranslation();
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>{t.snapshot.expensesIntro}</p>
      </div>

      <div className="wizard-step__fields">
        <RangeSlider
          label={t.snapshot.fixedCosts}
          value={fixedCosts}
          onChange={onFixedCostsChange}
          min={SLIDER_CONFIGS.fixedCosts.min}
          max={SLIDER_CONFIGS.fixedCosts.max}
          step={SLIDER_CONFIGS.fixedCosts.step}
          helpText={t.snapshot.fixedCostsHelp}
        />

        <RangeSlider
          label={t.snapshot.variableCosts}
          value={variableCosts}
          onChange={onVariableCostsChange}
          min={SLIDER_CONFIGS.variableCosts.min}
          max={SLIDER_CONFIGS.variableCosts.max}
          step={SLIDER_CONFIGS.variableCosts.step}
          helpText={t.snapshot.variableCostsHelp}
        />
      </div>
    </div>
  );
}
