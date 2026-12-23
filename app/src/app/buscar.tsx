// Explorador: buscar un ave o un lugar, colecciones en baldosas con foto, regiones con foto y el resto de Chile.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useUbicacion } from '../almacen/Ubicacion';
import { BotonCercania } from '../componentes/Cercania';
import { textoDistancia } from '../datos/geo';
import { Lamina } from '../componentes/Lamina';
import { Text } from '../componentes/Texto';
import { buscarEspecies, buscarLugares, especie, especies, fuenteFoto } from '../datos';
import type { Especie } from '../datos/tipos';
import { gruposDeBusqueda } from '../datos/busqueda';
import {
  COLECCIONES, especiesDeRegion, fichaLugar, lugarDePortada, lugaresDeRegion, nombreCorto, PILOTO, REGIONES, slug,
} from '../datos/explorar';
import { FOTOS_LUGARES } from '../datos/reales/lugares_fotos.generado';
import { color } from '../tema';
import { t as tr } from '../i18n';
import { claveFoto } from '../componentes/claveFoto';

const fotoDeLugar = (id?: string) => {
  const a = id ? fichaLugar(id)?.foto?.archivo : undefined;
  return a?.startsWith('local:') ? FOTOS_LUGARES[a.slice(6)] : a ? { uri: a } : undefined;
};

/** Una foto distinta para cada colección: un ave habitual del sur, con foto y no sensible. */
const portadasColecciones = (() => {
  let hecho: Record<string, Especie | undefined> | undefined;
  return () => {
    if (hecho) return hecho;
    const usadas = new Set<string>();
    hecho = {};
    for (const c of COLECCIONES) {
      // Una foto no revela dónde está el ave, así que aquí también sirven las amenazadas (van al final).
      const lista = [...c.ids()].map((id) => especie(id)).filter((e): e is Especie => !!e?.foto);
      const peso = (e: Especie) => (e.zona_piloto === 'habitual' ? 0 : 1) + (e.sensible ? 2 : 0);
      lista.sort((x, y) => peso(x) - peso(y));
      const e = lista.find((x) => !usadas.has(x.id)) ?? lista[0];
      if (e) usadas.add(e.id);
      hecho[c.id] = e;
    }
    return hecho;
  };
})();

/** Colección como baldosa con foto, en grilla de dos (como las portadas de una guía). */
function Baldosa({ titulo, cuenta, ave, onPress }: { titulo: string; cuenta: number; ave?: Especie; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(`${titulo}, ${cuenta} aves`)}
      style={{ width: '48.5%', height: 64, flexDirection: 'row', alignItems: 'center', borderRadius: 14, overflow: 'hidden', backgroundColor: color.tarjeta,
        borderWidth: 1, borderColor: color.borde }}>
      <View style={{ width: 64, height: 64, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
        {ave ? <Image source={fuenteFoto(ave)} recyclingKey={claveFoto(fuenteFoto(ave))} style={{ width: 64, height: 64 }} contentFit="cover" />
          : <Ionicons name="albums" size={24} color={color.acentoClaro} />}
      </View>
      <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: '800', color: color.texto }} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>{titulo}</Text>
        <Text style={{ fontSize: 12, color: color.textoSuave }}>{cuenta} aves</Text>
      </View>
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
  const [verResto, setVerResto] = useState(false);
  const { distancias } = useUbicacion();
  const kmRegion = (r: string) => (distancias ? Math.min(...lugaresDeRegion(r).map((l) => distancias.get(l.properties.id) ?? Infinity)) : 0);
  // Con tu ubicación, también el resto de Chile va de la región más cercana a la más lejana.
  const resto = REGIONES.filter((r) => !PILOTO.includes(r) && lugaresDeRegion(r).length > 0)
    .map((r) => ({ r, km: kmRegion(r) })).sort((a, b) => a.km - b.km).map((x) => x.r);
  // Las 3 regiones del sur son las protagonistas: con tu ubicación, la más cercana primero.
  const protas = PILOTO.map((r) => ({
    r, km: distancias ? Math.min(...lugaresDeRegion(r).map((l) => distancias.get(l.properties.id) ?? Infinity)) : undefined,
  })).sort((a, b) => (a.km ?? 0) - (b.km ?? 0));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 14 }}>
        <Ionicons name="search" size={20} color={color.textoSuave} />
        <TextInput value={q} onChangeText={setQ} placeholder={tr('Chucao, Puyehue, humedal…')} placeholderTextColor={color.textoSuave}
          accessibilityLabel={tr('Buscar un ave o un lugar')} style={{ flex: 1, fontSize: 16, paddingVertical: 13, color: color.texto }} />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel={tr('Borrar búsqueda')} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="close-circle" size={20} color={color.textoSuave} />
          </Pressable>
        )}
      </View>

      {buscando ? (
        <>
          {sitios.length > 0 && <Titulo texto="Lugares" />}
          {sitios.map((l) => (
            <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
              accessibilityLabel={tr(l.properties.nombre)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.tarjeta, borderRadius: 16, padding: 8, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: color.osc }}>
                {fotoDeLugar(l.properties.id) && <Image source={fotoDeLugar(l.properties.id)} recyclingKey={claveFoto(fotoDeLugar(l.properties.id))} style={{ width: 56, height: 56 }} contentFit="cover" />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={2}>{l.properties.nombre}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>
                  {nombreCorto(l.properties.region.split(',')[0])}{distancias?.has(l.properties.id) ? ` · ${textoDistancia(distancias.get(l.properties.id)!)}` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={color.bosque} />
            </Pressable>
          ))}
          {aves.length > 0 && <Titulo texto="Aves" />}
          {gruposDeBusqueda(q).length > 0 && (
            <Text style={{ fontSize: 14, color: color.textoSuave, marginTop: -4 }}>
              Incluye {gruposDeBusqueda(q).map((g) => g.nombre.toLowerCase()).join(' y ')}.
            </Text>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {aves.map((e) => <View key={e.id} style={{ width: '47%', flexGrow: 1 }}><Lamina especie={e} /></View>)}
          </View>
          {aves.length === 0 && sitios.length === 0 && <Text style={{ fontSize: 16, color: color.textoSuave }}>No encontramos nada con ese nombre.</Text>}
        </>
      ) : (
        <>
          <Titulo texto="Elige una región" />
          <Text style={{ fontSize: 14, color: color.textoSuave, marginTop: -8 }}>
            {distancias ? 'La más cercana a ti primero.' : 'Partimos por el sur: La Araucanía, Los Ríos y Los Lagos.'}
          </Text>
          {protas.map(({ r, km }) => {
            const f = fotoDeLugar(lugarDePortada(r)?.properties.id);
            const n = lugaresDeRegion(r).length;
            const ids = especiesDeRegion(r);
            return (
              <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button"
                accessibilityLabel={tr(`${nombreCorto(r)}, ${n} sitios de avistamiento, ${ids.size} aves${km != null ? `, ${textoDistancia(km)}` : ''}`)}
                style={({ pressed }) => ({ height: 168, borderRadius: 22, overflow: 'hidden', backgroundColor: color.osc, opacity: pressed ? 0.9 : 1 })}>
                {f && <Image source={f} recyclingKey={claveFoto(f)} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />}
                {km != null && (
                  <View style={{ position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.tarjeta,
                    borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 }}>
                    <Ionicons name="navigate" size={13} color={color.bosque} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: color.bosque }}>{km < 0.05 ? 'Estás aquí' : textoDistancia(km)}</Text>
                  </View>
                )}
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: `${color.osc}D9` }}>
                  <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF' }}>{nombreCorto(r)}</Text>
                  <Text style={{ fontSize: 13, color: '#FFFFFF' }}>{ids.size} aves · {n} sitios de avistamiento</Text>
                </View>
              </Pressable>
            );
          })}
          <BotonCercania texto="Ordenar por cercanía" />
          <Pressable onPress={() => router.push('/buscar-parque')} accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
            <Ionicons name="leaf-outline" size={18} color={color.bosque} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.bosque }}>{distancias ? 'Ver los lugares más cercanos' : 'Buscar un parque, reserva o humedal'}</Text>
          </Pressable>

          <Titulo texto="Colecciones" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
            {COLECCIONES.map((c) => (
              <Baldosa key={c.id} titulo={c.titulo} cuenta={c.ids().size} ave={portadasColecciones()[c.id]} onPress={() => router.push(`/coleccion/${c.id}`)} />
            ))}
            <Baldosa titulo="Todas las aves" cuenta={especies.length} ave={especie('scelorchilus-rubecula')} onPress={() => router.push('/coleccion/todas')} />
          </View>

          <Pressable onPress={() => setVerResto(!verResto)} accessibilityRole="button" accessibilityState={{ expanded: verResto }}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: 6, paddingHorizontal: 14, borderRadius: 16,
              backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>Resto de Chile</Text>
              <Text style={{ fontSize: 13, color: color.textoSuave }}>{resto.length} regiones más</Text>
            </View>
            <Ionicons name={verResto ? 'chevron-up' : 'chevron-down'} size={22} color={color.bosque} />
          </Pressable>
          {verResto && resto.map((r) => {
            const n = lugaresDeRegion(r).length;
            const ids = especiesDeRegion(r);
            const v = [...ids].filter((id) => vistas.has(id)).length;
            return (
              <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button"
                accessibilityLabel={tr(`${nombreCorto(r)}, ${n} sitios de avistamiento, ${v} de ${ids.size} aves vistas`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderBottomWidth: 1, borderColor: color.borde }}>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: color.texto }}>{nombreCorto(r)}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>
                  {distancias ? `${textoDistancia(kmRegion(r))} · ` : ''}{ids.size} aves · {n} {n === 1 ? 'sitio de avistamiento' : 'sitios de avistamiento'}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={color.bosque} />
              </Pressable>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
