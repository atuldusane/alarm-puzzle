import type { Alarm, Weekday } from './alarmStore';
import { fromDayKey } from './alarmStore';

/** "6:45" + "am" for 12-hour locales; "18:45" + null for 24-hour ones. */
export function splitTime(date: Date) {
  const parts = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).formatToParts(date);
  const period = parts.find((p) => p.type === 'dayPeriod')?.value?.toLowerCase() ?? null;
  const time = parts
    .filter((p) => p.type === 'hour' || p.type === 'minute' || (p.type === 'literal' && /[:.]/.test(p.value)))
    .map((p) => p.value.trim())
    .join('');
  return { time, period, spoken: new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(date) };
}

export const alarmDate = (a: Pick<Alarm, 'hour' | 'minute'>) => {
  const d = new Date();
  d.setHours(a.hour, a.minute, 0, 0);
  return d;
};

export const WEEK: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const shortDay = (d: Weekday) => new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(2024, 0, 7 + d));
export const dayName = (d: Weekday) => new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date(2024, 0, 7 + d));
export const dayInitial = (d: Weekday) => shortDay(d).slice(0, 1).toUpperCase();

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x) => b.includes(x));

export const REPEAT_PRESETS: { label: string; days: Weekday[] }[] = [
  { label: 'Once', days: [] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
  { label: 'Every day', days: WEEK },
];

/** "Weekdays", "Every day", "Mon, Wed, Fri", "Once", "Tue, Nov 25". */
export function repeatSummary(a: Pick<Alarm, 'repeat' | 'date'>): string {
  const r = a.repeat;
  if (r.length === 0) {
    return a.date
      ? new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(fromDayKey(a.date))
      : 'Once';
  }
  const preset = REPEAT_PRESETS.find((p) => p.days.length > 0 && same(p.days, r));
  if (preset) return preset.label;
  // Week order starting Monday reads more naturally.
  return [...r]
    .sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7))
    .map(shortDay)
    .join(', ');
}

/** "rings in 7h 12m", "rings in 4m", "rings in under a minute", "rings in 2d 3h". */
export function ringsIn(when: Date, now = new Date()): string {
  const mins = Math.max(0, Math.ceil((when.getTime() - now.getTime()) / 60_000));
  if (mins <= 0) return 'rings in under a minute';
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `rings in ${d}d${h ? ` ${h}h` : ''}`;
  if (h > 0) return `rings in ${h}h${m ? ` ${m}m` : ''}`;
  return `rings in ${m}m`;
}

/** Headline countdown: "Alarm in 9 hours 42 minutes". */
export function alarmIn(when: Date, now = new Date()): string {
  const mins = Math.max(0, Math.ceil((when.getTime() - now.getTime()) / 60_000));
  if (mins <= 0) return 'Alarm in less than a minute';
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `Alarm in ${unit(d, 'day')}${h ? ` ${unit(h, 'hour')}` : ''}`;
  if (h > 0) return `Alarm in ${unit(h, 'hour')}${m ? ` ${unit(m, 'minute')}` : ''}`;
  return `Alarm in ${unit(m, 'minute')}`;
}

/** Whole-card VoiceOver sentence. */
export function spokenAlarm(a: Alarm, puzzleTitle?: string) {
  const { spoken } = splitTime(alarmDate(a));
  return [spoken, a.label || null, repeatSummary(a), puzzleTitle ? `${puzzleTitle} puzzle` : null, a.enabled ? 'on' : 'off']
    .filter(Boolean)
    .join(', ');
}
