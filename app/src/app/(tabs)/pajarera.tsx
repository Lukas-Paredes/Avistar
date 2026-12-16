// La Pajarera DE MUESTRA: así se verá cuando haya gente de verdad (necesita servidor y cuentas).
// Todo es de ejemplo y local: las fotos son las de la app (con su autor), los nombres son inventados,
// los aleteos y votos se quedan en esta pantalla. Siempre el parque, nunca el punto exacto; sin aves sensibles.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { nombreSinTipo } from '../../componentes/Cercania';
import { Pestanas } from '../../componentes/Pestanas';
import { FotoLugar } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { especie, fuenteFoto, lugar, mesActual } from '../../datos';
import { avesDelLugar, esDestacado, lugaresDelSur } from '../../datos/explorar';
import { semana } from '../../datos/temporada';
import { elegirFotoSuelta } from '../../almacen/MisFotos';
import type { Especie } from '../../datos/tipos';
import { color } from '../../tema';
import { useNetworkState } from 'expo-network';
import { EstadoVacio } from '../../componentes/chucao/EstadoVacio';

type Post = { id: string; ave: string; lugar: string; persona: string; aleteos: number; cuando: string };

// Personas de ejemplo (nombres inventados) y aves reales de la app. El muro se arma con aves que de verdad
// son muy probables este mes en parques destacados del sur, y cambia cada semana (8 de un pozo grande).
const PERSONAS = ['Camila', 'Tomás', 'Javiera', 'Diego', 'Antonia', 'Martín', 'Sofía', 'Benjamín', 'Isidora', 'Vicente', 'Florencia', 'Matías'];
const CUANDO = ['ayer', 'ayer', 'hace 2 días', 'hace 2 días', 'hace 3 días', 'hace 4 días', 'hace 5 días', 'hace 6 días'];
function armarMuro(): Post[] {
  const mes = mesActual();
  const sem = semana();
  const pozo: { ave: string; lugar: string }[] = [];
  for (const l of lugaresDelSur().filter((x) => x.properties.tipo === 'parque' || esDestacado(x))) {
    for (const a of avesDelLugar(l.properties.id, mes)) {
      if (a.nivelMes === 'muy_probable' && a.especie.foto && !a.especie.sensible) pozo.push({ ave: a.especie.id, lugar: l.properties.id });
    }
  }
  const usadas = new Set<string>();
  const muro: Post[] = [];
  for (let k = 0; muro.length < 8 && k < pozo.length; k++) {
    const x = pozo[(sem * 37 + k * 101) % pozo.length];
    if (usadas.has(x.ave)) continue;
    usadas.add(x.ave);
    const n = muro.length;
    muro.push({ id: `s${sem}-${x.ave}`, ave: x.ave, lugar: x.lugar, persona: `${PERSONAS[(sem + n * 5) % PERSONAS.length]} (ejemplo)`,
      aleteos: 12 + ((sem * 13 + n * 29) % 80), cuando: CUANDO[n] });
  }
  return muro.length ? muro : FEED_FIJO;
}
const FEED_FIJO: Post[] = [
  { id: 'p1', ave: 'scelorchilus-rubecula', lugar: 'parque-nacional-puyehue', persona: 'Camila (ejemplo)', aleteos: 34, cuando: 'ayer' },
  { id: 'p2', ave: 'campephilus-magellanicus', lugar: 'parque-nacional-conguillio', persona: 'Tomás (ejemplo)', aleteos: 81, cuando: 'ayer' },
];
const FEED = armarMuro();
// Historias de amigos (de ejemplo): el ave que cada uno vio hace poco. Al tocar se abre la historia del ave.
const HISTORIAS = [
  { persona: 'Camila', ave: 'tachuris-rubrigastra' }, { persona: 'Tomás', ave: 'campephilus-magellanicus' },
  { persona: 'Sofía', ave: 'megaceryle-torquata' }, { persona: 'Diego', ave: 'sephanoides-sephaniodes' },
  { persona: 'Antonia', ave: 'enicognathus-ferrugineus' },
];
const PARQUES = ['parque-nacional-puyehue', 'parque-nacional-chiloe', 'parque-nacional-conguillio'];
// "¿Qué ave es?": una foto de ejemplo para que la gente ayude a reconocerla.
const ADIVINA = { ave: 'pteroptochos-tarnii', lugar: 'parque-nacional-alerce-andino', opciones: ['Hued hued', 'Chucao', 'Churrín del sur'] };

const CLAVE = 'avistar.pajarera.muestra.v1';
type Seg = 'vuelo' | 'mas' | 'guard' | 'perfil';
const corto = (id: string) => nombreSinTipo(lugar(id)?.properties.nombre ?? '');

export default function Pajarera() {
  const red = useNetworkState();
  const [seg, setSeg] = useState<Seg>('vuelo');
  const [parque, setParque] = useState<string | null>(null);
  const [aleteados, setAleteados] = useState<Set<string>>(new Set());
  const [guardados, setGuardados] = useState<Set<string>>(new Set());
  // Aleteos y guardadas de la muestra se recuerdan en el teléfono (nada sale de ahí).
  const cargado = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE).then((v) => {
      const x = v ? JSON.parse(v) : null;
      if (x) { setAleteados(new Set(x.aleteados ?? [])); setGuardados(new Set(x.guardados ?? [])); }
      cargado.current = true;
    }).catch(() => { cargado.current = true; });
  }, []);
  useEffect(() => {
    if (cargado.current) AsyncStorage.setItem(CLAVE, JSON.stringify({ aleteados: [...aleteados], guardados: [...guardados] })).catch(() => {});
  }, [aleteados, guardados]);
  const [voto, setVoto] = useState<string | null>(null);
  const alternar = (s: Set<string>, id: string) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; };

  const lista = useMemo(() => {
    // El orden de "En vuelo" cambia cada día, para que no se vea siempre lo mismo.
    const dia = Math.floor(Date.now() / 864e5) % FEED.length;
    const rotado = [...FEED.slice(dia), ...FEED.slice(0, dia)];
    let l = rotado.filter((p) => !especie(p.ave)?.sensible && (!parque || p.lugar === parque));
    if (seg === 'mas') l = l.slice().sort((a, b) => b.aleteos - a.aleteos);
    if (seg === 'guard') l = FEED.filter((p) => guardados.has(p.id));
    return l;
  }, [seg, parque, guardados]);

  // Sin señal: La Pajarera necesita internet (cuando sea de verdad). El chucao duerme y espera.
  if (red.isConnected === false || red.isInternetReachable === false) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <EstadoVacio tipo="durmiendo" titulo="Sin señal, el chucao duerme" texto="La Pajarera vuelve cuando haya internet. Lo que marques se guarda igual en tu teléfono." />
      </ScrollView>
    );
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ paddingVertical: 12, gap: 12, paddingBottom: 32 }}>
      <View style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: color.aviso }}>
        <Ionicons name="information-circle-outline" size={18} color={color.texto} />
        <Text style={{ flex: 1, fontSize: 14, color: color.texto }}>Muestra: pronto con gente de verdad. Los nombres son de ejemplo.</Text>
      </View>

      {/* Historias de amigos (ejemplo): quién vio qué ave hace poco */}
      {(seg === 'vuelo' || seg === 'mas') && (
        <View style={{ gap: 8 }}>
          <View style={{ paddingHorizontal: 16 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} accessibilityRole="header">Lo que vieron tus amigos</Text>
            <Text style={{ fontSize: 14, color: color.textoSuave }}>Toca un círculo para ver el ave que vio. Son amigos de ejemplo.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {HISTORIAS.map((h) => ({ ...h, e: especie(h.ave) })).filter((h) => h.e && !h.e.sensible).map(({ persona, e }) => (
              <Pressable key={persona} onPress={() => router.push(`/historia/${e!.id}`)} accessibilityRole="button"
                accessibilityLabel={`${persona} vio ${e!.nombre_comun}`} style={{ width: 80, alignItems: 'center', gap: 2 }}>
                <View style={{ width: 70, height: 70, borderRadius: 35, padding: 3, borderWidth: 2.5, borderColor: color.acento }}>
                  <Image source={fuenteFoto(e!)} style={{ width: '100%', height: '100%', borderRadius: 31 }} contentFit="cover" />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: color.texto }} numberOfLines={1}>{persona}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave, textAlign: 'center' }} numberOfLines={2}>vio {e!.nombre_comun}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Pestañas */}
      <View style={{ marginHorizontal: 16 }}>
        <Pestanas desplazable valor={seg} onCambio={setSeg}
          opciones={[['vuelo', 'En vuelo'], ['mas', 'Más aleteos'], ['guard', 'Guardadas', guardados.size], ['perfil', 'Mi perfil']] as const} />
      </View>

      {seg === 'perfil' ? <Perfil /> : (
        <View style={{ gap: 12 }}>
          <Text style={{ marginHorizontal: 16, fontSize: 14, color: color.textoSuave }}>
            {seg === 'vuelo' ? 'Lo último, con un día de atraso. Así nadie sabe dónde andas hoy.'
              : seg === 'mas' ? 'Las fotos con más aleteos de siempre.' : 'Fotos de otros que te gustaron. Solo tú las ves.'}
          </Text>
          {seg !== 'guard' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
              {[null, ...PARQUES].map((p) => {
                const activo = parque === p;
                const l = p ? lugar(p) : undefined;
                return (
                  <Pressable key={p ?? 'todos'} onPress={() => setParque(p)} accessibilityRole="button" accessibilityState={{ selected: activo }}
                    accessibilityLabel={p ? corto(p) : 'Todos los parques'} style={{ width: 76, alignItems: 'center', gap: 5 }}>
                    <View style={{ width: 68, height: 68, borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: activo ? color.acento : 'transparent',
                      backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
                      {l ? <FotoLugar lugar={l} alto={62} sinTexto /> : <Ionicons name="earth" size={28} color={color.acentoClaro} />}
                    </View>
                    <Text style={{ fontSize: 12, lineHeight: 15, textAlign: 'center', fontWeight: activo ? '800' : '600', color: activo ? color.texto : color.textoSuave }} numberOfLines={2}>
                      {p ? corto(p) : 'Todos'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          {seg === 'vuelo' && (!parque || parque === ADIVINA.lugar) && <QueAve voto={voto} setVoto={setVoto} />}
          {lista.length === 0 && seg === 'guard' && (
            <Text style={{ marginHorizontal: 16, fontSize: 16, color: color.textoSuave }}>Aún no guardas ninguna. Toca ☆ en una foto.</Text>
          )}
          {lista.map((p) => (
            <Tarjeta key={p.id} p={p} aleteado={aleteados.has(p.id)} guardado={guardados.has(p.id)}
              onAletear={() => setAleteados((s) => alternar(s, p.id))} onGuardar={() => setGuardados((s) => alternar(s, p.id))} />
          ))}
          <Text style={{ marginHorizontal: 16, fontSize: 13, lineHeight: 18, color: color.textoSuave }}>
            Fotos de ejemplo de Wikimedia Commons e iNaturalist, con su autor. En la app de verdad serán las de la gente.
            Siempre el parque, nunca el punto exacto. Las aves amenazadas no aparecen.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function Tarjeta({ p, aleteado, guardado, onAletear, onGuardar }: { p: Post; aleteado: boolean; guardado: boolean; onAletear: () => void; onGuardar: () => void }) {
  const e = especie(p.ave);
  if (!e) return null;
  return (
    <View style={{ marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="person" size={18} color={color.textoSuave} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto }}>{p.persona}</Text>
          <Text style={{ fontSize: 13, color: color.textoSuave }}>{corto(p.lugar)} · {p.cuando}</Text>
        </View>
      </View>
      <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ver ficha de ${e.nombre_comun}`}>
        <Image source={fuenteFoto(e)} style={{ width: '100%', height: 260 }} contentFit="cover" accessibilityLabel={e.nombre_comun} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>{e.nombre_comun}</Text>
          {e.foto && <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={2}>Foto de ejemplo: {e.foto.autor}, {e.foto.licencia}</Text>}
        </View>
        <Pressable onPress={onAletear} accessibilityRole="button" accessibilityState={{ selected: aleteado }}
          accessibilityLabel={`Aletear, ${p.aleteos + (aleteado ? 1 : 0)} aleteos`}
          style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6,
            backgroundColor: aleteado ? color.acento : 'transparent', borderWidth: 1.5, borderColor: aleteado ? color.acento : color.borde }}>
          <Ionicons name="leaf" size={18} color={aleteado ? color.acentoTexto : color.texto} style={{ transform: [{ rotate: '-30deg' }] }} />
          <Text style={{ fontWeight: '800', color: aleteado ? color.acentoTexto : color.texto }}>{p.aleteos + (aleteado ? 1 : 0)}</Text>
        </Pressable>
        <Pressable onPress={onGuardar} accessibilityRole="button" accessibilityState={{ selected: guardado }} accessibilityLabel={guardado ? 'Quitar de guardadas' : 'Guardar foto'}
          style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: color.borde }}>
          <Ionicons name={guardado ? 'star' : 'star-outline'} size={20} color={color.texto} />
        </Pressable>
      </View>
    </View>
  );
}

function QueAve({ voto, setVoto }: { voto: string | null; setVoto: (v: string) => void }) {
  const e = especie(ADIVINA.ave);
  if (!e) return null;
  const votos = voto ? 3 : 2; // muestra: con tu voto se confirma
  return (
    <View style={{ marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
      <Image source={fuenteFoto(e)} style={{ width: '100%', height: 220 }} contentFit="cover" accessibilityLabel="Foto de un ave por reconocer" />
      <View style={{ padding: 12, gap: 8 }}>
        <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>¿Qué ave es?</Text>
        <Text style={{ fontSize: 13, color: color.textoSuave }}>
          {corto(ADIVINA.lugar)} · ayer · {voto ? (voto === e.nombre_comun ? `Confirmada: ${e.nombre_comun}` : `Por confirmar. La mayoría dice ${e.nombre_comun}`) : `Por confirmar · ${votos} de 3`}
        </Text>
        {!voto && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
            {ADIVINA.opciones.map((o) => (
              <Pressable key={o} onPress={() => setVoto(o)} accessibilityRole="button"
                style={{ width: '48.5%', minHeight: 52, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center', borderWidth: 1.5, borderColor: color.borde, backgroundColor: color.tarjeta }}>
                <Text style={{ fontWeight: '700', color: color.texto }}>{o}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {e.foto && <Text style={{ fontSize: 13, color: color.textoSuave }}>Foto de ejemplo: {e.foto.autor}, {e.foto.licencia}</Text>}
      </View>
    </View>
  );
}

function Perfil() {
  return (
    <View style={{ marginHorizontal: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="person" size={30} color={color.textoSuave} />
        </View>
        <View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>Tu perfil</Text>
          <Text style={{ fontSize: 14, color: color.textoSuave }}>0 fotos subidas · 0 aleteos recibidos</Text>
        </View>
      </View>
      <Pressable onPress={async () => {
          const uri = await elegirFotoSuelta();
          if (uri) router.push(`/anotar?foto=${encodeURIComponent(uri)}`);
        }} accessibilityRole="button" accessibilityLabel="Subir foto: elige una foto de tu galería"
        style={{ minHeight: 56, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
        <Ionicons name="add" size={22} color={color.acentoTexto} />
        <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>Subir foto</Text>
      </Pressable>
      <Text style={{ fontSize: 14, lineHeight: 20, color: color.textoSuave }}>
        En la muestra, "Subir foto" te pide una foto de tu galería y después qué ave es. Queda en tu lámina y solo en tu teléfono hasta que exista la Pajarera de verdad, y siempre decides tú qué compartes.
      </Text>
    </View>
  );
}
