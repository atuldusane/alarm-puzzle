// Pure planning for alarm notifications. No native calls — fully unit-tested.
//
// iOS can't run code at an exact time while the app is closed, and a notification sound is capped at 30s.
// So each ring is a short "burst": BURST notifications, GAP_MS apart, each playing the ~26s alarm sound.
// Tapping any of them opens the ringing screen; solving or snoozing cancels the rest.

import { Alarm, occurrences } from './alarmStore';

export const BURST = 6;
export const GAP_MS = 30_000;
export const WINDOW_MS = BURST * GAP_MS;

/** How far ahead to plan. Re-planned every time the app opens or alarms change. */
export interface PlanLimits {
  /** Cap on pending notifications. */
  maxPending: number;
  /** Upcoming rings planned per alarm. */
  firesPerAlarm: number;
  /** Notifications per ring. Defaults to BURST; AlarmKit rings until stopped, so it needs 1. */
  burst?: number;
}

/** iOS keeps at most 64 pending local notifications per app. Leave headroom. */
export const IOS_LIMITS: PlanLimits = { maxPending: 60, firesPerAlarm: 3 };
/** Android caps an app at 500 AlarmManager alarms. Plan two weeks ahead and stay well under it. */
export const ANDROID_LIMITS: PlanLimits = { maxPending: 300, firesPerAlarm: 14 };
/** iOS 26+ AlarmKit: one system alarm per ring, which keeps ringing until stopped. Two weeks ahead. */
export const ALARMKIT_LIMITS: PlanLimits = { maxPending: 60, firesPerAlarm: 14, burst: 1 };

export interface Snooze {
  at: number;
  left: number;
}

export interface RingState {
  /** Last time (ms) the user dealt with each alarm — rings at or before this are done. */
  handled: Record<string, number>;
  /** Pending snoozes, one per alarm. */
  snoozes: Record<string, Snooze>;
}

export const emptyRingState = (): RingState => ({ handled: {}, snoozes: {} });

/** Reads saved state, including the v1 shape that held a single `snooze`. */
export function parseRingState(raw: string | null): RingState {
  if (!raw) return emptyRingState();
  const v = JSON.parse(raw) as Partial<RingState> & { snooze?: ({ alarmId: string } & Snooze) | null };
  const snoozes = { ...v.snoozes };
  if (v.snooze) snoozes[v.snooze.alarmId] = { at: v.snooze.at, left: v.snooze.left };
  return { handled: { ...v.handled }, snoozes };
}

export interface PlannedNotification {
  alarmId: string;
  /** When this ring started (ms). Same for every notification in a burst. */
  fireAt: number;
  /** When this notification goes off (ms). */
  at: number;
  /** Set for snooze rings: snoozes still allowed. */
  snoozesLeft?: number;
}

interface Fire {
  alarmId: string;
  fireAt: number;
  snoozesLeft?: number;
}

function fires(alarms: Alarm[], state: RingState, now: number, perAlarm: number): Fire[] {
  const since = new Date(now - WINDOW_MS);
  const out: Fire[] = [];
  for (const a of alarms) {
    if (!a.enabled) continue;
    const handled = state.handled[a.id] ?? 0;
    for (const d of occurrences(a, since, perAlarm)) {
      if (d.getTime() > handled) out.push({ alarmId: a.id, fireAt: d.getTime() });
    }
  }
  for (const [alarmId, s] of Object.entries(state.snoozes)) {
    if (alarms.some((a) => a.id === alarmId) && s.at > (state.handled[alarmId] ?? 0)) {
      out.push({ alarmId, fireAt: s.at, snoozesLeft: s.left });
    }
  }
  return out;
}

export function planNotifications(alarms: Alarm[], state: RingState, now: number, limits = IOS_LIMITS): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  for (const f of fires(alarms, state, now, limits.firesPerAlarm)) {
    for (let i = 0; i < (limits.burst ?? BURST); i++) {
      const at = f.fireAt + i * GAP_MS;
      if (at > now) out.push({ ...f, at });
    }
  }
  return out.sort((x, y) => x.at - y.at).slice(0, limits.maxPending);
}

/** A ring that has started (within the burst window) and hasn't been solved or snoozed yet. */
export function activeRing(alarms: Alarm[], state: RingState, now: number): Fire | null {
  const live = fires(alarms, state, now, 1)
    .filter((f) => f.fireAt <= now && now < f.fireAt + WINDOW_MS)
    .sort((x, y) => y.fireAt - x.fireAt);
  return live[0] ?? null;
}
