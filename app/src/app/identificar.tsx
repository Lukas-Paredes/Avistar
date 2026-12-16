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
import { FotoAve } from '../componentes/FotoAve';
import { FotoLugar } from '../componentes/Tarjetas';
import { Text } from '../componentes/Texto';
import { buscarLugares, lugar, lugaresVisibles, MESES, mesActual, TEXTO_NIVEL, textoDe } from '../datos';
import { esDestacado, lugaresDelSur, nombreCorto, regionDe } from '../datos/explorar';
import { textoDistancia } from '../datos/geo';
import { candidatas, COLORES, DONDES, ejemploDeSonido, HAY_PISTAS, pistaDe, SONIDOS, TAMANOS, type Candidata, type Color, type Donde, type Respuestas, type Sonido, type Tamano } from '../datos/pistas';
import type { Especie } from '../datos/tipos';
import { color, nivelColor } from '../tema';

type Paso = 'puertas' | 'lugar' | 'sonido' | 'deDonde' | 'tamano' | 'colores' | 'dondeVi' | 'candidatas' | 'comparar';

function Titulo({ texto, sub }: { texto: string; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', lineHeight: 30, color: color.texto }} accessibilityRole="header">{texto}</Text>
      {sub && <Text style={{ fontSize: 15, color: color.textoSuave }}>{sub}</Text>}
    </View>
  );
}

/** Opción grande que se marca al tocar. `extra` va a la derecha (por ejemplo, un botón para oír un ejemplo). */
function Opcion({ titulo, detalle, activo, onPress, extra, izquierda }: { titulo: string; detalle?: string; activo: boolean; onPress: () => void; extra?: React.ReactNode; izquierda?: React.ReactNode }) {
  return (
    // El botón de oír va FUERA del Pressable (un botón no puede ir dentro de otro): la fila es una View y la parte que se toca, un Pressable.
    <View style={{ minHeight: 64, borderRadius: 18, borderWidth: 1.5, borderColor: activo ? color.activo : color.borde, backgroundColor: activo ? color.activo : color.tarjeta,
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: extra ? 10 : 0 }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }} accessibilityLabel={`${titulo}${detalle ? `: ${detalle}` : ''}`}
        style={{ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
        {izquierda}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: activo ? color.activoTexto : color.texto }}>{titulo}</Text>
          {detalle && <Text style={{ fontSize: 13, color: activo ? color.activoTexto : color.textoSuave }}>{detalle}</Text>}
        </View>
      </Pressable>
      {extra}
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

function Puerta({ icono, titulo, detalle, onPress }: { icono: keyof typeof Ionicons.glyphMap; titulo: string; detalle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${titulo}. ${detalle}`}
      style={{ minHeight: 84, borderRadius: 22, borderWidth: 1.5, borderColor: color.borde, backgroundColor: color.tarjeta, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icono} size={26} color={color.acentoClaro} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>{titulo}</Text>
        <Text style={{ fontSize: 14, color: color.textoSuave }}>{detalle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
    </Pressable>
  );
}

const nivelTexto = (n: Candidata['nivel'], mes: number) =>
  n === 'muy_probable' ? `● Muy probable aquí en ${MESES[mes - 1].toLowerCase()}` : n ? `${TEXTO_NIVEL[n]} en ${MESES[mes - 1].toLowerCase()}` : 'Sin registros en este lugar';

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
  useEffect(() => { if (!lugarId && sugerido) setLugarId(sugerido); }, [sugerido, lugarId]);

  const l = lugarId ? lugar(lugarId) : undefined;
  const nombreLugar = l ? nombreSinTipo(l.properties.nombre) : 'Elige un lugar';
  const respuestas: Respuestas = { modo, sonido, donde, tamano, colores };
  const res = useMemo(() => candidatas(lugarId, mes, respuestas, ampliar), [lugarId, mes, modo, sonido, donde, tamano, colores, ampliar]);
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
    guardarDuda({ modo, sonido, donde, tamano, colores, lugar: lugarId, ampliar, candidatas: lista.slice(0, 6).map((c) => c.especie.id) });
    router.replace('/duda-guardada');
  };
  const esEsta = (e: Especie) => {
    if (duda) quitarDuda(duda.id);
    router.push(`/ave/${e.id}${lugarId ? `?lugar=${lugarId}` : ''}`);
  };

  const cabecera = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver"
        style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: color.borde, backgroundColor: color.tarjeta, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="chevron-back" size={22} color={color.texto} />
      </Pressable>
      {paso !== 'puertas' && paso !== 'lugar' && (
        <Pressable onPress={() => setPaso('lugar')} accessibilityRole="button" accessibilityLabel={`Lugar: ${nombreLugar}, ${MESES[mes - 1]}. Cambiar`}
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
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          <Titulo texto="¿Qué ave es?" sub="Sin cámara ni magia: tres o cuatro toques." />
          <Puerta icono="ear-outline" titulo="La escuché" detalle="Cómo sonaba y de dónde venía" onPress={() => empezar('oi')} />
          <Puerta icono="eye-outline" titulo="La vi" detalle="Tamaño, colores y dónde estaba" onPress={() => empezar('vi')} />
          <Puerta icono="search-outline" titulo="Sé su nombre" detalle='Escribe "chucao" o "tucúquere"' onPress={() => router.push('/buscar')} />
          {l && <Puerta icono="images-outline" titulo={`Hojear las de ${nombreLugar}`} detalle="Fotos, las más probables primero" onPress={() => router.push(`/lugar/${l.properties.id}`)} />}
          <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16, backgroundColor: color.aviso, marginTop: 6 }}>
            <Ionicons name="volume-low-outline" size={22} color={color.texto} />
            <Text style={{ flex: 1, fontSize: 14, color: color.texto }}>Escucha los cantos con audífonos o bajito. Son para comparar, nunca para llamar al ave. Si se va, se fue.</Text>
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
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          {cabecera}
          <Titulo texto="¿Dónde estás?" sub="Solo el parque o humedal, nunca el punto exacto. Las aves de ahí en este mes salen primero." />
          {l && !eligiendoLugar && (
            <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
              <FotoLugar lugar={l} alto={130} sinTexto />
              <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={2}>{nombreLugar}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>{[km(l.properties.id) != null ? textoDistancia(km(l.properties.id)!) : nombreCorto(regionDe(l)), `${MESES[mes - 1]}: ${total} aves posibles`].join(' · ')}</Text>
                </View>
                <Pressable onPress={() => setEligiendoLugar(true)} accessibilityRole="button" accessibilityLabel="Cambiar de lugar"
                  style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, justifyContent: 'center' }}>
                  <Text style={{ fontWeight: '700', color: color.texto }}>Cambiar</Text>
                </Pressable>
              </View>
            </View>
          )}
          {(!l || eligiendoLugar) && (
            <View style={{ gap: 6 }}>
              <TextInput value={qLugar} onChangeText={setQLugar} placeholder="Busca un parque, reserva o humedal" placeholderTextColor={color.textoSuave} accessibilityLabel="Buscar lugar"
                style={{ fontSize: 16, borderWidth: 1.5, borderColor: color.riel, borderRadius: 14, padding: 12, backgroundColor: color.tarjeta, color: color.texto }} />
              {ordenados.map((x) => (
                <Pressable key={x.properties.id} onPress={() => { setLugarId(x.properties.id); setEligiendoLugar(false); setQLugar(''); }} accessibilityRole="button" accessibilityLabel={x.properties.nombre}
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
        {pie(<BotonGrande texto={l ? `Sí, estoy en ${nombreLugar}` : 'Elige un lugar'} desactivado={!l} onPress={() => setPaso(modo === 'oi' ? 'sonido' : 'tamano')} />)}
      </View>
    );
  }

  // ---------- La escuché ----------
  if (paso === 'sonido') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿Cómo sonaba?" sub="Toca ▶ para oír un ejemplo de cada tipo (bajito)." />
          {SONIDOS.map((s) => {
            const ej = ejemploDeSonido(s.id, lugarId, mes);
            return (
              <Opcion key={s.id} titulo={s.titulo} detalle={s.detalle} activo={sonido === s.id} onPress={() => setSonido(s.id)}
                extra={ej?.sonido ? <View style={{ width: 120 }}><Canto sonido={ej.sonido} nombre={`ejemplo: ${ej.nombre_comun}`} sobreFoto={sonido === s.id} /></View> : undefined} />
            );
          })}
          <Opcion titulo="No sé" detalle="me muestra todas" activo={sonido === 'nose'} onPress={() => setSonido('nose')} />
        </ScrollView>
        {pie(<BotonGrande texto="Siguiente" desactivado={!sonido} onPress={() => setPaso('deDonde')} />)}
      </View>
    );
  }
  if (paso === 'deDonde' || paso === 'dondeVi') {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto={paso === 'deDonde' ? '¿De dónde venía?' : '¿Dónde estaba?'} sub="Más o menos; no importa si te equivocas." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {DONDES.map((d) => (
              <View key={d.id} style={{ width: '48%', flexGrow: 1 }}><Opcion titulo={d.titulo} detalle={d.detalle} activo={donde === d.id} onPress={() => setDonde(d.id)} /></View>
            ))}
            <View style={{ width: '48%', flexGrow: 1 }}><Opcion titulo="No sé" activo={donde === 'nose'} onPress={() => setDonde('nose')} /></View>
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
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿De qué tamaño?" sub="Compárala con un ave que conozcas. Si no aparece, prueba el tamaño de al lado." />
          {TAMANOS.map((t) => <Opcion key={t.id} titulo={t.titulo} detalle={t.detalle} activo={tamano === t.id} onPress={() => setTamano(t.id)} />)}
        </ScrollView>
        {pie(<BotonGrande texto={tamano ? 'Siguiente' : 'No me fijé, siguiente'} onPress={() => setPaso('colores')} />)}
      </View>
    );
  }
  if (paso === 'colores') {
    const tog = (c: Color) => setColores(colores.includes(c) ? colores.filter((x) => x !== c) : colores.length < 2 ? [...colores, c] : [colores[1], c]);
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          <Titulo texto="¿Qué colores viste?" sub="Hasta dos, solo los que estés seguro." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {COLORES.map((c) => (
              <View key={c.id} style={{ width: '48%', flexGrow: 1 }}>
                <Opcion titulo={c.titulo} activo={colores.includes(c.id)} onPress={() => tog(c.id)}
                  izquierda={<View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.hex, borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.2)' }} />} />
              </View>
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
        <Stack.Screen options={{ title: '' }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
          {cabecera}
          {duda && <Text style={{ fontSize: 13, fontWeight: '700', color: color.bosque }}>Tu duda del {new Date(duda.fecha).getDate()} de {MESES[new Date(duda.fecha).getMonth()].toLowerCase()}</Text>}
          {lista.length === 0 ? (
            <>
              <Titulo texto="Nada calza aquí" sub={`En ${tituloLugar} en ${MESES[mes - 1].toLowerCase()} no hay registros de aves así.`} />
              <Chucao tamano={120} pose="alerta" animacion="buscar" borde={color.fondo} style={{ alignSelf: 'center', marginVertical: 12 }} />
              {res.sinPista > 0 && <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>{res.sinPista} {res.sinPista === 1 ? 'ave de aquí aún no tiene esa pista' : 'aves de aquí aún no tienen esa pista'}: puedes hojear el lugar o buscar por nombre.</Text>}
              {!ampliar && l && <BotonGrande texto="Buscar en toda la región" secundario onPress={() => setAmpliar(true)} />}
              {modo === 'oi' && sonido !== 'nose' && <BotonGrande texto="Probar con otro sonido" secundario onPress={() => setPaso('sonido')} />}
              {modo === 'vi' && tamano && <BotonGrande texto="Probar con otro tamaño" secundario onPress={() => setPaso('tamano')} />}
            </>
          ) : (
            <>
              <Titulo texto={lista.length === 1 ? 'Parece ser esta' : `Se parecen a lo que ${modo === 'oi' ? 'oíste' : 'viste'}`} sub={resumen} />
              {ampliar && <Text style={{ fontSize: 13, fontWeight: '700', color: color.tierra }}>Buscando en toda la región, no solo en este lugar.</Text>}
              {lista.slice(0, 12).map((c, k) => (
                <View key={c.especie.id} style={{ flexDirection: 'row', gap: 12, padding: 10, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center' }}>
                  <Pressable onPress={() => { setI(k); setPaso('comparar'); }} accessibilityRole="button" accessibilityLabel={`Ver ${c.especie.nombre_comun} en grande`} style={{ width: 92 }}>
                    <FotoAve especie={c.especie} vista={vistas.has(c.especie.id)} alto={92} redondeo={14} atenuar={false} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={1}>{c.especie.nombre_comun}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: c.nivel ? nivelColor[c.nivel] : color.textoSuave }}>{nivelTexto(c.nivel, mes)}</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {modo === 'oi' && (c.especie.sonido ? <View style={{ width: 118 }}><Canto sonido={c.especie.sonido} nombre={c.especie.nombre_comun} sobreFoto /></View>
                        : <Text style={{ fontSize: 12, color: color.textoSuave, alignSelf: 'center' }}>Sin grabación aún</Text>)}
                      <Pressable onPress={() => { setI(k); setPaso('comparar'); }} accessibilityRole="button" accessibilityLabel={`¿Es ${c.especie.nombre_comun}?`}
                        style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, justifyContent: 'center' }}>
                        <Text style={{ fontWeight: '800', color: color.texto }}>¿Es esta?</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
              <Text style={{ fontSize: 13, color: color.textoSuave }}>
                {lista.length > 12 ? `${lista.length} candidatas; aquí las 12 más probables. ` : ''}Ordenadas por lo probable que son en {tituloLugar} este mes.
                {res.sinPista > 0 ? ` Otras ${res.sinPista} aves de aquí aún no tienen esa pista.` : ''}
              </Text>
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
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <FotoAve especie={e} vista={vistas.has(e.id)} alto={320} redondeo={0} atenuar={false} />
        <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver a las candidatas"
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
          {texto?.bloques?.reconocer?.[0] && (
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>Cómo reconocerla</Text>
              <Text style={{ fontSize: 15, lineHeight: 21, color: color.texto }} numberOfLines={5}>{texto.bloques.reconocer[0].texto}</Text>
            </View>
          )}
          {e.foto && <Text style={{ fontSize: 11, color: color.textoSuave }}>Foto: {e.foto.autor}, {e.foto.licencia}{e.sonido ? ` · Canto: ${e.sonido.autor}, ${e.sonido.licencia}` : ''}</Text>}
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
