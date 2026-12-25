// Estados vacíos con el chucao: "buscando" (álbum o lista sin nada todavía) y "durmiendo" (sin señal).
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { color } from '../../tema';
import { Text } from '../Texto';
import { Chucao } from './Chucao';
import { t as tr } from '../../i18n';

function Zeta({ retraso, tamano, left, top }: { retraso: number; tamano: number; left: number; top: number }) {
  const menos = useMenosMovimiento();
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (menos) return;
    const a = Animated.loop(Animated.sequence([Animated.delay(retraso),
      Animated.timing(v, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.3, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [menos, retraso, v]);
  return (
    <Animated.Text style={{ position: 'absolute', left, top, fontSize: tamano, fontWeight: '800', color: '#F2D044', opacity: v,
      transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, -8] }) }] }}>z</Animated.Text>
  );
}

export function EstadoVacio({ tipo, titulo, texto, chico }: { tipo: 'buscando' | 'durmiendo'; titulo: string; texto?: string; chico?: boolean }) {
  const k = chico ? 0.7 : 1;
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 * k }} accessible accessibilityLabel={tr(`${titulo}. ${texto ?? ''}`)}>
      {tipo === 'buscando' ? (
        <View style={{ width: 230 * k, height: 180 * k }}>
          <View style={{ position: 'absolute', left: 24 * k, top: 4 * k, width: 100 * k, height: 132 * k, borderRadius: 14, borderWidth: 2.5, borderStyle: 'dashed', borderColor: color.riel }} />
          <View style={{ position: 'absolute', left: 112 * k, top: 26 * k, width: 100 * k, height: 132 * k, borderRadius: 14, borderWidth: 2.5, borderStyle: 'dashed', borderColor: color.borde }} />
          <Chucao tamano={128 * k} traje="plumaje" pose="alerta" animacion="buscar" style={{ position: 'absolute', left: 50 * k, top: 56 * k }} />
        </View>
      ) : (
        <View style={{ width: 250 * k, height: 220 * k, borderTopLeftRadius: 125 * k, borderTopRightRadius: 125 * k, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, backgroundColor: '#1E2B57', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: 50 * k, top: 34 * k, width: 36 * k, height: 36 * k, borderRadius: 99, backgroundColor: '#F4F1EA' }} />
          <View style={{ position: 'absolute', right: 41 * k, top: 28 * k, width: 36 * k, height: 36 * k, borderRadius: 99, backgroundColor: '#1E2B57' }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 50 * k, backgroundColor: '#3A3550' }} />
          <Chucao tamano={136 * k} traje="noche" pose="durmiendo" borde="#1E2B57" animacion="respirar" style={{ position: 'absolute', left: 52 * k, bottom: 30 * k }} />
          <Zeta retraso={0} tamano={24 * k} left={170 * k} top={64 * k} />
          <Zeta retraso={700} tamano={16 * k} left={192 * k} top={40 * k} />
        </View>
      )}
      <Text style={{ fontSize: 22 * (chico ? 0.85 : 1), fontWeight: '800', color: color.texto, textAlign: 'center' }} accessibilityRole="header">{titulo}</Text>
      {texto && <Text style={{ fontSize: 16, lineHeight: 22, color: color.textoSuave, textAlign: 'center', maxWidth: 320 }}>{texto}</Text>}
    </View>
  );
}
