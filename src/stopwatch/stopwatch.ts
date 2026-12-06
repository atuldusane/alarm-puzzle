// Stopwatch state. Time-based (not tick-based), so it stays exact in the background and survives app restarts.
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

export interface StopwatchState {
  /** When the current run started (ms), or null while paused. */
  startedAt: number | null;
  /** Time banked from earlier runs (ms). */
  banked: number;
  /** Total elapsed at each lap press (ms), oldest first. */
  laps: number[];
}

export const MAX_LAPS = 99;
export const emptyStopwatch = (): StopwatchState => ({ startedAt: null, banked: 0, laps: [] });

export const elapsed = (s: StopwatchState, now: number) => s.banked + (s.startedAt == null ? 0 : now - s.startedAt);
export const isRunning = (s: StopwatchState) => s.startedAt != null;

export const start = (s: StopwatchState, now: number): StopwatchState => (isRunning(s) ? s : { ...s, startedAt: now });
export const pause = (s: StopwatchState, now: number): StopwatchState =>
  isRunning(s) ? { ...s, banked: elapsed(s, now), startedAt: null } : s;
export const lap = (s: StopwatchState, now: number): StopwatchState =>
  isRunning(s) && s.laps.length < MAX_LAPS ? { ...s, laps: [...s.laps, elapsed(s, now)] } : s;

/** Each lap's own duration, oldest first. */
export const splits = (laps: readonly number[]) => laps.map((t, i) => t - (i ? laps[i - 1] : 0));

/** "00:07.25", "12:34.56", "1:02:03.04". */
export function formatElapsed(ms: number) {
  const cs = Math.floor(ms / 10) % 100;
  const sec = Math.floor(ms / 1000) % 60;
  const min = Math.floor(ms / 60_000) % 60;
  const hr = Math.floor(ms / 3_600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${hr ? `${hr}:` : ''}${p(min)}:${p(sec)}.${p(cs)}`;
}

// MARK: Store

const KEY = 'stopwatch.v1';
const listeners = new Set<() => void>();
let state: StopwatchState = load();

function load(): StopwatchState {
  try {
    const raw = Storage.getItemSync(KEY);
    return raw ? { ...emptyStopwatch(), ...(JSON.parse(raw) as StopwatchState) } : emptyStopwatch();
  } catch {
    return emptyStopwatch();
  }
}

function commit(next: StopwatchState) {
  if (next === state) return;
  state = next;
  try {
    Storage.setItemSync(KEY, JSON.stringify(state));
  } catch {
    // keep in memory
  }
  listeners.forEach((l) => l());
}

export const stopwatch = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  get: () => state,
  start: () => commit(start(state, Date.now())),
  pause: () => commit(pause(state, Date.now())),
  lap: () => commit(lap(state, Date.now())),
  reset: () => commit(emptyStopwatch()),
};

export const useStopwatch = () => useSyncExternalStore(stopwatch.subscribe, stopwatch.get);
