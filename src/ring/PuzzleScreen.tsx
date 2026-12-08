import { useEffect, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { contentColumn, haptic, Txt } from '@/components/primitives';
import { PuzzleChip } from '@/components/puzzleUI';
import { difficultyTitle, hasLevels, MoveKind, StepResult } from '@/puzzle/puzzleKit';
import { useTheme } from '@/theme/theme';
import { motion, size, space } from '@/theme/tokens';
import { ColorsBoard, MathPad, PatternGrid, PhraseInput, ScrambleBoard, SequenceGrid, MoveMeter } from './PuzzleInputs';
import type { RingController, RingSnapshot } from './ringController';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** The puzzle that stops the alarm. Spec: design-system/alarm-clock/pages/ringing-puzzle.md */
export function PuzzleScreen({ ctl, snap }: { ctl: RingController; snap: RingSnapshot }) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();

  /** Bumped on every miss; part of the input's key so it remounts (clears entry / replays pattern). */
  const [misses, setMisses] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const shakeX = useSharedValue(0);
  const dim = useSharedValue(1);
  const badge = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.get() }], opacity: dim.get() }));
  const badgeStyle = useAnimatedStyle(() => ({ opacity: badge.get(), transform: [{ scale: 0.4 + 0.6 * badge.get() }] }));

  const feedback = (result: StepResult) => {
    const now = ctl.getSnapshot();
    switch (result) {
      case 'wrong':
      case 'easedUp': {
        haptic.error();
        setMisses((m) => m + 1);
        if (reduceMotion) {
          dim.set(withSequence(withTiming(0.4, { duration: 120 }), withTiming(1, { duration: 160 })));
        } else {
          shakeX.set(withSequence(...[6, -6, 6, -6, 6, 0].map((x) => withTiming(x, { duration: 45 }))));
        }
        badge.set(withSequence(withSpring(1, motion.bouncy), withTiming(1, { duration: 450 }), withTiming(0, { duration: 200 })));
        const msg = result === 'easedUp' ? 'Made it a little easier.' : 'Not quite. Try again.';
        setNotice(result === 'easedUp' ? msg : null);
        AccessibilityInfo.announceForAccessibility(msg);
        break;
      }
      case 'roundComplete':
        haptic.success();
        setNotice(`Correct. Round ${now.round} of ${now.totalRounds}.`);
        AccessibilityInfo.announceForAccessibility(`Correct. Round ${now.round} of ${now.totalRounds}.`);
        break;
      case 'solved':
        haptic.success();
        break;
      case 'progress':
        haptic.tick();
        break;
    }
  };

  const pz = snap.puzzle;
  const inputKey = `${snap.round}-${snap.difficulty}-${misses}`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} onTouchStart={() => ctl.registerInteraction()}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.scroll, contentColumn]} keyboardShouldPersistTaps="handled" bounces={false}>
          {/* Header: chip, idle ring, round pills */}
          <View style={{ gap: space.md }}>
            <View style={styles.row}>
              <PuzzleChip kinds={[snap.kind]} detail={hasLevels(snap.kind) ? difficultyTitle[snap.difficulty] : undefined} />
              <IdleRing fraction={snap.idleFraction} />
            </View>
            {snap.totalRounds > 1 && (
            <View style={styles.pills} accessible accessibilityLabel={`Round ${snap.round} of ${snap.totalRounds}`}>
              {Array.from({ length: snap.totalRounds }, (_, i) => i + 1).map((i) => (
                <View
                  key={i}
                  style={[
                    styles.pill,
                    { backgroundColor: i < snap.round ? c.success : i === snap.round ? c.volt : c.surfaceRaised },
                  ]}
                />
              ))}
            </View>
            )}
            {notice && (
              <Txt variant="subheadline" color={c.textSecondary}>
                {notice}
              </Txt>
            )}
          </View>

          {/* Puzzle */}
          <Animated.View style={[styles.puzzle, shakeStyle]}>
            <Animated.View style={[styles.badge, { backgroundColor: c.danger }, badgeStyle]} pointerEvents="none">
              <Svg width={22} height={22} viewBox="0 0 24 24">
                <Path d="M6 6l12 12M18 6L6 18" stroke={c.onDanger} strokeWidth={3.2} strokeLinecap="round" />
              </Svg>
            </Animated.View>

            {pz.kind === 'math' && <MathPad key={inputKey} problem={pz.problem} onSubmit={(n) => feedback(ctl.submitNumber(n))} />}
            {pz.kind === 'sequence' && (
              <SequenceGrid key={inputKey} problem={pz.problem} tapped={snap.tapped} onTap={(i) => feedback(ctl.tap(i))} />
            )}
            {pz.kind === 'pattern' && (
              <PatternGrid key={inputKey} problem={pz.problem} tapped={snap.tapped} onTap={(i) => feedback(ctl.tap(i))} />
            )}
            {pz.kind === 'phrase' && (
              <PhraseInput key={inputKey} problem={pz.problem} done={snap.tapped.length} onSubmit={(t) => feedback(ctl.submitText(t))} onTyping={() => ctl.registerInteraction()} />
            )}
            {pz.kind === 'colors' && (
              <ColorsBoard key={inputKey} problem={pz.problem} tapped={snap.tapped} onTap={(i) => feedback(ctl.tap(i))} />
            )}
            {pz.kind === 'scramble' && (
              <ScrambleBoard key={inputKey} problem={pz.problem} tapped={snap.tapped} onTap={(i) => feedback(ctl.tap(i))} />
            )}
            {(pz.kind === 'shake' || pz.kind === 'steps' || pz.kind === 'squats' || pz.kind === 'jumps') && (
              <MoveMeter
                key={inputKey}
                kind={pz.kind}
                problem={pz.problem}
                count={snap.shakes}
                onRep={() => feedback(ctl.rep(pz.kind as MoveKind))}
                onTotal={(n) => feedback(ctl.setReps(pz.kind as MoveKind, n))}
                onCantMove={() => (pz.kind === 'steps' ? ctl.setStepsAvailable(false) : ctl.setMotionAvailable(false))}
              />
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Fills as the user idles; when full, the alarm volume comes back up. */
function IdleRing({ fraction }: { fraction: number }) {
  const { c } = useTheme();
  const r = 15;
  const circ = 2 * Math.PI * r;
  const progress = useSharedValue(fraction);
  useEffect(() => {
    progress.set(withTiming(fraction, { duration: 250 }));
  }, [fraction, progress]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - progress.get()) }));
  const full = fraction >= 1;

  return (
    <View style={styles.ring} accessible accessibilityLabel={full ? 'Alarm volume is back to full' : 'Alarm is quieter while you solve'}>
      <Svg width={36} height={36} viewBox="0 0 36 36">
        <Circle cx={18} cy={18} r={r} stroke={c.surfaceRaised} strokeWidth={4} fill="none" />
        <AnimatedCircle
          cx={18}
          cy={18}
          r={r}
          stroke={c.volt}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={props}
          transform="rotate(-90 18 18)"
        />
        <Path d="M12 15.5h3l4-3.5v12l-4-3.5h-3z" fill={c.textSecondary} />
        <Path
          d={full ? 'M21.5 15a4 4 0 010 6M23.5 13a7 7 0 010 10' : 'M21.5 15.5a3.5 3.5 0 010 5'}
          stroke={c.textSecondary}
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // Header pinned to the top, puzzle anchored to the bottom so keys sit in the thumb zone.
  scroll: { flexGrow: 1, paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: space.lg, gap: space.xl },
  puzzle: { marginTop: 'auto' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pills: { flexDirection: 'row', gap: space.xs },
  pill: { flex: 1, height: 8, borderRadius: 4 },
  ring: { minWidth: size.minTap, minHeight: size.minTap, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -22,
    alignSelf: 'center',
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
