import type { Scenario } from '../types';
import type { Translations } from '../i18n';

// ─── Template key → default English name (for PDF and backward compat) ────────

export const TEMPLATE_KEY_DEFAULT_NAMES: Record<string, string> = {
  stay_current_job:    'Stay at Current Job',
  quit_job:            'Quit Job',
  quit_job_side_income:'Quit Job + Side Income',
  cut_expenses:        'Cut expenses',
  new_job_raise:       'New Job / Raise',
  move:                'Move to a new place',
  buy_big:             'Buy something big',
  custom:              'Custom Scenario',
};

/**
 * Returns the translated, user-overridable display label for a scenario.
 * Priority: name_override > translated template_key > template_key (raw fallback)
 */
export function resolveScenarioLabel(scenario: Scenario, t: Translations): string {
  if (scenario.name_override) return scenario.name_override;
  switch (scenario.template_key) {
    case 'stay_current_job':     return t.scenarios.nameStay;
    case 'quit_job':             return t.scenarios.nameQuit;
    case 'quit_job_side_income': return t.scenarios.nameQuitSide;
    case 'cut_expenses': {
      const pct = (scenario.adjustments as { reductionPct?: number }).reductionPct ?? 0;
      return t.scenarios.nameCutExpenses.replace('{pct}', String(pct));
    }
    case 'new_job_raise': return t.scenarios.nameRaise;
    case 'move':          return t.scenarios.nameMove;
    case 'buy_big':       return t.scenarios.nameBuy;
    default:              return scenario.name_override ?? scenario.template_key;
  }
}

/** Returns the translated type badge label for a scenario. */
export function resolveScenarioTypeLabel(scenario: Scenario, t: Translations): string {
  const map: Record<string, string> = {
    stay:       t.scenarios.typeStay,
    quit:       t.scenarios.typeQuit,
    'quit-side': t.scenarios.typeQuitSide,
    reduce:     t.scenarios.typeReduce,
    raise:      t.scenarios.typeRaise,
    move:       t.scenarios.typeMove,
    buy:        t.scenarios.typeBuy,
    custom:     t.scenarios.typeCustom,
  };
  return map[scenario.type] ?? scenario.type;
}
