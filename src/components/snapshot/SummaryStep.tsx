import type { Range } from '../../types';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';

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
  const { formatMoney } = useSettings();
  const { t } = useTranslation();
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
      return formatMoney(range.min);
    }
    return `${formatMoney(range.min)} – ${formatMoney(range.max)}`;
  };

  return (
    <div className="wizard-step wizard-step--summary">
      <div className="wizard-step__intro">
        <p>{t.snapshot.summaryIntro}</p>
      </div>

      <div className="summary-grid">
        <div className="summary-section">
          <h4 className="summary-section__title">{t.snapshot.monthlyIncome}</h4>
          <div className="summary-row">
            <span className="summary-row__label">{t.snapshot.primaryLabel}</span>
            <span className="summary-row__value">{formatRange(primaryIncome)}</span>
          </div>
          {(sideIncome.min > 0 || sideIncome.max > 0) && (
            <div className="summary-row">
              <span className="summary-row__label">{t.snapshot.sideIncome}</span>
              <span className="summary-row__value">{formatRange(sideIncome)}</span>
            </div>
          )}
          <div className="summary-row summary-row--total">
            <span className="summary-row__label">{t.snapshot.averageTotal}</span>
            <span className="summary-row__value summary-row__value--positive">
              {formatMoney(totalIncome)}
            </span>
          </div>
        </div>

        <div className="summary-section">
          <h4 className="summary-section__title">{t.snapshot.monthlyExpenses}</h4>
          <div className="summary-row">
            <span className="summary-row__label">{t.snapshot.fixedCosts}</span>
            <span className="summary-row__value">{formatRange(fixedCosts)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row__label">{t.snapshot.variableCosts}</span>
            <span className="summary-row__value">{formatRange(variableCosts)}</span>
          </div>
          {(monthlyDebtPayment.min > 0 || monthlyDebtPayment.max > 0) && (
            <div className="summary-row">
              <span className="summary-row__label">{t.snapshot.debtPayments}</span>
              <span className="summary-row__value">{formatRange(monthlyDebtPayment)}</span>
            </div>
          )}
          <div className="summary-row summary-row--total">
            <span className="summary-row__label">{t.snapshot.averageTotal}</span>
            <span className="summary-row__value summary-row__value--negative">
              {formatMoney(totalExpenses)}
            </span>
          </div>
        </div>

        <div className="summary-section summary-section--highlight">
          <h4 className="summary-section__title">{t.snapshot.monthlyBalance}</h4>
          <div className="summary-row summary-row--large">
            <span className="summary-row__label">
              {monthlySurplus >= 0 ? t.snapshot.surplus : t.snapshot.deficit}
            </span>
            <span className={`summary-row__value ${monthlySurplus >= 0 ? 'summary-row__value--positive' : 'summary-row__value--negative'}`}>
              {monthlySurplus >= 0 ? '+' : ''}{formatMoney(monthlySurplus)}
            </span>
          </div>
        </div>

        {(totalSavings > 0 || totalDebt > 0) && (
          <div className="summary-section">
            <h4 className="summary-section__title">{t.snapshot.assetsDebts}</h4>
            {liquidSavings > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">{t.snapshot.liquidSavings}</span>
                <span className="summary-row__value">{formatMoney(liquidSavings)}</span>
              </div>
            )}
            {investments > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">{t.snapshot.investments}</span>
                <span className="summary-row__value">{formatMoney(investments)}</span>
              </div>
            )}
            {totalDebt > 0 && (
              <div className="summary-row">
                <span className="summary-row__label">{t.snapshot.totalDebt}</span>
                <span className="summary-row__value summary-row__value--negative">
                  -{formatMoney(totalDebt)}
                </span>
              </div>
            )}
            <div className="summary-row summary-row--total">
              <span className="summary-row__label">{t.snapshot.netPosition}</span>
              <span className={`summary-row__value ${netWorth >= 0 ? 'summary-row__value--positive' : 'summary-row__value--negative'}`}>
                {netWorth >= 0 ? '' : '-'}{formatMoney(Math.abs(netWorth))}
              </span>
            </div>
          </div>
        )}

        {monthlySurplus < 0 && totalSavings > 0 && (
          <div className="summary-section summary-section--runway">
            <h4 className="summary-section__title">{t.snapshot.financialRunway}</h4>
            <div className="summary-runway">
              <span className="summary-runway__value">
                {runwayMonths === Infinity
                  ? '∞'
                  : runwayMonths >= 12
                    ? t.snapshot.runwayYears.replace('{n}', (runwayMonths / 12).toFixed(1))
                    : t.snapshot.runwayMonths.replace('{n}', String(Math.round(runwayMonths)))}
              </span>
              <span className="summary-runway__label">
                {t.snapshot.runwayLabel}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
