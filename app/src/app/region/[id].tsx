// Una región: sus mejores lugares para ver aves en cuadrícula (los más cercanos primero si das tu ubicación).
// Solo los lugares revisados (docs/LUGARES_SELECCION.md). En Los Lagos van por subzona: Chiloé, Llanquihue y Osorno, Patagonia Verde.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useUbicacion } from '../../almacen/Ubicacion';
import { textoDistancia } from '../../datos/geo';
import { useEstado } from '../../almacen/Estado';
import { BotonCercania, GrillaLugares, nombreSinTipo, useOrdenCercania } from '../../componentes/Cercania';
import { Progreso } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { avesFrecuentes, esDestacado, especiesDeRegion, lugaresDeRegion, nombreCorto, puntaje, regionPorSlug, subzonaDe } from '../../datos/explorar';
import type { Lugar } from '../../datos/tipos';
import { color } from '../../tema';

const SUBZONAS = ['Osorno', 'Llanquihue', 'Chiloé', 'Palena'];

function Seccion({ titulo, detalle }: { titulo: string; detalle?: string }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }} accessibilityRole="header">{titulo}</Text>
      {detalle && <Text style={{ fontSize: 13, color: color.textoSuave }}>{detalle}</Text>}
    </View>
  );
}

/** Destacados con foto grande; los demás lugares revisados, en una lista simple debajo. */
function Bloque({ lista }: { lista: Lugar[] }) {
  const { distancias } = useUbicacion();
  // Primero los parques nacionales, después los lugares destacados (populares) y al final el resto en lista.
  const parques = lista.filter((l) => l.properties.tipo === 'parque');
  const populares = lista.filter((l) => l.properties.tipo !== 'parque' && esDestacado(l));
  const resto = lista.filter((l) => l.properties.tipo !== 'parque' && !esDestacado(l));
  // Si un grupo no tiene ni parques ni destacados, los 2 primeros van con foto igual, para que no quede solo una lista.
  const sinGrandes = !parques.length && !populares.length;
  const cuadros = sinGrandes ? resto.slice(0, 2) : populares;
  const filas = sinGrandes ? resto.slice(2) : resto;
  const det = (l: Lugar) => `${avesFrecuentes(l)} aves`;
  return (
    <View style={{ gap: 10 }}>
      {parques.length > 0 && (
        <>
          <Text style={{ fontSize: 15, fontWeight: '800', color: color.textoSuave }}>Parques nacionales</Text>
          <GrillaLugares lista={parques} detalle={det} />
        </>
      )}
      {cuadros.length > 0 && (
        <>
          {!sinGrandes && <Text style={{ fontSize: 15, fontWeight: '800', color: color.textoSuave, marginTop: 4 }}>Lugares populares</Text>}
          <GrillaLugares lista={cuadros} detalle={det} />
        </>
      )}
      {filas.length > 0 && (
        <View>
          <Text style={{ fontSize: 15, fontWeight: '800', color: color.textoSuave, marginTop: 4, marginBottom: 2 }}>Otros lugares</Text>
          {filas.map((l) => {
            const km = distancias?.get(l.properties.id);
            return (
              <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
                accessibilityLabel={`${l.properties.nombre}, ${avesFrecuentes(l)} aves frecuentes${km != null ? `, ${textoDistancia(km)}` : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 4, borderBottomWidth: 1, borderColor: color.borde }}>
                <Ionicons name={l.properties.tipo === 'humedal' ? 'water-outline' : 'leaf-outline'} size={18} color={color.textoSuave} />
                <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: color.texto }} numberOfLines={2}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{km != null ? `${textoDistancia(km)} · ` : ''}{avesFrecuentes(l)} aves</Text>
                <Ionicons name="chevron-forward" size={16} color={color.textoSuave} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function Region() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const ordenCercania = useOrdenCercania();
  const region = regionPorSlug(id);
  if (!region) return <Text>No encontramos esta región.</Text>;
  const todos = ordenCercania(lugaresDeRegion(region).slice().sort((a, b) => puntaje(b) - puntaje(a)));
  const ids = especiesDeRegion(region);
  const grupos = SUBZONAS.map((z) => ({ z, ls: todos.filter((l) => subzonaDe(l) === z) })).filter((g) => g.ls.length);
  const sinZona = todos.filter((l) => !SUBZONAS.includes(subzonaDe(l) ?? ''));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: nombreCorto(region) }} />
      <Text style={{ fontSize: 15, color: color.textoSuave }}>{todos.length} lugares buenos para ver aves · {ids.size} aves</Text>
      <Progreso vistas={[...ids].filter((x) => vistas.has(x)).length} total={ids.size} />
      <BotonCercania />
      {sinZona.length > 0 && <Bloque lista={sinZona} />}
      {grupos.map(({ z, ls }) => (
        <View key={z} style={{ gap: 10 }}>
          <Seccion titulo={z} detalle={`${ls.length} ${ls.length === 1 ? 'lugar' : 'lugares'}`} />
          <Bloque lista={ls} />
        </View>
      ))}
    </ScrollView>
  );
}
