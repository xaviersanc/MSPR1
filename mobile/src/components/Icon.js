// Icônes décoratives (mêmes tracés que le front web). Toujours accompagnées d'un texte :
// elles sont masquées aux lecteurs d'écran.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const SHAPES = {
  home: [['p', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z']],
  target: [['c', 12, 12, 9], ['c', 12, 12, 5], ['c', 12, 12, 1]],
  flag: [['p', 'M5 21V4h12l-2 4 2 4H5']],
  chart: [['p', 'M4 20V11M10 20V5M16 20v-6M2 20h20']],
  user: [['c', 12, 8, 4], ['p', 'M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6']],
  shield: [['p', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z']],
  shieldCheck: [['p', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z'], ['p', 'M9 12l2 2 4-4']],
  check: [['c', 12, 12, 9], ['p', 'M8 12l3 3 5-6']],
  alert: [['c', 12, 12, 9], ['p', 'M12 7v6M12 16.5v.5']],
  info: [['c', 12, 12, 9], ['p', 'M12 11v5M12 7.5v.5']],
  clock: [['c', 12, 12, 9], ['p', 'M12 7v5l3 2']],
  ban: [['c', 12, 12, 9], ['p', 'M5.5 5.5l13 13']],
  lock: [['r', 5, 11, 14, 10], ['p', 'M8 11V8a4 4 0 0 1 8 0v3']],
  drop: [['p', 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z']],
  minus: [['c', 12, 12, 9], ['p', 'M8 12h8']],
  logout: [['p', 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10']],
  chevronLeft: [['p', 'M15 6l-6 6 6 6']],
  chevronRight: [['p', 'M9 6l6 6-6 6']],
};

export function Icon({ name, size = 20, color = 'currentColor' }) {
  const shapes = SHAPES[name] ?? [];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden>
      {shapes.map(([kind, ...a], i) => {
        if (kind === 'c') return <Circle key={i} cx={a[0]} cy={a[1]} r={a[2]} />;
        if (kind === 'r') return <Rect key={i} x={a[0]} y={a[1]} width={a[2]} height={a[3]} rx={2} />;
        return <Path key={i} d={a[0]} />;
      })}
    </Svg>
  );
}
