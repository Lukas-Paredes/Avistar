// "Este mes" en una hoja: las aves de la temporada en estampillas, 3 por fila (como una página de guía).
import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { EstampillaAve, Papel } from '../componentes/Papel';
import { Text } from '../componentes/Texto';
import { mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import { hojaDelMes } from '../datos/temporada';
import { color } from '../tema';
import { t as tr } from '../i18n';

export default function Temporada() {
  const mes = mesActual();
  const { vistas } = useEstado();
  const hoja = useMemo(() => hojaDelMes(mes, () => avesParaVerAhora(mes, 20).filter((e) => e.foto && !e.sensible)), [mes]);
  const filas: (typeof hoja.aves)[] = [];
  for (let i = 0; i < hoja.aves.length; i += 3) filas.push(hoja.aves.slice(i, i + 3));
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: tr('') }} />
      <Text style={{ fontSize: 30, fontWeight: '800', color: color.texto, lineHeight: 34 }} accessibilityRole="header">{hoja.titulo}</Text>
      <Text style={{ fontSize: 15, color: color.textoSuave }}>{hoja.frase}</Text>
      <Papel>
        <View style={{ padding: 12, gap: 16 }}>
          {filas.map((f, k) => (
            <View key={k} style={{ flexDirection: 'row', gap: 12 }}>
              {f.map((e, i) => <EstampillaAve key={e.id} especie={e} i={k * 3 + i} vista={vistas.has(e.id)} />)}
              {f.length < 3 && Array.from({ length: 3 - f.length }).map((_, i) => <View key={`v${i}`} style={{ flex: 1 }} />)}
            </View>
          ))}
        </View>
      </Papel>
      <Text style={{ fontSize: 12, color: color.textoSuave }}>Cuándo están: registros de GBIF por mes en el sur de Chile.</Text>
    </ScrollView>
  );
}
