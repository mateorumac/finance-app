import type { User, Snapshot, Scenario, AppData, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';
import type { DataService } from './types';
import { STORAGE_KEY, STORAGE_VERSION, DEFAULT_PREFERENCES } from '../constants';
import { TEMPLATE_KEY_DEFAULT_NAMES } from '../utils/scenarios';

const generateId = (): string => crypto.randomUUID();

const getStoredData = (): AppData => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return {
      version: STORAGE_VERSION,
      user: null,
      snapshots: [],
      scenarios: [],
      activeSnapshotId: null,
    };
  }
  return JSON.parse(stored) as AppData;
};

const saveData = (data: AppData): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

export const localDataService: DataService = {
  // Auth - mocked, always succeeds
  async login(email: string, _password: string): Promise<User> {
    const data = getStoredData();

    // If user exists, return them
    if (data.user && data.user.email === email) {
      return data.user;
    }

    // Create new user
    const user: User = {
      id: generateId(),
      email,
      name: email.split('@')[0],
      createdAt: new Date().toISOString(),
      preferences: DEFAULT_PREFERENCES,
    };

    data.user = user;
    saveData(data);
    return user;
  },

  async signup(email: string, _password: string, name: string): Promise<User> {
    const data = getStoredData();

    const user: User = {
      id: generateId(),
      email,
      name,
      createdAt: new Date().toISOString(),
      preferences: DEFAULT_PREFERENCES,
    };

    data.user = user;
    saveData(data);
    return user;
  },

  async logout(): Promise<void> {
    const data = getStoredData();
    data.user = null;
    saveData(data);
  },

  async getCurrentUser(): Promise<User | null> {
    const data = getStoredData();
    return data.user;
  },

  // Snapshots
  async getSnapshots(): Promise<Snapshot[]> {
    const data = getStoredData();
    return data.snapshots.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getSnapshot(id: string): Promise<Snapshot | null> {
    const data = getStoredData();
    return data.snapshots.find(s => s.id === id) || null;
  },

  async createSnapshot(dto: CreateSnapshotDTO): Promise<Snapshot> {
    const data = getStoredData();
    const now = new Date().toISOString();

    const snapshot: Snapshot = {
      ...dto,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };

    data.snapshots.push(snapshot);
    data.activeSnapshotId = snapshot.id;
    saveData(data);
    return snapshot;
  },

  async updateSnapshot(id: string, dto: UpdateSnapshotDTO): Promise<Snapshot> {
    const data = getStoredData();
    const index = data.snapshots.findIndex(s => s.id === id);

    if (index === -1) {
      throw new Error('Snapshot not found');
    }

    const updated: Snapshot = {
      ...data.snapshots[index],
      ...dto,
      updatedAt: new Date().toISOString(),
    };

    data.snapshots[index] = updated;
    saveData(data);
    return updated;
  },

  async deleteSnapshot(id: string): Promise<void> {
    const data = getStoredData();
    data.snapshots = data.snapshots.filter(s => s.id !== id);
    // Also delete associated scenarios
    data.scenarios = data.scenarios.filter(s => s.snapshotId !== id);
    if (data.activeSnapshotId === id) {
      data.activeSnapshotId = data.snapshots[0]?.id || null;
    }
    saveData(data);
  },

  // Scenarios
  async getScenarios(snapshotId?: string): Promise<Scenario[]> {
    const data = getStoredData();
    let scenarios = data.scenarios;

    if (snapshotId) {
      scenarios = scenarios.filter(s => s.snapshotId === snapshotId);
    }

    return scenarios.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getScenario(id: string): Promise<Scenario | null> {
    const data = getStoredData();
    return data.scenarios.find(s => s.id === id) || null;
  },

  async createScenario(dto: CreateScenarioDTO): Promise<Scenario> {
    const data = getStoredData();

    const scenario: Scenario = {
      ...dto,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      name: dto.name_override ?? TEMPLATE_KEY_DEFAULT_NAMES[dto.template_key] ?? dto.template_key,
    };

    data.scenarios.push(scenario);
    saveData(data);
    return scenario;
  },

  async deleteScenario(id: string): Promise<void> {
    const data = getStoredData();
    data.scenarios = data.scenarios.filter(s => s.id !== id);
    saveData(data);
  },
};

// Export for direct storage access (used by context for hydration)
export const storage = {
  getData: getStoredData,
  saveData,
};
