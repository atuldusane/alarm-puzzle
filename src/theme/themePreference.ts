import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

// The person's theme choice, persisted like alarms.
//   auto:   follow the iPhone, and stay dark from 9 PM to 7 AM (night comfort)
//   system: follow the iPhone only
//   light / dark: always that

export type ThemePreference = 'auto' | 'system' | 'light' | 'dark';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['auto', 'system', 'light', 'dark'];

const KEY = 'theme.v1';

let pref: ThemePreference = load();
const listeners = new Set<() => void>();

function load(): ThemePreference {
  try {
    const raw = Storage.getItemSync(KEY);
    return raw && (THEME_PREFERENCES as readonly string[]).includes(raw) ? (raw as ThemePreference) : 'auto';
  } catch {
    return 'auto';
  }
}

export const themePreference = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  get: () => pref,
  set(next: ThemePreference) {
    if (next === pref) return;
    pref = next;
    try {
      Storage.setItemSync(KEY, next);
    } catch {
      // Storage unavailable (e.g. web private mode): keep in memory.
    }
    listeners.forEach((l) => l());
  },
};

export const useThemePreference = () => useSyncExternalStore(themePreference.subscribe, themePreference.get);
