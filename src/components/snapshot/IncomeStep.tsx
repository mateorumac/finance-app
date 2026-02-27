import type { Range } from '../../types';
import { RangeSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';
import { useTranslation } from '../../context/I18nContext';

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
  const { t } = useTranslation();
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>{t.snapshot.incomeIntro}</p>
      </div>

      <div className="wizard-step__fields">
        <RangeSlider
          label={t.snapshot.primaryIncome}
          value={primaryIncome}
          onChange={onPrimaryIncomeChange}
          min={SLIDER_CONFIGS.income.min}
          max={SLIDER_CONFIGS.income.max}
          step={SLIDER_CONFIGS.income.step}
          helpText={t.snapshot.primaryIncomeHelp}
        />

        <div className="wizard-step__optional">
          <span className="wizard-step__optional-label">{t.snapshot.optional}</span>
          <RangeSlider
            label={t.snapshot.sideIncome}
            value={sideIncome}
            onChange={onSideIncomeChange}
            min={SLIDER_CONFIGS.sideIncome.min}
            max={SLIDER_CONFIGS.sideIncome.max}
            step={SLIDER_CONFIGS.sideIncome.step}
            helpText={t.snapshot.sideIncomeHelp}
          />
        </div>
      </div>
    </div>
  );
}
