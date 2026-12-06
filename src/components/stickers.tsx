import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { fixed, motion } from '@/theme/tokens';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// MARK: Volt blob (ringing screen)

/** Organic blob outline in a 200×200 box. Runs on the UI thread. */
function blobPath(phase: number) {
  'worklet';
  const samples = 96;
  let d = '';
  for (let i = 0; i <= samples; i++) {
    const a = (i / samples) * Math.PI * 2;
    const r =
      88 * (1 + 0.055 * Math.sin(3 * a + phase) + 0.035 * Math.sin(5 * a - phase * 0.7) + 0.02 * Math.cos(2 * a + phase * 1.3));
    const x = 100 + r * Math.cos(a);
    const y = 100 + r * Math.sin(a);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + 'Z';
}

/** Pulsing, slowly morphing Volt blob. Static under Reduce Motion. */
export function VoltBlob({ width, height }: { width: number; height: number }) {
  const reduceMotion = useReducedMotion();
  const phase = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    phase.set(withRepeat(withTiming(Math.PI * 2, { duration: 7800, easing: Easing.linear }), -1, false));
    pulse.set(withRepeat(withTiming(1, { duration: motion.pulseMs, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduceMotion, phase, pulse]);

  const pathProps = useAnimatedProps(() => ({ d: blobPath(phase.get()) }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.96 + 0.08 * pulse.get() }] }));

  return (
    <Animated.View style={[{ width, height }, pulseStyle]} aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="none">
        <AnimatedPath animatedProps={pathProps} fill={fixed.volt} />
      </Svg>
    </Animated.View>
  );
}

// MARK: Snooz the mascot

// Crescent: outer circle (50,50) r50 minus inner circle (92,38) r39 — arcs between their intersections.
const CRESCENT = 'M71.47 4.84 A50 50 0 1 0 92.09 77 A39 39 0 0 1 71.47 4.84 Z';

/** Sleepy crescent-moon mascot. Onboarding, empty states and Good Morning only. */
export function Snooz({ mood = 'sleepy', size = 120 }: { mood?: 'sleepy' | 'awake'; size?: number }) {
  const ink = fixed.ink;
  return (
    <View style={{ width: size, height: size }} aria-hidden>
      <Svg width={size} height={size} viewBox="-6 -14 112 120">
        <Path d={CRESCENT} fill={fixed.volt} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
        <Circle cx={15} cy={63} r={4.5} fill={fixed.popBubble} />
        {mood === 'sleepy' ? (
          <>
            <Path d="M17 49 q4 5 8 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
            <Path d="M34 54 q4 5 8 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
            <Path d="M25 63 q4 3 8 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
            <SvgText x={64} y={10} fill={fixed.popLilac} fontSize={16} fontWeight="bold">z</SvgText>
            <SvgText x={78} y={-2} fill={fixed.popLilac} fontSize={12} fontWeight="bold">z</SvgText>
          </>
        ) : (
          <>
            <Circle cx={21} cy={50} r={4} fill={ink} />
            <Circle cx={22.2} cy={48.8} r={1.3} fill="#fff" />
            <Circle cx={38} cy={55} r={4} fill={ink} />
            <Circle cx={39.2} cy={53.8} r={1.3} fill="#fff" />
            <Path d="M23 63 q6 8 12 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
          </>
        )}
      </Svg>
    </View>
  );
}

// MARK: Sticker confetti

type Piece = { id: number; color: string; size: number; dx: number; dy: number; spin: number; shape: 'circle' | 'square' | 'pill' | 'star' };

const STAR = 'M12 1l3.2 7 7.6.7-5.8 5 1.8 7.4L12 17.3 5.2 21.1 7 13.7 1.2 8.7l7.6-.7z';

function ConfettiPiece({ p }: { p: Piece }) {
  const t = useSharedValue(0);
  const fade = useSharedValue(1);
  useEffect(() => {
    t.set(withSpring(1, { damping: 14, stiffness: 120 }));
    fade.set(withDelay(600, withTiming(0, { duration: 300 })));
  }, [t, fade]);
  const style = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [
      { translateX: p.dx * t.get() },
      { translateY: p.dy * t.get() },
      { rotate: `${p.spin * t.get()}deg` },
      { scale: 0.2 + 0.8 * t.get() },
    ],
  }));
  return (
    <Animated.View style={[styles.piece, style]}>
      {p.shape === 'star' ? (
        <Svg width={p.size} height={p.size} viewBox="0 0 24 24">
          <Path d={STAR} fill={p.color} />
        </Svg>
      ) : (
        <View
          style={{
            width: p.shape === 'pill' ? p.size * 0.5 : p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: p.shape === 'circle' ? p.size / 2 : p.shape === 'pill' ? p.size / 4 : 5,
          }}
        />
      )}
    </Animated.View>
  );
}

/** 10 pop-colour stickers bursting outwards once. Nothing under Reduce Motion. */
export function ConfettiBurst() {
  const reduceMotion = useReducedMotion();
  const [pieces] = useState<Piece[]>(() => {
    const colors = [fixed.volt, fixed.popLilac, fixed.popCoral, fixed.popSky, fixed.popBubble, fixed.popMint];
    const shapes: Piece['shape'][] = ['circle', 'square', 'pill', 'star'];
    return Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const distance = 120 + Math.random() * 70;
      return {
        id: i,
        color: colors[i % colors.length],
        shape: shapes[i % shapes.length],
        size: 16 + Math.random() * 10,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        spin: (Math.random() - 0.5) * 400,
      };
    });
  });
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.burst} aria-hidden>
      {pieces.map((p) => <ConfettiPiece key={p.id} p={p} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  burst: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  piece: { position: 'absolute' },
});
