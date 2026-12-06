import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, contentColumn, SecondaryButton, Txt } from '@/components/primitives';
import { ConfettiBurst, Snooz } from '@/components/stickers';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { splitTime } from '@/alarms/format';
import { motion, space } from '@/theme/tokens';

export function GoodMorningScreen({ onDone }: { onDone: () => void }) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    pop.set(withSpring(1, motion.bouncy));
    // Closes itself after 5s, except with a screen reader running: no time limit while it is read out.
    let id: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then((on) => {
        if (!on && !cancelled) id = setTimeout(onDone, 5000);
      });
    return () => {
      cancelled = true;
      if (id) clearTimeout(id);
    };
  }, [onDone, pop]);

  const mascot = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * pop.get() }, { rotate: `${8 - 12 * pop.get()}deg` }],
  }));

  const [today] = useState(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()));

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      {/* Scrolls when the screen is short (landscape); the whole surface stays one tap target. */}
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]} bounces={false}>
        <Pressable
          style={styles.fill}
          onPress={onDone}
          accessibilityRole="button"
          accessibilityLabel={`Good morning. ${today}. Alarm off.`}
          accessibilityHint="Closes this screen"
        >
          <View style={styles.center}>
            <View style={styles.hero}>
              <ConfettiBurst />
              <Animated.View style={mascot}>
                <Snooz mood="awake" size={160} />
              </Animated.View>
            </View>
            <Txt variant="display" style={styles.text} accessibilityRole="header">
              Good morning
            </Txt>
            <Card style={styles.card}>
              <Txt variant="headline">{today}</Txt>
              <Txt variant="subheadline" color={c.textSecondary}>
                Alarm off. Have a good day.
              </Txt>
            </Card>
          </View>
          <Txt variant="footnote" color={c.textSecondary} style={styles.text}>
            Tap anywhere to continue
          </Txt>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export function SnoozedScreen({ minutes, remaining, onDone }: { minutes: number; remaining: number; onDone: () => void }) {
  const { c } = useTheme();
  const [at] = useState(() => new Date(Date.now() + minutes * 60_000));
  const { time, period, spoken } = splitTime(at);
  const left = remaining === 0 ? 'No snoozes left' : `${remaining} snooze${remaining === 1 ? '' : 's'} left`;
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]} bounces={false}>
        <View style={styles.center}>
          <Snooz mood="sleepy" size={120} />
          <View style={styles.snoozeInfo} accessible accessibilityLabel={`Snoozed. Rings again at ${spoken}. ${left}.`}>
            <Txt variant="display" accessibilityRole="header">Snoozed until</Txt>
            <View style={styles.snoozeTime}>
              <Text style={[numeric(72), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric} numberOfLines={1} adjustsFontSizeToFit>
                {time}
              </Text>
              {period && <Txt variant="title" color={c.textSecondary}>{period}</Txt>}
            </View>
            <Txt color={c.textSecondary}>{left}</Txt>
          </View>
        </View>
        <SecondaryButton label="Done" onPress={onDone} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: space.md, paddingVertical: space.md, gap: space.xl },
  fill: { flexGrow: 1, gap: space.xl },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl },
  hero: { width: 240, height: 200, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center' },
  card: { alignSelf: 'stretch', gap: space.xs },
  snoozeInfo: { alignItems: 'center', gap: space.xs },
  snoozeTime: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
});
