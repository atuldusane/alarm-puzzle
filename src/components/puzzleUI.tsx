import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { kindsSpoken, kindsTitle, kindTitle, PuzzleKind } from '@/puzzle/puzzleKit';
import { useTheme } from '@/theme/theme';
import { fixed, radius, size, space } from '@/theme/tokens';
import { Txt } from './primitives';

/** Each puzzle kind owns one pop colour everywhere (picker tile, alarm chip, ringing header). */
export const kindColor: Record<PuzzleKind, string> = {
  math: fixed.popLilac,
  sequence: fixed.popSky,
  pattern: fixed.popCoral,
  phrase: fixed.popBubble,
  colors: fixed.popSun,
  scramble: fixed.popPeach,
  shake: fixed.popMint,
  steps: fixed.popTeal,
  squats: fixed.popRose,
  jumps: fixed.popAmber,
};

export const kindBlurb: Record<PuzzleKind, string> = {
  math: 'quick sums',
  sequence: 'tap 1 → n',
  pattern: 'remember the lights',
  phrase: 'type 5 kind lines to yourself',
  colors: 'tap the ink, not the word',
  scramble: 'unjumble the word',
  shake: 'shake the phone',
  steps: 'get up and walk',
  squats: 'phone to chest, squat',
  jumps: 'jump on the spot',
};

/**
 * Capsule chip. One kind: pop fill, ink label, its icon. Several (taking turns, one per ring):
 * a neutral chip with one dot per kind in its pop colour, labelled "Mix". Never colour-only.
 */
export function PuzzleChip({ kinds, detail, dim, next }: { kinds: readonly PuzzleKind[]; detail?: string; dim?: boolean; next?: PuzzleKind }) {
  const { c } = useTheme();
  // A mix rings the dot of the puzzle that's up next; the label stays short and only screen readers name it.
  const upNext = kinds.length > 1 && next && kinds.includes(next) ? next : undefined;
  const title = kindsTitle(kinds);
  const text = detail ? `${title} · ${detail}` : title;
  const spoken = upNext ? `${kindsSpoken(kinds)}, ${kindTitle[upNext]} next` : kindsSpoken(kinds);
  const a11y = detail ? `${spoken}, ${detail}` : spoken;

  if (kinds.length > 1) {
    return (
      <View
        style={[styles.chip, dim ? { borderWidth: 2, borderColor: c.separator } : { backgroundColor: c.surfaceRaised }]}
        accessible
        accessibilityLabel={a11y}
      >
        <View style={styles.dots}>
          {kinds.map((k) => (
            <View
              key={k}
              style={[styles.dot, { backgroundColor: kindColor[k] }, k === upNext && [styles.dotNext, { borderColor: c.textPrimary }]]}
            />
          ))}
        </View>
        <Txt variant="footnote" color={dim ? c.textSecondary : c.textPrimary}>{text}</Txt>
      </View>
    );
  }

  const kind = kinds[0];
  // Off alarms: outline in the puzzle colour instead of a fill, so the label keeps ≥ 4.5:1 on the card.
  return (
    <View style={[styles.chip, dim ? { borderWidth: 2, borderColor: kindColor[kind] } : { backgroundColor: kindColor[kind] }]}>
      <KindIcon kind={kind} size={16} />
      <Txt variant="footnote" color={dim ? c.textSecondary : fixed.ink}>{text}</Txt>
    </View>
  );
}

/** Original sticker glyphs for each puzzle kind (ink on pop colour). */
export function KindIcon({ kind, size: s = 48 }: { kind: PuzzleKind; size?: number }) {
  const ink = fixed.ink;
  const sw = 7; // stroke width in a 100-unit box
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100" aria-hidden>
      {kind === 'math' && (
        <>
          <Rect x={8} y={8} width={52} height={52} rx={14} fill="#fff" stroke={ink} strokeWidth={sw} />
          <Path d="M34 20v28M20 34h28" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
          <Rect x={42} y={42} width={50} height={50} rx={14} fill={fixed.volt} stroke={ink} strokeWidth={sw} />
          <Path d="M55 60h24M55 74h24" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {kind === 'sequence' && (
        <>
          {[0, 1, 2].map((i) => (
            <Circle key={i} cx={22 + i * 28} cy={50 + (i - 1) * 12} r={15} fill={i === 2 ? fixed.volt : '#fff'} stroke={ink} strokeWidth={sw} />
          ))}
          <Path d="M36 46l8-4M64 54l8-4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {kind === 'pattern' && (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Rect
              key={i}
              x={8 + (i % 3) * 30}
              y={8 + Math.floor(i / 3) * 30}
              width={24}
              height={24}
              rx={7}
              fill={[0, 4, 5, 7].includes(i) ? fixed.volt : '#fff'}
              stroke={ink}
              strokeWidth={5}
            />
          ))}
        </>
      )}
      {kind === 'phrase' && (
        <>
          <Path d="M10 22h80v46H46l-18 18V68H10z" fill="#fff" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <Path d="M26 40h48M26 54h30" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M66 50v12" stroke={fixed.ink} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {kind === 'colors' && (
        <>
          <Circle cx={36} cy={38} r={24} fill={fixed.popSky} stroke={ink} strokeWidth={sw} />
          <Circle cx={64} cy={38} r={24} fill={fixed.popCoral} stroke={ink} strokeWidth={sw} />
          <Circle cx={50} cy={64} r={24} fill={fixed.volt} stroke={ink} strokeWidth={sw} />
        </>
      )}
      {kind === 'scramble' && (
        <>
          <Rect x={8} y={30} width={26} height={30} rx={7} fill="#fff" stroke={ink} strokeWidth={sw} transform="rotate(-10 21 45)" />
          <Rect x={37} y={22} width={26} height={30} rx={7} fill={fixed.volt} stroke={ink} strokeWidth={sw} transform="rotate(8 50 37)" />
          <Rect x={66} y={34} width={26} height={30} rx={7} fill="#fff" stroke={ink} strokeWidth={sw} transform="rotate(-4 79 49)" />
          <Path d="M24 80h52" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {kind === 'steps' && (
        <>
          <Path d="M20 62c-2-14 2-30 12-30s12 14 8 26-4 18-12 18-7-6-8-14z" fill="#fff" stroke={ink} strokeWidth={sw} strokeLinejoin="round" transform="rotate(-10 30 58)" />
          <Path d="M58 46c-2-14 2-30 12-30s12 14 8 26-4 18-12 18-7-6-8-14z" fill={fixed.volt} stroke={ink} strokeWidth={sw} strokeLinejoin="round" transform="rotate(10 68 42)" />
        </>
      )}
      {kind === 'jumps' && (
        <>
          <Circle cx={50} cy={14} r={9} fill="#fff" stroke={ink} strokeWidth={sw} />
          <Path d="M50 24v26M50 50l-14 16M50 50l14 16M30 34l20 6 20-6" stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M28 86h44" stroke={fixed.volt} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M18 72l-6 6M82 72l6 6" stroke={ink} strokeWidth={5} strokeLinecap="round" />
        </>
      )}
      {kind === 'squats' && (
        <>
          <Circle cx={50} cy={18} r={10} fill="#fff" stroke={ink} strokeWidth={sw} />
          <Path d="M50 30v24M50 54l-16 10 6 20M50 54l16 10-6 20M32 40h36" stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M84 30v36M76 58l8 8 8-8" stroke={fixed.volt} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      )}
      {kind === 'shake' && (
        <>
          <Rect x={32} y={14} width={36} height={66} rx={10} fill="#fff" stroke={ink} strokeWidth={sw} transform="rotate(-12 50 47)" />
          <Path d="M14 34c-5 8-5 18 0 26M86 38c5 8 5 18 0 26" stroke={ink} strokeWidth={sw} strokeLinecap="round" fill="none" />
          <Circle cx={50} cy={66} r={4} fill={ink} transform="rotate(-12 50 47)" />
        </>
      )}
    </Svg>
  );
}

export function CheckIcon({ color = fixed.ink, size: s = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24" aria-hidden>
      <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xxs + 2,
    minHeight: size.chip,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  // The next puzzle's dot: larger, with a ring in the text colour.
  dotNext: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
