import { useSyncExternalStore } from 'react';
import { getState, subscribe, type StoreState } from '../services';

/** Subscribes a component to the stored data, including changes from other tabs. */
export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getState);
}
