import { supabase } from '../lib/supabase';
import type { Snapshot, CreateSnapshotDTO, UpdateSnapshotDTO } from '../types';

// ─── DB row shape (mirrors public.snapshots columns) ─────────────────────────

interface SnapshotRow {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
  primary_income_min: number;
  primary_income_max: number;
  side_income_min: number;
  side_income_max: number;
  fixed_costs_min: number;
  fixed_costs_max: number;
  variable_costs_min: number;
  variable_costs_max: number;
  liquid_savings: number;
  investments: number;
  total_debt: number;
  monthly_debt_payment_min: number;
  monthly_debt_payment_max: number;
}

// ─── Mappers ─────────────────────────────────────────────────────────────────

function toSnapshot(row: SnapshotRow): Snapshot {
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    name: row.name,
    isLocked: row.is_locked,
    primaryIncome: { min: row.primary_income_min, max: row.primary_income_max },
    sideIncome: { min: row.side_income_min, max: row.side_income_max },
    fixedCosts: { min: row.fixed_costs_min, max: row.fixed_costs_max },
    variableCosts: { min: row.variable_costs_min, max: row.variable_costs_max },
    liquidSavings: row.liquid_savings,
    investments: row.investments,
    totalDebt: row.total_debt,
    monthlyDebtPayment: { min: row.monthly_debt_payment_min, max: row.monthly_debt_payment_max },
  };
}

// InsertRow excludes DB-managed columns; user_id is added explicitly at call time
type InsertRow = Omit<SnapshotRow, 'id' | 'is_active' | 'is_locked' | 'created_at' | 'updated_at'>;

function toInsertRow(dto: CreateSnapshotDTO, userId: string): InsertRow {
  return {
    user_id: userId,
    name: dto.name,
    primary_income_min: dto.primaryIncome.min,
    primary_income_max: dto.primaryIncome.max,
    side_income_min: dto.sideIncome.min,
    side_income_max: dto.sideIncome.max,
    fixed_costs_min: dto.fixedCosts.min,
    fixed_costs_max: dto.fixedCosts.max,
    variable_costs_min: dto.variableCosts.min,
    variable_costs_max: dto.variableCosts.max,
    liquid_savings: dto.liquidSavings,
    investments: dto.investments,
    total_debt: dto.totalDebt,
    monthly_debt_payment_min: dto.monthlyDebtPayment.min,
    monthly_debt_payment_max: dto.monthlyDebtPayment.max,
  };
}

function toUpdateRow(dto: UpdateSnapshotDTO): Partial<InsertRow> {
  const row: Partial<InsertRow> = {};
  if (dto.name !== undefined) row.name = dto.name;
  if (dto.primaryIncome !== undefined) {
    row.primary_income_min = dto.primaryIncome.min;
    row.primary_income_max = dto.primaryIncome.max;
  }
  if (dto.sideIncome !== undefined) {
    row.side_income_min = dto.sideIncome.min;
    row.side_income_max = dto.sideIncome.max;
  }
  if (dto.fixedCosts !== undefined) {
    row.fixed_costs_min = dto.fixedCosts.min;
    row.fixed_costs_max = dto.fixedCosts.max;
  }
  if (dto.variableCosts !== undefined) {
    row.variable_costs_min = dto.variableCosts.min;
    row.variable_costs_max = dto.variableCosts.max;
  }
  if (dto.liquidSavings !== undefined) row.liquid_savings = dto.liquidSavings;
  if (dto.investments !== undefined) row.investments = dto.investments;
  if (dto.totalDebt !== undefined) row.total_debt = dto.totalDebt;
  if (dto.monthlyDebtPayment !== undefined) {
    row.monthly_debt_payment_min = dto.monthlyDebtPayment.min;
    row.monthly_debt_payment_max = dto.monthlyDebtPayment.max;
  }
  return row;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export interface FetchedSnapshot {
  snapshot: Snapshot;
  isActive: boolean;
}

export const snapshotsService = {
  /** Fetch all snapshots for the authenticated user, newest first. */
  async fetchSnapshots(): Promise<FetchedSnapshot[]> {
    const { data, error } = await supabase
      .from('snapshots')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data as SnapshotRow[]).map(row => ({
      snapshot: toSnapshot(row),
      isActive: row.is_active,
    }));
  },

  /** Insert a new snapshot row. Returns the created snapshot. */
  async createSnapshot(dto: CreateSnapshotDTO): Promise<Snapshot> {
    // Resolve the authenticated user and verify the session before inserting.
    // Explicitly supplying user_id avoids relying solely on the DB DEFAULT
    // auth.uid(), which can be NULL if the JWT hasn't propagated yet.
    const { data: sessionData } = await supabase.auth.getSession();
    const { data: { user } } = await supabase.auth.getUser();
    console.log('[Snapshots] createSnapshot — session:', sessionData.session ? 'present' : 'null');
    console.log('[Snapshots] createSnapshot — user id:', user?.id ?? 'null');

    if (!user) {
      throw new Error('[Snapshots] createSnapshot: no authenticated user — aborting insert');
    }

    const payload = toInsertRow(dto, user.id);
    console.log('[Snapshots] createSnapshot — payload:', payload);

    const { data, error } = await supabase
      .from('snapshots')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('[Snapshots] createSnapshot error:', JSON.stringify(error, null, 2));
      throw error;
    }

    return toSnapshot(data as SnapshotRow);
  },

  /** Partial update — only sends changed fields to the DB. */
  async updateSnapshot(id: string, dto: UpdateSnapshotDTO): Promise<Snapshot> {
    const { data, error } = await supabase
      .from('snapshots')
      .update(toUpdateRow(dto))
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return toSnapshot(data as SnapshotRow);
  },

  /** Delete a snapshot row by id. */
  async deleteSnapshot(id: string): Promise<void> {
    const { error } = await supabase
      .from('snapshots')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  /**
   * Atomically mark one snapshot as active and clear is_active on all others
   * for this user, via the `set_active_snapshot` RPC.
   */
  async setActiveSnapshot(id: string): Promise<void> {
    const { error } = await supabase.rpc('set_active_snapshot', { p_snapshot_id: id });
    if (error) throw error;
  },

  /**
   * Called on Pro → Free downgrade.
   * Keeps the active snapshot unlocked; locks all others for the user.
   */
  async handlePlanDowngrade(userId: string): Promise<void> {
    const { error } = await supabase.rpc('handle_plan_downgrade', { p_user_id: userId });
    if (error) throw error;
  },

  /**
   * Called on Free → Pro upgrade.
   * Unlocks all snapshots for the user so prior Pro data is accessible again.
   */
  async handlePlanUpgrade(userId: string): Promise<void> {
    const { error } = await supabase.rpc('handle_plan_upgrade', { p_user_id: userId });
    if (error) throw error;
  },
};
