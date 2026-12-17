// Cartel de madera de la entrada: "AVISTAR" ruteado en una tabla, con vetas, cuatro clavos
// y colgado de dos hilos como el chucao (teatro de títeres). Hecho con Views: no usa imágenes.
import { View } from 'react-native';
import { fuente } from '../../tema';
import { Text } from '../Texto';
import { t as tr } from '../../i18n';

const MADERA = '#6E4A2C';
const MADERA_CLARA = '#7E5735';
const VETA = '#5A3B22';
const BORDE = '#3B2614';
const SOMBRA = '#2A1C14';
const LETRA = '#F4D36A';

function Clavo({ x, y }: { x: 'izq' | 'der'; y: 'arr' | 'aba' }) {
  return (
    <View style={{ position: 'absolute', [x === 'izq' ? 'left' : 'right']: 9, [y === 'arr' ? 'top' : 'bottom']: 8,
      width: 9, height: 9, borderRadius: 4.5, backgroundColor: '#8D8A83', borderWidth: 1.5, borderColor: '#2E2A25' }}>
      <View style={{ position: 'absolute', left: 1.2, top: 1, width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#D9D5CC' }} />
    </View>
  );
}

export function CartelMadera({ texto = 'Avistar', hilo, alturaHilo = 400 }: { texto?: string; hilo: string; alturaHilo?: number }) {
  return (
    <View accessibilityRole="header" accessibilityLabel={tr(texto)} style={{ alignItems: 'center' }}>
      {/* Dos hilos que suben fuera de la pantalla, como los del chucao. */}
      {[0.2, 0.8].map((fx) => (
        <View key={fx} style={{ position: 'absolute', left: `${fx * 100}%`, bottom: '60%', width: 1.4, height: alturaHilo, backgroundColor: hilo }} />
      ))}
      <View>
        <View style={{ position: 'absolute', top: 5, left: 4, right: -4, bottom: -5, borderRadius: 10, backgroundColor: SOMBRA }} />
        <View style={{ backgroundColor: MADERA, borderWidth: 3, borderColor: BORDE, borderRadius: 10, paddingHorizontal: 30, paddingTop: 6, paddingBottom: 10, overflow: 'hidden' }}>
          {/* Luz arriba y vetas de la madera. */}
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '42%', backgroundColor: MADERA_CLARA }} />
          {[[0.3, 0.05, 0.55], [0.55, 0.35, 0.95], [0.78, 0.0, 0.4], [0.86, 0.6, 1]].map(([y, a, b], i) => (
            <View key={i} style={{ position: 'absolute', top: `${y * 100}%`, left: `${a * 100}%`, width: `${(b - a) * 100}%`, height: 1.5, borderRadius: 1, backgroundColor: VETA, opacity: 0.7 }} />
          ))}
          <Text style={{ fontFamily: fuente.titulo, fontSize: 40, color: LETRA, letterSpacing: 3, paddingLeft: 3, paddingRight: 3,
            textShadowColor: 'rgba(20,10,0,0.75)', textShadowOffset: { width: 0, height: -2 }, textShadowRadius: 0 }}>{texto.toUpperCase()}</Text>
          <Clavo x="izq" y="arr" /><Clavo x="der" y="arr" /><Clavo x="izq" y="aba" /><Clavo x="der" y="aba" />
        </View>
      </View>
    </View>
  );
}
