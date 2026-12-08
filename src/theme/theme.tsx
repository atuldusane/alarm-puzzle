import { createContext, PropsWithChildren, useContext, useEffect } from 'react';
import { Appearance, AppState, Platform, TextStyle, useColorScheme } from 'react-native';
import { ThemePreference, useThemePreference } from './themePreference';
import { palettes, Scheme } from './tokens';

// MARK: Scheme

const SchemeOverride = createContext<Scheme | null>(null);

/** Forces a colour scheme for a subtree (the ringing flow is always dark). */
export function SchemeProvider({ scheme, children }: PropsWithChildren<{ scheme: Scheme }>) {
  return <SchemeOverride.Provider value={scheme}>{children}</SchemeOverride.Provider>;
}

/** Night comfort (MASTER §3): with the Auto theme, dark between 9 PM and 7 AM, whatever the system says. */
const isNight = (d = new Date()) => d.getHours() >= 21 || d.getHours() < 7;

/** What the native chrome should be forced to for a preference right now ('auto' = follow the system). */
const nativeScheme = (pref: ThemePreference): 'light' | 'dark' | 'auto' =>
  pref === 'light' ? 'light' : pref === 'dark' ? 'dark' : pref === 'auto' && isNight() ? 'dark' : 'auto';

/**
 * Applies the theme choice (and night comfort under Auto) app-wide, including native chrome
 * (status bar, tab bar, pickers, alerts). Mount once in the root layout.
 */
export function useNightComfort() {
  const pref = useThemePreference();
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let current: string | null = null;
    const apply = () => {
      const next = nativeScheme(pref);
      if (next === current) return;
      current = next;
      Appearance.setColorScheme(next);
    };
    apply();
    if (pref !== 'auto') return; // only Auto changes with the clock
    const id = setInterval(apply, 60_000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && apply());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [pref]);
}

export function useTheme() {
  const system = useColorScheme();
  const pref = useThemePreference();
  const override = useContext(SchemeOverride);
  const scheme: Scheme =
    override ??
    (pref === 'light' || pref === 'dark' ? pref : system === 'light' && !(pref === 'auto' && isNight()) ? 'light' : 'dark');
  return { scheme, c: palettes[scheme] };
}

// MARK: Fonts
// Quiet, refined type: SF Pro on iOS (system), Inter on Android, for headings and body alike.
// Numbers: light/regular weights read as premium (times on cards, wheels); heavy weights stay
// for the ringing/puzzle screens where legibility half-asleep wins. Always tabular.

export const fontAssets = {
  Inter_300Light: require('@expo-google-fonts/inter/300Light/Inter_300Light.ttf'),
  Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
  Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
};

type Weight = '300' | '400' | '500' | '600' | '700';
const interByWeight: Record<Weight, string> = {
  '300': 'Inter_300Light',
  '400': 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
};

const sans = (weight: Weight): TextStyle =>
  Platform.OS === 'ios' ? { fontWeight: weight } : { fontFamily: interByWeight[weight] };

/**
 * Numerals. Use for every changing number. Light weights use the plain system face (elegant);
 * semibold and up use SF Pro Rounded on iOS (friendlier at heavy weights).
 */
export const numeric = (fontSize: number, weight: Weight = '700'): TextStyle => ({
  ...(Platform.OS === 'ios'
    ? Number(weight) >= 600
      ? { fontFamily: 'ui-rounded', fontWeight: weight }
      : { fontWeight: weight }
    : { fontFamily: interByWeight[weight] }),
  fontSize,
  lineHeight: Math.round(fontSize * 1.15),
  fontVariant: ['tabular-nums'],
  letterSpacing: Platform.OS === 'ios' ? (Number(weight) < 500 ? -fontSize * 0.01 : 0) : -fontSize * 0.02,
});

export const type = {
  display: { ...sans('600'), fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  title: { ...sans('600'), fontSize: 19, lineHeight: 24, letterSpacing: -0.2 },
  tileLabel: { ...sans('700'), fontSize: 17, lineHeight: 21 },
  headline: { ...sans('500'), fontSize: 16, lineHeight: 21 },
  button: { ...sans('600'), fontSize: 16, lineHeight: 21 },
  body: { ...sans('400'), fontSize: 16, lineHeight: 22 },
  subheadline: { ...sans('400'), fontSize: 14, lineHeight: 19 },
  /** Smallest size allowed anywhere. */
  footnote: { ...sans('500'), fontSize: 13, lineHeight: 17 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Display faces and big numerals stop scaling at this multiplier so layouts don't explode. */
export const maxScale = { display: 1.4, numeric: 1.3, body: 2.4 } as const;
