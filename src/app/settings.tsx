import { router } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Group } from '@/components/editorUI';
import { CloseIcon } from '@/components/icons';
import { contentColumn, haptic, Squish, Txt } from '@/components/primitives';
import { THEME_PREFERENCES, ThemePreference, themePreference, useThemePreference } from '@/theme/themePreference';
import { useTheme } from '@/theme/theme';
import { palettes, radius, size, space } from '@/theme/tokens';

/** Name the device the way its owner would: "iPhone" only on iPhone. */
const DEVICE = Platform.OS === 'ios' ? 'iPhone' : Platform.OS === 'android' ? 'phone' : 'device';

const OPTIONS: Record<ThemePreference, { title: string; detail: string }> = {
  auto: { title: 'Auto', detail: `Matches your ${DEVICE}, and goes dark from 9 PM to 7 AM` },
  system: { title: Platform.OS === 'ios' ? 'Match iPhone' : 'Match system', detail: `Follows your ${DEVICE}’s Light or Dark setting` },
  light: { title: 'Light', detail: 'Always light' },
  dark: { title: 'Dark', detail: 'Always dark' },
};

/** Theme settings, opened from the Alarms tab. */
export default function SettingsScreen() {
  const { c } = useTheme();
  const pref = useThemePreference();

  const pick = (p: ThemePreference) => {
    haptic.tick();
    themePreference.set(p);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['left', 'right', 'bottom']}>
      <View style={[styles.bar, contentColumn]}>
        <Txt variant="title" accessibilityRole="header">Theme</Txt>
        <Squish onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" scaleTo={0.9} style={styles.close}>
          <CloseIcon color={c.textPrimary} />
        </Squish>
      </View>
      <ScrollView contentContainerStyle={[styles.scroll, contentColumn]}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Theme">
          <Group>
            {THEME_PREFERENCES.map((p) => {
              const on = p === pref;
              return (
                <Squish
                  key={p}
                  onPress={() => pick(p)}
                  scaleTo={0.98}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${OPTIONS[p].title}. ${OPTIONS[p].detail}`}
                  style={styles.option}
                >
                  <Swatch pref={p} />
                  <View style={styles.text}>
                    <Txt variant="headline">{OPTIONS[p].title}</Txt>
                    <Txt variant="subheadline" color={c.textSecondary}>{OPTIONS[p].detail}</Txt>
                  </View>
                  <View style={[styles.radio, { borderColor: on ? c.volt : c.separator, backgroundColor: on ? c.volt : 'transparent' }]}>
                    {on && <View style={[styles.dot, { backgroundColor: palettes.dark.bg }]} />}
                  </View>
                </Squish>
              );
            })}
          </Group>
        </View>
        <Txt variant="footnote" color={c.textTertiary}>The ringing screen is always dark, so it’s easy on your eyes.</Txt>
      </ScrollView>
    </SafeAreaView>
  );
}

/** A small preview: light, dark, or split for the automatic choices. */
function Swatch({ pref }: { pref: ThemePreference }) {
  const { c } = useTheme();
  const light = palettes.light.bg;
  const dark = palettes.dark.bg;
  const split = pref === 'auto' || pref === 'system';
  return (
    <View style={[styles.swatch, { borderColor: c.separator, backgroundColor: pref === 'dark' ? dark : light }]}>
      {split && <View style={[styles.swatchHalf, { backgroundColor: dark }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: space.md },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.sm },
  close: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center', marginRight: -space.xs },
  scroll: { gap: space.md, paddingBottom: space.xxl },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, minHeight: size.minTap },
  text: { flex: 1, gap: 2 },
  swatch: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 1.5, overflow: 'hidden', borderCurve: 'continuous' },
  swatchHalf: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '50%' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
