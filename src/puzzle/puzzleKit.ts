// Pure puzzle logic for the alarm-dismiss flow. No React, fully unit-tested.
// Spec: design-system/alarm-clock/pages/ringing-puzzle.md

export type PuzzleKind = 'math' | 'sequence' | 'pattern' | 'phrase' | 'colors' | 'scramble' | 'shake';
export type Difficulty = 'easy' | 'medium' | 'hard';

export const PUZZLE_KINDS: PuzzleKind[] = ['math', 'sequence', 'pattern', 'phrase', 'colors', 'scramble', 'shake'];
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

export const makeShake = (d: Difficulty): ShakeProblem => ({ target: shakeTarget[d] });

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
  | { kind: 'shake'; problem: ShakeProblem };

/** `used`: phrases / words already shown this alarm, so rounds don't repeat. `lines`: affirmations this round. */
export function makePuzzle(kind: PuzzleKind, d: Difficulty, rng: Rng, used: readonly string[] = [], lines = 1): Puzzle {
  switch (kind) {
    case 'math': return { kind, problem: makeMath(d, rng) };
    case 'sequence': return { kind, problem: makeSequence(d, rng) };
    case 'pattern': return { kind, problem: makePattern(d, rng) };
    case 'phrase': return { kind, problem: makePhrase(d, rng, used, lines) };
    case 'colors': return { kind, problem: makeColors(d, rng) };
    case 'scramble': return { kind, problem: makeScramble(d, rng, used) };
    case 'shake': return { kind, problem: makeShake(d) };
  }
}

// MARK: Session

/** `kinds`: one or more puzzles; with several, each time the alarm goes off uses the next one in turn. */
export interface PuzzleConfig { kinds: PuzzleKind[]; difficulty: Difficulty; rounds: number }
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
  /** Shake puzzle: shakes counted so far this round. */
  shakes = 0;
  isSolved = false;
  private rng: Rng;
  /** Phrases and words already shown this alarm, so rounds never repeat. */
  private used: string[] = [];

  /**
   * screenReader: visual-only puzzles are dropped, so the alarm is always solvable.
   * noMotion: no accelerometer (simulator, broken sensor) — shake is dropped.
   * If nothing playable is left, math stands in.
   * kind: the one puzzle every round of this alarm uses (see `nextKind`); defaults to the first.
   */
  constructor(config: PuzzleConfig, opts: { screenReader?: boolean; noMotion?: boolean; rng?: Rng; kind?: PuzzleKind } = {}) {
    const playable = normalizeKinds(config.kinds).filter(
      (k) => !(opts.screenReader && VISUAL_ONLY.includes(k)) && !(opts.noMotion && k === 'shake'),
    );
    this.kinds = playable.length ? playable : ['math'];
    this.totalRounds = makeConfig(this.kinds, config.difficulty, config.rounds).rounds;
    this.difficulty = config.difficulty;
    this.rng = opts.rng ?? createRng();
    // The chosen kind if still playable, otherwise the next playable one in turn.
    this.kind = opts.kind && this.kinds.includes(opts.kind) ? opts.kind : nextKind(this.kinds, opts.kind);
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
    if (this.isSolved || this.puzzle.kind !== 'shake') return 'wrong';
    this.shakes += 1;
    return this.shakes >= this.puzzle.problem.target ? this.advance() : 'progress';
  }

  private nextPuzzle(): Puzzle {
    const p = makePuzzle(this.kind, this.difficulty, this.rng, this.used, affirmationsPerRound(this.totalRounds));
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
