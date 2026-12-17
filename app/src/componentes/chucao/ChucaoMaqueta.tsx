// El chucao de fieltro de la entrada (maqueta), para usarlo fuera de ella: mismas patitas de lana y, si se pide,
// colgado de sus dos hilos como títere. Las medidas salen de IntroMaqueta (CHU, PATA) escaladas al ancho pedido.
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';

export const IMG_CHUCAO_MAQUETA = require('../../../assets/maqueta/chucao.webp');
const W0 = 72.75 * 1.7; // ancho del chucao en la entrada (unidades del lienzo)
const IMG0 = 69.5 * 1.7;
const PATA = 15;
const HILO = '#5A4636';
const TINTA_PATA = '#372920';

/** Alto total (imagen + patitas) para un ancho dado: sirve para que nunca quede cortado. */
export const altoChucaoMaqueta = (ancho: number) => ((IMG0 + PATA) * ancho) / W0;

export function ChucaoMaqueta({ ancho, hilos = false, espejo = false, style }: {
  ancho: number; hilos?: boolean; espejo?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const k = ancho / W0;
  const img = IMG0 * k;
  return (
    <View pointerEvents="none" style={[{ width: ancho, height: img + PATA * k, overflow: 'visible' }, espejo && { transform: [{ scaleX: -1 }] }, style]}>
      {hilos && [0.36, 0.72].map((fx) => (
        <View key={fx} style={{ position: 'absolute', left: fx * ancho, bottom: (0.7 * IMG0 + PATA) * k, width: Math.max(1, 1.2 * k), height: 1600 * k, backgroundColor: HILO }} />
      ))}
      {[0.55, 0.69].map((fx) => (
        <View key={`p${fx}`} style={{ position: 'absolute', left: fx * ancho - 1.8 * k, top: img - 8 * k }}>
          <View style={{ width: 3.6 * k, height: (PATA + 8) * k, borderRadius: 1.8 * k, backgroundColor: TINTA_PATA }} />
          <View style={{ position: 'absolute', left: -2.5 * k, top: (PATA + 8 - 3.4) * k, width: 10.5 * k, height: 3.4 * k, borderRadius: 1.7 * k, backgroundColor: TINTA_PATA }} />
        </View>
      ))}
      <Image source={IMG_CHUCAO_MAQUETA} style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: img }} />
    </View>
  );
}
