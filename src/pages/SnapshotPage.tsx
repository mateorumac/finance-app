import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Range, CreateSnapshotDTO } from '../types';
import { useAppData } from '../context/AppDataContext';
import { Button, Card, CardHeader, RangeSlider, SingleSlider, Input } from '../components/ui';
import { SLIDER_CONFIGS, formatCurrency } from '../constants';
import './SnapshotPage.css';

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

export function SnapshotPage() {
  const [formData, setFormData] = useState<SnapshotFormData>(initialFormData);
  const [isSaving, setIsSaving] = useState(false);
  const { createSnapshot } = useAppData();
  const navigate = useNavigate();

  const updateRange = (field: keyof SnapshotFormData) => (value: Range) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateNumber = (field: keyof SnapshotFormData) => (value: number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const snapshotData: CreateSnapshotDTO = formData;
      await createSnapshot(snapshotData);
      navigate('/scenarios');
    } catch (error) {
      console.error('Failed to save snapshot:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate quick summary
  const avgIncome = (formData.primaryIncome.min + formData.primaryIncome.max) / 2 +
                    (formData.sideIncome.min + formData.sideIncome.max) / 2;
  const avgExpenses = (formData.fixedCosts.min + formData.fixedCosts.max) / 2 +
                      (formData.variableCosts.min + formData.variableCosts.max) / 2 +
                      (formData.monthlyDebtPayment.min + formData.monthlyDebtPayment.max) / 2;
  const monthlySurplus = avgIncome - avgExpenses;

  return (
    <div className="snapshot-page">
      <div className="snapshot-page__header">
        <h1>Your Financial Snapshot</h1>
        <p>Enter ranges for uncertain values. This helps calculate best and worst case scenarios.</p>
      </div>

      <div className="snapshot-page__form">
        <Card>
          <CardHeader
            title="Monthly Income"
            subtitle="How much do you earn per month?"
          />
          <div className="snapshot-section">
            <RangeSlider
              label="Primary Income (Job)"
              value={formData.primaryIncome}
              onChange={updateRange('primaryIncome')}
              min={SLIDER_CONFIGS.income.min}
              max={SLIDER_CONFIGS.income.max}
              step={SLIDER_CONFIGS.income.step}
              helpText="Your regular salary after taxes"
            />
            <RangeSlider
              label="Side Income"
              value={formData.sideIncome}
              onChange={updateRange('sideIncome')}
              min={SLIDER_CONFIGS.sideIncome.min}
              max={SLIDER_CONFIGS.sideIncome.max}
              step={SLIDER_CONFIGS.sideIncome.step}
              helpText="Freelance, rental, dividends, etc."
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Monthly Expenses"
            subtitle="How much do you spend per month?"
          />
          <div className="snapshot-section">
            <RangeSlider
              label="Fixed Costs"
              value={formData.fixedCosts}
              onChange={updateRange('fixedCosts')}
              min={SLIDER_CONFIGS.fixedCosts.min}
              max={SLIDER_CONFIGS.fixedCosts.max}
              step={SLIDER_CONFIGS.fixedCosts.step}
              helpText="Rent, insurance, subscriptions"
            />
            <RangeSlider
              label="Variable Costs"
              value={formData.variableCosts}
              onChange={updateRange('variableCosts')}
              min={SLIDER_CONFIGS.variableCosts.min}
              max={SLIDER_CONFIGS.variableCosts.max}
              step={SLIDER_CONFIGS.variableCosts.step}
              helpText="Food, transport, entertainment"
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Assets & Debts"
            subtitle="What's your financial cushion?"
          />
          <div className="snapshot-section">
            <SingleSlider
              label="Liquid Savings"
              value={formData.liquidSavings}
              onChange={updateNumber('liquidSavings')}
              min={SLIDER_CONFIGS.savings.min}
              max={SLIDER_CONFIGS.savings.max}
              step={SLIDER_CONFIGS.savings.step}
              helpText="Cash and easily accessible funds"
            />
            <SingleSlider
              label="Investments"
              value={formData.investments}
              onChange={updateNumber('investments')}
              min={SLIDER_CONFIGS.investments.min}
              max={SLIDER_CONFIGS.investments.max}
              step={SLIDER_CONFIGS.investments.step}
              helpText="Stocks, retirement accounts (may have penalties)"
            />
            <SingleSlider
              label="Total Debt"
              value={formData.totalDebt}
              onChange={updateNumber('totalDebt')}
              min={SLIDER_CONFIGS.debt.min}
              max={SLIDER_CONFIGS.debt.max}
              step={SLIDER_CONFIGS.debt.step}
              helpText="Credit cards, loans (not mortgage)"
            />
            <RangeSlider
              label="Monthly Debt Payments"
              value={formData.monthlyDebtPayment}
              onChange={updateRange('monthlyDebtPayment')}
              min={SLIDER_CONFIGS.debtPayment.min}
              max={SLIDER_CONFIGS.debtPayment.max}
              step={SLIDER_CONFIGS.debtPayment.step}
              helpText="Minimum required monthly payments"
            />
          </div>
        </Card>

        <Card variant="elevated" padding="lg">
          <CardHeader title="Quick Summary" />
          <div className="snapshot-summary">
            <div className="snapshot-summary__row">
              <span>Average Monthly Income</span>
              <span className="snapshot-summary__value snapshot-summary__value--positive">
                {formatCurrency(avgIncome)}
              </span>
            </div>
            <div className="snapshot-summary__row">
              <span>Average Monthly Expenses</span>
              <span className="snapshot-summary__value snapshot-summary__value--negative">
                {formatCurrency(avgExpenses)}
              </span>
            </div>
            <div className="snapshot-summary__divider" />
            <div className="snapshot-summary__row snapshot-summary__row--total">
              <span>Monthly Surplus/Deficit</span>
              <span className={`snapshot-summary__value ${monthlySurplus >= 0 ? 'snapshot-summary__value--positive' : 'snapshot-summary__value--negative'}`}>
                {monthlySurplus >= 0 ? '+' : ''}{formatCurrency(monthlySurplus)}
              </span>
            </div>
          </div>
        </Card>

        <div className="snapshot-page__name">
          <Input
            label="Snapshot Name"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g., January 2024"
          />
        </div>

        <Button size="lg" fullWidth onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save & Continue to Scenarios'}
        </Button>
      </div>
    </div>
  );
}
