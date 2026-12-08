import Storage from 'expo-sqlite/kv-store';
import { Barometer } from 'expo-sensors';
import { useSyncExternalStore } from 'react';
import { DEFAULT_SQUAT_DEPTH_M, SQUAT_DEPTH_RANGE } from './puzzleKit';

// The person's calibrated squat height: how far the phone has to drop to count a squat (metres).
// One per phone, used by every alarm. Persisted like alarms.

const KEY = 'squatDepth.v1';

let depth: number | null = load();
const listeners = new Set<() => void>();

function load(): number | null {
  try {
    const raw = Storage.getItemSync(KEY);
    const n = raw == null ? NaN : Number(raw);
    return Number.isFinite(n) && n >= SQUAT_DEPTH_RANGE.min && n <= SQUAT_DEPTH_RANGE.max ? n : null;
  } catch {
    return null;
  }
}

function commit(next: number | null) {
  depth = next;
  try {
    if (next == null) Storage.removeItemSync(KEY);
    else Storage.setItemSync(KEY, String(next));
  } catch {
    // Storage unavailable: keep in memory.
  }
  listeners.forEach((l) => l());
}

export const squatProfile = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** Calibrated squat height, or null when not calibrated. */
  get: () => depth,
  set: (m: number) => commit(m),
  clear: () => commit(null),
  /** The height a squat must reach: calibrated, or the default. */
  target: () => depth ?? DEFAULT_SQUAT_DEPTH_M,
};

export const useSquatProfile = () => useSyncExternalStore(squatProfile.subscribe, squatProfile.get);

/** Streams the phone's height change from the barometer (metres, about once a second). Returns the stop function. */
export function watchHeight(onSample: (altitudeM: number, atMs: number) => void) {
  const sub = Barometer.addListener(({ relativeAltitude }) => {
    if (typeof relativeAltitude === 'number') onSample(relativeAltitude, Date.now());
  });
  return () => sub.remove();
}
