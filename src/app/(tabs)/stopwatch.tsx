import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { contentColumn, haptic, PrimaryButton, SecondaryButton, Txt } from '@/components/primitives';
import { elapsed, formatElapsed, isRunning, splits, stopwatch, useStopwatch } from '@/stopwatch/stopwatch';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { space } from '@/theme/tokens';

/** Re-renders ~30×/s while running and on screen; idle otherwise. */
function useTicking(active: boolean) {
  const [now, setNow] = useState(Date.now);
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      if (!active) return;
      const id = setInterval(() => setNow(Date.now()), 33);
      return () => clearInterval(id);
    }, [active]),
  );
  return now;
}

export default function StopwatchScreen() {
  const { c } = useTheme();
  const s = useStopwatch();
  const running = isRunning(s);
  const now = useTicking(running);
  const total = elapsed(s, now);
  const started = running || total > 0;

  const laps = splits(s.laps);
  const best = laps.length >= 3 ? Math.min(...laps) : null;
  const worst = laps.length >= 3 ? Math.max(...laps) : null;
  /** The lap in progress: time since the last lap press. */
  const current = total - (s.laps.at(-1) ?? 0);

  const toggle = () => {
    haptic.press();
    if (running) stopwatch.pause();
    else stopwatch.start();
  };
  const secondary = () => {
    haptic.tick();
    if (running) stopwatch.lap();
    else stopwatch.reset();
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      <View style={[styles.top, contentColumn]}>
        <Txt variant="display" accessibilityRole="header">Stopwatch</Txt>
        <View style={styles.clock} accessible accessibilityRole="timer" accessibilityLabel={formatElapsed(total)}>
          <Text
            style={[numeric(64, '300'), { color: running ? c.voltText : c.textPrimary }]}
            maxFontSizeMultiplier={maxScale.numeric}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatElapsed(total)}
          </Text>
        </View>
        <View style={styles.buttons}>
          <View style={styles.button}>
            <SecondaryButton label={running ? 'Lap' : 'Reset'} onPress={secondary} disabled={!started} />
          </View>
          <View style={styles.button}>
            <PrimaryButton label={running ? 'Stop' : started ? 'Resume' : 'Start'} onPress={toggle} />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.laps, contentColumn]}>
        {started && laps.length > 0 && <LapRow n={laps.length + 1} time={current} color={c.textSecondary} />}
        {laps
          .map((t, i) => ({ t, n: i + 1 }))
          .reverse()
          .map(({ t, n }) => (
            <Animated.View key={n} entering={n === laps.length ? FadeInDown.duration(160) : undefined}>
              <LapRow n={n} time={t} color={t === best ? c.success : t === worst ? c.danger : c.textPrimary} note={t === best ? 'Fastest' : t === worst ? 'Slowest' : undefined} />
            </Animated.View>
          ))}
        {!started && (
          <Txt color={c.textSecondary} style={styles.center}>
            Tap Start, then Lap to split. Keeps counting when you leave the app.
          </Txt>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function LapRow({ n, time, color, note }: { n: number; time: number; color: string; note?: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.lap, { borderBottomColor: c.separator }]} accessible accessibilityLabel={`Lap ${n}, ${formatElapsed(time)}${note ? `, ${note}` : ''}`}>
      <View style={styles.lapName}>
        <Txt variant="headline" color={color}>Lap {n}</Txt>
        {note && <Txt variant="footnote" color={c.textSecondary}>{note}</Txt>}
      </View>
      <Text style={[numeric(20, '600'), { color }]} maxFontSizeMultiplier={maxScale.numeric}>{formatElapsed(time)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { paddingHorizontal: space.md, paddingTop: space.lg, gap: space.xl },
  clock: { alignItems: 'center', paddingVertical: space.lg },
  buttons: { flexDirection: 'row', gap: space.sm },
  button: { flex: 1 },
  laps: { paddingHorizontal: space.md, paddingTop: space.lg, paddingBottom: space.xxxl },
  lap: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
  center: { textAlign: 'center', paddingTop: space.xl },
  lapName: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
});
