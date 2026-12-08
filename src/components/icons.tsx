import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Bold, rounded line icons drawn to match the chunky type (SF Symbols "bold" feel, cross-platform).
type IconProps = { color: string; size?: number };

const base = (s: number) => ({
  width: s,
  height: s,
  viewBox: '0 0 24 24',
  'aria-hidden': true,
});
const stroke = (color: string, w = 2.6) => ({
  stroke: color,
  strokeWidth: w,
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const PlusIcon = ({ color, size = 24 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M12 5v14M5 12h14" {...stroke(color, 3)} />
  </Svg>
);

export const ChevronIcon = ({ color, size = 22, dir = 'right' }: IconProps & { dir?: 'left' | 'right' }) => (
  <Svg {...base(size)}>
    <Path d={dir === 'right' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} {...stroke(color, 2.8)} />
  </Svg>
);

export const CloseIcon = ({ color, size = 20 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M6 6l12 12M18 6L6 18" {...stroke(color, 2.8)} />
  </Svg>
);

export const BellOffIcon = ({ color, size = 22 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 10.5V16l1.5 2H7.5" {...stroke(color, 2.2)} />
    <Path d="M10 20.5a2.2 2.2 0 0 0 4 0" {...stroke(color, 2.2)} />
    <Path d="M3.5 3.5l17 17" {...stroke(color, 2.2)} />
  </Svg>
);

/** Theme: a circle, half filled (light / dark). */
export const ThemeIcon = ({ color, size = 24 }: IconProps) => (
  <Svg {...base(size)}>
    <Circle cx={12} cy={12} r={8.5} {...stroke(color, 2.4)} />
    <Path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill={color} />
  </Svg>
);

export const MoonIcon = ({ color, size = 22 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" {...stroke(color, 2.2)} />
  </Svg>
);

// Tab bar icons: outlined, like the reference (alarm clock with bells, calendar, stopwatch).
export const AlarmTabIcon = ({ color, size = 26 }: IconProps) => (
  <Svg {...base(size)}>
    <Circle cx={12} cy={13} r={7.5} {...stroke(color, 2)} />
    <Path d="M12 9.5V13l2.2 1.6M4.5 5.5L2.5 7.5M19.5 5.5l2 2M7 3.5l-2 1.5M17 3.5l2 1.5" {...stroke(color, 2)} />
  </Svg>
);

export const WorldTabIcon = ({ color, size = 26 }: IconProps) => (
  <Svg {...base(size)}>
    <Circle cx={12} cy={12} r={8.5} {...stroke(color, 2)} />
    <Path d="M3.5 12h17M12 3.5c-2.6 2.3-3.8 5.2-3.8 8.5s1.2 6.2 3.8 8.5M12 3.5c2.6 2.3 3.8 5.2 3.8 8.5s-1.2 6.2-3.8 8.5" {...stroke(color, 2)} />
  </Svg>
);

export const CalendarTabIcon =({ color, size = 26 }: IconProps) => (
  <Svg {...base(size)}>
    <Rect x={3.5} y={5} width={17} height={15.5} rx={3} {...stroke(color, 2)} />
    <Path d="M3.5 10h17M8.5 3v4M15.5 3v4" {...stroke(color, 2)} />
  </Svg>
);

export const StopwatchTabIcon = ({ color, size = 26 }: IconProps) => (
  <Svg {...base(size)}>
    <Circle cx={12} cy={13.5} r={7.5} {...stroke(color, 2)} />
    <Path d="M10 2.5h4M12 2.5V6M12 13.5l2.5-2.5" {...stroke(color, 2)} />
  </Svg>
);

export const RepeatIcon =({ color, size = 18 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3" {...stroke(color, 2.4)} />
  </Svg>
);

export const CalendarIcon = ({ color, size = 24 }: IconProps) => (
  <Svg {...base(size)}>
    <Rect x={4} y={5} width={16} height={15} rx={3} {...stroke(color, 2.2)} />
    <Path d="M4 10h16M8.5 3v4M15.5 3v4" {...stroke(color, 2.2)} />
  </Svg>
);

export const SnoozeIcon =({ color, size = 18 }: IconProps) => (
  <Svg {...base(size)}>
    <Circle cx={12} cy={13} r={8} {...stroke(color, 2.4)} />
    <Path d="M9.5 10.5h5l-5 5h5M4 4l3 2.5M20 4l-3 2.5" {...stroke(color, 2.4)} />
  </Svg>
);

export const TrashIcon = ({ color, size = 22 }: IconProps) => (
  <Svg {...base(size)}>
    <Path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10.2 11v5.5M13.8 11v5.5" {...stroke(color, 2.2)} />
  </Svg>
);

export const DuplicateIcon = ({ color, size = 22 }: IconProps) => (
  <Svg {...base(size)}>
    <Rect x={8.5} y={8.5} width={11.5} height={11.5} rx={3} {...stroke(color, 2.2)} />
    <Path d="M15.5 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h.5" {...stroke(color, 2.2)} />
  </Svg>
);
