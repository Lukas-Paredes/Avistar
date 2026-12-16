// Una región: sus mejores lugares en carruseles (los más cercanos primero si das tu ubicación) y el resto en un desplegable.
// Solo los lugares revisados (docs/LUGARES_SELECCION.md). Los Lagos va por provincia: Osorno, Llanquihue, Chiloé y Palena.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useUbicacion } from '../../almacen/Ubicacion';
import { textoDistancia } from '../../datos/geo';
import { useEstado } from '../../almacen/Estado';
import { BotonCercania, GrillaLugares, nombreSinTipo, TIPO_LUGAR, useOrdenCercania } from '../../componentes/Cercania';
import { FotoLugar, Progreso } from '../../componentes/Tarjetas';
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

/** Carrusel horizontal de lugares con foto (se desliza con el dedo). */
function Carrusel({ titulo, lista, det }: { titulo?: string; lista: Lugar[]; det: (l: Lugar) => string }) {
  const { distancias } = useUbicacion();
  return (
    <View style={{ gap: 8 }}>
      {titulo && <Text style={{ fontSize: 15, fontWeight: '800', color: color.textoSuave }}>{titulo}</Text>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {lista.map((l) => {
          const km = distancias?.get(l.properties.id);
          return (
            <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={l.properties.nombre}
              style={{ width: lista.length === 1 ? 280 : 220, borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
              <FotoLugar lugar={l} alto={140} sinTexto />
              <View style={{ padding: 10, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={2}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{km != null ? `${textoDistancia(km)} · ` : ''}{det(l)}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Lugares destacados (parques nacionales y los más populares) en un solo carrusel, después los humedales,
 *  y el resto en un desplegable cerrado. */
function Bloque({ lista }: { lista: Lugar[] }) {
  const { distancias } = useUbicacion();
  const [abierto, setAbierto] = useState(false);
  const esHumedal = (l: Lugar) => l.properties.tipo === 'humedal';
  let destacados = lista.filter((l) => !esHumedal(l) && (l.properties.tipo === 'parque' || esDestacado(l)));
  const humedalesTodos = lista.filter((l) => esHumedal(l));
  let resto = lista.filter((l) => !esHumedal(l) && !destacados.includes(l));
  // Si un grupo no tiene ni parques ni destacados, los 3 primeros van con foto igual, para que no quede solo una lista.
  if (!destacados.length) { destacados = resto.slice(0, 3); resto = resto.slice(3); }
  const humedales = humedalesTodos.slice(0, 8);
  const filas = [...resto, ...humedalesTodos.slice(8)];
  const det = (l: Lugar) => `${avesFrecuentes(l)} aves`;
  const detTipo = (l: Lugar) => `${TIPO_LUGAR[l.properties.tipo] ?? 'Lugar para ver aves'} · ${avesFrecuentes(l)} aves`;
  return (
    <View style={{ gap: 14 }}>
      {destacados.length > 0 && <Carrusel titulo="Lugares destacados" lista={destacados} det={detTipo} />}
      {humedales.length > 0 && <Carrusel titulo="Humedales" lista={humedales} det={det} />}
      {filas.length > 0 && (
        <View style={{ borderRadius: 16, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, overflow: 'hidden' }}>
          <Pressable onPress={() => setAbierto(!abierto)} accessibilityRole="button" accessibilityState={{ expanded: abierto }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 14 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: color.texto }}>Otros lugares ({filas.length})</Text>
            <Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={20} color={color.texto} />
          </Pressable>
          {abierto && filas.map((l) => {
            const km = distancias?.get(l.properties.id);
            return (
              <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
                accessibilityLabel={`${l.properties.nombre}, ${avesFrecuentes(l)} aves frecuentes${km != null ? `, ${textoDistancia(km)}` : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 14, borderTopWidth: 1, borderColor: color.borde }}>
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
          <Seccion titulo={`Provincia de ${z}`} detalle={`${ls.length} ${ls.length === 1 ? 'lugar' : 'lugares'}`} />
          <Bloque lista={ls} />
        </View>
      ))}
    </ScrollView>
  );
}
