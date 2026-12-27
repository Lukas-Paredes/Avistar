// Medalla de un logro, como lámina de álbum: el ave al centro dentro de un anillo que se va llenando,
// y una cinta abajo. Gris hasta ganarla; a todo color (y con el color de su franja del plumaje) al completarla.
import { Imagen as Image } from './Imagen';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fuenteFoto } from '../datos';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';
import { Text } from './Texto';
import { claveFoto } from './claveFoto';

export function Medalla({ ave, pct, ganada, tinte, tam = 120, numero }: { ave?: Especie; pct: number; ganada: boolean; tinte: string; tam?: number; numero?: number }) {
  const borde = 9;
  const r = (tam - borde) / 2;
  const largo = 2 * Math.PI * r;
  const foto = ave ? fuenteFoto(ave) : undefined;
  const interior = tam - borde * 2 - 8;
  return (
    <View style={{ width: tam, height: tam + 22, alignItems: 'center' }}>
      {/* Cinta */}
      <Svg width={tam * 0.62} height={tam * 0.5} style={{ position: 'absolute', top: tam * 0.68 }}>
        <Path d={`M0 0 L${tam * 0.26} 0 L${tam * 0.26} ${tam * 0.46} L${tam * 0.13} ${tam * 0.36} L0 ${tam * 0.46} Z`} fill={ganada ? tinte : color.borde} />
        <Path d={`M${tam * 0.36} 0 L${tam * 0.62} 0 L${tam * 0.62} ${tam * 0.46} L${tam * 0.49} ${tam * 0.36} L${tam * 0.36} ${tam * 0.46} Z`} fill={ganada ? tinte : color.borde} opacity={0.8} />
      </Svg>
      {/* Anillo de avance */}
      <View style={{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: color.tarjeta, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={tam} height={tam} style={{ position: 'absolute' }}>
          <Circle cx={tam / 2} cy={tam / 2} r={r} stroke={color.borde} strokeWidth={borde} fill="none" />
          {pct > 0 && (
            <Circle cx={tam / 2} cy={tam / 2} r={r} stroke={ganada ? tinte : color.bosque} strokeWidth={borde} fill="none" strokeLinecap="round"
              strokeDasharray={`${(Math.min(100, pct) / 100) * largo} ${largo}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />
          )}
        </Svg>
        <View style={{ width: interior, height: interior, borderRadius: interior / 2, overflow: 'hidden', backgroundColor: color.borde }}>
          {foto && <Image source={foto} recyclingKey={claveFoto(foto)} style={{ width: '100%', height: '100%', opacity: ganada ? 1 : 0.35 }} contentFit="cover" />}
        </View>
        {ganada && (
          <View style={{ position: 'absolute', right: 2, bottom: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: tinte, borderWidth: 3, borderColor: color.tarjeta,
            alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>✓</Text>
          </View>
        )}
        {numero != null && !ganada && (
          <View style={{ position: 'absolute', top: 2, left: 2, minWidth: 26, height: 26, borderRadius: 13, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>{numero}</Text>
          </View>
        )}
      </View>
    </View>
  );
}
