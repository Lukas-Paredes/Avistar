// Salir (Explorar, variante "Tu salida" que eligió Lucas). Una pantalla y media como máximo, de arriba abajo:
// 1) Cerca de ti: postales (parques primero, humedales después y más chicos) con matasellos de km;
// 2) boleto "¿Qué ave es?"; 3) Este mes: una sola hoja; 4) parques por región en 3 baldosas.
// Cuerda invisible: lo más grande es la postal más cercana; un toque y estás en el parque. Nada persigue a nadie.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { prefsListas, leerPrefs, cambiarPrefs, usePrefs } from '../../almacen/Preferencias';
import { programarAvisos } from '../../almacen/Avisos';
import { nivelDe, useJuegos } from '../../almacen/Juegos';
import { Chucao } from '../../componentes/chucao/Chucao';
import { BotonCampanita, marcarAvisosVistos, PanelAvisos, useAvisos, useAvisosNuevos } from '../../componentes/Campanita';
import { Pista } from '../../componentes/Pista';
import { FotoAve } from '../../componentes/FotoAve';
import { Baldosa, Boleto, Cinta, esHumedal, nombreCortoLugar, Papel, Postal } from '../../componentes/Papel';
import { Text } from '../../componentes/Texto';
import { especie, especies, fuenteFoto, lugar as lugarPorId, lugaresVisibles, MESES, mesActual } from '../../datos';
import { puntajeSalida, soloCerca, avesParaVerAhora, esDestacado, fichaLugar, lugarDePortada, lugaresDeRegion, lugaresDelSur, nombreCorto, PILOTO, regionDe, slug, subzonaDe } from '../../datos/explorar';
import { hojaDelMes } from '../../datos/temporada';
import { fotoIdDisponible } from '../../datos/funciones';
import { muroDeMuestra, VER_MUESTRA } from '../../datos/pajarera';
import { Image } from 'expo-image';
import type { Especie, Lugar } from '../../datos/tipos';
import { color } from '../../tema';
import { t as tr } from '../../i18n';
import { claveFoto } from '../../componentes/claveFoto';

function Titulo({ texto, detalle }: { texto: string; detalle?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 16, marginTop: 22, marginBottom: 10 }}>
      <Text style={{ fontSize: 21, fontWeight: '800', color: color.texto }} accessibilityRole="header">{texto}</Text>
      {detalle && <Text style={{ fontSize: 13, color: color.textoSuave }}>{detalle}</Text>}
    </View>
  );
}

/** "Tu salida de hoy": solo si marcaste algo hoy. */
function SalidaDeHoy() {
  const { avistamientos } = useEstado();
  const dia = new Date().toDateString();
  const aves = [...new Set(avistamientos.filter((a) => new Date(a.fecha).toDateString() === dia).map((a) => a.especie))]
    .map((id) => especies.find((e) => e.id === id)).filter(Boolean) as Especie[];
  if (!aves.length) return null;
  return (
    <Pressable onPress={() => router.navigate('/album?seccion=salidas')} accessibilityRole="button" accessibilityLabel={tr(`Tu salida de hoy: ${aves.length} aves`)}
      style={{ marginHorizontal: 16, marginTop: 14 }}>
      <Papel style={{ borderRadius: 6 }}>
        <View style={{ backgroundColor: color.osc, padding: 12, gap: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: color.acentoClaro, letterSpacing: 1 }}>TU SALIDA DE HOY</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {aves.slice(0, 6).map((e) => (
              <View key={e.id} style={{ width: 40, height: 40, borderRadius: 4, overflow: 'hidden', borderWidth: 2, borderColor: '#FFFDF6' }}>
                <FotoAve especie={e} vista={false} alto={40} redondeo={2} atenuar={false} />
              </View>
            ))}
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginLeft: 4 }}>{aves.length === 1 ? '1 ave' : `${aves.length} aves`}</Text>
          </View>
        </View>
      </Papel>
    </Pressable>
  );
}

const esParque = (l: Lugar) => !esHumedal(l);

export default function Salir() {
  const arriba = useSafeAreaInsets().top;
  const { vistas } = useEstado();
  const { distancias, estado: estadoUbic, pedir } = useUbicacion();
  const mes = mesActual();
  const prefs = usePrefs();
  const juegos = useJuegos();
  const nivel = nivelDe(juegos.puntos);
  const avisos = useAvisos();
  const nuevos = useAvisosNuevos(avisos);
  const [verAvisos, setVerAvisos] = useState(false);
  // Cambiar de zona desde aquí mismo (crítica de Camila: está en Pucón y la app le muestra Los Lagos).
  const [elegirZona, setElegirZona] = useState(false);
  const [porRegion, setPorRegion] = useState(false);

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
    for (const l of lugaresVisibles) { const d = distancias.get(l.properties.id) ?? Infinity; if (d < k && esParque(l)) { k = d; id = l.properties.id; } }
    if (id && leerPrefs().cercano?.id !== id) cambiarPrefs({ cercano: { id, km: Math.round(k) } });
  }, [distancias]);

  // Cerca de ti: hasta 4 parques y reservas, después hasta 3 humedales. Sin ubicación: los destacados de tu región.
  const cerca = useMemo(() => {
    const km = (l: Lugar) => distancias?.get(l.properties.id) ?? 1e9;
    // Con ubicación: lo que está a menos de 300 km, ordenado por puntaje de salida (cercanía, aves que te faltan este mes,
    // qué tan visitado es y si tiene foto), no solo por km: el humedal de la esquina no le gana a un parque a 20 km.
    if (distancias && !porRegion) {
      const mes = mesActual();
      const cand = soloCerca(lugaresVisibles, (l) => l, distancias, PILOTO);
      const pts = new Map(cand.map((l) => [l.properties.id, puntajeSalida(l, km(l), mes, vistas)]));
      const orden = cand.filter((l) => pts.get(l.properties.id)! >= 0).sort((a, b) => pts.get(b.properties.id)! - pts.get(a.properties.id)!);
      return [...orden.filter(esParque).slice(0, 4), ...orden.filter(esHumedal).slice(0, 3)];
    }
    const delSur = lugaresDelSur();
    const miRegion = prefs.region && PILOTO.includes(prefs.region) ? delSur.filter((l) => regionDe(l) === prefs.region) : delSur;
    const conFoto = (l: Lugar) => Number(!!fichaLugar(l.properties.id)?.foto);
    const parques = miRegion.filter((l) => esParque(l) && (l.properties.tipo === 'parque' || esDestacado(l))).sort((a, b) => conFoto(b) - conFoto(a));
    return [...parques.slice(0, 4), ...miRegion.filter(esHumedal).slice(0, 3)];
  }, [distancias, prefs.region, porRegion, vistas]);

  const conKm = !!distancias && !porRegion;
  const cercano = conKm ? cerca[0] : null;
  const sub = cercano ? subzonaDe(cercano) : null;
  const zona = cercano ? (sub ?? nombreCorto(regionDe(cercano))) : prefs.region && PILOTO.includes(prefs.region) ? nombreCorto(prefs.region) : 'El sur';
  const hoja = useMemo(() => hojaDelMes(mes, () => avesParaVerAhora(mes, 20).filter((e) => e.foto && !e.sensible)), [mes]);

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      {/* Franja fija bajo la hora del teléfono (lo que sube no queda detrás de la hora). */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: arriba, backgroundColor: color.fondo, zIndex: 10, elevation: 10 }} />
      <ScrollView style={{ flex: 1, marginTop: arriba }} contentContainerStyle={{ paddingBottom: 110, paddingTop: 8 }}>
        {/* Cabecera: "Salir", dónde y cuándo; buscar y tu perfil */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 38, fontWeight: '800', color: color.texto, lineHeight: 42 }} accessibilityRole="header">Tu salida</Text>
            <Pressable onPress={() => setElegirZona(!elegirZona)} accessibilityRole="button" accessibilityState={{ expanded: elegirZona }}
              accessibilityLabel={tr(`Zona: ${zona}. Tocar para cambiar de zona o usar tu ubicación`)} hitSlop={6}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', minHeight: 28 }}>
              <Text style={{ fontSize: 14, color: color.textoSuave }}>{conKm ? 'Cerca de ' : ''}{zona} · {MESES[mes - 1]}</Text>
              <Ionicons name={elegirZona ? 'chevron-up' : 'chevron-down'} size={15} color={color.textoSuave} />
            </Pressable>
          </View>
          <Pressable onPress={() => router.push('/buscar')} accessibilityRole="search" accessibilityLabel={tr('Buscar un ave o un lugar')}
            style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="search" size={22} color={color.texto} />
          </Pressable>
          {/* Campanita de avisos, aparte del perfil (juego de hoy, misión por cobrar, ave que llegó). */}
          <BotonCampanita abierta={verAvisos} alTocar={() => { if (!verAvisos) marcarAvisosVistos(avisos); setVerAvisos(!verAvisos); }} hay={nuevos} />
          <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button" accessibilityLabel={tr(`Tu perfil, nivel ${nivel.n}`)}
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
            <Chucao tamano={46} traje="plumaje" borde={color.osc} parpadea={false} />
            <View style={{ position: 'absolute', bottom: -3, right: -3, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 4, backgroundColor: color.acento, borderWidth: 2, borderColor: color.fondo, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: color.acentoTexto }}>{nivel.n}</Text>
            </View>
          </Pressable>
        </View>
        {verAvisos && <PanelAvisos avisos={avisos} alCerrar={() => setVerAvisos(false)} />}
        {elegirZona && (
          <View style={{ marginHorizontal: 16, marginTop: 10 }}>
            <Papel>
              <View style={{ padding: 10, gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: color.textoSuave }}>¿Dónde estás?</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Pressable onPress={() => { setPorRegion(false); setElegirZona(false); if (!distancias) pedir(); }} accessibilityRole="button"
                    accessibilityLabel={tr('Usar mi ubicación. No sale del teléfono')}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 6, backgroundColor: conKm ? color.osc : color.tarjeta, borderWidth: 1.5, borderColor: color.osc }}>
                    <Ionicons name="navigate" size={16} color={conKm ? '#FFFFFF' : color.texto} />
                    <Text style={{ fontSize: 14, fontWeight: '800', color: conKm ? '#FFFFFF' : color.texto }}>{estadoUbic === 'buscando' ? 'Buscando…' : 'Mi ubicación'}</Text>
                  </Pressable>
                  {PILOTO.map((r) => {
                    const activa = !conKm && prefs.region === r;
                    return (
                      <Pressable key={r} onPress={() => { cambiarPrefs({ region: r }); setPorRegion(true); setElegirZona(false); }} accessibilityRole="button"
                        accessibilityState={{ selected: activa }} accessibilityLabel={tr(`Ver ${nombreCorto(r)}`)}
                        style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 6, backgroundColor: activa ? color.osc : color.tarjeta, borderWidth: 1.5, borderColor: color.osc }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: activa ? '#FFFFFF' : color.texto }}>{nombreCorto(r)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={{ fontSize: 12, color: color.textoSuave }}>Tu ubicación se usa solo para ordenar por km y nunca sale del teléfono.</Text>
              </View>
            </Papel>
          </View>
        )}

        {/* Lo central (Lucas, 23 dic): las aves se escuchan más de lo que se ven. */}
        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <Boleto oscuro alto={76} onPress={() => router.push('/escuchar')} etiqueta="Escuchar: reconocer un ave por su canto">
            <Ionicons name="mic" size={28} color={color.acentoClaro} />
            <View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>¿Quién canta?</Text>
              <Text style={{ fontSize: 13, color: '#FFFFFF', opacity: 0.85 }}>La app escucha y te dice qué ave es</Text>
            </View>
          </Boleto>
          {/* Complemento de "¿Quién canta?" (Lucas, 25 dic): si la viste en vez de oírla, por foto. Bandera en datos/funciones.ts. */}
          {fotoIdDisponible() && (
            <Pressable onPress={() => router.push('/foto-ave')} accessibilityRole="button" accessibilityLabel={tr('¿La viste? Prueba con una foto')}
              style={{ marginTop: 8, minHeight: 48, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, backgroundColor: color.tarjeta, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
              <Ionicons name="camera" size={20} color={color.bosque} />
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: color.texto }}>¿La viste? Prueba con una foto</Text>
              <Text style={{ fontSize: 11, fontWeight: '800', color: color.tierra, letterSpacing: 1 }}>PRUEBA</Text>
            </Pressable>
          )}
        </View>

        <SalidaDeHoy />

        {/* 1 · Cerca de ti */}
        <Titulo texto={conKm ? 'Cerca de ti' : `Para salir en ${zona}`} detalle="desliza →" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToAlignment="start" decelerationRate="fast"
          contentContainerStyle={{ paddingLeft: 16, paddingRight: 24, gap: 14, paddingBottom: 6 }}>
          {cerca.map((l) => <Postal key={l.properties.id} lugar={l} km={conKm ? distancias?.get(l.properties.id) : undefined} mes={mes} mesNombre={MESES[mes - 1]} />)}
        </ScrollView>
        <Pista clave="salir" texto="Toca un parque: te digo qué aves casi seguro verás." />
        {!distancias && !elegirZona && (
          <Pressable onPress={pedir} disabled={estadoUbic === 'buscando'} accessibilityRole="button" accessibilityLabel={tr('Ordenar por cercanía. Tu ubicación no sale del teléfono')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, minHeight: 44 }}>
            <Ionicons name="navigate-outline" size={16} color={color.bosque} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: color.bosque }}>
              {estadoUbic === 'buscando' ? 'Buscando dónde estás…' : estadoUbic === 'negada' ? 'Sin permiso de ubicación (actívalo en el teléfono)' : 'Ver los más cercanos a mí'}
            </Text>
          </Pressable>
        )}

        {/* 2 · ¿Qué ave es? */}
        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <Boleto onPress={() => router.push('/identificar')} etiqueta="¿Qué ave es? La escuché o la vi">
            <Ionicons name="ear-outline" size={22} color={color.acentoTexto} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>¿Qué ave es?</Text>
            <Text style={{ fontSize: 13, color: color.acentoTexto, opacity: 0.8 }}>la escuché · la vi</Text>
          </Boleto>
        </View>

        {/* 3 · Este mes: una sola hoja */}
        <Titulo texto="Este mes" />
        {hoja.aves.length > 0 && (
          <Pressable onPress={() => router.push('/temporada')} accessibilityRole="button" accessibilityLabel={tr(`${hoja.titulo}: ${hoja.aves.length} aves`)}
            style={{ marginHorizontal: 16 }}>
            <Papel>
              <View style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
                <View style={{ width: 112, padding: 4, backgroundColor: '#FFFDF6', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9BC9F', transform: [{ rotate: '-2deg' }] }}>
                  <FotoAve especie={hoja.aves[0]} vista={false} alto={104} redondeo={1} atenuar={false} />
                </View>
                <View style={{ flex: 1, justifyContent: 'space-between', gap: 6 }}>
                  <View style={{ gap: 6 }}>
                    <Cinta texto={hoja.titulo} />
                    <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto, lineHeight: 20 }}>{hoja.aves.length} aves {hoja.titulo === 'Las de todo el año' ? 'para ver' : 'de temporada'}</Text>
                    <Text style={{ fontSize: 13, color: color.textoSuave }}>{hoja.frase}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {hoja.aves.slice(1, 5).map((e) => (
                      <View key={e.id} style={{ width: 36, padding: 2, backgroundColor: '#FFFDF6', borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9BC9F' }}>
                        <FotoAve especie={e} vista={false} alto={32} redondeo={1} atenuar={false} />
                      </View>
                    ))}
                    {hoja.aves.length > 5 && <Text style={{ fontSize: 14, fontWeight: '800', color: color.textoSuave }}>+{hoja.aves.length - 5}</Text>}
                  </View>
                </View>
              </View>
            </Papel>
          </Pressable>
        )}

        {/* 4 · Parques por región */}
        <Titulo texto="Parques por región" />
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16 }}>
          {PILOTO.map((r) => {
            const ls = lugaresDeRegion(r);
            const np = ls.filter(esParque).length;
            const nh = ls.filter(esHumedal).length;
            return (
              <Baldosa key={r} lugar={lugarDePortada(r)} titulo={nombreCorto(r)} detalle={`${np} parques · ${nh} humedales`}
                onPress={() => router.push(`/region/${slug(r)}`)} />
            );
          })}
        </View>

        {/* 5 · La Pajarera aquí mismo: fotos de la gente y, entre medio, el parque donde las vieron (cuadrados). */}
        {VER_MUESTRA && <>
        <Titulo texto="En la Pajarera" detalle="así se verá · gente de ejemplo" />
        <MuroMezclado />
        <Pressable onPress={() => router.navigate('/pajarera')} accessibilityRole="button" accessibilityLabel={tr('Ver toda la Pajarera')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', paddingHorizontal: 16, minHeight: 44, marginTop: 4 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>Ver toda la Pajarera</Text>
          <Ionicons name="arrow-forward" size={16} color={color.bosque} />
        </Pressable>
        </>}

        <Pressable onPress={() => router.push('/creditos')} accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 22, minHeight: 44 }}>
          <Ionicons name="information-circle-outline" size={16} color={color.textoSuave} />
          <Text style={{ color: color.textoSuave, fontSize: 12 }}>Fotos con licencia libre: créditos en ⓘ{distancias ? ' · km en línea recta' : ''}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** Cuadrados de dos en dos: foto de alguien, y cada tanto el parque donde la vio. Siempre el parque, nunca el punto. */
function MuroMezclado() {
  const posts = useMemo(() => muroDeMuestra().slice(0, 5), []);
  const piezas: ({ tipo: 'foto'; i: number } | { tipo: 'parque'; id: string })[] = [];
  const parquesPuestos = new Set<string>();
  posts.forEach((p, i) => {
    piezas.push({ tipo: 'foto', i });
    // Después de la 1.ª, 3.ª y 5.ª foto va su parque (si no salió ya), para que quede como tablero.
    if (i % 2 === 0 && !parquesPuestos.has(p.lugar) && lugarPorId(p.lugar) && fichaLugar(p.lugar)?.foto) { parquesPuestos.add(p.lugar); piezas.push({ tipo: 'parque', id: p.lugar }); }
  });
  if (piezas.length % 2) piezas.pop();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 }}>
      {piezas.map((x) => {
        if (x.tipo === 'parque') {
          const l = lugarPorId(x.id)!;
          return <Baldosa key={`l-${x.id}`} dos tipo lugar={l} titulo={nombreCortoLugar(l)} detalle="aquí la vieron" onPress={() => router.push(`/lugar/${x.id}`)} />;
        }
        const p = posts[x.i];
        const e = especie(p.ave);
        const l = lugarPorId(p.lugar);
        if (!e) return null;
        const persona = p.persona.replace(' (ejemplo)', '');
        return (
          <Pressable key={p.id} onPress={() => router.navigate('/pajarera')} accessibilityRole="button"
            accessibilityLabel={tr(`${persona} vio ${e.nombre_comun}${l ? ` en ${nombreCortoLugar(l)}` : ''}, ${p.cuando}. Foto de ejemplo`)}
            style={{ width: '47%', flexGrow: 1, maxWidth: '49%' }}>
            <Papel>
              <View style={{ aspectRatio: 1, backgroundColor: color.riel }}>
                <Image source={fuenteFoto(e)} recyclingKey={claveFoto(fuenteFoto(e))} style={{ width: '100%', height: '100%' }} contentFit="cover" accessibilityLabel={tr(e.nombre_comun)} />
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.osc, paddingHorizontal: 9, paddingVertical: 7 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: '#FFFFFF', lineHeight: 20 }} numberOfLines={1}>{e.nombre_comun}</Text>
                    <Ionicons name="leaf" size={13} color="#FFFFFF" style={{ transform: [{ rotate: '-30deg' }] }} />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>{p.aleteos}</Text>
                  </View>
                  <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 }} numberOfLines={1}>{persona} · {p.cuando}</Text>
                </View>
              </View>
            </Papel>
          </Pressable>
        );
      })}
    </View>
  );
}
