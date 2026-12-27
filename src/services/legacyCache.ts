import { normalizeData, parseScenario, parseSnapshot, type StoredData } from './schema';

// Earlier versions kept snapshots and scenarios in a database and cached them in
// localStorage. That cache is imported once and then removed.

const SNAPSHOTS_KEY = 'easeful_snapshots_cache';
const SCENARIOS_PREFIX = 'easeful_scenarios_cache_';
/** Old cache entries that could not be read in full are kept under this prefix. */
const UNREADABLE_PREFIX = 'easeful_unreadable_';

function legacyKeys(): string[] {
  return Object.keys(localStorage).filter(k => k === SNAPSHOTS_KEY || k.startsWith(SCENARIOS_PREFIX));
}

/** Parses what it can; `complete` is false if any record had to be skipped. */
function readRecords<T>(items: unknown, parse: (v: unknown) => T): { records: T[]; complete: boolean } {
  if (!Array.isArray(items)) return { records: [], complete: false };
  const records: T[] = [];
  for (const item of items) {
    try { records.push(parse(item)); } catch { /* skipped, reported through `complete` */ }
  }
  return { records, complete: records.length === items.length };
}

function readJson(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return undefined; }
}

export interface LegacyImport {
  data: StoredData;
  /** Call only after `data` is safely stored. */
  cleanUp: () => void;
}

/** Merges the old cache into `current` by id. Returns null if there is no old cache. */
export function readLegacyCache(current: StoredData): LegacyImport | null {
  const keys = legacyKeys();
  if (keys.length === 0) return null;

  const incomplete = new Set<string>();
  const cache = readJson(SNAPSHOTS_KEY) as { snapshots?: unknown; activeSnapshotId?: unknown } | null | undefined;
  const snapshots = new Map(current.snapshots.map(s => [s.id, s]));
  const scenarios = new Map(current.scenarios.map(s => [s.id, s]));

  if (keys.includes(SNAPSHOTS_KEY)) {
    const { records, complete } = readRecords(cache?.snapshots, parseSnapshot);
    for (const s of records) if (!snapshots.has(s.id)) snapshots.set(s.id, s);
    if (!complete) incomplete.add(SNAPSHOTS_KEY);
  }
  for (const key of keys) {
    if (key === SNAPSHOTS_KEY) continue;
    const { records, complete } = readRecords(readJson(key), parseScenario);
    const usable = records.filter(s => snapshots.has(s.snapshotId));
    for (const s of usable) if (!scenarios.has(s.id)) scenarios.set(s.id, s);
    if (!complete || usable.length !== records.length) incomplete.add(key);
  }

  const activeSnapshotId = current.activeSnapshotId
    ?? (typeof cache?.activeSnapshotId === 'string' ? cache.activeSnapshotId : null);

  return {
    data: normalizeData({
      ...current,
      snapshots: [...snapshots.values()],
      scenarios: [...scenarios.values()],
      activeSnapshotId,
    }),
    cleanUp: () => {
      for (const key of keys) {
        const raw = localStorage.getItem(key);
        // Copy first: if there is no room, the original stays and nothing is lost.
        if (incomplete.has(key) && raw !== null) localStorage.setItem(UNREADABLE_PREFIX + key, raw);
        localStorage.removeItem(key);
      }
    },
  };
}
