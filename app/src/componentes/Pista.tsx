// Pista del chucao (cuerda invisible): una frase corta, una sola vez. Si la tocas se va; la próxima vez ya no sale.
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useMenosMovimiento } from '../almacen/MenosMovimiento';
import { marcarPista, pistasListas, pistaVista } from '../almacen/Pistas';
import { color } from '../tema';
import { Chucao } from './chucao/Chucao';
import { Text } from './Texto';
import { t as tr } from '../i18n';

export function Pista({ clave, texto }: { clave: string; texto: string }) {
  const [ver, setVer] = useState(false);
  const menos = useMenosMovimiento();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let vivo = true;
    pistasListas.then(() => {
      if (!vivo || pistaVista(clave)) return;
      setVer(true);
      marcarPista(clave);
      Animated.spring(a, { toValue: 1, friction: 6, useNativeDriver: true, delay: 500 }).start();
    });
    return () => { vivo = false; };
  }, [clave, a]);
  if (!ver) return null;
  return (
    <Pressable onPress={() => setVer(false)} accessibilityRole="button" accessibilityLabel={tr(`${texto}. Tocar para cerrar`)}>
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 6,
        opacity: menos ? 1 : a, transform: menos ? [] : [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <Chucao tamano={44} pose="alerta" parpadea={false} />
        <View style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 12, borderWidth: 1.5, borderColor: color.osc, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ fontSize: 14, color: color.texto }}>{texto}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}
