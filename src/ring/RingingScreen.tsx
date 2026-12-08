import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { contentColumn, PrimaryButton, SecondaryButton, Squish, Txt } from '@/components/primitives';
import { VoltBlob } from '@/components/stickers';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { layout, radius, size, space } from '@/theme/tokens';
import { snoozeChoices } from '@/alarms/alarmStore';
import { splitTime } from '@/alarms/format';
import { useNow } from '@/hooks/useNow';
import type { RingController, RingSnapshot } from './ringController';

const BLOB_RATIO = 0.86;
const BLOB_MAX = 360;

/**
 * Full-screen ringing state. Spec: design-system/alarm-clock/pages/ringing-puzzle.md
 * Portrait stacks clock over buttons; landscape (MASTER §5) puts them side by side so the
 * stop button is always on screen.
 */
export function RingingScreen({ ctl, snap }: { ctl: RingController; snap: RingSnapshot }) {
  const { c } = useTheme();
  const now = useNow();
  const [picking, setPicking] = useState(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { time, period, spoken } = splitTime(now);
  const gentle = ctl.alarm.gentle;
  const digitColor = gentle ? c.volt : c.ink;
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);

  const landscape = width > height;
  const usableW = Math.min(width - insets.left - insets.right, landscape ? Infinity : layout.maxContent) - space.md * 2;
  const usableH = height - insets.top - insets.bottom - space.md * 2;
  // Landscape: the clock takes half the width and must fit the height.
  const blobW = landscape
    ? Math.min((usableW - space.xl) / 2, usableH / BLOB_RATIO, BLOB_MAX)
    : Math.min(usableW, BLOB_MAX);
  const blobH = blobW * BLOB_RATIO;

  const heading = (
    <View style={styles.heading}>
      <Txt variant="display" style={styles.center} accessibilityRole="header" numberOfLines={2}>
        {ctl.alarm.label}
      </Txt>
      <Txt variant="headline" color={c.textSecondary} style={styles.center}>
        {today}
      </Txt>
    </View>
  );

  const clock = (
    <View style={[styles.clock, { minHeight: blobH }, landscape && styles.half]} accessible accessibilityLabel={spoken}>
      {!gentle && (
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.blobCenter}>
            <VoltBlob width={blobW} height={blobH} />
          </View>
        </View>
      )}
      <Text
        style={[numeric(landscape ? Math.min(104, blobH * 0.42) : 104), { color: digitColor }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={maxScale.numeric}
      >
        {time}
      </Text>
      {period && (
        <Txt variant="headline" color={digitColor}>
          {period}
        </Txt>
      )}
    </View>
  );

  const actions = (
    <View style={styles.actions}>
      <PrimaryButton label={ctl.alarm.requirePuzzle ? 'Solve to stop' : 'Stop'} onPress={() => ctl.beginPuzzle()} />
      {snap.snooze.canSnooze ? (
        <>
          {/* The alarm's own snooze length: one tap. */}
          <SecondaryButton label={snap.snooze.buttonLabel} onPress={() => ctl.snoozeNow()} />
          {/* Any other length, each showing when it rings again. */}
          {picking ? (
            <View style={styles.snoozeRow}>
              {snoozeChoices(ctl.alarm.snoozeMinutes).map((m) => {
                const at = splitTime(new Date(now.getTime() + m * 60_000));
                return (
                  <Squish
                    key={m}
                    onPress={() => ctl.snoozeNow(m)}
                    accessibilityRole="button"
                    accessibilityLabel={`Snooze until ${at.spoken}, ${m} minutes`}
                    outerStyle={styles.snoozeSlot}
                    style={[styles.snoozeButton, { backgroundColor: c.surfaceRaised }]}
                  >
                    <Txt variant="headline" style={styles.tabular} numberOfLines={1} adjustsFontSizeToFit>{at.time}</Txt>
                    <Txt variant="footnote" color={c.textSecondary}>{m} min</Txt>
                  </Squish>
                );
              })}
            </View>
          ) : (
            <Squish onPress={() => setPicking(true)} accessibilityRole="button" accessibilityHint="Shows other snooze lengths" style={styles.noSnooze}>
              <Txt variant="button" color={c.textSecondary}>Snooze until…</Txt>
            </Squish>
          )}
        </>
      ) : (
        <View style={styles.noSnooze}>
          <Txt variant="subheadline" color={c.textTertiary}>
            No snoozes left
          </Txt>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      {landscape ? (
        <View style={styles.landscape}>
          {clock}
          <View style={[styles.half, styles.side]}>
            {heading}
            {actions}
          </View>
        </View>
      ) : (
        <View style={[styles.portrait, contentColumn]}>
          <View style={styles.top}>
            {heading}
            {clock}
          </View>
          <View style={styles.bottom}>{actions}</View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: space.md },
  portrait: { flex: 1 },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl, paddingBottom: space.xl },
  bottom: { paddingBottom: space.md },
  landscape: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xl, paddingVertical: space.md },
  half: { flex: 1 },
  side: { justifyContent: 'center', gap: space.lg, maxWidth: 420 },
  heading: { alignItems: 'center', gap: space.xxs },
  center: { textAlign: 'center' },
  clock: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  blobCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: space.sm },
  noSnooze: { minHeight: size.button, alignItems: 'center', justifyContent: 'center' },
  snoozeRow: { flexDirection: 'row', gap: space.xs },
  snoozeSlot: { flex: 1 },
  snoozeButton: { minHeight: size.button, paddingHorizontal: space.xxs, borderRadius: radius.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
});
