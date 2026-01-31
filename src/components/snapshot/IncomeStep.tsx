import type { Range } from '../../types';
import { RangeSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';

interface IncomeStepProps {
  primaryIncome: Range;
  sideIncome: Range;
  onPrimaryIncomeChange: (value: Range) => void;
  onSideIncomeChange: (value: Range) => void;
}

export function IncomeStep({
  primaryIncome,
  sideIncome,
  onPrimaryIncomeChange,
  onSideIncomeChange,
}: IncomeStepProps) {
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>Let's start with your income. Enter a range if your income varies, or use exact mode for fixed amounts.</p>
      </div>

      <div className="wizard-step__fields">
        <RangeSlider
          label="Primary Income"
          value={primaryIncome}
          onChange={onPrimaryIncomeChange}
          min={SLIDER_CONFIGS.income.min}
          max={SLIDER_CONFIGS.income.max}
          step={SLIDER_CONFIGS.income.step}
          helpText="Your regular salary or main income source (after taxes)"
        />

        <div className="wizard-step__optional">
          <span className="wizard-step__optional-label">Optional</span>
          <RangeSlider
            label="Side Income"
            value={sideIncome}
            onChange={onSideIncomeChange}
            min={SLIDER_CONFIGS.sideIncome.min}
            max={SLIDER_CONFIGS.sideIncome.max}
            step={SLIDER_CONFIGS.sideIncome.step}
            helpText="Freelance work, rental income, dividends, etc."
          />
        </div>
      </div>
    </div>
  );
}
