import type { Range } from '../../types';
import { formatCurrency } from '../../constants';

interface SummaryStepProps {
  primaryIncome: Range;
  sideIncome: Range;
  fixedCosts: Range;
  variableCosts: Range;
  liquidSavings: number;
  investments: number;
  totalDebt: number;
  monthlyDebtPayment: Range;
}

export function SummaryStep({
  primaryIncome,
  sideIncome,
  fixedCosts,
  variableCosts,
  liquidSavings,
  investments,
  totalDebt,
  monthlyDebtPayment,
}: SummaryStepProps) {
  // Calculate averages
  const avgPrimaryIncome = (primaryIncome.min + primaryIncome.max) / 2;
  const avgSideIncome = (sideIncome.min + sideIncome.max) / 2;
  const avgFixedCosts = (fixedCosts.min + fixedCosts.max) / 2;
  const avgVariableCosts = (variableCosts.min + variableCosts.max) / 2;
  const avgDebtPayment = (monthlyDebtPayment.min + monthlyDebtPayment.max) / 2;

  const totalIncome = avgPrimaryIncome + avgSideIncome;
  const totalExpenses = avgFixedCosts + avgVariableCosts + avgDebtPayment;
  const monthlySurplus = totalIncome - totalExpenses;
  const totalSavings = liquidSavings + investments;
  const netWorth = totalSavings - totalDebt;

  // Calculate runway in months
  const runwayMonths = monthlySurplus >= 0
    ? Infinity
    : totalSavings / Math.abs(monthlySurplus);

  const formatRange = (range: Range) => {
    if (range.min === range.max) {
      return formatCurrency(range.min);
    }
    return `${formatCurrency(range.min)} – ${formatCurrency(range.max)}`;
  };

  return (
    <div className="wizard-step wizard-step--summary">
      <div className="wizard-step__intro">
        <p>Here's your financial snapshot. This is your current situation at a glance.</p>
      </div>

      <div className="summary-grid">
        <div className="summary-section">
          <h4 className="summary-section__title">Monthly Income</h4>
          <div className="summary-row">
            <span className="summary-row__label">Primary</span>
            <span className="summary-row__value">{formatRange(primaryIncome)}</span>
          </div>
          {(sideIncome.min > 0 || sideIncome.max > 0) && (
            <div className="summary-row">
              <span className="summary-row__label">Side Income</span>
              <span className="summary-row__value">{formatRange(sideIncome)}</span>
            </div>
          )}
          <div className="summary-row summary-row--total">
            <span className="summary-row__label">Average Total</span>
            <span className="summary-row__value summary-row__value--positive">
              {formatCurrency(totalIncome)}
            </span>
          </div>
        </div>

        <div className="summary-section">
          <h4 className="summary-section__title">Monthly Expenses</h4>
          <div className="summary-row">
            <span className="summary-row__label">Fixed Costs</span>
            <span className="summary-row__value">{formatRange(fixedCosts)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row__label">Variable Costs</span>
            <span className="summary-row__value">{formatRange(variableCosts)}</span>
          </div>
          {(monthlyDebtPayment.min > 0 || monthlyDebtPayment.max > 0) && (
            <div className="summary-row">
              <span className="summary-row__label">Debt Payments</span>
              <span className="summary-row__value">{formatRange(monthlyDebtPayment)}</span>
            </div>
          )}
          <div className="summary-row summary-row--total">
            <span className="summary-row__label">Average Total</span>
            <span className="summary-row__value summary-row__value--negative">
              {formatCurrency(totalExpenses)}
            </span>
          </div>
        </div>

        <div className="summary-section summary-section--highlight">
          <h4 className="summary-section__title">Monthly Balance</h4>
          <div className="summary-row summary-row--large">
            <span className="summary-row__label">
              {monthlySurplus >= 0 ? 'Surplus' : 'Deficit'}
            </span>
            <span className={`summary-row__value ${monthlySurplus >= 0 ? 'summary-row__value--positive' : 'summary-row__value--negative'}`}>
              {monthlySurplus >= 0 ? '+' : ''}{formatCurrency(monthlySurplus)}
            </span>
          </div>
        </div>

        {(totalSavings > 0 || totalDebt > 0) && (
          <div className="summary-section">
            <h4 className="summary-section__title">Assets & Debts</h4>
            {liquidSavings > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">Liquid Savings</span>
                <span className="summary-row__value">{formatCurrency(liquidSavings)}</span>
              </div>
            )}
            {investments > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">Investments</span>
                <span className="summary-row__value">{formatCurrency(investments)}</span>
              </div>
            )}
            {totalDebt > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">Total Debt</span>
                <span className="summary-row__value summary-row__value--negative">
                  -{formatCurrency(totalDebt)}
                </span>
              </div>
            )}
            <div className="summary-row summary-row--total">
              <span className="summary-row__label">Net Position</span>
              <span className={`summary-row__value ${netWorth >= 0 ? 'summary-row__value--positive' : 'summary-row__value--negative'}`}>
                {netWorth >= 0 ? '' : '-'}{formatCurrency(Math.abs(netWorth))}
              </span>
            </div>
          </div>
        )}

        {monthlySurplus < 0 && totalSavings > 0 && (
          <div className="summary-section summary-section--runway">
            <h4 className="summary-section__title">Financial Runway</h4>
            <div className="summary-runway">
              <span className="summary-runway__value">
                {runwayMonths === Infinity
                  ? '∞'
                  : runwayMonths >= 12
                    ? `${(runwayMonths / 12).toFixed(1)} years`
                    : `${Math.round(runwayMonths)} months`}
              </span>
              <span className="summary-runway__label">
                before savings run out
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
