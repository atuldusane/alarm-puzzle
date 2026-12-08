import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { alarmKit } from '@/alarms/alarmKit';
import { alarmStore, DEFAULT_SNOOZE_MINUTES, puzzleRotation } from '@/alarms/alarmStore';
import { clearDelivered, ringState } from '@/alarms/scheduler';
import { isToneId, ToneId } from '@/alarms/tones';
import { setRingOpen } from '@/alarms/useAlarmRuntime';
import { affirmSettings, DIFFICULTIES, Difficulty, makeConfig, normalizeKinds, normalizeLevels, normalizeMoves } from '@/puzzle/puzzleKit';
import { GoodMorningScreen, SnoozedScreen } from '@/ring/AfterScreens';
import { PuzzleScreen } from '@/ring/PuzzleScreen';
import { RingingScreen } from '@/ring/RingingScreen';
import type { AlarmInfo } from '@/ring/ringController';
import { useRingController } from '@/ring/useRingController';
import { SchemeProvider } from '@/theme/theme';
import { palettes } from '@/theme/tokens';

/** Custom movement counts / per-puzzle levels passed to a preview, or none. */
const parseJson = <T,>(raw: string | undefined, normalize: (v: unknown) => T | undefined) => {
  try {
    return normalize(raw ? JSON.parse(raw) : undefined);
  } catch {
    return undefined;
  }
};

type Params = {
  /** A real alarm going off. */
  id?: string;
  /** Snoozes still allowed (set when ringing again after a snooze). */
  left?: string;
  // Preview mode (from the editor): the settings being edited, not yet saved.
  /** Comma-separated puzzle kinds. */
  kinds?: string;
  /** With several kinds: the one to preview (the alarm's next turn). */
  kind?: string;
  difficulty?: string;
  /** Custom movement counts, as JSON. */
  moves?: string;
  /** Per-puzzle difficulty, as JSON. */
  levels?: string;
  /** Affirmation settings, as JSON. */
  affirm?: string;
  gentle?: string;
  label?: string;
  tone?: string;
  volume?: string;
  vibrate?: string;
  requirePuzzle?: string;
};

type RingAlarm = AlarmInfo & { id: string | null; tone: ToneId };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Ringing → puzzle → good morning (or snoozed). Always dark. */
export default function RingRoute() {
  const params = useLocalSearchParams<Params>();

  const alarm = useMemo<RingAlarm>(() => {
    const saved = params.id ? alarmStore.get(params.id) : undefined;
    if (saved) {
      const left = params.left != null ? Number(params.left) : saved.snoozeLimit;
      return {
        id: saved.id,
        label: saved.label || 'Alarm',
        puzzle: saved.puzzle,
        // One puzzle per ring; snoozing and ringing again keeps it until the alarm is turned off.
        kind: puzzleRotation.next(saved),
        snoozeLimit: Number.isFinite(left) ? clamp(left, 0, saved.snoozeLimit) : saved.snoozeLimit,
        snoozeMinutes: saved.snoozeMinutes,
        gentle: saved.gentle,
        requirePuzzle: saved.requirePuzzle,
        tone: saved.tone,
        volume: saved.volume,
        vibrate: saved.vibrate,
      };
    }
    const kinds = normalizeKinds((params.kinds ?? '').split(','));
    const difficulty = (DIFFICULTIES as string[]).includes(params.difficulty ?? '') ? (params.difficulty as Difficulty) : 'medium';
    return {
      id: null,
      label: params.label || 'Preview',
      puzzle: { ...makeConfig(kinds, difficulty, 1), moves: parseJson(params.moves, normalizeMoves), levels: parseJson(params.levels, normalizeLevels), affirm: parseJson(params.affirm, affirmSettings) },
      kind: kinds.find((k) => k === params.kind),
      snoozeLimit: 3,
      snoozeMinutes: DEFAULT_SNOOZE_MINUTES,
      gentle: params.gentle === '1',
      requirePuzzle: params.requirePuzzle !== '0',
      tone: isToneId(params.tone) ? params.tone : 'classic',
      volume: clamp(Number(params.volume ?? 1) || 1, 0.1, 1),
      vibrate: params.vibrate !== '0',
    };
    // Params are fixed for the life of this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRingOpen(true);
    // The ringing screen makes the noise now; dismissing the banner stops its sound playing on top.
    if (alarm.id) clearDelivered();
    return () => setRingOpen(false);
  }, [alarm.id]);

  return (
    <SchemeProvider scheme="dark">
      <RingFlow alarm={alarm} />
    </SchemeProvider>
  );
}

function RingFlow({ alarm }: { alarm: RingAlarm }) {
  const { ctl, snap } = useRingController(alarm);
  const phase = snap.phase;

  // AlarmKit (iOS 26+): the app rings now, so silence the system alert. Keep a backup alarm a couple of
  // minutes out, pushed back while this screen is up, so killing the app can't skip the puzzle.
  const live = alarm.id != null && (phase === 'ringing' || phase === 'puzzle');
  const left = snap.snooze.remaining;
  useEffect(() => {
    if (!live || !alarm.id) return;
    const id = alarm.id;
    const startedAt = Date.now();
    alarmKit.beginRing(id, startedAt, left);
    const keep = setInterval(() => alarmKit.beginRing(id, startedAt, left), 60_000);
    return () => clearInterval(keep);
  }, [live, alarm.id, left]);

  // Record the outcome for real alarms so the remaining notifications in this burst are cancelled.
  const recorded = useRef(false);
  useEffect(() => {
    if (!alarm.id || recorded.current) return;
    if (phase === 'solved') {
      recorded.current = true;
      ringState.markSolved(alarm.id);
      if (alarm.requirePuzzle) puzzleRotation.record(alarm.id, snap.kind);
      clearDelivered();
    } else if (phase === 'snoozed') {
      recorded.current = true;
      ringState.markSnoozed(alarm.id, snap.snooze.minutes, snap.snooze.remaining);
      clearDelivered();
    }
  }, [alarm.id, alarm.requirePuzzle, phase, snap.kind, snap.snooze.minutes, snap.snooze.remaining]);

  const finish = useCallback(() => {
    ctl.dispose();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [ctl]);

  // Android hardware back can't dismiss a ringing alarm.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => phase === 'ringing' || phase === 'puzzle');
    return () => sub.remove();
  }, [phase]);

  return (
    <View style={[styles.root, { backgroundColor: palettes.dark.bg }]}>
      <StatusBar style="light" hidden={phase === 'ringing'} />
      {phase === 'ringing' && (
        <Animated.View key="ringing" style={styles.root} entering={FadeIn} exiting={FadeOut.duration(180)}>
          <RingingScreen ctl={ctl} snap={snap} />
        </Animated.View>
      )}
      {phase === 'puzzle' && (
        <Animated.View key="puzzle" style={styles.root} entering={SlideInDown.springify().damping(24)}>
          <PuzzleScreen ctl={ctl} snap={snap} />
        </Animated.View>
      )}
      {phase === 'solved' && (
        <Animated.View key="solved" style={styles.root} entering={FadeIn}>
          <GoodMorningScreen onDone={finish} />
        </Animated.View>
      )}
      {phase === 'snoozed' && (
        <Animated.View key="snoozed" style={styles.root} entering={FadeIn}>
          <SnoozedScreen minutes={snap.snooze.minutes} remaining={snap.snooze.remaining} onDone={finish} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
