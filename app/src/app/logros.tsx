// "Tu plumaje" (docs/REDISENO_2.md §5): una pluma de 7 franjas; cada logro pinta una.
import { Stack } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { FotoAve } from '../componentes/FotoAve';
import { BarraQueCrece, Pluma } from '../componentes/Marca';
import { Text } from '../componentes/Texto';
import { aveDeLogro, LOGROS, logrado, nombreLugarLogro } from '../datos/logros';
import { color, temaActual } from '../tema';

export default function Logros() {
  const { avistamientos, vistas } = useEstado();
  const hechos = LOGROS.map((l) => logrado(l, avistamientos));
  const n = hechos.filter(Boolean).length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: 'Tu plumaje' }} />
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
        <Pluma alto={150} colores={LOGROS.map((_, i) => (hechos[i] ? temaActual.plumaje[i] : color.borde))} raquis={color.fondo} />
        <Text style={{ fontSize: 17, fontWeight: '700', color: color.texto }}>{n === 0 ? 'Cada logro pinta una franja' : n === 7 ? '¡Pluma completa!' : `${n} de 7 franjas pintadas`}</Text>
      </View>
      {LOGROS.map((l, i) => {
        const p = l.progreso(avistamientos);
        const e = aveDeLogro(l, vistas);
        const lugar = hechos[i] && l.lugarDe ? nombreLugarLogro(l.lugarDe(avistamientos)) : null;
        return (
          <View key={l.id} accessible accessibilityLabel={`${l.titulo}. ${p} de ${l.meta}. ${l.frase}`}
            style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 18, backgroundColor: color.tarjeta, borderWidth: 1,
              borderColor: hechos[i] ? temaActual.plumaje[i] : color.borde }}>
            {e && <View style={{ width: 64 }}><FotoAve especie={e} vista={hechos[i]} alto={64} atenuar={!hechos[i]} /></View>}
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: hechos[i] ? temaActual.plumaje[i] : color.borde }} />
                <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: color.texto }}>{l.titulo}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>{p}/{l.meta}</Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: color.borde, overflow: 'hidden' }}>
                <BarraQueCrece pct={(p / l.meta) * 100} color={hechos[i] ? temaActual.plumaje[i] : color.bosque} retraso={i * 80} alto={100} />
              </View>
              <Text style={{ fontSize: 14, lineHeight: 19, color: color.textoSuave }}>{l.frase}</Text>
              {lugar && <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>En {lugar}</Text>}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
