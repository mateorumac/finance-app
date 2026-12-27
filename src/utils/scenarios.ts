import type { Scenario } from '../types';
import type { Translations } from '../i18n';

// ─── Template key → default English name (for PDF and backward compat) ────────

const TEMPLATE_KEY_DEFAULT_NAMES: Record<string, string> = {
  stay_current_job:    'Stay at Current Job',
  quit_job:            'Quit Job',
  quit_job_side_income:'Quit Job + Side Income',
  cut_expenses:        'Cut expenses',
  new_job_raise:       'New Job / Raise',
  move:                'Move to a new place',
  buy_big:             'Buy something big',
  custom:              'Custom Scenario',
  reduce_hours:        'Reduced Working Hours',
  freelance:           'Freelance / Self-Employed',
  roommate:            'Share Housing / Roommate',
  start_investing:     'Start Investing',
  pay_off_debt:        'Pay Off Part of Debt',
  inflation:           'Inflation Increase',
  emergency_expense:   'Emergency Expense',
};

/** Default English name, with the percentage where the template has one. */
export function defaultScenarioName(
  { template_key, adjustments: { reductionPct: pct } }: Pick<Scenario, 'template_key' | 'adjustments'>,
): string {
  if (pct !== undefined) {
    switch (template_key) {
      case 'cut_expenses': return `Cut expenses (${pct}%)`;
      case 'reduce_hours': return `Reduced Hours (−${pct}%)`;
      case 'roommate':     return `Share Housing (−${pct}%)`;
      case 'inflation':    return `Inflation (+${pct}%)`;
    }
  }
  return TEMPLATE_KEY_DEFAULT_NAMES[template_key] ?? template_key;
}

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
    case 'reduce_hours': {
      const pct = (scenario.adjustments as { reductionPct?: number }).reductionPct ?? 0;
      return t.scenarios.nameReduceHours.replace('{pct}', String(pct));
    }
    case 'freelance':     return t.scenarios.nameFreelance;
    case 'roommate': {
      const pct = (scenario.adjustments as { reductionPct?: number }).reductionPct ?? 0;
      return t.scenarios.nameRoommate.replace('{pct}', String(pct));
    }
    case 'start_investing': return t.scenarios.nameInvest;
    case 'pay_off_debt':    return t.scenarios.namePayDebt;
    case 'inflation': {
      const pct = (scenario.adjustments as { reductionPct?: number }).reductionPct ?? 0;
      return t.scenarios.nameInflation.replace('{pct}', String(pct));
    }
    case 'emergency_expense': return t.scenarios.nameEmergency;
    default:              return scenario.name_override ?? scenario.template_key;
  }
}

/** Returns the translated type badge label for a scenario. */
export function resolveScenarioTypeLabel(scenario: Scenario, t: Translations): string {
  const map: Record<string, string> = {
    stay:            t.scenarios.typeStay,
    quit:            t.scenarios.typeQuit,
    'quit-side':     t.scenarios.typeQuitSide,
    reduce:          t.scenarios.typeReduce,
    raise:           t.scenarios.typeRaise,
    move:            t.scenarios.typeMove,
    buy:             t.scenarios.typeBuy,
    custom:          t.scenarios.typeCustom,
    'reduce-hours':  t.scenarios.typeReduceHours,
    freelance:       t.scenarios.typeFreelance,
    roommate:        t.scenarios.typeRoommate,
    invest:          t.scenarios.typeInvest,
    'pay-debt':      t.scenarios.typePayDebt,
    inflation:       t.scenarios.typeInflation,
    emergency:       t.scenarios.typeEmergency,
  };
  return map[scenario.type] ?? scenario.type;
}
