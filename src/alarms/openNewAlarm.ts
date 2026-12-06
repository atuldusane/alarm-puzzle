import { router } from 'expo-router';
import { notify } from '@/components/dialogs';
import { alarmStore, MAX_ALARMS } from './alarmStore';

export const showAlarmLimit = () =>
  notify(`That’s ${MAX_ALARMS} alarms`, `You can keep up to ${MAX_ALARMS}. Delete or reuse one to add another.`);

/** Opens the editor for a new alarm, or explains the limit. `date` = "YYYY-MM-DD" for a one-off on that day. */
export function openNewAlarm(date?: string) {
  if (!alarmStore.canAdd()) return showAlarmLimit();
  router.push({ pathname: '/alarm/[id]', params: { id: 'new', ...(date ? { date } : {}) } });
}
