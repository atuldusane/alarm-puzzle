// Design tokens — Design System v2 "Gen Z Premium".
// Source of truth: DESIGN.md (project root) — keep in sync.

export type Scheme = 'light' | 'dark';

const dark = {
  bg: '#0B0B0C',
  surface: '#1A1A1E',
  surfaceRaised: '#26262B',
  separator: '#34343A',
  textPrimary: '#F7F5F0',
  textSecondary: '#B4B1AA',
  textTertiary: '#97938C',
  voltText: '#D7FF3D',
  success: '#7FE3B5',
  danger: '#FF6B57',
  onDanger: '#0B0B0C',
  /** Primary fills (main button, toggle on, selected day): Volt on dark, ink on light. */
  accentFill: '#D7FF3D',
  onAccentFill: '#0B0B0C',
};

const light: typeof dark = {
  // "Daylight": neutral paper, white cards with soft depth; ink carries the brand, Volt sits inside ink.
  bg: '#F2F2EE',
  surface: '#FFFFFF',
  surfaceRaised: '#EAEAE4',
  separator: '#E1E1DA',
  textPrimary: '#0B0B0C',
  textSecondary: '#56574F',
  textTertiary: '#65665E',
  voltText: '#0B0B0C', // Volt is never text on light backgrounds; accents are ink
  success: '#1F6E46',
  danger: '#C4361F',
  onDanger: '#FFFFFF',
  accentFill: '#0B0B0C',
  onAccentFill: '#D7FF3D',
};

/** Same in both schemes. */
export const fixed = {
  ink: '#0B0B0C',
  volt: '#D7FF3D',
  voltPressed: '#C2EB24',
  onVolt: '#0B0B0C',
  // Pop palette — tile / illustration fills, always with ink text
  popLilac: '#B8A4FF', // Math
  popCoral: '#FF8A66', // Memory
  popSky: '#7CCBFF', // Sequence
  popBubble: '#FF9ED6', // Affirmations
  popMint: '#7FE3B5', // Shake
  popSun: '#FFD25E', // Colors
  popPeach: '#FFC59E', // Unscramble
  popTeal: '#5ED6D2', // Steps
  popRose: '#FF8FA8', // Squats
  popAmber: '#FFB547', // Jumps
} as const;

export const palettes = {
  dark: { ...dark, ...fixed },
  light: { ...light, ...fixed },
};
export type Colors = typeof palettes.dark;

export const chartColors: Record<Scheme, string[]> = {
  dark: ['#D7FF3D', '#B8A4FF', '#FF8A66', '#7CCBFF', '#7FE3B5'],
  light: ['#3F5A00', '#5B3FD9', '#B44A2A', '#1F6FA8', '#1F6E46'],
};

export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48, huge: 64 } as const;
export const radius = { sm: 12, md: 20, lg: 28, xl: 36, pill: 999 } as const;
export const size = {
  minTap: 44,
  chip: 36,
  button: 50,
  fab: 56,
  puzzleKey: 72,
  puzzleTile: 88,
  pickerTile: 112,
} as const;

/** Content never stretches wider than this (Android tablets, foldables unfolded); it centres instead. */
export const layout = { maxContent: 560 } as const;

/** Reanimated spring configs (damping/stiffness tuned to the iOS response/damping in MASTER.md). */
export const motion = {
  snappy: { damping: 22, stiffness: 420, mass: 1 },
  bouncy: { damping: 27, stiffness: 320, mass: 1 }, // ratio ~0.75: a slight settle, no wobble
  standard: { damping: 24, stiffness: 200, mass: 1 },
  pulseMs: 900,
} as const;
