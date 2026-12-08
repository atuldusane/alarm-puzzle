import { createRng, makeConfig, mathAnswer, PuzzleKind } from '@/puzzle/puzzleKit';
import { AlarmInfo, IDLE_RESTORE_MS, RingController, SOLVING_VOLUME, SoundPort } from './ringController';

class FakeSound implements SoundPort {
  playing = false;
  volume = 0;
  buzzing = false;
  play() { this.playing = true; }
  stop() { this.playing = false; }
  setVolume(v: number) { this.volume = v; }
  vibrate(on: boolean) { this.buzzing = on; }
}

const alarm = (kind: PuzzleKind = 'math', rounds = 1, over: Partial<AlarmInfo> = {}): AlarmInfo => ({
  label: 'gym',
  puzzle: makeConfig(kind, 'easy', rounds),
  snoozeLimit: 2,
  snoozeMinutes: 9,
  gentle: false,
  requirePuzzle: true,
  volume: 1,
  vibrate: true,
  ...over,
});

function setup(a = alarm()) {
  let now = 1_000_000;
  const sound = new FakeSound();
  const ctl = new RingController(a, sound, { rng: createRng(3), now: () => now });
  return { ctl, sound, advance: (ms: number) => { now += ms; } };
}

describe('RingController', () => {
  it('starts ringing at full volume', () => {
    const { ctl, sound } = setup();
    ctl.start();
    expect(sound.playing).toBe(true);
    expect(sound.volume).toBe(1);
    expect(ctl.getSnapshot().phase).toBe('ringing');
  });

  it('drops to solving volume while solving, restores after 30s idle', () => {
    const { ctl, sound, advance } = setup();
    ctl.start();
    ctl.beginPuzzle();
    expect(sound.volume).toBe(SOLVING_VOLUME);

    advance(IDLE_RESTORE_MS / 2);
    ctl.tickIdle();
    expect(ctl.getSnapshot().idleFraction).toBeCloseTo(0.5);
    expect(sound.volume).toBe(SOLVING_VOLUME);

    advance(IDLE_RESTORE_MS / 2);
    ctl.tickIdle();
    expect(sound.volume).toBe(1);

    ctl.registerInteraction();
    expect(sound.volume).toBe(SOLVING_VOLUME);
    expect(ctl.getSnapshot().idleFraction).toBe(0);
  });

  it('affirmations are typed in silence, but the alarm comes back after 30s idle', () => {
    const { ctl, sound, advance } = setup(alarm('phrase'));
    ctl.start();
    ctl.beginPuzzle();
    expect(sound.volume).toBe(0);
    advance(IDLE_RESTORE_MS);
    ctl.tickIdle();
    expect(sound.volume).toBe(1);
    ctl.registerInteraction(); // typing again
    expect(sound.volume).toBe(0);
  });

  it('solving stops the sound and moves to solved', () => {
    const { ctl, sound } = setup();
    ctl.start();
    ctl.beginPuzzle();
    const pz = ctl.getSnapshot().puzzle;
    if (pz.kind !== 'math') throw new Error();
    expect(ctl.submitNumber(mathAnswer(pz.problem))).toBe('solved');
    expect(sound.playing).toBe(false);
    expect(ctl.getSnapshot().phase).toBe('solved');
  });

  it('snapshot changes identity on every update and notifies subscribers', () => {
    const { ctl } = setup();
    const calls = jest.fn();
    const unsubscribe = ctl.subscribe(calls);
    const before = ctl.getSnapshot();
    ctl.beginPuzzle();
    expect(ctl.getSnapshot()).not.toBe(before);
    expect(calls).toHaveBeenCalled();
    unsubscribe();
  });

  it('snooze is finite and stops the sound', () => {
    const { ctl, sound } = setup();
    ctl.start();
    ctl.snoozeNow();
    expect(sound.playing).toBe(false);
    expect(ctl.getSnapshot().phase).toBe('snoozed');
    expect(ctl.getSnapshot().snooze.remaining).toBe(1);
    expect(ctl.getSnapshot().snooze.minutes).toBe(9);
  });

  it('snoozes for a length picked while ringing', () => {
    const { ctl } = setup();
    ctl.snoozeNow(3);
    expect(ctl.getSnapshot().phase).toBe('snoozed');
    expect(ctl.getSnapshot().snooze.minutes).toBe(3);
    expect(ctl.alarm.snoozeMinutes).toBe(9); // the alarm's own length is unchanged
  });

  it('switches memory to math when a screen reader is detected before solving', () => {
    const { ctl } = setup(alarm('pattern'));
    expect(ctl.getSnapshot().kind).toBe('pattern');
    ctl.setScreenReader(true);
    expect(ctl.getSnapshot().kind).toBe('math');
  });

  it('vibrates while ringing, stops while solving, resumes when idle', () => {
    const { ctl, sound, advance } = setup();
    ctl.start();
    expect(sound.buzzing).toBe(true);
    ctl.beginPuzzle();
    expect(sound.buzzing).toBe(false);
    advance(IDLE_RESTORE_MS);
    ctl.tickIdle();
    expect(sound.buzzing).toBe(true);
    ctl.registerInteraction();
    expect(sound.buzzing).toBe(false);
  });

  it('never vibrates when vibration is off', () => {
    const { ctl, sound } = setup(alarm('math', 1, { vibrate: false }));
    ctl.start();
    expect(sound.buzzing).toBe(false);
  });

  it('scales volume to the alarm setting', () => {
    const { ctl, sound } = setup(alarm('math', 1, { volume: 0.5 }));
    ctl.start();
    expect(sound.volume).toBe(0.5);
    ctl.beginPuzzle();
    expect(sound.volume).toBeCloseTo(0.5 * SOLVING_VOLUME);
  });

  it('stops with one tap when no puzzle is required', () => {
    const { ctl, sound } = setup(alarm('math', 1, { requirePuzzle: false }));
    ctl.start();
    ctl.beginPuzzle();
    expect(ctl.getSnapshot().phase).toBe('solved');
    expect(sound.playing).toBe(false);
    expect(sound.buzzing).toBe(false);
  });

  it('cannot skip the puzzle when one is required', () => {
    const { ctl, sound } = setup();
    ctl.start();
    ctl.stopNow();
    expect(ctl.getSnapshot().phase).toBe('ringing');
    expect(sound.playing).toBe(true);
  });

  it('switches shake to math when there is no accelerometer', () => {
    const { ctl } = setup(alarm('shake'));
    ctl.setMotionAvailable(false);
    expect(ctl.getSnapshot().kind).toBe('math');
  });

  it('ignores idle ticks outside the puzzle phase', () => {
    const { ctl, sound, advance } = setup();
    ctl.start();
    advance(IDLE_RESTORE_MS * 2);
    ctl.tickIdle();
    expect(ctl.getSnapshot().idleFraction).toBe(0);
    expect(sound.volume).toBe(1);
  });
});
