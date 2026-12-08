import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { affirmSettings, makeConfig, nextKind, normalizeKinds, normalizeLevels, normalizeMoves, PuzzleConfig, PuzzleKind, PUZZLE_KINDS } from '@/puzzle/puzzleKit';
import { isToneId, ToneId } from './tones';

/** 0 = Sunday … 6 = Saturday. Empty = one-time alarm. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Alarm {
  id: string;
  hour: number; // 0–23
  minute: number; // 0–59
  label: string;
  repeat: Weekday[];
  /** One-time alarms only: ring on this local day ("YYYY-MM-DD"). Unset = the next time the clock hits hour:minute. */
  date?: string;
  enabled: boolean;
  puzzle: PuzzleConfig;
  snoozeLimit: number;
  snoozeMinutes: number;
  gentle: boolean;
  /** false = a plain Stop button, no puzzle. */
  requirePuzzle: boolean;
  tone: ToneId;
  /** In-app ringing volume, 0–1 of the device volume. */
  volume: number;
  vibrate: boolean;
}

const KEY = 'alarms.v1';

/**
 * Hard cap on saved alarms. Every ring is a burst of notifications and iOS keeps only 64 pending,
 * so more alarms means fewer days planned ahead. 10 keeps each one reliable.
 */
export const MAX_ALARMS = 10;

/** Quick snooze lengths, in minutes. Any whole length in the range below can be set as a custom one. */
export const SNOOZE_PRESETS = [3, 5, 10, 15] as const;
export const isPresetSnooze = (m: number) => (SNOOZE_PRESETS as readonly number[]).includes(m);
/** Lengths to offer when snoozing a ringing alarm: the presets plus the alarm's own, in order. */
export const snoozeChoices = (own: number) => [...new Set([...SNOOZE_PRESETS, own])].sort((a, b) => a - b);

/** Snooze length range for a custom length, in whole minutes. */
export const SNOOZE_MIN_MINUTES = 1;
export const SNOOZE_MAX_MINUTES = 30;
export const DEFAULT_SNOOZE_MINUTES = 10;

/** Whole minutes within the allowed range (saved data may hold anything). */
const clampSnooze = (m: number) => Math.min(SNOOZE_MAX_MINUTES, Math.max(SNOOZE_MIN_MINUTES, Math.round(m)));

export const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const newAlarm = (hour = 7, minute = 0): Alarm => ({
  id: makeId(),
  hour,
  minute,
  label: '',
  repeat: [1, 2, 3, 4, 5],
  enabled: true,
  puzzle: makeConfig('math', 'medium', 1),
  snoozeLimit: 3,
  snoozeMinutes: DEFAULT_SNOOZE_MINUTES,
  gentle: false,
  requirePuzzle: true,
  tone: 'classic',
  volume: 1,
  vibrate: true,
});

/** Fills fields added after v1 so older saved alarms keep working. */
function migrate(raw: Partial<Alarm>): Alarm {
  const base = newAlarm();
  const a = { ...base, ...raw } as Alarm;
  if (!isToneId(a.tone)) a.tone = base.tone;
  // v1 stored one `kind`; now `kinds` (one or more, taking turns one per ring).
  const saved = (raw.puzzle ?? {}) as Partial<PuzzleConfig> & { kind?: unknown };
  a.puzzle = {
    difficulty: saved.difficulty ?? base.puzzle.difficulty,
    // Rounds are no longer a setting: every puzzle is one go.
    rounds: 1,
    kinds: normalizeKinds(saved.kinds ?? (saved.kind ? [saved.kind] : base.puzzle.kinds)),
    moves: normalizeMoves(saved.moves),
    levels: normalizeLevels(saved.levels),
    affirm: saved.affirm ? affirmSettings(saved.affirm) : undefined,
  };
  if (typeof a.volume !== 'number' || !(a.volume > 0)) a.volume = base.volume;
  a.snoozeMinutes = typeof a.snoozeMinutes === 'number' && Number.isFinite(a.snoozeMinutes) ? clampSnooze(a.snoozeMinutes) : DEFAULT_SNOOZE_MINUTES;
  return a;
}

/** "YYYY-MM-DD" for a local date. */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Local midnight for a "YYYY-MM-DD" key. */
export const fromDayKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Next `count` ring times strictly after `from`, ignoring `enabled`. */
export function occurrences(a: Pick<Alarm, 'hour' | 'minute' | 'repeat' | 'date'>, from: Date, count = 1): Date[] {
  if (a.repeat.length === 0 && a.date) {
    const d = fromDayKey(a.date);
    d.setHours(a.hour, a.minute, 0, 0);
    return d > from ? [d] : [];
  }
  const out: Date[] = [];
  for (let add = 0; add <= 7 * count + 1 && out.length < count; add++) {
    const d = new Date(from);
    d.setDate(d.getDate() + add);
    d.setHours(a.hour, a.minute, 0, 0);
    if (d <= from) continue;
    if (a.repeat.length === 0) return [d];
    if (a.repeat.includes(d.getDay() as Weekday)) out.push(d);
  }
  return out;
}

/** Next time this alarm rings after `from`, or null if disabled / in the past. */
export function nextFire(a: Alarm, from = new Date()): Date | null {
  if (!a.enabled) return null;
  return occurrences(a, from, 1)[0] ?? null;
}

/** Does this alarm ring on the given local day? (Calendar dots + agenda.) */
export function ringsOn(a: Alarm, day: Date): boolean {
  if (!a.enabled) return false;
  if (a.repeat.length > 0) return a.repeat.includes(day.getDay() as Weekday);
  if (a.date) return a.date === dayKey(day);
  const next = nextFire(a);
  return !!next && dayKey(next) === dayKey(day);
}

// MARK: Store

let alarms: Alarm[] = load();
const listeners = new Set<() => void>();

function load(): Alarm[] {
  try {
    const raw = Storage.getItemSync(KEY);
    return raw ? (JSON.parse(raw) as Partial<Alarm>[]).map(migrate) : [];
  } catch {
    return [];
  }
}

const sortKey = (a: Alarm) => a.hour * 60 + a.minute;

function commit(next: Alarm[]) {
  alarms = [...next].sort((x, y) => sortKey(x) - sortKey(y));
  try {
    Storage.setItemSync(KEY, JSON.stringify(alarms));
  } catch {
    // Storage unavailable (e.g. web private mode) — keep in memory.
  }
  listeners.forEach((l) => l());
}

export const alarmStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  getAll: () => alarms,
  get: (id: string) => alarms.find((a) => a.id === id),
  canAdd: () => alarms.length < MAX_ALARMS,
  /** Returns false (and saves nothing) when adding a new alarm would pass MAX_ALARMS. */
  upsert(a: Alarm): boolean {
    const others = alarms.filter((x) => x.id !== a.id);
    if (others.length === alarms.length && !alarmStore.canAdd()) return false;
    commit([...others, a]);
    return true;
  },
  remove(id: string): Alarm | undefined {
    const removed = alarms.find((a) => a.id === id);
    commit(alarms.filter((a) => a.id !== id));
    return removed; // keep for Undo
  },
  duplicate(id: string): Alarm | undefined {
    const a = alarms.find((x) => x.id === id);
    if (!a || !alarmStore.canAdd()) return undefined;
    const copy = { ...a, id: makeId(), puzzle: { ...a.puzzle, kinds: [...a.puzzle.kinds] }, repeat: [...a.repeat] };
    commit([...alarms, copy]);
    return copy;
  },
  setEnabled(id: string, enabled: boolean) {
    const a = alarms.find((x) => x.id === id);
    if (!a) return;
    // Re-enabling a dated one-time alarm whose day has passed: fall back to "next time".
    const stale = enabled && a.repeat.length === 0 && a.date && occurrences(a, new Date()).length === 0;
    commit([...alarms.filter((x) => x.id !== id), { ...a, enabled, date: stale ? undefined : a.date }]);
  },
};

// MARK: Puzzle rotation
// An alarm with several puzzles uses one per ring, taking turns. Kept apart from the alarm itself
// so turning an alarm off never edits it (or marks an open editor as changed).

const ROTATION_KEY = 'puzzleRotation.v1';

function loadRotation(): Record<string, PuzzleKind> {
  try {
    const raw = JSON.parse(Storage.getItemSync(ROTATION_KEY) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, PuzzleKind] => PUZZLE_KINDS.includes(e[1] as PuzzleKind)));
  } catch {
    return {};
  }
}

let rotation = loadRotation();

export const puzzleRotation = {
  /** The puzzle this alarm uses the next time it goes off. */
  next: (a: Alarm): PuzzleKind => nextKind(a.puzzle.kinds, rotation[a.id]),
  /** Call when the alarm is turned off (solved), so the next ring moves on to the next puzzle. */
  record(id: string, kind: PuzzleKind) {
    rotation = { ...Object.fromEntries(Object.entries(rotation).filter(([k]) => alarms.some((a) => a.id === k))), [id]: kind };
    try {
      Storage.setItemSync(ROTATION_KEY, JSON.stringify(rotation));
    } catch {
      // Storage unavailable — rotation restarts next launch; harmless.
    }
    rotationListeners.forEach((l) => l());
  },
};

const rotationListeners = new Set<() => void>();
const subscribeRotation = (l: () => void) => {
  rotationListeners.add(l);
  return () => {
    rotationListeners.delete(l);
  };
};

/** The puzzle this alarm uses next; re-renders when an alarm is turned off and the turn moves on. */
export function useNextPuzzle(a: Alarm): PuzzleKind {
  const map = useSyncExternalStore(subscribeRotation, () => rotation);
  return nextKind(a.puzzle.kinds, map[a.id]);
}

export const useAlarms = () => useSyncExternalStore(alarmStore.subscribe, alarmStore.getAll);
