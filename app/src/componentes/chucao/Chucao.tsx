// El chucao de Avistar, armado por piezas (formas.json sale de herramientas/formas_chucao.py).
// - traje "natural": el chucao de verdad (ícono, splash, láminas).
// - traje "plumaje": se viste con el plumaje elegido en Ajustes (compañero dentro de la app).
// - tinta: un solo color (encabezado, sello de compartir).
// Poses: parado, alerta, celebra, durmiendo. Animaciones suaves y opcionales; nada se mueve con "Reducir movimiento".
import { useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, Image, View, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { temaActual } from '../../tema';
import { Text } from '../Texto';
import { t as tr } from '../../i18n';
import formas from './formas.json';
import { IMAGENES_CHUCAO } from './imagenes';

const C = formas.chucao;
export type Pose = keyof typeof C.poses;
export type Traje = keyof typeof C.trajes;
export type Animacion = 'salto' | 'buscar' | 'respirar' | 'llegar' | null;

/** Lucas, 17 dic: la mascota es UNA sola, el chucao del ícono y de la entrada, en todas partes.
 *  Antes se vestía con los colores del plumaje elegido y parecía otro pájaro: ya no. Solo de noche usa su traje oscuro. */
export function trajeDelPlumaje(): Traje {
  return (temaActual.id === 'noche' && 'noche' in C.trajes ? 'noche' : 'natural') as Traje;
}

/** true si el color (#RRGGBB) es oscuro: luminancia relativa baja. */
function esOscuro(c: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return l < 0.35;
}

export function Chucao({
  tamano = 120, traje = 'natural', tinta, pose = 'parado', borde, animacion = null, mirar = 'derecha', parpadea = true, style, etiqueta, patas = true,
}: {
  tamano?: number;
  /** natural, plumaje (el elegido en Ajustes) o un traje fijo. */
  traje?: 'plumaje' | Traje;
  /** Un solo color: silueta. */
  tinta?: string;
  pose?: Pose;
  /** Color de lo que hay detrás (separa las plumas de la cola). */
  borde?: string;
  animacion?: Animacion;
  mirar?: 'derecha' | 'izquierda';
  parpadea?: boolean;
  style?: ViewStyle;
  /** Texto para lector de pantalla; sin etiqueta el dibujo es decorativo. */
  etiqueta?: string;
  /** Patitas (siempre, también en el ícono y la pantalla de carga; se pueden quitar solo si el dibujo va recortado). */
  patas?: boolean;
}) {
  const id = `ch${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const menos = useMenosMovimiento();
  const [ojoCerrado, setOjoCerrado] = useState(false);
  const v = useRef(new Animated.Value(0)).current;
  const p = C.poses[pose];
  const col = tinta ? null : C.trajes[traje === 'plumaje' ? trajeDelPlumaje() : traje];
  const fondo = borde ?? temaActual.fondo;
  // Sobre fondo oscuro (azul de la marca, Noche de cóndor) las patitas van en café claro; si no, desaparecen.
  const pata = tinta ?? (esOscuro(fondo) ? '#C8B89C' : '#3B3631');

  // Parpadeo cada tanto (no al dormir ni con menos movimiento).
  useEffect(() => {
    if (!parpadea || menos || p.ojo === 'cerrado' || tinta) return;
    let t2: ReturnType<typeof setTimeout>;
    const t = setInterval(() => { setOjoCerrado(true); t2 = setTimeout(() => setOjoCerrado(false), 140); }, 3600);
    return () => { clearInterval(t); clearTimeout(t2); };
  }, [parpadea, menos, p.ojo, tinta]);

  useEffect(() => {
    v.setValue(0);
    if (menos || !animacion) return;
    const bucle = (a: Animated.CompositeAnimation) => Animated.loop(a);
    const anim = animacion === 'llegar'
      ? Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.bounce, useNativeDriver: true })
      : animacion === 'salto'
        ? bucle(Animated.sequence([Animated.delay(1600), Animated.timing(v, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 240, easing: Easing.bounce, useNativeDriver: true })]))
        : animacion === 'buscar'
          ? bucle(Animated.sequence([Animated.delay(1400), Animated.timing(v, { toValue: 1, duration: 160, useNativeDriver: true }),
            Animated.delay(1400), Animated.timing(v, { toValue: 0, duration: 160, useNativeDriver: true })]))
          : bucle(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(v, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    anim.start();
    return () => anim.stop();
  }, [animacion, menos, v]);

  const giro = mirar === 'izquierda' ? -1 : 1;
  const transform = animacion === 'llegar'
    ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-tamano * 1.4, 0] }) }]
    : animacion === 'salto'
      ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -tamano * 0.12] }) }]
      : animacion === 'buscar'
        ? [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [giro, -giro] }) }]
        : animacion === 'respirar'
          ? [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, tamano * 0.02] }) }]
          : [{ scaleX: giro }];
  const cerrado = p.ojo === 'cerrado' || ojoCerrado;
  const t = (k: keyof typeof C.trajes.natural) => tinta ?? col![k];
  const e = C.ojo;

  const caja = [{ width: tamano, height: tamano, transform: animacion === 'buscar' || !animacion ? transform : [...transform, { scaleX: giro }] }, style];
  const acc = { accessible: !!etiqueta, accessibilityLabel: etiqueta ? tr(etiqueta) : undefined, importantForAccessibility: (etiqueta ? 'yes' : 'no-hide-descendants') as 'yes' | 'no-hide-descendants' };

  if (!tinta) {
    // Con colores va como imagen (scripts/dibujar-chucao.js): en Android el dibujo vectorial salía como un huevo gris.
    // Dos imágenes (ojo abierto y cerrado) siempre montadas, para que el parpadeo no cargue nada.
    const trajeReal = traje === 'plumaje' ? trajeDelPlumaje() : traje;
    const base = `${trajeReal === 'chucao' ? 'natural' : trajeReal}-${pose}`;
    const abierto = IMAGENES_CHUCAO[`${base}-abierto`];
    const cerradoImg = IMAGENES_CHUCAO[`${base}-cerrado`] ?? abierto;
    const img = { position: 'absolute' as const, left: 0, top: 0, width: tamano, height: tamano };
    return (
      <Animated.View style={caja} {...acc}>
        {patas && <Image source={IMAGENES_CHUCAO[esOscuro(fondo) ? 'patas-oscuro' : 'patas-claro']} style={img} fadeDuration={0} />}
        <Image source={cerrado ? cerradoImg : abierto} style={img} fadeDuration={0} />
      </Animated.View>
    );
  }

  return (
    <Animated.View style={caja} {...acc}>
      <Svg width={tamano} height={tamano} viewBox="0 0 100 100">
        <Defs><ClipPath id={id}><Path d={C.cuerpo} /></ClipPath></Defs>
        <G transform="translate(5 5) scale(0.9)">
          <Path d={C.colaAtras.d} transform={`translate(${C.colaAtras.x} ${C.colaAtras.y}) rotate(${p.colaAtras})`} fill={t('colaAtras')} stroke={fondo} strokeWidth={1.6} />
          <Path d={C.colaFrente.d} transform={`translate(${C.colaFrente.x} ${C.colaFrente.y}) rotate(${p.colaFrente})`} fill={t('cuerpo')} stroke={fondo} strokeWidth={1.6} />
          {patas && (
            <G stroke={pata} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none">
              <Path d="M55 79 L53 93 M53 93 L47 94 M53 93 L59 94" />
              <Path d="M65 79 L66 93 M66 93 L60 94 M66 93 L72 94" />
            </G>
          )}
          <Path d={C.cuerpo} fill={t('cuerpo')} />
          {!tinta && (
            <G clipPath={`url(#${id})`}>
              <Path d={C.flancos} fill={t('flancos')} />
              <Ellipse cx={C.mejilla.cx} cy={C.mejilla.cy} rx={C.mejilla.rx} ry={C.mejilla.ry} fill={t('mejilla')} />
              <Path d={C.pecho} fill={t('pecho')} />
              {C.zigzag.map((d) => <Path key={d} d={d} stroke={t('zigzag')} strokeWidth={1.7} fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
              {/* Ala plegada: un tono más oscuro que el cuerpo, con dos plumas marcadas */}
              <Path d="M51 44 C61 43 67 53 65 63 C63 72 53 75 44 71 C39 67 41 52 51 44 Z" fill="rgba(35,22,12,0.30)" />
              <Path d="M45 63 C51 66 57 66 62 62 M44 56 C50 59 56 59 62 55" stroke="rgba(255,255,255,0.22)" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            </G>
          )}
          {!tinta && <Path d={C.ceja} stroke={t('ceja')} strokeWidth={3.2} fill="none" strokeLinecap="round" />}
          <Path d={C.pico} fill={t('pico')} />
          {cerrado
            ? <Path d={C.ojoCerrado} stroke={tinta ? fondo : t('pupila')} strokeWidth={2.2} fill="none" strokeLinecap="round" />
            : tinta
              ? <Circle cx={70.5} cy={38} r={4} fill={fondo} />
              : <>
                <Circle cx={e.cx} cy={e.cy} r={e.r} fill={t('ojo')} />
                <Circle cx={e.pupila.cx} cy={e.pupila.cy} r={e.pupila.r} fill={t('pupila')} />
                <Circle cx={e.brillo.cx} cy={e.brillo.cy} r={e.brillo.r} fill={t('ojo')} />
              </>}
        </G>
      </Svg>
    </Animated.View>
  );
}

/** Marca escrita en un color: chucao silueta + "avistar". Para encabezados y el sello de compartir. */
export function MarcaTinta({ alto = 28, tinta = '#FFFFFF', fondo }: { alto?: number; tinta?: string; fondo: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessible accessibilityLabel={tr('Avistar')}>
      <Chucao tamano={alto * 1.35} tinta={tinta} borde={fondo} />
      <Text style={{ fontWeight: '800', fontSize: alto * 0.8, color: tinta }}>Avistar</Text>
    </View>
  );
}
