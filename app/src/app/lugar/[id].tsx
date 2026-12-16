// Ficha de un parque: foto, descripción corta, entradas y su álbum de aves.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useMisFotos } from '../../almacen/MisFotos';
import { Canto } from '../../componentes/Canto';
import { FotoSinCorte } from '../../componentes/FotoSinCorte';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { nombreSinTipo } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { textoDistancia } from '../../datos/geo';
import type { Lugar } from '../../datos/tipos';
import { Creditos, LineaCredito } from '../../componentes/Creditos';
import { FotoLugar, Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { fuenteFoto, lugar, MESES, mesActual, proporcionFoto, SENSIBLE_MIN_HA } from '../../datos';
import { enlaceEntradas } from '../../datos/entradas';
import { avesDelLugar, type AveEnLugar, fichaLugar, nombreCorto, regionesDe, aveDePortadaDeLugar } from '../../datos/explorar';
import { comoLlegar, TIPO_LUGAR as TIPO } from '../../componentes/Cercania';
import { color } from '../../tema';
import { pasito } from '../../almacen/Preferencias';

const NIVEL: Record<string, string> = { muy_probable: 'Muy probable', a_veces: 'A veces', rara: 'Rara' };

/** Tarjeta grande de un ave que se pasa de lado dentro del parque: foto, nombre, cuándo, canto y marcar. */
function TarjetaAveDeLado({ a, lugarId, ancho, mes, vista, miFoto }: { a: AveEnLugar; lugarId: string; ancho: number; mes: number; vista: boolean; miFoto?: string }) {
  const e = a.especie;
  const foto = miFoto ? { uri: miFoto } : fuenteFoto(e);
  const cuando = a.nivelMes ? `${NIVEL[a.nivelMes]} en ${MESES[mes - 1].toLowerCase()}` : 'Difícil este mes';
  return (
    <View style={{ width: ancho, borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
      <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ver ficha de ${e.nombre_comun}`}>
        {foto && <FotoSinCorte source={foto} proporcion={miFoto ? undefined : proporcionFoto(e.id)} style={{ width: '100%', height: 230 }} />}
      </Pressable>
      <View style={{ padding: 12, gap: 8 }}>
        <View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} numberOfLines={1}>{e.nombre_comun}</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: a.nivelMes ? color.bosque : color.textoSuave }}>{vista ? '✓ Ya la viste · ' : ''}{cuando}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {e.sonido && <Canto sonido={e.sonido} nombre={e.nombre_comun} />}
          <Pressable onPress={() => router.push(`/anotar?especie=${e.id}&lugar=${lugarId}`)} accessibilityRole="button" accessibilityLabel={`Marcar avistamiento de ${e.nombre_comun}`}
            style={{ flex: 1, minHeight: 64, borderRadius: 16, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
            <Ionicons name="add" size={20} color={color.acentoTexto} />
            <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }} numberOfLines={1}>Marcar</Text>
          </Pressable>
        </View>
        <Text style={{ fontSize: 12, color: color.textoSuave }} numberOfLines={1}>{miFoto ? 'Tu foto' : e.foto ? `Foto: ${e.foto.autor}, ${e.foto.licencia}` : ''}</Text>
      </View>
    </View>
  );
}

export default function Parque() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas, elegirLugar } = useEstado();
  const { distancias } = useUbicacion();
  const [verTodas, setVerTodas] = useState(false);
  const [leerMas, setLeerMas] = useState(false);
  const misFotos = useMisFotos();
  const ancho = useWindowDimensions().width;
  const l = lugar(id);
  useEffect(() => { pasito('parque'); }, []);
  if (!l) return <Text>No encontramos este lugar.</Text>;
  const p = l.properties;
  const mes = mesActual();
  // En lugares chicos no se muestran aves sensibles o amenazadas (igual que en el resto de la app).
  const chico = (p.superficie_ha ?? p.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA;
  const todas = avesDelLugar(p.id, mes).filter((a) => !(chico && a.especie.sensible));
  // Fila de lado: las que se pueden ver este mes, con foto. Si no hay, las de todo el año.
  const conFoto = todas.filter((a) => a.especie.foto || misFotos[a.especie.id]);
  const delMes = conFoto.filter((a) => a.nivelMes === 'muy_probable' || a.nivelMes === 'a_veces');
  const fila = (delMes.length ? delMes : conFoto).slice(0, 30);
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
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 16, color: color.texto }}>
            <Text style={{ fontWeight: '800' }}>{todas.length} aves</Text> registradas aquí. En {MESES[mes - 1].toLowerCase()}: {conteo.muy_probable} muy probables y {conteo.a_veces} a veces.
          </Text>
          <Progreso vistas={nVistas} total={todas.length} />
        </View>
      )}

      {ficha?.descripcion && (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 16, lineHeight: 23, color: color.texto }} numberOfLines={leerMas ? undefined : 3}>{ficha.descripcion.texto}</Text>
          <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' }}>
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
      <Pressable onPress={() => router.push(`/identificar?lugar=${p.id}`)} accessibilityRole="button" accessibilityLabel="¿Qué ave es? La escuché, la vi o sé su nombre"
        style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 64, borderRadius: 20, backgroundColor: color.osc, paddingHorizontal: 14 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: color.acentoTexto }}>?</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 17 }}>¿Qué ave es?</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>La escuché · La vi · Sé su nombre</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
      </Pressable>
      <Pressable onPress={() => router.push(`/terreno/${p.id}`)} accessibilityRole="button" accessibilityLabel="Modo terreno: las 10 aves más probables, marcar con un toque"
        style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 52, borderRadius: 999, backgroundColor: color.osc }}>
        <Ionicons name="binoculars-outline" size={20} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>Estoy aquí: modo terreno</Text>
      </Pressable>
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
          <Text style={{ color: color.bosque, fontWeight: '800', fontSize: 15 }}>Mapa (beta)</Text>
        </Pressable>
      </View>

      <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto, marginTop: 8 }} accessibilityRole="header">Qué aves puedes ver</Text>
      {fila.length > 0 && (
        <Text style={{ fontSize: 15, color: color.textoSuave, marginTop: -6 }}>
          {delMes.length ? `Las que se ven en ${MESES[mes - 1].toLowerCase()}. Pasa de lado.` : 'Las registradas aquí durante el año. Pasa de lado.'}
        </Text>
      )}
      {todas.length === 0 && <Text style={{ fontSize: 17, color: color.textoSuave }}>Aún no hay registros abiertos de aves en este lugar.</Text>}
      {chico && (
        <Text style={{ fontSize: 15, color: color.textoSuave }}>Para cuidar a las aves amenazadas, en lugares chicos no mostramos cuáles se han visto.</Text>
      )}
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
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {cabecera}
        {fila.length > 0 && (
          <FlatList
            data={fila}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(a) => a.especie.id}
            style={{ marginHorizontal: -16 }}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            snapToInterval={Math.round(ancho * 0.78) + 12}
            decelerationRate="fast"
            initialNumToRender={3}
            renderItem={({ item: a }) => <TarjetaAveDeLado a={a} lugarId={p.id} ancho={Math.round(ancho * 0.78)} mes={mes} vista={vistas.has(a.especie.id)} miFoto={misFotos[a.especie.id]} />}
          />
        )}
        {todas.length > 0 && (
          <Pressable onPress={() => setVerTodas(!verTodas)} accessibilityRole="button" accessibilityState={{ expanded: verTodas }}
            style={{ marginTop: 16, minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: color.riel, backgroundColor: color.tarjeta,
              flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: color.texto }}>Todas las aves de este lugar ({todas.length})</Text>
            <Ionicons name={verTodas ? 'chevron-up' : 'chevron-down'} size={20} color={color.textoSuave} />
          </Pressable>
        )}
        {verTodas && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            {todas.map((a) => (
              <View key={a.especie.id} style={{ width: (ancho - 32 - 12) / 2 }}>
                <TarjetaAve especie={a.especie} vista={vistas.has(a.especie.id)} nivel={a.nivelMes} lugarId={p.id} />
              </View>
            ))}
          </View>
        )}
        {pie}
      </ScrollView>
    </View>
  );
}
