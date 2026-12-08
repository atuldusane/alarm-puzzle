import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CloseIcon } from '@/components/icons';
import { contentColumn, haptic, PrimaryButton, Squish, Txt } from '@/components/primitives';
import { CheckIcon, KindIcon, kindColor } from '@/components/puzzleUI';
import { BetaTag, SQUAT_STEPS, SquatHowTo, SquatLight, type SquatStage } from '@/components/SquatLive';
import { SQUAT_DEPTH_RANGE, SQUAT_DEPTH_SHARE, SquatHeightCounter, squatTargetFrom } from '@/puzzle/puzzleKit';
import { squatProfile, watchHeight } from '@/puzzle/squatProfile';
import { useTheme } from '@/theme/theme';
import { fixed, radius, size, space } from '@/theme/tokens';

/** Squats to calibrate from. */
const REPS = 3;

/** The usual steps, asking for 3 squats at the person's own depth. */
const STEPS = SQUAT_STEPS.map((step, i) =>
  i === 2
    ? { title: 'Wait for GO DOWN, then squat as deep as you normally would', detail: 'Stand still until GO DOWN appears. Squat, hold at the bottom until the light turns green, then stand all the way up. 3 times.' }
    : step,
);

type Phase = 'intro' | 'squatting' | 'done';

/**
 * Calibrate squats: the person does 3 squats; each one's deepest point (from the barometer) is
 * measured, and the height to count is set a bit shallower than their usual, for room for error.
 */
export default function CalibrateSquatsScreen() {
  const { c } = useTheme();
  const [phase, setPhase] = useState<Phase>('intro');
  const [drops, setDrops] = useState<number[]>([]);
  const [live, setLive] = useState<{ dropM: number; stage: SquatStage }>({ dropM: 0, stage: 'settling' });
  const [run, setRun] = useState(0);
  const [recalibrating] = useState(() => squatProfile.get() != null);

  useEffect(() => {
    if (phase !== 'squatting') return;
    // Counts anything past the shallowest allowed height, and measures how deep each one goes.
    const counter = new SquatHeightCounter(SQUAT_DEPTH_RANGE.min);
    const found: number[] = [];
    let deepest = 0;
    let wasHolding = false;
    return watchHeight((altitudeM, atMs) => {
      if (counter.sample(altitudeM, atMs)) haptic.success();
      if (counter.holding) deepest = Math.max(deepest, counter.dropM);
      setLive({ dropM: counter.dropM, stage: counter.stage });
      // Stood back up after a squat that counted: record how deep it went.
      if (wasHolding && !counter.holding) {
        found.push(deepest);
        deepest = 0;
        setDrops([...found]);
        AccessibilityInfo.announceForAccessibility(`Squat ${found.length} of ${REPS} measured`);
        if (found.length >= REPS) {
          squatProfile.set(squatTargetFrom(found));
          setPhase('done');
        }
      }
      wasHolding = counter.holding;
    });
  }, [phase, run]);

  const start = () => {
    setDrops([]);
    setLive({ dropM: 0, stage: 'settling' });
    setRun((r) => r + 1);
    setPhase('squatting');
  };

  const target = squatProfile.get();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['left', 'right', 'bottom']}>
      <View style={[styles.bar, contentColumn]}>
        <View style={styles.titleRow}>
          <Txt variant="title" accessibilityRole="header">{recalibrating ? 'Recalibrate squats' : 'Calibrate squats'}</Txt>
          <BetaTag />
        </View>
        <Squish onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" scaleTo={0.9} style={styles.close}>
          <CloseIcon color={c.textPrimary} />
        </Squish>
      </View>
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]}>
        {phase === 'intro' && (
          <>
            <View style={[styles.art, { backgroundColor: kindColor.squats }]}>
              <KindIcon kind="squats" size={96} />
            </View>
            <Txt variant="body" color={c.textSecondary}>
              UpHype measures how far your phone drops when you squat, using its air-pressure sensor. It learns how deep you go, then counts a squat
              when you reach that height. Takes about 30 seconds.
            </Txt>
            <SquatHowTo steps={STEPS} />
          </>
        )}

        {phase !== 'intro' && (
          <View style={styles.dots} accessible accessibilityLabel={`${Math.min(drops.length, REPS)} of ${REPS} squats measured`}>
            {Array.from({ length: REPS }, (_, i) => {
              const done = i < drops.length;
              return (
                <View key={i} style={[styles.dot, { backgroundColor: done ? c.success : c.surfaceRaised }]}>
                  {done ? <CheckIcon color={fixed.ink} size={22} /> : <Txt variant="headline" color={c.textTertiary}>{i + 1}</Txt>}
                </View>
              );
            })}
          </View>
        )}

        {phase === 'squatting' && (
          <>
            <Txt variant="headline" style={styles.center} accessibilityLiveRegion="polite">
              {drops.length === 0 ? `Squat 1 of ${REPS}` : `Nice. Squat ${drops.length + 1} of ${REPS}`}
            </Txt>
            <SquatLight dropM={live.dropM} targetM={SQUAT_DEPTH_RANGE.min} stage={live.stage} calibrating />
            <Txt variant="footnote" color={c.textTertiary} style={styles.center}>
              Wait for GO DOWN. Then squat as deep as you normally would and hold until the light turns green.
            </Txt>
          </>
        )}

        {phase === 'done' && target != null && (
          <View style={{ gap: space.xs }}>
            <Txt variant="headline">Saved. Squats are tuned to you.</Txt>
            <Txt variant="body" color={c.textSecondary}>
              Your squats went about {Math.round((target / SQUAT_DEPTH_SHARE) * 100)} cm down. A squat now counts at {Math.round(target * 100)} cm, so
              a sleepy, shallower one still counts.
            </Txt>
          </View>
        )}
      </ScrollView>
      <View style={[styles.footer, contentColumn]}>
        {phase === 'intro' && <PrimaryButton label="Start" onPress={start} />}
        {phase === 'squatting' && (
          <Squish onPress={start} accessibilityRole="button" style={styles.textButton}>
            <Txt variant="button" color={c.textSecondary}>Start over</Txt>
          </Squish>
        )}
        {phase === 'done' && (
          <>
            <PrimaryButton label="Done" onPress={() => router.back()} />
            <Squish onPress={start} accessibilityRole="button" style={styles.textButton}>
              <Txt variant="button" color={c.textSecondary}>Recalibrate</Txt>
            </Squish>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: space.md },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  close: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center', marginRight: -space.xs },
  scroll: { gap: space.lg, paddingBottom: space.xl },
  art: { height: 160, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
  dot: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  footer: { gap: space.xs, paddingBottom: space.md },
  textButton: { minHeight: size.minTap, alignItems: 'center', justifyContent: 'center' },
});
