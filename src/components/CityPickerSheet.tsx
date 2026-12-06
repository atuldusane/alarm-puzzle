import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { splitTime } from '@/alarms/format';
import { useTheme, type } from '@/theme/theme';
import { radius, size, space } from '@/theme/tokens';
import { CITIES } from '@/worldclock/cities';
import { diffLabel, minutesFromLocal, wallClock } from '@/worldclock/zone';
import { CloseIcon } from './icons';
import { Txt } from './primitives';

type Props = {
  visible: boolean;
  /** City ids already on the list; shown as added. */
  added: string[];
  now: Date;
  onPick: (id: string) => void;
  onClose: () => void;
};

/** Bottom sheet with a searchable list of cities. */
export function CityPickerSheet({ visible, ...rest }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={rest.onClose} statusBarTranslucent>
      {visible && <Sheet {...rest} />}
    </Modal>
  );
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Sheet({ added, now, onPick, onClose }: Omit<Props, 'visible'>) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = normalize(query.trim());
    const list = q ? CITIES.filter((city) => normalize(`${city.name} ${city.country}`).includes(q)) : CITIES;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [query]);

  return (
    // The search field autofocuses, so the sheet rises above the keyboard instead of hiding the results behind it.
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={onClose} accessible={false} importantForAccessibility="no" />
      <Animated.View
        entering={SlideInDown.springify().damping(22).stiffness(220)}
        style={[styles.sheet, { backgroundColor: c.surface, height: height * 0.78, paddingBottom: insets.bottom, marginTop: insets.top }]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: c.separator }]} />
        <View style={styles.titleRow}>
          <Txt variant="title" accessibilityRole="header" style={{ flex: 1 }}>Add a city</Txt>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} style={styles.close}>
            <CloseIcon color={c.textSecondary} />
          </Pressable>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search cities or countries"
          placeholderTextColor={c.textTertiary}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search cities"
          style={[type.body, styles.search, { backgroundColor: c.surfaceRaised, color: c.textPrimary }]}
        />
        <FlatList
          data={results}
          keyExtractor={(city) => city.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: c.separator }]} />}
          ListEmptyComponent={
            <Txt color={c.textSecondary} style={styles.empty}>
              No city matches “{query.trim()}”.
            </Txt>
          }
          renderItem={({ item: city }) => {
            const isAdded = added.includes(city.id);
            const { time, period } = splitTime(wallClock(city.zone, now));
            return (
              <Pressable
                onPress={() => onPick(city.id)}
                disabled={isAdded}
                accessibilityRole="button"
                accessibilityLabel={`${city.name}, ${city.country}, ${time}${period ? ` ${period}` : ''}${isAdded ? ', already added' : ''}`}
                accessibilityState={{ disabled: isAdded }}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.surfaceRaised }, isAdded && { opacity: 0.45 }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="headline">{city.name}</Txt>
                  <Txt variant="footnote" color={c.textSecondary}>
                    {isAdded ? 'Added' : `${city.country} · ${diffLabel(minutesFromLocal(city.zone, now))}`}
                  </Txt>
                </View>
                <Txt variant="headline" color={c.textSecondary}>
                  {time}
                  {period ? ` ${period}` : ''}
                </Txt>
              </Pressable>
            );
          }}
        />
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    flexShrink: 1,
    alignSelf: 'center',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderCurve: 'continuous',
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  close: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center' },
  search: { minHeight: size.minTap, borderRadius: radius.md, paddingHorizontal: space.md },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.sm },
  separator: { height: StyleSheet.hairlineWidth },
  empty: { textAlign: 'center', paddingVertical: space.xl },
});
