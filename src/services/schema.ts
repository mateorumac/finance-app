import type { Range, Scenario, Snapshot } from '../types';
import type { SupportedLocale } from '../i18n';

// The one stored shape. It is used for browser storage and for export files, so
// anything that reads either goes through parseData().

export const DATA_VERSION = 1;

export interface Settings {
  onboardingDone: boolean;
  displayName: string | null;
  language: SupportedLocale;
  currency: string;
}

/** `name` and `results` are derived on load, so Infinity never has to survive JSON. */
export type StoredScenario = Omit<Scenario, 'name' | 'results'>;

export interface StoredData {
  version: number;
  settings: Settings;
  /** Newest first. */
  snapshots: Snapshot[];
  /** Newest first. */
  scenarios: StoredScenario[];
  activeSnapshotId: string | null;
}

export const LANGUAGES: readonly SupportedLocale[] = ['en', 'hr'];

export const CURRENCIES = [
  'EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD', 'AUD',
  'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON',
] as const;

const SCENARIO_TYPES: readonly Scenario['type'][] = [
  'stay', 'quit', 'quit-side', 'reduce', 'raise', 'move', 'buy', 'custom', 'reduce-hours',
  'freelance', 'roommate', 'invest', 'pay-debt', 'inflation', 'emergency',
];

const RANGE_ADJUSTMENTS = [
  'primaryIncome', 'sideIncome', 'fixedCosts', 'variableCosts', 'monthlyDebtPayment',
] as const;
const NUMBER_ADJUSTMENTS = [
  'savingsAdjustment', 'monthlyExpenseChange', 'reductionPct',
  'liquidSavings', 'investments', 'totalDebt', 'monthlyInvestment',
] as const;

// ─── Field readers: each throws on anything unexpected ───────────────────────

class InvalidData extends Error {}

type Obj = Record<string, unknown>;

function obj(v: unknown): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new InvalidData();
  return v as Obj;
}
function list(v: unknown): unknown[] {
  if (!Array.isArray(v)) throw new InvalidData();
  return v;
}
function num(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new InvalidData();
  return v;
}
function text(v: unknown): string {
  if (typeof v !== 'string') throw new InvalidData();
  return v;
}
function id(v: unknown): string {
  if (!text(v)) throw new InvalidData();
  return v as string;
}
function date(v: unknown): string {
  if (Number.isNaN(Date.parse(text(v)))) throw new InvalidData();
  return v as string;
}
function range(v: unknown): Range {
  const r = obj(v);
  return { min: num(r.min), max: num(r.max) };
}
function optionalText(v: unknown): string | null {
  return v === null || v === undefined || v === '' ? null : text(v);
}

// ─── Records ─────────────────────────────────────────────────────────────────

export function parseSnapshot(v: unknown): Snapshot {
  const s = obj(v);
  return {
    id: id(s.id),
    createdAt: date(s.createdAt),
    updatedAt: date(s.updatedAt),
    name: text(s.name),
    primaryIncome: range(s.primaryIncome),
    sideIncome: range(s.sideIncome),
    fixedCosts: range(s.fixedCosts),
    variableCosts: range(s.variableCosts),
    liquidSavings: num(s.liquidSavings),
    investments: num(s.investments),
    totalDebt: num(s.totalDebt),
    monthlyDebtPayment: range(s.monthlyDebtPayment),
  };
}

export function parseScenario(v: unknown): StoredScenario {
  const s = obj(v);
  const type = s.type as Scenario['type'];
  if (!SCENARIO_TYPES.includes(type)) throw new InvalidData();

  const source = obj(s.adjustments);
  const adjustments: Scenario['adjustments'] = {
    primaryIncome: null, sideIncome: null, fixedCosts: null, variableCosts: null,
  };
  for (const key of RANGE_ADJUSTMENTS) {
    if (source[key] != null) adjustments[key] = range(source[key]);
  }
  for (const key of NUMBER_ADJUSTMENTS) {
    if (source[key] != null) adjustments[key] = num(source[key]);
  }

  return {
    id: id(s.id),
    snapshotId: id(s.snapshotId),
    createdAt: date(s.createdAt),
    updatedAt: date(s.updatedAt),
    template_key: id(s.template_key),
    name_override: optionalText(s.name_override),
    type,
    adjustments,
  };
}

function parseSettings(v: unknown): Settings {
  const s = obj(v);
  const language = s.language as SupportedLocale;
  const currency = s.currency as string;
  if (!LANGUAGES.includes(language)) throw new InvalidData();
  if (!(CURRENCIES as readonly string[]).includes(currency)) throw new InvalidData();
  return {
    onboardingDone: s.onboardingDone === true,
    displayName: optionalText(s.displayName),
    language,
    currency,
  };
}

const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

/** Sorts, and makes sure the active snapshot exists. */
export function normalizeData(data: StoredData): StoredData {
  const snapshots = [...data.snapshots].sort(newestFirst);
  const activeSnapshotId = snapshots.some(s => s.id === data.activeSnapshotId)
    ? data.activeSnapshotId
    : (snapshots[0]?.id ?? null);
  return { ...data, snapshots, scenarios: [...data.scenarios].sort(newestFirst), activeSnapshotId };
}

export type ParseResult =
  | { ok: true; data: StoredData }
  | { ok: false; reason: 'invalid' | 'newer' };

/** Validates everything and returns a clean copy. Never returns half of a file. */
export function parseData(v: unknown): ParseResult {
  try {
    const d = obj(v);
    const version = num(d.version);
    if (version > DATA_VERSION) return { ok: false, reason: 'newer' };
    if (version !== DATA_VERSION) return { ok: false, reason: 'invalid' };

    const snapshots = list(d.snapshots).map(parseSnapshot);
    const scenarios = list(d.scenarios).map(parseScenario);
    const snapshotIds = new Set(snapshots.map(s => s.id));
    if (snapshotIds.size !== snapshots.length) throw new InvalidData();
    if (new Set(scenarios.map(s => s.id)).size !== scenarios.length) throw new InvalidData();
    if (scenarios.some(s => !snapshotIds.has(s.snapshotId))) throw new InvalidData();

    return {
      ok: true,
      data: normalizeData({
        version: DATA_VERSION,
        settings: parseSettings(d.settings),
        snapshots,
        scenarios,
        activeSnapshotId: optionalText(d.activeSnapshotId),
      }),
    };
  } catch (err) {
    if (err instanceof InvalidData) return { ok: false, reason: 'invalid' };
    throw err;
  }
}
