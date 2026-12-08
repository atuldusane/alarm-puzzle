import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActionSheetIOS, Alert, AppState, Linking, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeInDown, FadeOut, FadeOutDown, interpolate, LinearTransition, SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alarm, alarmStore, fromDayKey, MAX_ALARMS, nextFire, useAlarms, useNextPuzzle } from '@/alarms/alarmStore';
import { alarmDate, alarmIn, dayInitial, spokenAlarm, splitTime, WEEK } from '@/alarms/format';
import { openNewAlarm, showAlarmLimit } from '@/alarms/openNewAlarm';
import { alarmKit, alarmKitSupported } from '@/alarms/alarmKit';
import {
  exactAlarmPermission,
  notificationPermission,
  PermissionStatus,
  requestExactAlarmPermission,
  requestNotificationPermission,
  syncSchedule,
} from '@/alarms/scheduler';
import { confirmAction, notify } from '@/components/dialogs';
import { BellOffIcon, CloseIcon, DuplicateIcon, MoonIcon, PlusIcon, ThemeIcon, TrashIcon } from '@/components/icons';
import { contentColumn, haptic, lift, PrimaryButton, Squish, Toggle, Txt } from '@/components/primitives';
import { PuzzleChip } from '@/components/puzzleUI';
import { Snooz } from '@/components/stickers';
import { useNow } from '@/hooks/useNow';
import { useScreenReader } from '@/hooks/useScreenReader';
import { kindsSpoken, puzzleDetail } from '@/puzzle/puzzleKit';
import { maxScale, numeric, useTheme } from '@/theme/theme';
import { layout, motion, radius, size, space } from '@/theme/tokens';

/** Width the card's top row needs for time + weekday row + switch ("12:45 pm" at default text size). */
const CARD_TOP_ROW = 330;
/** Weekday letters sit in fixed columns; past this they would collide. */
const DAY_LETTER_MAX_SCALE = 1.3;

/**
 * Narrow phones (iPhone SE/mini, 360dp Android) and large text sizes can't fit the weekday row
 * beside the time, so every card moves it under the time. Decided per screen so all cards match.
 */
function useCompactCards() {
  const { width, fontScale } = useWindowDimensions();
  const inner = Math.min(width, layout.maxContent) - space.md * 2 - space.lg * 2;
  return inner < CARD_TOP_ROW * Math.min(Math.max(fontScale, 1), maxScale.numeric);
}

/** How long "Alarm deleted · Undo" stays up. With a screen reader running it stays until dismissed. */
const UNDO_MS = 5000;

const springLayout = LinearTransition.springify().damping(motion.standard.damping).stiffness(motion.standard.stiffness);

export default function AlarmsScreen() {
  const { c } = useTheme();
  const alarms = useAlarms();
  const now = useNow(15_000);
  const insets = useSafeAreaInsets();
  const compact = useCompactCards();
  const permission = usePermission();
  const screenReader = useScreenReader();
  /** Alarms deleted since the toast appeared; Undo brings them all back. */
  const [undo, setUndo] = useState<Alarm[]>([]);
  /** Only one card's swipe actions open at a time. */
  const openRow = useRef<SwipeableMethods | null>(null);
  const onRowOpen = useCallback((row: SwipeableMethods | null) => {
    if (openRow.current && openRow.current !== row) openRow.current.close();
    openRow.current = row;
  }, []);

  const next = useMemo(() => {
    let best: { alarm: Alarm; at: Date } | null = null;
    for (const a of alarms) {
      const at = nextFire(a, now);
      if (at && (!best || at < best.at)) best = { alarm: a, at };
    }
    return best;
  }, [alarms, now]);

  const remove = useCallback((a: Alarm) => {
    haptic.press();
    if (!alarmStore.remove(a.id)) return; // already gone (double tap)
    openRow.current = null;
    setUndo((u) => [...u, a]);
    // A live region alone is Android-only; announce so VoiceOver hears it too.
    AccessibilityInfo.announceForAccessibility(`${splitTime(alarmDate(a)).spoken} alarm deleted. Undo is available.`);
  }, []);

  // Each deletion restarts the clock. No time limit while a screen reader is running.
  useEffect(() => {
    if (undo.length === 0 || screenReader) return;
    const id = setTimeout(() => setUndo([]), UNDO_MS);
    return () => clearTimeout(id);
  }, [undo, screenReader]);

  const restore = () => {
    // Restored oldest first; an alarm added meanwhile can fill the last slot.
    const failed = undo.filter((a) => !alarmStore.upsert(a));
    setUndo([]);
    if (failed.length) {
      haptic.error();
      notify(
        `Couldn’t bring back ${failed.length === 1 ? 'one alarm' : `${failed.length} alarms`}`,
        `You’re at ${MAX_ALARMS} alarms. Delete one first, then set it up again.`,
      );
      return;
    }
    haptic.success();
    AccessibilityInfo.announceForAccessibility(undo.length === 1 ? 'Alarm restored' : `${undo.length} alarms restored`);
  };
  const dismissUndo = () => setUndo([]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, contentColumn, { paddingBottom: space.huge + space.xxxl }]}
        onScrollBeginDrag={() => onRowOpen(null)}
      >
        {/* One top bar: settings on the left, add on the right, always in reach without scrolling. */}
        <View style={styles.topBar}>
          <Squish onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Theme" scaleTo={0.9} style={[styles.iconButton, styles.iconButtonLeft]}>
            <ThemeIcon color={c.textSecondary} size={22} />
          </Squish>
          {alarms.length > 0 && (
            <Squish onPress={() => openNewAlarm()} accessibilityRole="button" accessibilityLabel="Add alarm" scaleTo={0.9} style={[styles.iconButton, styles.iconButtonRight]}>
              <PlusIcon color={c.textPrimary} size={24} />
            </Squish>
          )}
        </View>
        {next ? <NextUp alarm={next.alarm} at={next.at} now={now} /> : alarms.length === 0 ? <EmptyState /> : <AllOff />}

        {permission.status !== 'granted' && permission.status !== null && alarms.length > 0 && (
          <Notice
            title="Alarms can’t ring yet"
            body={
              alarmKitSupported()
                ? 'Allow alarms so they go off when the app is closed, even on silent.'
                : 'Turn on notifications so your alarms go off when the app is closed.'
            }
            action={permission.status === 'denied' ? 'Open Settings' : 'Turn on'}
            onPress={permission.ask}
          />
        )}
        {permission.status === 'granted' && permission.exact === 'denied' && alarms.length > 0 && (
          <Notice
            title="Alarms may ring late"
            body="Allow “Alarms & reminders” so Android rings them right on time."
            action="Allow"
            onPress={permission.askExact}
          />
        )}

        {alarms.length > 0 && (
          <Txt variant="title" accessibilityRole="header" style={styles.listHeader}>Alarms</Txt>
        )}

        {alarms.length > 0 && (
          <View style={[styles.list, { marginTop: -space.md }]}>
            {alarms.map((a) => (
              <Animated.View key={a.id} entering={FadeInDown.springify().damping(20)} exiting={FadeOut.duration(160)} layout={springLayout}>
                <AlarmCard alarm={a} onDelete={remove} compact={compact} onRowOpen={onRowOpen} />
              </Animated.View>
            ))}
          </View>
        )}

        {alarms.length >= MAX_ALARMS - 2 && (
          <Txt variant="footnote" color={c.textTertiary} style={styles.center}>
            {alarms.length} of {MAX_ALARMS} alarms
          </Txt>
        )}

        {/* Android rings on silent; only iPhone needs the nightstand tip. iOS 26+ fixes it with AlarmKit instead. */}
        {alarms.length > 0 && Platform.OS === 'ios' && permission.status !== null && permission.kit !== 'granted' &&
          (!alarmKitSupported() ? (
            <NightTip text="Phone on silent? Leave the app open on your nightstand and it rings anyway. When the app is closed, iPhone follows your ringer switch." />
          ) : (
            // Without notifications either, the "Alarms can’t ring yet" notice above already asks.
            permission.status === 'granted' && (
              <NightTip
                text="Phone on silent? Allow alarms so they ring anyway, even on Do Not Disturb."
                action={permission.kit === 'denied' ? 'Open Settings' : 'Allow'}
                onPress={permission.askKit}
              />
            )
          ))}
      </ScrollView>

      {undo.length > 0 && (
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(160)}
          style={[styles.toastLane, { bottom: insets.bottom + space.md }]}
          pointerEvents="box-none"
        >
          <View style={[styles.toast, { backgroundColor: c.surfaceRaised }]}>
            <Txt variant="headline" style={{ flex: 1 }} numberOfLines={2}>
              {undo.length === 1 ? 'Alarm deleted' : `${undo.length} alarms deleted`}
            </Txt>
            <Squish
              onPress={restore}
              accessibilityRole="button"
              accessibilityLabel={undo.length === 1 ? 'Undo delete' : `Undo, bring back ${undo.length} alarms`}
              style={styles.toastButton}
              hitSlop={8}
            >
              <Txt variant="button" color={c.voltText}>Undo</Txt>
            </Squish>
            {/* With no time limit (screen reader on), the toast needs a way to go. */}
            {screenReader && (
              <Squish onPress={dismissUndo} accessibilityRole="button" accessibilityLabel="Dismiss" style={styles.toastClose}>
                <CloseIcon color={c.textSecondary} />
              </Squish>
            )}
          </View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// MARK: Next-up hero — a quiet, centred countdown (no card)

function NextUp({ alarm, at, now }: { alarm: Alarm; at: Date; now: Date }) {
  const { c } = useTheme();
  const { spoken, time: clock, period } = splitTime(at);
  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'short' }).format(at);
  // Same "7:00 am" form as the cards below.
  const time = period ? `${clock} ${period}` : clock;
  const label = alarm.label ? ` · ${alarm.label}` : '';
  return (
    <View style={styles.hero} accessible accessibilityRole="header" accessibilityLabel={`${alarmIn(at, now)}, ${day} at ${spoken}${label}`}>
      <Txt variant="display" style={styles.center}>{alarmIn(at, now)}</Txt>
      <Txt variant="headline" color={c.textSecondary} style={styles.center}>
        {day}, <Txt variant="headline">{time}</Txt>
        {label}
      </Txt>
    </View>
  );
}

function EmptyState() {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={{ transform: [{ rotate: '-4deg' }] }}>
        <Snooz mood="sleepy" size={120} />
      </View>
      <Txt variant="display" style={styles.center} accessibilityRole="header">No alarms yet</Txt>
      <Txt color={c.textSecondary} style={[styles.center, styles.measure]}>
        Set one up and pick the puzzle that gets you out of bed.
      </Txt>
      <View style={styles.emptyAction}>
        <PrimaryButton label="Add an alarm" onPress={() => openNewAlarm()} />
      </View>
    </View>
  );
}

function AllOff() {
  const { c } = useTheme();
  return (
    <View style={styles.hero}>
      <Txt variant="display" style={styles.center} accessibilityRole="header">All alarms are off</Txt>
      <Txt variant="subheadline" color={c.textSecondary} style={styles.center}>Turn one on below when you need it.</Txt>
    </View>
  );
}

// MARK: Alarm card

type CardProps = { alarm: Alarm; onDelete: (a: Alarm) => void; compact: boolean; onRowOpen: (row: SwipeableMethods | null) => void };

function AlarmCard({ alarm: a, onDelete, compact, onRowOpen }: CardProps) {
  const { c, scheme } = useTheme();
  const row = useRef<SwipeableMethods>(null);
  const next = useNextPuzzle(a);
  const opened = useRef(false);
  const { time, period } = splitTime(alarmDate(a));
  const on = a.enabled;
  const primary = on ? c.textPrimary : c.textTertiary;
  const secondary = on ? c.textSecondary : c.textTertiary;

  // With the actions showing, a tap on the card just closes them (like Mail).
  const edit = () => (opened.current ? row.current?.close() : router.push({ pathname: '/alarm/[id]', params: { id: a.id } }));
  const toggle = (v: boolean) => {
    haptic.tick();
    alarmStore.setEnabled(a.id, v);
  };
  const duplicate = () => {
    if (!alarmStore.duplicate(a.id)) return showAlarmLimit();
    haptic.success();
  };

  const menu = () => {
    haptic.press();
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Edit', 'Duplicate', 'Delete', 'Cancel'], destructiveButtonIndex: 2, cancelButtonIndex: 3, title: splitTime(alarmDate(a)).spoken },
        (i) => (i === 0 ? edit() : i === 1 ? duplicate() : i === 2 ? onDelete(a) : undefined),
      );
    } else if (Platform.OS === 'web') {
      // Browsers have no action sheet; long-press offers delete (Duplicate stays in the a11y actions).
      confirmAction({ title: `Delete the ${splitTime(alarmDate(a)).spoken} alarm?`, confirmLabel: 'Delete', destructive: true, onConfirm: () => onDelete(a) });
    } else {
      Alert.alert(splitTime(alarmDate(a)).spoken, undefined, [
        { text: 'Duplicate', onPress: duplicate },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(a) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  // Everything except the switch opens the editor. The switch sits outside the tappable area,
  // so toggling it no longer navigates.
  const tap = {
    onPress: edit,
    onLongPress: menu,
    hapticOnPress: false,
    accessible: true,
    accessibilityRole: 'button' as const,
    accessibilityLabel: spokenAlarm(a, a.requirePuzzle ? kindsSpoken(a.puzzle.kinds) : 'No'),
    accessibilityHint: 'Opens the alarm editor',
    accessibilityActions: [
      { name: 'activate' },
      { name: 'toggle', label: on ? 'Turn off' : 'Turn on' },
      { name: 'duplicate', label: 'Duplicate' },
      { name: 'delete', label: 'Delete' },
    ],
    onAccessibilityAction: (e: { nativeEvent: { actionName: string } }) => {
      const n = e.nativeEvent.actionName;
      if (n === 'activate') edit();
      else if (n === 'toggle') toggle(!on);
      else if (n === 'duplicate') duplicate();
      else if (n === 'delete') onDelete(a);
    },
  };

  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1.6}
      rightThreshold={48}
      overshootRight={false}
      containerStyle={styles.swipe}
      onSwipeableWillOpen={() => {
        opened.current = true;
        onRowOpen(row.current);
      }}
      onSwipeableWillClose={() => {
        opened.current = false;
      }}
      renderRightActions={(progress, _t, methods) => (
        <SwipeActions
          progress={progress}
          onDuplicate={() => {
            methods.close();
            duplicate();
          }}
          onDelete={() => onDelete(a)}
        />
      )}
    >
      <View style={[styles.card, { backgroundColor: c.surface }, scheme === 'light' && lift]}>
        <View style={styles.cardTop}>
          <Squish {...tap} scaleTo={0.97} style={styles.cardMain}>
            <View style={styles.cardTime}>
              <Text style={[numeric(40, '300'), { color: primary }]} maxFontSizeMultiplier={maxScale.numeric}>
                {time}
              </Text>
              {period && (
                <Txt variant="subheadline" color={secondary}>
                  {period}
                </Txt>
              )}
            </View>
            {!compact && <DaysBadge alarm={a} on={on} />}
          </Squish>
          <Toggle
            value={on}
            onValueChange={toggle}
            accessibilityLabel={`${on ? 'Turn off' : 'Turn on'} ${spokenAlarm(a)}`}
          />
        </View>
        {/* Same tap target as the row above; hidden from screen readers so the card is one stop, not two. */}
        <Squish {...tap} scaleTo={1} style={styles.cardBottom} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {a.label ? (
            <Txt variant="headline" color={primary} numberOfLines={1}>
              {a.label}
            </Txt>
          ) : null}
          {compact && <DaysBadge alarm={a} on={on} />}
          <View style={styles.cardChips}>
            {a.requirePuzzle ? (
              <PuzzleChip kinds={a.puzzle.kinds} next={next} detail={puzzleDetail(a.puzzle)} dim={!on} />
            ) : (
              <View style={[styles.metaChip, { backgroundColor: c.surfaceRaised }]}>
                <Txt variant="footnote" color={secondary}>Stop button</Txt>
              </View>
            )}
          </View>
        </Squish>
      </View>
    </ReanimatedSwipeable>
  );
}

const ACTION_W = 76;

/**
 * Revealed by swiping a card left (both platforms). Screen readers get the same actions from
 * the card's accessibility actions, so this panel stays hidden from them.
 */
function SwipeActions({ progress, onDuplicate, onDelete }: { progress: SharedValue<number>; onDuplicate: () => void; onDelete: () => void }) {
  const { c } = useTheme();
  const reveal = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.6, 1], [0, 0.6, 1], 'clamp'),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.85, 1], 'clamp') }],
  }));
  return (
    <Animated.View style={[styles.actions, reveal]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Squish onPress={onDuplicate} scaleTo={0.92} outerStyle={styles.actionHit} style={[styles.action, { backgroundColor: c.surfaceRaised }]}>
        <DuplicateIcon color={c.textPrimary} />
        <Txt variant="footnote" numberOfLines={1} adjustsFontSizeToFit>Duplicate</Txt>
      </Squish>
      <Squish onPress={onDelete} scaleTo={0.92} outerStyle={styles.actionHit} style={[styles.action, { backgroundColor: c.danger }]}>
        <TrashIcon color={c.onDanger} />
        <Txt variant="footnote" color={c.onDanger} numberOfLines={1} adjustsFontSizeToFit>Delete</Txt>
      </Squish>
    </Animated.View>
  );
}

/** Right side of an alarm card: a date for one-time alarms, "Every day", or the week with the ring days marked. */
function DaysBadge({ alarm: a, on }: { alarm: Alarm; on: boolean }) {
  const { c } = useTheme();
  const accent = on ? c.voltText : c.textTertiary;

  if (a.repeat.length === 0) {
    const text = a.date
      ? new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(fromDayKey(a.date))
      : 'Once';
    return <Txt variant="subheadline" color={accent} style={styles.badge} maxFontSizeMultiplier={maxScale.numeric}>{text}</Txt>;
  }
  if (a.repeat.length === 7) return <Txt variant="subheadline" color={accent} style={styles.badge} maxFontSizeMultiplier={maxScale.numeric}>Every day</Txt>;

  return (
    <View style={styles.weekRow} aria-hidden>
      {WEEK.map((d) => {
        const ring = a.repeat.includes(d);
        return (
          <View key={d} style={styles.dayCol}>
            <View style={[styles.dayDot, { backgroundColor: ring ? accent : 'transparent' }]} />
            <Txt variant="footnote" color={ring ? accent : c.textTertiary} style={ring ? styles.dayOn : undefined} maxFontSizeMultiplier={DAY_LETTER_MAX_SCALE}>
              {dayInitial(d)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

// MARK: Notices

function usePermission() {
  const [status, setStatus] = useState<PermissionStatus | null>(null);
  const [exact, setExact] = useState<PermissionStatus>('granted');
  const [kit, setKit] = useState<PermissionStatus>(() => alarmKit.status());
  const refresh = useCallback(() => {
    setKit(alarmKit.status());
    notificationPermission().then(setStatus).catch(() => setStatus(null));
    exactAlarmPermission()
      .then((s) => setExact(s === 'granted' ? 'granted' : 'denied'))
      .catch(() => {});
  }, []);
  useFocusEffect(refresh);
  // Back from Settings: pick up a permission turned on there.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);
  const ask = async () => {
    const s = await requestNotificationPermission();
    if (s === 'denied') Linking.openSettings().catch(() => {});
    setStatus(s);
  };
  const askExact = async () => {
    const s = await requestExactAlarmPermission().catch(() => 'denied' as const);
    setExact(s);
    if (s === 'granted') void syncSchedule(); // re-schedule as exact alarms
  };
  /** iOS 26+: allow AlarmKit, or open Settings once it was turned down. */
  const askKit = async () => {
    if (alarmKit.status() === 'denied') {
      Linking.openSettings().catch(() => {});
      return;
    }
    await requestNotificationPermission().catch(() => {});
    refresh();
  };
  return { status: Platform.OS === 'web' ? null : status, exact, kit, ask, askExact, askKit };
}

function Notice({ title, body, action, onPress }: { title: string; body: string; action: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: c.surface, borderColor: c.danger }]}>
      <BellOffIcon color={c.danger} />
      <View style={{ flex: 1, gap: space.xxs }}>
        <Txt variant="headline">{title}</Txt>
        <Txt variant="subheadline" color={c.textSecondary}>{body}</Txt>
        <Squish onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.noticeButton}>
          <Txt variant="button" color={c.voltText}>{action}</Txt>
        </Squish>
      </View>
    </View>
  );
}

function NightTip({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={[styles.tip, action ? styles.tipWithAction : null, { borderColor: c.separator }]}>
      <MoonIcon color={c.textSecondary} />
      <View style={{ flex: 1, gap: space.xxs }}>
        <Txt variant="subheadline" color={c.textSecondary}>{text}</Txt>
        {action && onPress && (
          <Squish onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.noticeButton}>
            <Txt variant="button" color={c.voltText}>{action}</Txt>
          </Squish>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: space.md, paddingTop: space.lg, gap: space.xl },
  center: { textAlign: 'center' },
  hero: { gap: space.xs, paddingTop: space.xxl, paddingBottom: space.md, alignItems: 'center' },
  listHeader: { minHeight: size.minTap, textAlignVertical: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: -space.xl },
  list: { gap: space.sm },
  measure: { maxWidth: 320 },
  emptyAction: { alignSelf: 'stretch', marginTop: space.xs },
  badge: { fontWeight: '600' },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.lg },
  card: { borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xxs, borderCurve: 'continuous' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  cardTime: { flexDirection: 'row', alignItems: 'baseline', gap: space.xxs + 2, flexShrink: 1 },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  cardBottom: { gap: space.xs },
  weekRow: { flexDirection: 'row', gap: 5 },
  dayCol: { minWidth: 13, alignItems: 'center', gap: 3 },
  dayDot: { width: 4, height: 4, borderRadius: 2 },
  dayOn: { fontWeight: '700' },
  cardChips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.xxs },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: space.xxs + 2, minHeight: size.chip, paddingHorizontal: space.sm, borderRadius: radius.pill },
  iconButton: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center' },
  iconButtonLeft: { marginLeft: -space.xs },
  iconButtonRight: { marginRight: -space.xs },
  toastLane: { position: 'absolute', left: space.md, right: space.md, alignItems: 'center' },
  toast: {
    width: '100%',
    maxWidth: layout.maxContent - space.md * 2,
    minHeight: size.button,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xs,
    borderCurve: 'continuous',
  },
  swipe: { overflow: 'visible' },
  actions: { flexDirection: 'row', gap: space.xs, paddingLeft: space.xs },
  actionHit: { alignSelf: 'stretch' },
  action: {
    width: ACTION_W,
    flex: 1,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xxs,
    paddingHorizontal: space.xxs,
    borderCurve: 'continuous',
  },
  toastClose: { width: size.minTap, height: size.minTap, alignItems: 'center', justifyContent: 'center' },
  toastButton: { minHeight: size.minTap, minWidth: 72, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.lg, paddingBottom: space.sm, borderRadius: radius.lg, borderWidth: 1.5, borderCurve: 'continuous' },
  noticeButton: { minHeight: size.minTap, justifyContent: 'center', alignSelf: 'flex-start' },
  tip: { flexDirection: 'row', gap: space.sm, padding: space.lg, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderCurve: 'continuous' },
  tipWithAction: { paddingBottom: space.sm },
});
