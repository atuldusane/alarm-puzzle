import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayInitial, dayName, WEEK } from '@/alarms/format';
import { useTheme } from '@/theme/theme';
import { radius, size, space } from '@/theme/tokens';
import { ChevronIcon } from './icons';
import { haptic, PrimaryButton, SecondaryButton, Squish, Txt } from './primitives';

type Props = {
  visible: boolean;
  /** The day shown as selected when the sheet opens. */
  value: Date;
  /** Days before this are greyed out. */
  minDate: Date;
  onSelect: (day: Date) => void;
  onClose: () => void;
};

/** A bottom sheet with a month calendar for picking the day an alarm rings. */
export function DatePickerSheet({ visible, value, minDate, onSelect, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* Mounted only while open, so each opening starts from the alarm's current date. */}
      {visible && <Sheet value={value} minDate={minDate} onSelect={onSelect} onClose={onClose} />}
    </Modal>
  );
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** Weeks covering `month`, starting Sunday. */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function Sheet({ value, minDate, onSelect, onClose }: Omit<Props, 'visible'>) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const min = startOfDay(minDate);
  const today = startOfDay(new Date());
  const [picked, setPicked] = useState(() => startOfDay(value < min ? min : value));
  const [month, setMonth] = useState(() => new Date(picked.getFullYear(), picked.getMonth(), 1));

  const canGoBack = month > new Date(min.getFullYear(), min.getMonth(), 1);
  const shift = (by: number) => {
    haptic.tick();
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  };
  const pick = (d: Date) => {
    haptic.tick();
    setPicked(d);
    if (d.getMonth() !== month.getMonth()) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const monthTitle = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(month);
  const pickedTitle = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(picked);

  return (
    <View style={styles.root}>
      <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close calendar" />
      <Animated.View
        entering={SlideInDown.springify().damping(22).stiffness(220)}
        style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + space.lg }]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: c.separator }]} />

        <Txt variant="title" accessibilityRole="header" accessibilityLiveRegion="polite">Ring on {pickedTitle}</Txt>

        <View style={styles.monthBar}>
          <Txt variant="headline">{monthTitle}</Txt>
          <View style={styles.monthButtons}>
            <Squish
              onPress={() => shift(-1)}
              disabled={!canGoBack}
              hapticOnPress={false}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              style={styles.iconButton}
            >
              <ChevronIcon dir="left" color={c.textPrimary} />
            </Squish>
            <Squish onPress={() => shift(1)} hapticOnPress={false} accessibilityRole="button" accessibilityLabel="Next month" style={styles.iconButton}>
              <ChevronIcon dir="right" color={c.textPrimary} />
            </Squish>
          </View>
        </View>

        <View>
          <View style={styles.week}>
            {WEEK.map((d) => (
              <View key={d} style={styles.cell} accessible accessibilityLabel={dayName(d)}>
                <Txt variant="footnote" color={c.textTertiary}>{dayInitial(d)}</Txt>
              </View>
            ))}
          </View>
          <Animated.View key={month.getTime()} entering={FadeIn.duration(160)} style={styles.grid}>
            {monthGrid(month).map((d) => {
              const past = d < min;
              const inMonth = d.getMonth() === month.getMonth();
              const selected = sameDay(d, picked);
              const isToday = sameDay(d, today);
              const color = selected ? c.onAccentFill : past || !inMonth ? c.textTertiary : c.textPrimary;
              return (
                <View key={d.getTime()} style={styles.cell}>
                  <Pressable
                    onPress={() => pick(d)}
                    disabled={past}
                    accessibilityRole="button"
                    accessibilityLabel={`${new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(d)}${isToday ? ', today' : ''}`}
                    accessibilityState={{ selected, disabled: past }}
                    style={({ pressed }) => [
                      styles.day,
                      selected && { backgroundColor: c.accentFill },
                      !selected && isToday && { borderWidth: 1.5, borderColor: c.textSecondary },
                      pressed && !selected && { backgroundColor: c.surfaceRaised },
                      past && { opacity: 0.4 },
                    ]}
                  >
                    <Txt variant="headline" color={color}>{d.getDate()}</Txt>
                  </Pressable>
                </View>
              );
            })}
          </Animated.View>
        </View>

        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <SecondaryButton label="Cancel" onPress={onClose} />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="Set date" onPress={() => onSelect(picked)} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderCurve: 'continuous',
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: space.xs },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButtons: { flexDirection: 'row', gap: space.xxs },
  iconButton: { width: size.minTap, height: size.minTap, borderRadius: size.minTap / 2, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: size.minTap + 4, alignItems: 'center', justifyContent: 'center' },
  day: { width: size.minTap, height: size.minTap, borderRadius: size.minTap / 2, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
});
