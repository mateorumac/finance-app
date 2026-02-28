export { localDataService, storage } from './localDataService';
export type { DataService } from './types';
export { snapshotsService } from './snapshotsService';
export type { FetchedSnapshot } from './snapshotsService';

// Scenarios still use the localStorage implementation until migrated to Supabase
export { localDataService as dataService } from './localDataService';
