// Telón de teatro de títeres que se abre al empezar la entrada (idea de Lucas, 17 dic). Dos paños de terciopelo rojo
// con pliegues redondos (degradado oscuro-claro-oscuro), basta con flecos dorados y una cenefa arriba.
// Auditoría 17 dic: antes los pliegues eran rayas planas ("pijama") y el cordón eran dos rayitas sueltas; ahora la tela
// se recoge hacia los lados como un telón de verdad (se angosta pegada al borde) y recién después sale de la pantalla.
// Todo con el driver nativo y la tela dibujada una vez (textura en Android) para no trabar teléfonos baratos.
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

const TELA = '#8E2B2B';
const PLIEGUE = '#6E1F1F';
const BRILLO = '#A63A36';
const DORADO = '#D9A441';

export function Telon({ ancho, alto, quieto = false }: { ancho: number; alto: number; quieto?: boolean }) {
  const abre = useRef(new Animated.Value(quieto ? 1 : 0)).current;
  useEffect(() => {
    if (quieto) return;
    const t = setTimeout(() => {
      Animated.timing(abre, { toValue: 1, duration: 1150, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
    }, 250);
    return () => clearTimeout(t);
  }, [abre, quieto]);
  const mitad = ancho / 2 + 6;
  const pliegues = Math.max(5, Math.round(mitad / 30));
  const anchoP = mitad / pliegues;
  const pano = (lado: 'izq' | 'der') => {
    const signo = lado === 'izq' ? -1 : 1;
    // 0 → 0,7: la tela se recoge hacia su borde (se angosta al 40 %); 0,7 → 1: el bulto recogido sale de la pantalla.
    const escala = abre.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.4, 0.4] });
    const mover = abre.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, signo * mitad * 0.3, signo * (mitad * 0.7 + 14)] });
    return (
      <Animated.View pointerEvents="none" renderToHardwareTextureAndroid
        style={{ position: 'absolute', top: 0, bottom: 0, width: mitad, [lado === 'izq' ? 'left' : 'right']: -6,
          transform: [{ translateX: mover }, { scaleX: escala }] }}>
        <Svg width={mitad} height={alto}>
          <Defs>
            <LinearGradient id={`pl${lado}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={PLIEGUE} />
              <Stop offset="0.45" stopColor={BRILLO} />
              <Stop offset="0.6" stopColor={TELA} />
              <Stop offset="1" stopColor={PLIEGUE} />
            </LinearGradient>
            <LinearGradient id={`som${lado}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000" stopOpacity="0.25" />
              <Stop offset="0.25" stopColor="#000" stopOpacity="0" />
              <Stop offset="0.85" stopColor="#000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000" stopOpacity="0.3" />
            </LinearGradient>
          </Defs>
          {Array.from({ length: pliegues }, (_, i) => (
            <Rect key={i} x={i * anchoP - 0.5} y={0} width={anchoP + 1} height={alto} fill={`url(#pl${lado})`} />
          ))}
          {/* Sombra arriba (bajo la cenefa) y abajo (el ruedo), para que se vea tela con peso */}
          <Rect x={0} y={0} width={mitad} height={alto} fill={`url(#som${lado})`} />
          {/* Basta dorada con flecos */}
          <Rect x={0} y={alto - 26} width={mitad} height={5} fill={DORADO} />
          {Array.from({ length: Math.ceil(mitad / 7) }, (_, i) => (
            <Rect key={`f${i}`} x={i * 7 + 2} y={alto - 21} width={2.4} height={12} rx={1.2} fill={DORADO} opacity={0.85} />
          ))}
        </Svg>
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
