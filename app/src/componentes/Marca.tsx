// Marca de Avistar: la pluma con las 7 franjas de la paleta en uso y "Tu plumaje" (avance en 7 barras).
import { Imagen as Image } from './Imagen';
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useMenosMovimiento } from '../almacen/MenosMovimiento';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { COLECCIONES } from '../datos/explorar';
import { color, plumajeSobreOsc, temaActual } from '../tema';
import { Text } from './Texto';
import { t as tr } from '../i18n';

const PLUMA = 'M20 2 C34 12 34 36 22 52 L20 58 L18 52 C6 36 6 12 20 2 Z';
let n = 0;

/** Ícono de pluma: 7 franjas de color y el raquis (línea central). */
export function Pluma({ alto = 30, colores, raquis }: { alto?: number; colores?: string[]; raquis?: string }) {
  const id = `pl${++n}`;
  const c = colores ?? temaActual.plumaje;
  return (
    <Svg width={(alto * 40) / 60} height={alto} viewBox="0 0 40 60">
      <Defs><ClipPath id={id}><Path d={PLUMA} /></ClipPath></Defs>
      <G clipPath={`url(#${id})`}>
        {c.map((k, i) => <Rect key={i} x={0} y={4 + i * 7.43} width={40} height={8} fill={k} />)}
      </G>
      <Path d="M20 6 L20 58" stroke={raquis ?? temaActual.fondo} strokeWidth={1.6} />
    </Svg>
  );
}

/**
 * Logo: el chucao de Avistar dibujado por nosotros en SVG (herramientas/formas_chucao.py), con patitas.
 * assets/logo.png = chucao en color, fondo transparente. El ícono de la app está aparte, en app.json (assets/icon.png y android-icon-*.png).
 * Regla de marca: siempre "Avistar" con A mayúscula, en la letra de títulos (Dosis, "Ruteado"); el cartel de la entrada va en mayúsculas.
 */
const LOGO_IMAGEN: number | null = require('../../assets/logo.png');
/** Silueta blanca del chucao, para ir sobre fondos oscuros (marco de compartir). */
export const LOGO_BLANCO: number = require('../../assets/logo_blanco.png');

/** Marca escrita: logo (o pluma mientras no haya logo) + "avistar". */
export function Logo({ alto = 22, claro }: { alto?: number; claro?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {LOGO_IMAGEN ? <Image source={claro ? LOGO_BLANCO : LOGO_IMAGEN} style={{ width: alto * 1.4, height: alto * 1.4 }} contentFit="contain" accessibilityLabel={tr('Chucao, logo de Avistar')} /> : <Pluma alto={alto} />}
      <Text style={{ fontWeight: '800', fontSize: alto * 0.75, color: claro ? '#FFFFFF' : color.texto }}>Avistar</Text>
    </View>
  );
}

/** Barra que crece desde cero al aparecer (y al sumar un ave). Sin animación si se pidió menos movimiento. */
export function BarraQueCrece({ pct, color: c, retraso = 0, alto }: { pct: number; color: string; retraso?: number; alto?: number }) {
  const menos = useMenosMovimiento();
  const v = useRef(new Animated.Value(menos ? pct : 0)).current;
  useEffect(() => {
    if (menos) { v.setValue(pct); return; }
    Animated.timing(v, { toValue: pct, duration: 700, delay: retraso, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, menos, retraso, v]);
  return <Animated.View style={{ width: v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: alto ?? 9, backgroundColor: c }} />;
}

/** "Tu plumaje": una barra por colección, cada una se llena con las aves vistas de su grupo. Va sobre la franja osc. */
export function Plumaje({ vistas }: { vistas: Set<string> }) {
  const colores = plumajeSobreOsc();
  const barras = COLECCIONES.slice(0, 7).map((c) => {
    const ids = c.ids();
    const v = [...ids].filter((id) => vistas.has(id)).length;
    return { id: c.id, titulo: c.titulo, v, total: ids.size };
  });
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={tr(`Tu plumaje: ${vistas.size} aves avistadas. ${barras.map((b) => `${b.titulo}: ${b.v} de ${b.total}`).join('. ')}`)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pluma alto={15} raquis={temaActual.osc} />
          <Text style={{ fontSize: 13, color: '#FFFFFF' }}>Tu plumaje</Text>
        </View>
        <Text style={{ fontSize: 13, color: '#FFFFFF' }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: '#FFFFFF' }}>{vistas.size}</Text> {vistas.size === 1 ? 'ave avistada' : 'aves avistadas'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {barras.map((b, i) => (
          <View key={b.id} style={{ flex: 1, height: 9, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
            <BarraQueCrece pct={b.total ? Math.max((b.v / b.total) * 100, b.v ? 8 : 0) : 0} color={colores[i]} retraso={i * 70} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Franja fina con los 7 colores (bajo la foto de la ficha y en la imagen para compartir). */
export function FranjaPlumaje({ alto = 6, redonda }: { alto?: number; redonda?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', height: alto, borderRadius: redonda ? 99 : 0, overflow: 'hidden' }}>
      {plumajeSobreOsc().map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}
    </View>
  );
}
