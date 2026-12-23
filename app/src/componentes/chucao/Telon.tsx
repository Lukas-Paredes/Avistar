// Telón de teatro de títeres que se abre al empezar la entrada (idea de Lucas, 17 dic). Dos paños de tela roja
// con pliegues, una cenefa arriba y un cordón dorado. Se abre en 1 s, suave, con el driver nativo.
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

const TELA = '#8E2B2B';
const PLIEGUE = '#6E1F1F';
const BRILLO = '#A63A36';
const DORADO = '#D9A441';

/** abrir: recién cuando la entrada parte de verdad (no mientras la app se arma detrás). */
export function Telon({ ancho, alto, quieto = false, abrir = true }: { ancho: number; alto: number; quieto?: boolean; abrir?: boolean }) {
  const abre = useRef(new Animated.Value(quieto ? 1 : 0)).current;
  useEffect(() => {
    if (quieto || !abrir) return;
    // Lucas (18 dic): chucao de la carga ~1 s, después el telón en "un segundo, un segundo y medio".
    const t = setTimeout(() => {
      Animated.timing(abre, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
    }, 0);
    return () => clearTimeout(t);
  }, [abre, quieto, abrir]);
  const mitad = ancho / 2 + 6;
  const pliegues = Math.max(4, Math.round(mitad / 26));
  // Al abrirse, cada paño se recoge hacia su lado (se angosta, los pliegues se juntan) y queda una franja
  // delgada en el borde, como en un teatro de verdad. Revisado cuadro a cuadro el 17 dic.
  const FRANJA = 10;
  const RECOGIDO = 0.3;
  const pano = (lado: 'izq' | 'der') => {
    const signo = lado === 'izq' ? -1 : 1;
    return (
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: mitad, [lado === 'izq' ? 'left' : 'right']: -6,
        backgroundColor: TELA, overflow: 'hidden', transformOrigin: lado === 'izq' ? 'left' : 'right',
        transform: [
          { translateX: abre.interpolate({ inputRange: [0, 1], outputRange: [0, signo * (mitad * RECOGIDO - FRANJA - 6)] }) },
          { scaleX: abre.interpolate({ inputRange: [0, 1], outputRange: [1, RECOGIDO] }) },
        ] }}>
        {Array.from({ length: pliegues }, (_, i) => (
          <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: (i + 0.5) * (mitad / pliegues) - 5, width: 10, backgroundColor: PLIEGUE, opacity: 0.55 }} />
        ))}
        {Array.from({ length: pliegues }, (_, i) => (
          <View key={`b${i}`} style={{ position: 'absolute', top: 0, bottom: 0, left: (i + 0.5) * (mitad / pliegues) + 7, width: 4, backgroundColor: BRILLO, opacity: 0.5 }} />
        ))}
        {/* Cordón dorado que recoge la tela */}
        <View style={{ position: 'absolute', top: alto * 0.55, left: lado === 'izq' ? undefined : 10, right: lado === 'izq' ? 10 : undefined, width: mitad * 0.35, height: 6, borderRadius: 3, backgroundColor: DORADO, opacity: 0.9 }} />
      </Animated.View>
    );
  };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto, overflow: 'hidden' }}>
      {pano('izq')}
      {pano('der')}
      {/* Cenefa de arriba: queda siempre, como marco del teatrito, y sube un poco al abrir */}
      <Animated.View style={{ position: 'absolute', left: -8, right: -8, top: -8, height: 54, backgroundColor: TELA, borderBottomWidth: 4, borderColor: DORADO,
        borderBottomLeftRadius: 26, borderBottomRightRadius: 26,
        transform: [{ translateY: abre.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>
        {Array.from({ length: 9 }, (_, i) => (
          <View key={i} style={{ position: 'absolute', bottom: 0, left: `${(i + 0.5) * 11}%`, width: 14, height: 14, borderRadius: 7, backgroundColor: DORADO, marginLeft: -7, marginBottom: -7 }} />
        ))}
      </Animated.View>
    </View>
  );
}
