import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Snapshot, Scenario, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';
import { change, type StoredData, type StoredScenario } from '../services';
import { buildFullResults } from '../utils/resultBuilder';
import { defaultScenarioName } from '../utils/scenarios';
import { useStore } from './useStore';

interface AppDataContextValue {
  /** Newest first. */
  snapshots: Snapshot[];
  /** Scenarios of all snapshots, newest first. */
  scenarios: Scenario[];
  activeSnapshotId: string | null;

  // Snapshot operations
  createSnapshot: (data: CreateSnapshotDTO) => Promise<Snapshot>;
  updateSnapshot: (id: string, data: UpdateSnapshotDTO) => Promise<void>;
  deleteSnapshot: (id: string) => Promise<void>;
  setActiveSnapshot: (id: string) => Promise<void>;
  getSnapshot: (id: string) => Snapshot | undefined;

  // Scenario operations
  createScenario: (data: CreateScenarioDTO) => Promise<Scenario>;
  renameScenario: (id: string, name: string) => Promise<void>;
  updateScenarioAdjustments: (id: string, patch: Partial<Scenario['adjustments']>) => Promise<void>;
  deleteScenario: (id: string) => Promise<void>;
  getScenario: (id: string) => Scenario | undefined;
  getScenariosForSnapshot: (snapshotId: string) => Scenario[];
}

/** Adds what is derived rather than stored: the display name and the results. */
function toScenario(stored: StoredScenario, snapshot: Snapshot): Scenario {
  const scenario = { ...stored, name: stored.name_override ?? defaultScenarioName(stored) };
  return { ...scenario, results: buildFullResults(snapshot, scenario) };
}

function requireSnapshot(data: StoredData, id: string): Snapshot {
  const snapshot = data.snapshots.find(s => s.id === id);
  // Possible when it was deleted in another tab.
  if (!snapshot) throw new Error('Snapshot no longer exists');
  return snapshot;
}

// ─── Operations: each one is applied to the latest stored data ───────────────

async function createSnapshot(dto: CreateSnapshotDTO): Promise<Snapshot> {
  const now = new Date().toISOString();
  const snapshot: Snapshot = { ...dto, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  await change(data => ({
    ...data,
    snapshots: [snapshot, ...data.snapshots],
    activeSnapshotId: snapshot.id,
  }));
  return snapshot;
}

function updateSnapshot(id: string, patch: UpdateSnapshotDTO): Promise<void> {
  return change(data => {
    const updated = { ...requireSnapshot(data, id), ...patch, updatedAt: new Date().toISOString() };
    return { ...data, snapshots: data.snapshots.map(s => (s.id === id ? updated : s)) };
  });
}

function deleteSnapshot(id: string): Promise<void> {
  return change(data => ({
    ...data,
    snapshots: data.snapshots.filter(s => s.id !== id),
    scenarios: data.scenarios.filter(s => s.snapshotId !== id),
  }));
}

function setActiveSnapshot(id: string): Promise<void> {
  return change(data => ({ ...data, activeSnapshotId: requireSnapshot(data, id).id }));
}

async function createScenario(dto: CreateScenarioDTO): Promise<Scenario> {
  const now = new Date().toISOString();
  const stored: StoredScenario = { ...dto, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  let created: Scenario | undefined;
  await change(data => {
    created = toScenario(stored, requireSnapshot(data, dto.snapshotId));
    return { ...data, scenarios: [stored, ...data.scenarios] };
  });
  return created!;
}

function patchScenario(id: string, patch: (s: StoredScenario) => Partial<StoredScenario>): Promise<void> {
  return change(data => {
    if (!data.scenarios.some(s => s.id === id)) throw new Error('Scenario no longer exists');
    return {
      ...data,
      scenarios: data.scenarios.map(s =>
        s.id === id ? { ...s, ...patch(s), updatedAt: new Date().toISOString() } : s
      ),
    };
  });
}

const renameScenario = (id: string, name: string) => patchScenario(id, () => ({ name_override: name }));

const updateScenarioAdjustments = (id: string, patch: Partial<Scenario['adjustments']>) =>
  patchScenario(id, s => ({ adjustments: { ...s.adjustments, ...patch } }));

function deleteScenario(id: string): Promise<void> {
  return change(data => ({ ...data, scenarios: data.scenarios.filter(s => s.id !== id) }));
}

// ─── Context ─────────────────────────────────────────────────────────────────

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const { snapshots, scenarios: storedScenarios, activeSnapshotId } = data;

  const scenarios = useMemo(() => {
    const byId = new Map(snapshots.map(s => [s.id, s]));
    return storedScenarios.flatMap(stored => {
      const snapshot = byId.get(stored.snapshotId);
      return snapshot ? [toScenario(stored, snapshot)] : [];
    });
  }, [snapshots, storedScenarios]);

  const value = useMemo<AppDataContextValue>(() => ({
    snapshots,
    scenarios,
    activeSnapshotId,
    createSnapshot,
    updateSnapshot,
    deleteSnapshot,
    setActiveSnapshot,
    getSnapshot: id => snapshots.find(s => s.id === id),
    createScenario,
    renameScenario,
    updateScenarioAdjustments,
    deleteScenario,
    getScenario: id => scenarios.find(s => s.id === id),
    getScenariosForSnapshot: snapshotId => scenarios.filter(s => s.snapshotId === snapshotId),
  }), [snapshots, scenarios, activeSnapshotId]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
