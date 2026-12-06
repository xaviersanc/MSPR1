// Motifs graphiques tirés du logo HealthAI Coach : l'hexagone et le filet de pouls (PULSE).
// Décoratifs : masqués aux lecteurs d'écran, jamais seuls porteurs d'une information.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Pattern, Polygon, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';

// Hexagone à sommet vers le haut (même géométrie que le logo), plein ou en anneau.
export const HEX_POINTS = '50,0 100,25 100,75 50,100 0,75 0,25';

export function Hex({ size = 12, color = colors.navy, ring = false }) {
  return (
    <Svg width={size} height={size * 1.08} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {ring ? <Polygon points={HEX_POINTS} fill="none" stroke={color} strokeWidth={16} strokeLinejoin="round" />
        : <Polygon points={HEX_POINTS} fill={color} />}
    </Svg>
  );
}

// Pastille hexagonale à initiales (avatar).
export function HexAvatar({ children, size = 38, bg = colors.navy }) {
  return (
    <View aria-hidden style={{ width: size, height: size * 1.08, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}><Hex size={size} color={bg} /></View>
      {children}
    </View>
  );
}

// Filet de pouls : dégradé bleu profond → vert-teal du logo, avec un battement au `beat` (0 à 1).
export function Pulse({ height = 26, beat = 0.42, style }) {
  const id = useId().replace(/:/g, '');
  const x = beat * 600;
  const d = `M0 13 H${x - 24} L${x - 9} 13 L${x} 3 L${x + 12} 23 L${x + 22} 8 L${x + 30} 13 H600`;
  return (
    <View style={[{ width: '100%' }, style]} aria-hidden>
      <Svg width="100%" height={height} viewBox="0 0 600 26" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#0A3A8C" />
            <Stop offset="1" stopColor={colors.teal} />
          </LinearGradient>
        </Defs>
        <Path d={d} fill="none" stroke={`url(#g${id})`} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  );
}

// Graduations : une règle plutôt qu'une barre arrondie. `pct` de 0 à 100.
export function Ticks({ pct, color = colors.tealStrong, height = 12 }) {
  const id = useId().replace(/:/g, '');
  const rule = (fill, key) => (
    <Svg key={key} width="100%" height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <Pattern id={`${key}${id}`} width={7} height={height} patternUnits="userSpaceOnUse">
          <Rect x={0} y={0} width={2} height={height} fill={fill} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height={height} fill={`url(#${key}${id})`} />
    </Svg>
  );
  return (
    <View aria-hidden style={{ height, width: '100%' }}>
      {rule(colors.border, 't')}
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, overflow: 'hidden' }}>
        {/* la règle pleine est plus large que son cache : elle ne se comprime pas avec lui */}
        <View style={{ width: 4000, height }}>{rule(color, 'f')}</View>
      </View>
    </View>
  );
}
