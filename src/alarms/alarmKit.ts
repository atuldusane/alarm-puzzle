// JS side of the AlarmKit inline module (native/UpHypeAlarmKit.swift). iOS 26+ only; a no-op elsewhere.
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export interface AlarmKitPlanItem {
  alarmId: string;
  fireAt: number;
  at: number;
  snoozesLeft?: number;
  title: string;
  sound: string;
  requirePuzzle: boolean;
}

export interface AlarmKitRing {
  alarmId: string;
  fireAt: number;
  snoozesLeft?: number;
}

type Status = 'granted' | 'denied' | 'undetermined';

interface NativeAlarmKit {
  isSupported(): boolean;
  authorizationStatus(): Status;
  requestAuthorization(): Promise<Status>;
  replacePlan(items: AlarmKitPlanItem[]): Promise<number>;
  liveRing(): AlarmKitRing | null;
  beginRing(alarmId: string, fireAt: number, snoozesLeft: number | null): Promise<void>;
  endRing(alarmId: string): Promise<void>;
  drainStops(): AlarmKitRing[];
}

const native = Platform.OS === 'ios' ? requireOptionalNativeModule<NativeAlarmKit>('UpHypeAlarmKit') : null;

const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

/** Device can use AlarmKit (iOS 26+ with the native module built in). */
export const alarmKitSupported = (): boolean => !!native && safe(() => native.isSupported(), false);

export const alarmKit = {
  status: (): Status => (alarmKitSupported() ? safe(() => native!.authorizationStatus(), 'denied') : 'denied'),
  /** AlarmKit is the active ringing engine: supported and allowed. */
  active: (): boolean => alarmKit.status() === 'granted',
  request: async (): Promise<Status> => (alarmKitSupported() ? native!.requestAuthorization() : 'denied'),
  replacePlan: (items: AlarmKitPlanItem[]) => native!.replacePlan(items),
  liveRing: (): AlarmKitRing | null => (alarmKitSupported() ? safe(() => native!.liveRing(), null) : null),
  beginRing: (alarmId: string, fireAt: number, snoozesLeft: number | null) => {
    if (alarmKitSupported()) native!.beginRing(alarmId, fireAt, snoozesLeft).catch(() => {});
  },
  endRing: (alarmId: string) => {
    if (alarmKitSupported()) native!.endRing(alarmId).catch(() => {});
  },
  drainStops: (): AlarmKitRing[] => (alarmKitSupported() ? safe(() => native!.drainStops(), []) : []),
};
