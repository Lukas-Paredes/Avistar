// Mapa (se abre desde la ficha de un lugar con "Ver en el mapa"): parte en ese lugar, o en el sur, o donde estás.
// Arriba se elige la zona; abajo, los lugares más cercanos con sus km. Tocar un lugar abre su ficha.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useUbicacion } from '../almacen/Ubicacion';
import { BotonCercania, nombreSinTipo } from '../componentes/Cercania';
import { MapaLugares, type MapaRef } from '../componentes/MapaLugares';
import { Text } from '../componentes/Texto';
import { lugar, lugaresVisibles } from '../datos';
import { lugaresDeRegion, nombreCorto, PILOTO } from '../datos/explorar';
import { textoDistancia } from '../datos/geo';
import type { Lugar } from '../datos/tipos';
import { color } from '../tema';

const GRANDES = new Set(['parque', 'reserva', 'monumento']);

/** Caja [oeste, sur, este, norte] que encierra los centros de una lista de lugares. */
function caja(ls: Lugar[]): [number, number, number, number] {
  const lon = ls.map((l) => l.properties.centro[0]);
  const lat = ls.map((l) => l.properties.centro[1]);
  return [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)];
}

function Chip({ texto, icono, onPress }: { texto: string; icono?: 'navigate'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 48, paddingHorizontal: 14, borderRadius: 99,
        backgroundColor: icono ? color.activo : color.tarjeta, borderWidth: icono ? 0 : 1, borderColor: color.riel }}>
      {icono && <Ionicons name={icono} size={14} color={color.activoTexto} />}
      <Text style={{ fontSize: 14, fontWeight: '700', color: icono ? color.activoTexto : color.texto }}>{texto}</Text>
    </Pressable>
  );
}

export default function Mapa() {
  const mapa = useRef<MapaRef>(null);
  const { elegirLugar } = useEstado();
  const { distancias, punto, pedir } = useUbicacion();
  const yaCentrado = useRef(false);
  const { lugar: lugarId } = useLocalSearchParams<{ lugar?: string }>();
  const elegido = lugarId ? lugar(lugarId) : undefined;

  // Si vienes desde un lugar, el mapa parte ahí.
  useEffect(() => {
    if (!elegido) return;
    yaCentrado.current = true;
    const t = setTimeout(() => mapa.current?.centrar(elegido.properties.centro[0], elegido.properties.centro[1], false, 9), 900);
    return () => clearTimeout(t);
  }, [elegido]);

  const abrirLugar = useCallback((id: string) => {
    elegirLugar(id);
    router.push(`/lugar/${id}`);
  }, [elegirLugar]);

  // Apenas sabemos dónde estás, el mapa va ahí (una sola vez).
  useEffect(() => {
    if (!punto || yaCentrado.current) return;
    yaCentrado.current = true;
    const t = setTimeout(() => mapa.current?.centrar(punto[0], punto[1], true), 600);
    return () => clearTimeout(t);
  }, [punto]);

  const irARegion = (r: string) => mapa.current?.encuadrar(...caja(lugaresDeRegion(r)));
  const cercaDeTi = () => (punto ? mapa.current?.centrar(punto[0], punto[1], true) : pedir());

  const cercanos = distancias
    ? lugaresVisibles.filter((l) => GRANDES.has(l.properties.tipo)).map((l) => ({ l, km: distancias.get(l.properties.id) ?? Infinity }))
      .sort((a, b) => a.km - b.km).slice(0, 3)
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: elegido ? 'En el mapa' : 'Mapa' }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
        <Chip texto="Cerca de ti" icono="navigate" onPress={cercaDeTi} />
        {PILOTO.map((r) => <Chip key={r} texto={nombreCorto(r)} onPress={() => irARegion(r)} />)}
        <Chip texto="Todo Chile" onPress={() => mapa.current?.encuadrar(-76, -56, -66, -17.5)} />
      </ScrollView>
      <MapaLugares ref={mapa} alElegirLugar={abrirLugar} />
      <View style={{ padding: 12, gap: 6, borderTopWidth: 1, borderColor: color.borde, backgroundColor: color.fondo }}>
        {cercanos.length > 0 ? (
          <>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto }}>Parques y reservas más cercanos</Text>
            {cercanos.map(({ l, km }) => (
              <Pressable key={l.properties.id} onPress={() => abrirLugar(l.properties.id)} accessibilityRole="button"
                accessibilityLabel={`${l.properties.nombre}, ${textoDistancia(km)}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
                <Ionicons name="leaf" size={16} color={color.bosque} />
                <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: color.texto }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>{textoDistancia(km)}</Text>
                <Ionicons name="chevron-forward" size={18} color={color.textoSuave} />
              </Pressable>
            ))}
          </>
        ) : (
          <BotonCercania texto="Ver lo más cercano a ti" />
        )}
      </View>
    </View>
  );
}
