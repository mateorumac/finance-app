import type { User, Snapshot, Scenario, CreateSnapshotDTO, UpdateSnapshotDTO, CreateScenarioDTO } from '../types';

/**
 * DataService interface - implement with localStorage now,
 * swap to API calls later
 */
export interface DataService {
  // Auth
  login(email: string, password: string): Promise<User>;
  signup(email: string, password: string, name: string): Promise<User>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User | null>;

  // Snapshots
  getSnapshots(): Promise<Snapshot[]>;
  getSnapshot(id: string): Promise<Snapshot | null>;
  createSnapshot(data: CreateSnapshotDTO): Promise<Snapshot>;
  updateSnapshot(id: string, data: UpdateSnapshotDTO): Promise<Snapshot>;
  deleteSnapshot(id: string): Promise<void>;

  // Scenarios
  getScenarios(snapshotId?: string): Promise<Scenario[]>;
  getScenario(id: string): Promise<Scenario | null>;
  createScenario(data: CreateScenarioDTO): Promise<Scenario>;
  deleteScenario(id: string): Promise<void>;
}
