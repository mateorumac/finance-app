import type { Range } from '../../types';
import { RangeSlider, SingleSlider } from '../ui';
import { SLIDER_CONFIGS } from '../../constants';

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
  return (
    <div className="wizard-step">
      <div className="wizard-step__intro">
        <p>This step is optional. Add your savings and debts to get a more complete picture of your runway.</p>
      </div>

      <div className="wizard-step__fields">
        <div className="wizard-step__section">
          <h4 className="wizard-step__section-title">Savings & Investments</h4>
          <SingleSlider
            label="Liquid Savings"
            value={liquidSavings}
            onChange={onLiquidSavingsChange}
            min={SLIDER_CONFIGS.savings.min}
            max={SLIDER_CONFIGS.savings.max}
            step={SLIDER_CONFIGS.savings.step}
            helpText="Cash and easily accessible funds"
          />

          <SingleSlider
            label="Investments"
            value={investments}
            onChange={onInvestmentsChange}
            min={SLIDER_CONFIGS.investments.min}
            max={SLIDER_CONFIGS.investments.max}
            step={SLIDER_CONFIGS.investments.step}
            helpText="Stocks, retirement accounts (may have withdrawal penalties)"
          />
        </div>

        <div className="wizard-step__section">
          <h4 className="wizard-step__section-title">Debts</h4>
          <SingleSlider
            label="Total Debt"
            value={totalDebt}
            onChange={onTotalDebtChange}
            min={SLIDER_CONFIGS.debt.min}
            max={SLIDER_CONFIGS.debt.max}
            step={SLIDER_CONFIGS.debt.step}
            helpText="Credit cards, personal loans (not mortgage)"
          />

          <RangeSlider
            label="Monthly Debt Payments"
            value={monthlyDebtPayment}
            onChange={onMonthlyDebtPaymentChange}
            min={SLIDER_CONFIGS.debtPayment.min}
            max={SLIDER_CONFIGS.debtPayment.max}
            step={SLIDER_CONFIGS.debtPayment.step}
            helpText="Minimum required monthly payments"
          />
        </div>
      </div>
    </div>
  );
}
