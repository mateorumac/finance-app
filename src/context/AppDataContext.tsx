import { createContext, useContext, useReducer, useEffect, useRef, type ReactNode } from 'react';
import type { Snapshot, Scenario, AppState, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';
import { snapshotsService, scenariosService } from '../services';
import type { UpdateScenarioDTO } from '../services';
import { buildFullResults } from '../utils/resultBuilder';
import { normalizePlan } from '../utils/capabilities';
import { useAuth } from './AuthContext';

// ─── Snapshot localStorage cache ──────────────────────────────────────────────

const CACHE_KEY = 'easeful_snapshots_cache';

interface SnapshotCache {
  snapshots: Snapshot[];
  activeSnapshotId: string | null;
}

function readCache(): SnapshotCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as SnapshotCache) : null;
  } catch {
    return null;
  }
}

function writeCache(snapshots: Snapshot[], activeSnapshotId: string | null): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ snapshots, activeSnapshotId }));
  } catch {
    // Silently ignore storage errors
  }
}

function clearCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch { /* ignore */ }
}

// ─── Scenario localStorage cache (per snapshotId) ─────────────────────────────

const SCENARIOS_CACHE_PREFIX = 'easeful_scenarios_cache_';

function readScenariosCache(snapshotId: string): Scenario[] | null {
  try {
    const raw = localStorage.getItem(SCENARIOS_CACHE_PREFIX + snapshotId);
    return raw ? (JSON.parse(raw) as Scenario[]) : null;
  } catch {
    return null;
  }
}

function writeScenariosCache(snapshotId: string, scenarios: Scenario[]): void {
  try {
    localStorage.setItem(SCENARIOS_CACHE_PREFIX + snapshotId, JSON.stringify(scenarios));
  } catch { /* ignore */ }
}

function clearScenariosCache(): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(SCENARIOS_CACHE_PREFIX)) localStorage.removeItem(key);
    }
  } catch { /* ignore */ }
}

// ─── Reducer ─────────────────────────────────────────────────────────────────

type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_SNAPSHOTS'; payload: Snapshot[] }
  | { type: 'ADD_SNAPSHOT'; payload: Snapshot }
  | { type: 'UPDATE_SNAPSHOT'; payload: Snapshot }
  | { type: 'DELETE_SNAPSHOT'; payload: string }
  | { type: 'SET_ACTIVE_SNAPSHOT'; payload: string | null }
  | { type: 'SET_SCENARIOS'; payload: Scenario[] }
  | { type: 'ADD_SCENARIO'; payload: Scenario }
  | { type: 'UPDATE_SCENARIO'; payload: Scenario }
  | { type: 'DELETE_SCENARIO'; payload: string }
  | { type: 'RESET' };

interface AppDataContextValue extends AppState {
  // Snapshot operations
  loadSnapshots: () => Promise<void>;
  createSnapshot: (data: CreateSnapshotDTO) => Promise<Snapshot>;
  updateSnapshot: (id: string, data: UpdateSnapshotDTO) => Promise<Snapshot>;
  deleteSnapshot: (id: string) => Promise<void>;
  setActiveSnapshot: (id: string | null) => void;
  getSnapshot: (id: string) => Snapshot | undefined;

  // Scenario operations
  loadScenariosForSnapshot: (snapshotId: string) => Promise<void>;
  createScenario: (data: CreateScenarioDTO) => Promise<Scenario>;
  updateScenario: (id: string, patch: UpdateScenarioDTO) => Promise<void>;
  deleteScenario: (id: string) => Promise<void>;
  getScenario: (id: string) => Scenario | undefined;
  getScenariosForSnapshot: (snapshotId: string) => Scenario[];
}

const initialState: AppState = {
  snapshots: [],
  scenarios: [],
  activeSnapshotId: null,
  isLoading: true,
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'SET_SNAPSHOTS':
      return { ...state, snapshots: action.payload, isLoading: false };
    case 'ADD_SNAPSHOT':
      return {
        ...state,
        snapshots: [action.payload, ...state.snapshots],
        activeSnapshotId: action.payload.id,
      };
    case 'UPDATE_SNAPSHOT':
      return {
        ...state,
        snapshots: state.snapshots.map(s =>
          s.id === action.payload.id ? action.payload : s
        ),
      };
    case 'DELETE_SNAPSHOT': {
      const remaining = state.snapshots.filter(s => s.id !== action.payload);
      return {
        ...state,
        snapshots: remaining,
        scenarios: state.scenarios.filter(s => s.snapshotId !== action.payload),
        activeSnapshotId:
          state.activeSnapshotId === action.payload
            ? (remaining[0]?.id ?? null)
            : state.activeSnapshotId,
      };
    }
    case 'SET_ACTIVE_SNAPSHOT':
      return { ...state, activeSnapshotId: action.payload };
    case 'SET_SCENARIOS':
      return { ...state, scenarios: action.payload };
    case 'ADD_SCENARIO':
      return { ...state, scenarios: [action.payload, ...state.scenarios] };
    case 'UPDATE_SCENARIO':
      return {
        ...state,
        scenarios: state.scenarios.map(s =>
          s.id === action.payload.id ? action.payload : s
        ),
      };
    case 'DELETE_SCENARIO':
      return { ...state, scenarios: state.scenarios.filter(s => s.id !== action.payload) };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { isAuthenticated, profile, user } = useAuth();

  // Track the previous plan to detect Free ↔ Pro transitions
  const prevPlanRef = useRef<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadSnapshots();
    } else {
      prevPlanRef.current = null;
      clearCache();
      clearScenariosCache();
      dispatch({ type: 'RESET' });
    }
  }, [isAuthenticated]);

  // Detect plan changes and apply lock/unlock logic
  useEffect(() => {
    const cur = profile?.plan ?? null;
    const prev = prevPlanRef.current;

    // On first load (prev is null) just record the value — no action needed
    if (prev === null) {
      prevPlanRef.current = cur;
      return;
    }

    // No change
    if (prev === cur) return;

    prevPlanRef.current = cur;

    const prevNorm = normalizePlan(prev);
    const curNorm = normalizePlan(cur);

    if (!user) return;

    if (prevNorm === 'pro' && curNorm === 'free') {
      // Downgrade: lock all non-active snapshots, then reload
      snapshotsService.handlePlanDowngrade(user.id)
        .then(() => loadSnapshots())
        .catch(err => console.error('[AppData] handlePlanDowngrade failed:', err));
    } else if (prevNorm === 'free' && curNorm === 'pro') {
      // Upgrade: unlock all snapshots, then reload
      snapshotsService.handlePlanUpgrade(user.id)
        .then(() => loadSnapshots())
        .catch(err => console.error('[AppData] handlePlanUpgrade failed:', err));
    }
  }, [profile?.plan]);

  // ── Snapshots (Supabase) ────────────────────────────────────────────────────

  const loadSnapshots = async () => {
    // 1. Show cached data immediately for a fast first paint
    const cache = readCache();
    if (cache) {
      dispatch({ type: 'SET_SNAPSHOTS', payload: cache.snapshots });
      dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: cache.activeSnapshotId });
      // Show cached scenarios too while Supabase loads
      if (cache.activeSnapshotId) {
        const cachedScenarios = readScenariosCache(cache.activeSnapshotId);
        if (cachedScenarios) {
          dispatch({ type: 'SET_SCENARIOS', payload: cachedScenarios });
        }
      }
    } else {
      dispatch({ type: 'SET_LOADING', payload: true });
    }

    // 2. Fetch from Supabase and replace
    try {
      const fetched = await snapshotsService.fetchSnapshots();
      let snapshots = fetched.map(f => f.snapshot);
      // Prefer is_active flag; fall back to most-recent if none is flagged
      let activeSnapshotId =
        fetched.find(f => f.isActive)?.snapshot.id ?? snapshots[0]?.id ?? null;

      // Enforcement: free users should never have more than 1 unlocked snapshot.
      // This catches existing users who had multiple snapshots before the locking
      // feature was introduced, or who downgraded while offline.
      // Wrapped in its own try/catch so a DB error (e.g. migration not yet applied)
      // never prevents snapshots from being dispatched to the UI.
      if (normalizePlan(profile?.plan) === 'free' && user) {
        const unlockedCount = snapshots.filter(s => !s.isLocked).length;
        if (unlockedCount > 1) {
          try {
            console.log('[AppData] Enforcing free-plan snapshot limit — calling downgrade RPC');
            await snapshotsService.handlePlanDowngrade(user.id);
            // Re-fetch so the UI sees the corrected lock states
            const refetched = await snapshotsService.fetchSnapshots();
            snapshots = refetched.map(f => f.snapshot);
            activeSnapshotId =
              refetched.find(f => f.isActive)?.snapshot.id ?? snapshots[0]?.id ?? null;
          } catch (enforcementErr) {
            console.warn('[AppData] Snapshot enforcement failed (migration may not be applied yet):', enforcementErr);
            // Non-fatal — continue with the already-fetched data
          }
        }
      }

      dispatch({ type: 'SET_SNAPSHOTS', payload: snapshots });
      dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: activeSnapshotId });
      writeCache(snapshots, activeSnapshotId);

      // 3. Load scenarios for the active snapshot
      if (activeSnapshotId) {
        await loadScenariosForSnapshot(activeSnapshotId);
      }
    } catch (err) {
      console.error('[AppData] loadSnapshots failed:', err);
      // If we had cache data already, keep showing it without an error banner
      if (!cache) {
        dispatch({ type: 'SET_ERROR', payload: 'Failed to load snapshots' });
      }
    }
  };

  const createSnapshot = async (data: CreateSnapshotDTO): Promise<Snapshot> => {
    const snapshot = await snapshotsService.createSnapshot(data);

    // Mark the new snapshot as active in the DB (fire-and-forget; errors logged)
    snapshotsService.setActiveSnapshot(snapshot.id).catch(err => {
      console.error('[AppData] setActiveSnapshot after create failed:', err);
    });

    dispatch({ type: 'ADD_SNAPSHOT', payload: snapshot });
    // Refresh cache so the next boot picks up the new snapshot instantly
    writeCache([snapshot, ...state.snapshots], snapshot.id);
    // New snapshot has no scenarios yet
    writeScenariosCache(snapshot.id, []);
    dispatch({ type: 'SET_SCENARIOS', payload: [] });
    return snapshot;
  };

  const updateSnapshot = async (id: string, data: UpdateSnapshotDTO): Promise<Snapshot> => {
    const snapshot = await snapshotsService.updateSnapshot(id, data);
    dispatch({ type: 'UPDATE_SNAPSHOT', payload: snapshot });
    // Rebuild cache with updated snapshot
    const updated = state.snapshots.map(s => (s.id === id ? snapshot : s));
    writeCache(updated, state.activeSnapshotId);
    return snapshot;
  };

  const deleteSnapshot = async (id: string): Promise<void> => {
    await snapshotsService.deleteSnapshot(id);

    const wasActive = state.activeSnapshotId === id;
    const remaining = state.snapshots.filter(s => s.id !== id);
    const nextActiveId = wasActive ? (remaining[0]?.id ?? null) : state.activeSnapshotId;

    dispatch({ type: 'DELETE_SNAPSHOT', payload: id });
    // Clear scenario cache for the deleted snapshot
    try { localStorage.removeItem(SCENARIOS_CACHE_PREFIX + id); } catch { /* ignore */ }
    writeCache(remaining, nextActiveId);

    // If the deleted snapshot was active, promote the next one in the DB
    if (wasActive && nextActiveId) {
      snapshotsService.setActiveSnapshot(nextActiveId).catch(err => {
        console.error('[AppData] setActiveSnapshot after delete failed:', err);
      });
      // Load scenarios for the newly active snapshot
      await loadScenariosForSnapshot(nextActiveId);
    } else if (wasActive) {
      dispatch({ type: 'SET_SCENARIOS', payload: [] });
    }
  };

  // Optimistic — updates UI instantly; syncs to DB in the background
  const setActiveSnapshot = (id: string | null) => {
    dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: id });
    writeCache(state.snapshots, id);
    if (id) {
      snapshotsService.setActiveSnapshot(id).catch(err => {
        console.error('[AppData] setActiveSnapshot RPC failed:', err);
      });
      loadScenariosForSnapshot(id);
    }
  };

  const getSnapshot = (id: string): Snapshot | undefined =>
    state.snapshots.find(s => s.id === id);

  // ── Scenarios (Supabase, with per-snapshot localStorage cache) ─────────────

  const loadScenariosForSnapshot = async (snapshotId: string): Promise<void> => {
    // 1. Show cached scenarios immediately
    const cache = readScenariosCache(snapshotId);
    if (cache) {
      dispatch({ type: 'SET_SCENARIOS', payload: cache });
    }

    // 2. Fetch from Supabase and replace
    try {
      const scenarios = await scenariosService.fetchScenarios(snapshotId);
      dispatch({ type: 'SET_SCENARIOS', payload: scenarios });
      writeScenariosCache(snapshotId, scenarios);

      // 3. Self-heal: legacy rows have results but no exportModel (calc_version < 1).
      //    Recompute once and update DB — sequential batches, CPU work deferred to idle
      //    macrotasks so export and UI are never blocked.
      const snapshot = state.snapshots.find(s => s.id === snapshotId);
      const toHeal = scenarios.filter(s => s.results && !s.results.exportModel);
      if (toHeal.length > 0 && snapshot) {
        const CONCURRENCY = 4;
        const heal = async (s: Scenario) => {
          // Yield to the event loop BEFORE the synchronous CPU work so we don't
          // block the main thread for a long unbroken run when many scenarios
          // need healing at once.
          await new Promise<void>(r => setTimeout(r, 0));
          const results = buildFullResults(snapshot, s);
          try {
            await scenariosService.updateScenario(s.id, { results });
            dispatch({ type: 'UPDATE_SCENARIO', payload: { ...s, results } });
          } catch (err) {
            console.warn('[AppData] Self-heal failed for scenario', s.id, err);
          }
        };
        // Fire-and-forget but process batches sequentially (previous code started
        // ALL batches at once, making all buildFullResults() run synchronously).
        void (async () => {
          for (let i = 0; i < toHeal.length; i += CONCURRENCY) {
            await Promise.allSettled(toHeal.slice(i, i + CONCURRENCY).map(heal));
          }
        })();
      }
    } catch (err) {
      console.error('[AppData] loadScenariosForSnapshot failed:', err);
      // If no cache either, clear state gracefully
      if (!cache) {
        dispatch({ type: 'SET_SCENARIOS', payload: [] });
      }
    }
  };

  const createScenario = async (data: CreateScenarioDTO): Promise<Scenario> => {
    const scenario = await scenariosService.createScenario(data);

    // Compute full results (including exportModel) and persist to Supabase so
    // Compare/PDF can use DB-only data without recalculation.
    const snapshot = state.snapshots.find(s => s.id === data.snapshotId);
    let scenarioWithResults = scenario;
    if (snapshot) {
      const results = buildFullResults(snapshot, scenario);
      scenarioWithResults = { ...scenario, results };
      try {
        await scenariosService.updateScenario(scenario.id, { results });
      } catch (err) {
        console.error('[AppData] Failed to persist scenario results:', err);
        // Non-fatal: scenario is created; results will be recomputed on demand
      }
    }

    dispatch({ type: 'ADD_SCENARIO', payload: scenarioWithResults });
    const current = readScenariosCache(data.snapshotId) ?? [];
    writeScenariosCache(data.snapshotId, [scenarioWithResults, ...current]);
    return scenarioWithResults;
  };

  const updateScenario = async (id: string, patch: UpdateScenarioDTO): Promise<void> => {
    const updated = await scenariosService.updateScenario(id, patch);
    dispatch({ type: 'UPDATE_SCENARIO', payload: updated });
    // Update cache
    const current = readScenariosCache(updated.snapshotId);
    if (current) {
      writeScenariosCache(updated.snapshotId, current.map(s => s.id === id ? updated : s));
    }
  };

  const deleteScenario = async (id: string): Promise<void> => {
    // Capture snapshotId before deleting from state
    const scenario = state.scenarios.find(s => s.id === id);
    await scenariosService.deleteScenario(id);
    dispatch({ type: 'DELETE_SCENARIO', payload: id });
    // Update cache
    if (scenario) {
      const current = readScenariosCache(scenario.snapshotId);
      if (current) {
        writeScenariosCache(scenario.snapshotId, current.filter(s => s.id !== id));
      }
    }
  };

  const getScenario = (id: string): Scenario | undefined =>
    state.scenarios.find(s => s.id === id);

  const getScenariosForSnapshot = (snapshotId: string): Scenario[] =>
    state.scenarios.filter(s => s.snapshotId === snapshotId);

  return (
    <AppDataContext.Provider
      value={{
        ...state,
        loadSnapshots,
        createSnapshot,
        updateSnapshot,
        deleteSnapshot,
        setActiveSnapshot,
        getSnapshot,
        loadScenariosForSnapshot,
        createScenario,
        updateScenario,
        deleteScenario,
        getScenario,
        getScenariosForSnapshot,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
