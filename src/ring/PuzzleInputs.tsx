import { Accelerometer, Pedometer } from 'expo-sensors';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { haptic, PrimaryButton, Squish, Txt } from '@/components/primitives';
import { CheckIcon as Check, kindColor } from '@/components/puzzleUI';
import {
  ColorName,
  ColorsProblem,
  MathProblem,
  mathPrompt,
  mathSpoken,
  PatternProblem,
  PhraseProblem,
  ScrambleProblem,
  SequenceProblem,
  MoveKind,
  MoveProblem,
  ShakeDetector,
  SquatHeightCounter,
  ActiveTimer,
  isTimedMove,
  JumpDetector,
  TimedMove,
} from '@/puzzle/puzzleKit';
import { squatProfile, watchHeight } from '@/puzzle/squatProfile';
import { JUMP_STEPS, SquatHowTo, SquatLight, type SquatStage } from '@/components/SquatLive';
import { maxScale, numeric, type, useTheme } from '@/theme/theme';
import { fixed, layout, radius, size, space } from '@/theme/tokens';

// MARK: Shared bits

/** Height the puzzle screen spends above the input: padding, chip + idle ring, round pills, a notice line. */
const SCREEN_CHROME = 150;
/** Smallest key or tile: above both platforms' touch minimum with room for a groggy thumb. */
const MIN_CELL = 56;

/**
 * Row height for a grid of keys/tiles so the whole grid fits on screen without scrolling:
 * the smaller of a square cell and an even share of the height left after `above` (the puzzle's
 * own title / prompt). Never below MIN_CELL; never above `max`.
 */
function useCellHeight(columns: number, rows: number, above: number, max = Infinity) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const contentW = Math.min(width - insets.left - insets.right, layout.maxContent) - space.md * 2;
  const square = (contentW - space.sm * (columns - 1)) / columns;
  const fit = (height - insets.top - insets.bottom - SCREEN_CHROME - above - space.sm * (rows - 1)) / rows;
  return Math.round(Math.max(MIN_CELL, Math.min(square, fit, max)));
}

const useLandscape = () => {
  const { width, height } = useWindowDimensions();
  return width > height;
};

function DeleteIcon({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24">
      <Path d="M9 5h10a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7z" stroke={color} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
      <Path d="M12 9.5l5 5M17 9.5l-5 5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

function Grid({ columns, children }: { columns: number; children: React.ReactNode[] }) {
  const rows: React.ReactNode[][] = [];
  children.forEach((child, i) => {
    if (i % columns === 0) rows.push([]);
    rows[rows.length - 1].push(child);
  });
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((cell, i) => (
            <View key={i} style={{ flex: 1 }}>{cell}</View>
          ))}
          {Array.from({ length: columns - row.length }, (_, i) => <View key={`pad${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

// MARK: Math keypad

/** Remounted (via key) on every miss / new problem, which clears the entry. */
export function MathPad({ problem, onSubmit }: { problem: MathProblem; onSubmit: (n: number) => void }) {
  const { c } = useTheme();
  const [entry, setEntry] = useState('');
  const keyHeight = useCellHeight(3, 4, 168, size.puzzleKey);

  const append = (d: number) => {
    haptic.tick();
    setEntry((e) => (e.length >= 4 ? e : e + d));
  };

  type Key = { id: string; a11y: string; onPress: () => void; digit?: number; icon?: 'delete' | 'submit'; disabled?: boolean };
  const keys: Key[] = [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ id: `${n}`, a11y: `${n}`, digit: n, onPress: () => append(n) })),
    { id: 'del', a11y: 'Delete', icon: 'delete', onPress: () => setEntry((e) => e.slice(0, -1)) },
    { id: '0', a11y: '0', digit: 0, onPress: () => append(0) },
    { id: 'ok', a11y: 'Submit answer', icon: 'submit', disabled: entry === '', onPress: () => onSubmit(Number(entry)) },
  ];

  return (
    <View style={{ gap: space.xl }}>
      <View style={{ gap: space.sm }}>
        <Text
          style={[numeric(52), { color: c.textPrimary, textAlign: 'center' }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={maxScale.numeric}
          accessibilityLabel={mathSpoken(problem)}
        >
          {mathPrompt(problem)} =
        </Text>
        <View style={[styles.answer, { backgroundColor: c.surface }]} accessible accessibilityLabel={entry ? `Your answer, ${entry}` : 'No answer yet'}>
          <Text style={[numeric(44), { color: entry ? c.textPrimary : c.textTertiary }]} maxFontSizeMultiplier={maxScale.numeric}>
            {entry || '?'}
          </Text>
        </View>
      </View>

      <Grid columns={3}>
        {keys.map((k) => (
          <Squish
            key={k.id}
            onPress={k.onPress}
            disabled={k.disabled}
            hapticOnPress={false}
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel={k.a11y}
            accessibilityState={{ disabled: k.disabled }}
            style={[styles.key, { height: keyHeight, backgroundColor: k.icon === 'submit' ? c.volt : c.surfaceRaised }]}
          >
            {k.digit !== undefined ? (
              <Text style={[numeric(32), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>{k.digit}</Text>
            ) : k.icon === 'delete' ? (
              <DeleteIcon color={c.textPrimary} />
            ) : (
              <Check color={c.onVolt} size={30} />
            )}
          </Squish>
        ))}
      </Grid>
    </View>
  );
}

// MARK: Sequence (tap 1 → n)

export function SequenceGrid({ problem, tapped, onTap }: { problem: SequenceProblem; tapped: readonly number[]; onTap: (i: number) => void }) {
  const n = problem.numbers.length;
  // Landscape trades rows for columns so the grid fits the short side.
  const columns = useLandscape() ? Math.ceil(n / 2) : problem.columns;
  const tileHeight = useCellHeight(columns, Math.ceil(n / columns), 40);
  return (
    <View style={{ gap: space.md }}>
      <Txt variant="title" accessibilityRole="header">Tap 1 → {n}</Txt>
      <Grid columns={columns}>
        {problem.numbers.map((n, i) => {
          const done = tapped.includes(i);
          return (
            <Squish
              key={`${n}-${i}`}
              onPress={() => onTap(i)}
              disabled={done}
              dimWhenDisabled={false}
              hapticOnPress={false}
              scaleTo={0.93}
              accessibilityRole="button"
              accessibilityLabel={`Tile ${n}`}
              accessibilityState={{ selected: done, disabled: done }}
              style={[styles.tile, { height: tileHeight, backgroundColor: done ? fixed.popMint : fixed.popSky }]}
            >
              <Text style={[numeric(40), { color: fixed.ink }]} maxFontSizeMultiplier={maxScale.numeric}>{n}</Text>
              {done && <View style={styles.tileCheck}><Check /></View>}
            </Squish>
          );
        })}
      </Grid>
    </View>
  );
}

// MARK: Pattern memory

/** Remounted (via key) on every miss / new problem, which replays the pattern. */
export function PatternGrid({ problem, tapped, onTap }: { problem: PatternProblem; tapped: readonly number[]; onTap: (i: number) => void }) {
  const { c } = useTheme();
  const [showing, setShowing] = useState(true);
  const tileHeight = useCellHeight(problem.columns, Math.ceil(problem.tileCount / problem.columns), 40);

  useEffect(() => {
    const id = setTimeout(() => setShowing(false), 1200 + 400 * problem.lit.length);
    return () => clearTimeout(id);
  }, [problem]);

  return (
    <View style={{ gap: space.md }}>
      <Txt variant="title" accessibilityRole="header" accessibilityLiveRegion="polite">
        {showing ? 'Remember these' : 'Now tap them'}
      </Txt>
      <Grid columns={problem.columns}>
        {Array.from({ length: problem.tileCount }, (_, i) => {
          const lit = showing ? problem.lit.includes(i) : tapped.includes(i);
          return (
            <Squish
              key={i}
              onPress={() => onTap(i)}
              disabled={showing}
              dimWhenDisabled={false}
              hapticOnPress={false}
              scaleTo={0.93}
              accessibilityRole="button"
              accessibilityLabel={`Tile ${i + 1}`}
              accessibilityState={{ selected: lit }}
              style={[styles.tile, { height: tileHeight, backgroundColor: lit ? fixed.popCoral : c.surfaceRaised }]}
            >
              {!showing && lit && <Check size={28} />}
            </Squish>
          );
        })}
      </Grid>
    </View>
  );
}

// MARK: Affirmations (type the line)

/**
 * Several affirmations typed one after another; `done` = lines finished this round.
 * Remounted (via key) on every miss / new problem, which clears the text; a finished line also
 * clears it and keeps the keyboard up for the next one.
 */
/** `onTyping`: each keystroke counts as activity, so the alarm stays quiet while they type. */
export function PhraseInput({ problem, done, onSubmit, onTyping }: { problem: PhraseProblem; done: number; onSubmit: (t: string) => void; onTyping?: () => void }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [shownStep, setShownStep] = useState(done);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const total = problem.phrases.length;
  const step = Math.min(done, total - 1);
  const line = problem.phrases[step];
  // Each line is written `repeat` times in a row.
  const repeat = Math.max(1, problem.repeat);
  const lines = Math.ceil(total / repeat);
  const lineNo = Math.floor(step / repeat) + 1;
  const time = (step % repeat) + 1;
  const heading = lines > 1 ? `Affirmation ${lineNo} of ${lines}` : 'Type your affirmation';
  const timeLabel = repeat > 1 ? (time === 1 ? `Write it ${repeat} times` : `Again: ${time} of ${repeat}`) : null;

  // Next line: start with an empty box (adjusting state during render, not in an effect).
  if (shownStep !== done) {
    setShownStep(done);
    setText('');
  }

  useEffect(() => {
    const id = setTimeout(() => input.current?.focus(), 350);
    return () => clearTimeout(id);
  }, []);

  const submit = () => onSubmit(text);

  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <Txt variant="title" accessibilityRole="header" accessibilityLiveRegion="polite">
          {heading}
        </Txt>
        {timeLabel && <Txt variant="subheadline" color={c.textSecondary} accessibilityLiveRegion="polite">{timeLabel}</Txt>}
        {total > 1 && (
          <View style={styles.lineDots} aria-hidden>
            {problem.phrases.map((p, i) => (
              <View key={i} style={[styles.lineDot, { backgroundColor: i < done ? fixed.popBubble : i === step ? c.textPrimary : c.surfaceRaised }]} />
            ))}
          </View>
        )}
      </View>
      <View style={[styles.phraseCard, { backgroundColor: fixed.popBubble }]}>
        <Text style={[numeric(28, '600'), { color: fixed.ink, fontVariant: undefined }]} maxFontSizeMultiplier={maxScale.display}>
          {line}
        </Text>
      </View>
      <Pressable onPress={() => input.current?.focus()} accessible={false}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={(t) => {
            setText(t);
            onTyping?.();
          }}
          onSubmitEditing={submit}
          placeholder="Type it here"
          placeholderTextColor={c.textTertiary}
          autoCapitalize="sentences"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType={done + 1 < total ? 'next' : 'done'}
          submitBehavior="submit"
          accessibilityLabel="Affirmation"
          accessibilityHint={`Type: ${line}`}
          style={[type.body, styles.input, { backgroundColor: c.surfaceRaised, color: c.textPrimary }]}
        />
      </Pressable>
      <PrimaryButton label={done + 1 < total ? 'Next' : 'Submit'} onPress={submit} disabled={text.trim() === ''} />
    </View>
  );
}

// MARK: Colors (Stroop)

const colorHex: Record<ColorName, string> = {
  purple: fixed.popLilac,
  orange: fixed.popCoral,
  blue: fixed.popSky,
  pink: fixed.popBubble,
  green: fixed.popMint,
  yellow: fixed.popSun,
};

const colorLabel = (name: ColorName) => name.charAt(0).toUpperCase() + name.slice(1);

export function ColorsBoard({ problem, tapped, onTap }: { problem: ColorsProblem; tapped: readonly number[]; onTap: (i: number) => void }) {
  const { c } = useTheme();
  const step = Math.min(tapped.length, problem.items.length - 1);
  const item = problem.items[step];
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.xxs }}>
        <Txt variant="title" accessibilityRole="header">Tap the ink colour</Txt>
        <Txt variant="subheadline" color={c.textSecondary}>Not what the word says. {step + 1} of {problem.items.length}</Txt>
      </View>
      <View style={[styles.colorsWord, { backgroundColor: c.surface }]}>
        <Text
          key={step}
          style={[numeric(56), { color: colorHex[item.ink], fontVariant: undefined }]}
          maxFontSizeMultiplier={maxScale.numeric}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {item.word.toUpperCase()}
        </Text>
      </View>
      <Grid columns={problem.options.length > 4 ? 3 : 2}>
        {problem.options.map((name, i) => (
          <Squish
            key={name}
            onPress={() => onTap(i)}
            hapticOnPress={false}
            scaleTo={0.93}
            accessibilityRole="button"
            accessibilityLabel={colorLabel(name)}
            style={[styles.swatch, { backgroundColor: colorHex[name] }]}
          >
            <Txt variant="headline" color={fixed.ink}>{colorLabel(name)}</Txt>
          </Squish>
        ))}
      </Grid>
    </View>
  );
}

// MARK: Unscramble

export function ScrambleBoard({ problem, tapped, onTap }: { problem: ScrambleProblem; tapped: readonly number[]; onTap: (i: number) => void }) {
  const { c } = useTheme();
  const n = problem.word.length;
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="title" accessibilityRole="header">Unscramble it</Txt>
      <View style={styles.slots} accessible accessibilityLabel={`${tapped.length} of ${n} letters placed`}>
        {Array.from({ length: n }, (_, k) => {
          const filled = k < tapped.length;
          return (
            <View key={k} style={[styles.slot, { borderColor: filled ? fixed.popPeach : c.separator }]}>
              <Text style={[numeric(26), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>
                {filled ? problem.letters[tapped[k]].toUpperCase() : ''}
              </Text>
            </View>
          );
        })}
      </View>
      <Grid columns={n > 6 ? 4 : n === 4 ? 2 : 3}>
        {problem.letters.map((l, i) => {
          const used = tapped.includes(i);
          return (
            <Squish
              key={i}
              onPress={() => onTap(i)}
              disabled={used}
              hapticOnPress={false}
              scaleTo={0.93}
              accessibilityRole="button"
              accessibilityLabel={`Letter ${l}`}
              accessibilityState={{ disabled: used }}
              style={[styles.letter, { backgroundColor: used ? c.surfaceRaised : fixed.popPeach }]}
            >
              <Text style={[numeric(32), { color: used ? c.textTertiary : fixed.ink }]} maxFontSizeMultiplier={maxScale.numeric}>
                {l.toUpperCase()}
              </Text>
            </Squish>
          );
        })}
      </Grid>
    </View>
  );
}

// MARK: Movement (shake, steps, squats, jumps)

/** How long one step / jump keeps the clock running. The step counter reports in bursts every few seconds. */
const TIMED_GRACE_MS: Record<TimedMove, number> = { steps: 4000, jumps: 2000 };

const MOVE_COPY: Record<MoveKind, { title: string; unit: string; units: string; hint?: string }> = {
  shake: { title: 'Shake your phone', unit: 'shake', units: 'shakes' },
  steps: { title: 'Get up and walk', unit: 'second', units: 'seconds', hint: 'Keep your phone with you. The clock runs while you walk.' },
  squats: { title: 'Squat it out', unit: 'squat', units: 'squats' },
  jumps: { title: 'Jump it out', unit: 'second', units: 'seconds' },
};

/**
 * Counts movement toward the target. Shake reads the accelerometer, squats the barometer (height); steps read the
 * step counter (a running total). `onCantMove`: the visible alternative (switches to math).
 */
export function MoveMeter({
  kind,
  problem,
  count,
  onRep,
  onTotal,
  onCantMove,
}: {
  kind: MoveKind;
  problem: MoveProblem;
  count: number;
  onRep: () => void;
  onTotal: (total: number) => void;
  onCantMove: () => void;
}) {
  const { c } = useTheme();
  const rep = useRef(onRep);
  // Squats count by height: the calibrated height, or the default.
  const squatTarget = useMemo(() => squatProfile.target(), []);
  const [squat, setSquat] = useState<{ dropM: number; stage: SquatStage }>({ dropM: 0, stage: 'settling' });
  const total = useRef(onTotal);
  useEffect(() => {
    rep.current = onRep;
    total.current = onTotal;
  });
  // Walking / jumping: seconds of moving. Paused shows when they've stopped.
  const timed = isTimedMove(kind);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (timed) {
      const timer = new ActiveTimer(TIMED_GRACE_MS[kind]);
      const tick = setInterval(() => {
        const now = Date.now();
        setMoving(timer.isMoving(now));
        total.current(Math.floor(timer.tick(now)));
      }, 250);
      if (kind === 'steps') {
        let last = 0;
        const sub = Pedometer.watchStepCount(({ steps }) => {
          if (steps > last) timer.moved(Date.now());
          last = Math.max(last, steps);
        });
        return () => {
          clearInterval(tick);
          sub.remove();
        };
      }
      const detector = new JumpDetector();
      Accelerometer.setUpdateInterval(20);
      const sub = Accelerometer.addListener(({ x, y, z }) => {
        const now = Date.now();
        if (detector.sample(x, y, z, now)) {
          haptic.success(); // feel each jump count without looking
          timer.moved(now);
        }
      });
      return () => {
        clearInterval(tick);
        sub.remove();
      };
    }
    if (kind === 'squats') {
      const counter = new SquatHeightCounter(squatTarget);
      return watchHeight((altitudeM, atMs) => {
        const counted = counter.sample(altitudeM, atMs);
        setSquat({ dropM: counter.dropM, stage: counter.stage });
        if (counted) {
          haptic.success(); // you can feel it counted without looking
          rep.current();
        }
      });
    }
    const detector = new ShakeDetector();
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      if (detector.sample(x, y, z, Date.now())) rep.current();
    });
    return () => sub.remove();
  }, [kind, timed, squatTarget]);

  const copy = MOVE_COPY[kind];
  const left = Math.max(0, problem.target - count);
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.xxs }}>
        <Txt variant="title" accessibilityRole="header">{copy.title}</Txt>
        {kind === 'squats' ? <SquatHowTo compact /> : kind === 'jumps' ? <SquatHowTo compact steps={JUMP_STEPS} /> : copy.hint && <Txt variant="subheadline" color={c.textSecondary}>{copy.hint}</Txt>}
      </View>
      <View
        style={[styles.shakeCard, { backgroundColor: c.surface }]}
        accessible
        accessibilityLabel={`${left} ${left === 1 ? copy.unit : copy.units} to go`}
        accessibilityLiveRegion="polite"
      >
        <Text style={[numeric(96), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>{left}</Text>
        <Txt variant="headline" color={c.textSecondary}>
          {left === 1 ? copy.unit : copy.units} to go{timed && count < problem.target ? (moving ? '' : ` · ${kind === 'steps' ? 'start walking' : 'start jumping'}`) : ''}
        </Txt>
        <Txt variant="footnote" color={c.textTertiary} style={styles.tabular}>{Math.min(count, problem.target)} / {problem.target}{timed ? ' sec' : ''}</Txt>
      </View>
      <View style={[styles.track, { backgroundColor: c.surfaceRaised }]}>
        <View style={[styles.fill, { width: `${Math.min(100, (100 * count) / problem.target)}%`, backgroundColor: kindColor[kind] }]} />
      </View>
      {kind === 'squats' && <SquatLight dropM={squat.dropM} targetM={squatTarget} stage={squat.stage} />}
      <Squish onPress={onCantMove} hapticOnPress={false} accessibilityRole="button" style={styles.cantShake}>
        <Txt variant="subheadline" color={c.textSecondary}>Can’t do this right now? Do math instead</Txt>
      </Squish>
    </View>
  );
}

const styles = StyleSheet.create({
  colorsWord: { minHeight: 120, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md, borderCurve: 'continuous' },
  swatch: { minHeight: size.puzzleKey, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  slots: { flexDirection: 'row', justifyContent: 'center', gap: space.xxs },
  slot: { flex: 1, maxWidth: 48, aspectRatio: 0.85, borderBottomWidth: 3, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: space.xxs },
  letter: { minHeight: size.puzzleKey, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  shakeCard: { minHeight: 200, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  cantShake: { minHeight: size.minTap, alignItems: 'center', justifyContent: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  track: { height: 16, borderRadius: 8, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8 },
  answer: { minHeight: 72, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  key: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  tile: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  tileCheck: { position: 'absolute', top: space.xs, right: space.xs },
  lineDots: { flexDirection: 'row', gap: space.xxs },
  lineDot: { flex: 1, height: 6, borderRadius: 3 },
  phraseCard: { padding: space.lg, borderRadius: radius.lg, borderCurve: 'continuous' },
  input: { minHeight: 56, borderRadius: radius.sm, paddingHorizontal: space.md },
});
