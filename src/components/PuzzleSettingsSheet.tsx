import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DIFFICULTIES,
  difficultyTitle,
  AFFIRM_COUNT,
  AFFIRM_REPEAT,
  AffirmSettings,
  affirmSettings,
  CUSTOM_AFFIRM_MAX,
  hasLevels,
  isTimedMove,
  kindTitle,
  levelExample,
  levelFor,
  MOVE_RANGE,
  MOVE_SECONDS,
  moveTarget,
  PuzzleConfig,
  PuzzleKind,
} from '@/puzzle/puzzleKit';
import { useSquatProfile } from '@/puzzle/squatProfile';
import { AFFIRM_CATEGORIES, AffirmCategory } from '@/puzzle/affirmations';
import { type, useTheme } from '@/theme/theme';
import { fixed, radius, size, space } from '@/theme/tokens';
import { Chip, ChipRow, Row, Stepper } from './editorUI';
import { CloseIcon, PlusIcon } from './icons';
import { haptic, PrimaryButton, Squish, Txt } from './primitives';
import { KindIcon, kindColor } from './puzzleUI';

type Props = {
  /** The puzzle being edited; null hides the sheet. */
  kind: PuzzleKind | null;
  config: PuzzleConfig;
  onChange: (p: Partial<PuzzleConfig>) => void;
  /** Squats: open calibration (the sheet closes first). */
  onCalibrate: () => void;
  onClose: () => void;
};

/** Bottom sheet with one puzzle's own setting: its difficulty, count or length. Changes apply as you tap. */
export function PuzzleSettingsSheet({ kind, config, onChange, onCalibrate, onClose }: Props) {
  return (
    <Modal visible={kind != null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {kind != null && <Sheet kind={kind} config={config} onChange={onChange} onCalibrate={onCalibrate} onClose={onClose} />}
    </Modal>
  );
}

const MOVE_NAME = { steps: 'Walk', jumps: 'Jump', squats: 'Squats', shake: 'Shakes' } as const;

function Sheet({ kind, config, onChange, onCalibrate, onClose }: Omit<Props, 'kind'> & { kind: PuzzleKind }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const calibrated = useSquatProfile() !== null;

  let body: React.ReactNode;
  if (kind === 'phrase') {
    body = <AffirmSettingsBody config={config} onChange={onChange} />;
  } else if (hasLevels(kind)) {
    const level = levelFor(config, kind);
    body = (
      <>
        <ChipRow
          fill
          label={`${kindTitle[kind]} difficulty`}
          value={level}
          onChange={(d) => onChange({ levels: { ...config.levels, [kind]: d } })}
          options={DIFFICULTIES.map((d) => ({ value: d, label: difficultyTitle[d], a11y: `${difficultyTitle[d]}. ${levelExample[kind][d]}` }))}
        />
        <Txt variant="subheadline" color={c.textSecondary} accessibilityLiveRegion="polite">{levelExample[kind][level]}</Txt>
      </>
    );
  } else if (isTimedMove(kind)) {
    body = (
      <>
        <ChipRow
          fill
          label={`${MOVE_NAME[kind]} for how long`}
          value={moveTarget(kind, config.difficulty, config.moves)}
          onChange={(n) => onChange({ moves: { ...config.moves, [kind]: n } })}
          options={MOVE_SECONDS.map((sec) => ({ value: sec, label: `${sec} sec`, a11y: `${sec} seconds` }))}
        />
        <Txt variant="subheadline" color={c.textSecondary}>The clock only runs while you’re moving.</Txt>
      </>
    );
  } else {
    body = (
      <>
        <Row title={MOVE_NAME[kind]} detail="How many to stop the alarm">
          <Stepper
            label={MOVE_NAME[kind]}
            value={moveTarget(kind, config.difficulty, config.moves)}
            min={MOVE_RANGE[kind].min}
            max={MOVE_RANGE[kind].max}
            step={MOVE_RANGE[kind].step}
            onChange={(n) => onChange({ moves: { ...config.moves, [kind]: n } })}
          />
        </Row>
        {kind === 'squats' && (
          <Row title="Calibration" detail={calibrated ? 'Tuned to how you squat' : 'Not set up yet, so general settings are used'}>
            <Squish
              onPress={onCalibrate}
              accessibilityRole="button"
              accessibilityLabel={calibrated ? 'Recalibrate squats' : 'Set up squat calibration'}
              style={[styles.calibrate, { backgroundColor: c.surfaceRaised }]}
            >
              <Txt variant="button" color={c.textPrimary}>{calibrated ? 'Recalibrate' : 'Set up'}</Txt>
            </Squish>
          </Row>
        )}
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={onClose} accessibilityRole="button" accessibilityLabel={`Close ${kindTitle[kind]} settings`} />
      <Animated.View
        entering={SlideInDown.springify().damping(22).stiffness(220)}
        style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + space.lg }]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: c.separator }]} />
        <View style={styles.header}>
          <View style={[styles.badge, { backgroundColor: kindColor[kind] }]}>
            <KindIcon kind={kind} size={26} />
          </View>
          <Txt variant="title" accessibilityRole="header">{kindTitle[kind]}</Txt>
        </View>
        <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" bounces={false}>
          {body}
        </ScrollView>
        <View style={{ paddingTop: space.xs }}>
          <PrimaryButton label="Done" onPress={onClose} />
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

/** Affirmations: how many, times to write each, themes, and the person's own lines. */
function AffirmSettingsBody({ config, onChange }: Pick<Props, 'config' | 'onChange'>) {
  const { c } = useTheme();
  const a = affirmSettings(config.affirm);
  const [draft, setDraft] = useState('');
  const set = (p: Partial<AffirmSettings>) => onChange({ affirm: { ...a, ...p } });
  const toggle = (id: AffirmCategory) =>
    set({ categories: a.categories.includes(id) ? a.categories.filter((x) => x !== id) : AFFIRM_CATEGORIES.map((x) => x.id).filter((x) => x === id || a.categories.includes(x)) });
  const line = draft.trim();
  const canAdd = line.length > 0 && a.custom.length < CUSTOM_AFFIRM_MAX.lines && !a.custom.includes(line);
  const add = () => {
    if (!canAdd) return;
    haptic.tick();
    set({ custom: [...a.custom, line] });
    setDraft('');
  };
  const onlyCustom = a.categories.length === 0 && a.custom.length > 0;
  const nothing = a.categories.length === 0 && a.custom.length === 0;

  return (
    <>
      <Row title="Affirmations" detail={a.count === 1 ? '1 different line' : `${a.count} different lines`}>
        <Stepper label="Affirmations" value={a.count} min={AFFIRM_COUNT.min} max={AFFIRM_COUNT.max} onChange={(count) => set({ count })} />
      </Row>
      <Row title="Write each" detail={a.repeat === 1 ? 'Once' : `${a.repeat} times`}>
        <Stepper label="Times to write each" value={a.repeat} min={AFFIRM_REPEAT.min} max={AFFIRM_REPEAT.max} onChange={(repeat) => set({ repeat })} />
      </Row>

      <View style={{ gap: space.xs }}>
        <Txt variant="headline" accessibilityRole="header">Themes</Txt>
        <View style={styles.wrap} accessibilityLabel="Themes, choose any">
          {AFFIRM_CATEGORIES.map((cat) => (
            <Chip key={cat.id} multi label={`${cat.emoji} ${cat.title}`} accessibilityLabel={cat.title} on={a.categories.includes(cat.id)} onPress={() => toggle(cat.id)} />
          ))}
        </View>
        {(onlyCustom || nothing) && (
          <Txt variant="footnote" color={c.textSecondary}>{onlyCustom ? 'Only your own affirmations are used.' : 'No themes picked, so all of them are used.'}</Txt>
        )}
      </View>

      <View style={{ gap: space.xs }}>
        <Txt variant="headline" accessibilityRole="header">Your own</Txt>
        {a.custom.map((l) => (
          <View key={l} style={[styles.customLine, { backgroundColor: c.surfaceRaised }]}>
            <Txt variant="body" style={{ flex: 1 }}>{l}</Txt>
            <Squish
              onPress={() => set({ custom: a.custom.filter((x) => x !== l) })}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${l}`}
              hitSlop={8}
              style={styles.remove}
            >
              <CloseIcon color={c.textSecondary} size={16} />
            </Squish>
          </View>
        ))}
        {a.custom.length < CUSTOM_AFFIRM_MAX.lines && (
          <View style={styles.addRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={add}
              placeholder="Write your own affirmation"
              placeholderTextColor={c.textTertiary}
              maxLength={CUSTOM_AFFIRM_MAX.chars}
              autoCapitalize="sentences"
              returnKeyType="done"
              submitBehavior="submit"
              accessibilityLabel="Your own affirmation"
              style={[type.body, styles.input, { backgroundColor: c.surfaceRaised, color: c.textPrimary }]}
            />
            <Squish
              onPress={add}
              disabled={!canAdd}
              accessibilityRole="button"
              accessibilityLabel="Add affirmation"
              style={[styles.addButton, { backgroundColor: c.textPrimary }]}
            >
              <PlusIcon color={c.bg} size={22} />
            </Squish>
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderCurve: 'continuous',
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.md,
  },
  bodyScroll: { flexGrow: 0, maxHeight: 520 },
  body: { gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  customLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderRadius: radius.sm, paddingLeft: space.md, paddingVertical: space.xs, borderCurve: 'continuous' },
  remove: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  input: { flex: 1, minHeight: 48, borderRadius: radius.sm, paddingHorizontal: space.md },
  addButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: space.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous', borderWidth: 0, borderColor: fixed.ink },
  calibrate: { minHeight: size.minTap, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: size.minTap / 2 },
});
