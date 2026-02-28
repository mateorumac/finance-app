import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { Snapshot, Scenario, AppState, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';
import { snapshotsService, dataService } from '../services';
import { useAuth } from './AuthContext';

// ─── localStorage cache (active snapshot + full list for offline/fast boot) ──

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
  loadScenarios: (snapshotId?: string) => Promise<void>;
  createScenario: (data: CreateScenarioDTO) => Promise<Scenario>;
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
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      loadSnapshots();
      loadScenarios();
    } else {
      clearCache();
      dispatch({ type: 'RESET' });
    }
  }, [isAuthenticated]);

  // ── Snapshots (Supabase) ────────────────────────────────────────────────────

  const loadSnapshots = async () => {
    // 1. Show cached data immediately for a fast first paint
    const cache = readCache();
    if (cache) {
      dispatch({ type: 'SET_SNAPSHOTS', payload: cache.snapshots });
      dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: cache.activeSnapshotId });
    } else {
      dispatch({ type: 'SET_LOADING', payload: true });
    }

    // 2. Fetch from Supabase and replace
    try {
      const fetched = await snapshotsService.fetchSnapshots();
      const snapshots = fetched.map(f => f.snapshot);
      // Prefer is_active flag; fall back to most-recent if none is flagged
      const activeSnapshotId =
        fetched.find(f => f.isActive)?.snapshot.id ?? snapshots[0]?.id ?? null;

      dispatch({ type: 'SET_SNAPSHOTS', payload: snapshots });
      dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: activeSnapshotId });
      writeCache(snapshots, activeSnapshotId);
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
    writeCache(remaining, nextActiveId);

    // If the deleted snapshot was active, promote the next one in the DB
    if (wasActive && nextActiveId) {
      snapshotsService.setActiveSnapshot(nextActiveId).catch(err => {
        console.error('[AppData] setActiveSnapshot after delete failed:', err);
      });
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
    }
  };

  const getSnapshot = (id: string): Snapshot | undefined =>
    state.snapshots.find(s => s.id === id);

  // ── Scenarios (localStorage — migrated to Supabase separately) ───────────

  const loadScenarios = async (snapshotId?: string) => {
    try {
      const scenarios = await dataService.getScenarios(snapshotId);
      dispatch({ type: 'SET_SCENARIOS', payload: scenarios });
    } catch (err) {
      console.error('[AppData] loadScenarios failed:', err);
    }
  };

  const createScenario = async (data: CreateScenarioDTO): Promise<Scenario> => {
    const scenario = await dataService.createScenario(data);
    dispatch({ type: 'ADD_SCENARIO', payload: scenario });
    return scenario;
  };

  const deleteScenario = async (id: string): Promise<void> => {
    await dataService.deleteScenario(id);
    dispatch({ type: 'DELETE_SCENARIO', payload: id });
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
        loadScenarios,
        createScenario,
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
