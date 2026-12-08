import DateTimePicker from '@react-native-community/datetimepicker';
import { AudioPlayer, useAudioPlayer } from 'expo-audio';
import { Pedometer } from 'expo-sensors';
import { squatProfile } from '@/puzzle/squatProfile';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, TextStyle, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alarm, alarmStore, dayKey, puzzleRotation, fromDayKey, isPresetSnooze, MAX_ALARMS, newAlarm, occurrences, SNOOZE_MAX_MINUTES, SNOOZE_MIN_MINUTES, SNOOZE_PRESETS, Weekday } from '@/alarms/alarmStore';
import { alarmDate, dayInitial, dayName, repeatSummary, ringsIn, splitTime, WEEK } from '@/alarms/format';
import { requestNotificationPermission } from '@/alarms/scheduler';
import { toneAsset, TONES, ToneId, VOLUME_RANGE } from '@/alarms/tones';
import { DatePickerSheet } from '@/components/DatePickerSheet';
import { PuzzleSettingsSheet } from '@/components/PuzzleSettingsSheet';
import { confirmAction, notify } from '@/components/dialogs';
import { ChipRow, Disclosure, Slider, Group, PopButton, PuzzlePicker, Row, Section, Stepper, ToggleRow } from '@/components/editorUI';
import { CalendarIcon } from '@/components/icons';
import { TimeWheel } from '@/components/TimeWheel';
import { contentColumn, haptic, PrimaryButton, Squish, Txt } from '@/components/primitives';
import { kindColor, PuzzleChip } from '@/components/puzzleUI';
import { useNow } from '@/hooks/useNow';
import { kindsSpoken, kindTitle, PuzzleKind, puzzleDetail, puzzleSetting } from '@/puzzle/puzzleKit';
import { type, useTheme } from '@/theme/theme';
import { fixed, size, space } from '@/theme/tokens';

type Params = { id: string; date?: string; hour?: string; minute?: string };

const pad2 = (v: number) => String(v).padStart(2, '0');
const percent = (v: number) => `${Math.round(v * 100)}%`;
const PREVIEW_MS = 4000;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** iPhone's spinner shows AM/PM itself; the 24-hour wheels (Android, web) get the time in the user's format. */
const timeLine = (next: Date, now: Date) =>
  Platform.OS === 'ios' ? capitalize(ringsIn(next, now)) : `${splitTime(next).spoken} · ${ringsIn(next, now)}`;
// Drops the browser's focus box on web; the underline shows focus instead.
const noWebOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined;

/** Plays a few seconds of a tone at a volume. A factory (not inline) so the player is only touched outside render. */
function createTonePreview(player: AudioPlayer) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const quietly = (fn: () => void) => {
    try {
      fn();
    } catch {
      // Player released on unmount, or unavailable (web) — preview is a nicety.
    }
  };
  return {
    play(tone: ToneId, volume: number) {
      if (timer) clearTimeout(timer);
      quietly(() => {
        player.replace(toneAsset[tone]);
        player.volume = volume;
        player.play();
      });
      timer = setTimeout(() => quietly(() => player.pause()), PREVIEW_MS);
    },
    dispose() {
      if (timer) clearTimeout(timer);
    },
  };
}

function useTonePreview() {
  const player = useAudioPlayer(toneAsset.classic);
  const [preview] = useState(() => createTonePreview(player));
  useEffect(() => () => preview.dispose(), [preview]);
  return preview.play;
}

function initialDraft(p: Params): { draft: Alarm; isNew: boolean } {
  const saved = p.id !== 'new' ? alarmStore.get(p.id) : undefined;
  if (saved) return { draft: { ...saved, repeat: [...saved.repeat], puzzle: { ...saved.puzzle } }, isNew: false };
  const a = newAlarm(Number(p.hour ?? 7) || 7, Number(p.minute ?? 0) || 0);
  if (p.date && /^\d{4}-\d{2}-\d{2}$/.test(p.date)) {
    a.repeat = [];
    a.date = p.date;
  }
  return { draft: a, isNew: true };
}

export default function AlarmEditor() {
  const params = useLocalSearchParams<Params>();
  const { c, scheme } = useTheme();
  const now = useNow(30_000);

  const [{ draft: initial, isNew }] = useState(() => initialDraft(params));
  const [draft, setDraft] = useState<Alarm>(initial);
  /** Custom snooze length picked (or the saved length isn't one of the presets). */
  const [customSnooze, setCustomSnooze] = useState(() => !isPresetSnooze(initial.snoozeMinutes));
  const patch = (p: Partial<Alarm>) => setDraft((d) => ({ ...d, ...p }));
  const patchPuzzle = (p: Partial<Alarm['puzzle']>) => setDraft((d) => ({ ...d, puzzle: { ...d.puzzle, ...p } }));

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  // Swipe-down / Cancel with unsaved changes asks first (MASTER §6 System controls).
  const [leaving, setLeaving] = useState(false);
  const allowLeave = usePreventRemove(dirty && !leaving, ({ repeat }) => {
    confirmAction({
      title: isNew ? 'Discard this alarm?' : 'Discard changes?',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      destructive: true,
      onConfirm: () => {
        setLeaving(true);
        repeat();
      },
    });
  });

  // With no history (opened by a deep link or after a reload) router.back() is a silent no-op, so go home.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const close = () => {
    setLeaving(true);
    allowLeave();
    goBack();
  };

  const save = async () => {
    // A dated one-off whose time has already passed today rolls to "next time" instead of never ringing.
    const fixed = draft.repeat.length === 0 && draft.date && occurrences(draft, new Date()).length === 0 ? { ...draft, date: undefined } : draft;
    if (!alarmStore.upsert({ ...fixed, enabled: true, label: fixed.label.trim() })) {
      haptic.error();
      notify(`That’s ${MAX_ALARMS} alarms`, 'Delete or reuse one to add another.');
      return;
    }
    haptic.success();
    close();
    await requestNotificationPermission().catch(() => {});
  };

  const remove = () => {
    confirmAction({
      title: 'Delete this alarm?',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        alarmStore.remove(draft.id);
        haptic.press();
        close();
      },
    });
  };

  const preview = () =>
    router.push({
      pathname: '/ring',
      params: {
        kinds: draft.puzzle.kinds.join(','),
        kind: puzzleRotation.next(draft),
        difficulty: draft.puzzle.difficulty,
        moves: JSON.stringify(draft.puzzle.moves ?? {}),
        levels: JSON.stringify(draft.puzzle.levels ?? {}),
        affirm: JSON.stringify(draft.puzzle.affirm ?? {}),
        gentle: draft.gentle ? '1' : '0',
        label: draft.label.trim() || 'Preview',
        tone: draft.tone,
        volume: String(draft.volume),
        vibrate: draft.vibrate ? '1' : '0',
        requirePuzzle: draft.requirePuzzle ? '1' : '0',
      },
    });

  const playTone = useTonePreview();
  const pickTone = (tone: ToneId) => {
    patch({ tone });
    playTone(tone, draft.volume);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Picking a date makes this a one-time alarm on that day, so the repeat days are cleared.
  const pickDate = (d: Date) => patch({ date: dayKey(d), repeat: [] });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const openCalendar = () => {
    haptic.tick();
    setCalendarOpen(true);
  };

  const next = occurrences(draft, now)[0];

  const toggleDay = (d: Weekday) => {
    haptic.tick();
    setDraft((a) => {
      const repeat = a.repeat.includes(d) ? a.repeat.filter((x) => x !== d) : [...a.repeat, d].sort();
      return { ...a, repeat, date: repeat.length ? undefined : a.date };
    });
  };

  const choosePuzzles = (kinds: PuzzleKind[] | null) => {
    // Steps need Motion & Fitness: ask now, while setting up, rather than when the alarm rings.
    if (kinds?.includes('steps') && !draft.puzzle.kinds.includes('steps')) Pedometer.requestPermissionsAsync().catch(() => {});
    // First time picking squats: learn how this person squats.
    if (kinds?.includes('squats') && !draft.puzzle.kinds.includes('squats') && !squatProfile.get()) router.push('/calibrate-squats');
    setDraft((d) => (kinds ? { ...d, requirePuzzle: true, puzzle: { ...d.puzzle, kinds } } : { ...d, requirePuzzle: false }));
  };
  const kinds = draft.puzzle.kinds;
  /** The puzzle whose settings sheet is open. */
  const [editing, setEditing] = useState<PuzzleKind | null>(null);

  /** Which collapsible row is open; one at a time keeps the screen short. */
  const [open, setOpen] = useState<'stop' | 'sound' | 'snooze' | null>(null);
  const toggleOpen = (k: NonNullable<typeof open>) => setOpen((o) => (o === k ? null : k));

  const toneTitle = TONES.find((t) => t.id === draft.tone)?.title ?? 'Classic';
  const soundSummary = `${toneTitle} tone, ${percent(draft.volume)} volume, ${draft.vibrate ? 'with vibration' : 'no vibration'}`;
  const snoozeSummary =
    draft.snoozeLimit === 0
      ? 'Off'
      : draft.snoozeLimit === 1
        ? `Once, for ${draft.snoozeMinutes} minutes`
        : `Up to ${draft.snoozeLimit} times, ${draft.snoozeMinutes} minutes each`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={Platform.OS === 'ios' ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}>
      {/* Top bar */}
      <View style={styles.bar}>
        <Txt variant="subheadline" color={c.textSecondary} accessibilityRole="header">{isNew ? 'New alarm' : 'Edit alarm'}</Txt>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.scroll, contentColumn]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {/* Time */}
          <View style={styles.timeCard}>
            {Platform.OS !== 'ios' ? (
              // Android Clock–style wheels on Android and web; iPhone keeps its native spinner.
              <View style={styles.wheels}>
                <TimeWheel label="Hour" value={draft.hour} min={0} max={23} onChange={(hour) => patch({ hour })} format={pad2} />
                <Txt variant="title" style={styles.colon}>:</Txt>
                <TimeWheel label="Minute" value={draft.minute} min={0} max={59} onChange={(minute) => patch({ minute })} format={pad2} />
              </View>
            ) : (
              <DateTimePicker
                value={alarmDate(draft)}
                mode="time"
                display="spinner"
                themeVariant={scheme}
                textColor={c.textPrimary}
                onValueChange={(_, d) => patch({ hour: d.getHours(), minute: d.getMinutes() })}
                style={styles.picker}
                accessibilityLabel="Alarm time"
              />
            )}
            <Txt variant="subheadline" color={c.textSecondary} style={styles.center} accessibilityLiveRegion="polite">
              {next ? timeLine(next, now) : 'Pick a time'}
            </Txt>
          </View>

          {/* Name — a plain underlined field */}
          <TextInput
            value={draft.label}
            onChangeText={(label) => patch({ label })}
            onFocus={() => setNameFocused(true)}
            onBlur={() => setNameFocused(false)}
            placeholder="Alarm name"
            placeholderTextColor={c.textTertiary}
            selectionColor={c.voltText}
            cursorColor={c.voltText}
            maxLength={40}
            returnKeyType="done"
            accessibilityLabel="Alarm name"
            style={[type.body, styles.nameInput, noWebOutline, { color: c.textPrimary, borderBottomColor: nameFocused ? c.voltText : c.separator }]}
          />

          <Section
            title="Repeat"
            hint={repeatSummary(draft)}
            action={
              <Pressable
                onPress={openCalendar}
                accessibilityRole="button"
                accessibilityLabel="Set a date"
                hitSlop={8}
                style={styles.calendarButton}
              >
                <CalendarIcon color={draft.date ? c.voltText : c.textSecondary} size={22} />
              </Pressable>
            }
          >
            <View style={styles.days}>
              {WEEK.map((d) => {
                const on = draft.repeat.includes(d);
                return (
                  <Squish
                    key={d}
                    onPress={() => toggleDay(d)}
                    hapticOnPress={false}
                    accessibilityRole="checkbox"
                    accessibilityLabel={dayName(d)}
                    accessibilityState={{ checked: on }}
                    // Off days sit on a quiet raised fill so they read as buttons; on days get the accent ring.
                    style={[styles.day, on ? { borderColor: c.voltText } : { borderColor: 'transparent', backgroundColor: c.surfaceRaised }]}
                  >
                    <Txt variant="headline" color={on ? c.voltText : c.textSecondary} style={on ? styles.dayOn : undefined}>{dayInitial(d)}</Txt>
                  </Squish>
                );
              })}
            </View>
            {draft.date ? (
              <Squish onPress={() => patch({ date: undefined })} accessibilityRole="button" style={styles.clearDate}>
                <Txt variant="subheadline" color={c.voltText}>Clear date</Txt>
              </Squish>
            ) : null}
          </Section>

          <DatePickerSheet
            visible={calendarOpen}
            value={draft.date ? fromDayKey(draft.date) : (next ?? today)}
            minDate={today}
            onSelect={(d) => {
              pickDate(d);
              setCalendarOpen(false);
            }}
            onClose={() => setCalendarOpen(false)}
          />

          {/* Everything else: one line each until opened */}
          <Group>
            <Disclosure
              title="Stop with"
              open={open === 'stop'}
              onToggle={() => toggleOpen('stop')}
              summaryLabel={draft.requirePuzzle ? [kindsSpoken(kinds), puzzleDetail(draft.puzzle)].filter(Boolean).join(', ') : 'Stop button'}
              summary={
                draft.requirePuzzle ? (
                  <PuzzleChip kinds={kinds} detail={puzzleDetail(draft.puzzle)} />
                ) : (
                  'Stop button'
                )
              }
            >
              <PuzzlePicker
                value={draft.requirePuzzle ? kinds : null}
                onChange={choosePuzzles}
                setting={(k) => puzzleSetting(draft.puzzle, k)}
                onEdit={setEditing}
              />
              {draft.requirePuzzle && (
                <Txt variant="footnote" color={c.textSecondary} accessibilityLiveRegion="polite">
                  {kinds.length > 1
                    ? `Takes turns: one of these each time the alarm goes off. ${kindTitle[puzzleRotation.next(draft)]} is next.`
                    : 'Pick more than one and the alarm takes turns between them.'}
                </Txt>
              )}
              <PuzzleSettingsSheet
                kind={editing}
                config={draft.puzzle}
                onChange={patchPuzzle}
                onCalibrate={() => {
                  setEditing(null);
                  router.push('/calibrate-squats');
                }}
                onClose={() => setEditing(null)}
              />
              <PopButton label="Try it" color={kinds.length === 1 ? kindColor[kinds[0]] : fixed.volt} onPress={preview} />
            </Disclosure>

            <Disclosure title="Sound" open={open === 'sound'} onToggle={() => toggleOpen('sound')} summary={soundSummary}>
              <ChipRow label="Alarm tone" value={draft.tone} onChange={pickTone} options={TONES.map((t) => ({ value: t.id, label: t.title, a11y: `${t.title}, ${t.blurb}. Plays a preview.` }))} />
              <Slider
                label="Volume"
                value={draft.volume}
                min={VOLUME_RANGE.min}
                max={VOLUME_RANGE.max}
                step={VOLUME_RANGE.step}
                format={percent}
                onChange={(volume) => patch({ volume })}
                onCommit={(volume) => playTone(draft.tone, volume)}
              />
              <ToggleRow title="Vibrate" value={draft.vibrate} onChange={(vibrate) => patch({ vibrate })} />
              <ToggleRow title="Gentle screen" detail="Calmer ringing screen for light sleepers" value={draft.gentle} onChange={(gentle) => patch({ gentle })} />
              <Txt variant="footnote" color={c.textTertiary}>
                {Platform.OS === 'android'
                  ? 'Rings on silent and vibrate. With the app closed it uses your alarm volume.'
                  : 'With the app closed, iPhone uses your ringer volume and switch.'}
              </Txt>
            </Disclosure>

            <Disclosure
              title="Snooze"
              open={open === 'snooze'}
              onToggle={() => toggleOpen('snooze')}
              summary={snoozeSummary}
            >
              <Row title="Snoozes" detail={draft.snoozeLimit === 0 ? 'Snooze is off' : 'After the last one, it keeps ringing'}>
                <Stepper
                  label="Snoozes allowed"
                  value={draft.snoozeLimit}
                  min={0}
                  max={5}
                  onChange={(snoozeLimit) => patch({ snoozeLimit })}
                  format={(v) => (v === 0 ? 'Off' : String(v))}
                />
              </Row>
              {draft.snoozeLimit > 0 && (
                <>
                  <ChipRow<number | 'custom'>
                    fill
                    label="Snooze length"
                    value={customSnooze ? 'custom' : draft.snoozeMinutes}
                    onChange={(v) => {
                      setCustomSnooze(v === 'custom');
                      if (v !== 'custom') patch({ snoozeMinutes: v });
                    }}
                    options={[
                      ...SNOOZE_PRESETS.map((m) => ({ value: m as number | 'custom', label: `${m} min`, a11y: `${m} minutes` })),
                      { value: 'custom', label: 'Custom', a11y: 'Custom length' },
                    ]}
                  />
                  {customSnooze && (
                    <Row title="Custom length" detail="Minutes before it rings again">
                      <Stepper
                        label="Custom snooze length"
                        value={draft.snoozeMinutes}
                        min={SNOOZE_MIN_MINUTES}
                        max={SNOOZE_MAX_MINUTES}
                        onChange={(snoozeMinutes) => patch({ snoozeMinutes })}
                        format={(v) => `${v} min`}
                      />
                    </Row>
                  )}
                </>
              )}
            </Disclosure>
          </Group>

          {!isNew && (
            <Squish onPress={remove} accessibilityRole="button" accessibilityLabel="Delete alarm" style={styles.delete}>
              <Txt variant="button" color={c.danger}>Delete alarm</Txt>
            </Squish>
          )}
        </ScrollView>

        <View style={[styles.footer, contentColumn, { backgroundColor: c.bg }]}>
          <Squish onPress={goBack} hapticOnPress={false} accessibilityRole="button" accessibilityLabel="Cancel" outerStyle={styles.footerSlot} style={styles.footerButton}>
            <Txt variant="button" color={c.textSecondary}>Cancel</Txt>
          </Squish>
          <View style={styles.footerSlot}>
            <PrimaryButton
              label="Save"
              onPress={save}
              disabled={!isNew && !dirty}
              accessibilityHint={isNew ? 'Saves this alarm' : 'Saves your changes'}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  calibrate: { minHeight: size.minTap, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: size.minTap / 2 },
  bar: { alignItems: 'center', paddingTop: space.md, paddingBottom: space.xxs },
  scroll: { paddingHorizontal: space.md, paddingTop: space.xs, paddingBottom: space.xxxl, gap: space.xl },
  center: { textAlign: 'center' },
  timeCard: { paddingVertical: space.xs, gap: space.xs },
  picker: { alignSelf: 'center', height: 200 },
  wheels: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.xs },
  colon: { fontSize: 34, lineHeight: 40, marginBottom: 4, fontWeight: '300' },
  nameInput: { minHeight: size.minTap + 4, paddingVertical: space.sm, paddingHorizontal: space.xxs, borderBottomWidth: 1 },
  days: { flexDirection: 'row', justifyContent: 'space-between', gap: space.xxs },
  day: { width: size.minTap - 4, height: size.minTap - 4, margin: 2, borderRadius: size.minTap / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dayOn: { fontWeight: '600' },
  delete: { minHeight: size.minTap, alignItems: 'center', justifyContent: 'center' },
  calendarButton: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center' },
  clearDate: { minHeight: size.minTap, justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingTop: space.xs, paddingBottom: space.xs },
  footerSlot: { flex: 1 },
  footerButton: { minHeight: size.button, alignItems: 'center', justifyContent: 'center' },
});
