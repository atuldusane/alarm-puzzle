import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { Accelerometer, Barometer, Pedometer } from 'expo-sensors';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Vibration } from 'react-native';
import { toneAsset, ToneId } from '@/alarms/tones';
import { AlarmInfo, RingController, SoundPort } from './ringController';

/** Long buzz, short pause, repeated until cancelled. */
const BUZZ = [0, 800, 600];

/** expo-audio + Vibration adapter, with smooth volume ramps. */
function createExpoSound(player: AudioPlayer): SoundPort {
  let ramp: ReturnType<typeof setInterval> | null = null;
  const clearRamp = () => {
    if (ramp) clearInterval(ramp);
    ramp = null;
  };
  const safe = (fn: () => void) => {
    try {
      fn();
    } catch {
      // Player may already be released on unmount.
    }
  };

  return {
    play() {
      setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
      safe(() => {
        player.loop = true;
        player.play();
      });
    },
    stop() {
      clearRamp();
      safe(() => player.pause());
    },
    setVolume(target) {
      clearRamp();
      const start = player.volume;
      if (Math.abs(start - target) < 0.01) return;
      const steps = 20;
      let i = 0;
      ramp = setInterval(() => {
        i += 1;
        safe(() => {
          player.volume = start + ((target - start) * i) / steps;
        });
        if (i >= steps) clearRamp();
      }, 30);
    },
    vibrate(on) {
      if (on) Vibration.vibrate(BUZZ, true);
      else Vibration.cancel();
    },
  };
}

export function useRingController(alarm: AlarmInfo & { tone: ToneId }) {
  const player = useAudioPlayer(toneAsset[alarm.tone]);
  const [ctl] = useState(() => new RingController(alarm, createExpoSound(player)));
  const snap = useSyncExternalStore(ctl.subscribe, ctl.getSnapshot);

  useEffect(() => {
    ctl.start();
    return () => ctl.dispose();
  }, [ctl]);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((on) => ctl.setScreenReader(on));
    if (alarm.puzzle.kinds.some((k) => k === 'shake' || k === 'squats' || k === 'jumps')) {
      // Shake and jumps need the accelerometer; squats need the barometer (they count by height).
      Promise.all([Accelerometer.isAvailableAsync(), Barometer.isAvailableAsync()])
        .then(([acc, baro]) => ctl.setMotionAvailable(acc && baro))
        .catch(() => ctl.setMotionAvailable(false));
    }
    if (alarm.puzzle.kinds.includes('steps')) {
      // Needs the step counter and Motion & Fitness permission; otherwise steps drop out.
      Pedometer.isAvailableAsync()
        .then(async (ok) => ok && (await Pedometer.getPermissionsAsync()).granted)
        .then((ok) => ctl.setStepsAvailable(ok))
        .catch(() => ctl.setStepsAvailable(false));
    }
  }, [ctl, alarm.puzzle.kinds]);

  useEffect(() => {
    if (snap.phase !== 'puzzle') return;
    const id = setInterval(() => ctl.tickIdle(), 250);
    return () => clearInterval(id);
  }, [ctl, snap.phase]);

  return { ctl, snap };
}
