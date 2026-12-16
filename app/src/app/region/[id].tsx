// Una región: primero sus parques y reservas en cuadrícula (los más cercanos primero si das tu ubicación).
// En Los Lagos, Chiloé va aparte. Humedales y otros sectores quedan plegados abajo para no llenar la pantalla.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { BotonCercania, GrillaLugares, nombreSinTipo, useOrdenCercania } from '../../componentes/Cercania';
import { Progreso } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { mesActual, presenciaDe } from '../../datos';
import { avesDelLugar, enChiloe, especiesDeRegion, fichaLugar, lugaresDeRegion, nombreCorto, regionPorSlug } from '../../datos/explorar';
import { textoDistancia } from '../../datos/geo';
import type { Lugar } from '../../datos/tipos';
import { color } from '../../tema';

const PRINCIPAL = new Set(['parque', 'reserva', 'monumento']);
const nAves = (l: Lugar) => presenciaDe({ lugar: l.properties.id }).length;

function Seccion({ titulo, detalle }: { titulo: string; detalle?: string }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }} accessibilityRole="header">{titulo}</Text>
      {detalle && <Text style={{ fontSize: 13, color: color.textoSuave }}>{detalle}</Text>}
    </View>
  );
}

export default function Region() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania();
  const [verOtros, setVerOtros] = useState(false);
  const region = regionPorSlug(id);
  if (!region) return <Text>No encontramos esta región.</Text>;
  const mes = mesActual();
  // Sin ubicación: primero los con foto y más aves.
  const todos = ordenCercania(lugaresDeRegion(region).slice().sort((a, b) =>
    Number(!!fichaLugar(b.properties.id)?.foto) - Number(!!fichaLugar(a.properties.id)?.foto) || nAves(b) - nAves(a)));
  // Parques, reservas y monumentos; también parques privados u otros sectores grandes si tienen foto (ej. Tantauco).
  const esPrincipal = (l: Lugar) => PRINCIPAL.has(l.properties.tipo) || (l.properties.tipo === 'otro' && !!fichaLugar(l.properties.id)?.foto);
  const principales = todos.filter((l) => esPrincipal(l) && !enChiloe(l));
  const chiloe = todos.filter((l) => esPrincipal(l) && enChiloe(l));
  const otros = todos.filter((l) => !esPrincipal(l));
  const ids = especiesDeRegion(region);
  const detalle = (l: Lugar) => `${avesDelLugar(l.properties.id, mes).length} aves`;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: nombreCorto(region) }} />
      <Progreso vistas={[...ids].filter((x) => vistas.has(x)).length} total={ids.size} />
      <BotonCercania />

      {principales.length > 0 && (
        <>
          <Seccion titulo="Parques y reservas" />
          <GrillaLugares lista={principales} detalle={detalle} />
        </>
      )}
      {chiloe.length > 0 && (
        <>
          <Seccion titulo="Chiloé" detalle="Isla Grande y sus islas. Sus humedales están más abajo." />
          <GrillaLugares lista={chiloe} detalle={detalle} />
        </>
      )}
      {otros.length > 0 && (
        <>
          <Pressable onPress={() => setVerOtros(!verOtros)} accessibilityRole="button" accessibilityState={{ expanded: verOtros }}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: 10, paddingHorizontal: 14, borderRadius: 16,
              backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>Humedales y otros sectores</Text>
              <Text style={{ fontSize: 13, color: color.textoSuave }}>{otros.length} lugares más chicos</Text>
            </View>
            <Ionicons name={verOtros ? 'chevron-up' : 'chevron-down'} size={22} color={color.bosque} />
          </Pressable>
          {verOtros && otros.map((l) => {
            const km = distancias?.get(l.properties.id);
            return (
              <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
                accessibilityLabel={`${l.properties.nombre}, ${detalle(l)}${km != null ? `, ${textoDistancia(km)}` : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderBottomWidth: 1, borderColor: color.borde }}>
                <Ionicons name={l.properties.tipo === 'humedal' ? 'water-outline' : 'leaf-outline'} size={18} color={color.textoSuave} />
                <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: color.texto }} numberOfLines={2}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{km != null ? `${textoDistancia(km)} · ` : ''}{detalle(l)}</Text>
              </Pressable>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
