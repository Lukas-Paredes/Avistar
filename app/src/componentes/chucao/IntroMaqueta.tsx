// Entrada al abrir la app como un teatro de títeres hecho en casa (fondo "maqueta", elegido por Lucas el 17 dic):
// noche con estrellas que aclara, el sol de fieltro sube por su hilo, las nubes de lana se mecen,
// el chucao baja colgado de dos hilos como títere, grande y adelante, y salta; después "Avistar" y "Toca para comenzar".
// Las capas son imágenes nuestras (dibujadas en SVG por el equipo, ideas/album_laminas) y se mueven con el driver nativo:
// nada se redibuja mientras anima, así no se traba en teléfonos lentos. Se mueve a saltitos, como stop motion.
// Mientras tanto se cargan las listas pesadas. Con "menos movimiento" queda quieta y espera el toque.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { especiesDelSur } from '../../datos';
import { lugaresDelSur } from '../../datos/explorar';
import { Text } from '../Texto';

const CAPAS = {
  fondo: require('../../../assets/maqueta/fondo.webp'),
  sol: require('../../../assets/maqueta/sol.webp'),
  nube0: require('../../../assets/maqueta/nube0.webp'),
  nube1: require('../../../assets/maqueta/nube1.webp'),
  nube2: require('../../../assets/maqueta/nube2.webp'),
  medio: require('../../../assets/maqueta/medio.webp'),
  chucao: require('../../../assets/maqueta/chucao.webp'),
  frente: require('../../../assets/maqueta/frente.webp'),
  estrellas: require('../../../assets/maqueta/estrellas.webp'),
};
// Lienzo del dibujo: 360 × 690 (viewBox 0 -230 360 690). Los hilos cuelgan desde arriba (y = 0 del lienzo).
// Stop motion: el movimiento avanza a saltitos, como títeres filmados cuadro a cuadro (~10 cuadros por segundo).
// La curva se calcula una vez y el driver nativo la reproduce: no se traba.
const CPS = 10;
const cuadros = (ms: number, curva: (t: number) => number = (x) => x) => {
  const n = Math.max(1, Math.round((ms / 1000) * CPS));
  return (t: number) => curva(Math.min(1, Math.floor(t * n) / n));
};
const LW = 360;
const HILO = '#5A4636';
// Recortes en unidades del lienzo (de las capas a 4x). El sol termina arriba en y = 294,5; el hilo cae en x = 262.
const SOL = { x: 230.75, y: 294.5, w: 62.5, h: 58.75, hiloX: 261.4, arriba: 296 };
// El chucao, 1,7 veces más grande que en el dibujo y al centro, delante del cerro.
const CHU = { w: 72.75 * 1.7, h: 69.5 * 1.7, x: 180 - (72.75 * 1.7) / 2, y: 592 - 69.5 * 1.7 };
const LH = 690;

export function IntroMaqueta({ alTerminar }: { alTerminar: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const menos = useMenosMovimiento();
  const s = Math.max(W / LW, H / LH); // como "cover": llena la pantalla y recorta lo que sobra
  const ancho = LW * s;
  const alto = LH * s;

  const noche = useRef(new Animated.Value(menos ? 0 : 0.78)).current;
  const estrellas = useRef(new Animated.Value(menos ? 0 : 1)).current;
  const sol = useRef(new Animated.Value(menos ? 0 : 230)).current;
  const mece = useRef(new Animated.Value(0)).current;
  const entra = useRef(new Animated.Value(menos ? 0 : -700)).current;
  const salto = useRef(new Animated.Value(0)).current;
  const marca = useRef(new Animated.Value(menos ? 1 : 0)).current;
  const tap = useRef(new Animated.Value(menos ? 1 : 0)).current;
  const latido = useRef(new Animated.Value(0)).current;
  const todo = useRef(new Animated.Value(1)).current;
  const [listo, setListo] = useState(menos);
  const [cargado, setCargado] = useState(false);
  const [dibujado, setDibujado] = useState(false);
  const saliendo = useRef(false);

  useEffect(() => {
    const tarea = setTimeout(() => {
      try { lugaresDelSur(); especiesDelSur(); } catch { /* si algo falla, se calcula después */ }
      setCargado(true);
    }, 400);
    return () => clearTimeout(tarea);
  }, []);

  useEffect(() => {
    if (!dibujado || menos) return;
    const nativo = { useNativeDriver: true };
    const principal = Animated.parallel([
      Animated.timing(noche, { toValue: 0, duration: 4500, delay: 300, easing: cuadros(4500, Easing.inOut(Easing.quad)), ...nativo }),
      Animated.timing(estrellas, { toValue: 0, duration: 3000, delay: 600, easing: cuadros(3000), ...nativo }),
      Animated.timing(sol, { toValue: 0, duration: 4000, delay: 500, easing: cuadros(4000, Easing.bezier(0.3, 0.7, 0.3, 1)), ...nativo }),
      Animated.timing(entra, { toValue: 0, duration: 1800, delay: 2600, easing: cuadros(1800, Easing.bezier(0.25, 1.25, 0.5, 1)), ...nativo }),
      Animated.timing(marca, { toValue: 1, duration: 1000, delay: 4200, ...nativo }),
      Animated.timing(tap, { toValue: 1, duration: 800, delay: 5000, ...nativo }),
    ]);
    const meceLoop = Animated.loop(Animated.sequence([
      Animated.timing(mece, { toValue: 1, duration: 4500, easing: cuadros(4500, Easing.inOut(Easing.sin)), ...nativo }),
      Animated.timing(mece, { toValue: 0, duration: 4500, easing: cuadros(4500, Easing.inOut(Easing.sin)), ...nativo }),
    ]));
    const saltoLoop = Animated.loop(Animated.sequence([
      Animated.delay(2100),
      Animated.timing(salto, { toValue: -26, duration: 240, easing: cuadros(240, Easing.out(Easing.quad)), ...nativo }),
      Animated.timing(salto, { toValue: 0, duration: 240, easing: cuadros(240, Easing.in(Easing.quad)), ...nativo }),
      Animated.timing(salto, { toValue: -8, duration: 120, easing: cuadros(120), ...nativo }),
      Animated.timing(salto, { toValue: 0, duration: 300, easing: cuadros(300), ...nativo }),
    ]));
    principal.start(() => setListo(true));
    meceLoop.start();
    const t = setTimeout(() => saltoLoop.start(), 4400);
    return () => { principal.stop(); meceLoop.stop(); saltoLoop.stop(); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dibujado, menos]);

  const puede = listo && cargado;
  useEffect(() => {
    if (!puede || menos) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(latido, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(latido, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [puede, menos, latido]);

  const salir = () => {
    if (!puede || saliendo.current) return;
    saliendo.current = true;
    Animated.timing(todo, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => alTerminar());
  };

  const capa = { position: 'absolute' as const, left: 0, top: 0, width: ancho, height: alto };
  const nube = (fuente: number, x: number, fase: 1 | -1, amp = 3) => (
    <Animated.Image source={fuente} style={[capa, { transformOrigin: `${x * s}px 0px`,
      transform: [{ rotate: mece.interpolate({ inputRange: [0, 1], outputRange: [`${-amp * fase}deg`, `${amp * fase}deg`] }) }] }]} />
  );

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: todo, backgroundColor: '#2A2440', zIndex: 100, elevation: 100 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={salir} accessibilityRole="button"
        accessibilityLabel={puede ? 'Toca para comenzar' : 'Cargando Avistar'} accessibilityState={{ disabled: !puede }}>
        <View style={{ position: 'absolute', left: (W - ancho) / 2, top: (H - alto) / 2, width: ancho, height: alto }}
          onLayout={() => requestAnimationFrame(() => requestAnimationFrame(() => setDibujado(true)))}>
          <Image source={CAPAS.fondo} style={capa} />
          {/* El sol cuelga de su hilo: el hilo se enrolla hacia arriba mientras el sol sube. */}
          <Animated.View style={{ position: 'absolute', left: SOL.hiloX * s, top: 0, width: Math.max(1, 1.2 * s), height: (SOL.arriba + 230) * s, backgroundColor: HILO,
            transformOrigin: 'top', transform: [{ scaleY: sol.interpolate({ inputRange: [0, 230], outputRange: [SOL.arriba / (SOL.arriba + 230), 1] }) }] }} />
          <Animated.Image source={CAPAS.sol} style={{ position: 'absolute', left: SOL.x * s, top: SOL.y * s, width: SOL.w * s, height: SOL.h * s,
            transform: [{ translateY: Animated.multiply(sol, s) }] }} />
          {nube(CAPAS.nube0, 70, 1, 2.5)}
          {nube(CAPAS.nube1, 100, -1)}
          {nube(CAPAS.nube2, 300, 1)}
          <Image source={CAPAS.medio} style={capa} />
          <Image source={CAPAS.frente} style={capa} />
          {/* El chucao: títere grande adelante, baja colgado de dos hilos y después salta. */}
          <Animated.View style={{ position: 'absolute', left: CHU.x * s, top: CHU.y * s, width: CHU.w * s, height: CHU.h * s,
            transform: [{ translateY: Animated.multiply(Animated.add(entra, salto), s) },
              { rotate: entra.interpolate({ inputRange: [-700, 0], outputRange: ['8deg', '0deg'] }) }] }}>
            {[0.36, 0.72].map((fx) => (
              <View key={fx} style={{ position: 'absolute', left: fx * CHU.w * s, bottom: (1 - 0.3) * CHU.h * s, width: Math.max(1, 1.2 * s), height: 1600 * s, backgroundColor: HILO }} />
            ))}
            <Image source={CAPAS.chucao} style={{ width: '100%', height: '100%' }} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[capa, { backgroundColor: '#1B2240', opacity: noche }]} />
          <Animated.Image source={CAPAS.estrellas} style={[capa, { opacity: estrellas }]} />
        </View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: H * 0.09, left: 0, right: 0, alignItems: 'center', opacity: marca }}>
          <Text style={{ fontSize: 44, fontWeight: '800', color: '#2A1C14', letterSpacing: -0.5 }}>Avistar</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: Math.max(28, H * 0.04), left: 0, right: 0, alignItems: 'center',
          opacity: puede ? tap : 0, transform: [{ scale: latido.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
          <View>
            <View style={{ position: 'absolute', top: 3, left: 3, right: -3, bottom: -3, borderRadius: 10, backgroundColor: '#2A1C14' }} />
            <View style={{ backgroundColor: '#F6F1E6', borderWidth: 2, borderColor: '#2A1C14', borderRadius: 10, paddingHorizontal: 22, paddingVertical: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#2A1C14' }}>Toca para comenzar</Text>
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
