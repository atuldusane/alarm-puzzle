// Time-zone maths for the world clock. Pure functions, so they can be unit tested.

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(zone: string) {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(zone, f);
  }
  return f;
}

/** Minutes the zone is ahead of UTC at `at` (Kolkata → 330, New York in winter → -300). Follows DST. */
export function zoneOffsetMinutes(zone: string, at: Date): number {
  const p: Record<string, string> = {};
  for (const part of partsFormatter(zone).formatToParts(at)) p[part.type] = part.value;
  const wallAsUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second));
  const atSeconds = Math.floor(at.getTime() / 1000) * 1000;
  return Math.round((wallAsUtc - atSeconds) / 60_000);
}

/** Minutes the zone is ahead of this device's local time (negative = behind). */
export function minutesFromLocal(zone: string, at: Date): number {
  return zoneOffsetMinutes(zone, at) + at.getTimezoneOffset();
}

/**
 * A Date whose *local* reading is the zone's wall-clock time, so it can go straight into the
 * app's local formatters (12/24 h preference included).
 */
export function wallClock(zone: string, at: Date): Date {
  return new Date(at.getTime() + minutesFromLocal(zone, at) * 60_000);
}

/** "Today", "Tomorrow" or "Yesterday" for the zone's date, compared with the local date. */
export function dayLabel(zone: string, at: Date): string {
  const wall = wallClock(zone, at);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  const delta = day(wall) - day(at);
  return delta > 0 ? 'Tomorrow' : delta < 0 ? 'Yesterday' : 'Today';
}

/** "5h 30m ahead", "8h behind", "Same time". */
export function diffLabel(minutes: number): string {
  if (minutes === 0) return 'Same time';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const span = [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
  return `${span} ${minutes > 0 ? 'ahead' : 'behind'}`;
}

/** The device's own zone as a city name: "Asia/Kolkata" → "Kolkata". */
export function localCityName(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  return zone.split('/').pop()?.replace(/_/g, ' ') || 'Local time';
}
