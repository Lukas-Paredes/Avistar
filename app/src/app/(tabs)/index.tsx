// Explorar (etapa 1 de la fórmula): buscador + Mapa, historias, "Cerca de ti" con parques que pasan de lado,
// aves del mes, desafío del mes, ave incógnita del día y regiones. Pocas cifras, muchas fotos.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { marcarHistoria, useHistoriasAbiertas } from '../../almacen/Historias';
import { useUbicacion } from '../../almacen/Ubicacion';
import { Anillo } from '../../componentes/Anillo';
import { BotonCercania, nombreSinTipo, TIPO_LUGAR } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { Image } from 'expo-image';
import { BarraQueCrece } from '../../componentes/Marca';
const LOGO = require('../../../assets/logo.png');
import { FotoLugar } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { especies, lugaresVisibles, MESES, mesActual } from '../../datos';
import { textoDistancia } from '../../datos/geo';
import { aveDeLogro, proximoLogro } from '../../datos/logros';
import {
  avesCercaEsteMes, avesDelLugar, avesParaVerAhora, esDestacado, fichaLugar, lugaresDelSur, nombreCorto, PILOTO, regionDe, slug, subzonaDe,
} from '../../datos/explorar';
import { Canto } from '../../componentes/Canto';
import type { Especie, Lugar } from '../../datos/tipos';
import { pasito, prefsListas, leerPrefs, cambiarPrefs, usePrefs, type Paso } from '../../almacen/Preferencias';
import { programarAvisos } from '../../almacen/Avisos';
import { despedidas, llegadas, semana } from '../../datos/temporada';
import { color, temaActual } from '../../tema';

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

const PASOS: { id: Paso; texto: string; ir?: string }[] = [
  { id: 'canto', texto: 'Escucha el canto de un ave' },
  { id: 'guardar', texto: 'Guarda un ave con ☆' },
  { id: 'parque', texto: 'Abre la ficha de un parque' },
  { id: 'minijuego', texto: 'Juega el minijuego del día' },
  { id: 'oido', texto: 'Entrena el oído', ir: '/oido' },
  { id: 'marcar', texto: 'Marca un avistamiento', ir: '/anotar' },
  { id: 'postal', texto: 'Comparte una postal' },
];

/** "Tu primera semana": 7 pasitos para conocer la app. Se muestra 14 días desde la bienvenida o hasta completarlos. */
function PrimeraSemana() {
  const prefs = usePrefs();
  if (!prefs.bienvenida || !prefs.inicio) return null;
  const dias = (Date.now() - new Date(prefs.inicio).getTime()) / 864e5;
  const hechos = PASOS.filter((p) => prefs.pasos.includes(p.id)).length;
  if (dias > 14 || (hechos === PASOS.length && dias > 1)) return null;
  return (
    <>
      <Seccion texto="Tu primera semana" />
      <View style={{ marginHorizontal: 16, padding: 14, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, gap: 6 }}>
        <Text style={{ fontSize: 15, color: color.textoSuave }}>{hechos === PASOS.length ? '¡Pah! Completaste tu primera semana.' : `${hechos} de ${PASOS.length} pasitos. Uno por día está bien.`}</Text>
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
          {PASOS.map((p, i) => <View key={p.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: prefs.pasos.includes(p.id) ? temaActual.plumaje[i % 7] : color.borde }} />)}
        </View>
        {/* Solo los 2 siguientes pasitos, para que no ocupe media pantalla. */}
        {PASOS.filter((p) => !prefs.pasos.includes(p.id)).slice(0, 2).map((p) => {
          const hecho = false;
          return (
            <Pressable key={p.id} disabled={hecho || !p.ir} onPress={() => p.ir && router.push(p.ir as never)} accessibilityRole={p.ir && !hecho ? 'button' : 'text'}
              accessibilityState={{ checked: hecho }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
              <Ionicons name={hecho ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={hecho ? color.bosque : color.textoSuave} />
              <Text style={{ flex: 1, fontSize: 16, color: hecho ? color.textoSuave : color.texto, textDecorationLine: hecho ? 'line-through' : 'none' }}>{p.texto}</Text>
              {p.ir && !hecho && <Ionicons name="chevron-forward" size={18} color={color.textoSuave} />}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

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
  const logro = proximoLogro(avistamientos);
  // Aves de temporada: solo las que van y vienen (visitantes de verano o de invierno) y que están aquí este mes.
  const nuevas = useMemo(() => new Set(llegadas(mes).map((e) => e.id)), [mes]);
  const seVan = useMemo(() => new Set(despedidas(mes).map((e) => e.id)), [mes]);
  const temporada = useMemo(() => especies.filter((e) => (e.estatus === 'visitante_estival' || e.estatus === 'visitante_invernal')
    && e.meses_presente?.includes(mes) && (e.zona_piloto === 'habitual' || e.zona_piloto === 'ocasional') && e.foto && !e.sensible)
    .sort((a, b) => Number(nuevas.has(b.id) || seVan.has(b.id)) - Number(nuevas.has(a.id) || seVan.has(a.id))), [mes, nuevas, seVan]);
  // Ave incógnita del día: cambia cada día; con foto y canto, nunca aves sensibles.
  const incognita = useMemo(() => {
    const op = avesParaVerAhora(mes).filter((e) => e.foto && e.sonido && !e.sensible);
    const dia = Math.floor(Date.now() / 864e5);
    return op.length ? op[dia % op.length] : undefined;
  }, [mes]);
  const aveLogro = logro ? aveDeLogro(logro, vistas) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
    {/* Franja fija bajo la hora del teléfono: lo que sube al deslizar no queda detrás de la hora (como Instagram). */}
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: arriba, backgroundColor: color.fondo, zIndex: 10, elevation: 10 }} />
    <ScrollView style={{ flex: 1, marginTop: arriba }} contentContainerStyle={{ paddingBottom: 16, paddingTop: 8 }}>
      {/* Título, zona y configuración */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={LOGO} style={{ width: 38, height: 38 }} contentFit="contain" accessibilityLabel="Avistar" />
            <Text style={{ fontSize: 30, fontWeight: '800', color: color.texto }} accessibilityRole="header">Explorar</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={14} color={color.textoSuave} />
            <Text style={{ fontSize: 14, color: color.textoSuave }}>{zona ?? 'Sur de Chile'}</Text>
          </View>
        </View>
        <Pressable onPress={() => router.push('/configuracion')} accessibilityRole="button" accessibilityLabel="Configuración"
          style={{ width: 48, height: 48, borderRadius: 99, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="settings-outline" size={22} color={color.texto} />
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

      <PrimeraSemana />

      {/* Tu próximo logro */}
      {logro && <Seccion texto="Tu próximo logro" accion="Ver todos" onPress={() => router.push('/logros')} />}
      {logro && (
        <Pressable onPress={() => router.push('/logros')} accessibilityRole="button" accessibilityLabel={`Próximo logro: ${logro.titulo}`}
          style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18,
            backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, minHeight: 56 }}>
          {aveLogro && <View style={{ width: 48 }}><FotoAve especie={aveLogro} vista={false} alto={48} atenuar={false} /></View>}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{logro.titulo}</Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: color.borde, overflow: 'hidden' }}>
              <BarraQueCrece pct={Math.max(4, (logro.progreso(avistamientos) / logro.meta) * 100)} color={color.bosque} alto={6} />
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
        </Pressable>
      )}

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

      {incognita && <AveIncognita e={incognita} />}

      <Seccion texto="Entrena el oído" />
      <Pressable onPress={() => router.push('/oido')} accessibilityRole="button" accessibilityLabel="Entrena el oído: 5 cantos de tu zona"
        style={{ marginHorizontal: 16, padding: 16, borderRadius: 20, backgroundColor: color.osc, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="musical-notes" size={26} color={color.acentoTexto} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>5 cantos del sur</Text>
          <Text style={{ fontSize: 15, color: 'rgba(255,255,255,0.85)' }}>En el bosque, las aves se oyen antes de verse. Escucha y elige la foto.</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
      </Pressable>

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

/** Ave incógnita del día (minijuego): una foto muy de cerca y su canto, 4 opciones. Al elegir: ¡Pah! y su nombre. Nunca silueta. */
function AveIncognita({ e }: { e: Especie }) {
  // Recuerda la respuesta del día (solo en el teléfono): al volver, no se puede jugar de nuevo hasta mañana.
  const dia = Math.floor(Date.now() / 864e5);
  const [elegida, setElegidaEstado] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE_MINIJUEGO).then((v) => { const x = v ? JSON.parse(v) : null; if (x?.dia === dia) setElegidaEstado(x.elegida); }).catch(() => {});
  }, [dia]);
  const setElegida = (id: string) => { setElegidaEstado(id); pasito('minijuego'); AsyncStorage.setItem(CLAVE_MINIJUEGO, JSON.stringify({ dia, elegida: id })).catch(() => {}); };
  const opciones = useMemo(() => {
    // 3 aves más del sur, con foto, elegidas según el día; en orden fijo para el día.
    const otras = especies.filter((x) => x.id !== e.id && x.foto && !x.sensible && x.zona_piloto === 'habitual');
    const tres = [...new Set([0, 1, 2, 3].map((k) => otras[(dia * 7 + k * 53) % otras.length]).filter(Boolean))].slice(0, 3);
    const todas = [e, ...tres];
    return todas.sort((a, b) => ((a.id.length * 31 + dia) % 7) - ((b.id.length * 31 + dia) % 7));
  }, [e, dia]);
  const listo = elegida != null;
  const acerto = elegida === e.id;
  return (
    <>
      <Seccion texto="Minijuego del día" />
      <View style={{ marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
        <View style={{ height: 200, overflow: 'hidden' }}>
          {/* De cerca, pero sin cortar tanto que el ave quede fuera (antes 2.6). */}
          <View style={{ transform: [{ scale: listo ? 1 : 1.7 }] }}>
            <FotoAve especie={e} vista={false} alto={200} redondeo={0} atenuar={false} />
          </View>
        </View>
        {e.foto && <Text style={{ fontSize: 12, color: color.textoSuave, paddingHorizontal: 14, paddingTop: 6 }} numberOfLines={1}>Foto: {e.foto.autor} · {e.foto.licencia}</Text>}
        <View style={{ padding: 14, gap: 10 }}>
          {listo ? (
            <View accessibilityLiveRegion="polite">
              <Text style={{ fontSize: 22, fontWeight: '800', color: acerto ? nivelColorOk : color.texto }}>{acerto ? '¡Pah! Le achuntaste.' : 'Casi.'}</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: color.texto }}>Era {e.nombre_comun}.</Text>
            </View>
          ) : (
            <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>Mira de cerca y escucha su canto. ¿Cuál es?</Text>
          )}
          {e.sonido && <View style={{ flexDirection: 'row' }}><Canto sonido={e.sonido} nombre={listo ? e.nombre_comun : 'el ave incógnita'} /></View>}
          {!listo && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {opciones.map((o) => (
                <Pressable key={o.id} onPress={() => setElegida(o.id)} accessibilityRole="button"
                  style={{ minHeight: 48, flexGrow: 1, flexBasis: '45%', paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', borderWidth: 1.5, borderColor: color.borde }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }}>{o.nombre_comun}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {listo && (
            <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button"
              style={{ minHeight: 52, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }}>Ver su ficha</Text>
            </Pressable>
          )}
        </View>
      </View>
    </>
  );
}
const nivelColorOk = '#1B6B4F';
const CLAVE_MINIJUEGO = 'avistar.minijuego.v1';
