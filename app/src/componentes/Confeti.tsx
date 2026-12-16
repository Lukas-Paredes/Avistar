// Confeti de colores del plumaje: cae una vez. Se omite si la persona pidió menos movimiento.
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, View } from 'react-native';
import { temaActual } from '../tema';

export function Confeti() {
  const { width, height } = Dimensions.get('window');
  const piezas = useRef(Array.from({ length: 36 }, (_, i) => ({
    x: Math.random() * width, d: 1800 + Math.random() * 1600, r: Math.random() * 360, c: temaActual.plumaje[i % 7], v: new Animated.Value(0),
  }))).current;
  useEffect(() => {
    Animated.parallel(piezas.map((p) => Animated.timing(p.v, { toValue: 1, duration: p.d, easing: Easing.out(Easing.quad), useNativeDriver: true }))).start();
  }, [piezas]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {piezas.map((p, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: p.x, top: -20, width: 8, height: 14, borderRadius: 2, backgroundColor: p.c,
          opacity: p.v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.85] }) },
            { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: [`${p.r}deg`, `${p.r + 540}deg`] }) }] }} />
      ))}
    </View>
  );
}

