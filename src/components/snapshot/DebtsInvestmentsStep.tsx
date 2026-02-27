import type { Range } from '../../types';
import { RangeSlider, SingleSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';
import { useTranslation } from '../../context/I18nContext';

interface DebtsInvestmentsStepProps {
  liquidSavings: number;
  investments: number;
  totalDebt: number;
  monthlyDebtPayment: Range;
  onLiquidSavingsChange: (value: number) => void;
  onInvestmentsChange: (value: number) => void;
  onTotalDebtChange: (value: number) => void;
  onMonthlyDebtPaymentChange: (value: Range) => void;
}

export function DebtsInvestmentsStep({
  liquidSavings,
  investments,
  totalDebt,
  monthlyDebtPayment,
  onLiquidSavingsChange,
  onInvestmentsChange,
  onTotalDebtChange,
  onMonthlyDebtPaymentChange,
}: DebtsInvestmentsStepProps) {
  const { t } = useTranslation();
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>{t.snapshot.debtsIntro}</p>
      </div>

      <div className="wizard-step__fields">
        <div className="wizard-step__section">
          <h4 className="wizard-step__section-title">{t.snapshot.savingsSection}</h4>
          <SingleSlider
            label={t.snapshot.liquidSavings}
            value={liquidSavings}
            onChange={onLiquidSavingsChange}
            min={SLIDER_CONFIGS.savings.min}
            max={SLIDER_CONFIGS.savings.max}
            step={SLIDER_CONFIGS.savings.step}
            helpText={t.snapshot.liquidSavingsHelp}
          />

          <SingleSlider
            label={t.snapshot.investments}
            value={investments}
            onChange={onInvestmentsChange}
            min={SLIDER_CONFIGS.investments.min}
            max={SLIDER_CONFIGS.investments.max}
            step={SLIDER_CONFIGS.investments.step}
            helpText={t.snapshot.investmentsHelp}
          />
        </div>

        <div className="wizard-step__section">
          <h4 className="wizard-step__section-title">{t.snapshot.debtsSection}</h4>
          <SingleSlider
            label={t.snapshot.totalDebt}
            value={totalDebt}
            onChange={onTotalDebtChange}
            min={SLIDER_CONFIGS.debt.min}
            max={SLIDER_CONFIGS.debt.max}
            step={SLIDER_CONFIGS.debt.step}
            helpText={t.snapshot.totalDebtHelp}
          />

          <RangeSlider
            label={t.snapshot.monthlyDebtPayment}
            value={monthlyDebtPayment}
            onChange={onMonthlyDebtPaymentChange}
            min={SLIDER_CONFIGS.debtPayment.min}
            max={SLIDER_CONFIGS.debtPayment.max}
            step={SLIDER_CONFIGS.debtPayment.step}
            helpText={t.snapshot.monthlyDebtPaymentHelp}
          />
        </div>
      </div>
    </div>
  );
}
