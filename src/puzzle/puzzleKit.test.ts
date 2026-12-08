import { AFFIRMATIONS } from './affirmations';
import {
  ActiveTimer,
  normalizeLevels,
  puzzleDetail,
  COLOR_NAMES,
  DIFFICULTIES,
  makeColors,
  makeScramble,
  PuzzleKind,
  ShakeDetector,
  shakeTarget,
  normalizeMoves,
  MOVE_RANGE,
  moveTarget,
  WORDS,
  Difficulty,
  PuzzleSession,
  SnoozePolicy,
  createRng,
  makeMath,
  makePattern,
  makePuzzle,
  makeSequence,
  mathAnswer,
  mathPrompt,
  mathSpoken,
  makeConfig,
  phraseMatches,
  patternLitCount,
  affirmPool,
  affirmSettings,
  CUSTOM_AFFIRM_MAX,
  nextKind,
  normalizeKinds,
  SquatHeightCounter,
  JumpDetector,
  squatTargetFrom,
  SQUAT_DEPTH_RANGE,
  SQUAT_DEPTH_SHARE,
} from './puzzleKit';

describe('math generator', () => {
  it.each(DIFFICULTIES)('answers are correct, non-negative and short (%s)', (d) => {
    const rng = createRng(42);
    for (let i = 0; i < 500; i++) {
      const p = makeMath(d, rng);
      const expected = p.op === 'add' ? p.lhs + p.rhs : p.op === 'subtract' ? p.lhs - p.rhs : p.lhs * p.rhs;
      expect(mathAnswer(p)).toBe(expected);
      expect(mathAnswer(p)).toBeGreaterThanOrEqual(0);
      expect(mathAnswer(p)).toBeLessThan(1000);
    }
  });

  it('easy uses addition only', () => {
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) expect(makeMath('easy', rng).op).toBe('add');
  });

  it('prompt and spoken text', () => {
    expect(mathPrompt({ lhs: 27, rhs: 48, op: 'add' })).toBe('27 + 48');
    expect(mathSpoken({ lhs: 27, rhs: 48, op: 'add' })).toBe('What is 27 plus 48?');
    expect(mathPrompt({ lhs: 12, rhs: 4, op: 'multiply' })).toBe('12 × 4');
  });
});

describe('grid generators', () => {
  it.each(DIFFICULTIES)('sequence is a permutation of 1…n (%s)', (d) => {
    const p = makeSequence(d, createRng(7));
    const n = p.numbers.length;
    expect([...p.numbers].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    expect(p.columns).toBe(n === 9 ? 3 : 2);
  });

  it.each(DIFFICULTIES)('pattern lights distinct tiles inside the grid (%s)', (d) => {
    const p = makePattern(d, createRng(9));
    expect(p.lit.length).toBe(patternLitCount[d]);
    expect(new Set(p.lit).size).toBe(p.lit.length);
    expect(p.lit.every((t) => t >= 0 && t < p.tileCount)).toBe(true);
    expect(p.tileCount).toBe(9);
  });

  it('seeded generation is deterministic', () => {
    expect(makePuzzle('math', 'medium', createRng(123))).toEqual(makePuzzle('math', 'medium', createRng(123)));
  });
});

describe('phrase', () => {
  it('ignores case, spacing and punctuation', () => {
    const phrase = 'today is my day';
    expect(phraseMatches(phrase, 'Today is my day')).toBe(true);
    expect(phraseMatches(phrase, '  today   is my day. ')).toBe(true);
    expect(phraseMatches(phrase, 'today is my')).toBe(false);
    expect(phraseMatches(phrase, 'today is my dya')).toBe(false);
  });
});

describe('puzzle session', () => {
  const session = (kind: PuzzleKind, d: Difficulty = 'medium', rounds = 2, voiceOver = false) =>
    new PuzzleSession(makeConfig(kind, d, rounds), { screenReader: voiceOver, rng: createRng(5) });

  it('solving all rounds finishes', () => {
    const s = session('math');
    if (s.puzzle.kind !== 'math') throw new Error('expected math');
    expect(s.submitNumber(mathAnswer(s.puzzle.problem))).toBe('roundComplete');
    expect(s.round).toBe(2);
    if (s.puzzle.kind !== 'math') throw new Error('expected math');
    expect(s.submitNumber(mathAnswer(s.puzzle.problem))).toBe('solved');
    expect(s.isSolved).toBe(true);
  });

  it('wrong answer keeps the puzzle', () => {
    const s = session('math');
    const before = s.puzzle;
    if (before.kind !== 'math') throw new Error();
    expect(s.submitNumber(mathAnswer(before.problem) + 1)).toBe('wrong');
    expect(s.puzzle).toBe(before);
    expect(s.misses).toBe(1);
  });

  it('three misses ease up, same kind', () => {
    const s = session('math', 'hard');
    s.submitNumber(-1);
    s.submitNumber(-1);
    expect(s.submitNumber(-1)).toBe('easedUp');
    expect(s.difficulty).toBe('medium');
    expect(s.misses).toBe(0);
    expect(s.puzzle.kind).toBe('math');
  });

  it('ease up stops at easy', () => {
    const s = session('math', 'easy');
    for (let i = 0; i < 3; i++) s.submitNumber(-1);
    expect(s.difficulty).toBe('easy');
  });

  it('sequence taps in order; a wrong tap resets', () => {
    const s = session('sequence', 'medium', 1);
    if (s.puzzle.kind !== 'sequence') throw new Error();
    const nums = s.puzzle.problem.numbers;
    const idx = (n: number) => nums.indexOf(n);
    expect(s.tap(idx(1))).toBe('progress');
    expect(s.tap(idx(3))).toBe('wrong');
    expect(s.tapped).toEqual([]);
    let last = '';
    for (let n = 1; n <= nums.length; n++) last = s.tap(idx(n));
    expect(last).toBe('solved');
  });

  it('pattern taps in any order and ignores repeats', () => {
    const s = session('pattern', 'medium', 1);
    if (s.puzzle.kind !== 'pattern') throw new Error();
    const p = s.puzzle.problem;
    const lit = [...p.lit].sort((a, b) => b - a);
    expect(s.tap(lit[0])).toBe('progress');
    expect(s.tap(lit[0])).toBe('progress');
    const wrongTile = Array.from({ length: p.tileCount }, (_, i) => i).find((t) => !p.lit.includes(t))!;
    expect(s.tap(wrongTile)).toBe('wrong');
    let last = '';
    for (const t of lit) last = s.tap(t);
    expect(last).toBe('solved');
  });

  it('affirmations: 3 different lines, each written once by default, in order', () => {
    const s = session('phrase', 'medium', 1);
    if (s.puzzle.kind !== 'phrase') throw new Error();
    const lines = s.puzzle.problem.phrases;
    expect(lines).toHaveLength(3);
    expect(new Set(lines).size).toBe(3);
    expect(s.submitText('nope')).toBe('wrong');
    expect(s.submitText(lines[1])).toBe('wrong'); // out of order
    for (let i = 0; i < 2; i++) expect(s.submitText(lines[i].toLowerCase().replace(/[.,]/g, ''))).toBe('progress');
    expect(s.submitText(lines[2])).toBe('solved');
  });

  it('affirmations: written more than once, the same line comes again in a row', () => {
    const s = new PuzzleSession({ ...makeConfig('phrase', 'easy', 1), affirm: affirmSettings({ count: 2, repeat: 2 }) }, { rng: createRng(5) });
    if (s.puzzle.kind !== 'phrase') throw new Error();
    const [a, b, c2, d] = s.puzzle.problem.phrases;
    expect(a).toBe(b);
    expect(c2).toBe(d);
    expect(a).not.toBe(c2);
  });

  it('affirmations: 1 to 5 lines, each written 1 to 5 times; difficulty does not matter', () => {
    const lines = (d: Difficulty, affirm?: object) => {
      const s = new PuzzleSession({ ...makeConfig('phrase', d, 1), affirm: affirmSettings(affirm) }, { rng: createRng(3) });
      if (s.puzzle.kind !== 'phrase') throw new Error();
      return s.puzzle.problem.phrases;
    };
    expect(lines('easy', { count: 1, repeat: 1 })).toHaveLength(1);
    expect(new Set(lines('easy', { count: 3, repeat: 5 })).size).toBe(3);
    expect(lines('hard', { count: 3, repeat: 5 })).toHaveLength(15);
    expect(lines('hard', { count: 99, repeat: 99 })).toHaveLength(25);
    expect(lines('easy')).toEqual(lines('hard'));
  });

  it('affirmations: a typo never swaps the lines', () => {
    const s = session('phrase', 'hard', 1);
    if (s.puzzle.kind !== 'phrase') throw new Error();
    const first = s.puzzle.problem.phrases;
    for (let i = 0; i < 6; i++) expect(s.submitText('zzz')).toBe('wrong');
    expect(s.puzzle.problem.phrases).toEqual(first);
  });

  it('affirmations come from the chosen themes and your own lines', () => {
    const only = affirmSettings({ categories: ['calm'], custom: [] });
    expect(affirmPool(only)).toEqual(AFFIRMATIONS.calm);
    const mine = affirmSettings({ categories: [], custom: ['  I can do hard things  ', '', 'x'.repeat(500)] });
    expect(mine.custom).toEqual(['I can do hard things', 'x'.repeat(CUSTOM_AFFIRM_MAX.chars)]);
    expect(affirmPool(mine)).toEqual(mine.custom);
    // Nothing chosen at all: every theme.
    expect(affirmPool(affirmSettings({ categories: [], custom: [] })).length).toBe(Object.values(AFFIRMATIONS).flat().length);
    expect(affirmSettings({ categories: ['calm', 'bogus'] }).categories).toEqual(['calm']);
  });

  it('affirmation themes have 15 different lines each', () => {
    for (const lines of Object.values(AFFIRMATIONS)) {
      expect(lines).toHaveLength(15);
      expect(new Set(lines).size).toBe(15);
    }
  });

  describe('several puzzles', () => {
    const mixed: PuzzleKind[] = ['math', 'sequence', 'scramble'];

    it('normalizes kinds: valid, unique, picker order, never empty', () => {
      expect(normalizeKinds(['scramble', 'math', 'math', 'nope'])).toEqual(['math', 'scramble']);
      expect(normalizeKinds([])).toEqual(['math']);
      expect(makeConfig('shake', 'easy', 1).kinds).toEqual(['shake']);
    });

    it('every round of one alarm uses the same kind', () => {
      for (const kind of mixed) {
        const s = new PuzzleSession(makeConfig(mixed, 'easy', 4), { rng: createRng(7), kind });
        for (let r = 0; r < 3; r++) {
          expect(s.kind).toBe(kind);
          expect(s.puzzle.kind).toBe(kind);
          solveRound(s);
        }
      }
    });

    it('takes turns across rings, wrapping round', () => {
      expect(nextKind(mixed, null)).toBe('math');
      expect(nextKind(mixed, 'math')).toBe('sequence');
      expect(nextKind(mixed, 'sequence')).toBe('scramble');
      expect(nextKind(mixed, 'scramble')).toBe('math');
      // Last one was removed from the alarm since: start again from the first.
      expect(nextKind(mixed, 'shake')).toBe('math');
      expect(nextKind(['colors'], 'colors')).toBe('colors');
    });

    it('defaults to the first kind; an unplayable choice moves to the next playable one', () => {
      expect(new PuzzleSession(makeConfig(mixed, 'easy', 1)).kind).toBe('math');
      const s = new PuzzleSession(makeConfig(['pattern', 'scramble'], 'easy', 1), { screenReader: true, kind: 'pattern' });
      expect(s.kind).toBe('scramble');
    });

    it('screen reader drops visual-only kinds but keeps the rest', () => {
      const s = new PuzzleSession(makeConfig(['pattern', 'colors', 'scramble'], 'easy', 1), { screenReader: true, rng: createRng(3) });
      expect(s.kinds).toEqual(['scramble']);
    });

    it('easing up keeps the same kind', () => {
      const s = new PuzzleSession(makeConfig(mixed, 'medium', 2), { rng: createRng(9) });
      const kind = s.kind;
      for (let i = 0; i < PuzzleSession.missesBeforeEaseUp; i++) missOnce(s);
      expect(s.kind).toBe(kind);
    });
  });

  it('screen reader users never get the memory puzzle', () => {
    const s = session('pattern', 'medium', 2, true);
    expect(s.kind).toBe('math');
    expect(s.puzzle.kind).toBe('math');
  });

  it('screen reader users never get the colors puzzle', () => {
    expect(session('colors', 'medium', 1, true).kind).toBe('math');
  });

  it('colors: tap the ink, not the word; a wrong tap resets', () => {
    const s = session('colors', 'medium', 1);
    if (s.puzzle.kind !== 'colors') throw new Error();
    const { options, items } = s.puzzle.problem;
    const inkAt = (k: number) => options.indexOf(items[k].ink);
    const wordAt = (k: number) => options.indexOf(items[k].word);
    expect(s.tap(inkAt(0))).toBe('progress');
    expect(s.tap(wordAt(1))).toBe('wrong');
    expect(s.tapped).toEqual([]);
    let last = '';
    for (let k = 0; k < items.length; k++) last = s.tap(inkAt(k));
    expect(last).toBe('solved');
  });

  it('unscramble: spell the word; repeated letters are interchangeable', () => {
    const s = new PuzzleSession(makeConfig('scramble', 'medium', 1), { rng: createRng(5) });
    if (s.puzzle.kind !== 'scramble') throw new Error();
    const { word, letters } = s.puzzle.problem;
    const used = new Set<number>();
    let last = '';
    for (const ch of word) {
      const i = letters.findIndex((l, j) => l === ch && !used.has(j));
      used.add(i);
      last = s.tap(i);
    }
    expect(last).toBe('solved');
  });

  it('unscramble: a wrong letter resets', () => {
    const s = session('scramble', 'easy', 1);
    if (s.puzzle.kind !== 'scramble') throw new Error();
    const { word, letters } = s.puzzle.problem;
    const wrong = letters.findIndex((l) => l !== word[0]);
    expect(s.tap(wrong)).toBe('wrong');
    expect(s.tapped).toEqual([]);
  });

  it('shake counts up to the target, in one go whatever the rounds', () => {
    const s = session('shake', 'easy', 2);
    expect(s.totalRounds).toBe(1);
    for (let i = 1; i < shakeTarget.easy; i++) expect(s.shake()).toBe('progress');
    expect(s.shake()).toBe('solved');
  });

  it('shake becomes math without an accelerometer', () => {
    expect(new PuzzleSession(makeConfig('shake', 'easy', 1), { noMotion: true }).kind).toBe('math');
  });

  it('movement uses the custom count when one is set', () => {
    const config = { ...makeConfig(['steps', 'squats', 'shake'], 'hard', 3), moves: { steps: 45, squats: 7 } };
    expect(new PuzzleSession(config, { kind: 'steps' }).puzzle).toEqual({ kind: 'steps', problem: { target: 45 } });
    expect(new PuzzleSession(config, { kind: 'squats' }).puzzle).toEqual({ kind: 'squats', problem: { target: 7 } });
    expect(new PuzzleSession(config, { kind: 'shake' }).puzzle).toEqual({ kind: 'shake', problem: { target: shakeTarget.hard } });
  });

  it('walking counts seconds moved, never going backwards', () => {
    const s = new PuzzleSession({ ...makeConfig('steps', 'easy', 1), moves: { steps: 30 } });
    expect(s.setReps('steps', 12)).toBe('progress');
    expect(s.setReps('steps', 10)).toBe('progress'); // an older total never goes backwards
    expect(s.shakes).toBe(12);
    expect(s.rep('squats')).toBe('wrong');
    expect(s.setReps('steps', 31)).toBe('solved');
  });

  it('squats count one at a time', () => {
    const s = new PuzzleSession({ ...makeConfig('squats', 'easy', 1), moves: { squats: 5 } });
    for (let i = 1; i < 5; i++) expect(s.rep('squats')).toBe('progress');
    expect(s.rep('squats')).toBe('solved');
  });

  it('steps drop out without a step counter, squats without an accelerometer', () => {
    expect(new PuzzleSession(makeConfig(['steps', 'math'], 'easy', 1), { noSteps: true }).kinds).toEqual(['math']);
    expect(new PuzzleSession(makeConfig(['squats', 'steps'], 'easy', 1), { noMotion: true }).kinds).toEqual(['steps']);
  });

  it('custom counts are kept within range', () => {
    expect(normalizeMoves({ steps: 5, squats: 999, shake: 'x' })).toEqual({ steps: 30, squats: MOVE_RANGE.squats.max });
    expect(normalizeMoves({ squats: 1, jumps: 50, steps: 200 })).toEqual({ squats: 2, jumps: 45, steps: 60 }); // old counts snap to a length
    expect(normalizeMoves(null)).toBeUndefined();
    expect(moveTarget('steps', 'medium')).toBe(30);
    expect(moveTarget('jumps', 'hard')).toBe(30);
    expect(moveTarget('squats', 'medium')).toBe(3);
    expect(MOVE_RANGE.squats).toMatchObject({ min: 2, max: 10 });
  });

  it('each puzzle plays at its own level, falling back to the alarm one', () => {
    const config = { ...makeConfig(['math', 'pattern', 'squats'], 'medium', 2), levels: { math: 'hard' as const } };
    expect(new PuzzleSession(config, { kind: 'math' }).difficulty).toBe('hard');
    expect(new PuzzleSession(config, { kind: 'pattern' }).difficulty).toBe('medium');
    expect(new PuzzleSession({ ...config, levels: { pattern: 'easy' } }, { kind: 'pattern' }).puzzle).toMatchObject({ problem: { lit: { length: patternLitCount.easy } } });
  });

  it('levels keep only puzzles you solve and real difficulties', () => {
    expect(normalizeLevels({ math: 'hard', squats: 'easy', colors: 'extreme', pattern: 'easy' })).toEqual({ math: 'hard', pattern: 'easy' });
    expect(normalizeLevels('x')).toBeUndefined();
  });

  it('chip detail: one puzzle shows its level or target; a mix only a shared level', () => {
    expect(puzzleDetail({ ...makeConfig('math', 'medium', 1), levels: { math: 'hard' } })).toBe('hard');
    expect(puzzleDetail({ ...makeConfig('squats', 'medium', 1), moves: { squats: 4 } })).toBe('4 squats');
    expect(puzzleDetail(makeConfig('steps', 'medium', 1))).toBe('30 sec');
    expect(puzzleDetail(makeConfig(['math', 'colors', 'jumps'], 'easy', 1))).toBe('easy');
    expect(puzzleDetail({ ...makeConfig(['math', 'colors'], 'easy', 1), levels: { colors: 'hard' } })).toBeUndefined();
  });

  it('timed movement: the clock runs only while moving', () => {
    const t = new ActiveTimer(2000);
    expect(t.tick(0)).toBe(0);
    expect(t.tick(5000)).toBe(0); // not moving yet
    t.moved(5000);
    expect(t.isMoving(6000)).toBe(true);
    expect(t.tick(6000)).toBe(1);
    expect(t.tick(10_000)).toBe(2); // stopped at 7000: paused
    expect(t.isMoving(10_000)).toBe(false);
    t.moved(10_000);
    t.moved(11_000);
    expect(t.tick(11_500)).toBe(3.5);
  });

  it('colors: word never matches ink, ink is always a button', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const d of DIFFICULTIES) {
        const p = makeColors(d, createRng(seed));
        expect(new Set(p.options).size).toBe(p.options.length);
        expect(p.options.every((o) => (COLOR_NAMES as readonly string[]).includes(o))).toBe(true);
        for (const it of p.items) {
          expect(it.word).not.toBe(it.ink);
          expect(p.options).toContain(it.ink);
        }
      }
    }
  });

  it('ignores input after solved', () => {
    const s = session('phrase', 'easy', 1);
    if (s.puzzle.kind !== 'phrase') throw new Error();
    for (const line of s.puzzle.problem.phrases) s.submitText(line);
    expect(s.submitText(s.puzzle.problem.phrases[0])).toBe('wrong');
  });

  it('rounds are clamped to 1…5', () => {
    expect(makeConfig('math', 'easy', 0).rounds).toBe(1);
    expect(makeConfig('math', 'easy', 99).rounds).toBe(5);
  });

  it('scramble: letters are a real shuffle of the word', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const d of DIFFICULTIES) {
        const p = makeScramble(d, createRng(seed));
        expect(WORDS[d]).toContain(p.word);
        expect([...p.letters].sort().join('')).toBe([...p.word].sort().join(''));
        expect(p.letters.join('')).not.toBe(p.word);
      }
    }
  });

  it('shake detector needs a real jolt and debounces', () => {
    const d = new ShakeDetector();
    expect(d.sample(0, 0, 1, 0)).toBe(false); // resting = 1g
    expect(d.sample(2, 0, 1, 100)).toBe(true);
    expect(d.sample(2, 0, 1, 150)).toBe(false); // too soon
    expect(d.sample(2, 0, 1, 100 + ShakeDetector.minGapMs)).toBe(true);
  });

  describe('jumps', () => {
    /** Feeds a jump at 50 Hz: standing (1 g), `airMs` weightless, then a `landG` landing. */
    const jump = (d: JumpDetector, t0: number, airMs: number, landG = 2.5) => {
      let hits = 0;
      let t = t0;
      const at = (g: number) => (hits += d.sample(0, g, 0, (t += 20)) ? 1 : 0);
      for (let i = 0; i < 10; i++) at(1);
      for (let i = 0; i < airMs / 20; i++) at(0.1);
      at(landG);
      for (let i = 0; i < 10; i++) at(1);
      return hits;
    };

    it('counts a jump: weightless, then a landing', () => {
      const d = new JumpDetector();
      expect(jump(d, 0, 300)).toBe(1);
      expect(jump(d, 2000, 200)).toBe(1);
    });

    it('ignores waving the phone: jolts without being weightless', () => {
      const d = new JumpDetector();
      let hits = 0;
      for (let t = 0; t < 3000; t += 20) hits += d.sample(0, 1 + 1.5 * Math.sin(t / 60), 0, t) ? 1 : 0;
      expect(hits).toBe(0);
    });

    it('needs a real moment in the air and a real landing', () => {
      expect(jump(new JumpDetector(), 0, 40)).toBe(0); // too short to be a jump
      expect(jump(new JumpDetector(), 0, 300, 1.3)).toBe(0); // no landing
    });

    it('uses the jump length, and drops out without motion sensors', () => {
      expect(new PuzzleSession({ ...makeConfig('jumps', 'easy', 2), moves: { jumps: 60 } }).puzzle).toEqual({ kind: 'jumps', problem: { target: 60 } });
      expect(new PuzzleSession(makeConfig(['jumps', 'math'], 'easy', 1), { noMotion: true }).kinds).toEqual(['math']);
    });
  });

  describe('squats by height', () => {
    /** Feeds barometer readings once a second: [metres below standing], starting at `t`. */
    const feed = (c: SquatHeightCounter, drops: number[], t0 = 0, standingM = 12) =>
      drops.map((d, i) => c.sample(standingM - d, t0 + i * 1000)).filter(Boolean).length;

    it('counts when the phone drops to the set height, once per squat', () => {
      const c = new SquatHeightCounter(0.25);
      expect(feed(c, [0, 0.02, 0.12, 0.3, 0.31, 0.05, 0, 0.28, 0.3, 0.02])).toBe(2);
    });

    it('does not count a squat that is not deep enough', () => {
      expect(feed(new SquatHeightCounter(0.25), [0, 0.1, 0.18, 0.2, 0.05, 0])).toBe(0);
    });

    it('needs standing back up before the next one counts', () => {
      // Bobbing near the bottom is one squat, not several.
      expect(feed(new SquatHeightCounter(0.25), [0, 0.3, 0.2, 0.3, 0.18, 0.3, 0])).toBe(1);
    });

    it('follows slow pressure drift while standing', () => {
      const c = new SquatHeightCounter(0.25);
      // Pressure drift lowers the reading 15 cm over a minute while standing: no squat counted.
      const drift = Array.from({ length: 60 }, (_, i) => 0.15 * (i / 59));
      expect(feed(c, drift)).toBe(0);
      // Then a real 30 cm squat from the drifted standing height still counts.
      expect(feed(c, [0.15, 0.45, 0.46, 0.15], 60000)).toBe(1);
    });

    it('says stand still, then go down, keep going, counted, and go down again', () => {
      const c = new SquatHeightCounter(0.25);
      const at = (d: number, t: number) => (c.sample(12 - d, t), c.stage);
      expect(at(0, 0)).toBe('settling');
      expect(at(0, 1000)).toBe('settling');
      expect(at(0, 2000)).toBe('go');
      expect(at(0.15, 3000)).toBe('down');
      expect(at(0.3, 4000)).toBe('counted');
      expect(at(0.2, 5000)).toBe('counted'); // still down: stand up first
      expect(at(0, 6000)).toBe('go');
    });

    it('sets the target from calibration with room for error, within limits', () => {
      expect(squatTargetFrom([0.4, 0.42, 0.38])).toBeCloseTo(0.4 * SQUAT_DEPTH_SHARE);
      expect(squatTargetFrom([0.4, 0.05, 0.41])).toBeCloseTo(0.4 * SQUAT_DEPTH_SHARE); // one odd squat ignored
      expect(squatTargetFrom([0.1, 0.1, 0.1])).toBe(SQUAT_DEPTH_RANGE.min);
      expect(squatTargetFrom([1, 1, 1])).toBe(SQUAT_DEPTH_RANGE.max);
    });
  });
});

describe('snooze policy', () => {
  it('is finite', () => {
    const s = new SnoozePolicy(3, 9);
    expect(s.remaining).toBe(3);
    expect([s.snooze(), s.snooze(), s.snooze(), s.snooze()]).toEqual([true, true, true, false]);
    expect(s.canSnooze).toBe(false);
    expect(s.remaining).toBe(0);
  });

  it('label shows remaining', () => {
    const s = new SnoozePolicy(3, 9);
    s.snooze();
    expect(s.buttonLabel).toBe('Snooze · 9 min (2 left)');
  });
});

/** Completes the current round of any tap/number/text puzzle kind. */
function solveRound(s: PuzzleSession) {
  const pz = s.puzzle;
  if (pz.kind === 'math') return s.submitNumber(mathAnswer(pz.problem));
  if (pz.kind === 'phrase') {
    for (const line of pz.problem.phrases.slice(s.tapped.length)) s.submitText(line);
    return;
  }
  if (pz.kind === 'sequence') {
    for (let n = 1; n <= pz.problem.numbers.length; n++) s.tap(pz.problem.numbers.indexOf(n));
    return;
  }
  if (pz.kind === 'scramble') {
    const left = pz.problem.letters.map((l, i) => ({ l, i }));
    for (const ch of pz.problem.word) {
      const at = left.findIndex((x) => x.l === ch);
      s.tap(left[at].i);
      left.splice(at, 1);
    }
    return;
  }
  throw new Error(`solveRound: unsupported ${pz.kind}`);
}

/** One wrong answer for the current puzzle. */
function missOnce(s: PuzzleSession) {
  const pz = s.puzzle;
  if (pz.kind === 'math') s.submitNumber(mathAnswer(pz.problem) + 1);
  else if (pz.kind === 'phrase') s.submitText('zzz');
  else if (pz.kind === 'sequence') s.tap(pz.problem.numbers.indexOf(pz.problem.numbers.length));
  else if (pz.kind === 'scramble') {
    const wrong = pz.problem.letters.findIndex((l) => l !== pz.problem.word[0]);
    s.tap(wrong);
  } else throw new Error(`missOnce: unsupported ${pz.kind}`);
}
