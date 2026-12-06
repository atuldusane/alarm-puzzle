// Alarm sounds. Each file is bundled twice: as an app asset (in-app ringing) and, via the
// expo-notifications "sounds" config plugin, as a native notification sound (rings when the app is closed).
// Keep this list in sync with app.json → expo-notifications → sounds. Files must stay under 30s (iOS limit).

export type ToneId = 'classic' | 'digital' | 'chime' | 'pulse';

export const TONES: { id: ToneId; title: string; blurb: string }[] = [
  { id: 'classic', title: 'Classic', blurb: 'the standard ring' },
  { id: 'digital', title: 'Digital', blurb: 'beep beep beep' },
  { id: 'chime', title: 'Chime', blurb: 'bright bells' },
  { id: 'pulse', title: 'Pulse', blurb: 'starts soft, builds' },
];

export const isToneId = (v: unknown): v is ToneId => TONES.some((t) => t.id === v);

/** Native notification sound name (base filename, as the config plugin bundles it). */
export const toneFile = (id: ToneId) => `tone_${id}.wav`;

/** Bundled asset for in-app playback. */
export const toneAsset: Record<ToneId, number> = {
  classic: require('../../assets/sounds/tone_classic.wav'),
  digital: require('../../assets/sounds/tone_digital.wav'),
  chime: require('../../assets/sounds/tone_chime.wav'),
  pulse: require('../../assets/sounds/tone_pulse.wav'),
};

/** In-app ringing volume presets (fraction of the device's volume). */
export const VOLUMES: { value: number; label: string }[] = [
  { value: 0.4, label: 'Soft' },
  { value: 0.7, label: 'Medium' },
  { value: 1, label: 'Loud' },
];
