import type { SupportedLocale } from '../i18n';
import { getBrowserCurrency, getBrowserLanguage } from '../utils/locale';
import { readLegacyCache } from './legacyCache';
import { DATA_VERSION, LANGUAGES, normalizeData, parseData, type StoredData } from './schema';

// ─── The single source of truth ──────────────────────────────────────────────
//
// All data lives in one versioned localStorage record. Every change re-reads the
// record, applies itself to the latest version and writes it back under a lock,
// so two open tabs build on each other instead of overwriting each other.
// Data that can't be read is never overwritten: see `unreadable`.

const DATA_KEY = 'easeful_data';
const LOCK_NAME = 'easeful_data';
const OLD_LANGUAGE_KEY = 'easeful_lang';

export type SaveProblem = 'full' | 'failed';

export interface StoreState {
  data: StoredData;
  /** Set when the stored record is damaged or from a newer version of the app. */
  unreadable: { raw: string; reason: 'invalid' | 'newer' } | null;
  /** Set when the last change could not be saved. */
  saveProblem: SaveProblem | null;
}

let initialLanguage: SupportedLocale = 'en';

function emptyData(): StoredData {
  return {
    version: DATA_VERSION,
    settings: {
      onboardingDone: false,
      displayName: null,
      language: initialLanguage,
      currency: getBrowserCurrency(),
    },
    snapshots: [],
    scenarios: [],
    activeSnapshotId: null,
  };
}

function readRecord(): Pick<StoreState, 'data' | 'unreadable'> {
  let raw: string | null;
  try {
    raw = localStorage.getItem(DATA_KEY);
  } catch {
    // Storage is blocked. The app still opens; saving reports the problem.
    return { data: emptyData(), unreadable: null };
  }
  if (raw === null) return { data: emptyData(), unreadable: null };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { data: emptyData(), unreadable: { raw, reason: 'invalid' } };
  }
  const result = parseData(json);
  return result.ok
    ? { data: result.data, unreadable: null }
    : { data: emptyData(), unreadable: { raw, reason: result.reason } };
}

function writeRecord(data: StoredData): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

function toSaveProblem(err: unknown): SaveProblem {
  return err instanceof DOMException && /quota/i.test(err.name) ? 'full' : 'failed';
}

// ─── State and subscribers ───────────────────────────────────────────────────

let state: StoreState = { data: emptyData(), unreadable: null, saveProblem: null };
const listeners = new Set<() => void>();

function setState(next: StoreState): void {
  state = next;
  listeners.forEach(fn => fn());
}

export const getState = (): StoreState => state;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// ─── Changes ─────────────────────────────────────────────────────────────────

function withLock<T>(run: () => T): Promise<T> {
  if (!navigator.locks) return Promise.resolve().then(run);
  return navigator.locks.request(LOCK_NAME, () => run()) as Promise<T>;
}

/**
 * Applies `change` to the latest stored data and saves it. If saving fails, the
 * screen keeps showing what is actually stored, `saveProblem` is set and the
 * promise rejects.
 */
export function change(apply: (data: StoredData) => StoredData): Promise<void> {
  return withLock(() => {
    const latest = readRecord();
    try {
      if (latest.unreadable) throw new Error('Stored data is unreadable');
      const data = normalizeData(apply(latest.data));
      writeRecord(data);
      setState({ data, unreadable: null, saveProblem: null });
    } catch (err) {
      setState({ ...latest, saveProblem: toSaveProblem(err) });
      throw err;
    }
  });
}

/** Replaces everything, including an unreadable record. Used by import. */
export function replaceData(data: StoredData): Promise<void> {
  return withLock(() => {
    try {
      writeRecord(data);
      setState({ data, unreadable: null, saveProblem: null });
    } catch (err) {
      setState({ ...state, saveProblem: toSaveProblem(err) });
      throw err;
    }
  });
}

/** Deletes everything Easeful has stored in this browser. */
export function deleteAllData(): Promise<void> {
  return withLock(() => {
    initialLanguage = state.data.settings.language;
    Object.keys(localStorage)
      .filter(key => key.startsWith('easeful_') || key === 'runway-calculator-data')
      .forEach(key => localStorage.removeItem(key));
    setState({ data: emptyData(), unreadable: null, saveProblem: null });
  });
}

export function dismissSaveProblem(): void {
  setState({ ...state, saveProblem: null });
}

// ─── Start-up ────────────────────────────────────────────────────────────────

/** The website links to the app with ?lang=hr. Read it once and tidy the address. */
function takeLanguageFromUrl(): SupportedLocale | null {
  const url = new URL(window.location.href);
  const lang = url.searchParams.get('lang');
  if (lang === null) return null;
  url.searchParams.delete('lang');
  window.history.replaceState(window.history.state, '', url);
  return LANGUAGES.find(l => l === lang) ?? null;
}

function readOldLanguage(): SupportedLocale | null {
  try {
    const stored = localStorage.getItem(OLD_LANGUAGE_KEY);
    return LANGUAGES.find(l => l === stored) ?? null;
  } catch {
    return null;
  }
}

export function initStore(): void {
  const urlLanguage = takeLanguageFromUrl();
  initialLanguage = urlLanguage ?? readOldLanguage() ?? getBrowserLanguage();

  const record = readRecord();
  let data = record.data;
  // A language someone already uses in the app wins over the one in the link.
  if (urlLanguage && !data.settings.onboardingDone) {
    data = { ...data, settings: { ...data.settings, language: urlLanguage } };
  }
  state = { data, unreadable: record.unreadable, saveProblem: null };

  if (!record.unreadable) importLegacyCache();

  // Another tab saved, imported or deleted something.
  window.addEventListener('storage', event => {
    if (event.key === DATA_KEY || event.key === null) {
      setState({ ...readRecord(), saveProblem: state.saveProblem });
    }
  });
}

function importLegacyCache(): void {
  try {
    const legacy = readLegacyCache(state.data);
    if (!legacy) return;
    state = { ...state, data: legacy.data };
    writeRecord(legacy.data);
    const check = readRecord();
    if (check.unreadable || JSON.stringify(check.data) !== JSON.stringify(legacy.data)) return;
    legacy.cleanUp();
    localStorage.removeItem(OLD_LANGUAGE_KEY);
  } catch (err) {
    // The old cache stays where it is, so the next visit tries again.
    state = { ...state, saveProblem: toSaveProblem(err) };
  }
}
