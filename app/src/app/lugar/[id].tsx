// Ficha de un parque: foto, descripción corta, entradas y su álbum de aves.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Linking, Pressable, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { nombreSinTipo } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { textoDistancia } from '../../datos/geo';
import type { Lugar } from '../../datos/tipos';
import { Creditos, LineaCredito } from '../../componentes/Creditos';
import { FotoLugar, Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { lugar, MESES, mesActual, SENSIBLE_MIN_HA } from '../../datos';
import { enlaceEntradas } from '../../datos/entradas';
import { avesDelLugar, fichaLugar, nombreCorto, regionesDe, aveDePortadaDeLugar } from '../../datos/explorar';
import { color } from '../../tema';

const TIPO: Record<string, string> = { parque: 'Parque nacional', reserva: 'Reserva nacional', monumento: 'Monumento natural', humedal: 'Humedal' };

/** "Cómo llegar": abre Google Maps (app o web) con el lugar como destino. Lo pide la persona y Maps usa su ubicación, no la app. */
function comoLlegar(l: Lugar) {
  const p = l.properties;
  const porNombre = ['parque', 'reserva', 'monumento'].includes(p.tipo);
  const destino = porNombre ? `${p.nombre}, ${nombreCorto(p.region.split(',')[0])}, Chile` : `${p.centro[1]},${p.centro[0]}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`;
}

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }}
      style={{ paddingHorizontal: 16, minHeight: 40, justifyContent: 'center', borderRadius: 999,
        backgroundColor: activo ? color.activo : color.tarjeta, borderWidth: activo ? 0 : 1, borderColor: color.riel }}>
      <Text style={{ color: activo ? color.activoTexto : color.texto, fontWeight: '700', fontSize: 15 }}>{texto}</Text>
    </Pressable>
  );
}

export default function Parque() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas, elegirLugar } = useEstado();
  const { distancias } = useUbicacion();
  const [soloMes, setSoloMes] = useState(true);
  const [leerMas, setLeerMas] = useState(false);
  const l = lugar(id);
  if (!l) return <Text>No encontramos este lugar.</Text>;
  const p = l.properties;
  const mes = mesActual();
  const todas = avesDelLugar(p.id, mes);
  const aves = soloMes ? todas.filter((a) => a.nivelMes) : todas;
  const ficha = fichaLugar(p.id);
  const entradas = enlaceEntradas(l);
  const nVistas = todas.filter((a) => vistas.has(a.especie.id)).length;
  const km = distancias?.get(p.id);
  const aveDePortadaLugar = aveDePortadaDeLugar(p.id);
  const conteo = { muy_probable: 0, a_veces: 0, rara: 0 };
  todas.forEach((a) => { if (a.nivelMes) conteo[a.nivelMes]++; });

  const cabecera = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={{ marginHorizontal: -16, marginTop: -16 }}>
        {ficha?.foto || !aveDePortadaLugar ? (
          <FotoLugar lugar={l} alto={230} sinTexto />
        ) : (
          // Sin foto del paisaje: la del ave más probable aquí este mes.
          <View>
            <FotoAve especie={aveDePortadaLugar} vista={false} alto={230} redondeo={0} atenuar={false} />
            <View style={{ position: 'absolute', left: 12, bottom: 10, backgroundColor: `${color.osc}D9`, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontSize: 12, color: '#FFFFFF' }}>{aveDePortadaLugar.nombre_comun}, se ve aquí</Text>
            </View>
          </View>
        )}
      </View>
      <View>
        <Text style={{ color: color.texto, fontSize: 24, fontWeight: '800', lineHeight: 27 }} accessibilityRole="header">{nombreSinTipo(p.nombre)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
          <Ionicons name="location-outline" size={16} color={color.textoSuave} />
          <Text style={{ color: color.textoSuave, fontSize: 14, flexShrink: 1 }}>{TIPO[p.tipo] ?? p.categoria_fuente ?? ''} · {regionesDe(l).map(nombreCorto).join(' y ')}{km != null ? ` · ${textoDistancia(km)}` : ''}</Text>
        </View>
      </View>
      {todas.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }} accessible
          accessibilityLabel={`Este mes: ${conteo.muy_probable} muy probables, ${conteo.a_veces} a veces, ${conteo.rara} raras`}>
          <View style={{ flex: 1, backgroundColor: color.osc, borderRadius: 16, padding: 10 }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: color.acentoClaro }}>{conteo.muy_probable}</Text>
            <Text style={{ fontSize: 12, color: '#FFFFFF' }}>muy probables</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: color.borde }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: color.texto }}>{conteo.a_veces}</Text>
            <Text style={{ fontSize: 12, color: color.textoSuave }}>a veces</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: color.borde }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: color.texto }}>{conteo.rara}</Text>
            <Text style={{ fontSize: 12, color: color.textoSuave }}>raras</Text>
          </View>
        </View>
      )}
      {todas.length > 0 && <Progreso vistas={nVistas} total={todas.length} />}

      {ficha?.descripcion && (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 16, lineHeight: 23, color: color.texto }} numberOfLines={leerMas ? undefined : 3}>{ficha.descripcion.texto}</Text>
          <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' }}>
            <Text style={{ color: color.bosque, fontWeight: '700' }}>{leerMas ? 'Leer menos' : 'Leer más'}</Text>
          </Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {entradas && (
          <Pressable onPress={() => Linking.openURL(entradas.url)} accessibilityRole="link"
            accessibilityLabel={`Entradas y horarios en ${entradas.quien}. Se abre el navegador`}
            style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 48,
              borderRadius: 16, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.acento }}>
            <Ionicons name="ticket-outline" size={20} color={color.acentoTexto} />
            <Text style={{ color: color.acentoTexto, fontWeight: '800', fontSize: 16 }}>Entradas y horarios</Text>
          </Pressable>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => Linking.openURL(comoLlegar(l))} accessibilityRole="link" accessibilityLabel="Cómo llegar. Se abre Google Maps"
          style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 48,
            borderRadius: 16, borderWidth: 1.5, borderColor: color.activo, backgroundColor: color.tarjeta }}>
          <Ionicons name="car-outline" size={20} color={color.bosque} />
          <Text style={{ color: color.bosque, fontWeight: '800', fontSize: 15 }}>Cómo llegar</Text>
        </Pressable>
        <Pressable onPress={() => { elegirLugar(p.id); router.push(`/mapa?lugar=${p.id}`); }} accessibilityRole="button"
          style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 48,
            borderRadius: 16, borderWidth: 1, borderColor: color.riel, backgroundColor: color.tarjeta }}>
          <Ionicons name="map-outline" size={20} color={color.bosque} />
          <Text style={{ color: color.bosque, fontWeight: '800', fontSize: 15 }}>Ver en el mapa</Text>
        </Pressable>
      </View>

      <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto, marginTop: 8 }} accessibilityRole="header">{p.tipo === 'parque' ? 'Aves del parque' : 'Aves de este lugar'}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip texto="Las puedes ver ahora" activo={soloMes} onPress={() => setSoloMes(true)} />
        <Chip texto="Todo el año" activo={!soloMes} onPress={() => setSoloMes(false)} />
      </View>
      {todas.length === 0 && <Text style={{ fontSize: 17, color: color.textoSuave }}>Aún no hay registros abiertos de aves en este lugar.</Text>}
      {(p.superficie_ha ?? p.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA && (
        <Text style={{ fontSize: 15, color: color.textoSuave }}>Para cuidar a las aves amenazadas, en lugares chicos no mostramos cuáles se han visto.</Text>
      )}
      {todas.length > 0 && aves.length === 0 && <Text style={{ fontSize: 17, color: color.textoSuave }}>No hay registros de aves en esta época. Mira "Todo el año".</Text>}
    </View>
  );

  const pie = (
    <View style={{ marginTop: 16 }}>
      <Creditos>
        <LineaCredito texto={p.fuente === 'OpenStreetMap'
          ? 'Límites del lugar: © colaboradores de OpenStreetMap (licencia ODbL).'
          : 'Límites del lugar: Biblioteca del Congreso Nacional (uso libre citando la fuente).'} />
        <LineaCredito texto="Qué aves hay y cuándo: registros de GBIF con licencia CC0 o CC BY 4.0." />
        {ficha?.foto && <LineaCredito texto={`Foto: ${ficha.foto.autor} · ${ficha.foto.licencia} · ${ficha.foto.fuente ?? ""}${ficha.foto.cambios ? ` (${ficha.foto.cambios})` : ""}`} />}
        {ficha?.descripcion && <LineaCredito texto={`Texto: Wikipedia${ficha.descripcion.titulo ? ` («${ficha.descripcion.titulo}»)` : ''} · ${ficha.descripcion.licencia}`} />}
      </Creditos>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: nombreSinTipo(p.nombre) }} />
      <FlatList
        data={aves}
        keyExtractor={(a) => a.especie.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={cabecera}
        ListFooterComponent={pie}
        renderItem={({ item }) => (
          <TarjetaAve especie={item.especie} vista={vistas.has(item.especie.id)} nivel={soloMes ? item.nivelMes : undefined} lugarId={p.id} />
        )}
      />
    </View>
  );
}
