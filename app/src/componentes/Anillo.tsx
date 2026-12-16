// Anillo de historia: 7 arcos con los colores del plumaje (aún no la abres) o gris (ya la viste).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { color, temaActual } from '../tema';

export function Anillo({ tam, visto, redondo = true, children }: { tam: number; visto: boolean; redondo?: boolean; children: ReactNode }) {
  const r = tam / 2 - 2;
  const largo = 2 * Math.PI * r;
  const tramo = largo / 7;
  const c = temaActual.plumaje;
  return (
    <View style={{ width: tam, height: tam, alignItems: 'center', justifyContent: 'center' }}>
      {redondo ? (
        <Svg width={tam} height={tam} style={{ position: 'absolute' }}>
          {visto ? (
            <Circle cx={tam / 2} cy={tam / 2} r={r} stroke={color.borde} strokeWidth={3} fill="none" />
          ) : c.map((k, i) => (
            <Circle key={i} cx={tam / 2} cy={tam / 2} r={r} stroke={k} strokeWidth={3.5} fill="none"
              strokeDasharray={`${tramo - 2} ${largo - tramo + 2}`} strokeDashoffset={-i * tramo} rotation={-90} origin={`${tam / 2}, ${tam / 2}`} />
          ))}
        </Svg>
      ) : (
        <View style={{ position: 'absolute', width: tam, height: tam, borderRadius: tam * 0.28, borderWidth: 3,
          borderColor: visto ? color.borde : c[2] }} />
      )}
      <View style={{ width: tam - 10, height: tam - 10, borderRadius: redondo ? tam : tam * 0.24, overflow: 'hidden', backgroundColor: color.borde }}>
        {children}
      </View>
    </View>
  );
}
