// Entrada al abrir la app, como la portada de un juego:
// 1) sigue al splash azul: el chucao grande al centro;
// 2) se achica y salta a su tronco mientras amanece: el cielo pasa de noche a aurora y el sol sube detrás del volcán;
// 3) aparece "avistar" y, cuando la app terminó de preparar los datos, "Toca para comenzar" late abajo.
// La espera sirve para cargar: mientras corre la animación se calculan las listas de lugares y aves.
// Con "menos movimiento" no hay animación, pero igual se espera el toque.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { lugaresDelSur } from '../../datos/explorar';
import { especiesDelSur } from '../../datos';
import { Text } from '../Texto';
import { Bosque, percha, solDe } from './Bosque';
import { Chucao } from './Chucao';

const NOCHE = '#1E2B57';
const AURORA = '#F0A46A';
const DIA = '#EFE8D6';

export function Intro({ alTerminar }: { alTerminar: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const menos = useMenosMovimiento();
  const t = useRef(new Animated.Value(0)).current; // 0 = splash, 1 = de día
  const letras = useRef(new Animated.Value(0)).current;
  const latido = useRef(new Animated.Value(0)).current;
  const todo = useRef(new Animated.Value(1)).current;
  const [listo, setListo] = useState(false);
  const [cargado, setCargado] = useState(false);
  const saliendo = useRef(false);

  // Cargar mientras se mira: las listas más pesadas se calculan una vez y quedan guardadas.
  useEffect(() => {
    const tarea = setTimeout(() => {
      try { lugaresDelSur(); especiesDelSur(); } catch { /* si algo falla, se calcula después */ }
      setCargado(true);
    }, 400);
    return () => clearTimeout(tarea);
  }, []);

  useEffect(() => {
    if (menos) { t.setValue(1); letras.setValue(1); setListo(true); return; }
    Animated.sequence([
      Animated.delay(250),
      Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]).start();
    Animated.timing(letras, { toValue: 1, duration: 700, delay: 2300, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => setListo(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menos]);

  const puede = listo && cargado;
  useEffect(() => {
    if (!puede || menos) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(latido, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(latido, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [puede, menos, latido]);

  const salir = () => {
    if (!puede || saliendo.current) return;
    saliendo.current = true;
    Animated.timing(todo, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => alTerminar());
  };

  const p = percha(W, H);
  const sol = solDe(W, H);
  const tam = Math.min(150, 112 * p.escala);
  // El chucao parte grande al centro (como en el splash) y termina en su tronco.
  const desdeX = W / 2 - (p.x - tam * 0.6 + tam / 2);
  const desdeY = H / 2 - (p.y - tam * 0.8 + tam / 2);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: todo, backgroundColor: NOCHE, zIndex: 100, elevation: 100 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={salir} accessibilityRole="button"
        accessibilityLabel={puede ? 'Avistar. Toca para comenzar' : 'Avistar. Cargando'}>
        {/* Cielo: noche → aurora → día */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: AURORA, opacity: t.interpolate({ inputRange: [0, 0.35, 0.6, 1], outputRange: [0, 1, 0.6, 0] }) }]} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: DIA, opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }) }]} />
        {/* Sol que sube por detrás del volcán */}
        <Animated.View style={{ position: 'absolute', left: sol.x - sol.r, top: sol.y - sol.r, width: sol.r * 2, height: sol.r * 2, borderRadius: sol.r,
          backgroundColor: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['#E8743B', '#F2A13A', '#F2D044'] }),
          transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [H * 0.32, 0] }) }] }} />
        {/* Paisaje: volcán, cerros y bosque, primero en sombra y después de día */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: t.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
          <Bosque ancho={W} alto={H} paleta="dia" parte="frente" />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: t.interpolate({ inputRange: [0, 0.15, 0.75], outputRange: [0, 1, 0], extrapolate: 'clamp' }) }]}>
          <Bosque ancho={W} alto={H} paleta="noche" parte="frente" />
        </Animated.View>
        {/* Chucao: de grande al centro a chiquito en su tronco */}
        <Animated.View style={{ position: 'absolute', left: p.x - tam * 0.6, top: p.y - tam * 0.8, width: tam, height: tam,
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 0.55, 1], outputRange: [desdeX, desdeX * 0.3, 0] }) },
            { translateY: t.interpolate({ inputRange: [0, 0.55, 0.8, 1], outputRange: [desdeY, desdeY * 0.25, -tam * 0.25, 0] }) },
            { scale: t.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1.7, 1.1, 1] }) },
          ] }}>
          <Chucao tamano={tam} pose="alerta" borde="#6B4A33" parpadea={puede} />
        </Animated.View>
        {/* Nombre */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: H * 0.13, alignItems: 'center', opacity: letras,
          transform: [{ translateY: letras.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
          <Text style={{ fontWeight: '800', fontSize: 62, lineHeight: 66, color: NOCHE, letterSpacing: -1 }}>avistar</Text>
          <Text style={{ fontSize: 17, fontWeight: '600', color: '#3A4A44' }}>Aves de Chile, en terreno</Text>
        </Animated.View>
        {/* Toca para comenzar */}
        <View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center',
          ...(puede ? { top: H * 0.13 + 104 } : { bottom: Math.max(40, H * 0.06) }) }} pointerEvents="none">
          {puede ? (
            <Animated.View style={{ paddingHorizontal: 26, paddingVertical: 14, borderRadius: 16, backgroundColor: NOCHE,
              borderWidth: 3, borderColor: '#F2D044',
              transform: [{ scale: latido.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
              opacity: latido.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }}>
              <Text style={{ fontSize: 19, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 }}>Toca para comenzar</Text>
            </Animated.View>
          ) : (
            <Animated.Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.85)', opacity: t.interpolate({ inputRange: [0, 0.6, 0.8], outputRange: [1, 1, 0] }) }}>
              Amaneciendo en el bosque…
            </Animated.Text>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
