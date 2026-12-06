import { elapsed, emptyStopwatch, formatElapsed, lap, MAX_LAPS, pause, splits, start } from './stopwatch';

jest.mock('expo-sqlite/kv-store', () => ({ __esModule: true, default: { getItemSync: () => null, setItemSync: () => {} } }));

describe('stopwatch', () => {
  it('counts only while running and banks time across pauses', () => {
    let s = start(emptyStopwatch(), 1000);
    expect(elapsed(s, 3500)).toBe(2500);
    s = pause(s, 3500);
    expect(elapsed(s, 99_999)).toBe(2500);
    s = start(s, 10_000);
    expect(elapsed(s, 10_500)).toBe(3000);
  });

  it('start and pause are idempotent', () => {
    const s = start(emptyStopwatch(), 0);
    expect(start(s, 500)).toBe(s);
    const p = pause(s, 100);
    expect(pause(p, 200)).toBe(p);
  });

  it('records laps only while running, with splits', () => {
    let s = start(emptyStopwatch(), 0);
    s = lap(s, 1000);
    s = lap(s, 2500);
    expect(s.laps).toEqual([1000, 2500]);
    expect(splits(s.laps)).toEqual([1000, 1500]);
    expect(lap(pause(s, 3000), 4000).laps).toHaveLength(2);
  });

  it('caps laps', () => {
    let s = start(emptyStopwatch(), 0);
    for (let i = 1; i <= MAX_LAPS + 5; i++) s = lap(s, i * 10);
    expect(s.laps).toHaveLength(MAX_LAPS);
  });

  it('formats elapsed time', () => {
    expect(formatElapsed(0)).toBe('00:00.00');
    expect(formatElapsed(7250)).toBe('00:07.25');
    expect(formatElapsed(12 * 60_000 + 34_560)).toBe('12:34.56');
    expect(formatElapsed(3_723_040)).toBe('1:02:03.04');
  });
});
