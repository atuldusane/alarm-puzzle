// Native side of alarm ringing: keeps iOS/Android local notifications in sync with the alarm list.
import * as Notifications from 'expo-notifications';
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
  IosAuthorizationStatus,
} from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';
import { alarmKit, alarmKitSupported } from './alarmKit';
import { Alarm, alarmStore } from './alarmStore';
import { activeRing, ALARMKIT_LIMITS, ANDROID_LIMITS, emptyRingState, IOS_LIMITS, parseRingState, planNotifications, RingState } from './schedulePlan';
import { TONES, toneFile, ToneId } from './tones';

const STATE_KEY = 'ringState.v1';
const supported = Platform.OS === 'ios' || Platform.OS === 'android';
const limits = Platform.OS === 'android' ? ANDROID_LIMITS : IOS_LIMITS;

/** iOS 26+ with permission: alarms are real system alarms (ring on silent, through Focus, at alarm volume). */
export const alarmKitActive = () => Platform.OS === 'ios' && alarmKit.active();

// MARK: Android channels
//
// A channel's sound and vibration are fixed once created, so each tone × vibration combo gets its own.
// Usage ALARM routes the sound through the alarm stream: it plays in silent / vibrate mode, at alarm volume.

const LEGACY_CHANNELS = ['alarms'];
const channelId = (tone: ToneId, vibrate: boolean) => `alarm-${tone}-${vibrate ? 'buzz' : 'still'}`;
const VIBRATION = [0, 800, 400, 800, 400, 800];

async function ensureChannels() {
  await Promise.all(LEGACY_CHANNELS.map((id) => Notifications.deleteNotificationChannelAsync(id).catch(() => {})));
  await Promise.all(
    TONES.flatMap((t) =>
      [true, false].map((vibrate) =>
        Notifications.setNotificationChannelAsync(channelId(t.id, vibrate), {
          name: `Alarm · ${t.title}${vibrate ? '' : ' (no vibration)'}`,
          importance: AndroidImportance.MAX,
          sound: toneFile(t.id),
          audioAttributes: { usage: AndroidAudioUsage.ALARM, contentType: AndroidAudioContentType.SONIFICATION },
          enableVibrate: vibrate,
          vibrationPattern: vibrate ? VIBRATION : null,
          bypassDnd: true,
          lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
        }),
      ),
    ),
  );
}

// MARK: Ring state (handled rings + pending snooze)

function loadState(): RingState {
  try {
    return parseRingState(Storage.getItemSync(STATE_KEY));
  } catch {
    return emptyRingState();
  }
}

function saveState(s: RingState) {
  try {
    Storage.setItemSync(STATE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

/** Record a ring as dealt with, without re-syncing. */
function solve(alarmId: string, now: number) {
  const s = loadState();
  s.handled[alarmId] = now;
  delete s.snoozes[alarmId];
  saveState(s);
  const a = alarmStore.get(alarmId);
  if (a && a.repeat.length === 0) alarmStore.setEnabled(alarmId, false); // one-time alarms switch off
}

export const ringState = {
  get: loadState,
  /** The user solved the alarm (or it was a one-off preview). */
  markSolved(alarmId: string, now = Date.now()) {
    solve(alarmId, now);
    alarmKit.endRing(alarmId);
    void syncSchedule();
  },
  markSnoozed(alarmId: string, minutes: number, left: number, now = Date.now()) {
    const s = loadState();
    s.handled[alarmId] = now;
    s.snoozes[alarmId] = { at: now + minutes * 60_000, left };
    saveState(s);
    alarmKit.endRing(alarmId);
    void syncSchedule();
  },
};

/** No-puzzle alarms stopped from the system alarm screen count as handled. */
function absorbAlarmKitStops() {
  for (const r of alarmKit.drainStops()) solve(r.alarmId, Date.now());
}

/** A ring that's going off right now and hasn't been dealt with. */
export function currentRing() {
  absorbAlarmKitStops();
  const alarms = alarmStore.getAll();
  const state = loadState();
  const ring = activeRing(alarms, state, Date.now());
  if (ring) return ring;
  // AlarmKit: ringing on the system screen, or stopped there with the puzzle still unsolved.
  const live = alarmKit.liveRing();
  if (live && alarms.some((a) => a.id === live.alarmId) && (state.handled[live.alarmId] ?? 0) < live.fireAt) return live;
  return null;
}

// MARK: Permissions

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

/** Whether alarms can ring with the app closed: AlarmKit on iOS 26+, otherwise notifications. */
export async function notificationPermission(): Promise<PermissionStatus> {
  if (!supported) return 'denied';
  const kit = alarmKitSupported() ? alarmKit.status() : null;
  if (kit === 'granted') return 'granted';
  const n = await notificationStatus();
  // Not asked for AlarmKit yet and no notifications either: offer to turn alarms on.
  return kit === 'undetermined' && n !== 'granted' ? 'undetermined' : n;
}

async function notificationStatus(): Promise<PermissionStatus> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestNotificationPermission(): Promise<PermissionStatus> {
  if (!supported) return 'denied';
  if (alarmKitSupported() && alarmKit.status() === 'undetermined') {
    const kit = await alarmKit.request().catch(() => 'denied' as const);
    if (kit === 'granted') {
      void syncSchedule();
      return 'granted';
    }
  }
  if (alarmKitSupported() && alarmKit.status() === 'granted') return 'granted';
  const current = await notificationStatus();
  if (current !== 'undetermined') return current;
  const p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return p.granted ? 'granted' : 'denied';
}

/**
 * Android 12+: without exact-alarm access, alarms can arrive minutes late.
 * Granted automatically on Android 13+ via USE_EXACT_ALARM; Android 12 users may have turned it off.
 */
export async function exactAlarmPermission(): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') return 'granted';
  const p = await Notifications.getExactAlarmPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

/** Opens the system "Alarms & reminders" screen. */
export async function requestExactAlarmPermission(): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') return 'granted';
  const p = await Notifications.requestExactAlarmPermissionsAsync();
  return p.granted ? 'granted' : 'denied';
}

// MARK: Sync

let chain: Promise<void> = Promise.resolve();

/** Cancel everything and schedule the current plan. Serialized so rapid edits can't interleave. */
export function syncSchedule(): Promise<void> {
  if (!supported) return Promise.resolve();
  chain = chain.then(doSync).catch(() => {});
  return chain;
}

async function doSync() {
  if (alarmKitActive()) return syncAlarmKit();
  if ((await notificationStatus()) !== 'granted') return;
  if (Platform.OS === 'android') await ensureChannels();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const alarms = alarmStore.getAll();
  const byId = new Map<string, Alarm>(alarms.map((a) => [a.id, a]));
  const plan = planNotifications(alarms, loadState(), Date.now(), limits);
  await Promise.all(
    plan.map((p) => {
      const a = byId.get(p.alarmId)!;
      return Notifications.scheduleNotificationAsync({
        content: {
          title: a.label || 'Alarm',
          body: 'Tap to open, then solve the puzzle to stop it.',
          sound: toneFile(a.tone),
          interruptionLevel: 'timeSensitive',
          data: { alarmId: p.alarmId, fireAt: p.fireAt, snoozesLeft: p.snoozesLeft ?? null },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(p.at),
          // setAlarmClock(): exact, never deferred by Doze / OEM battery savers.
          ...(Platform.OS === 'android' ? { channelId: channelId(a.tone, a.vibrate), delivery: 'alarmClock' as const } : {}),
        },
      });
    }),
  );
}

/** iOS 26+: one system alarm per ring. Puzzle nags are managed natively and survive re-plans. */
async function syncAlarmKit() {
  // Notifications scheduled before AlarmKit was allowed would ring on top of it.
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  absorbAlarmKitStops();
  const alarms = alarmStore.getAll();
  const state = loadState();
  // A ring stopped on the system screen whose alarm was since deleted or handled: release its nag.
  const live = alarmKit.liveRing();
  if (live && (!alarms.some((a) => a.id === live.alarmId) || (state.handled[live.alarmId] ?? 0) >= live.fireAt)) {
    alarmKit.endRing(live.alarmId);
  }
  const byId = new Map<string, Alarm>(alarms.map((a) => [a.id, a]));
  const plan = planNotifications(alarms, state, Date.now(), ALARMKIT_LIMITS);
  await alarmKit.replacePlan(
    plan.map((p) => {
      const a = byId.get(p.alarmId)!;
      return {
        alarmId: p.alarmId,
        fireAt: p.fireAt,
        at: p.at,
        ...(p.snoozesLeft != null ? { snoozesLeft: p.snoozesLeft } : {}),
        title: a.label || 'Alarm',
        sound: toneFile(a.tone),
        requirePuzzle: a.requirePuzzle,
      };
    }),
  );
}

/** Remove any alarm banners still sitting in Notification Center. */
export function clearDelivered() {
  if (supported) Notifications.dismissAllNotificationsAsync().catch(() => {});
}
