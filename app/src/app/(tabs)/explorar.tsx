// Explorador: buscar un ave o un lugar, colecciones en chips, regiones con foto y el resto de Chile.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { buscarEspecies, buscarLugares } from '../../datos';
import {
  COLECCIONES, especiesDeRegion, fichaLugar, lugarDePortada, lugaresDeRegion, nombreCorto, PILOTO, REGIONES, slug,
} from '../../datos/explorar';
import { FOTOS_LUGARES } from '../../datos/reales/lugares_fotos.generado';
import { color } from '../../tema';

const fotoDeLugar = (id?: string) => {
  const a = id ? fichaLugar(id)?.foto?.archivo : undefined;
  return a?.startsWith('local:') ? FOTOS_LUGARES[a.slice(6)] : a ? { uri: a } : undefined;
};

export function Chip({ texto, activo, onPress }: { texto: string; activo?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!activo }}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 99,
        backgroundColor: activo ? color.activo : color.tarjeta, borderWidth: activo ? 0 : 1, borderColor: color.riel }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: activo ? color.activoTexto : color.texto }}>{texto}</Text>
    </Pressable>
  );
}

function Titulo({ texto }: { texto: string }) {
  return <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto, marginTop: 6 }} accessibilityRole="header">{texto}</Text>;
}

export default function Explorar() {
  const { vistas } = useEstado();
  const [q, setQ] = useState('');
  const buscando = q.trim().length >= 2;
  const aves = useMemo(() => (buscando ? buscarEspecies(q).slice(0, 30) : []), [q, buscando]);
  const sitios = useMemo(() => (buscando ? buscarLugares(q).slice(0, 8) : []), [q, buscando]);
  const resto = REGIONES.filter((r) => !PILOTO.includes(r) && lugaresDeRegion(r).length > 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 14 }}>
        <Ionicons name="search" size={20} color={color.textoSuave} />
        <TextInput value={q} onChangeText={setQ} placeholder="Chucao, Puyehue, humedal…" placeholderTextColor={color.textoSuave}
          accessibilityLabel="Buscar un ave o un lugar" style={{ flex: 1, fontSize: 16, paddingVertical: 13, color: color.texto }} />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Borrar búsqueda" style={{ padding: 6 }}>
            <Ionicons name="close-circle" size={20} color={color.textoSuave} />
          </Pressable>
        )}
      </View>

      {buscando ? (
        <>
          {sitios.length > 0 && <Titulo texto="Lugares" />}
          {sitios.map((l) => (
            <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
              accessibilityLabel={l.properties.nombre}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.tarjeta, borderRadius: 16, padding: 8, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: color.osc }}>
                {fotoDeLugar(l.properties.id) && <Image source={fotoDeLugar(l.properties.id)} style={{ width: 56, height: 56 }} contentFit="cover" />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={2}>{l.properties.nombre}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{nombreCorto(l.properties.region.split(',')[0])}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={color.bosque} />
            </Pressable>
          ))}
          {aves.length > 0 && <Titulo texto="Aves" />}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {aves.map((e) => <View key={e.id} style={{ width: '47%', flexGrow: 1 }}><TarjetaAve especie={e} vista={vistas.has(e.id)} /></View>)}
          </View>
          {aves.length === 0 && sitios.length === 0 && <Text style={{ fontSize: 16, color: color.textoSuave }}>No encontramos nada con ese nombre.</Text>}
        </>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip texto="Todas" activo onPress={() => router.push('/coleccion/todas')} />
            {COLECCIONES.map((c) => <Chip key={c.id} texto={c.titulo.replace(/^Aves (del?|de la) /, '')} onPress={() => router.push(`/coleccion/${c.id}`)} />)}
          </ScrollView>

          <Titulo texto="El sur" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {PILOTO.map((r) => {
              const f = fotoDeLugar(lugarDePortada(r)?.properties.id);
              const n = lugaresDeRegion(r).length;
              return (
                <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button" accessibilityLabel={`${nombreCorto(r)}, ${n} lugares`}
                  style={{ width: 200, height: 120, borderRadius: 18, overflow: 'hidden', backgroundColor: color.osc }}>
                  {f && <Image source={f} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />}
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: `${color.osc}D9` }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{nombreCorto(r)}</Text>
                    <Text style={{ fontSize: 12, color: '#FFFFFF' }}>{n} lugares</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable onPress={() => router.push('/buscar-parque')} accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
            <Ionicons name="leaf-outline" size={18} color={color.bosque} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.bosque }}>Ver todos los parques, reservas y humedales</Text>
          </Pressable>

          <Titulo texto="Resto de Chile" />
          {resto.map((r) => {
            const ids = especiesDeRegion(r);
            const v = [...ids].filter((id) => vistas.has(id)).length;
            const n = lugaresDeRegion(r).length;
            return (
              <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button"
                accessibilityLabel={`${nombreCorto(r)}, ${n} lugares, ${v} de ${ids.size} aves vistas`}
                style={{ backgroundColor: color.tarjeta, borderRadius: 18, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>{nombreCorto(r)}</Text>
                    <Text style={{ fontSize: 13, color: color.textoSuave }}>{n} {n === 1 ? 'lugar' : 'lugares'}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={22} color={color.bosque} />
                </View>
                {ids.size > 0 && <Progreso vistas={v} total={ids.size} />}
              </Pressable>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
