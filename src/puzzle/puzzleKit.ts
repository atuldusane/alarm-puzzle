// Pure puzzle logic for the alarm-dismiss flow. No React, fully unit-tested.
// Spec: design-system/alarm-clock/pages/ringing-puzzle.md

export type PuzzleKind = 'math' | 'sequence' | 'pattern' | 'phrase' | 'colors' | 'scramble' | MoveKind;
/** Movement: get up and move the phone instead of solving something. */
export type MoveKind = 'steps' | 'shake' | 'squats' | 'jumps';
export type Difficulty = 'easy' | 'medium' | 'hard';

export const MOVE_KINDS: MoveKind[] = ['steps', 'shake', 'squats', 'jumps'];
export const PUZZLE_KINDS: PuzzleKind[] = ['math', 'sequence', 'pattern', 'phrase', 'colors', 'scramble', ...MOVE_KINDS];
export const isMoveKind = (k: PuzzleKind): k is MoveKind => (MOVE_KINDS as readonly PuzzleKind[]).includes(k);
/** Can't be played without seeing the screen; screen-reader users get math instead. */
const VISUAL_ONLY: PuzzleKind[] = ['pattern', 'colors'];
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export const kindTitle: Record<PuzzleKind, string> = {
  math: 'Math',
  sequence: 'Sequence',
  pattern: 'Memory',
  phrase: 'Affirmations',
  colors: 'Colors',
  scramble: 'Unscramble',
  shake: 'Shake',
  steps: 'Steps',
  squats: 'Squats',
  jumps: 'Jumps',
};
/** Display name for an alarm's puzzle choice: the kind, or "Mix" when several take turns. */
export const kindsTitle = (kinds: readonly PuzzleKind[]) => (kinds.length === 1 ? kindTitle[kinds[0]] : 'Mix');
/** Screen-reader name, listing the kinds in a mix ("Mix of Math, Memory and Colors"). */
export function kindsSpoken(kinds: readonly PuzzleKind[]) {
  if (kinds.length === 1) return kindTitle[kinds[0]];
  const names = kinds.map((k) => kindTitle[k]);
  return `Mix of ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
export const difficultyTitle: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export const sequenceCount: Record<Difficulty, number> = { easy: 4, medium: 6, hard: 9 };
export const patternLitCount: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };
/** Colors: words to get through per round, and how many colour buttons to choose from. */
export const colorsCount: Record<Difficulty, number> = { easy: 3, medium: 5, hard: 7 };
export const colorsOptions: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 6 };
export const shakeTarget: Record<Difficulty, number> = { easy: 15, medium: 30, hard: 50 };

/** How many of each movement the person can ask for (editor stepper), and the default. */
export const MOVE_RANGE: Record<MoveKind, { min: number; max: number; step: number; fallback: number }> = {
  steps: { min: 10, max: 200, step: 10, fallback: 30 },
  shake: { min: 5, max: 100, step: 5, fallback: 30 },
  squats: { min: 5, max: 50, step: 1, fallback: 10 },
  jumps: { min: 5, max: 50, step: 1, fallback: 10 },
};
/** Custom movement counts saved on an alarm. Missing: the default (shake follows difficulty). */
export type MoveCounts = Partial<Record<MoveKind, number>>;
export const clampMove = (k: MoveKind, n: number) => {
  const r = MOVE_RANGE[k];
  return Math.min(r.max, Math.max(r.min, Math.round(n)));
};
export const moveTarget = (k: MoveKind, d: Difficulty, moves?: MoveCounts) => {
  const n = moves?.[k];
  if (typeof n === 'number' && Number.isFinite(n)) return clampMove(k, n);
  return k === 'shake' ? shakeTarget[d] : MOVE_RANGE[k].fallback;
};
/** Valid custom counts only (saved data may hold anything). */
export function normalizeMoves(raw: unknown): MoveCounts | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: MoveCounts = {};
  for (const k of MOVE_KINDS) {
    const n = (raw as Record<string, unknown>)[k];
    if (typeof n === 'number' && Number.isFinite(n)) out[k] = clampMove(k, n);
  }
  return Object.keys(out).length ? out : undefined;
}

export const easier = (d: Difficulty): Difficulty => (d === 'hard' ? 'medium' : 'easy');

// MARK: RNG — mulberry32, deterministic for tests and previews

export type Rng = () => number; // [0, 1)

export function createRng(seed: number = Math.floor(Math.random() * 2 ** 32)): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const shuffled = <T,>(items: T[], rng: Rng): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// MARK: Problems

export type MathOp = 'add' | 'subtract' | 'multiply';
export interface MathProblem { lhs: number; rhs: number; op: MathOp }

const opSymbol: Record<MathOp, string> = { add: '+', subtract: '−', multiply: '×' };
const opWord: Record<MathOp, string> = { add: 'plus', subtract: 'minus', multiply: 'times' };

export const mathAnswer = (p: MathProblem) =>
  p.op === 'add' ? p.lhs + p.rhs : p.op === 'subtract' ? p.lhs - p.rhs : p.lhs * p.rhs;
export const mathPrompt = (p: MathProblem) => `${p.lhs} ${opSymbol[p.op]} ${p.rhs}`;
export const mathSpoken = (p: MathProblem) => `What is ${p.lhs} ${opWord[p.op]} ${p.rhs}?`;

export function makeMath(d: Difficulty, rng: Rng): MathProblem {
  switch (d) {
    case 'easy':
      return { lhs: randInt(rng, 10, 49), rhs: randInt(rng, 2, 9), op: 'add' };
    case 'medium': {
      if (rng() < 0.5) return { lhs: randInt(rng, 12, 89), rhs: randInt(rng, 12, 89), op: 'add' };
      const a = randInt(rng, 30, 99);
      return { lhs: a, rhs: randInt(rng, 11, a - 5), op: 'subtract' };
    }
    case 'hard':
      if (rng() < 0.5) return { lhs: randInt(rng, 12, 29), rhs: randInt(rng, 3, 9), op: 'multiply' };
      return { lhs: randInt(rng, 120, 499), rhs: randInt(rng, 25, 99), op: 'add' };
  }
}

/** Tap tiles 1 → n in order. `numbers[i]` is the number shown on tile i. */
export interface SequenceProblem { numbers: number[]; columns: number }

export function makeSequence(d: Difficulty, rng: Rng): SequenceProblem {
  const n = sequenceCount[d];
  return { numbers: shuffled(Array.from({ length: n }, (_, i) => i + 1), rng), columns: n === 9 ? 3 : 2 };
}

/** Remember which tiles of a 3×3 grid lit up, then tap them (any order). */
export interface PatternProblem { lit: number[]; tileCount: 9; columns: 3 }

export function makePattern(d: Difficulty, rng: Rng): PatternProblem {
  const lit = shuffled(Array.from({ length: 9 }, (_, i) => i), rng).slice(0, patternLitCount[d]);
  return { lit, tileCount: 9, columns: 3 };
}

/** Affirmations: several lines typed one after another (progress = lines done, in `tapped`). */
export interface PhraseProblem { phrases: string[] }

/** At least this many affirmations each time it's the Affirmations puzzle's turn, spread over the rounds. */
export const AFFIRMATIONS_PER_TURN = 5;
/** Lines per round so the whole alarm has at least AFFIRMATIONS_PER_TURN (1 round: 5, 2: 3+3, 5: 1 each). */
export const affirmationsPerRound = (rounds: number) => Math.ceil(AFFIRMATIONS_PER_TURN / Math.max(1, rounds));

/**
 * Affirmations: first-person, present-tense lines you type to yourself.
 * Lowercase, no punctuation, easy to type half-asleep.
 */
export const PHRASES: Record<Difficulty, string[]> = {
  easy: [
    'i am awake',
    'i am ready',
    'i am enough',
    'i choose joy',
    'i am grateful',
    'i can do this',
    'i am strong',
    'i feel good',
    'i am calm',
    'today is mine',
    'i show up',
    'i am getting up',
  ],
  medium: [
    'i am ready for today',
    'i am grateful for this morning',
    'i choose to be kind today',
    'i am proud of how far i came',
    'i trust myself to do hard things',
    'i am calm and focused',
    'i get up when i say i will',
    'good things are coming my way',
    'i keep the promises i make to myself',
    'today i give it my best',
    'i am in charge of my morning',
    'i deserve a good day',
  ],
  hard: [
    'i am grateful for this body and this breath',
    'i keep the promises i make to myself every morning',
    'i choose to see the good in this day',
    'my small steps today make big things tomorrow',
    'i am becoming the person i want to be',
    'i am gentle with myself and still get things done',
    'my best today is always good enough',
    'i have everything i need to start this day',
    'i welcome this morning with an open heart',
    'i am disciplined focused and ready to begin',
    'i am thankful for the people who love me',
    'every morning i get to start again',
  ],
};

/** Picks `count` different lines, skipping any in `avoid` so no line repeats within an alarm. */
export function makePhrase(d: Difficulty, rng: Rng, avoid: readonly string[] = [], count = 1): PhraseProblem {
  const fresh = PHRASES[d].filter((p) => !avoid.includes(p));
  const pool = shuffled(fresh.length >= count ? fresh : PHRASES[d], rng);
  return { phrases: pool.slice(0, Math.max(1, count)) };
}

// Colors (Stroop): a colour word printed in a different ink. Tap the ink, not the word.

export const COLOR_NAMES = ['purple', 'orange', 'blue', 'pink', 'green', 'yellow'] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

export interface ColorsProblem {
  /** Buttons, in display order. */
  options: ColorName[];
  /** Answer each in turn; the right button is `ink`. `word` always differs from `ink`. */
  items: { word: ColorName; ink: ColorName }[];
}

export function makeColors(d: Difficulty, rng: Rng): ColorsProblem {
  const options = shuffled([...COLOR_NAMES], rng).slice(0, colorsOptions[d]);
  const pick = (from: ColorName[]) => from[Math.floor(rng() * from.length)];
  const items = Array.from({ length: colorsCount[d] }, () => {
    const ink = pick(options);
    return { ink, word: pick(options.filter((c) => c !== ink)) };
  });
  return { options, items };
}

// Unscramble: tap the letters in order to spell the word.

export const WORDS: Record<Difficulty, string[]> = {
  easy: ['wake', 'rise', 'bird', 'glow', 'warm', 'dawn', 'hope', 'kind', 'calm', 'bold', 'star', 'play'],
  medium: ['shine', 'smile', 'light', 'sunny', 'happy', 'bloom', 'fresh', 'dream', 'early', 'brave', 'ready', 'toast'],
  hard: ['morning', 'sunrise', 'stretch', 'awesome', 'journey', 'freedom', 'harmony', 'rainbow', 'blossom', 'kindness', 'grateful', 'daylight'],
};

export interface ScrambleProblem { word: string; letters: string[] }

export function makeScramble(d: Difficulty, rng: Rng, avoid: readonly string[] = []): ScrambleProblem {
  const fresh = WORDS[d].filter((w) => !avoid.includes(w));
  const pool = fresh.length ? fresh : WORDS[d];
  const word = pool[Math.floor(rng() * pool.length)];
  let letters = shuffled([...word], rng);
  for (let i = 0; i < 10 && letters.join('') === word; i++) letters = shuffled([...word], rng);
  return { word, letters };
}

// Shake: move the phone until the counter fills.

export interface ShakeProblem { target: number }
/** Steps / squats / jumps: reach the target count. */
export type MoveProblem = ShakeProblem;

export const makeShake = (d: Difficulty, moves?: MoveCounts): ShakeProblem => ({ target: moveTarget('shake', d, moves) });

/** Turns accelerometer samples (in g) into discrete shakes. */
export class ShakeDetector {
  static readonly thresholdG = 1.8;
  static readonly minGapMs = 180;
  private last = -Infinity;

  /** True when this sample counts as one shake. */
  sample(x: number, y: number, z: number, atMs: number): boolean {
    if (Math.hypot(x, y, z) < ShakeDetector.thresholdG || atMs - this.last < ShakeDetector.minGapMs) return false;
    this.last = atMs;
    return true;
  }
}

/**
 * Turns accelerometer samples (in g, about 50 a second) into jumps. In the air the phone is
 * weightless (close to 0 g) for a moment; landing is a sharp jolt. A jump is at least `minAirMs` of
 * near-weightlessness followed within `landWithinMs` by a landing. Moving the phone by hand can't
 * make it weightless, so it can't fake a jump.
 */
export class JumpDetector {
  static readonly airG = 0.35;
  static readonly landG = 1.8;
  static readonly minAirMs = 80;
  static readonly landWithinMs = 600;
  static readonly minGapMs = 400;
  private airSince: number | null = null;
  private airedAt: number | null = null;
  private last = -Infinity;

  /** True when this sample completes a jump (the landing). */
  sample(x: number, y: number, z: number, atMs: number): boolean {
    const g = Math.hypot(x, y, z);
    if (g < JumpDetector.airG) {
      if (this.airSince == null) this.airSince = atMs;
      if (atMs - this.airSince >= JumpDetector.minAirMs) this.airedAt = atMs;
      return false;
    }
    this.airSince = null;
    if (this.airedAt == null) return false;
    if (atMs - this.airedAt > JumpDetector.landWithinMs) {
      this.airedAt = null;
      return false;
    }
    if (g < JumpDetector.landG) return false;
    this.airedAt = null;
    if (atMs - this.last < JumpDetector.minGapMs) return false;
    this.last = atMs;
    return true;
  }
}

/**
 * Counts squats by height alone, from the barometer (relative altitude in metres; it updates about
 * once a second and jitters by a few centimetres). A squat counts the moment the phone has dropped
 * `targetM` below standing height; standing back up most of the way arms it for the next one.
 * Standing height follows slow pressure drift (weather, air conditioning) while standing.
 */
export class SquatHeightCounter {
  /** Back up to within this share of the target from standing height: ready for the next squat. */
  static readonly rearmShare = 0.35;
  /** How quickly standing height follows slow drift while standing (seconds). */
  static readonly driftS = 8;

  private standing: number | null = null;
  private lastAt = 0;
  private armed = true;
  /** Readings in a row near standing height: enough of them and standing height is known. */
  private settled = 0;
  /** Readings near standing height needed before saying "go down" (about 2 seconds). */
  static readonly settleReadings = 2;
  /** How far below standing height the phone is now (metres). */
  dropM = 0;

  constructor(readonly targetM: number) {}

  /** True when this reading completes a squat. */
  sample(altitudeM: number, atMs: number): boolean {
    if (this.standing == null) {
      this.standing = altitudeM;
      this.lastAt = atMs;
      return false;
    }
    const dt = Math.max(0, (atMs - this.lastAt) / 1000);
    this.lastAt = atMs;
    this.dropM = this.standing - altitudeM;
    const nearTop = this.dropM <= this.targetM * SquatHeightCounter.rearmShare;
    if (nearTop) {
      // Standing: follow slow drift. Standing up taller than before (e.g. started from sitting) resets it.
      if (altitudeM > this.standing) this.standing = altitudeM;
      else this.standing += (altitudeM - this.standing) * (1 - Math.exp(-dt / SquatHeightCounter.driftS));
      this.dropM = this.standing - altitudeM;
      this.armed = true;
      this.settled += 1;
      return false;
    }
    if (this.armed && this.dropM >= this.targetM) {
      this.armed = false;
      return true;
    }
    return false;
  }

  /** Down at squat height and already counted: waiting to stand back up. */
  get holding() {
    return !this.armed;
  }

  /**
   * What the person should do now:
   * settling: stand still while standing height is measured; go: start the squat;
   * down: on the way down; counted: reached the height, stand back up.
   */
  get stage(): 'settling' | 'go' | 'down' | 'counted' {
    if (!this.armed) return 'counted';
    if (this.settled < SquatHeightCounter.settleReadings) return 'settling';
    return this.dropM > this.targetM * SquatHeightCounter.rearmShare ? 'down' : 'go';
  }
}

/** Squat height to count when there's no calibration, metres. */
export const DEFAULT_SQUAT_DEPTH_M = 0.25;
/** Calibrated targets stay within this range, metres. */
export const SQUAT_DEPTH_RANGE = { min: 0.15, max: 0.5 };
/** The target is this share of a person's usual squat, so a sleepy, shallower one still counts. */
export const SQUAT_DEPTH_SHARE = 0.65;

/** The height to count from calibration squats' deepest drops (median, so one odd squat can't skew it). */
export function squatTargetFrom(drops: readonly number[]): number {
  const a = [...drops].sort((x, y) => x - y);
  const m = a.length >> 1;
  const typical = a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  return Math.min(SQUAT_DEPTH_RANGE.max, Math.max(SQUAT_DEPTH_RANGE.min, typical * SQUAT_DEPTH_SHARE));
}

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).join(' ');

export const phraseMatches = (phrase: string, input: string) => normalize(phrase) === normalize(input);

export type Puzzle =
  | { kind: 'math'; problem: MathProblem }
  | { kind: 'sequence'; problem: SequenceProblem }
  | { kind: 'pattern'; problem: PatternProblem }
  | { kind: 'phrase'; problem: PhraseProblem }
  | { kind: 'colors'; problem: ColorsProblem }
  | { kind: 'scramble'; problem: ScrambleProblem }
  | { kind: 'shake'; problem: ShakeProblem }
  | { kind: 'steps'; problem: MoveProblem }
  | { kind: 'squats'; problem: MoveProblem }
  | { kind: 'jumps'; problem: MoveProblem };

/** `used`: phrases / words already shown this alarm, so rounds don't repeat. `lines`: affirmations this round. */
export function makePuzzle(kind: PuzzleKind, d: Difficulty, rng: Rng, used: readonly string[] = [], lines = 1, moves?: MoveCounts): Puzzle {
  switch (kind) {
    case 'math': return { kind, problem: makeMath(d, rng) };
    case 'sequence': return { kind, problem: makeSequence(d, rng) };
    case 'pattern': return { kind, problem: makePattern(d, rng) };
    case 'phrase': return { kind, problem: makePhrase(d, rng, used, lines) };
    case 'colors': return { kind, problem: makeColors(d, rng) };
    case 'scramble': return { kind, problem: makeScramble(d, rng, used) };
    case 'shake': return { kind, problem: makeShake(d, moves) };
    case 'steps':
    case 'squats':
    case 'jumps': return { kind, problem: { target: moveTarget(kind, d, moves) } };
  }
}

// MARK: Session

/** `kinds`: one or more puzzles; with several, each time the alarm goes off uses the next one in turn. */
export interface PuzzleConfig { kinds: PuzzleKind[]; difficulty: Difficulty; rounds: number; moves?: MoveCounts }
export const ROUNDS_MIN = 1;
export const ROUNDS_MAX = 5;

/** Valid, de-duplicated kinds in picker order; never empty (falls back to math). */
export function normalizeKinds(kinds: readonly unknown[] | null | undefined): PuzzleKind[] {
  const set = new Set(kinds ?? []);
  const out = PUZZLE_KINDS.filter((k) => set.has(k));
  return out.length ? out : ['math'];
}

export const makeConfig = (kinds: PuzzleKind | readonly PuzzleKind[], difficulty: Difficulty, rounds: number): PuzzleConfig => ({
  kinds: normalizeKinds(typeof kinds === 'string' ? [kinds] : kinds),
  difficulty,
  rounds: Math.min(ROUNDS_MAX, Math.max(ROUNDS_MIN, Math.round(rounds))),
});

/**
 * The kind for the next time an alarm goes off: the one after `last` (the kind used the last
 * time it was turned off), wrapping round. No history, or `last` no longer chosen: the first.
 */
export function nextKind(kinds: readonly PuzzleKind[], last?: PuzzleKind | null): PuzzleKind {
  const list = normalizeKinds(kinds);
  const i = last ? list.indexOf(last) : -1;
  return list[(i + 1) % list.length];
}

/**
 * progress — correct partial step (tile tapped)
 * wrong — miss; same puzzle stays
 * easedUp — third miss in a row; a fresh, easier puzzle of the same kind is shown
 * roundComplete / solved
 */
export type StepResult = 'progress' | 'wrong' | 'easedUp' | 'roundComplete' | 'solved';

export class PuzzleSession {
  static readonly missesBeforeEaseUp = 3;

  /** The kinds this session can play (after removing ones the device can't). */
  readonly kinds: PuzzleKind[];
  /** The kind every round uses. */
  readonly kind: PuzzleKind;
  readonly totalRounds: number;
  difficulty: Difficulty;
  round = 1;
  puzzle: Puzzle;
  misses = 0;
  /** Tiles / buttons answered correctly so far this round. */
  tapped: number[] = [];
  /** Movement (shake, steps, squats, jumps): count so far this round. */
  shakes = 0;
  isSolved = false;
  private rng: Rng;
  /** Phrases and words already shown this alarm, so rounds never repeat. */
  private used: string[] = [];
  private moves?: MoveCounts;

  /**
   * screenReader: visual-only puzzles are dropped, so the alarm is always solvable.
   * noMotion: no accelerometer or barometer (simulator, broken sensor) — shake, squats and jumps are dropped.
   * noSteps: no step counter, or Motion & Fitness turned off — steps are dropped.
   * If nothing playable is left, math stands in.
   * kind: the one puzzle every round of this alarm uses (see `nextKind`); defaults to the first.
   */
  constructor(config: PuzzleConfig, opts: { screenReader?: boolean; noMotion?: boolean; noSteps?: boolean; rng?: Rng; kind?: PuzzleKind } = {}) {
    const playable = normalizeKinds(config.kinds).filter(
      (k) =>
        !(opts.screenReader && VISUAL_ONLY.includes(k)) &&
        !(opts.noMotion && (k === 'shake' || k === 'squats' || k === 'jumps')) &&
        !(opts.noSteps && k === 'steps'),
    );
    this.kinds = playable.length ? playable : ['math'];
    this.difficulty = config.difficulty;
    this.moves = config.moves;
    this.rng = opts.rng ?? createRng();
    // The chosen kind if still playable, otherwise the next playable one in turn.
    this.kind = opts.kind && this.kinds.includes(opts.kind) ? opts.kind : nextKind(this.kinds, opts.kind);
    // Movement is one go of the chosen count; rounds are for puzzles.
    this.totalRounds = isMoveKind(this.kind) ? 1 : makeConfig(this.kinds, config.difficulty, config.rounds).rounds;
    this.puzzle = this.nextPuzzle();
  }

  submitNumber(n: number): StepResult {
    if (this.isSolved || this.puzzle.kind !== 'math') return 'wrong';
    return mathAnswer(this.puzzle.problem) === n ? this.advance() : this.miss();
  }

  submitText(text: string): StepResult {
    if (this.isSolved || this.puzzle.kind !== 'phrase') return 'wrong';
    const { phrases } = this.puzzle.problem;
    if (!phraseMatches(phrases[this.tapped.length], text)) return this.miss();
    this.misses = 0;
    this.tapped = [...this.tapped, this.tapped.length];
    return this.tapped.length === phrases.length ? this.advance() : 'progress';
  }

  tap(tile: number): StepResult {
    if (this.isSolved) return 'wrong';
    const pz = this.puzzle;
    if (pz.kind === 'sequence') {
      if (pz.problem.numbers[tile] !== this.tapped.length + 1) {
        this.tapped = [];
        return this.miss();
      }
      this.tapped = [...this.tapped, tile];
      return this.tapped.length === pz.problem.numbers.length ? this.advance() : 'progress';
    }
    if (pz.kind === 'pattern') {
      if (!pz.problem.lit.includes(tile)) {
        this.tapped = [];
        return this.miss();
      }
      if (!this.tapped.includes(tile)) this.tapped = [...this.tapped, tile];
      return this.tapped.length === pz.problem.lit.length ? this.advance() : 'progress';
    }
    if (pz.kind === 'colors') {
      // `tile` is the index of the colour button pressed.
      const { items, options } = pz.problem;
      if (options[tile] !== items[this.tapped.length].ink) {
        this.tapped = [];
        return this.miss();
      }
      this.tapped = [...this.tapped, tile];
      return this.tapped.length === items.length ? this.advance() : 'progress';
    }
    if (pz.kind === 'scramble') {
      // Repeated letters are interchangeable: any tile showing the next letter counts.
      const { word, letters } = pz.problem;
      if (this.tapped.includes(tile)) return 'progress';
      if (letters[tile] !== word[this.tapped.length]) {
        this.tapped = [];
        return this.miss();
      }
      this.tapped = [...this.tapped, tile];
      return this.tapped.length === word.length ? this.advance() : 'progress';
    }
    return 'wrong';
  }

  /** One detected shake. Shakes can't be wrong. */
  shake(): StepResult {
    return this.rep('shake');
  }

  /** One detected shake or squat. Movement can't be wrong. */
  rep(kind: MoveKind): StepResult {
    return this.setReps(kind, this.shakes + 1);
  }

  /** Steps: the step counter reports a running total since the puzzle started. */
  setReps(kind: MoveKind, total: number): StepResult {
    if (this.isSolved || this.puzzle.kind !== kind) return 'wrong';
    if (total <= this.shakes) return 'progress';
    this.shakes = total;
    return this.shakes >= this.puzzle.problem.target ? this.advance() : 'progress';
  }

  private nextPuzzle(): Puzzle {
    const p = makePuzzle(this.kind, this.difficulty, this.rng, this.used, affirmationsPerRound(this.totalRounds), this.moves);
    if (p.kind === 'phrase') this.used.push(...p.problem.phrases);
    if (p.kind === 'scramble') this.used.push(p.problem.word);
    return p;
  }

  private advance(): StepResult {
    this.misses = 0;
    this.tapped = [];
    this.shakes = 0;
    if (this.round >= this.totalRounds) {
      this.isSolved = true;
      return 'solved';
    }
    this.round += 1;
    this.puzzle = this.nextPuzzle();
    return 'roundComplete';
  }

  private miss(): StepResult {
    this.misses += 1;
    if (this.misses < PuzzleSession.missesBeforeEaseUp) return 'wrong';
    this.misses = 0;
    this.difficulty = easier(this.difficulty);
    const pz = this.puzzle;
    if (pz.kind === 'phrase') {
      // Keep the lines already typed; swap the rest for easier ones.
      const done = pz.problem.phrases.slice(0, this.tapped.length);
      const rest = makePhrase(this.difficulty, this.rng, this.used, pz.problem.phrases.length - done.length).phrases;
      this.used.push(...rest);
      this.puzzle = { kind: 'phrase', problem: { phrases: [...done, ...rest] } };
      return 'easedUp';
    }
    this.tapped = [];
    this.puzzle = this.nextPuzzle();
    return 'easedUp';
  }
}

// MARK: Snooze

export class SnoozePolicy {
  used = 0;
  constructor(readonly limit = 3, readonly minutes = 9) {}

  get remaining() { return Math.max(0, this.limit - this.used); }
  get canSnooze() { return this.remaining > 0; }
  get buttonLabel() { return `Snooze · ${this.minutes} min (${this.remaining} left)`; }

  snooze(): boolean {
    if (!this.canSnooze) return false;
    this.used += 1;
    return true;
  }
}
