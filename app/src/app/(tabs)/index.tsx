// Explorar (etapa 1 de la fórmula): buscador + Mapa, historias, "Cerca de ti" con parques que pasan de lado,
// aves del mes, desafío del mes, ave incógnita del día y regiones. Pocas cifras, muchas fotos.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { marcarHistoria, useHistoriasAbiertas } from '../../almacen/Historias';
import { useUbicacion } from '../../almacen/Ubicacion';
import { Anillo } from '../../componentes/Anillo';
import { BotonCercania, nombreSinTipo, TIPO_LUGAR } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { FotoLugar } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { especies, lugaresVisibles, MESES, mesActual } from '../../datos';
import { textoDistancia } from '../../datos/geo';
import {
  avesCercaEsteMes, avesDelLugar, avesParaVerAhora, esDestacado, fichaLugar, lugaresDelSur, nombreCorto, PILOTO, regionDe, slug, subzonaDe,
} from '../../datos/explorar';
import type { Especie, Lugar } from '../../datos/tipos';
import { prefsListas, leerPrefs, cambiarPrefs, usePrefs } from '../../almacen/Preferencias';
import { programarAvisos } from '../../almacen/Avisos';
import { despedidas, llegadas, semana } from '../../datos/temporada';
import { Chucao } from '../../componentes/chucao/Chucao';
import { hoy, nivelDe, useJuegos } from '../../almacen/Juegos';
import { color } from '../../tema';

function Seccion({ texto, accion, onPress }: { texto: string; accion?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 24, marginBottom: 10 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto, flex: 1 }} accessibilityRole="header">{texto}</Text>
      {accion && (
        <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 14 }}>{accion}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Frase de la estación (hemisferio sur), según el mes. Diciembre a febrero es verano. */
const ESTACIONES = [
  { titulo: 'Verano en el sur', frase: 'Llegaron las aves que pasan el verano aquí' },
  { titulo: 'Otoño en el sur', frase: 'Las aves de verano se van al norte' },
  { titulo: 'Invierno en el sur', frase: 'Con menos hojas, el bosque se deja mirar' },
  { titulo: 'Primavera en el sur', frase: 'Época de cantos: muchas aves buscan pareja' },
];

const esDestacadoOParque = (l: Lugar) => l.properties.tipo === 'parque' || esDestacado(l);

/** "Tu salida de hoy": solo si marcaste algo hoy. */
function SalidaDeHoy() {
  const { avistamientos } = useEstado();
  const hoy = new Date().toDateString();
  const de = avistamientos.filter((a) => new Date(a.fecha).toDateString() === hoy);
  const aves = [...new Set(de.map((a) => a.especie))].map((id) => especies.find((e) => e.id === id)).filter(Boolean) as Especie[];
  if (!aves.length) return null;
  return (
    <Pressable onPress={() => router.navigate('/album')} accessibilityRole="button" accessibilityLabel={`Tu salida de hoy: ${aves.length} aves`}
      style={{ marginHorizontal: 16, marginTop: 16, padding: 14, borderRadius: 20, backgroundColor: color.osc, gap: 10 }}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: color.acentoClaro }}>TU SALIDA DE HOY</Text>
      <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>{aves.length === 1 ? '1 ave marcada' : `${aves.length} aves marcadas`}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {aves.slice(0, 6).map((e) => (
          <View key={e.id} style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' }}>
            <FotoAve especie={e} vista={false} alto={44} redondeo={22} atenuar={false} />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

type Historia = { clave: string; titulo: string; ave?: Especie; lugar?: Lugar };

export default function Inicio() {
  const arriba = useSafeAreaInsets().top;
  const { vistas, avistamientos } = useEstado();
  const { distancias } = useUbicacion();
  const abiertas = useHistoriasAbiertas();
  const mes = mesActual();
  const km = (l: Lugar) => distancias?.get(l.properties.id);
  const prefs = usePrefs();
  // Primera vez: bienvenida (una sola vez). Y cada vez que se abre: avisos de la semana con datos frescos.
  useEffect(() => {
    prefsListas.then(() => {
      if (!leerPrefs().bienvenida) router.push('/bienvenida');
      else programarAvisos(vistas);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Guarda (solo en el teléfono) cuál es tu lugar más cercano, para el aviso del fin de semana.
  useEffect(() => {
    if (!distancias) return;
    let id: string | null = null; let k = Infinity;
    for (const l of lugaresVisibles) { const d = distancias.get(l.properties.id) ?? Infinity; if (d < k && esDestacadoOParque(l)) { k = d; id = l.properties.id; } }
    if (id && leerPrefs().cercano?.id !== id) cambiarPrefs({ cercano: { id, km: Math.round(k) } });
  }, [distancias]);

  const { parques, humedales, historias } = useMemo(() => {
    const orden = (ls: Lugar[]) => (distancias ? ls.slice().sort((a, b) => (distancias.get(a.properties.id) ?? 1e9) - (distancias.get(b.properties.id) ?? 1e9)) : ls);
    // Sin ubicación: primero los de la región que elegiste en la bienvenida.
    const delSur = lugaresDelSur();
    const miRegion = prefs.region ? delSur.filter((l) => regionDe(l) === prefs.region) : [];
    const base = distancias ? lugaresVisibles : miRegion.length ? [...miRegion, ...delSur.filter((l) => !miRegion.includes(l))] : delSur;
    const parques = orden(base.filter((l) => l.properties.tipo === 'parque'));
    // Sin ubicación: un parque destacado del sur con foto.
    // Pasan de lado: parques nacionales y lugares destacados. Sin ubicación, primero los que tienen foto.
    const destacados = orden(base.filter((l) => l.properties.tipo !== 'parque' && esDestacado(l)));
    // Con ubicación: todos los lugares visibles (también humedales), del más cercano al más lejano, como en /cerca.
    const todos = distancias ? orden(base) : [...parques, ...destacados].sort((a, b) =>
      (miRegion.includes(b) ? 1 : 0) - (miRegion.includes(a) ? 1 : 0) || Number(!!fichaLugar(b.properties.id)?.foto) - Number(!!fichaLugar(a.properties.id)?.foto));
    const lista = todos.slice(0, 12);
    const parque = lista[0];
    const humedales = orden(base.filter((l) => l.properties.tipo === 'humedal')).slice(0, 3);

    // Historias: 3 aves muy probables cerca, 1 parque, 1 humedal y 1 ave que llega este mes. Nunca aves sensibles.
    const cerca = (distancias ? avesCercaEsteMes(distancias, mes) : []).filter((e) => !e.sensible && e.foto);
    const aves = (cerca.length >= 3 ? cerca : avesParaVerAhora(mes).filter((e) => !e.sensible && e.foto)).slice(0, 3);
    const llega = especies.find((e) => e.estatus === 'visitante_estival' && e.meses_presente?.includes(mes) && e.zona_piloto === 'habitual'
      && e.foto && !e.sensible && !aves.includes(e));
    // Historias: solo aves (las del mes cerca, más las que llegan por la temporada). Los lugares ya están en "Cerca de ti".
    // El resto rota cada semana, para que la portada no sea la misma todo el mes.
    const pozo = avesParaVerAhora(mes, 40).filter((e) => !e.sensible && e.foto && !aves.includes(e) && e !== llega);
    const corrida = pozo.length ? (semana() * 5) % pozo.length : 0;
    const masAves = [...pozo.slice(corrida), ...pozo.slice(0, corrida)];
    const historias: Historia[] = [...aves, ...(llega ? [llega] : []), ...masAves].slice(0, 7)
      .map((e) => ({ clave: `ave:${e.id}`, titulo: e.nombre_comun, ave: e }));
    return { parques: lista, humedales, historias };
  }, [distancias, mes, prefs.region]);

  const [pagina, setPagina] = useState(0);
  const parque = parques[Math.min(pagina, parques.length - 1)];
  const pager = useRef<FlatList<Lugar>>(null);
  const ancho = useWindowDimensions().width;
  const alVer = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    if (viewableItems[0]?.index != null) setPagina(viewableItems[0].index);
  }).current;
  const estacion = ESTACIONES[Math.floor((mes % 12) / 3)];
  // "Provincia de Llanquihue" (no "Cerca de Llanquihue", que se confunde con la ciudad).
  const sub = parques[0] && distancias ? subzonaDe(parques[0]) : null;
  const zona = parques[0] && distancias ? (sub ? `Provincia de ${sub}` : nombreCorto(regionDe(parques[0])))
    : prefs.region && PILOTO.includes(prefs.region) ? nombreCorto(prefs.region) : null;
  const delParque = parque ? avesDelLugar(parque.properties.id, mes).filter((a) => a.especie.foto && (a.nivelMes === 'muy_probable' || a.nivelMes === 'a_veces')) : [];
  // Primero las muy probables; si son pocas, se suman las que se ven a veces.
  const muyProb = delParque.filter((a) => a.nivelMes === 'muy_probable');
  const avesParque = muyProb.length >= 4 ? muyProb : delParque;
  // Aves de temporada: solo las que van y vienen (visitantes de verano o de invierno) y que están aquí este mes.
  const nuevas = useMemo(() => new Set(llegadas(mes).map((e) => e.id)), [mes]);
  const seVan = useMemo(() => new Set(despedidas(mes).map((e) => e.id)), [mes]);
  const temporada = useMemo(() => especies.filter((e) => (e.estatus === 'visitante_estival' || e.estatus === 'visitante_invernal')
    && e.meses_presente?.includes(mes) && (e.zona_piloto === 'habitual' || e.zona_piloto === 'ocasional') && e.foto && !e.sensible)
    .sort((a, b) => Number(nuevas.has(b.id) || seVan.has(b.id)) - Number(nuevas.has(a.id) || seVan.has(a.id))), [mes, nuevas, seVan]);

  const juegos = useJuegos();
  const nivel = nivelDe(juegos.puntos);
  const hayNovedad = !juegos.dias[hoy()];

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
    {/* Franja fija bajo la hora del teléfono: lo que sube al deslizar no queda detrás de la hora (como Instagram). */}
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: arriba, backgroundColor: color.fondo, zIndex: 10, elevation: 10 }} />
    <ScrollView style={{ flex: 1, marginTop: arriba }} contentContainerStyle={{ paddingBottom: 16, paddingTop: 8 }}>
      {/* Título, zona y configuración */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Chucao tamano={40} tinta={color.bosque} borde={color.fondo} etiqueta="Avistar" />
            <Text style={{ fontSize: 30, fontWeight: '800', color: color.texto }} accessibilityRole="header">Explorar</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={14} color={color.textoSuave} />
            <Text style={{ fontSize: 14, color: color.textoSuave }}>{zona ?? 'Sur de Chile'}</Text>
          </View>
        </View>
        {/* Tu perfil: nivel, juego del día, avisos y misiones. El puntito avisa si hay algo nuevo (sin números que presionen). */}
        <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button"
          accessibilityLabel={`Tu perfil, nivel ${nivel.n}${hayNovedad ? '. Hay algo nuevo' : ''}`}
          style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="person" size={24} color="#FFFFFF" />
          <View style={{ position: 'absolute', bottom: -3, right: -3, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 4, backgroundColor: color.acento, borderWidth: 2, borderColor: color.fondo, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: color.acentoTexto }}>{nivel.n}</Text>
          </View>
          {hayNovedad && <View style={{ position: 'absolute', top: 0, right: 0, width: 13, height: 13, borderRadius: 7, backgroundColor: '#D9483B', borderWidth: 2, borderColor: color.fondo }} />}
        </Pressable>
      </View>

      {/* Buscador y mapa */}
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 14 }}>
        <Pressable onPress={() => router.push('/buscar')} accessibilityRole="search" accessibilityLabel="Buscar un ave o un lugar"
          style={{ flex: 1, minHeight: 52, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, backgroundColor: color.tarjeta,
            flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
          <Ionicons name="search" size={20} color={color.textoSuave} />
          <Text style={{ fontSize: 16, color: color.textoSuave }}>Buscar un ave o un lugar</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/mapa')} accessibilityRole="button" accessibilityLabel="Ver el mapa"
          style={{ minHeight: 52, paddingHorizontal: 18, borderRadius: 999, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>Mapa <Text style={{ fontSize: 11, fontWeight: '800', color: color.acentoClaro }}>BETA</Text></Text>
        </Pressable>
      </View>

      {/* ¿Qué ave es?: la pregunta de terreno. Sin IA: parque + mes + lo que oíste o viste. */}
      <Pressable onPress={() => router.push('/identificar')} accessibilityRole="button" accessibilityLabel="¿Qué ave es? La escuché, la vi o sé su nombre"
        style={{ marginHorizontal: 16, marginTop: 14, flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 72, borderRadius: 20, backgroundColor: color.osc, paddingHorizontal: 14 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: color.acentoTexto }}>?</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>¿Qué ave es?</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>La escuché · La vi · Sé su nombre</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
      </Pressable>

      <SalidaDeHoy />

      {/* Historias: aves del mes; al tocar se abre su historia */}
      <Seccion texto={`Aves de ${MESES[mes - 1].toLowerCase()}`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {historias.map((h) => (
          <Pressable key={h.clave} accessibilityRole="button" accessibilityLabel={`Historia: ${h.titulo}`} style={{ width: 76, alignItems: 'center', gap: 4 }}
            onPress={() => { marcarHistoria(h.clave); router.push(h.ave ? `/historia/${h.ave.id}` : `/lugar/${h.lugar!.properties.id}`); }}>
            <Anillo tam={72} visto={abiertas.has(h.clave)} redondo={!!h.ave}>
              {h.ave ? <FotoAve especie={h.ave} vista={false} alto={62} redondeo={0} atenuar={false} /> : <FotoLugar lugar={h.lugar!} alto={62} sinTexto />}
            </Anillo>
            <Text style={{ fontSize: 13, color: color.texto, textAlign: 'center' }} numberOfLines={2}>{h.titulo}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Cerca de ti: parques que pasan de lado, con la frase de la estación, distancia y tipo */}
      <Seccion texto="Cerca de ti" accion="Ver todos" onPress={() => router.push('/cerca')} />
      <FlatList
        ref={pager}
        data={parques}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(l) => l.properties.id}
        onViewableItemsChanged={alVer}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: ancho, offset: ancho * i, index: i })}
        renderItem={({ item: l, index }) => {
          const nAves = avesDelLugar(l.properties.id, mes).filter((a) => a.nivelMes === 'muy_probable').length;
          const arribaTitulo = index === 0 ? estacion.titulo : `En ${MESES[mes - 1].toLowerCase()}`;
          const arribaFrase = index === 0 ? estacion.frase : nAves > 0 ? `${nAves} aves muy probables de ver` : 'Pocos registros de aves este mes';
          return (
          <View style={{ width: ancho, paddingHorizontal: 16 }}>
            <View style={{ height: 400, borderRadius: 28, overflow: 'hidden', backgroundColor: color.osc }}>
              <Pressable onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={`Ficha de ${l.properties.nombre}`}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                <FotoLugar lugar={l} alto={400} sinTexto />
              </Pressable>
              <View pointerEvents="none" style={{ padding: 18, gap: 2, backgroundColor: 'rgba(0,0,0,0.35)' }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: color.acentoClaro }}>{arribaTitulo}</Text>
                <Text style={{ fontSize: 19, fontWeight: '800', lineHeight: 23, color: '#FFFFFF' }}>{arribaFrase}</Text>
              </View>
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18, gap: 6, backgroundColor: 'rgba(0,0,0,0.45)' }}>
                <Text style={{ fontSize: 26, fontWeight: '800', lineHeight: 30, color: '#FFFFFF' }} numberOfLines={2}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF' }}>
                  {[km(l) != null ? textoDistancia(km(l)!).replace(/^a /, '') : nombreCorto(regionDe(l)), TIPO_LUGAR[l.properties.tipo] ?? 'Lugar para ver aves'].join(' · ')}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 6 }} accessible accessibilityLabel={`Lugar ${index + 1} de ${parques.length}`}>
                  {parques.map((_, k) => <View key={k} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: k === index ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }} />)}
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={`Ver ${l.properties.nombre}: sus aves y cómo llegar`}
                    style={{ flex: 1, minHeight: 52, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>{l.properties.tipo === 'parque' ? 'Ver el parque' : 'Ver el lugar'}</Text>
                    <Ionicons name="arrow-forward" size={18} color={color.acentoTexto} />
                  </Pressable>
                  {index < parques.length - 1 && (
                    <Pressable onPress={() => pager.current?.scrollToIndex({ index: index + 1, animated: true })} accessibilityRole="button" accessibilityLabel="Siguiente lugar"
                      style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          </View>
          );
        }}
      />
      {!distancias && <View style={{ paddingHorizontal: 16, marginTop: 10 }}><BotonCercania texto="Ordenar por cercanía" /></View>}

      {/* Este mes en (el lugar que estás mirando) */}
      {parque && avesParque.length > 0 && (
        <>
          <Seccion texto={`Este mes en ${nombreSinTipo(parque.properties.nombre)}`} accion="Ver todas" onPress={() => router.push(`/lugar/${parque.properties.id}`)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {avesParque.slice(0, 12).map(({ especie: e }) => (
              <Pressable key={e.id} onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={e.nombre_comun}
                style={{ width: 80, alignItems: 'center', gap: 4 }}>
                <View style={{ width: 76, height: 76, borderRadius: 38, overflow: 'hidden' }}>
                  <FotoAve especie={e} vista={vistas.has(e.id)} alto={76} redondeo={38} atenuar={false} />
                </View>
                <Text style={{ fontSize: 13, color: color.texto, textAlign: 'center' }} numberOfLines={2}>{e.nombre_comun}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      {temporada.length > 0 && (
        <>
          <Seccion texto="Aves de temporada" />
          <Text style={{ fontSize: 15, color: color.textoSuave, paddingHorizontal: 16, marginTop: -6, marginBottom: 10 }}>
            {nuevas.size ? `Recién llegadas en ${MESES[mes - 1].toLowerCase()}: ${[...nuevas].length === 1 ? 'una' : [...nuevas].length}. Búscalas con el anillo de color.`
              : seVan.size ? `Se van después de ${MESES[mes - 1].toLowerCase()}: ${seVan.size}. Última oportunidad de verlas.`
              : estacion.titulo.startsWith('Verano') || estacion.titulo.startsWith('Primavera') ? 'Vienen a pasar el verano en el sur. Después se van.' : 'Vienen a pasar el invierno en el sur. Después se van.'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {temporada.slice(0, 12).map((e) => (
              <Pressable key={e.id} onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button"
                accessibilityLabel={`${e.nombre_comun}${nuevas.has(e.id) ? ', recién llegada' : seVan.has(e.id) ? ', se va pronto' : ''}${vistas.has(e.id) ? ', ya la viste' : ''}`}
                style={{ width: 80, alignItems: 'center', gap: 4 }}>
                <Anillo tam={76} visto={vistas.has(e.id) || !(nuevas.has(e.id) || seVan.has(e.id))} redondo>
                  <FotoAve especie={e} vista={vistas.has(e.id)} alto={66} redondeo={0} atenuar={false} />
                </Anillo>
                {(nuevas.has(e.id) || seVan.has(e.id)) && (
                  <Text style={{ fontSize: 12, fontWeight: '800', color: color.bosque }}>{nuevas.has(e.id) ? 'Llegó' : 'Se va'}</Text>
                )}
                <Text style={{ fontSize: 13, color: color.texto, textAlign: 'center' }} numberOfLines={2}>{e.nombre_comun}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      {/* Regiones del sur y el resto de Chile */}
      <Seccion texto="Por región" />
      <View style={{ paddingHorizontal: 16, gap: 8 }}>
        {PILOTO.map((r) => (
          <Pressable key={r} onPress={() => router.push(`/region/${slug(r)}`)} accessibilityRole="button" accessibilityLabel={nombreCorto(r)}
            style={{ minHeight: 56, borderRadius: 16, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde,
              flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: color.texto }}>{nombreCorto(r)}</Text>
            <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
          </Pressable>
        ))}
        <Pressable onPress={() => router.push('/buscar')} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 15 }}>Todo Chile ›</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => router.push('/creditos')} accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 24, minHeight: 48 }}>
        <Ionicons name="information-circle-outline" size={16} color={color.textoSuave} />
        <Text style={{ color: color.textoSuave, fontSize: 13 }}>Créditos y privacidad</Text>
      </Pressable>
    </ScrollView>
    </View>
  );
}

