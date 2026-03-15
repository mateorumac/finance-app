import { supabase } from '../lib/supabase';
import type { Scenario, CreateScenarioDTO, CalculationResults } from '../types';
import { TEMPLATE_KEY_DEFAULT_NAMES } from '../utils/scenarios';

// ─── DB row shape (mirrors public.scenarios columns) ─────────────────────────

interface ScenarioRow {
  id: string;
  user_id: string;
  snapshot_id: string;
  template_key: string;
  name_override: string | null;
  type: string | null;
  description: string | null;
  adjustments: Record<string, unknown>;
  results: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// ─── Results serialization ────────────────────────────────────────────────────
//
// JSON.stringify converts Infinity → null. We reverse that when reading back
// so downstream code can rely on Infinity for "indefinite runway".

function parseStoredResults(raw: Record<string, unknown>): CalculationResults {
  const r = raw as {
    scenarioId: string;
    calculatedAt?: string;
    calc_version?: number;
    computed_at?: string;
    runway: { optimistic: number | null; realistic: number | null; pessimistic: number | null };
    monthlyCashFlow: { optimistic: number; realistic: number; pessimistic: number };
    zone: CalculationResults['zone'];
    zoneThresholds: { safe: number; caution: number; stress: number };
    comparison?: CalculationResults['comparison'];
    exportModel?: CalculationResults['exportModel'];
  };
  return {
    scenarioId: r.scenarioId,
    calculatedAt: r.calculatedAt ?? r.computed_at ?? '',
    calc_version: r.calc_version ?? 0,
    computed_at: r.computed_at ?? r.calculatedAt ?? '',
    runway: {
      optimistic:  r.runway.optimistic  ?? Infinity,
      realistic:   r.runway.realistic   ?? Infinity,
      pessimistic: r.runway.pessimistic ?? Infinity,
    },
    monthlyCashFlow: r.monthlyCashFlow,
    zone: r.zone,
    zoneThresholds: r.zoneThresholds,
    comparison: r.comparison,
    exportModel: r.exportModel ?? undefined,
  };
}

// ─── Mapper ──────────────────────────────────────────────────────────────────

function toScenario(row: ScenarioRow): Scenario {
  const adj = row.adjustments as Scenario['adjustments'];
  const pct = (adj as { reductionPct?: number }).reductionPct;

  // Build backward-compat `name` field for PDF and any code that reads it
  const defaultName =
    row.template_key === 'cut_expenses'   && pct != null ? `Cut expenses (${pct}%)` :
    row.template_key === 'reduce_hours'   && pct != null ? `Reduced Hours (−${pct}%)` :
    row.template_key === 'roommate'       && pct != null ? `Share Housing (−${pct}%)` :
    row.template_key === 'inflation'      && pct != null ? `Inflation (+${pct}%)` :
    TEMPLATE_KEY_DEFAULT_NAMES[row.template_key] ?? row.template_key;

  return {
    id: row.id,
    snapshotId: row.snapshot_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    template_key: row.template_key,
    name_override: row.name_override,
    name: row.name_override ?? defaultName,
    type: (row.type ?? 'custom') as Scenario['type'],
    adjustments: adj,
    results: row.results ? parseStoredResults(row.results) : undefined,
  };
}

// ─── Patch DTO ───────────────────────────────────────────────────────────────

export interface UpdateScenarioDTO {
  name_override?: string | null;
  results?: CalculationResults;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const scenariosService = {
  /** Fetch all scenarios for a snapshot, newest first. */
  async fetchScenarios(snapshotId: string): Promise<Scenario[]> {
    const { data, error } = await supabase
      .from('scenarios')
      .select('*')
      .eq('snapshot_id', snapshotId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data as ScenarioRow[]).map(toScenario);
  },

  /** Insert a new scenario row. Returns the created scenario. */
  async createScenario(dto: CreateScenarioDTO): Promise<Scenario> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('[Scenarios] createScenario: no authenticated user — aborting insert');
    }

    const payload = {
      user_id: user.id,
      snapshot_id: dto.snapshotId,
      template_key: dto.template_key,
      name_override: dto.name_override ?? null,
      type: dto.type ?? null,
      description: dto.description ?? null,
      adjustments: dto.adjustments,
    };

    console.log('[Scenarios] createScenario — payload:', payload);

    const { data, error } = await supabase
      .from('scenarios')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('[Scenarios] createScenario error:', JSON.stringify(error, null, 2));
      throw error;
    }

    return toScenario(data as ScenarioRow);
  },

  /** Partial update (e.g. rename via name_override, or persist computed results). */
  async updateScenario(id: string, patch: UpdateScenarioDTO): Promise<Scenario> {
    const update: Record<string, unknown> = {};
    if ('name_override' in patch) update.name_override = patch.name_override;
    // results: Infinity values serialise to null via JSON — parseStoredResults reverses this on read
    if ('results' in patch) update.results = patch.results ?? null;

    const { data, error } = await supabase
      .from('scenarios')
      .update(update)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return toScenario(data as ScenarioRow);
  },

  /** Delete a scenario row by id. */
  async deleteScenario(id: string): Promise<void> {
    const { error } = await supabase
      .from('scenarios')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
