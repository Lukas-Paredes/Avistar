// Una región. La zona va en pestañas (Los Lagos: Osorno, Llanquihue, Chiloé, Palena), así "Chiloé" la provincia
// nunca se confunde con el Parque Nacional Chiloé: la zona es pestaña, el parque es baldosa.
// Parques en baldosas de 2 con foto y matasellos de km; humedales como sellos chicos de 3, siempre visibles.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useUbicacion } from '../../almacen/Ubicacion';
import { useOrdenCercania } from '../../componentes/Cercania';
import { Baldosa, esHumedal, nombreCortoLugar, SelloHumedal, tipoCorto } from '../../componentes/Papel';
import { Pestanas } from '../../componentes/Pestanas';
import { Text } from '../../componentes/Texto';
import { esDestacado, lugaresDeRegion, nombreCorto, puntaje, regionPorSlug, subzonaDe } from '../../datos/explorar';
import type { Lugar } from '../../datos/tipos';
import { color } from '../../tema';
import { t as tr } from '../../i18n';

const SUBZONAS = ['Llanquihue', 'Osorno', 'Chiloé', 'Palena'];

export default function Region() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania();
  const region = regionPorSlug(id);
  const todos = region ? lugaresDeRegion(region).slice().sort((a, b) => puntaje(b) - puntaje(a)) : [];
  const zonas = SUBZONAS.filter((z) => todos.some((l) => subzonaDe(l) === z));
  const [zona, setZona] = useState<string>(zonas[0] ?? 'toda');
  if (!region) return <Text>No encontramos esta región.</Text>;

  const vis = zonas.length ? todos.filter((l) => subzonaDe(l) === zona) : todos;
  const km = (l: Lugar) => distancias?.get(l.properties.id);
  // Parques: destacados primero; si sabemos dónde estás, por cercanía.
  const parques = ordenCercania(vis.filter((l) => !esHumedal(l)).sort((a, b) => Number(esDestacado(b)) - Number(esDestacado(a))));
  const humedales = vis.filter(esHumedal).sort((a, b) => (km(a) ?? 1e9) - (km(b) ?? 1e9));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: tr('') }} />
      <Text style={{ fontSize: 34, fontWeight: '800', color: color.texto, lineHeight: 38 }} accessibilityRole="header">{nombreCorto(region)}</Text>
      {zonas.length > 1 ? (
        <View style={{ marginTop: 4, marginBottom: 8, borderBottomWidth: 1.5, borderColor: color.borde }}>
          <Pestanas desplazable opciones={zonas.map((z) => [z, z] as const)} valor={zona} onCambio={setZona} />
        </View>
      ) : <View style={{ height: 10 }} />}

      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10, marginBottom: 10 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} accessibilityRole="header">Parques</Text>
        <Text style={{ fontSize: 13, color: color.textoSuave }}>{parques.length}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {parques.map((l) => (
          <Baldosa key={l.properties.id} dos tipo lugar={l} km={km(l)} titulo={nombreCortoLugar(l)} detalle={tipoCorto(l)}
            onPress={() => router.push(`/lugar/${l.properties.id}`)} />
        ))}
        {parques.length % 2 === 1 && <View style={{ width: '47%', flexGrow: 1, maxWidth: '49%' }} />}
      </View>

      {humedales.length > 0 && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 24, marginBottom: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} accessibilityRole="header">Humedales</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{humedales.length}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {humedales.map((l) => <SelloHumedal key={l.properties.id} lugar={l} km={km(l)} />)}
            {Array.from({ length: (3 - (humedales.length % 3)) % 3 }).map((_, i) => <View key={`v${i}`} style={{ width: '31%', flexGrow: 1, maxWidth: '33%' }} />)}
          </View>
        </>
      )}
    </ScrollView>
  );
}
