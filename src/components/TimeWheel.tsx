import { ComponentRef, memo, useEffect, useRef, useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, Platform, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { haptic } from './primitives';

// Android Clock–style wheel: the list loops, scrolling snaps row by row, the centre number is
// full size and the rows above and below shrink and fade.

// Sizes at the default text size; the wheel grows with the text-size setting (up to the numeric cap).
const BASE_ROW = 52;
const BASE_FONT = 44;
const BASE_WIDTH = 96;
const VISIBLE = 5; // odd, so one row sits in the middle
const COPIES = 5; // the values repeat so the wheel can loop; we keep it on the middle copy
const WINDOW = 4; // rows rendered either side of the centre

// Browsers snap smoothly with CSS scroll-snap; `snapToInterval` covers iOS and Android.
const webSnap = Platform.OS === 'web' ? ({ scrollSnapType: 'y mandatory', overscrollBehavior: 'contain' } as unknown as ViewStyle) : undefined;
const webSnapRow = Platform.OS === 'web' ? ({ scrollSnapAlign: 'center' } as unknown as ViewStyle) : undefined;

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
};

export function TimeWheel({ label, value, min, max, onChange, format = String }: Props) {
  const { c } = useTheme();
  const { fontScale } = useWindowDimensions();
  // Fixed for the wheel's lifetime: scroll offsets are measured in rows.
  const [scale] = useState(() => Math.min(Math.max(fontScale, 1), maxScale.numeric));
  const ROW = Math.round(BASE_ROW * scale);
  const PAD = ROW * ((VISIBLE - 1) / 2);
  const n = max - min + 1;
  const total = n * COPIES;
  const home = Math.floor(COPIES / 2) * n; // first index of the middle copy

  const ref = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [initialY] = useState(() => (home + value - min) * ROW);
  const [scrollY] = useState(() => new Animated.Value(initialY));
  const [center, setCenter] = useState(() => home + value - min);
  const centerRef = useRef(center);
  const valueRef = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    // `contentOffset` is ignored on web, so place the wheel once it has mounted.
    ref.current?.scrollTo({ y: initialY, animated: false });
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [initialY]);

  const clampIndex = (i: number) => Math.min(total - 1, Math.max(0, i));

  const moveTo = (i: number, animated: boolean) => {
    centerRef.current = i;
    setCenter(i);
    ref.current?.scrollTo({ y: i * ROW, animated });
  };

  /** Runs once scrolling has stopped: commit the value and quietly hop back to the middle copy. */
  const settle = (y: number) => {
    const i = clampIndex(Math.round(y / ROW));
    if (Math.abs(y - i * ROW) > 1) {
      moveTo(i, true); // the snap didn't land exactly; finish it and settle again
      return;
    }
    const v = min + (i % n);
    if (v !== valueRef.current) onChange(v);
    if (i < home || i >= home + n) moveTo(home + (i % n), false);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    scrollY.setValue(y);
    const i = clampIndex(Math.round(y / ROW));
    if (i !== centerRef.current) {
      centerRef.current = i;
      setCenter(i);
      haptic.tick(); // a tick per row, like the Android picker
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => settle(y), 100);
  };

  const step = (d: number) => {
    const i = clampIndex(centerRef.current + d);
    moveTo(i, true);
    onChange(min + (i % n));
  };

  const rows: number[] = [];
  for (let i = clampIndex(center - WINDOW); i <= clampIndex(center + WINDOW); i++) rows.push(i);

  return (
    <View
      style={{ height: ROW * VISIBLE, width: Math.round(BASE_WIDTH * scale), overflow: 'hidden' }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <Animated.ScrollView
        ref={ref}
        style={webSnap}
        contentOffset={{ x: 0, y: initialY }}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        aria-hidden
      >
        <View style={{ height: total * ROW + 2 * PAD }}>
          {rows.map((i) => (
            <WheelRow key={i} index={i} row={ROW} pad={PAD} fontSize={BASE_FONT * scale} text={format(min + (i % n))} scrollY={scrollY} color={c.textPrimary} />
          ))}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

type RowProps = { index: number; row: number; pad: number; fontSize: number; text: string; scrollY: Animated.Value; color: string };

const WheelRow = memo(function WheelRow({ index, row, pad, fontSize, text, scrollY, color }: RowProps) {
  const at = index * row;
  const inputRange = [at - 2 * row, at - row, at, at + row, at + 2 * row];
  const scale = scrollY.interpolate({ inputRange, outputRange: [0.56, 0.72, 1, 0.72, 0.56], extrapolate: 'clamp' });
  const opacity = scrollY.interpolate({ inputRange, outputRange: [0.1, 0.32, 1, 0.32, 0.1], extrapolate: 'clamp' });
  return (
    <Animated.View style={[styles.row, webSnapRow, { top: pad + at, height: row, opacity, transform: [{ scale }] }]}>
      {/* Already scaled by the wheel; don't scale twice. */}
      <Text style={[numeric(fontSize, '500'), { color }]} maxFontSizeMultiplier={1}>
        {text}
      </Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
