import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { cityById } from './cities';

// The cities on the World clock tab, in the order they were added. Persisted like alarms.

const KEY = 'worldClock.v1';
const DEFAULTS = ['london', 'new-york', 'tokyo'];

let ids: string[] = load();
const listeners = new Set<() => void>();

function load(): string[] {
  try {
    const raw = Storage.getItemSync(KEY);
    if (raw === null) return DEFAULTS;
    return (JSON.parse(raw) as string[]).filter((id) => cityById(id));
  } catch {
    return DEFAULTS;
  }
}

function commit(next: string[]) {
  ids = next;
  try {
    Storage.setItemSync(KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable (e.g. web private mode): keep in memory.
  }
  listeners.forEach((l) => l());
}

export const worldClockStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  getAll: () => ids,
  add(id: string) {
    if (!ids.includes(id) && cityById(id)) commit([...ids, id]);
  },
  remove(id: string) {
    commit(ids.filter((x) => x !== id));
  },
};

export const useWorldClocks = () => useSyncExternalStore(worldClockStore.subscribe, worldClockStore.getAll);
