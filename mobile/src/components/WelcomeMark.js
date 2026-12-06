// Animation de connexion réussie : l'hexagone du logo se trace, le filet de pouls le traverse,
// l'hexagone se remplit et une coche se dessine, puis le message de bienvenue apparaît (~1,6 s).
// Avec « réduire les animations » activé dans le système : état final immédiat, sans mouvement.
// Le message est annoncé aux lecteurs d'écran (zone `status`) ; le dessin est décoratif.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { colors, fonts } from '../theme';

const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);
const AnimatedPath = Animated.createAnimatedComponent(Path);

// Longueurs des tracés dans le repère 120 x 132 (hexagone, pouls, coche).
const HEX_LEN = 368;
const PULSE_LEN = 182;
const CHECK_LEN = 72;
const HEX_120 = '60,4 112,34 112,98 60,128 8,98 8,34';

export const WELCOME_MS = 1700;

export function WelcomeMark({ name, onDone }) {
  const [reduce, setReduce] = useState(null);   // null = on ne sait pas encore
  const hex = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const fill = useRef(new Animated.Value(0)).current;
  const check = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const sub = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { if (alive) setReduce(Boolean(r)); }).catch(() => alive && setReduce(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (reduce === null) return undefined;
    if (reduce) {
      [hex, check, fill, title, sub].forEach((v) => v.setValue(1));
      const t = setTimeout(() => onDone?.(), 600);
      return () => clearTimeout(t);
    }
    const run = (v, duration, delay, easing = Easing.out(Easing.quad)) =>
      Animated.timing(v, { toValue: 1, duration, delay, easing, useNativeDriver: false });
    const anim = Animated.parallel([
      run(hex, 550, 0), run(pulse, 500, 300, Easing.inOut(Easing.quad)), run(fill, 350, 950),
      run(check, 300, 1050), run(title, 400, 1100), run(sub, 400, 1300),
    ]);
    anim.start();
    const t = setTimeout(() => onDone?.(), WELCOME_MS);
    return () => { anim.stop(); clearTimeout(t); };
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const off = (v, len) => v.interpolate({ inputRange: [0, 1], outputRange: [len, 0] });
  const rise = (v) => ({ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] });

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24 }}
      accessibilityRole="alert" role="status" accessibilityLiveRegion="polite" aria-live="polite"
      accessibilityLabel={`Connexion réussie. Bienvenue ${name}. Ouverture de votre espace.`}>
      <Svg width={150} height={165} viewBox="0 0 120 132" aria-hidden>
        <Defs>
          <LinearGradient id="wm" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#0A3A8C" />
            <Stop offset="1" stopColor={colors.teal} />
          </LinearGradient>
        </Defs>
        <AnimatedPolygon points={HEX_120} fill={colors.tealStrong} fillOpacity={fill} />
        <AnimatedPolygon points={HEX_120} fill="none" stroke="url(#wm)" strokeWidth={3} strokeLinejoin="round"
          strokeDasharray={HEX_LEN} strokeDashoffset={off(hex, HEX_LEN)} />
        <AnimatedPath d="M18 66 H44 L52 66 L58 40 L68 92 L76 58 L82 66 H102" fill="none" stroke="url(#wm)" strokeWidth={3}
          strokeLinecap="round" strokeLinejoin="round" strokeDasharray={PULSE_LEN} strokeDashoffset={off(pulse, PULSE_LEN)}
          opacity={reduce ? 0 : 1} />
        <AnimatedPath d="M40 68 L55 83 L84 48" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round"
          strokeLinejoin="round" strokeDasharray={CHECK_LEN} strokeDashoffset={off(check, CHECK_LEN)} />
      </Svg>
      <Animated.Text style={[{ fontFamily: fonts.serif, fontSize: 32, fontWeight: '600', color: colors.text, marginTop: 8 }, rise(title)]}>
        Connexion réussie.
      </Animated.Text>
      <Animated.Text style={[{ fontFamily: fonts.serif, fontSize: 18, color: colors.muted, textAlign: 'center' }, rise(sub)]}>
        Bienvenue {name}. Ouverture de votre espace…
      </Animated.Text>
    </View>
  );
}

