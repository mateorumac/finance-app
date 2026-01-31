import type { Range } from '../../types';
import { RangeSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';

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
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>Now let's look at your monthly expenses. Ranges help capture months where spending varies.</p>
      </div>

      <div className="wizard-step__fields">
        <RangeSlider
          label="Fixed Costs"
          value={fixedCosts}
          onChange={onFixedCostsChange}
          min={SLIDER_CONFIGS.fixedCosts.min}
          max={SLIDER_CONFIGS.fixedCosts.max}
          step={SLIDER_CONFIGS.fixedCosts.step}
          helpText="Rent, utilities, insurance, subscriptions – costs that stay the same"
        />

        <RangeSlider
          label="Variable Costs"
          value={variableCosts}
          onChange={onVariableCostsChange}
          min={SLIDER_CONFIGS.variableCosts.min}
          max={SLIDER_CONFIGS.variableCosts.max}
          step={SLIDER_CONFIGS.variableCosts.step}
          helpText="Food, transport, entertainment – costs that change month to month"
        />
      </div>
    </div>
  );
}
