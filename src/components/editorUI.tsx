import { ReactNode, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';
import { BetaTag } from './SquatLive';
import { isMoveKind, kindTitle, PUZZLE_KINDS, PuzzleKind } from '@/puzzle/puzzleKit';
import { useTheme } from '@/theme/theme';
import { fixed, radius, size, space } from '@/theme/tokens';
import { ChevronIcon } from './icons';
import { haptic, lift, Squish, Toggle, Txt } from './primitives';
import { CheckIcon, KindIcon, kindBlurb, kindColor } from './puzzleUI';

// MARK: Section scaffolding

export function Section({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={{ flex: 1, gap: space.xxs }}>
          <Txt variant="headline" accessibilityRole="header">{title}</Txt>
          {hint ? <Txt variant="subheadline" color={c.textSecondary}>{hint}</Txt> : null}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

/** A `surface` group of rows, separated by hairlines. */
export function Group({ children }: { children: ReactNode }) {
  const { c, scheme } = useTheme();
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: c.surface }, scheme === 'light' && lift]}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <View style={[styles.hairline, { backgroundColor: c.separator }]} />}
          {child}
        </View>
      ))}
    </View>
  );
}

export function Row({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="headline">{title}</Txt>
        {detail ? <Txt variant="subheadline" color={c.textSecondary}>{detail}</Txt> : null}
      </View>
      {children}
    </View>
  );
}

export function ToggleRow({ title, detail, value, onChange }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row title={title} detail={detail}>
      <Toggle
        value={value}
        onValueChange={(v) => {
          haptic.tick();
          onChange(v);
        }}
        accessibilityLabel={title}
      />
    </Row>
  );
}

/**
 * A row that shows its current value and expands in place to edit it (progressive disclosure).
 * Keeps the editor short: settings stay one line until you want them.
 */
export function Disclosure({
  title,
  summary,
  summaryLabel,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary: ReactNode;
  /** Spoken current value when `summary` is not plain text. */
  summaryLabel?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { c } = useTheme();
  return (
    <View>
      <Pressable
        onPress={() => {
          haptic.tick();
          onToggle();
        }}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityValue={{ text: summaryLabel ?? (typeof summary === 'string' ? summary : undefined) }}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
      >
        {/* A text summary reads as a sentence under the title; a visual one (the puzzle chip) sits on the right. */}
        <View style={styles.rowText}>
          <Txt variant="headline">{title}</Txt>
          {typeof summary === 'string' ? <Txt variant="subheadline" color={c.textSecondary}>{summary}</Txt> : null}
        </View>
        {typeof summary !== 'string' ? <View style={styles.summary}>{summary}</View> : null}
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <ChevronIcon color={c.textSecondary} size={18} />
        </View>
      </Pressable>
      {open && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.panel}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

// MARK: Chips

/** `multi`: one of several that can be on together (a checkbox, not a radio). */
export function Chip({ label, on, onPress, accessibilityLabel, fill, multi }: { label: string; on: boolean; onPress: () => void; accessibilityLabel?: string; fill?: boolean; multi?: boolean }) {
  const { c } = useTheme();
  return (
    <Squish
      onPress={() => {
        haptic.tick();
        onPress();
      }}
      hapticOnPress={false}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: on, selected: on }}
      hitSlop={4}
      outerStyle={fill && styles.chipOuterFill}
      style={[styles.chip, fill && styles.chipFill, { backgroundColor: on ? c.textPrimary : c.surfaceRaised }]}
    >
      <Txt variant="footnote" color={on ? c.bg : c.textPrimary} numberOfLines={1}>{label}</Txt>
    </Squish>
  );
}

export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
  label,
  fill,
}: {
  options: { value: T; label: string; a11y?: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** Share one row equally instead of wrapping. */
  fill?: boolean;
}) {
  return (
    <View style={[styles.chips, fill && styles.chipsFill]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => (
        <Chip key={String(o.value)} fill={fill} label={o.label} accessibilityLabel={o.a11y} on={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

// MARK: Slider

/**
 * Drag or tap along the track to set a value. `onChange` follows the finger; `onCommit` fires once
 * on release (e.g. to play a preview). Screen readers swipe up / down to step it.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onCommit,
  format = (v) => String(v),
  color,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
  format?: (v: number) => string;
  color?: string;
}) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const last = useRef(value);
  const snap = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  // The thumb's centre runs from THUMB / 2 to width - THUMB / 2.
  const fromX = (x: number) => (width > THUMB ? snap(min + Math.min(1, Math.max(0, (x - THUMB / 2) / (width - THUMB))) * (max - min)) : value);
  const move = (x: number) => {
    const v = Number(fromX(x).toFixed(4));
    if (v === last.current) return;
    if (Math.round(v * 100) % 10 === 0) haptic.tick(); // a light click every tenth
    last.current = v;
    onChange(v);
  };
  const fraction = (value - min) / (max - min);
  const left = fraction * Math.max(0, width - THUMB);
  const fill = color ?? c.voltText;
  const stepBy = (dir: 1 | -1) => {
    const v = Number(snap(value + dir * step).toFixed(4));
    if (v === value) return;
    onChange(v);
    onCommit?.(v);
  };

  return (
    <View style={{ gap: space.xs }}>
      <View style={styles.sliderHead}>
        <Txt variant="headline">{label}</Txt>
        <Txt variant="headline" color={c.textSecondary} style={{ fontVariant: ['tabular-nums'] }}>{format(value)}</Txt>
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          last.current = value;
          move(e.nativeEvent.locationX);
        }}
        onResponderMove={(e) => move(e.nativeEvent.locationX)}
        onResponderRelease={() => onCommit?.(last.current)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: format(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => stepBy(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={styles.sliderHit}
      >
        <View pointerEvents="none" style={[styles.sliderTrack, { backgroundColor: c.surfaceRaised }]}>
          <View style={[styles.sliderFill, { width: left + 4, backgroundColor: fill }]} />
        </View>
        <View pointerEvents="none" style={[styles.sliderThumb, { left, backgroundColor: c.textPrimary, borderColor: fill }]} />
      </View>
    </View>
  );
}
const THUMB = 28;

// MARK: Stepper

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  format = String,
  step = 1,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  /** How much each − / + changes the value. */
  step?: number;
}) {
  const set = (v: number) => {
    haptic.tick();
    onChange(Math.min(max, Math.max(min, v)));
  };
  return (
    <View
      style={styles.stepper}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
    >
      <StepButton label="−" disabled={value <= min} onPress={() => set(value - step)} />
      <Txt variant="headline" style={styles.stepValue}>{format(value)}</Txt>
      <StepButton label="+" disabled={value >= max} onPress={() => set(value + step)} />
    </View>
  );
}

function StepButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  const { c } = useTheme();
  return (
    <Squish
      onPress={onPress}
      disabled={disabled}
      hapticOnPress={false}
      aria-hidden
      style={[styles.stepBtn, { backgroundColor: c.surfaceRaised }]}
    >
      <Txt variant="button" style={{ fontSize: 20, lineHeight: 24 }}>{label}</Txt>
    </Squish>
  );
}

// MARK: Puzzle picker ("pick your poison")

/**
 * Pick one or more puzzles; with several, the alarm uses one per ring, taking turns.
 * `null` = no puzzle: the alarm shows a plain Stop button. The last selected puzzle can't be
 * unticked (choose "No puzzle" instead), so there is always a way to stop the alarm.
 */
/**
 * `setting`: a picked puzzle's current setting ("Hard", "30 sec"), shown on its card as a button that
 * calls `onEdit` to change it. Tapping the rest of the card picks / unpicks it.
 */
export function PuzzlePicker({
  value,
  onChange,
  setting,
  onEdit,
}: {
  value: PuzzleKind[] | null;
  onChange: (k: PuzzleKind[] | null) => void;
  setting?: (k: PuzzleKind) => string;
  onEdit?: (k: PuzzleKind) => void;
}) {
  const { c, scheme } = useTheme();
  const offSelected = value === null;
  const toggle = (k: PuzzleKind) => {
    if (!value) return onChange([k]);
    if (!value.includes(k)) return onChange(PUZZLE_KINDS.filter((x) => x === k || value.includes(x)));
    if (value.length > 1) onChange(value.filter((x) => x !== k));
  };
  const tile = (k: PuzzleKind) => {
    const selected = !!value?.includes(k);
    const onlyOne = selected && value?.length === 1;
    return (
      <View key={k} style={styles.tileWrap}>
        <View style={[styles.ring, { borderColor: selected ? c.voltText : 'transparent' }]}>
          <Squish
            onPress={() => toggle(k)}
            accessibilityRole="checkbox"
            accessibilityLabel={`${kindTitle[k]}, ${kindBlurb[k]}`}
            accessibilityHint={onlyOne ? 'Your only puzzle. Pick another first, or choose No puzzle.' : undefined}
            accessibilityState={{ checked: selected }}
            style={[styles.tile, { backgroundColor: kindColor[k] }, scheme === 'light' && lift]}
          >
            <View style={styles.tileTitle}>
              <Txt variant="tileLabel" color={fixed.ink}>{kindTitle[k]}</Txt>
              {k === 'squats' && <BetaTag onPop />}
            </View>
            <Txt variant="footnote" color={fixed.ink}>{kindBlurb[k]}</Txt>
            <View style={styles.tileArt}>
              <View style={{ transform: [{ rotate: '-6deg' }] }}>
                <KindIcon kind={k} size={34} />
              </View>
            </View>
            {selected && (
              <View style={[styles.selectedBadge, { backgroundColor: fixed.ink }]}>
                <CheckIcon color={fixed.volt} size={18} />
              </View>
            )}
          </Squish>
          {/* Outside the card's button so screen readers reach it on its own */}
          {selected && setting && onEdit && (
            <Squish
              onPress={() => onEdit(k)}
              accessibilityRole="button"
              accessibilityLabel={`${kindTitle[k]}: ${setting(k)}. Change`}
              hitSlop={8}
              outerStyle={styles.editPillWrap}
              style={[styles.editPill, { backgroundColor: fixed.ink }]}
            >
              <Txt variant="footnote" color={fixed.volt} style={styles.editPillText}>{setting(k)}</Txt>
              <ChevronIcon color={fixed.volt} size={14} />
            </Squish>
          )}
        </View>
      </View>
    );
  };
  return (
    <View style={styles.picker}>
      <View style={styles.tiles} accessibilityLabel="Puzzles, choose one or more">
        {PUZZLE_KINDS.filter((k) => !isMoveKind(k)).map(tile)}
        <View style={styles.tileWrap}>
          <View style={[styles.ring, { borderColor: offSelected ? c.voltText : 'transparent' }]}>
            <Squish
              onPress={() => onChange(null)}
              accessibilityRole="button"
              accessibilityLabel="No puzzle, just a Stop button"
              accessibilityState={{ selected: offSelected }}
              style={[styles.tile, { backgroundColor: c.surfaceRaised }, scheme === 'light' && lift]}
            >
              <Txt variant="tileLabel">No puzzle</Txt>
              <Txt variant="footnote" color={c.textSecondary}>just a Stop button</Txt>
              <View style={styles.tileArt}>
                <Svg width={34} height={34} viewBox="0 0 100 100" aria-hidden>
                  <Rect x={22} y={22} width={56} height={56} rx={14} fill={c.textPrimary} />
                </Svg>
              </View>
              {offSelected && (
                <View style={[styles.selectedBadge, { backgroundColor: fixed.ink }]}>
                  <CheckIcon color={fixed.volt} size={18} />
                </View>
              )}
            </Squish>
          </View>
        </View>
      </View>
      <Txt variant="headline" accessibilityRole="header">Movement</Txt>
      <View style={styles.tiles} accessibilityLabel="Movement, choose one or more">
        {PUZZLE_KINDS.filter(isMoveKind).map(tile)}
      </View>
    </View>
  );
}

/** Capsule button filled with a pop colour — puzzle context only ("Preview puzzle"). */
export function PopButton({ label, color, onPress, icon }: { label: string; color: string; onPress: () => void; icon?: ReactNode }) {
  const { scheme } = useTheme();
  return (
    <Squish
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.popButton, { backgroundColor: color }, scheme === 'light' && lift]}
    >
      {icon}
      <Txt variant="button" color={fixed.ink}>{label}</Txt>
    </Squish>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.md },
  section: { gap: space.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  group: { borderRadius: radius.lg, paddingHorizontal: space.lg, borderCurve: 'continuous' },
  hairline: { height: StyleSheet.hairlineWidth * 2 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  rowText: { flex: 1, gap: 2 },
  summary: { flexShrink: 1, alignItems: 'flex-end' },
  panel: { gap: space.lg, paddingBottom: space.lg },
  chips: { flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' },
  chip: { minHeight: size.minTap, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center' },
  chipsFill: { flexWrap: 'nowrap' },
  chipOuterFill: { flex: 1 },
  chipFill: { paddingHorizontal: space.xs, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepBtn: { width: size.minTap, height: size.minTap, borderRadius: size.minTap / 2, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 28, textAlign: 'center', fontVariant: ['tabular-nums'] },
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sliderHit: { height: size.minTap, justifyContent: 'center' },
  sliderTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginHorizontal: THUMB / 2 - 4 },
  sliderFill: { height: '100%', borderRadius: 4 },
  sliderThumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 3 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.sm / 2, rowGap: space.sm },
  tileWrap: { width: '50%', paddingHorizontal: space.sm / 2 },
  ring: { borderWidth: 3, borderRadius: radius.lg + 6, padding: 3 },
  tile: { minHeight: 100, borderRadius: radius.lg, padding: space.md, gap: space.xxs, borderCurve: 'continuous' },
  tileTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
  tileArt: { flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', marginTop: space.xs },
  editPillWrap: { position: 'absolute', left: 3 + space.md, bottom: 3 + space.md },
  editPill: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32, paddingLeft: space.sm, paddingRight: space.xs, borderRadius: 16 },
  editPillText: { fontWeight: '700' },
  selectedBadge: { position: 'absolute', top: space.sm, right: space.sm, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  popButton: {
    minHeight: size.button,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
});
