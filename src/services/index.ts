export { localDataService, storage } from './localDataService';
export type { DataService } from './types';

// Use localStorage implementation by default
// Swap to apiDataService when backend is ready
export { localDataService as dataService } from './localDataService';
