// Entrada animada al abrir la app: sigue al splash azul del sistema, el bosque amanece,
// el chucao salta al tronco y aparece "avistar". Dura ~2,4 s; se salta tocando. Sin animación si se pidió menos movimiento.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { Text } from '../Texto';
import { Bosque, percha } from './Bosque';
import { Chucao } from './Chucao';

export function Intro({ alTerminar }: { alTerminar: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const menos = useMenosMovimiento();
  const noche = useRef(new Animated.Value(1)).current;
  const letras = useRef(new Animated.Value(0)).current;
  const todo = useRef(new Animated.Value(1)).current;
  const listo = useRef(false);

  const salir = () => {
    if (listo.current) return;
    listo.current = true;
    Animated.timing(todo, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => alTerminar());
  };

  useEffect(() => {
    if (menos) {
      noche.setValue(0); letras.setValue(1);
      const t = setTimeout(salir, 900);
      return () => clearTimeout(t);
    }
    Animated.parallel([
      Animated.timing(noche, { toValue: 0, duration: 1300, delay: 150, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(letras, { toValue: 1, duration: 600, delay: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    const t = setTimeout(salir, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menos]);

  const p = percha(W, H);
  const tam = Math.min(150, 112 * p.escala);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: todo, backgroundColor: '#1E2B57', zIndex: 100, elevation: 100 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={salir} accessibilityRole="button" accessibilityLabel="Avistar. Toca para entrar">
        <Bosque ancho={W} alto={H} paleta="dia" />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: noche }]}><Bosque ancho={W} alto={H} paleta="noche" /></Animated.View>
        <Chucao tamano={tam} pose="alerta" borde="#6B4A33" animacion={menos ? null : 'llegar'} parpadea={false}
          style={{ position: 'absolute', left: p.x - tam * 0.6, top: p.y - tam * 0.8 }} />
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: H * 0.14, alignItems: 'center', opacity: letras,
          transform: [{ translateY: letras.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
          <Text style={{ fontWeight: '800', fontSize: 60, lineHeight: 64, color: '#1E2B57', letterSpacing: -1 }}>avistar</Text>
          <Text style={{ fontSize: 17, fontWeight: '600', color: '#3A4A44' }}>Aves de Chile, en terreno</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
