// Mi álbum: lo tuyo, en casa. Láminas (Mundos, Parques o Todas), Logros, Salidas (dudas por resolver y postales) y Guardadas.
import { quitarSinNombre, useSinNombre } from '../../almacen/SinNombre';
import { nombreCortoLugar } from '../../componentes/Papel';
import { Ionicons } from '@expo/vector-icons';
import { Imagen as Image } from '../../componentes/Imagen';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Switch, TextInput, useWindowDimensions, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { useGuardadas } from '../../almacen/Guardadas';
import { quitarDuda, useDudas } from '../../almacen/Dudas';
import { SONIDOS, TAMANOS } from '../../datos/pistas';
import { GrillaLugares, useOrdenCercania } from '../../componentes/Cercania';
import { Pluma } from '../../componentes/Marca';
import { Lamina } from '../../componentes/Lamina';
import { gruposDeBusqueda } from '../../datos/busqueda';
import { Pestanas, Segmentos } from '../../componentes/Pestanas';
import { Text } from '../../componentes/Texto';
import { buscarEspecies, especie, especies, especiesDelSur, fuenteFoto, lugar, lugaresVisibles, MESES, mesMin } from '../../datos';
import { FotoAve } from '../../componentes/FotoAve';
import { aveDePortada } from '../../datos/explorar';
import { aveDeLogro, ejemplosDeLogro, LOGROS, logrado } from '../../datos/logros';
import { Medalla } from '../../componentes/Medalla';
import mundosJson from '../../datos/reales/mundos.json';
import type { Especie } from '../../datos/tipos';
import { color, letra, temaActual } from '../../tema';
import { EstadoVacio } from '../../componentes/chucao/EstadoVacio';
import { t as tr } from '../../i18n';
import { claveFoto } from '../../componentes/claveFoto';

type Mundo = { id: string; titulo: string; frase: string };
const MUNDOS = (mundosJson as { mundos: Mundo[] }).mundos;
const MUNDO_DE = (mundosJson as { especies: Record<string, string[]> }).especies;
type Vista = 'mundos' | 'parques' | 'todas';


export default function Album() {
  const { vistas, avistamientos } = useEstado();
  const guardadas = useGuardadas();
  const dudas = useDudas();
  const ordenCercania = useOrdenCercania();
  const [q, setQ] = useState('');
  const [vista, setVista] = useState<Vista>('mundos');
  const [medallaAbierta, setMedallaAbierta] = useState<string | null>(null);
  // Se puede abrir directo en una pestaña (/album?seccion=salidas desde 'Tu salida de hoy').
  const params = useLocalSearchParams<{ seccion?: string }>();
  const [seccion, setSeccion] = useState<'laminas' | 'logros' | 'salidas' | 'guardadas' | 'sinnombre'>((params.seccion as 'salidas' | undefined) ?? 'laminas');
  useEffect(() => { if (params.seccion === 'salidas' || params.seccion === 'logros') setSeccion(params.seccion); }, [params.seccion]);
  const [salidaAbierta, setSalidaAbierta] = useState<string | null>(null);
  // Una salida = un día en un lugar (crítica de Rodrigo: "Puyehue, 14 dic, 6 aves", no postales sueltas).
  const salidas = useMemo(() => {
    const por = new Map<string, { clave: string; fecha: Date; lugarId: string | null; donde: string; aves: typeof avistamientos }>();
    for (const a of avistamientos) {
      const d = new Date(a.fecha);
      const donde = a.lugar ? (lugar(a.lugar) ? nombreCortoLugar(lugar(a.lugar)!) : 'Un lugar') : a.lugarTexto || 'Sin lugar';
      const clave = `${d.toDateString()}|${a.lugar ?? a.lugarTexto ?? ''}`;
      const s = por.get(clave) ?? { clave, fecha: d, lugarId: a.lugar ?? null, donde, aves: [] };
      s.aves.push(a);
      por.set(clave, s);
    }
    return [...por.values()].sort((x, y) => y.fecha.getTime() - x.fecha.getTime());
  }, [avistamientos]);
  const sinNombre = useSinNombre();
  useEffect(() => { if (seccion === 'sinnombre' && sinNombre.length === 0) setSeccion('laminas'); }, [seccion, sinNombre.length]);
  const [mundo, setMundo] = useState(MUNDOS[0]?.id ?? '');
  const [soloSur, setSoloSur] = useState(true);
  const delSur = useMemo(() => especiesDelSur(), []);
  const enSur = useMemo(() => new Set(delSur.map((e) => e.id)), [delSur]);
  const logros = LOGROS.filter((l) => logrado(l, avistamientos)).length;

  // Mundos con las aves del sur (la zona piloto); portada = un ave del mundo con foto.
  // Primero las habituales del sur (las más fáciles de ver), después las ocasionales y las rarezas.
  const ORDEN_SUR: Record<string, number> = { habitual: 0, ocasional: 1, rareza: 2 };
  const porMundo = useMemo(() => Object.fromEntries(MUNDOS.map((m) => [m.id, delSur.filter((e) => MUNDO_DE[e.id]?.includes(m.id))
    .sort((a, b) => (ORDEN_SUR[a.zona_piloto ?? ''] ?? 3) - (ORDEN_SUR[b.zona_piloto ?? ''] ?? 3))])), [delSur]);
  const usadas = useMemo(() => new Set<string>(), []);
  const portadas = useMemo(() => Object.fromEntries(MUNDOS.map((m) => [m.id, aveDePortada(new Set(porMundo[m.id].map((e) => e.id)), usadas)])), [porMundo, usadas]);

  const buscando = q.trim().length >= 2;
  let datos: Especie[] = [];
  if (buscando) datos = buscarEspecies(q).filter((e) => !soloSur || vista !== 'todas' || enSur.has(e.id));
  else if (vista === 'mundos') datos = porMundo[mundo] ?? [];
  else if (vista === 'todas') datos = soloSur ? delSur : especies;
  // Primero las vistas, después las por avistar (cada grupo en su orden).
  if (!buscando) datos = [...datos.filter((e) => vistas.has(e.id)), ...datos.filter((e) => !vistas.has(e.id))];
  if (seccion === 'guardadas') datos = buscando ? datos.filter((e) => guardadas.has(e.id)) : especies.filter((e) => guardadas.has(e.id));
  const m = MUNDOS.find((x) => x.id === mundo);

  const selectorSeccion = (
    <Pestanas desplazable valor={seccion} onCambio={setSeccion}
      opciones={[['laminas', 'Láminas', vistas.size], ['logros', 'Logros', logros], ['salidas', 'Salidas', (salidas.length + dudas.length) || undefined], ['guardadas', 'Guardadas', guardadas.size],
        ...(sinNombre.length ? [['sinnombre', 'Sin nombre', sinNombre.length] as const] : [])]} />
  );

  const cabecera = (
    <View style={{ gap: 12 }}>
      {selectorSeccion}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.tarjeta, borderRadius: 16, paddingHorizontal: 14, borderWidth: 1.5, borderColor: color.riel }}>
        <Ionicons name="search" size={20} color={color.bosque} />
        <TextInput value={q} onChangeText={setQ} placeholder={tr('Busca un ave: chucao, cóndor…')} placeholderTextColor={color.textoSuave}
          accessibilityLabel={tr('Buscar ave por nombre')} returnKeyType="search" autoCorrect={false}
          style={{ flex: 1, fontSize: letra.normal, paddingVertical: 11, color: color.texto }} />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel={tr('Borrar búsqueda')} style={{ padding: 6 }}>
            <Ionicons name="close-circle" size={22} color={color.textoSuave} />
          </Pressable>
        )}
      </View>

      {!buscando && seccion === 'laminas' && vistas.size === 0 && (
        <EstadoVacio tipo="buscando" chico titulo="Tu álbum está buscando" texto="Sal a terreno y marca tu primera ave. Aquí se pega su lámina." />
      )}
      {!buscando && seccion === 'laminas' && (
        <Segmentos valor={vista} onCambio={setVista}
          opciones={[['mundos', 'Mundos', 'planet-outline'], ['parques', 'Parques', 'leaf-outline'], ['todas', 'Todas', 'grid-outline']] as const} />
      )}

      {!buscando && seccion === 'laminas' && vista === 'mundos' && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}
            contentInset={{ left: 16, right: 16 }} contentOffset={{ x: -16, y: 0 }}>
            <View style={{ width: 6 }} />
            {MUNDOS.map((x) => {
              const e = portadas[x.id];
              const activo = x.id === mundo;
              return (
                <Pressable key={x.id} onPress={() => setMundo(x.id)} accessibilityRole="button" accessibilityState={{ selected: activo }} accessibilityLabel={tr(x.titulo)}
                  style={{ width: 150, height: 110, borderRadius: 18, overflow: 'hidden', backgroundColor: color.osc, borderWidth: 3, borderColor: activo ? color.acento : 'transparent' }}>
                  {e && <Image source={fuenteFoto(e)} recyclingKey={claveFoto(fuenteFoto(e))} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />}
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={1}>{x.titulo}</Text>
                  </View>
                </Pressable>
              );
            })}
            <View style={{ width: 6 }} />
          </ScrollView>
          {m && (
            <View style={{ gap: 2 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: color.texto }} accessibilityRole="header">{m.titulo}</Text>
              <Text style={{ fontSize: 15, lineHeight: 21, color: color.textoSuave }}>{m.frase}</Text>
            </View>
          )}
        </>
      )}

      {!buscando && seccion === 'laminas' && vista === 'todas' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>Solo aves del sur</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{soloSur ? `${delSur.length} de La Araucanía, Los Ríos y Los Lagos` : `Todo Chile: ${especies.length} aves`}</Text>
          </View>
          <Switch value={soloSur} onValueChange={setSoloSur} accessibilityLabel={tr('Solo aves del sur')}
            trackColor={{ false: color.borde, true: color.bosque }} thumbColor="#FFFFFF" />
        </View>
      )}

      {!buscando && seccion === 'laminas' && vista === 'parques' && (
        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: 15, color: color.textoSuave }}>Cada lugar tiene su álbum con las aves que se ven ahí.</Text>
          <GrillaLugares lista={ordenCercania(lugaresVisibles)} />
        </View>
      )}

      {buscando && gruposDeBusqueda(q).length > 0 && (
        <Text style={{ fontSize: 14, color: color.textoSuave }}>Incluye {gruposDeBusqueda(q).map((g) => g.nombre.toLowerCase()).join(' y ')}.</Text>
      )}
      {buscando && datos.length === 0 && <Text style={{ fontSize: 17, color: color.textoSuave }}>No encontramos esa ave. Prueba con otro nombre.</Text>}
    </View>
  );

  if (seccion === 'logros' || seccion === 'salidas' || seccion === 'sinnombre') {
    const pestanas = (
      selectorSeccion
    );
    return (
      <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 24 }}>
        {pestanas}
        {seccion === 'logros' && (() => {
          const hechos = LOGROS.filter((l) => logrado(l, avistamientos)).length;
          return (
            <>
              {/* Los logros viven solo aquí: la pluma es el premio y cada medalla pinta una franja. */}
              <View accessible accessibilityLabel={tr(`Tu plumaje: ${hechos} de ${LOGROS.length} medallas. Cada medalla pinta una franja de tu pluma.`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: color.osc }}>
                <Pluma alto={56} colores={LOGROS.map((x, i) => (logrado(x, avistamientos) ? temaActual.plumaje[i] : 'rgba(255,255,255,0.25)'))} raquis={color.osc} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: color.acentoClaro }}>TU PLUMAJE</Text>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>{hechos} de {LOGROS.length} medallas</Text>
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>Cada medalla pinta una franja de tu pluma.</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18, marginTop: 6 }}>
                {LOGROS.map((l, i) => {
                  const ok = logrado(l, avistamientos);
                  const p = l.progreso(avistamientos);
                  const ejemplos = ejemplosDeLogro(l, 3);
                  return (
                    <Pressable key={l.id} onPress={() => setMedallaAbierta(medallaAbierta === l.id ? null : l.id)} accessibilityRole="button"
                      accessibilityState={{ expanded: medallaAbierta === l.id }}
                      accessibilityLabel={tr(`${l.titulo}. ${ok ? 'Medalla ganada' : `${p} de ${l.meta}`}`)}
                      style={{ width: '48%', alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 20, backgroundColor: color.tarjeta,
                        borderWidth: ok ? 2 : 1, borderColor: ok ? temaActual.plumaje[i % 7] : color.borde }}>
                      <Medalla ave={aveDeLogro(l, vistas)} pct={(p / l.meta) * 100} ganada={ok} tinte={temaActual.plumaje[i % 7]} tam={112} numero={i + 1} />
                      <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto, textAlign: 'center' }} numberOfLines={2}>{l.titulo}</Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: ok ? color.bosque : color.textoSuave }}>
                        {ok ? '¡Ganada!' : l.meta - p === 1 ? 'Te falta 1' : `Te faltan ${l.meta - p}`}
                      </Text>
                      {medallaAbierta === l.id && <Text style={{ fontSize: 13, color: color.texto, textAlign: 'center' }}>{l.frase}</Text>}
                      {medallaAbierta !== l.id && !l.lugarDe && ejemplos.length > 0 && (
                        <Text style={{ fontSize: 13, color: color.textoSuave, textAlign: 'center' }} numberOfLines={2}>{ejemplos.join(', ')}…</Text>
                      )}
                      {medallaAbierta !== l.id && l.lugarDe && <Text style={{ fontSize: 13, color: color.textoSuave, textAlign: 'center' }} numberOfLines={2}>{l.meta} aves en un mismo lugar</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          );
        })()}
        {seccion === 'sinnombre' && (
          <>
            <Text style={{ fontSize: 15, color: color.textoSuave }}>Fotos que sacaste sin saber qué ave era. Tócala para compararla con las del parque; al elegir el ave, pasa a su lámina.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {sinNombre.map((f) => {
                const d = new Date(f.fecha);
                const l = f.lugar ? lugar(f.lugar) : undefined;
                const hoy = d.toDateString() === new Date().toDateString();
                const pie = `${l ? nombreCortoLugar(l) : 'Sin lugar'} · ${hoy ? 'hoy' : `${d.getDate()} ${mesMin(d.getMonth()).slice(0, 3)}`}`;
                return (
                  <View key={f.id} style={{ width: '31%', flexGrow: 1, maxWidth: '33%' }}>
                    <Pressable onPress={() => router.push(`/anotar?foto=${encodeURIComponent(f.uri)}&sinNombre=${f.id}${f.lugar ? `&lugar=${f.lugar}` : ''}`)}
                      accessibilityRole="button" accessibilityLabel={tr(`Foto sin nombre, ${pie}. Elegir qué ave es`)}>
                      <Image source={{ uri: f.uri }} recyclingKey={claveFoto({ uri: f.uri })} style={{ width: '100%', aspectRatio: 1, borderWidth: 1.5, borderColor: color.osc }} contentFit="cover" />
                      <Text style={{ fontSize: 12, color: color.textoSuave, marginTop: 3 }} numberOfLines={1}>{pie}</Text>
                    </Pressable>
                    <Pressable onPress={() => quitarSinNombre(f.id, true)} accessibilityRole="button" accessibilityLabel={tr('Borrar esta foto')}
                      style={{ position: 'absolute', top: 2, right: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="close" size={20} color="#FFFFFF" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
        {seccion === 'salidas' && dudas.length > 0 && (
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Por resolver</Text>
        )}
        {seccion === 'salidas' && dudas.map((d) => {
          const d2 = new Date(d.fecha);
          const donde = d.lugar ? lugar(d.lugar)?.properties.nombre : 'sin lugar';
          const que = d.sonido ? `Oí ${SONIDOS.find((s) => s.id === d.sonido)?.titulo.toLowerCase() ?? 'algo'}` : d.tamano ? `Vi una ${TAMANOS.find((t) => t.id === d.tamano)?.titulo.toLowerCase() ?? 'ave'}` : 'Algo que no pillé';
          return (
            <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
              <Pressable onPress={() => router.push(`/identificar?duda=${d.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Retomar duda: ${que}, ${donde}`)}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 24, fontWeight: '800', color: color.acentoTexto }}>?</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>{que}</Text>
                  <Text style={{ fontSize: 14, color: color.textoSuave }} numberOfLines={1}>{d2.getDate()} de {mesMin(d2.getMonth())} · {donde}{d.candidatas.length ? ` · ${d.candidatas.length} candidatas` : ''}</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => quitarDuda(d.id)} accessibilityRole="button" accessibilityLabel={tr('Olvidar esta duda')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={22} color={color.textoSuave} />
              </Pressable>
            </View>
          );
        })}
        {seccion === 'salidas' && avistamientos.length > 0 && (
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto, marginTop: dudas.length ? 8 : 0 }} accessibilityRole="header">Tus salidas</Text>
        )}
        {seccion === 'salidas' && avistamientos.length === 0 && dudas.length === 0 && (
          <EstadoVacio tipo="buscando" titulo="Sin salidas todavía" texto="Cuando marques un ave o guardes una duda, queda aquí." />
        )}
        {seccion === 'salidas' && salidas.map((sal) => {
          const abierta = salidaAbierta === sal.clave;
          const hoyEs = sal.fecha.toDateString() === new Date().toDateString();
          const cuando = hoyEs ? 'Hoy' : `${sal.fecha.getDate()} de ${mesMin(sal.fecha.getMonth())}`;
          const especiesDeSalida = [...new Set(sal.aves.map((a) => a.especie))];
          return (
            <View key={sal.clave} style={{ borderRadius: 6, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.tarjeta, overflow: 'hidden' }}>
              <Pressable onPress={() => setSalidaAbierta(abierta ? null : sal.clave)} accessibilityRole="button" accessibilityState={{ expanded: abierta }}
                accessibilityLabel={tr(`Salida a ${sal.donde}, ${cuando}, ${especiesDeSalida.length} aves`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={1}>{sal.donde}</Text>
                    <Text style={{ fontSize: 13, color: color.textoSuave }}>{cuando}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {especiesDeSalida.slice(0, 5).map((id) => { const e = especie(id); return e ? (
                      <View key={id} style={{ width: 34, height: 34, borderRadius: 3, overflow: 'hidden', borderWidth: 1, borderColor: color.osc }}>
                        <FotoAve especie={e} vista={false} alto={34} redondeo={0} atenuar={false} />
                      </View>) : null; })}
                    <Text style={{ fontSize: 14, fontWeight: '800', color: color.texto }}>{especiesDeSalida.length === 1 ? '1 ave' : `${especiesDeSalida.length} aves`}</Text>
                  </View>
                </View>
                <Ionicons name={abierta ? 'chevron-up' : 'chevron-down'} size={20} color={color.textoSuave} />
              </Pressable>
              {abierta && sal.aves.map((a) => {
                const e = especie(a.especie);
                if (!e) return null;
                return (
                  <Pressable key={a.id} onPress={() => router.push(`/compartir/${a.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Postal de ${e.nombre_comun}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: color.borde }}>
                    <View style={{ width: 48 }}><FotoAve especie={e} vista alto={48} atenuar={false} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto }}>{e.nombre_comun}</Text>
                      <Text style={{ fontSize: 13, color: color.textoSuave }}>{a.como === 'oi' ? 'La escuché' : 'La vi'}</Text>
                    </View>
                    <Ionicons name="share-outline" size={20} color={color.texto} />
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ paddingVertical: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      <View style={{ paddingHorizontal: 16 }}>{cabecera}</View>
      {seccion === 'guardadas' && datos.length === 0 && (
        <EstadoVacio tipo="buscando" titulo="Nada guardado aún" texto="Toca ☆ Guardar en la ficha de un ave y aquí la tienes a mano." />
      )}
      {(seccion === 'guardadas' || !(vista === 'parques' && !buscando)) && datos.length > 0 && (
        <>
          {!buscando && seccion === 'laminas' && vista === 'mundos' && (
            <View style={{ marginHorizontal: 16, marginTop: 8, height: 6, borderRadius: 3, backgroundColor: color.borde, overflow: 'hidden' }}
              accessible accessibilityLabel={tr(`${datos.filter((e) => vistas.has(e.id)).length} de ${datos.length} vistas`)}>
              <View style={{ width: `${(datos.filter((e) => vistas.has(e.id)).length / datos.length) * 100}%`, height: '100%', backgroundColor: color.bosque }} />
            </View>
          )}
          <Hojas key={`${vista}-${mundo}-${soloSur}-${q}`} aves={datos} />
        </>
      )}
    </ScrollView>
  );
}

/** Páginas de 6 láminas que pasan de lado, como hojas de un álbum. Con botones para quien no desliza. */
function Hojas({ aves }: { aves: Especie[] }) {
  const { width, height } = useWindowDimensions();
  const ref = useRef<FlatList<Especie[]>>(null);
  const [hoja, setHoja] = useState(0);
  const hojas = useMemo(() => Array.from({ length: Math.ceil(aves.length / 6) }, (_, i) => aves.slice(i * 6, i * 6 + 6)), [aves]);
  const alto = Math.max(170, Math.min(230, Math.floor((height - 360) / 3)));
  const ir = (i: number) => { ref.current?.scrollToIndex({ index: i, animated: true }); setHoja(i); };
  return (
    <View style={{ gap: 8, marginTop: 12 }}>
      <FlatList
        ref={ref}
        data={hojas}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => String(i)}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(ev) => setHoja(Math.round(ev.nativeEvent.contentOffset.x / width))}
        initialNumToRender={2}
        windowSize={3}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {item.map((e) => <View key={e.id} style={{ width: (width - 32 - 12) / 2 }}><Lamina especie={e} alto={alto} /></View>)}
          </View>
        )}
      />
      {hojas.length > 1 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Pressable onPress={() => ir(Math.max(0, hoja - 1))} disabled={hoja === 0} accessibilityRole="button" accessibilityLabel={tr('Hoja anterior')}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', opacity: hoja === 0 ? 0.3 : 1 }}>
            <Ionicons name="chevron-back" size={24} color={color.texto} />
          </Pressable>
          <Text style={{ fontSize: 14, fontWeight: '700', color: color.textoSuave }}>Hoja {hoja + 1} de {hojas.length}</Text>
          <Pressable onPress={() => ir(Math.min(hojas.length - 1, hoja + 1))} disabled={hoja === hojas.length - 1} accessibilityRole="button" accessibilityLabel={tr('Hoja siguiente')}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', opacity: hoja === hojas.length - 1 ? 0.3 : 1 }}>
            <Ionicons name="chevron-forward" size={24} color={color.texto} />
          </Pressable>
        </View>
      )}
    </View>
  );
}
