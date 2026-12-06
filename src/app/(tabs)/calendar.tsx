import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alarm, dayKey, ringsOn, useAlarms, useNextPuzzle } from '@/alarms/alarmStore';
import { openNewAlarm } from '@/alarms/openNewAlarm';
import { alarmDate, dayInitial, dayName, repeatSummary, spokenAlarm, splitTime, WEEK } from '@/alarms/format';
import { ChevronIcon, PlusIcon } from '@/components/icons';
import { contentColumn, haptic, lift, Squish, Txt } from '@/components/primitives';
import { kindColor, PuzzleChip } from '@/components/puzzleUI';
import { Snooz } from '@/components/stickers';
import { useNow } from '@/hooks/useNow';
import { difficultyTitle, kindsSpoken } from '@/puzzle/puzzleKit';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { motion, radius, size, space } from '@/theme/tokens';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** 6×7 grid of days covering `month` (weeks start Sunday). */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export default function CalendarScreen() {
  const { c } = useTheme();
  const alarms = useAlarms();
  const now = useNow(60_000);
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);
  // Past midnight with "today" still selected: follow the new day instead of showing yesterday.
  const [shownToday, setShownToday] = useState(today.getTime());
  if (shownToday !== today.getTime()) {
    if (selected.getTime() === shownToday) setSelected(today);
    setShownToday(today.getTime());
  }

  const days = useMemo(() => monthGrid(month), [month]);
  const ringing = (d: Date) => (d < today ? [] : alarms.filter((a) => ringsOn(a, d)));
  const agenda = ringing(selected);

  const shift = (by: number) => {
    haptic.tick();
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  };

  const monthName = new Intl.DateTimeFormat(undefined, { month: 'long' }).format(month);
  const selectedTitle = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(selected);
  const past = selected < today;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitle} accessible accessibilityRole="header" accessibilityLabel={`${monthName} ${month.getFullYear()}`}>
            <Txt variant="display">{monthName}</Txt>
            <Txt variant="headline" color={c.textSecondary}>{month.getFullYear()}</Txt>
          </View>
          <View style={styles.headerButtons}>
            <IconButton label="Previous month" onPress={() => shift(-1)}>
              <ChevronIcon dir="left" color={c.textPrimary} />
            </IconButton>
            <IconButton label="Next month" onPress={() => shift(1)}>
              <ChevronIcon dir="right" color={c.textPrimary} />
            </IconButton>
          </View>
        </View>

        {/* Grid */}
        <View>
          <View style={styles.week}>
            {WEEK.map((d) => (
              <View key={d} style={styles.cellWrap} accessible accessibilityLabel={dayName(d)}>
                <Txt variant="footnote" color={c.textSecondary} style={styles.centerText}>{dayInitial(d)}</Txt>
              </View>
            ))}
          </View>
          <Animated.View key={month.getTime()} entering={FadeIn.duration(180)} style={styles.grid}>
            {days.map((d) => (
              <DayCell
                key={d.getTime()}
                day={d}
                inMonth={d.getMonth() === month.getMonth()}
                isToday={d.getTime() === today.getTime()}
                isSelected={d.getTime() === selected.getTime()}
                isPast={d < today}
                alarms={ringing(d)}
                onPress={() => {
                  setSelected(d);
                  if (d.getMonth() !== month.getMonth()) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
              />
            ))}
          </Animated.View>
        </View>

        {/* Agenda */}
        <View style={styles.agenda}>
          <Txt variant="title" accessibilityRole="header">{selectedTitle}</Txt>
          {agenda.length > 0 ? (
            agenda.map((a) => <AgendaRow key={a.id} alarm={a} />)
          ) : (
            <View style={styles.empty}>
              <Snooz mood="sleepy" size={96} />
              <Txt color={c.textSecondary} style={styles.centerText}>
                {past ? 'This day has passed.' : 'No alarms on this day.'}
              </Txt>
            </View>
          )}
          {!past && (
            <Squish
              onPress={() => openNewAlarm(dayKey(selected))}
              accessibilityRole="button"
              accessibilityLabel={`Add alarm for ${selectedTitle}`}
              style={styles.addRow}
            >
              <PlusIcon color={c.voltText} size={20} />
              <Txt variant="button" color={c.voltText}>Add alarm for this day</Txt>
            </Squish>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Squish onPress={onPress} hapticOnPress={false} accessibilityRole="button" accessibilityLabel={label} style={[styles.iconButton, { backgroundColor: c.surfaceRaised }]}>
      {children}
    </Squish>
  );
}

function DayCell({
  day,
  inMonth,
  isToday,
  isSelected,
  isPast,
  alarms,
  onPress,
}: {
  day: Date;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isPast: boolean;
  alarms: Alarm[];
  onPress: () => void;
}) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

  const color = isSelected ? c.onAccentFill : !inMonth || isPast ? c.textTertiary : c.textPrimary;
  const label = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' }).format(day);
  const count = alarms.length;

  return (
    <Squish
      onPress={() => {
        haptic.tick();
        if (!reduceMotion) pop.set(withSequence(withSpring(1.12, motion.bouncy), withSpring(1, motion.bouncy)));
        onPress();
      }}
      hapticOnPress={false}
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={`${label}${isToday ? ', today' : ''}${count ? `, ${count} alarm${count === 1 ? '' : 's'}` : ''}`}
      accessibilityState={{ selected: isSelected }}
      outerStyle={styles.cellWrap}
      style={styles.cellInner}
    >
      <Animated.View
        style={[
          styles.cell,
          isSelected && { backgroundColor: c.accentFill },
          isToday && !isSelected && { borderWidth: 2, borderColor: c.voltText },
          style,
        ]}
      >
        <Text style={[numeric(17, '600'), { color, opacity: inMonth ? 1 : 0.6 }]} maxFontSizeMultiplier={maxScale.numeric}>
          {day.getDate()}
        </Text>
        <View style={styles.dots}>
          {alarms.slice(0, 3).map((a) => (
            <View key={a.id} style={[styles.dot, { backgroundColor: isSelected ? c.onAccentFill : !a.requirePuzzle ? c.textSecondary : a.puzzle.kinds.length === 1 ? kindColor[a.puzzle.kinds[0]] : c.textPrimary }]} />
          ))}
        </View>
      </Animated.View>
    </Squish>
  );
}

function AgendaRow({ alarm: a }: { alarm: Alarm }) {
  const { c, scheme } = useTheme();
  const { time, period } = splitTime(alarmDate(a));
  const next = useNextPuzzle(a);
  return (
    <Squish
      onPress={() => router.push({ pathname: '/alarm/[id]', params: { id: a.id } })}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={spokenAlarm(a, a.requirePuzzle ? kindsSpoken(a.puzzle.kinds) : 'No')}
      accessibilityHint="Opens the alarm editor"
      style={[styles.row, { backgroundColor: c.surface }, scheme === 'light' && lift]}
    >
      <View style={styles.rowTime}>
        <Text style={[numeric(26, '300'), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>{time}</Text>
        {period && <Txt variant="subheadline" color={c.textSecondary}>{period}</Txt>}
      </View>
      <View style={{ flex: 1, gap: space.xxs, alignItems: 'flex-start' }}>
        <Txt variant="subheadline" color={c.textSecondary} numberOfLines={1}>
          {a.label ? `${a.label} · ` : ''}
          {repeatSummary(a)}
        </Txt>
        {a.requirePuzzle ? (
          <PuzzleChip kinds={a.puzzle.kinds} next={next} detail={difficultyTitle[a.puzzle.difficulty].toLowerCase()} />
        ) : (
          <View style={[styles.metaChip, { backgroundColor: c.surfaceRaised }]}>
            <Txt variant="footnote" color={c.textSecondary}>Stop button</Txt>
          </View>
        )}
      </View>
    </Squish>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: space.md, paddingTop: space.lg, paddingBottom: space.xxxl, gap: space.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, flexShrink: 1 },
  headerButtons: { flexDirection: 'row', gap: space.xs },
  iconButton: { width: size.minTap, height: size.minTap, borderRadius: size.minTap / 2, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', marginBottom: space.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xxs },
  cellWrap: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center' },
  cellInner: { alignItems: 'center', justifyContent: 'center' },
  cell: { width: 46, height: 52, borderRadius: radius.md - 4, alignItems: 'center', justifyContent: 'center', gap: 3, borderCurve: 'continuous' },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  centerText: { textAlign: 'center' },
  agenda: { gap: space.md },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minHeight: size.minTap },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous' },
  metaChip: { minHeight: size.chip, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.pill },
  rowTime: { flexDirection: 'row', alignItems: 'baseline', gap: space.xxs, minWidth: 104 },
});
