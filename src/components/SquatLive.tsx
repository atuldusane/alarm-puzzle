import { StyleSheet, Text, View } from 'react-native';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { fixed, radius, space } from '@/theme/tokens';
import { Txt } from './primitives';

export type SquatStage = 'settling' | 'go' | 'down' | 'counted';

/**
 * Squat light: tells the person when to go (a big GO DOWN), shows how far down the phone is against
 * the height that counts, and turns green the moment that height is reached.
 */
export function SquatLight({ dropM, targetM, stage, calibrating }: { dropM: number; targetM: number; stage: SquatStage; calibrating?: boolean }) {
  const { c } = useTheme();
  const cm = Math.max(0, Math.round(dropM * 100));
  const target = Math.round(targetM * 100);
  const fill = Math.min(1, Math.max(0, dropM) / targetM);
  const green = stage === 'counted';
  const label =
    stage === 'settling' ? 'Stand still…' : stage === 'go' ? 'GO DOWN' : stage === 'down' ? 'Keep going ↓' : '✓ Counted. Stand up.';
  const detail =
    stage === 'settling'
      ? 'Measuring your standing height'
      : stage === 'go'
        ? calibrating
          ? 'Squat now, as deep as you normally would, and hold'
          : `Squat down now and hold at ${target} cm`
        : stage === 'down'
          ? 'Hold at the bottom until the light turns green'
          : 'All the way up, then wait for GO DOWN';
  return (
    <View style={{ gap: space.sm }} accessible accessibilityLabel={`${label}. ${detail}. ${cm} centimetres down.`} accessibilityLiveRegion="polite">
      <View style={[styles.banner, { backgroundColor: stage === 'go' ? fixed.volt : green ? c.success : c.surfaceRaised }]}>
        <Text
          style={[styles.bannerText, { color: stage === 'go' || green ? fixed.ink : stage === 'settling' ? c.textSecondary : c.textPrimary }]}
          maxFontSizeMultiplier={maxScale.display}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {label}
        </Text>
        <Txt variant="subheadline" color={stage === 'go' || green ? fixed.ink : c.textSecondary} style={styles.center}>{detail}</Txt>
      </View>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={[styles.light, { backgroundColor: green ? c.success : c.surfaceRaised, borderColor: green ? c.success : c.separator }]} />
        <View style={{ flex: 1, gap: space.xs }}>
          <View style={styles.readout}>
            <Text style={[numeric(40), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>{cm}</Text>
            <Txt variant="subheadline" color={c.textSecondary}>/ {target} cm down</Txt>
          </View>
          <View style={[styles.track, { backgroundColor: c.surfaceRaised }]}>
            <View style={[styles.fill, { width: `${fill * 100}%`, backgroundColor: green ? c.success : fixed.popRose }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

/** Small "Beta" tag: squats are still being tuned. */
export function BetaTag({ onPop }: { onPop?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[styles.beta, { borderColor: onPop ? fixed.ink : c.textSecondary }]} accessibilityLabel="Beta">
      <Txt variant="footnote" color={onPop ? fixed.ink : c.textSecondary} style={styles.betaText}>BETA</Txt>
    </View>
  );
}

/** How to do a squat that counts. A real sequence, so numbered. */
export const SQUAT_STEPS = [
  { title: 'Get up and stand', detail: 'Out of bed, feet about shoulder-width apart.' },
  { title: 'Hold the phone at your chest', detail: 'Any way round is fine. Keep it at chest height, not in a pocket or at your side.' },
  { title: 'Wait for GO DOWN, then squat', detail: 'Stand still until the big GO DOWN appears. Then squat and hold at the bottom until the light turns green (1 to 2 seconds).' },
  { title: 'Stand all the way up', detail: 'Then wait for GO DOWN again before the next squat.' },
];

/** How to do jumps that count. A real sequence, so numbered. */
export const JUMP_STEPS = [
  { title: 'Get up and clear some space', detail: 'Out of bed, nothing to trip on around you.' },
  { title: 'Hold the phone at your chest', detail: 'Both hands, any way round.' },
  { title: 'Small jumps on the spot', detail: 'Both feet off the floor, then land softly. Keep going: the clock runs while you jump.' },
];

/** The numbered steps. `compact`: titles only, for the ringing screen. */
export function SquatHowTo({ compact, steps = SQUAT_STEPS }: { compact?: boolean; steps?: { title: string; detail: string }[] }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: compact ? space.xs : space.md }}>
      {steps.map((step, i) => (
        <View key={i} style={styles.step}>
          <View style={[compact ? styles.stepNumSmall : styles.stepNum, { backgroundColor: c.surfaceRaised }]}>
            <Txt variant={compact ? 'footnote' : 'headline'}>{i + 1}</Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant={compact ? 'subheadline' : 'headline'}>{step.title}</Txt>
            {!compact && <Txt variant="subheadline" color={c.textSecondary}>{step.detail}</Txt>}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { minHeight: 120, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: space.xxs, padding: space.lg, borderCurve: 'continuous' },
  bannerText: { fontSize: 44, fontWeight: '900', letterSpacing: 0.5, textAlign: 'center' },
  center: { textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg, borderRadius: radius.lg, borderCurve: 'continuous' },
  light: { width: 72, height: 72, borderRadius: 36, borderWidth: 3 },
  readout: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  beta: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  betaText: { fontWeight: '700', letterSpacing: 0.6, fontSize: 11 },
  step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  stepNum: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepNumSmall: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
