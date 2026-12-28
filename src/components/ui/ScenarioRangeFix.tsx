import { useState } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import { RangeSlider } from './RangeSlider';
import { RangeErrors } from './RangeErrors';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../context/I18nContext';
import { SLIDER_CONFIGS } from '../../constants';
import type { Range, Scenario } from '../../types';
import { isReversed } from '../../utils/ranges';
import './ScenarioRangeFix.css';

const FIELDS = [
  ['primaryIncome', SLIDER_CONFIGS.income],
  ['sideIncome', SLIDER_CONFIGS.sideIncome],
  ['fixedCosts', SLIDER_CONFIGS.fixedCosts],
  ['variableCosts', SLIDER_CONFIGS.variableCosts],
  ['monthlyDebtPayment', SLIDER_CONFIGS.debtPayment],
] as const;

/**
 * Lets a saved or imported scenario with a minimum above a maximum be corrected.
 * The forms no longer allow this, and scenarios have no other editor.
 */
export function ScenarioRangeFix({ scenario }: { scenario: Scenario }) {
  const { t } = useTranslation();
  const { updateScenarioAdjustments } = useAppData();
  const [draft, setDraft] = useState<Partial<Record<(typeof FIELDS)[number][0], Range>>>({});
  const [saving, setSaving] = useState(false);

  const broken = FIELDS.flatMap(([key, config]) => {
    const stored = scenario.adjustments[key];
    return stored && isReversed(stored)
      ? [{ key, config, label: t.snapshot[key], value: draft[key] ?? stored }]
      : [];
  });
  if (broken.length === 0) return null;

  const save = () => {
    setSaving(true);
    updateScenarioAdjustments(scenario.id, Object.fromEntries(broken.map(f => [f.key, f.value])))
      // A failed save is reported by the app's storage notice.
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  return (
    <Card className="range-fix">
      <p className="range-fix__title">{t.results.rangeFixTitle}</p>
      {broken.map(({ key, config, label, value }) => (
        <RangeSlider
          key={key}
          label={label}
          value={value}
          onChange={next => setDraft(prev => ({ ...prev, [key]: next }))}
          min={config.min}
          max={config.max}
          step={config.step}
        />
      ))}
      <RangeErrors fields={broken} />
      <Button onClick={save} disabled={saving || broken.some(f => isReversed(f.value))}>
        {t.results.rangeFixSave}
      </Button>
    </Card>
  );
}
