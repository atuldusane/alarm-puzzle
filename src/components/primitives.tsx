import * as Haptics from 'expo-haptics';
import { PropsWithChildren, ReactNode, useEffect } from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { maxScale, type, TypeVariant, useTheme } from '@/theme/theme';
import { layout, motion, radius, size, space } from '@/theme/tokens';

// MARK: Haptics (no-ops where unsupported)

export const haptic = {
  press: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  tick: () => Haptics.selectionAsync().catch(() => {}),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};

// MARK: Text

type TxtProps = TextProps & { variant?: TypeVariant; color?: string };

export function Txt({ variant = 'body', color, style, ...rest }: TxtProps) {
  const { c } = useTheme();
  const isDisplay = variant === 'display' || variant === 'title' || variant === 'tileLabel';
  return (
    <Text
      maxFontSizeMultiplier={isDisplay ? maxScale.display : maxScale.body}
      style={[type[variant], { color: color ?? c.textPrimary }, style]}
      {...rest}
    />
  );
}

// MARK: Squishy pressable — the shared press feel (scale + spring + haptic)

type SquishProps = PressableProps & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  hapticOnPress?: boolean;
  /** Set false for game tiles whose disabled state is shown another way (e.g. a check). */
  dimWhenDisabled?: boolean;
  /** Layout for the outer touch target (e.g. `flex: 1` inside a row). */
  outerStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Squish({ style, outerStyle, scaleTo = 0.95, hapticOnPress = true, dimWhenDisabled = true, onPressIn, onPressOut, children, ...rest }: SquishProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 - (1 - scaleTo) * pressed.get() }],
  }));
  return (
    <Pressable
      style={outerStyle}
      onPressIn={(e) => {
        pressed.set(withSpring(1, motion.bouncy));
        if (hapticOnPress) haptic.press();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.set(withSpring(0, motion.bouncy));
        onPressOut?.(e);
      }}
      {...rest}
    >
      <Animated.View style={[style, animated, rest.disabled && dimWhenDisabled && styles.disabled]}>{children}</Animated.View>
    </Pressable>
  );
}

// MARK: Buttons

type ButtonProps = { label: string; onPress: () => void; disabled?: boolean; accessibilityHint?: string };

/** One per screen. Volt capsule with ink label on dark; ink capsule with Volt label on light. */
export function PrimaryButton({ label, onPress, disabled, accessibilityHint }: ButtonProps) {
  const { c } = useTheme();
  return (
    <Squish
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: c.accentFill }]}
    >
      <Txt variant="button" color={c.onAccentFill}>{label}</Txt>
    </Squish>
  );
}

export function SecondaryButton({ label, onPress, disabled }: ButtonProps) {
  const { c } = useTheme();
  return (
    <Squish
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: c.surfaceRaised }]}
    >
      <Txt variant="button">{label}</Txt>
    </Squish>
  );
}

// MARK: Toggle — a slim filled pill with the thumb inside the track (not the platform switch)

const TRACK_W = 44;
const TRACK_H = 26;
const THUMB = 20;
const INSET = (TRACK_H - THUMB) / 2;
const TRAVEL = TRACK_W - THUMB - INSET * 2;

type ToggleProps = { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel: string; disabled?: boolean };

export function Toggle({ value, onValueChange, accessibilityLabel, disabled }: ToggleProps) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.set(reduceMotion ? (value ? 1 : 0) : withSpring(value ? 1 : 0, motion.snappy));
  }, [value, reduceMotion, p]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.get(), [0, 1], [c.separator, c.accentFill]),
  }));
  const thumb = useAnimatedStyle(() => {
    const t = Math.min(Math.max(p.get(), 0), 1);
    // Stretch a little mid-travel so the thumb reads as sliding, not jumping.
    const stretch = 1 - Math.abs(t * 2 - 1);
    return {
      width: THUMB + stretch * 4,
      backgroundColor: interpolateColor(t, [0, 1], [c.textTertiary, c.onAccentFill]),
      transform: [{ translateX: p.get() * TRAVEL - stretch * 2 }],
    };
  });

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={styles.toggleHit}
    >
      <Animated.View style={[styles.track, track, disabled && styles.disabled]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

// MARK: Layout

/** Caps a screen's content column at `layout.maxContent` and centres it on wide windows. */
export const contentColumn: ViewStyle = { width: '100%', maxWidth: layout.maxContent, alignSelf: 'center' };

// MARK: Surfaces

/** Light-mode depth for cards and tiles: a soft two-layer shadow, no outline. Dark mode uses none. */
export const lift: ViewStyle = {
  boxShadow: '0px 1px 2px rgba(11, 11, 12, 0.06), 0px 6px 18px rgba(11, 11, 12, 0.05)',
};

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { c, scheme } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }, scheme === 'light' && lift, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.button,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    alignSelf: 'stretch',
  },
  card: { borderRadius: radius.lg, padding: space.lg, borderCurve: 'continuous' },
  disabled: { opacity: 0.4 },
  toggleHit: { minHeight: size.minTap, justifyContent: 'center' },
  track: { width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, padding: INSET, justifyContent: 'center' },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2 },
});
