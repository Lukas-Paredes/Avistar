// Mapa (se abre desde la ficha de un lugar con "Ver en el mapa"): parte en ese lugar, o en el sur, o donde estás.
// Arriba se elige la zona; abajo, los lugares más cercanos con sus km. Tocar un lugar abre su ficha.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useUbicacion } from '../almacen/Ubicacion';
import { BotonCercania, nombreSinTipo } from '../componentes/Cercania';
import { MapaLugares, type MapaRef } from '../componentes/MapaLugares';
import { Pestanas } from '../componentes/Pestanas';
import { Text } from '../componentes/Texto';
import { usePrefs } from '../almacen/Preferencias';
import { lugar, lugaresVisibles } from '../datos';
import { lugaresDeRegion, nombreCorto, PILOTO } from '../datos/explorar';
import { textoDistancia } from '../datos/geo';
import type { Lugar } from '../datos/tipos';
import { color } from '../tema';
import { t as tr } from '../i18n';

const GRANDES = new Set(['parque', 'reserva', 'monumento']);

/** Caja [oeste, sur, este, norte] que encierra los centros de una lista de lugares. */
function caja(ls: Lugar[]): [number, number, number, number] {
  const lon = ls.map((l) => l.properties.centro[0]);
  const lat = ls.map((l) => l.properties.centro[1]);
  return [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)];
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
  // Grupo focal (Tomás, guía en Puerto Varas): "abro el mapa y me muestra Arica". Sin lugar ni ubicación, parte en tu zona.
  const { region } = usePrefs();
  const zonaInicial = region && PILOTO.includes(region) ? region : 'sur';
  const [zona, setZona] = useState<string>(elegido ? '' : zonaInicial);
  useEffect(() => {
    if (elegido) return;
    const t = setTimeout(() => {
      if (yaCentrado.current) return;
      if (zonaInicial === 'sur') mapa.current?.encuadrar(...caja(PILOTO.flatMap((r) => lugaresDeRegion(r))));
      else irARegion(zonaInicial);
    }, 900);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const elegirZona = (z: string) => {
    setZona(z);
    if (z === 'cerca') cercaDeTi();
    else if (z === 'chile') mapa.current?.encuadrar(-76, -56, -66, -17.5);
    else if (z === 'sur') mapa.current?.encuadrar(...caja(PILOTO.flatMap((r) => lugaresDeRegion(r))));
    else irARegion(z);
  };

  const cercanos = distancias
    ? lugaresVisibles.filter((l) => GRANDES.has(l.properties.tipo)).map((l) => ({ l, km: distancias.get(l.properties.id) ?? Infinity }))
      .sort((a, b) => a.km - b.km).slice(0, 3)
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr(elegido ? 'En el mapa' : 'Mapa') }} />
      {/* Pestañas con raya (no cápsulas), como en el resto de la app. */}
      <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
        <Pestanas desplazable valor={zona as never} onCambio={(z: string) => elegirZona(z)}
          opciones={[['cerca', 'Cerca de ti'], ['sur', 'Todo el sur'], ...PILOTO.map((r) => [r, nombreCorto(r)] as const), ['chile', 'Todo Chile']] as never} />
      </View>
      <MapaLugares ref={mapa} alElegirLugar={abrirLugar} />
      <View style={{ padding: 12, gap: 6, borderTopWidth: 1, borderColor: color.borde, backgroundColor: color.fondo }}>
        {cercanos.length > 0 ? (
          <>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto }}>Parques y reservas más cercanos</Text>
            {cercanos.map(({ l, km }) => (
              <Pressable key={l.properties.id} onPress={() => abrirLugar(l.properties.id)} accessibilityRole="button"
                accessibilityLabel={tr(`${l.properties.nombre}, ${textoDistancia(km)}`)}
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
