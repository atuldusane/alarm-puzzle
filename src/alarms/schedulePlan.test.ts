import { repeatSummary, ringsIn } from './format';
import { Alarm, alarmStore, MAX_ALARMS, newAlarm, occurrences, ringsOn } from './alarmStore';
import { ALARMKIT_LIMITS, ANDROID_LIMITS, activeRing, BURST, emptyRingState, GAP_MS, IOS_LIMITS, parseRingState, planNotifications, WINDOW_MS } from './schedulePlan';

jest.mock('expo-sqlite/kv-store', () => ({ __esModule: true, default: { getItemSync: () => null, setItemSync: () => {} } }));

// Monday 24 Nov 2025, 22:00 local.
const NOW = new Date(2025, 10, 24, 22, 0).getTime();
const at = (h: number, m: number, dayOffset = 0) => new Date(2025, 10, 24 + dayOffset, h, m).getTime();

const alarm = (over: Partial<Alarm> = {}): Alarm => ({ ...newAlarm(7, 0), id: 'a', ...over });

describe('occurrences', () => {
  it('skips days not in repeat', () => {
    // Weekdays from Mon 22:00 → Tue, Wed, Thu 07:00
    const occ = occurrences(alarm(), new Date(NOW), 3).map((d) => d.getTime());
    expect(occ).toEqual([at(7, 0, 1), at(7, 0, 2), at(7, 0, 3)]);
  });
  it('weekend alarm jumps to Saturday', () => {
    expect(occurrences(alarm({ repeat: [6] }), new Date(NOW))[0].getTime()).toBe(at(7, 0, 5));
  });
  it('one-time alarm rings once at the next matching time', () => {
    expect(occurrences(alarm({ repeat: [] }), new Date(NOW), 3).map((d) => d.getTime())).toEqual([at(7, 0, 1)]);
  });
  it('dated one-time alarm rings on its day only', () => {
    const a = alarm({ repeat: [], date: '2025-11-28' });
    expect(occurrences(a, new Date(NOW), 2).map((d) => d.getTime())).toEqual([at(7, 0, 4)]);
    expect(ringsOn(a, new Date(2025, 10, 28))).toBe(true);
    expect(ringsOn(a, new Date(2025, 10, 27))).toBe(false);
  });
  it('dated one-time alarm in the past never rings', () => {
    expect(occurrences(alarm({ repeat: [], date: '2025-11-20' }), new Date(NOW))).toEqual([]);
  });
});

describe('planNotifications', () => {
  it('plans a burst per ring, spaced GAP_MS apart', () => {
    const plan = planNotifications([alarm({ repeat: [] })], emptyRingState(), NOW);
    expect(plan).toHaveLength(BURST);
    expect(plan.map((p) => p.at - p.fireAt)).toEqual(Array.from({ length: BURST }, (_, i) => i * GAP_MS));
  });
  it('ignores disabled alarms', () => {
    expect(planNotifications([alarm({ enabled: false })], emptyRingState(), NOW)).toEqual([]);
  });
  it('never exceeds the iOS pending limit and stays sorted', () => {
    const many = Array.from({ length: 10 }, (_, i) => alarm({ id: `a${i}`, minute: i, repeat: [0, 1, 2, 3, 4, 5, 6] }));
    const plan = planNotifications(many, emptyRingState(), NOW);
    expect(plan.length).toBe(IOS_LIMITS.maxPending);
    expect(plan.every((p, i) => i === 0 || plan[i - 1].at <= p.at)).toBe(true);
  });
  it('keeps the rest of a ring that already started, until handled', () => {
    const started = at(21, 59); // 1 min ago
    const a = alarm({ hour: 21, minute: 59, repeat: [] });
    const plan = planNotifications([a], emptyRingState(), NOW);
    expect(plan[0].fireAt).toBe(started);
    expect(plan.every((p) => p.at > NOW)).toBe(true);
    const handled = planNotifications([a], { handled: { a: NOW }, snoozes: {} }, NOW);
    expect(handled).toEqual([]);
  });
  it('plans a snooze burst carrying the snoozes left', () => {
    const state = { handled: { a: NOW }, snoozes: { a: { at: NOW + 9 * 60_000, left: 2 } } };
    const plan = planNotifications([alarm({ repeat: [] })], state, NOW);
    expect(plan[0]).toMatchObject({ alarmId: 'a', fireAt: NOW + 9 * 60_000, snoozesLeft: 2 });
  });
  it('drops a snooze for a deleted alarm', () => {
    const state = { handled: {}, snoozes: { gone: { at: NOW + 60_000, left: 1 } } };
    expect(planNotifications([], state, NOW)).toEqual([]);
  });
  it('keeps two alarms snoozed at once', () => {
    const state = { handled: { a: NOW, b: NOW }, snoozes: { a: { at: NOW + 60_000, left: 1 }, b: { at: NOW + 120_000, left: 2 } } };
    const plan = planNotifications([alarm({ repeat: [] }), alarm({ id: 'b', repeat: [] })], state, NOW);
    expect(new Set(plan.filter((p) => p.snoozesLeft != null).map((p) => p.alarmId))).toEqual(new Set(['a', 'b']));
  });
  it('plans two weeks ahead with Android limits', () => {
    const daily = alarm({ repeat: [0, 1, 2, 3, 4, 5, 6] });
    const fires = new Set(planNotifications([daily], emptyRingState(), NOW, ANDROID_LIMITS).map((p) => p.fireAt));
    expect(fires.size).toBe(14);
  });
  it('plans one AlarmKit alarm per ring, two weeks ahead', () => {
    const daily = alarm({ repeat: [0, 1, 2, 3, 4, 5, 6] });
    const plan = planNotifications([daily], emptyRingState(), NOW, ALARMKIT_LIMITS);
    expect(plan).toHaveLength(14);
    expect(plan.every((p) => p.at === p.fireAt)).toBe(true);
  });
});

describe('parseRingState', () => {
  it('reads the old single-snooze shape', () => {
    const old = JSON.stringify({ handled: { a: 1 }, snooze: { alarmId: 'a', at: 5, left: 2 } });
    expect(parseRingState(old)).toEqual({ handled: { a: 1 }, snoozes: { a: { at: 5, left: 2 } } });
    expect(parseRingState(null)).toEqual(emptyRingState());
  });
});

describe('alarm limit', () => {
  it(`refuses a new alarm past ${MAX_ALARMS} but still saves edits`, () => {
    for (let i = 0; i < MAX_ALARMS; i++) expect(alarmStore.upsert(alarm({ id: `x${i}` }))).toBe(true);
    expect(alarmStore.upsert(alarm({ id: 'one-too-many' }))).toBe(false);
    expect(alarmStore.duplicate('x0')).toBeUndefined();
    expect(alarmStore.upsert(alarm({ id: 'x0', label: 'edited' }))).toBe(true);
    expect(alarmStore.getAll()).toHaveLength(MAX_ALARMS);
  });
});

describe('activeRing', () => {
  const a = alarm({ hour: 21, minute: 58, repeat: [0, 1, 2, 3, 4, 5, 6] });
  it('finds a ring inside its burst window', () => {
    expect(activeRing([a], emptyRingState(), NOW)).toMatchObject({ alarmId: 'a', fireAt: at(21, 58) });
  });
  it('forgets it once handled or the window passes', () => {
    expect(activeRing([a], { handled: { a: NOW }, snoozes: {} }, NOW)).toBeNull();
    expect(activeRing([a], emptyRingState(), at(21, 58) + WINDOW_MS)).toBeNull();
  });
});

describe('format', () => {
  it('summarises repeat days', () => {
    expect(repeatSummary({ repeat: [1, 2, 3, 4, 5] })).toBe('Weekdays');
    expect(repeatSummary({ repeat: [6, 0] })).toBe('Weekends');
    expect(repeatSummary({ repeat: [0, 1, 2, 3, 4, 5, 6] })).toBe('Every day');
    expect(repeatSummary({ repeat: [] })).toBe('Once');
    expect(repeatSummary({ repeat: [5, 1, 3] })).toMatch(/^Mon.*Wed.*Fri/);
  });
  it('says how long until it rings', () => {
    const now = new Date(NOW);
    expect(ringsIn(new Date(NOW + 30_000), now)).toBe('rings in 1m');
    expect(ringsIn(new Date(NOW + (7 * 60 + 12) * 60_000), now)).toBe('rings in 7h 12m');
    expect(ringsIn(new Date(NOW + 3 * 60 * 60_000), now)).toBe('rings in 3h');
    expect(ringsIn(new Date(NOW + (50 * 60) * 60_000), now)).toBe('rings in 2d 2h');
  });
});
