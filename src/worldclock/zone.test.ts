import { diffLabel, minutesFromLocal, wallClock, zoneOffsetMinutes } from './zone';

describe('zoneOffsetMinutes', () => {
  const winter = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
  const summer = new Date(Date.UTC(2026, 6, 15, 12, 0, 0));

  it('handles fixed and half-hour zones', () => {
    expect(zoneOffsetMinutes('UTC', winter)).toBe(0);
    expect(zoneOffsetMinutes('Asia/Kolkata', winter)).toBe(330);
    expect(zoneOffsetMinutes('Asia/Kathmandu', winter)).toBe(345);
  });

  it('follows daylight saving', () => {
    expect(zoneOffsetMinutes('America/New_York', winter)).toBe(-300);
    expect(zoneOffsetMinutes('America/New_York', summer)).toBe(-240);
    expect(zoneOffsetMinutes('Europe/London', summer)).toBe(60);
  });

  it('works across midnight in the zone', () => {
    const lateUtc = new Date(Date.UTC(2026, 0, 15, 23, 30, 0));
    expect(zoneOffsetMinutes('Asia/Tokyo', lateUtc)).toBe(540);
  });
});

describe('wallClock', () => {
  it('reads as the zone time in local formatting', () => {
    const at = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
    const tokyo = wallClock('Asia/Tokyo', at);
    // Whatever the machine's zone, the shifted Date's local fields show Tokyo's 21:00.
    expect(tokyo.getHours()).toBe(21);
    expect(tokyo.getMinutes()).toBe(0);
  });

  it('is consistent with minutesFromLocal', () => {
    const at = new Date(Date.UTC(2026, 3, 2, 8, 15, 0));
    expect(wallClock('Asia/Kolkata', at).getTime() - at.getTime()).toBe(minutesFromLocal('Asia/Kolkata', at) * 60_000);
  });
});

describe('diffLabel', () => {
  it('describes the gap from local time', () => {
    expect(diffLabel(0)).toBe('Same time');
    expect(diffLabel(330)).toBe('5h 30m ahead');
    expect(diffLabel(-480)).toBe('8h behind');
    expect(diffLabel(45)).toBe('45m ahead');
  });
});
