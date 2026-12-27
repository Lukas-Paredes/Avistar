// "¿Quién canta?": la app escucha con el micrófono y sugiere qué aves suenan (docs/ESCUCHAR.md).
// Reconoce dentro del teléfono, sin internet. El audio no se guarda ni se envía, salvo que la persona lo comparta. Siempre decide la persona:
// la app sugiere, tú comparas con el canto grabado y confirmas. Nunca se guarda un punto exacto.
import { Ionicons } from '@expo/vector-icons';
import { Asset } from 'expo-asset';
import { requestRecordingPermissionsAsync, useAudioStream } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { useNetworkState } from 'expo-network';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useUbicacion } from '../almacen/Ubicacion';
import { Canto } from '../componentes/Canto';
import { nombreSinTipo } from '../componentes/Cercania';
import { Chucao } from '../componentes/chucao/Chucao';
import { FotoAve } from '../componentes/FotoAve';
import { Papel } from '../componentes/Papel';
import { Text } from '../componentes/Texto';
import { lugar, lugaresVisibles, mesActual, nivelEn } from '../datos';
import { PILOTO, regionDe } from '../datos/explorar';
import { Escucha, hacerWav, HZ, leerAudio, leerWav, nombreAudio, preparar, PUEDE_ESCUCHAR, NADA, soltar, type Oida, type Resultado } from '../datos/oido';
import { color } from '../tema';
import { t as tr } from '../i18n';

type Estado = 'listo' | 'oyendo' | 'pensando' | 'fin';
type Problema = 'permiso' | 'microfono' | 'motor' | 'archivo' | 'compartir' | null;
type Origen = 'microfono' | 'ejemplo' | 'archivo';
const MAXIMO_S = 60;
/** De un audio guardado se oyen los primeros dos minutos. */
const MAXIMO_ARCHIVO_S = 120;
const BARRAS = 24;
/** Más lejos que esto, el parque más cercano no dice nada de lo que suena aquí. */
const CERCA_KM = 3;

const OTRO: Record<NonNullable<Resultado['otro']>, string> = {
  rana: 'Eso parece una rana, no un ave.',
  persona: 'Escucho voces. Prueba en silencio un momento.',
  animal: 'Eso parece otro animal, no un ave.',
  ruido: 'Hay mucho ruido. Prueba más lejos de motores o música.',
};

function TarjetaAve({ o, lugarId, mes, vista, origen, grande }: { o: Oida; lugarId: string | null; mes: number; vista: boolean; origen: Origen; grande?: boolean }) {
  const e = o.especie;
  const comun = lugarId && nivelEn(lugarId, e.id, mes) === 'muy_probable';
  return (
    <Papel>
      <View style={{ flexDirection: grande ? 'column' : 'row', gap: 12, padding: 10, alignItems: grande ? 'stretch' : 'center' }}>
        <Pressable onPress={() => router.push(`/ave/${e.id}${lugarId ? `?lugar=${lugarId}` : ''}`)} accessibilityRole="button" accessibilityLabel={tr(`Ver ficha de ${e.nombre_comun}`)} style={grande ? undefined : { width: 96 }}>
          <FotoAve especie={e} vista={vista} alto={grande ? 230 : 96} redondeo={6} atenuar={false} />
        </Pressable>
        <View style={{ flex: grande ? undefined : 1, gap: 4 }}>
          <Text style={{ fontSize: grande ? 30 : 19, lineHeight: grande ? 34 : 22, fontWeight: '800', color: color.texto }} numberOfLines={2}>{e.nombre_comun}</Text>
          {comun && <Text style={{ fontSize: 13, color: color.textoSuave }}>Común aquí este mes</Text>}
          {!e.sonido && <Text style={{ fontSize: 13, color: color.textoSuave }}>Sin canto grabado para comparar</Text>}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingBottom: 10, alignItems: 'center' }}>
        {e.sonido && <View style={{ flex: 1 }}><Canto sonido={e.sonido} nombre={e.nombre_comun} /></View>}
        {/* Un canto de ejemplo nunca se puede marcar como ave escuchada. */}
        {origen !== 'ejemplo' && (
          <Pressable onPress={() => router.push(`/anotar?especie=${e.id}&como=oi${lugarId ? `&lugar=${lugarId}` : ''}`)} accessibilityRole="button" accessibilityLabel={tr(`Sí, es ${e.nombre_comun}. Marcar como escuchada`)}
            style={{ flex: 1, minHeight: 48, borderRadius: 999, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }}>{origen === 'archivo' ? 'La escuché yo' : 'Sí, es esta'}</Text>
          </Pressable>
        )}
      </View>
    </Papel>
  );
}

export default function Escuchar() {
  const params = useLocalSearchParams<{ lugar?: string; ejemplo?: string }>();
  const { distancias } = useUbicacion();
  const { vistas } = useEstado();
  const mes = mesActual();
  const red = useNetworkState();
  const sinRed = red.isConnected === false || red.isInternetReachable === false;

  // Lugar: el del parque de donde vienes o el más cercano. Solo sirve para elegir qué aves son posibles.
  const { lugarId, enElSur } = useMemo(() => {
    let id = params.lugar ?? null; let km = id ? 0 : Infinity;
    if (!id && distancias) for (const l of lugaresVisibles) { const d = distancias.get(l.properties.id) ?? Infinity; if (d < km) { km = d; id = l.properties.id; } }
    const l = id ? lugar(id) : undefined;
    return { lugarId: km <= CERCA_KM ? id : null, enElSur: !l || PILOTO.includes(regionDe(l)) };
  }, [params.lugar, distancias]);
  const l = lugarId ? lugar(lugarId) : undefined;

  const [estado, setEstado] = useState<Estado>('listo');
  const [problema, setProblema] = useState<Problema>(null);
  const [res, setRes] = useState<Resultado>(NADA);
  const [verDudas, setVerDudas] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [barras, setBarras] = useState<number[]>(() => Array(BARRAS).fill(0));
  const [origen, setOrigen] = useState<Origen>('microfono');
  const [archivo, setArchivo] = useState({ nombre: '', cortado: false });
  const escucha = useRef<Escucha | null>(null);
  const reloj = useRef<ReturnType<typeof setInterval> | null>(null);

  const { stream } = useAudioStream({
    sampleRate: HZ, channels: 1, encoding: 'float32',
    onBuffer: (b) => {
      if (!escucha.current) return;
      const x = new Float32Array(b.data);
      let s = 0;
      for (let i = 0; i < x.length; i += 4) s += x[i] * x[i];
      const v = Math.min(1, Math.sqrt(s / Math.max(1, x.length / 4)) * 12);
      setBarras((a) => [...a.slice(1), v]);
      escucha.current.agregar(x, b.sampleRate);
    },
  });

  const pararReloj = () => { if (reloj.current) clearInterval(reloj.current); reloj.current = null; };
  useEffect(() => {
    if (PUEDE_ESCUCHAR) preparar().catch(() => setProblema('motor'));
    return () => {
      pararReloj();
      escucha.current?.cancelar();
      escucha.current = null;
      try { stream.stop(); } catch { /* ya estaba detenido */ }
      soltar();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nueva = (soloSur = enElSur, enVivo = false) => {
    escucha.current?.cancelar();
    setRes(NADA); setVerDudas(false); setSegundos(0); setBarras(Array(BARRAS).fill(0)); setProblema(null);
    escucha.current = new Escucha(soloSur, enVivo, setRes, () => setProblema('motor'));
    return escucha.current;
  };

  async function parar() {
    pararReloj();
    try { stream.stop(); } catch { /* ya estaba detenido */ }
    const e = escucha.current;
    if (!e) return;
    setEstado('pensando');
    await e.terminar();
    if (escucha.current === e) setEstado('fin');
  }

  async function empezar() {
    setOrigen('microfono');
    const permiso = await requestRecordingPermissionsAsync();
    if (!permiso.granted) { setProblema('permiso'); return; }
    nueva(enElSur, true);
    try { await stream.start(); } catch { setProblema('microfono'); setEstado('listo'); return; }
    setEstado('oyendo');
    const inicio = Date.now();
    reloj.current = setInterval(() => {
      const s = Math.floor((Date.now() - inicio) / 1000);
      setSegundos(s);
      if (s >= MAXIMO_S) parar();
    }, 500);
  }

  // El micrófono se apaga solo si sales de la pantalla o de la app.
  const pararRef = useRef(parar);
  pararRef.current = parar;
  useFocusEffect(useCallback(() => {
    const s = AppState.addEventListener('change', (e) => { if (e === 'background' && reloj.current) pararRef.current(); });
    return () => { s.remove(); if (reloj.current) pararRef.current(); };
  }, []));

  // Para entender cómo funciona sin tener aves cerca: pasa un canto grabado por el mismo camino que el micrófono.
  async function probarEjemplo() {
    setOrigen('ejemplo');
    const e = nueva();
    setEstado('pensando');
    try {
      const a = await Asset.fromModule(require('../datos/reales/ejemplo_canto.wav')).downloadAsync();
      e.agregar(leerWav(await new File(a.localUri ?? a.uri).bytes()), HZ);
      await e.terminar();
    } catch { setProblema('motor'); }
    if (escucha.current === e) setEstado('fin');
  }

  // Solo si la persona lo pide: arma un archivo con lo que se escuchó y abre el menú de compartir del teléfono.
  async function compartirGrabacion() {
    if (!escucha.current) return;
    setProblema(null);
    try {
      const f = new File(Paths.cache, 'avistar-canto.wav');
      f.create({ overwrite: true });
      f.write(hacerWav(escucha.current.oido));
      await Sharing.shareAsync(f.uri, { mimeType: 'audio/wav' });
    } catch { setProblema('compartir'); }
  }

  // Un audio descargado o hecho con la grabadora. No se sabe dónde se grabó: valen las aves de todo Chile y no se usa el parque.
  async function elegirAudio() {
    let elegido;
    try { elegido = await File.pickFileAsync({ mimeTypes: ['audio/*', 'video/*', 'application/ogg'] }); } catch { setProblema('archivo'); return; }
    if (elegido.canceled) return;
    setOrigen('archivo');
    const e = nueva(false);
    setEstado('pensando');
    try {
      const f = elegido.result;
      const [x, nombre] = await Promise.all([leerAudio(f.uri, MAXIMO_ARCHIVO_S), nombreAudio(f.uri)]);
      if (escucha.current !== e) return;
      if (!x.length) throw new Error('sin sonido');
      setArchivo({ nombre: nombre ?? '', cortado: x.length >= MAXIMO_ARCHIVO_S * HZ });
      e.agregar(x, HZ);
    } catch {
      if (escucha.current === e) { setProblema('archivo'); setEstado('listo'); }
      return;
    }
    await e.terminar();
    if (escucha.current === e) setEstado('fin');
  }
  useEffect(() => { if (params.ejemplo && PUEDE_ESCUCHAR) probarEjemplo();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.ejemplo]);

  if (!PUEDE_ESCUCHAR) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo, padding: 24, gap: 12, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: '' }} />
        <Chucao tamano={140} pose="alerta" borde={color.fondo} />
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto, textAlign: 'center' }}>Reconocer por el canto funciona en la app para Android.</Text>
      </View>
    );
  }

  const oyendo = estado === 'oyendo';
  const fin = estado === 'fin';
  const hay = res.aves.length > 0;
  const duda = !hay && res.dudas.length > 0;
  const varias = res.aves.length > 1;
  // Mientras escucha solo se suman aves claras, que ya no se van: ver nombres que cambian parece que la app adivinara.
  const titulo = oyendo ? (varias ? `Se oyen ${res.aves.length} aves` : hay ? '¡Ya tengo una!' : duda ? 'Oigo un ave…' : 'Escuchando…')
    : estado === 'pensando' ? 'Reconociendo…'
    : fin ? (varias ? `Aquí se oyen ${res.aves.length} aves` : hay ? 'Suena a…' : duda ? 'No estoy segura' : 'No reconocí ningún ave') : '¿Quién canta?';
  const otroAudio = 'Prueba con otro audio donde el ave se oiga más fuerte.';
  const sub = oyendo ? (hay ? 'Sigo escuchando por si canta otra. Para cuando quieras.' : 'Quieto y apuntando el teléfono hacia el canto.')
    : fin ? (varias ? 'Compáralas con su canto grabado antes de marcarlas.' : hay ? 'Compárala con su canto grabado antes de marcarla.'
      : duda ? (origen === 'archivo' ? otroAudio : 'Se oye un ave, pero no lo bastante claro para decirte cuál. Espera a que cante de nuevo y prueba otra vez.')
      : origen === 'archivo' ? otroAudio : 'Quédate en el sendero, espera a que cante de nuevo y prueba otra vez.')
    : estado === 'listo' ? 'Toca el micrófono cuando cante un ave. Funciona sin señal.' : 'Un momento.';
  const tarjeta = (o: Oida, grande = false) => <TarjetaAve key={o.especie.id} o={o} grande={grande} lugarId={origen === 'microfono' ? lugarId : null} mes={mes} vista={vistas.has(o.especie.id)} origen={origen} />;

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
        <View style={{ gap: 4 }} accessibilityLiveRegion="polite">
          <Text style={{ fontSize: 30, lineHeight: 34, fontWeight: '800', color: color.texto }} accessibilityRole="header">{titulo}</Text>
          <Text style={{ fontSize: 15, color: color.textoSuave }}>{sub}</Text>
          {l && origen !== 'archivo' && <Text style={{ fontSize: 13, fontWeight: '700', color: color.bosque }}>{nombreSinTipo(l.properties.nombre)}</Text>}
        </View>

        {(estado === 'listo' || (oyendo && !hay) || (fin && !hay && !verDudas)) && <Chucao tamano={150} pose="alerta" animacion="buscar" borde={color.fondo} style={{ alignSelf: 'center', marginTop: 12 }} />}

        {oyendo && (
          <View style={{ height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }} accessible={false} importantForAccessibility="no-hide-descendants">
            {barras.map((v, i) => <View key={i} style={{ width: 7, height: 6 + v * 64, borderRadius: 4, backgroundColor: v > 0.15 ? color.osc : color.riel }} />)}
          </View>
        )}

        {oyendo && [...res.aves].sort((a, b) => a.tramo - b.tramo).map(({ especie: e }) => (
          <View key={e.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 64 }}><FotoAve especie={e} vista={false} alto={64} redondeo={6} atenuar={false} /></View>
            <Text style={{ flex: 1, fontSize: 20, lineHeight: 24, fontWeight: '800', color: color.texto }} numberOfLines={2}>{e.nombre_comun}</Text>
          </View>
        ))}

        {problema === 'permiso' && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 15, color: color.texto }}>Sin permiso para usar el micrófono no puedo escuchar. El sonido no sale de tu teléfono.</Text>
            <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>Abrir los ajustes del teléfono</Text>
            </Pressable>
          </View>
        )}
        {problema === 'microfono' && <Text style={{ fontSize: 15, color: color.texto }}>Otra app está usando el micrófono. Ciérrala y prueba de nuevo.</Text>}
        {problema === 'motor' && <Text style={{ fontSize: 15, color: color.texto }}>El reconocimiento no funcionó en este teléfono. Puedes responder unas preguntas para encontrar el ave.</Text>}

        {problema === 'archivo' && <Text style={{ fontSize: 15, color: color.texto }}>No pude abrir ese archivo. Prueba con otro audio (mp3, m4a, ogg o wav).</Text>}
        {problema === 'compartir' && <Text style={{ fontSize: 15, color: color.texto }}>No se pudo compartir. Intenta de nuevo.</Text>}
        {origen === 'archivo' && estado === 'fin' && !!archivo.nombre && <Text style={{ fontSize: 14, color: color.textoSuave }} numberOfLines={2}>{archivo.nombre}</Text>}
        {origen === 'archivo' && estado === 'fin' && archivo.cortado && <Text style={{ fontSize: 14, color: color.textoSuave }}>Es un audio largo: escuché los primeros 2 minutos.</Text>}

        {origen === 'ejemplo' && estado === 'fin' && <Text style={{ fontSize: 14, color: color.textoSuave }}>Esto fue un canto grabado de ejemplo, no lo que suena donde estás.</Text>}
        {res.otro && !hay && <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>{OTRO[res.otro]}</Text>}
        {fin && res.aves.map((o) => tarjeta(o, !varias))}
        {fin && hay && res.dudas.length > 0 && <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>Parece que hay más aves, pero no se oyen tan claras.</Text>}
        {fin && res.dudas.length > 0 && !verDudas && (
          <Pressable onPress={() => setVerDudas(true)} accessibilityRole="button" style={{ minHeight: 48, borderRadius: 999, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>{hay ? 'Ver a cuáles se parecen' : 'Comparar con las más parecidas'}</Text>
          </Pressable>
        )}
        {fin && verDudas && res.dudas.map((o) => tarjeta(o))}

        {fin && (hay || verDudas) && sinRed && <Text style={{ fontSize: 14, color: color.textoSuave }}>Estás sin internet. Reconocer funciona igual, pero "Cómo suena" solo toca los cantos que ya guardaste.</Text>}
        {estado === 'fin' && origen === 'microfono' && (
          <Pressable onPress={compartirGrabacion} accessibilityRole="button" style={{ flexDirection: 'row', gap: 8, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
            <Ionicons name="share-social" size={18} color={color.bosque} />
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>Guardar o mandar la grabación</Text>
          </Pressable>
        )}
        {estado === 'fin' && (
          <Pressable onPress={() => router.replace(`/identificar${lugarId ? `?lugar=${lugarId}` : ''}`)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>{hay || verDudas ? 'Ninguna es. Buscarla con preguntas' : 'Buscarla con preguntas'}</Text>
          </Pressable>
        )}
        {estado === 'listo' && (
          <Pressable onPress={probarEjemplo} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>Probar con un canto de ejemplo</Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={{ padding: 16, paddingBottom: 24, gap: 8, alignItems: 'center', borderTopWidth: 1, borderColor: color.borde, backgroundColor: color.fondo }}>
        <Pressable onPress={oyendo ? parar : empezar} disabled={estado === 'pensando'} accessibilityRole="button" accessibilityState={{ disabled: estado === 'pensando' }}
          accessibilityLabel={tr(oyendo ? 'Parar de escuchar' : 'Empezar a escuchar')}
          style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: color.osc, backgroundColor: oyendo ? color.osc : color.acento, alignItems: 'center', justifyContent: 'center', opacity: estado === 'pensando' ? 0.5 : 1 }}>
          <Ionicons name={oyendo ? 'stop' : 'mic'} size={38} color={oyendo ? '#FFFFFF' : color.acentoTexto} />
        </Pressable>
        {/* Mientras escucha se esconde sin sacarlo: así el botón de parar queda justo donde estaba el micrófono. */}
        <Pressable onPress={elegirAudio} accessibilityElementsHidden={oyendo} importantForAccessibility={oyendo ? 'no-hide-descendants' : 'auto'} disabled={oyendo || estado === 'pensando'} accessibilityRole="button" accessibilityState={{ disabled: estado === 'pensando' }}
          style={{ flexDirection: 'row', gap: 8, minHeight: 48, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center', opacity: oyendo ? 0 : estado === 'pensando' ? 0.5 : 1 }}>
          <Ionicons name="musical-notes" size={20} color={color.texto} />
          <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Elegir un audio</Text>
        </Pressable>
        <Text style={{ fontSize: 13, color: color.textoSuave }}>{oyendo ? `${segundos} s` : 'Funciona sin internet. El sonido no sale de tu teléfono si tú no lo mandas.'}</Text>
      </View>
    </View>
  );
}
