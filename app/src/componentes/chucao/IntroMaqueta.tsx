// Entrada al abrir la app como un teatro de títeres hecho en casa (fondo "maqueta", elegido por Lucas el 17 dic):
// noche con estrellas que aclara, el sol de fieltro sube por su hilo, las nubes de lana se mecen,
// el chucao baja colgado de dos hilos como títere, grande y adelante, y salta; después "Avistar" y "Toca para comenzar".
// Las capas son imágenes nuestras (dibujadas en SVG por el equipo, ideas/album_laminas) y se mueven con el driver nativo:
// nada se redibuja mientras anima, así no se traba en teléfonos lentos. Se mueve a saltitos, como stop motion.
// Mientras tanto se cargan las listas pesadas. Con "menos movimiento" queda quieta y espera el toque.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { especiesDelSur, mesActual } from '../../datos';
import { avesParaVerAhora, lugaresDeRegion, lugaresDelSur, PILOTO } from '../../datos/explorar';
import { muroDeMuestra } from '../../datos/pajarera';
import { hojaDelMes } from '../../datos/temporada';
import { Text } from '../Texto';
import { CartelMadera } from './CartelMadera';
import { precargar, sonar } from '../../almacen/Sonidos';
import { Telon } from './Telon';
import { t as tr } from '../../i18n';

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
  trama: require('../../../assets/maqueta/trama.webp'), // hilos cruzados de la tela sobre los cerros, en una sola imagen
};
// Lienzo del dibujo: 360 × 690 (viewBox 0 -230 360 690). Los hilos cuelgan desde arriba (y = 0 del lienzo).
// Stop motion: el movimiento avanza a saltitos, como títeres filmados cuadro a cuadro. A 12 cuadros por segundo
// Lucas lo sintió "con lag" (17 dic), así que va a 24: se nota hecho a mano pero fluido. Los pasos siguen una curva suave: cortos al empezar y terminar cada vaivén.
// La curva se calcula una vez y el driver nativo la reproduce: no se traba.
const CPS = 24;
const cuadros = (ms: number, curva: (t: number) => number = (x) => x) => {
  const n = Math.max(1, Math.round((ms / 1000) * CPS));
  return (t: number) => curva(Math.min(1, Math.floor(t * n) / n));
};
const LW = 360;
const HILO = '#5A4636';
// Recortes en unidades del lienzo (de las capas a 4x). El sol termina arriba en y = 294,5; el hilo cae en x = 262.
const SOL = { x: 230.75, y: 294.5, w: 62.5, h: 58.75, hiloX: 261.4, arriba: 296 };
// El chucao, 1,7 veces más grande que en el dibujo y al centro, delante del cerro.
// h es el alto de la imagen; debajo cuelgan las patitas (pata) y los pies quedan sobre el cerro (y = 592).
const CHU_IMG_H = 69.5 * 1.7;
const PATA = 15;
const CHU = { w: 72.75 * 1.7, h: CHU_IMG_H + PATA, img: CHU_IMG_H, x: 180 - (72.75 * 1.7) / 2, y: 592 - CHU_IMG_H - PATA };
const TINTA_PATA = '#372920'; // el mismo café del contorno del chucao de fieltro
const LH = 690;

/** esperar: la app de fondo todavía se está armando; la entrada muestra su primer cuadro quieto y no parte hasta que termine. */
/** appLista: las pantallas de fondo ya están armadas ("Toca para comenzar" espera esto). alArrancar: avisa cuando la animación parte. */
export function IntroMaqueta({ esperar = false, appLista = true, alArrancar, alTerminar }: { esperar?: boolean; appLista?: boolean; alArrancar?: () => void; alTerminar: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const menos = useMenosMovimiento();
  const s = Math.max(W / LW, H / LH); // como "cover": llena la pantalla y recorta lo que sobra
  const ancho = LW * s;
  const alto = LH * s;

  const noche = useRef(new Animated.Value(menos ? 0 : 0.78)).current;
  const estrellas = useRef(new Animated.Value(menos ? 0 : 1)).current;
  const sol = useRef(new Animated.Value(menos ? 0 : 150)).current;
  const mece = useRef(new Animated.Value(0)).current;
  const mece2 = useRef(new Animated.Value(0)).current; // otro ritmo: sol y chucao se balancean desfasados de las nubes
  const entra = useRef(new Animated.Value(menos ? 0 : -700)).current;
  const salto = useRef(new Animated.Value(0)).current;
  const marca = useRef(new Animated.Value(menos ? 1 : 0)).current;
  // Balanceo del cartel justo después de caer (grados): se mece y se calma.
  const cartelGiro = useRef(new Animated.Value(0)).current;
  const tap = useRef(new Animated.Value(menos ? 1 : 0)).current;
  const latido = useRef(new Animated.Value(0)).current;
  const todo = useRef(new Animated.Value(1)).current;
  const [listo, setListo] = useState(menos);
  const [cargado, setCargado] = useState(false);
  const [dibujado, setDibujado] = useState(false);
  // Parte recién cuando el primer cuadro ya está en pantalla Y la app de fondo terminó de armarse: así el trabajo
  // pesado de armar Explorar pasa escondido detrás del primer cuadro quieto (parece la carga), no en medio de la animación
  // ni al final, antes de "Toca para comenzar" (Lucas, 17 dic: "uno o dos segundos al final que se pega").
  const arranca = dibujado && !esperar;
  useEffect(() => { if (arranca) alArrancar?.(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arranca]);
  useEffect(() => { precargar('chucao'); }, []);
  const saliendo = useRef(false);
  // La entrada se ve entera cada vez (Lucas, 17 dic: el atajo de la segunda vez la cortaba a la mitad).
  // Un toque la salta en cualquier momento una vez que las listas cargaron.

  // Mientras corre la entrada, la app prepara por detrás lo que Explorar necesita (Lucas, 17 dic: "que cargue otras
  // cosas mientras"): listas del sur, hoja del mes, aves de cada región y el muro de muestra. Va en trozos chicos,
  // con pausas, para no trabar la animación; si algo falla, se calcula al llegar.
  useEffect(() => {
    if (!arranca) return;
    const mes = mesActual();
    const pasos: (() => void)[] = [
      () => { lugaresDelSur(); especiesDelSur(); },
      () => { hojaDelMes(mes, () => avesParaVerAhora(mes, 20).filter((e) => e.foto && !e.sensible)); },
      () => { PILOTO.forEach((r) => lugaresDeRegion(r)); },
      () => { muroDeMuestra(); },
    ];
    let i = 0;
    let tarea: ReturnType<typeof setTimeout>;
    const siguiente = () => {
      try { pasos[i]?.(); } catch { /* se calcula después */ }
      i += 1;
      if (i < pasos.length) tarea = setTimeout(siguiente, 250);
      else setCargado(true);
    };
    tarea = setTimeout(siguiente, 2600); // después del telón y de que Explorar se armó por partes
    return () => clearTimeout(tarea);
  }, [arranca]);


  useEffect(() => {
    if (!arranca || menos) return;
    const nativo = { useNativeDriver: true };
    const principal = Animated.parallel([
      // Todo parte de inmediato: en la revisión cuadro a cuadro, el primer segundo se veía congelado
      // (el sol subía escondido detrás del cerro y la noche tardaba en aclarar).
      // La luz (noche que aclara, estrellas que se apagan) cambia continua, sin saltitos: a saltos se veía como lag
      // (Lucas, 17 dic). El stop motion queda solo para lo que se mueve: sol, nubes y chucao.
      Animated.timing(noche, { toValue: 0, duration: 3600, delay: 0, easing: Easing.inOut(Easing.quad), ...nativo }),
      Animated.timing(estrellas, { toValue: 0, duration: 2600, delay: 200, easing: Easing.inOut(Easing.quad), ...nativo }),
      Animated.timing(sol, { toValue: 0, duration: 3200, delay: 0, easing: cuadros(3200, Easing.bezier(0.3, 0.7, 0.3, 1)), ...nativo }),
      Animated.timing(entra, { toValue: 0, duration: 1600, delay: 1900, easing: cuadros(1600, Easing.bezier(0.25, 1.25, 0.5, 1)), ...nativo }),
      // El cartel cae colgado de sus hilos desde arriba de la pantalla y rebota al llegar (sin fundido: ya está montado).
      Animated.sequence([
        Animated.timing(marca, { toValue: 1, duration: 1100, delay: 2800, easing: Easing.bounce, ...nativo }),
        Animated.timing(cartelGiro, { toValue: 2.5, duration: 260, easing: Easing.out(Easing.quad), ...nativo }),
        Animated.timing(cartelGiro, { toValue: -1.8, duration: 420, easing: Easing.inOut(Easing.sin), ...nativo }),
        Animated.timing(cartelGiro, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.sin), ...nativo }),
        Animated.timing(cartelGiro, { toValue: 0, duration: 400, easing: Easing.inOut(Easing.sin), ...nativo }),
      ]),
      Animated.timing(tap, { toValue: 1, duration: 600, delay: 3900, ...nativo }),
    ]);
    const meceLoop = Animated.loop(Animated.sequence([
      Animated.timing(mece, { toValue: 1, duration: 4500, easing: cuadros(4500, Easing.inOut(Easing.sin)), ...nativo }),
      Animated.timing(mece, { toValue: 0, duration: 4500, easing: cuadros(4500, Easing.inOut(Easing.sin)), ...nativo }),
    ]));
    const saltoLoop = Animated.loop(Animated.sequence([
      Animated.delay(2100),
      Animated.timing(salto, { toValue: -26, duration: 330, easing: cuadros(330, Easing.out(Easing.quad)), ...nativo }),
      Animated.timing(salto, { toValue: 0, duration: 330, easing: cuadros(330, Easing.in(Easing.quad)), ...nativo }),
      Animated.timing(salto, { toValue: -8, duration: 170, easing: cuadros(170, Easing.out(Easing.quad)), ...nativo }),
      Animated.timing(salto, { toValue: 0, duration: 250, easing: cuadros(250, Easing.in(Easing.quad)), ...nativo }),
    ]));
    const mece2Loop = Animated.loop(Animated.sequence([
      Animated.timing(mece2, { toValue: 1, duration: 3300, easing: cuadros(3300, Easing.inOut(Easing.sin)), ...nativo }),
      Animated.timing(mece2, { toValue: -1, duration: 3300, easing: cuadros(3300, Easing.inOut(Easing.sin)), ...nativo }),
    ]));
    principal.start(() => setListo(true));
    meceLoop.start();
    mece2Loop.start();
    const t = setTimeout(() => saltoLoop.start(), 3500);
    // El canto del chucao parte apenas se abre el telón (Lucas, 18 dic: "el sonido es la previa de que el pájaro sale"):
    // suena mientras amanece y el títere baja justo cuando termina. Respeta "Sonidos de pajarito" de Configuración.
    const t2 = setTimeout(() => sonar('chucao'), 1000);
    return () => { principal.stop(); meceLoop.stop(); mece2Loop.stop(); saltoLoop.stop(); clearTimeout(t); clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arranca, menos]);

  const puede = listo && cargado && appLista;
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
  // Cada pieza colgada proyecta su sombra sobre el telón del fondo (copia oscura, corrida hacia abajo a la derecha).
  const SOMBRA = { tintColor: '#1E140C', opacity: 0.22 };
  const nube = (fuente: number, x: number, fase: 1 | -1, amp = 3) => {
    const giro = { rotate: mece.interpolate({ inputRange: [0, 1], outputRange: [`${-amp * fase}deg`, `${amp * fase}deg`] }) };
    return (
      <>
        <Animated.Image source={fuente} renderToHardwareTextureAndroid style={[capa, SOMBRA, { transformOrigin: `${x * s}px 0px`, transform: [{ translateX: 5 * s }, { translateY: 7 * s }, giro] }]} />
        <Animated.Image source={fuente} renderToHardwareTextureAndroid style={[capa, { transformOrigin: `${x * s}px 0px`, transform: [giro] }]} />
      </>
    );
  };
  const giroSol = mece2.interpolate({ inputRange: [-1, 1], outputRange: ['-1.6deg', '1.6deg'] });
  const giroChu = mece2.interpolate({ inputRange: [-1, 1], outputRange: ['2.2deg', '-2.2deg'] });
  const R = 260 * s; // radio de la luz de foco

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: todo, backgroundColor: '#2A2440', zIndex: 100, elevation: 100 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={salir} accessibilityRole="button"
        accessibilityLabel={tr(puede ? 'Toca para comenzar' : 'Cargando Avistar')} accessibilityState={{ disabled: !puede }}>
        <View style={{ position: 'absolute', left: (W - ancho) / 2, top: (H - alto) / 2, width: ancho, height: alto }}
          onLayout={() => requestAnimationFrame(() => requestAnimationFrame(() => setDibujado(true)))}>
          <Image source={CAPAS.fondo} style={capa} />
          {/* El sol cuelga de su hilo y se mece un poco; el hilo se enrolla en un carrete arriba mientras el sol sube. */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto, transformOrigin: `${SOL.hiloX * s}px 0px`, transform: [{ rotate: giroSol }] }}>
            <Animated.Image source={CAPAS.sol} style={{ position: 'absolute', left: (SOL.x + 5) * s, top: (SOL.y + 8) * s, width: SOL.w * s, height: SOL.h * s, ...SOMBRA,
              transform: [{ translateY: Animated.multiply(sol, s) }] }} />
            <Animated.View style={{ position: 'absolute', left: SOL.hiloX * s, top: 0, width: Math.max(1, 1.2 * s), height: (SOL.arriba + 150) * s, backgroundColor: HILO,
              transformOrigin: 'top', transform: [{ scaleY: sol.interpolate({ inputRange: [0, 150], outputRange: [SOL.arriba / (SOL.arriba + 150), 1] }) }] }} />
            <Animated.Image source={CAPAS.sol} style={{ position: 'absolute', left: SOL.x * s, top: SOL.y * s, width: SOL.w * s, height: SOL.h * s,
              transform: [{ translateY: Animated.multiply(sol, s) }] }} />
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: (SOL.hiloX - 7) * s, top: 2 * s, width: 15 * s, height: 15 * s, borderRadius: 8 * s,
            backgroundColor: '#8A6A4C', borderWidth: Math.max(1, 1.4 * s), borderColor: HILO,
            transform: [{ rotate: sol.interpolate({ inputRange: [0, 150], outputRange: ['1080deg', '0deg'] }) }] }}>
            <View style={{ position: 'absolute', left: '45%', top: 0, bottom: 0, width: Math.max(1, 1.4 * s), backgroundColor: HILO }} />
          </Animated.View>
          {nube(CAPAS.nube0, 70, 1, 2.5)}
          {nube(CAPAS.nube1, 100, -1)}
          {nube(CAPAS.nube2, 300, 1)}
          {/* Cerros y trama quietos en una sola textura de la GPU: no se vuelven a dibujar mientras lo demás se mueve. */}
          <View pointerEvents="none" style={capa} renderToHardwareTextureAndroid>
            <Image source={CAPAS.medio} style={capa} />
            <Image source={CAPAS.frente} style={capa} />
            <Image source={CAPAS.trama} style={capa} />
          </View>
          {/* Sombra del chucao sobre el cerro: lo sigue al bajar y se achica cuando salta. */}
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (CHU.x + 8) * s, top: (CHU.y + CHU.h - 6) * s, width: CHU.w * s, height: 12 * s,
            borderRadius: 60 * s, backgroundColor: '#1E140C',
            opacity: Animated.multiply(entra.interpolate({ inputRange: [-700, -60, 0], outputRange: [0, 0, 0.28], extrapolate: 'clamp' }),
              salto.interpolate({ inputRange: [-26, 0], outputRange: [0.45, 1] })),
            transform: [{ scaleX: salto.interpolate({ inputRange: [-26, 0], outputRange: [0.7, 1] }) }] }} />
          {/* El chucao: títere grande adelante, baja colgado de dos hilos y después salta. */}
          {/* Sin textura de GPU aquí: en Android recortaba todo lo que sale del cuadro del chucao, o sea, sus hilos
              (en el teléfono de Lucas se veían dos hilitos cortos sobre la cabeza). overflow visible por si acaso. */}
          <Animated.View style={{ position: 'absolute', left: CHU.x * s, top: CHU.y * s, width: CHU.w * s, height: CHU.h * s, overflow: 'visible',
            transformOrigin: `${CHU.w * s / 2}px ${-300 * s}px`,
            transform: [{ translateY: Animated.multiply(Animated.add(entra, salto), s) },
              { rotate: entra.interpolate({ inputRange: [-700, 0], outputRange: ['8deg', '0deg'] }) }, { rotate: giroChu }] }}>
            {[0.36, 0.72].map((fx) => (
              <View key={fx} style={{ position: 'absolute', left: fx * CHU.w * s, bottom: ((1 - 0.3) * CHU.img + PATA) * s, width: Math.max(1, 1.2 * s), height: 1600 * s, backgroundColor: HILO }} />
            ))}
            {/* Patitas de lana: salen de atrás de la guata y los dedos miran hacia donde mira el chucao. */}
            {[0.55, 0.69].map((fx) => (
              <View key={`p${fx}`} pointerEvents="none" style={{ position: 'absolute', left: (fx * CHU.w - 1.8) * s, top: (CHU.img - 8) * s }}>
                <View style={{ width: 3.6 * s, height: (PATA + 8) * s, borderRadius: 1.8 * s, backgroundColor: TINTA_PATA }} />
                <View style={{ position: 'absolute', left: -2.5 * s, top: (PATA + 8 - 3.4) * s, width: 10.5 * s, height: 3.4 * s, borderRadius: 1.7 * s, backgroundColor: TINTA_PATA }} />
              </View>
            ))}
            <Image source={CAPAS.chucao} style={{ position: 'absolute', left: 0, top: 0, width: CHU.w * s, height: CHU.img * s }} />
          </Animated.View>
          {/* Luz de foco cálida sobre el escenario y bordes en penumbra, como un teatro de títeres. */}
          <View pointerEvents="none" style={{ position: 'absolute', left: ancho / 2 - R, top: (CHU.y + CHU.h / 2) * s - R, width: 2 * R, height: 2 * R, borderRadius: R,
            backgroundColor: '#FFC977', opacity: 0.1 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: -60 * s, top: -60 * s, width: ancho + 120 * s, height: alto + 120 * s,
            borderRadius: 140 * s, borderWidth: 90 * s, borderColor: '#1E140C', opacity: 0.16 }} />
          <Animated.View pointerEvents="none" style={[capa, { backgroundColor: '#1B2240', opacity: noche }]} />
          <Animated.Image source={CAPAS.estrellas} style={[capa, { opacity: estrellas }]} />
        </View>
        <Telon ancho={W} alto={H} quieto={menos} abrir={arranca} />
        {/* El cartel de madera baja colgado de sus hilos y se mece un poquito, como el chucao. */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: H * 0.135, left: 0, right: 0, alignItems: 'center',
          transform: [{ translateY: marca.interpolate({ inputRange: [0, 1], outputRange: [-H * 0.4, 0] }) },
            { rotate: cartelGiro.interpolate({ inputRange: [-3, 3], outputRange: ['-3deg', '3deg'] }) }, { rotate: giroSol }] }}>
          <CartelMadera hilo={HILO} alturaHilo={H} />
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
