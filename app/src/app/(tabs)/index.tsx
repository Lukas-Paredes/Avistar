// Inicio: "Aves de Chile". Tu progreso, buscador, colecciones de aves y regiones para explorar.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { Progreso } from '../../componentes/Tarjetas';
import { buscarEspecies, especie, especies, lugar, textoDe } from '../../datos';
import { COLECCIONES, especiesDeRegion, nombreCorto, PILOTO, slug } from '../../datos/explorar';
import { color, letra } from '../../tema';

function Camino({ icono, texto, onPress }: { icono: keyof typeof Ionicons.glyphMap; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Explorar aves ${texto.toLowerCase()}`}
      style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 16, paddingVertical: 16, alignItems: 'center', gap: 8,
        borderWidth: 1, borderColor: color.borde }}>
      <View style={{ backgroundColor: color.bosqueClaro, borderRadius: 999, padding: 10 }}>
        <Ionicons name={icono} size={26} color={color.bosque} />
      </View>
      <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto, textAlign: 'center' }}>{texto}</Text>
    </Pressable>
  );
}

/** Ave del día: cambia cada día, entre las que tienen foto e historia. */
function AveDelDia() {
  const { vistas } = useEstado();
  // Del sur primero (zona piloto), con historia y, si hay, con foto.
  const delSur = COLECCIONES[0].ids();
  const candidatas = especies.filter((e) => textoDe(e.id) && delSur.has(e.id));
  const conFoto = candidatas.filter((e) => e.foto);
  const lista = conFoto.length ? conFoto : candidatas;
  const dia = Math.floor(Date.now() / 86400000);
  const e = lista[dia % lista.length];
  if (!e) return null;
  const dato = textoDe(e.id)!.resumen.split(/(?<=\.)\s/)[0];
  return (
    <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ave del día: ${e.nombre_comun}. ${dato}`}
      style={{ marginHorizontal: 16, marginTop: 12, backgroundColor: color.tarjeta, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: color.borde }}>
      <FotoAve especie={e} vista={vistas.has(e.id)} alto={190} redondeo={0} atenuar={false} />
      <View style={{ padding: 14, gap: 4 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: color.tierra, letterSpacing: 1 }}>AVE DEL DÍA</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }}>{e.nombre_comun}</Text>
        <Text style={{ fontSize: 16, color: color.textoSuave, lineHeight: 22 }} numberOfLines={3}>{dato}</Text>
      </View>
    </Pressable>
  );
}

const contar = (ids: Set<string>, vistas: Set<string>) => [...ids].filter((id) => vistas.has(id)).length;

function Titulo({ texto, accion, onPress }: { texto: string; accion?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 20, marginBottom: 10 }}>
      <Text style={{ fontSize: letra.grande, fontWeight: '800', color: color.texto }} accessibilityRole="header">{texto}</Text>
      {accion && (
        <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}>
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 15 }}>{accion}</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function Inicio() {
  const arriba = useSafeAreaInsets().top;
  const { vistas, avistamientos } = useEstado();
  const [q, setQ] = useState('');
  const resultados = useMemo(() => (q.trim().length >= 2 ? buscarEspecies(q).slice(0, 8) : []), [q]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Portada */}
      <View style={{ backgroundColor: color.bosque, paddingTop: arriba + 24, paddingHorizontal: 20, paddingBottom: 24, gap: 14,
        borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '600' }}>Bienvenido a las</Text>
        <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800', lineHeight: 42, marginTop: -8 }} accessibilityRole="header">Aves de Chile</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <Text style={{ color: '#fff', fontSize: 56, fontWeight: '800', lineHeight: 60 }}>{vistas.size}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 18, marginBottom: 8 }}>de {especies.length} aves vistas</Text>
        </View>
        <Progreso vistas={vistas.size} total={especies.length} claro sinTexto />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12 }}>
          <Ionicons name="search" size={20} color={color.textoSuave} />
          <TextInput value={q} onChangeText={setQ} placeholder="Busca un ave: chucao, cóndor…" placeholderTextColor={color.textoSuave}
            accessibilityLabel="Buscar un ave" style={{ flex: 1, fontSize: letra.normal, paddingVertical: 12, color: color.texto }} />
        </View>
        {resultados.map((e) => (
          <Pressable key={e.id} onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={e.nombre_comun}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 6 }}>
            <View style={{ width: 48 }}><FotoAve especie={e} vista={vistas.has(e.id)} alto={48} redondeo={8} /></View>
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 }}>{e.nombre_comun}</Text>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </Pressable>
        ))}
      </View>

      {/* Explorador de aves */}
      <Titulo texto="Explorador de aves" />
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16 }}>
        <Camino icono="leaf" texto="Por parque" onPress={() => router.push('/buscar-parque')} />
        <Camino icono="map" texto="Por región" onPress={() => router.navigate('/parques')} />
        <Camino icono="book" texto="Todas las aves" onPress={() => router.navigate('/album')} />
      </View>
      <AveDelDia />

      {/* Colecciones */}
      <Titulo texto="Colecciones" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {COLECCIONES.map((c) => {
          const ids = c.ids();
          const muestra = [...ids].map((id) => especie(id)!).filter(Boolean).sort((a, b) => Number(!!b.foto) - Number(!!a.foto)).slice(0, 3);
          return (
            <Pressable key={c.id} onPress={() => router.push(`/coleccion/${c.id}`)} accessibilityRole="button"
              accessibilityLabel={`${c.titulo}. ${contar(ids, vistas)} de ${ids.size} aves vistas`}
              style={{ width: 230, backgroundColor: color.tarjeta, borderRadius: 18, padding: 12, gap: 8, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {muestra.map((e) => <View key={e.id} style={{ flex: 1 }}><FotoAve especie={e} vista={vistas.has(e.id)} alto={64} redondeo={10} /></View>)}
              </View>
              <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }}>{c.titulo}</Text>
              <Text style={{ fontSize: 14, color: color.textoSuave }} numberOfLines={2}>{c.detalle}</Text>
              <Progreso vistas={contar(ids, vistas)} total={ids.size} />
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Regiones de la zona piloto */}
      <Titulo texto="Parques del sur" accion="Todas las regiones" onPress={() => router.navigate('/parques')} />
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        {PILOTO.map((r) => {
          const ids = especiesDeRegion(r);
          return (
            <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button"
              accessibilityLabel={`${nombreCorto(r)}. ${contar(ids, vistas)} de ${ids.size} aves vistas`}
              style={{ backgroundColor: color.tarjeta, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: color.texto }}>{nombreCorto(r)}</Text>
                <Ionicons name="chevron-forward" size={22} color={color.bosque} />
              </View>
              <Progreso vistas={contar(ids, vistas)} total={ids.size} />
            </Pressable>
          );
        })}
      </View>

      {/* Tus anotaciones */}
      {avistamientos.length > 0 && (
        <>
          <Titulo texto="Tus últimas aves" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {avistamientos.slice(0, 10).map((a) => {
              const e = especie(a.especie);
              if (!e) return null;
              return (
                <Pressable key={a.id} onPress={() => router.push(`/compartir/${a.id}`)} accessibilityRole="button"
                  accessibilityLabel={`${e.nombre_comun}. Compartir`} style={{ width: 130, gap: 4 }}>
                  <FotoAve especie={e} vista alto={100} />
                  <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{e.nombre_comun}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>{a.lugar ? lugar(a.lugar)?.properties.nombre : 'Otro sector'}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      <Pressable onPress={() => router.push('/creditos')} accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 28, minHeight: 44 }}>
        <Ionicons name="information-circle-outline" size={18} color={color.textoSuave} />
        <Text style={{ color: color.textoSuave, fontSize: 15 }}>Créditos y privacidad</Text>
      </Pressable>
    </ScrollView>
  );
}
