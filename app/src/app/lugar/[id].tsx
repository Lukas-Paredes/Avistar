// Ficha de un parque: foto, descripción corta, entradas y su álbum de aves.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Linking, Pressable, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { Creditos, LineaCredito } from '../../componentes/Creditos';
import { FotoLugar, Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { lugar, MESES, mesActual, SENSIBLE_MIN_HA } from '../../datos';
import { enlaceEntradas } from '../../datos/entradas';
import { avesDelLugar, fichaLugar, nombreCorto, regionesDe } from '../../datos/explorar';
import { color } from '../../tema';

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }}
      style={{ paddingHorizontal: 16, minHeight: 40, justifyContent: 'center', borderRadius: 999,
        backgroundColor: activo ? color.bosque : color.tarjeta, borderWidth: 1, borderColor: activo ? color.bosque : color.borde }}>
      <Text style={{ color: activo ? '#fff' : color.texto, fontWeight: '700', fontSize: 15 }}>{texto}</Text>
    </Pressable>
  );
}

export default function Parque() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas, elegirLugar } = useEstado();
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

  const cabecera = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={{ marginHorizontal: -16, marginTop: -16 }}>
        <FotoLugar lugar={l} alto={220} sinTexto />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: 'rgba(15,35,25,0.55)' }}>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }} accessibilityRole="header">{p.nombre}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>{p.categoria_fuente ?? p.tipo} · {regionesDe(l).map(nombreCorto).join(' y ')}</Text>
        </View>
      </View>
      {todas.length > 0 && <Progreso vistas={nVistas} total={todas.length} />}

      {ficha?.descripcion && (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 17, lineHeight: 25, color: color.texto }} numberOfLines={leerMas ? undefined : 3}>{ficha.descripcion.texto}</Text>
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
              borderRadius: 12, borderWidth: 2, borderColor: color.bosque, backgroundColor: color.tarjeta }}>
            <Ionicons name="ticket-outline" size={20} color={color.bosque} />
            <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 16 }}>Entradas y horarios</Text>
          </Pressable>
        )}
        <Pressable onPress={() => { elegirLugar(p.id); router.navigate('/mapa'); }} accessibilityRole="button" accessibilityLabel="Ver en el mapa"
          style={{ width: 52, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 2, borderColor: color.bosque, backgroundColor: color.tarjeta }}>
          <Ionicons name="map" size={22} color={color.bosque} />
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
      <Stack.Screen options={{ title: p.nombre.replace(/^(Parque Nacional|Reserva Nacional|Monumento Natural|Santuario de la Naturaleza) /, '') }} />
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
