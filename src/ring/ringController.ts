import { createRng, Difficulty, MoveKind, Puzzle, PuzzleConfig, PuzzleKind, PuzzleSession, Rng, SnoozePolicy, StepResult } from '@/puzzle/puzzleKit';

export interface AlarmInfo {
  label: string;
  puzzle: PuzzleConfig;
  /** With several puzzle kinds: the one this ring uses for every round (its turn in the rotation). */
  kind?: PuzzleKind;
  snoozeLimit: number;
  snoozeMinutes: number;
  /** "Gentle wake": no big Volt blob, Volt digits on black. */
  gentle: boolean;
  /** false = a plain Stop button instead of a puzzle. */
  requirePuzzle: boolean;
  /** Full ringing volume, 0–1. */
  volume: number;
  vibrate: boolean;
}

export type Phase = 'ringing' | 'puzzle' | 'solved' | 'snoozed';

/** Anything that can make the alarm noise (and buzz). Real impl: expo-audio + Vibration; tests: a fake. */
export interface SoundPort {
  play(): void;
  stop(): void;
  setVolume(v: number): void;
  vibrate(on: boolean): void;
}

/** While solving, as a fraction of the alarm's volume (Affirmations: silent). */
export const SOLVING_VOLUME = 0.4;
export const IDLE_RESTORE_MS = 30_000;

/** Immutable view of the controller for React. A new object after every change. */
export interface RingSnapshot {
  phase: Phase;
  kind: PuzzleKind;
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  puzzle: Puzzle;
  tapped: readonly number[];
  shakes: number;
  idleFraction: number;
  snooze: { canSnooze: boolean; remaining: number; minutes: number; buttonLabel: string };
}

/**
 * Ringing → puzzle → solved (or snoozed). Owns the idle rule:
 * full volume + vibration while ringing; 40% volume, no vibration while actively solving;
 * back to full after 30s without input.
 */
export class RingController {
  private phase: Phase = 'ringing';
  private session: PuzzleSession;
  private readonly snooze: SnoozePolicy;
  /** Length of the next snooze: the alarm's own until the person picks another while it rings. */
  private snoozeMinutes: number;
  private idleFraction = 0;
  private lastInteraction: number;
  private snapshot!: RingSnapshot;
  private buzzing = false;
  private readonly listeners = new Set<() => void>();
  private readonly rng: Rng;
  private readonly now: () => number;

  constructor(
    readonly alarm: AlarmInfo,
    private readonly sound: SoundPort,
    opts: { rng?: Rng; now?: () => number } = {},
  ) {
    this.rng = opts.rng ?? createRng();
    this.now = opts.now ?? Date.now;
    this.session = new PuzzleSession(alarm.puzzle, { rng: this.rng, kind: alarm.kind });
    this.snooze = new SnoozePolicy(alarm.snoozeLimit, alarm.snoozeMinutes);
    this.snoozeMinutes = alarm.snoozeMinutes;
    this.lastInteraction = this.now();
    this.refresh();
  }

  // MARK: Store (useSyncExternalStore)

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  private refresh() {
    const s = this.session;
    this.snapshot = {
      phase: this.phase,
      kind: s.kind,
      difficulty: s.difficulty,
      round: s.round,
      totalRounds: s.totalRounds,
      puzzle: s.puzzle,
      tapped: [...s.tapped],
      shakes: s.shakes,
      idleFraction: this.idleFraction,
      snooze: {
        canSnooze: this.snooze.canSnooze,
        remaining: this.snooze.remaining,
        minutes: this.snoozeMinutes,
        buttonLabel: `Snooze · ${this.snoozeMinutes} min (${this.snooze.remaining} left)`,
      },
    };
    this.listeners.forEach((l) => l());
  }

  // MARK: Lifecycle

  start() {
    this.sound.setVolume(this.alarm.volume);
    this.sound.play();
    this.buzz(true);
  }

  dispose() {
    this.silence();
  }

  /** Visual-only puzzles drop out (math if none are left) when a screen reader is running. */
  setScreenReader(on: boolean) {
    if (on) this.replaceSession({ screenReader: true });
  }

  /** No accelerometer or barometer: shake, squats and jumps drop out (math if nothing else is left). */
  setMotionAvailable(available: boolean) {
    if (!available) this.replaceSession({ noMotion: true });
  }

  /** No step counter (or Motion & Fitness turned off): steps drop out. */
  setStepsAvailable(available: boolean) {
    if (!available) this.replaceSession({ noSteps: true });
  }

  /** Limits found so far; each new one keeps the earlier ones. */
  private limits: { screenReader?: boolean; noMotion?: boolean; noSteps?: boolean } = {};

  private replaceSession(opts: { screenReader?: boolean; noMotion?: boolean; noSteps?: boolean }) {
    if (this.phase === 'solved') return;
    this.limits = { ...this.limits, ...opts };
    const next = new PuzzleSession(this.alarm.puzzle, { ...this.limits, rng: this.rng, kind: this.alarm.kind });
    if (next.kinds.join() === this.session.kinds.join()) return;
    this.session = next;
    this.refresh();
  }

  beginPuzzle() {
    if (!this.alarm.requirePuzzle) return this.stopNow();
    this.phase = 'puzzle';
    this.buzz(false);
    this.registerInteraction();
    this.refresh();
  }

  /** Only for alarms that don't require a puzzle. */
  stopNow() {
    if (this.alarm.requirePuzzle || this.phase !== 'ringing') return;
    this.silence();
    this.phase = 'solved';
    this.refresh();
  }

  /** Snooze for `minutes` (whole minutes, at least 1), or the alarm's own length. */
  snoozeNow(minutes?: number) {
    if (!this.snooze.canSnooze) return;
    if (minutes != null && Number.isFinite(minutes) && minutes >= 1) this.snoozeMinutes = Math.round(minutes);
    this.snooze.snooze();
    this.silence();
    this.phase = 'snoozed';
    this.refresh();
  }

  private silence() {
    this.sound.stop();
    this.buzz(false);
  }

  private buzz(on: boolean) {
    const next = on && this.alarm.vibrate;
    if (next === this.buzzing) return;
    this.buzzing = next;
    this.sound.vibrate(next);
  }

  // MARK: Idle rule

  registerInteraction() {
    this.lastInteraction = this.now();
    const changed = this.idleFraction !== 0;
    this.idleFraction = 0;
    if (this.phase === 'puzzle') {
      // Affirmations are typed in quiet; the idle rule still brings the alarm back if they stop.
      this.sound.setVolume(this.session.puzzle.kind === 'phrase' ? 0 : this.alarm.volume * SOLVING_VOLUME);
      this.buzz(false);
    }
    if (changed) this.refresh();
  }

  tickIdle() {
    if (this.phase !== 'puzzle') return;
    const f = Math.min(1, (this.now() - this.lastInteraction) / IDLE_RESTORE_MS);
    if (f === this.idleFraction) return;
    this.idleFraction = f;
    if (f >= 1) {
      this.sound.setVolume(this.alarm.volume);
      this.buzz(true);
    }
    this.refresh();
  }

  // MARK: Puzzle input — each returns the result so the UI can give feedback immediately

  submitNumber = (n: number) => this.record(this.session.submitNumber(n));
  submitText = (t: string) => this.record(this.session.submitText(t));
  tap = (tile: number) => this.record(this.session.tap(tile));
  shake = () => this.record(this.session.shake());
  /** One squat (or shake) detected. */
  rep = (kind: MoveKind) => this.record(this.session.rep(kind));
  /** Steps walked since the movement started. */
  setReps = (kind: MoveKind, total: number) => this.record(this.session.setReps(kind, total));

  private record(result: StepResult): StepResult {
    this.registerInteraction();
    if (result === 'solved') {
      this.silence();
      this.phase = 'solved';
    }
    this.refresh();
    return result;
  }
}
