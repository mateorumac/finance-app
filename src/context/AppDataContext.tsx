import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { Snapshot, Scenario, AppState, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';
import { dataService } from '../services';
import { useAuth } from './AuthContext';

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
    case 'DELETE_SNAPSHOT':
      return {
        ...state,
        snapshots: state.snapshots.filter(s => s.id !== action.payload),
        scenarios: state.scenarios.filter(s => s.snapshotId !== action.payload),
        activeSnapshotId:
          state.activeSnapshotId === action.payload
            ? state.snapshots.filter(s => s.id !== action.payload)[0]?.id || null
            : state.activeSnapshotId,
      };
    case 'SET_ACTIVE_SNAPSHOT':
      return { ...state, activeSnapshotId: action.payload };
    case 'SET_SCENARIOS':
      return { ...state, scenarios: action.payload };
    case 'ADD_SCENARIO':
      return {
        ...state,
        scenarios: [action.payload, ...state.scenarios],
      };
    case 'DELETE_SCENARIO':
      return {
        ...state,
        scenarios: state.scenarios.filter(s => s.id !== action.payload),
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { isAuthenticated } = useAuth();

  // Load data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadSnapshots();
      loadScenarios();
    } else {
      dispatch({ type: 'RESET' });
    }
  }, [isAuthenticated]);

  const loadSnapshots = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const snapshots = await dataService.getSnapshots();
      dispatch({ type: 'SET_SNAPSHOTS', payload: snapshots });
      if (snapshots.length > 0 && !state.activeSnapshotId) {
        dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: snapshots[0].id });
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load snapshots' });
    }
  };

  const createSnapshot = async (data: CreateSnapshotDTO): Promise<Snapshot> => {
    const snapshot = await dataService.createSnapshot(data);
    dispatch({ type: 'ADD_SNAPSHOT', payload: snapshot });
    return snapshot;
  };

  const updateSnapshot = async (id: string, data: UpdateSnapshotDTO): Promise<Snapshot> => {
    const snapshot = await dataService.updateSnapshot(id, data);
    dispatch({ type: 'UPDATE_SNAPSHOT', payload: snapshot });
    return snapshot;
  };

  const deleteSnapshot = async (id: string): Promise<void> => {
    await dataService.deleteSnapshot(id);
    dispatch({ type: 'DELETE_SNAPSHOT', payload: id });
  };

  const setActiveSnapshot = (id: string | null) => {
    dispatch({ type: 'SET_ACTIVE_SNAPSHOT', payload: id });
  };

  const getSnapshot = (id: string): Snapshot | undefined => {
    return state.snapshots.find(s => s.id === id);
  };

  const loadScenarios = async (snapshotId?: string) => {
    try {
      const scenarios = await dataService.getScenarios(snapshotId);
      dispatch({ type: 'SET_SCENARIOS', payload: scenarios });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load scenarios' });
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

  const getScenario = (id: string): Scenario | undefined => {
    return state.scenarios.find(s => s.id === id);
  };

  const getScenariosForSnapshot = (snapshotId: string): Scenario[] => {
    return state.scenarios.filter(s => s.snapshotId === snapshotId);
  };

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
