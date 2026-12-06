import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { splitTime } from '@/alarms/format';
import { CityPickerSheet } from '@/components/CityPickerSheet';
import { PlusIcon } from '@/components/icons';
import { contentColumn, haptic, PrimaryButton, lift, Squish, Txt } from '@/components/primitives';
import { useNow } from '@/hooks/useNow';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { motion, radius, size, space } from '@/theme/tokens';
import { City, cityById } from '@/worldclock/cities';
import { useWorldClocks, worldClockStore } from '@/worldclock/worldClockStore';
import { dayLabel, diffLabel, localCityName, minutesFromLocal, wallClock } from '@/worldclock/zone';

const springLayout = LinearTransition.springify().damping(motion.standard.damping).stiffness(motion.standard.stiffness);

export default function WorldClockScreen() {
  const { c } = useTheme();
  const now = useNow(10_000);
  const ids = useWorldClocks();
  const cities = ids.map(cityById).filter((city): city is City => !!city);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);

  const local = splitTime(now);
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);

  const add = (id: string) => {
    worldClockStore.add(id);
    haptic.success();
    setPicking(false);
  };
  const remove = (id: string) => {
    haptic.press();
    worldClockStore.remove(id);
    if (ids.length <= 1) setEditing(false);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Txt variant="display" accessibilityRole="header">World clock</Txt>
          </View>
          {cities.length > 0 && (
            <Squish
              onPress={() => setEditing((e) => !e)}
              accessibilityRole="button"
              accessibilityLabel={editing ? 'Done editing' : 'Edit cities'}
              style={styles.textButton}
            >
              <Txt variant="headline" color={c.voltText}>{editing ? 'Done' : 'Edit'}</Txt>
            </Squish>
          )}
          <Squish onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel="Add city" scaleTo={0.9} style={styles.iconButton}>
            <PlusIcon color={c.textPrimary} size={24} />
          </Squish>
        </View>

        {/* Here */}
        <View style={styles.hero} accessible accessibilityLabel={`Local time in ${localCityName()}, ${local.spoken}`}>
          <Txt variant="title">
            Here <Txt variant="title" color={c.textSecondary}>· {localCityName()}</Txt>
          </Txt>
          <View style={styles.heroTime}>
            <Text style={[numeric(56, '300'), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric} numberOfLines={1} adjustsFontSizeToFit>
              {local.time}
            </Text>
            {local.period && (
              <Txt variant="title" color={c.textSecondary} style={styles.heroPeriod}>
                {local.period}
              </Txt>
            )}
          </View>
          <Txt variant="subheadline" color={c.textSecondary}>{today}</Txt>
        </View>

        {cities.length > 0 ? (
          <View style={{ gap: space.md }}>
            {cities.map((city) => (
              <Animated.View key={city.id} entering={FadeInDown.springify().damping(20)} exiting={FadeOut.duration(160)} layout={springLayout}>
                <CityCard city={city} now={now} editing={editing} onRemove={() => remove(city.id)} />
              </Animated.View>
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <Txt color={c.textSecondary} style={styles.center}>
              Add a city to see its time next to yours.
            </Txt>
            <PrimaryButton label="Add a city" onPress={() => setPicking(true)} />
          </View>
        )}
      </ScrollView>

      <CityPickerSheet visible={picking} added={ids} now={now} onPick={add} onClose={() => setPicking(false)} />
    </SafeAreaView>
  );
}

function CityCard({ city, now, editing, onRemove }: { city: City; now: Date; editing: boolean; onRemove: () => void }) {
  const { c, scheme } = useTheme();
  const { time, period, spoken } = splitTime(wallClock(city.zone, now));
  const day = dayLabel(city.zone, now);
  const diff = diffLabel(minutesFromLocal(city.zone, now));

  return (
    <View
      style={[styles.card, { backgroundColor: c.surface }, scheme === 'light' && lift]}
      accessible={!editing}
      accessibilityLabel={`${city.name}, ${spoken}, ${day}, ${diff}`}
    >
      {editing && (
        <Squish onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${city.name}`} scaleTo={0.85} hitSlop={8} style={[styles.remove, { backgroundColor: c.danger }]}>
          <View style={[styles.removeBar, { backgroundColor: c.onDanger }]} />
        </Squish>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="headline" numberOfLines={1}>{city.name}</Txt>
        <Txt variant="subheadline" color={c.textSecondary} numberOfLines={1}>
          {day}, {diff.toLowerCase()}
        </Txt>
      </View>
      <View style={styles.cardTime}>
        <Text style={[numeric(34, '300'), { color: c.textPrimary }]} maxFontSizeMultiplier={maxScale.numeric}>
          {time}
        </Text>
        {period && <Txt variant="headline" color={c.textSecondary}>{period}</Txt>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: space.md, paddingTop: space.lg, paddingBottom: space.huge, gap: space.xl },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  textButton: { minHeight: size.minTap, justifyContent: 'center', paddingHorizontal: space.xs },
  iconButton: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center', marginRight: -space.xs },
  hero: { gap: space.xxs, paddingVertical: space.xs },
  heroTime: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  heroPeriod: { marginBottom: 4 },
  card: { borderRadius: radius.lg, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, borderCurve: 'continuous' },
  cardTime: { flexDirection: 'row', alignItems: 'baseline', gap: space.xxs + 2 },
  remove: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  removeBar: { width: 12, height: 2.5, borderRadius: 2 },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.lg },
});
