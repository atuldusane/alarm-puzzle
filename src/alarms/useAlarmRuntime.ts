import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { alarmStore } from './alarmStore';
import { alarmKit, alarmKitSupported } from './alarmKit';
import { clearDelivered, currentRing, requestNotificationPermission, syncSchedule } from './scheduler';

let ringOpen = false;
/** The ring route flips this so a burst of notifications opens it only once. */
export const setRingOpen = (open: boolean) => {
  ringOpen = open;
};

export function openRing(alarmId: string, snoozesLeft?: number | null) {
  if (ringOpen || !alarmStore.get(alarmId)) return;
  ringOpen = true;
  router.push({ pathname: '/ring', params: { id: alarmId, ...(snoozesLeft != null ? { left: String(snoozesLeft) } : {}) } });
}

const fromNotification = (n: Notifications.Notification) => {
  const data = n.request.content.data as { alarmId?: unknown; snoozesLeft?: unknown } | undefined;
  if (typeof data?.alarmId === 'string') openRing(data.alarmId, typeof data.snoozesLeft === 'number' ? data.snoozesLeft : null);
};

function checkForRing() {
  // iOS launches the app in the background to run AlarmKit's Stop action. Opening the ringing screen
  // there would push the puzzle nag back to 2 minutes while nobody can see it; wait until the app is
  // in front (the 'active' listener below checks again).
  if (AppState.currentState !== 'active') return;
  const r = currentRing();
  if (r) openRing(r.alarmId, r.snoozesLeft ?? null);
}

if (Platform.OS !== 'web') {
  // While the app is open the ringing screen makes the noise itself, so the banner stays quiet.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: false,
      shouldShowList: true,
    }),
  });
}

/** Mounted once in the root layout: keeps notifications in sync and opens the ringing screen when an alarm goes off. */
export function useAlarmRuntime() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // iOS 26+: people who set alarms before AlarmKit existed get asked once, so their alarms ring on silent.
    if (alarmKitSupported() && alarmKit.status() === 'undetermined' && alarmStore.getAll().some((a) => a.enabled)) {
      void requestNotificationPermission();
    }
    void syncSchedule();

    // Cold start from tapping a notification.
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      fromNotification(last.notification);
      Notifications.clearLastNotificationResponse();
    } else {
      checkForRing();
    }

    const received = Notifications.addNotificationReceivedListener(fromNotification);
    const response = Notifications.addNotificationResponseReceivedListener((r) => {
      fromNotification(r.notification);
      Notifications.clearLastNotificationResponse();
    });

    // Re-plan on every return to the foreground (keeps repeating alarms topped up) and catch a ring in progress.
    const app = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      checkForRing();
      void syncSchedule();
      if (!ringOpen) clearDelivered();
    });

    // Re-plan whenever alarms change (debounced: toggling several in a row = one sync).
    let t: ReturnType<typeof setTimeout> | null = null;
    const unsub = alarmStore.subscribe(() => {
      if (t) clearTimeout(t);
      t = setTimeout(() => void syncSchedule(), 250);
    });

    // While the app sits open on the nightstand, check every few seconds so the alarm rings in-app (works even on silent).
    const tick = setInterval(checkForRing, 5_000);

    return () => {
      received.remove();
      response.remove();
      app.remove();
      unsub();
      if (t) clearTimeout(t);
      clearInterval(tick);
    };
  }, []);
}
