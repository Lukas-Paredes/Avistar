// "¿Qué ave es?": identificación guiada sin IA (docs/PISTAS.md). Un solo archivo con pasos:
// puertas (escuché / vi / nombre / hojear) → ¿dónde estás? → preguntas → candidatas → ¿es esta? → ficha.
// El parque y el mes ordenan; cada respuesta solo filtra. Nunca se guarda un punto exacto.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { dudaDe, guardarDuda, quitarDuda } from '../almacen/Dudas';
import { useEstado } from '../almacen/Estado';
import { leerPrefs } from '../almacen/Preferencias';
import { useUbicacion } from '../almacen/Ubicacion';
import { Canto } from '../componentes/Canto';
import { nombreSinTipo } from '../componentes/Cercania';
import { Chucao } from '../componentes/chucao/Chucao';
import { Imagen as Image } from '../componentes/Imagen';
import { FotoAve } from '../componentes/FotoAve';
import { FotoLugar } from '../componentes/Tarjetas';
import { Text } from '../componentes/Texto';
import { buscarLugares, especie, fuenteFoto, lugar, lugaresVisibles, MESES, mesMin, mesActual, TEXTO_NIVEL, textoDe } from '../datos';
import { esDestacado, lugaresDelSur, nombreCorto, regionDe } from '../datos/explorar';
import { textoDistancia } from '../datos/geo';
import { candidatas, COLORES, DONDES, ejemploDeSonido, HAY_PISTAS, pistaDe, SONIDOS, TAMANOS, tamanoDe, type Candidata, type Color, type Donde, type Respuestas, type Sonido, type Tamano } from '../datos/pistas';
import type { Especie } from '../datos/tipos';
import { fotoIdDisponible } from '../datos/funciones';
import { color, nivelColor } from '../tema';
import { t as tr } from '../i18n';

type Paso = 'puertas' | 'lugar' | 'sonido' | 'deDonde' | 'tamano' | 'colores' | 'dondeVi' | 'candidatas' | 'comparar';

function Titulo({ texto, sub }: { texto: string; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', lineHeight: 30, color: color.texto }} accessibilityRole="header">{texto}</Text>
      {sub && <Text style={{ fontSize: 15, color: color.textoSuave }}>{sub}</Text>}
    </View>
  );
}

/** Baldosa cuadrada con foto de un ave de ejemplo y una o dos palabras. "Fotito con cosas nomás": nada de párrafos. */
function Baldosa({ titulo, pie, especieId, icono, activo, onPress, extra, ancho = '48%', alto = 118, swatch }: {
  titulo: string; pie?: string; especieId?: string; icono?: keyof typeof Ionicons.glyphMap; activo: boolean; onPress: () => void; extra?: React.ReactNode; ancho?: `${number}%`; alto?: number; swatch?: string;
}) {
  const e = especieId ? especie(especieId) : undefined;
  const foto = e ? fuenteFoto(e) : undefined;
  return (
    <View style={{ width: ancho, flexGrow: 1, borderRadius: 18, overflow: 'hidden', borderWidth: 2.5, borderColor: activo ? color.acento : color.borde, backgroundColor: color.tarjeta }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }} accessibilityLabel={tr(`${titulo}${pie ? `, ${pie}` : ''}${e ? `, ejemplo ${e.nombre_comun}` : ''}`)}
        style={{ height: alto, justifyContent: 'flex-end' }}>
        {foto ? <Image source={foto} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" />
          : swatch ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: swatch }} />
          : <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: activo ? color.activo : color.osc, alignItems: 'flex-end', paddingTop: 8, paddingRight: 10 }}>{icono && <Ionicons name={icono} size={34} color={color.acentoClaro} />}</View>}
        {(foto || swatch) && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, backgroundColor: swatch ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.55)' }} />}
        {foto && icono && <View style={{ position: 'absolute', top: 8, left: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icono} size={17} color="#FFFFFF" /></View>}
        {activo && <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark" size={17} color={color.acentoTexto} /></View>}
        <View style={{ padding: 10 }}>
          <Text style={{ fontSize: 16, lineHeight: 19, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={2}>{titulo}</Text>
          {pie && <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }} numberOfLines={1}>{pie}</Text>}
        </View>
      </Pressable>
      {extra && <View style={{ padding: 8 }}>{extra}</View>}
    </View>
  );
}

function BotonGrande({ texto, onPress, desactivado, secundario }: { texto: string; onPress: () => void; desactivado?: boolean; secundario?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={desactivado} accessibilityRole="button" accessibilityState={{ disabled: !!desactivado }}
      style={{ minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, opacity: desactivado ? 0.45 : 1,
        backgroundColor: secundario ? color.tarjeta : color.acento, borderWidth: 1.5, borderColor: secundario ? color.riel : color.osc }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: secundario ? color.texto : color.acentoTexto }}>{texto}</Text>
    </Pressable>
  );
}

/** Un solo ⓘ al final: la licencia exige nombrar al autor, pero no hace falta que se lea antes que el ave. */
function Creditos({ e }: { e: Especie }) {
  const [abierto, setAbierto] = useState(false);
  if (!e.foto && !e.sonido) return null;
  return (
    <Pressable onPress={() => setAbierto(!abierto)} accessibilityRole="button" accessibilityLabel={tr(abierto ? 'Ocultar créditos' : 'Ver créditos de la foto y el canto')} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 32 }}>
      <Ionicons name="information-circle-outline" size={16} color={color.textoSuave} />
      <Text style={{ flex: 1, fontSize: 11, color: color.textoSuave }} numberOfLines={abierto ? 4 : 1}>
        {abierto ? [e.foto && `Foto: ${e.foto.autor}, ${e.foto.licencia}`, e.sonido && `Canto: ${e.sonido.autor}, ${e.sonido.licencia}`].filter(Boolean).join(' · ') : 'Créditos'}
      </Text>
    </Pressable>
  );
}

function Pista({ icono, texto }: { icono: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 30, borderRadius: 999, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
      <Ionicons name={icono} size={15} color={color.bosque} /><Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{texto}</Text>
    </View>
  );
}

const EJEMPLO_TAMANO: Record<Tamano, string | undefined> = { chincol: 'zonotrichia-capensis', zorzal: 'turdus-falcklandii', paloma: 'patagioenas-araucana', gallina: undefined, grande: 'cygnus-melancoryphus' };
const EJEMPLO_DONDE: Record<Donde, string> = { suelo: 'scelorchilus-rubecula', arbusto: 'zonotrichia-capensis', tronco: 'pygarrhichas-albogularis', arbol: 'enicognathus-ferrugineus', cielo: 'milvago-chimango', agua: 'cygnus-melancoryphus' };
const ICONO_DONDE: Record<Donde, keyof typeof Ionicons.glyphMap> = { suelo: 'arrow-down', arbusto: 'leaf', tronco: 'git-commit', arbol: 'arrow-up', cielo: 'cloud', agua: 'water' };

const nivelTexto = (n: Candidata['nivel'], mes: number) =>
  n === 'muy_probable' ? `● Muy probable aquí en ${mesMin(mes - 1)}` : n ? `${TEXTO_NIVEL[n]} en ${mesMin(mes - 1)}` : 'Sin registros en este lugar';

export default function Identificar() {
  const params = useLocalSearchParams<{ lugar?: string; duda?: string }>();
  const { distancias } = useUbicacion();
  const { vistas } = useEstado();
  const mes = mesActual();
  const duda = params.duda ? dudaDe(params.duda) : undefined;

  // El lugar: el de la pantalla de donde vienes, el de la duda, o se sugiere el más cercano (tú lo confirmas).
  const sugerido = useMemo(() => {
    if (params.lugar) return params.lugar;
    if (duda) return duda.lugar;
    if (distancias) {
      let mejor: string | null = null; let km = Infinity;
      for (const l of lugaresVisibles) { const d = distancias.get(l.properties.id) ?? Infinity; if (d < km) { km = d; mejor = l.properties.id; } }
      return mejor;
    }
    return leerPrefs().cercano?.id ?? null;
  }, [params.lugar, duda, distancias]);

  const [paso, setPaso] = useState<Paso>(duda ? 'candidatas' : 'puertas');
  const [lugarId, setLugarId] = useState<string | null>(sugerido);
  const [modo, setModo] = useState<'oi' | 'vi'>(duda?.modo ?? 'oi');
  const [sonido, setSonido] = useState<Sonido | 'nose' | null>(duda?.sonido ?? null);
  const [donde, setDonde] = useState<Donde | 'nose' | null>(duda?.donde ?? null);
  const [tamano, setTamano] = useState<Tamano | null>(duda?.tamano ?? null);
  const [colores, setColores] = useState<Color[]>(duda?.colores ?? []);
  const [ampliar, setAmpliar] = useState(!!duda?.ampliar);
  const [i, setI] = useState(0);
  const [qLugar, setQLugar] = useState('');
  const [eligiendoLugar, setEligiendoLugar] = useState(false);
  // "Estoy en la ciudad o el campo" (crítica de Paula y Fernanda): sin parque, se busca entre todas las aves del sur este mes.
  const [enCiudad, setEnCiudad] = useState(false);
  useEffect(() => { if (!lugarId && sugerido && !enCiudad) setLugarId(sugerido); }, [sugerido, lugarId, enCiudad]);
  const lugarEf = enCiudad ? null : lugarId;

  const l = lugarEf ? lugar(lugarEf) : undefined;
  const nombreLugar = l ? nombreSinTipo(l.properties.nombre) : enCiudad ? 'Ciudad o campo' : 'Elige un lugar';
  const respuestas: Respuestas = { modo, sonido, donde, tamano, colores };
  const res = useMemo(() => candidatas(lugarEf, mes, respuestas, ampliar), [lugarEf, mes, modo, sonido, donde, tamano, colores, ampliar]);
  const lista = res.lista;
  const km = (id: string) => distancias?.get(id);

  const resumen = modo === 'oi'
    ? [SONIDOS.find((s) => s.id === sonido)?.titulo ?? 'Cualquier sonido', DONDES.find((d) => d.id === donde)?.titulo ?? 'cualquier lugar'].join(' · ')
    : [TAMANOS.find((t) => t.id === tamano)?.titulo, colores.map((c) => COLORES.find((x) => x.id === c)?.titulo).join(' y ') || 'sin color', DONDES.find((d) => d.id === donde)?.titulo].filter(Boolean).join(' · ');

  const volver = () => {
    const orden: Paso[] = modo === 'oi' ? ['puertas', 'lugar', 'sonido', 'deDonde', 'candidatas', 'comparar'] : ['puertas', 'lugar', 'tamano', 'colores', 'dondeVi', 'candidatas', 'comparar'];
    const k = orden.indexOf(paso);
    if (k <= 0 || (duda && paso === 'candidatas')) return router.back();
    setPaso(orden[k - 1]);
  };
  const empezar = (m: 'oi' | 'vi') => { setModo(m); setSonido(null); setDonde(null); setTamano(null); setColores([]); setAmpliar(false); setPaso('lugar'); };
  const guardarLaDuda = () => {
    guardarDuda({ modo, sonido, donde, tamano, colores, lugar: lugarEf, ampliar, candidatas: lista.slice(0, 6).map((c) => c.especie.id) });
    router.replace('/duda-guardada');
  };
  const esEsta = (e: Especie) => {
    if (duda) quitarDuda(duda.id);
    router.push(`/ave/${e.id}${lugarEf ? `?lugar=${lugarEf}` : ''}`);
  };

  const cabecera = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel={tr('Volver')}
        style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: color.borde, backgroundColor: color.tarjeta, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="chevron-back" size={22} color={color.texto} />
      </Pressable>
      {paso !== 'puertas' && paso !== 'lugar' && (
        <Pressable onPress={() => setPaso('lugar')} accessibilityRole="button" accessibilityLabel={tr(`Lugar: ${nombreLugar}, ${MESES[mes - 1]}. Cambiar`)}
          style={{ flex: 1, minHeight: 44, borderRadius: 999, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 }}>
          <Ionicons name="location-outline" size={16} color={color.bosque} />
          <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: color.texto }} numberOfLines={1}>{nombreLugar} · {MESES[mes - 1]}</Text>
        </Pressable>
      )}
    </View>
  );

  const pie = (botones: React.ReactNode) => (
    <View style={{ padding: 16, paddingBottom: 20, gap: 8, borderTopWidth: 1, borderColor: color.borde, backgroundColor: color.fondo }}>{botones}</View>
  );

  if (!HAY_PISTAS) return <Text style={{ padding: 16, color: color.texto }}>Todavía no hay pistas cargadas en esta versión.</Text>;

  // ---------- Puertas ----------
  if (paso === 'puertas') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          <Titulo texto="¿Qué ave es?" sub="Tres o cuatro toques." />
          {!duda && <BotonGrande texto="Que la app escuche ahora" onPress={() => router.replace(`/escuchar${lugarEf ? `?lugar=${lugarEf}` : ''}`)} />}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Baldosa titulo="La escuché" pie="cómo sonaba" especieId="scelorchilus-rubecula" icono="ear" activo={false} alto={150} onPress={() => empezar('oi')} />
            <Baldosa titulo="La vi" pie="tamaño y colores" especieId="tachuris-rubrigastra" icono="eye" activo={false} alto={150} onPress={() => empezar('vi')} />
            {fotoIdDisponible() && (
              <Baldosa titulo="Tengo una foto" pie="prueba: te sugerimos 3" especieId="turdus-falcklandii" icono="camera" activo={false} ancho="100%" alto={120}
                onPress={() => router.push(`/foto-ave${lugarEf ? `?lugar=${lugarEf}` : ''}`)} />
            )}
            <Baldosa titulo="Sé su nombre" pie="chucao, tucúquere…" icono="search" activo={false} alto={110} onPress={() => router.push('/buscar')} />
            {l ? <Baldosa titulo={`Hojear ${nombreLugar}`} pie="fotos, las probables primero" icono="images" activo={false} alto={110} onPress={() => router.push(`/lugar/${l.properties.id}`)} />
              : <View style={{ width: '48%', flexGrow: 1 }} />}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 }}>
            <Ionicons name="volume-low-outline" size={18} color={color.textoSuave} />
            <Text style={{ flex: 1, fontSize: 13, color: color.textoSuave }}>Cantos bajito, para comparar. Nunca para llamar al ave.</Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ---------- ¿Dónde estás? ----------
  if (paso === 'lugar') {
    const base = buscarLugares(qLugar);
    const ordenados = (distancias ? base.slice().sort((a, b) => (distancias.get(a.properties.id) ?? 1e9) - (distancias.get(b.properties.id) ?? 1e9))
      : [...lugaresDelSur().filter((x) => base.includes(x)), ...base.filter((x) => !lugaresDelSur().includes(x))]).slice(0, 8);
    const total = l ? candidatas(l.properties.id, mes, { modo }).total : 0;
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          {cabecera}
          <Titulo texto="¿Dónde estás?" sub="Solo el parque, nunca el punto exacto." />
          {l && !eligiendoLugar && (
            <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
              <FotoLugar lugar={l} alto={130} sinTexto />
              <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={2}>{nombreLugar}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>{[km(l.properties.id) != null ? textoDistancia(km(l.properties.id)!) : nombreCorto(regionDe(l)), `${MESES[mes - 1]}: ${total} aves posibles`].join(' · ')}</Text>
                </View>
                <Pressable onPress={() => setEligiendoLugar(true)} accessibilityRole="button" accessibilityLabel={tr('Cambiar de lugar')}
                  style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, justifyContent: 'center' }}>
                  <Text style={{ fontWeight: '700', color: color.texto }}>Cambiar</Text>
                </Pressable>
              </View>
            </View>
          )}
          {(!l || eligiendoLugar) && (
            <View style={{ gap: 6 }}>
              <TextInput value={qLugar} onChangeText={setQLugar} placeholder={tr('Busca un parque, reserva o humedal')} placeholderTextColor={color.textoSuave} accessibilityLabel={tr('Buscar lugar')}
                style={{ fontSize: 16, borderWidth: 1.5, borderColor: color.riel, borderRadius: 14, padding: 12, backgroundColor: color.tarjeta, color: color.texto }} />
              {ordenados.map((x) => (
                <Pressable key={x.properties.id} onPress={() => { setLugarId(x.properties.id); setEnCiudad(false); setEligiendoLugar(false); setQLugar(''); }} accessibilityRole="button" accessibilityLabel={tr(x.properties.nombre)}
                  style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
                  <Ionicons name={esDestacado(x) ? 'star' : 'leaf-outline'} size={18} color={color.bosque} />
                  <Text style={{ flex: 1, fontSize: 16, color: color.texto }} numberOfLines={1}>{nombreSinTipo(x.properties.nombre)}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>{km(x.properties.id) != null ? textoDistancia(km(x.properties.id)!) : nombreCorto(regionDe(x))}</Text>
                </Pressable>
              ))}
              {!distancias && <Text style={{ fontSize: 13, color: color.textoSuave }}>Sin tu ubicación: primero los lugares del sur. Puedes escribir el nombre.</Text>}
            </View>
          )}
        </ScrollView>
        {pie(<View style={{ gap: 8 }}>
          <BotonGrande texto={l ? `Sí, estoy en ${nombreLugar}` : 'Elige un lugar'} desactivado={!l} onPress={() => setPaso(modo === 'oi' ? 'sonido' : 'tamano')} />
          <BotonGrande texto="No estoy en un parque (ciudad o campo)" secundario onPress={() => { setEnCiudad(true); setEligiendoLugar(false); setPaso(modo === 'oi' ? 'sonido' : 'tamano'); }} />
        </View>)}
      </View>
    );
  }

  // ---------- La escuché ----------
  if (paso === 'sonido') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿Cómo sonaba?" sub="Toca ▶ y compara." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {SONIDOS.map((s) => {
              const ej = ejemploDeSonido(s.id, lugarEf, mes);
              return (
                <Baldosa key={s.id} titulo={s.titulo} pie={s.detalle} especieId={ej?.id ?? s.ejemplo} activo={sonido === s.id} onPress={() => setSonido(s.id)}
                  extra={ej?.sonido ? <Canto sonido={ej.sonido} nombre={`ejemplo: ${ej.nombre_comun}`} /> : undefined} />
              );
            })}
            <Baldosa titulo="No sé" pie="muéstrame todas" icono="help" activo={sonido === 'nose'} onPress={() => setSonido('nose')} />
          </View>
        </ScrollView>
        {pie(<BotonGrande texto="Siguiente" desactivado={!sonido} onPress={() => setPaso('deDonde')} />)}
      </View>
    );
  }
  if (paso === 'deDonde' || paso === 'dondeVi') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto={paso === 'deDonde' ? '¿De dónde venía?' : '¿Dónde estaba?'} sub="Más o menos." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {DONDES.map((d) => (
              <Baldosa key={d.id} titulo={d.titulo} pie={d.detalle} especieId={EJEMPLO_DONDE[d.id]} icono={ICONO_DONDE[d.id]} activo={donde === d.id} alto={104} ancho="31%" onPress={() => setDonde(d.id)} />
            ))}
            <Baldosa titulo="No sé" icono="help" activo={donde === 'nose'} alto={104} ancho="31%" onPress={() => setDonde('nose')} />
          </View>
        </ScrollView>
        {pie(<BotonGrande texto="Ver candidatas" desactivado={!donde} onPress={() => { setI(0); setPaso('candidatas'); }} />)}
      </View>
    );
  }

  // ---------- La vi ----------
  if (paso === 'tamano') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿De qué tamaño?" sub="Más o menos como…" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {TAMANOS.map((t) => <Baldosa key={t.id} titulo={t.titulo.replace(/^Como (un|una) /, '')} pie={t.detalle} especieId={EJEMPLO_TAMANO[t.id]} icono={t.id === 'gallina' ? 'egg-outline' : undefined} activo={tamano === t.id} onPress={() => setTamano(t.id)} />)}
          </View>
        </ScrollView>
        {pie(<BotonGrande texto={tamano ? 'Siguiente' : 'No me fijé, siguiente'} onPress={() => setPaso('colores')} />)}
      </View>
    );
  }
  if (paso === 'colores') {
    const tog = (c: Color) => setColores(colores.includes(c) ? colores.filter((x) => x !== c) : colores.length < 2 ? [...colores, c] : [colores[1], c]);
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿Qué colores?" sub="Hasta dos." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {COLORES.map((c) => (
              <Baldosa key={c.id} titulo={c.titulo} swatch={c.hex} activo={colores.includes(c.id)} alto={84} ancho="31%" onPress={() => tog(c.id)} />
            ))}
          </View>
        </ScrollView>
        {pie(<BotonGrande texto={colores.length ? 'Siguiente' : 'No me fijé, siguiente'} onPress={() => setPaso('dondeVi')} />)}
      </View>
    );
  }

  // ---------- Candidatas ----------
  if (paso === 'candidatas') {
    const tituloLugar = l ? nombreLugar : 'el sur';
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          {duda && <Text style={{ fontSize: 13, fontWeight: '700', color: color.bosque }}>Tu duda del {new Date(duda.fecha).getDate()} de {mesMin(new Date(duda.fecha).getMonth())}</Text>}
          {lista.length === 0 ? (
            <>
              <Titulo texto="Nada calza aquí" sub={`En ${tituloLugar} en ${mesMin(mes - 1)} no hay registros de aves así.`} />
              <Chucao tamano={120} pose="alerta" animacion="buscar" borde={color.fondo} style={{ alignSelf: 'center', marginVertical: 12 }} />
              {res.sinPista > 0 && <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>{res.sinPista} {res.sinPista === 1 ? 'ave de aquí aún no tiene esa pista' : 'aves de aquí aún no tienen esa pista'}: puedes hojear el lugar o buscar por nombre.</Text>}
              {!ampliar && l && <BotonGrande texto="Buscar en toda la región" secundario onPress={() => setAmpliar(true)} />}
              {modo === 'oi' && sonido !== 'nose' && <BotonGrande texto="Probar con otro sonido" secundario onPress={() => setPaso('sonido')} />}
              {modo === 'vi' && tamano && <BotonGrande texto="Probar con otro tamaño" secundario onPress={() => setPaso('tamano')} />}
            </>
          ) : (
            <>
              <Titulo texto={lista.length === 1 ? 'Parece ser esta' : '¿Cuál se parece?'} sub={resumen} />
              {ampliar && <Text style={{ fontSize: 13, fontWeight: '700', color: color.tierra }}>Buscando en toda la región, no solo en este lugar.</Text>}
              {lista.slice(0, 12).map((c, k) => (
                <View key={c.especie.id} style={{ flexDirection: 'row', gap: 12, padding: 10, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center' }}>
                  <Pressable onPress={() => { setI(k); setPaso('comparar'); }} accessibilityRole="button" accessibilityLabel={tr(`Ver ${c.especie.nombre_comun} en grande`)} style={{ width: 92 }}>
                    <FotoAve especie={c.especie} vista={vistas.has(c.especie.id)} alto={92} redondeo={14} atenuar={false} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={1}>{c.especie.nombre_comun}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: c.nivel ? nivelColor[c.nivel] : color.textoSuave }}>{nivelTexto(c.nivel, mes)}</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {modo === 'oi' && (c.especie.sonido ? <View style={{ width: 118 }}><Canto sonido={c.especie.sonido} nombre={c.especie.nombre_comun} sobreFoto /></View>
                        : <Text style={{ fontSize: 12, color: color.textoSuave, alignSelf: 'center' }}>Sin grabación aún</Text>)}
                      <Pressable onPress={() => { setI(k); setPaso('comparar'); }} accessibilityRole="button" accessibilityLabel={tr(`¿Es ${c.especie.nombre_comun}?`)}
                        style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, justifyContent: 'center' }}>
                        <Text style={{ fontWeight: '800', color: color.texto }}>¿Es esta?</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
              {(lista.length > 12 || res.sinPista > 0) && <Text style={{ fontSize: 12, color: color.textoSuave }}>
                {lista.length > 12 ? `Las 12 más probables de ${lista.length}. ` : ''}{res.sinPista > 0 ? `${res.sinPista} aves de aquí aún sin esa pista.` : ''}
              </Text>}
            </>
          )}
          <BotonGrande texto={duda ? 'Sigue siendo una duda' : 'Ninguna. Guardar la duda'} secundario onPress={duda ? () => router.back() : guardarLaDuda} />
        </ScrollView>
      </View>
    );
  }

  // ---------- ¿Es esta? ----------
  const c = lista[Math.min(i, lista.length - 1)];
  if (!c) { setPaso('candidatas'); return null; }
  const e = c.especie;
  const texto = textoDe(e.id);
  const p = pistaDe(e.id);
  const sig = lista[(i + 1) % lista.length];
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr('') }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <FotoAve especie={e} vista={vistas.has(e.id)} alto={320} redondeo={0} atenuar={false} />
        <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel={tr('Volver a las candidatas')}
          style={{ position: 'absolute', left: 12, top: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </Pressable>
        <View style={{ padding: 16, gap: 10 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>{i + 1} de {lista.length}</Text>
          <Text style={{ fontSize: 32, fontWeight: '800', lineHeight: 34, color: color.texto }} accessibilityRole="header">{e.nombre_comun}</Text>
          <Text style={{ fontSize: 15, color: color.textoSuave }}><Text style={{ fontStyle: 'italic' }}>{e.nombre_cientifico}</Text>{texto?.tamano ? ` · ${texto.tamano}` : p?.tamano_cm ? ` · ${p.tamano_cm} cm` : ''}</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.nivel ? nivelColor[c.nivel] : color.textoSuave }}>{nivelTexto(c.nivel, mes)}</Text>
          {e.sonido ? <View style={{ flexDirection: 'row' }}><Canto sonido={e.sonido} nombre={e.nombre_comun} /></View>
            : <Text style={{ fontSize: 14, color: color.textoSuave }}>Aún no tenemos una grabación con licencia libre de esta ave.</Text>}
          {/* Pistas cortas con nuestras palabras (pistas.json), no párrafos copiados: colores, tamaño, dónde y cómo suena. */}
          {p && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {p.colores.map((cId) => { const cc = COLORES.find((x) => x.id === cId); return cc ? (
                <View key={cId} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 10, borderRadius: 999, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: cc.hex }} /><Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{cc.titulo}</Text>
                </View>) : null; })}
              {tamanoDe(e.id) && <Pista icono="resize" texto={TAMANOS.find((x) => x.id === tamanoDe(e.id))?.titulo.replace(/^Como (un|una) /, 'como $1 ') ?? ''} />}
              {p.donde.slice(0, 2).map((d) => <Pista key={d} icono={ICONO_DONDE[d]} texto={DONDES.find((x) => x.id === d)?.titulo.toLowerCase() ?? d} />)}
              {p.sonido.slice(0, 2).map((s) => <Pista key={s} icono="ear" texto={SONIDOS.find((x) => x.id === s)?.titulo.toLowerCase() ?? s} />)}
            </View>
          )}
          <Creditos e={e} />
        </View>
      </ScrollView>
      {pie(<>
        <BotonGrande texto="Sí, es esta" onPress={() => esEsta(e)} />
        {lista.length > 1
          ? <BotonGrande texto={`No, ver ${sig.especie.nombre_comun}`} secundario onPress={() => setI((i + 1) % lista.length)} />
          : <BotonGrande texto={duda ? 'No es. Volver' : 'No es. Guardar la duda'} secundario onPress={duda ? () => router.back() : guardarLaDuda} />}
      </>)}
    </View>
  );
}
