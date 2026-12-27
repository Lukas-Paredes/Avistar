// Marcar avistamiento (docs/REDISENO_2.md §6): hoja corta abajo con el ave, cuándo y dónde.
// Se guarda solo en el teléfono, con el lugar (id o nombre escrito), nunca coordenadas.
// La ubicación solo se usa en memoria para sugerir y ordenar lugares.
import { sonar } from '../almacen/Sonidos';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Imagen as Image } from '../componentes/Imagen';
import { useEstado } from '../almacen/Estado';
import { ponerMiFoto, ponerMiFotoDesdeUri, quitarMiFoto, useMisFotos } from '../almacen/MisFotos';
import { nombreCortoLugar } from '../componentes/Papel';
import { guardarSinNombre, quitarSinNombre, sacarFotoRapida } from '../almacen/SinNombre';
import { Canto } from '../componentes/Canto';
import { useUbicacion } from '../almacen/Ubicacion';
import { nombreSinTipo } from '../componentes/Cercania';
import { FotoAve } from '../componentes/FotoAve';
import { DiaCalendario } from '../componentes/Pestanas';
import { Text } from '../componentes/Texto';
import { avesDelMes, buscarEspecies, buscarLugares, especie, HAY_PRESENCIA, lugar, lugaresVisibles, MESES, mesMin, mesActual, nivelEn } from '../datos';
import { textoDistancia } from '../datos/geo';
import { logrosNuevos } from '../datos/logros';
import { avesCercaEsteMes, avesParaVerAhora } from '../datos/explorar';
import { color, letra } from '../tema';
import { pasito } from '../almacen/Preferencias';
import { t as tr } from '../i18n';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function textoFecha(d: Date) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const dif = Math.round((hoy.getTime() - x.getTime()) / 864e5);
  const fecha = `${d.getDate()} de ${mesMin(d.getMonth())}`;
  return dif === 0 ? `Hoy, ${fecha}` : dif === 1 ? `Ayer, ${fecha}` : `${DIAS[d.getDay()][0].toUpperCase()}${DIAS[d.getDay()].slice(1)} ${fecha}`;
}

const entrada = { fontSize: letra.normal, borderWidth: 1.5, borderColor: color.borde, borderRadius: 12, padding: 12, backgroundColor: color.fondo, color: color.texto } as const;

function Fila({ titulo, valor, onCambiar, abierto }: { titulo: string; valor: string; onCambiar: () => void; abierto: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: color.borde }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>{titulo}</Text>
        <Text style={{ fontSize: 17, fontWeight: '700', color: color.texto }} numberOfLines={2}>{valor}</Text>
      </View>
      <Pressable onPress={onCambiar} accessibilityRole="button" accessibilityLabel={tr(`${abierto ? 'Cerrar' : 'Cambiar'} ${titulo.toLowerCase()}`)}
        style={{ minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, borderColor: color.borde }}>
        <Text style={{ fontWeight: '700', color: color.texto }}>{abierto ? 'Listo' : 'Cambiar'}</Text>
      </Pressable>
    </View>
  );
}

function BotonChico({ icono, texto, onPress }: { icono: keyof typeof Ionicons.glyphMap; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(`Agregar foto desde ${texto.toLowerCase()}`)}
      style={{ flex: 1, minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, borderColor: color.borde }}>
      <Ionicons name={icono} size={20} color={color.texto} />
      <Text style={{ fontWeight: '700', color: color.texto }}>{texto}</Text>
    </Pressable>
  );
}

const nombreCortoDe = (id: string) => { const l = lugar(id); return l ? nombreCortoLugar(l) : ''; };

export default function Anotar() {
  const params = useLocalSearchParams<{ especie?: string; lugar?: string; foto?: string; sinNombre?: string; como?: string }>();
  const { anotar, avistamientos } = useEstado();
  const misFotos = useMisFotos();
  const { distancias } = useUbicacion();
  const mes = mesActual();

  // El lugar NUNCA se pone solo: viene de la pantalla del parque donde estabas, o lo eliges tú.
  // Si diste tu ubicación, se SUGIERE el más cercano y tú lo confirmas con un toque.
  const cercano = useMemo(() => {
    if (!distancias) return null;
    let mejor: string | null = null; let km = Infinity;
    for (const l of lugaresVisibles) { const d = distancias.get(l.properties.id) ?? Infinity; if (d < km) { km = d; mejor = l.properties.id; } }
    return mejor ? { id: mejor, km } : null;
  }, [distancias]);

  const [especieId, setEspecieId] = useState(params.especie ?? '');
  const [lugarId, setLugarId] = useState<string | null>(params.lugar ?? null);
  const [lugarTexto, setLugarTexto] = useState('');
  const [lugarTocado, setLugarTocado] = useState(false);
  const [fecha, setFecha] = useState(new Date());
  const [abierto, setAbierto] = useState<'cuando' | 'donde' | null>(null);
  const [qAve, setQAve] = useState('');
  const [qLugar, setQLugar] = useState('');
  const [otro, setOtro] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [como, setComo] = useState<'vi' | 'oi'>(params.como === 'oi' ? 'oi' : 'vi');
  // Foto rápida ("Saqué una foto"): primero la foto, después qué ave es, o "No sé todavía" → Mi álbum › Sin nombre.
  const [fotoRapida, setFotoRapida] = useState<string | null>(null);
  const [elegirFoto, setElegirFoto] = useState(false);
  const foto = params.foto ?? fotoRapida ?? undefined;
  async function tomarFoto(desde: 'camara' | 'galeria') {
    const uri = await sacarFotoRapida(desde);
    if (uri) setFotoRapida(uri);
  }
  function noSeTodavia() {
    if (!foto) return;
    if (!params.sinNombre) guardarSinNombre(foto, lugarId);
    router.back();
  }

  const elegida = especie(especieId);
  const nivel = elegida && lugarId ? nivelEn(lugarId, elegida.id, fecha.getMonth() + 1) : null;
  const esRara = HAY_PRESENCIA && !!elegida && !!lugarId && (nivel === 'rara' || nivel === null);

  const aves = useMemo(() => {
    if (!qAve.trim() && lugarId && HAY_PRESENCIA) {
      const delLugar = avesDelMes(lugarId, mes).map((x) => x.especie);
      if (delLugar.length) return delLugar.slice(0, 30);
    }
    return buscarEspecies(qAve).slice(0, 30);
  }, [qAve, lugarId, mes]);

  // Sin lugar elegido: las 9 aves más fáciles de ver este mes cerca de ti (o en el sur), en vez de la lista alfabética (crítica de Paula).
  const sugeridas = useMemo(() => (distancias ? avesCercaEsteMes(distancias, mes, 50, 9) : []).concat(avesParaVerAhora(mes, 12))
    .filter((e, i, arr) => arr.findIndex((x) => x.id === e.id) === i).slice(0, 9), [distancias, mes]);
  const cuadricula = !qAve.trim() && abierto !== 'donde' ? (lugarId && HAY_PRESENCIA && aves.length > 0 ? aves.slice(0, 9) : !lugarId ? sugeridas : []) : [];

  const lugares = useMemo(() => {
    const l = buscarLugares(qLugar);
    return (distancias ? l.slice().sort((a, b) => (distancias.get(a.properties.id) ?? 1e9) - (distancias.get(b.properties.id) ?? 1e9)) : l).slice(0, 8);
  }, [qLugar, distancias]);

  // Hasta un mes atrás (crítica de Rodrigo: 'fui hace tres semanas').
  const dias = useMemo(() => Array.from({ length: 31 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d; }), []);
  const nombreLugar = lugarId ? nombreCortoDe(lugarId) : lugarTexto.trim() || 'Elige dónde';

  async function guardar() {
    if (!elegida) return;
    if (!lugarId && !lugarTexto.trim()) { setOtro(false); return setAbierto('donde'); }
    if (esRara && !confirmar) return setConfirmar(true);
    const f = new Date(fecha); const ahora = new Date(); f.setHours(ahora.getHours(), ahora.getMinutes());
    const nuevo = { especie: elegida.id, lugar: lugarId, lugarTexto: lugarId ? undefined : lugarTexto.trim() || undefined, fecha: f.toISOString(), como };
    // Si venía con una foto elegida en "Subir foto", queda como tu foto de esta ave.
    if (foto && !misFotos[elegida.id]) ponerMiFotoDesdeUri(elegida.id, foto);
    if (params.sinNombre) quitarSinNombre(params.sinNombre);
    const id = await anotar(nuevo);
    pasito('marcar');
    sonar('pah');
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // Si con esta ave ganas un logro, primero la celebración; si no, compartir.
    const ganados = logrosNuevos(avistamientos, [{ ...nuevo, id }, ...avistamientos]);
    const primera = !avistamientos.some((a) => a.especie === elegida.id);
    router.replace(ganados.length ? `/logro/${ganados[0].id}?av=${id}` : `/compartir/${id}${primera ? '?nueva=1' : ''}`);
  }

  const elegirLugar = (id: string) => { setLugarTocado(true); setLugarId(id); setAbierto(null); setConfirmar(false); setOtro(false); };
  // Muy cerca (< 5 km): "¿Fue en Coihuín? Sí, aquí". Si no, los 3 lugares más cercanos en baldosas + "Otro".
  const tresCercanos = useMemo(() => (distancias ? lugaresVisibles.slice().sort((x, y) => (distancias.get(x.properties.id) ?? 1e9) - (distancias.get(y.properties.id) ?? 1e9)).slice(0, 3) : []), [distancias]);
  const sugerencia = !lugarId && !lugarTexto.trim() && cercano ? (cercano.km < 5 ? (
    <Pressable onPress={() => elegirLugar(cercano.id)} accessibilityRole="button"
      accessibilityLabel={tr(`Sí, fue en ${nombreCortoDe(cercano.id)}`)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, padding: 12, borderRadius: 8, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.aviso }}>
      <Ionicons name="location-outline" size={20} color={color.texto} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, color: color.texto }}>¿Fue en {nombreCortoDe(cercano.id)}?</Text>
        <Text style={{ fontSize: 13, color: color.textoSuave }}>{cercano.km < 0.05 ? 'Estás aquí' : `Estás ${textoDistancia(cercano.km)}`}</Text>
      </View>
      <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>Sí, aquí</Text>
    </Pressable>
  ) : (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>¿Dónde fue?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {tresCercanos.map((l) => (
          <Pressable key={l.properties.id} onPress={() => elegirLugar(l.properties.id)} accessibilityRole="button" accessibilityLabel={tr(`Fue en ${nombreCortoLugar(l)}`)}
            style={{ flex: 1, minHeight: 64, borderRadius: 6, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.tarjeta, padding: 8, justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: color.texto, lineHeight: 16 }} numberOfLines={2}>{nombreCortoLugar(l)}</Text>
            <Text style={{ fontSize: 11, color: color.textoSuave }}>{textoDistancia(distancias?.get(l.properties.id) ?? 0)}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setAbierto('donde')} accessibilityRole="button" accessibilityLabel={tr('Otro lugar')}
          style={{ width: 64, minHeight: 64, borderRadius: 6, borderWidth: 1.5, borderColor: color.osc, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: color.texto }}>Otro</Text>
        </Pressable>
      </View>
    </View>
  )) : null;

  const selectorLugar = (
    <View style={{ gap: 4 }}>
              <TextInput value={qLugar} onChangeText={setQLugar} placeholder={tr('Busca un parque, reserva o humedal')} placeholderTextColor={color.textoSuave}
                accessibilityLabel={tr('Buscar lugar por nombre')} style={entrada} />
              {lugares.map((l) => (
                <Pressable key={l.properties.id} onPress={() => { setLugarTocado(true); setLugarId(l.properties.id); setOtro(false); setAbierto(null); setConfirmar(false); }}
                  accessibilityRole="button" accessibilityLabel={tr(l.properties.nombre)}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 16, color: color.texto }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)}</Text>
                  {distancias?.has(l.properties.id) && <Text style={{ fontSize: 13, color: color.textoSuave }}>{textoDistancia(distancias.get(l.properties.id)!)}</Text>}
                </Pressable>
              ))}
              {lugares.length === 0 && <Text style={{ color: color.textoSuave }}>No encontramos ese lugar.</Text>}
              <Pressable onPress={() => { setLugarTocado(true); setOtro(true); setLugarId(null); setConfirmar(false); }} accessibilityRole="button"
                style={{ minHeight: 48, justifyContent: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: color.bosque }}>Otro lugar</Text>
              </Pressable>
              {otro && (
                <TextInput value={lugarTexto} onChangeText={setLugarTexto} placeholder={tr('Ej.: costanera de Puerto Varas')} placeholderTextColor={color.textoSuave}
                  accessibilityLabel={tr('Nombre del lugar')} style={entrada} autoFocus onSubmitEditing={() => setAbierto(null)} />
              )}
            </View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <Pressable style={{ flex: 1 }} onPress={() => router.back()} accessibilityLabel={tr('Cerrar')} />
      <View style={{ backgroundColor: color.tarjeta, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingBottom: 18 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.borde, marginTop: 8 }} />
        <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }} keyboardShouldPersistTaps="handled">
          {!elegida ? (
            <>
              <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }} accessibilityRole="header">¿Qué ave viste?</Text>
              {foto ? (
                <View style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image source={{ uri: foto }} style={{ width: 84, height: 84, borderRadius: 8, borderWidth: 1.5, borderColor: color.osc }} accessibilityLabel={tr('Tu foto')} />
                    <Text style={{ flex: 1, fontSize: 15, color: color.texto }}>Compárala con las aves de abajo{lugarId ? ' (las de este lugar primero)' : ''} y toca la que es.</Text>
                  </View>
                  <Pressable onPress={noSeTodavia} accessibilityRole="button" accessibilityLabel={tr('No sé todavía: guardar la foto en Sin nombre')}
                    style={{ minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: color.osc, borderStyle: 'dashed', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Ionicons name="help-circle-outline" size={20} color={color.texto} />
                    <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>No sé todavía</Text>
                  </Pressable>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>Queda en Mi álbum › Sin nombre para verla en casa. Solo en tu teléfono, con el parque, nunca el punto exacto.</Text>
                </View>
              ) : (
                elegirFoto ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {Platform.OS !== 'web' && <BotonChico icono="camera-outline" texto="Cámara" onPress={() => tomarFoto('camara')} />}
                    <BotonChico icono="images-outline" texto="Galería" onPress={() => tomarFoto('galeria')} />
                  </View>
                ) : (
                  <Pressable onPress={() => (Platform.OS === 'web' ? tomarFoto('galeria') : setElegirFoto(true))} accessibilityRole="button" accessibilityLabel={tr('Tengo una foto')}
                    style={{ minHeight: 52, borderRadius: 6, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.tarjeta, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Ionicons name="camera-outline" size={20} color={color.texto} />
                    <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Tengo una foto</Text>
                  </Pressable>
                )
              )}
              <Fila titulo="Dónde" valor={nombreLugar} abierto={abierto === 'donde'} onCambiar={() => setAbierto(abierto === 'donde' ? null : 'donde')} />
              {sugerencia}
              {abierto === 'donde' && selectorLugar}
              <TextInput value={qAve} onChangeText={setQAve} placeholder={tr('Busca por nombre')} placeholderTextColor={color.textoSuave}
                accessibilityLabel={tr('Buscar ave por nombre')} style={entrada} autoFocus={!lugarId} />
              {cuadricula.length > 0 && (
                <Text style={{ fontSize: 14, color: color.textoSuave }}>
                  {lugarId ? `Aves de ${nombreCortoDe(lugarId)} en ${mesMin(mes - 1)}` : `Las más fáciles de ver ${distancias ? 'cerca de ti' : 'en el sur'} en ${mesMin(mes - 1)}. ¿Otra? Escribe su nombre.`}
                </Text>
              )}
              {cuadricula.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {cuadricula.map((e) => (
                    <Pressable key={e.id} onPress={() => setEspecieId(e.id)} accessibilityRole="button" accessibilityLabel={tr(e.nombre_comun)}
                      style={{ width: '31%', flexGrow: 1, maxWidth: '33%' }}>
                      <View style={{ borderWidth: 1.5, borderColor: color.osc, borderRadius: 6, backgroundColor: color.tarjeta, padding: 4 }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: color.texto, lineHeight: 14, minHeight: 28, paddingHorizontal: 2 }} numberOfLines={2}>{e.nombre_comun}</Text>
                        <FotoAve especie={e} vista={false} alto={84} redondeo={2} atenuar={false} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
              {(qAve.trim() || cuadricula.length === 0) && aves.map((e) => (
                <Pressable key={e.id} onPress={() => setEspecieId(e.id)} accessibilityRole="button" accessibilityLabel={tr(e.nombre_comun)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
                  <View style={{ width: 52 }}><FotoAve especie={e} vista={false} alto={52} atenuar={false} /></View>
                  <Text style={{ flex: 1, fontSize: 17, fontWeight: '600', color: color.texto }}>{e.nombre_comun}</Text>
                  <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
                </Pressable>
              ))}
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 64 }}><FotoAve especie={elegida} vista={false} alto={64} atenuar={false} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: color.textoSuave }}>Marcar avistamiento</Text>
                  <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }} accessibilityRole="header">{elegida.nombre_comun}</Text>
                  {!params.especie && (
                    <Pressable onPress={() => setEspecieId('')} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
                      <Text style={{ color: color.bosque, fontWeight: '700' }}>Elegir otra ave</Text>
                    </Pressable>
                  )}
                </View>
              </View>

              <Fila titulo="Cuándo" valor={textoFecha(fecha)} abierto={abierto === 'cuando'} onCambiar={() => setAbierto(abierto === 'cuando' ? null : 'cuando')} />
              {abierto === 'cuando' && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {dias.map((d, i) => (
                    <DiaCalendario key={i} fecha={d} activo={d.toDateString() === fecha.toDateString()} etiqueta={textoFecha(d)}
                      arriba={i === 0 ? 'hoy' : i === 1 ? 'ayer' : undefined}
                      onPress={() => { setFecha(d); setAbierto(null); setConfirmar(false); }} />
                  ))}
                </ScrollView>
              )}

              <Fila titulo="Dónde" valor={nombreLugar} abierto={abierto === 'donde'} onCambiar={() => setAbierto(abierto === 'donde' ? null : 'donde')} />
              {sugerencia}
              {abierto === 'donde' && !lugarId && !lugarTexto.trim() && (
                <Text style={{ fontSize: 15, color: color.textoSuave }}>Elige el parque o humedal donde la viste. Están ordenados del más cercano al más lejano.</Text>
              )}
              {abierto === 'donde' && selectorLugar}

              {/* ¿Cómo fue? Escucharla cuenta igual que verla (la lámina lleva una oreja). */}
              <View style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: color.borde, gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>¿Cómo fue?</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {([['vi', 'eye-outline', 'La vi'], ['oi', 'ear-outline', 'La escuché']] as const).map(([v, ic, t]) => (
                    <Pressable key={v} onPress={() => setComo(v)} accessibilityRole="radio" accessibilityState={{ checked: como === v, selected: como === v }} accessibilityLabel={tr(t)}
                      style={{ flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                        borderColor: como === v ? color.activo : color.borde, backgroundColor: como === v ? color.activo : 'transparent' }}>
                      <Ionicons name={ic} size={20} color={como === v ? color.activoTexto : color.texto} />
                      <Text style={{ fontWeight: '800', color: como === v ? color.activoTexto : color.texto }}>{t}</Text>
                    </Pressable>
                  ))}
                </View>
                {como === 'oi' && <Text style={{ fontSize: 13, color: color.textoSuave }}>Cuenta igual en tu álbum; la lámina lleva una oreja.</Text>}
              </View>
              {elegida.sonido && <View style={{ flexDirection: 'row' }}><Canto sonido={elegida.sonido} nombre={elegida.nombre_comun} /></View>}

              <View style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: color.borde, gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>Tu foto (opcional)</Text>
                {foto && !misFotos[elegida.id] ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image source={{ uri: foto }} style={{ width: 64, height: 64, borderRadius: 12 }} />
                    <Text style={{ flex: 1, fontSize: 15, color: color.texto }}>Esta foto quedará en tu lámina y en la postal.</Text>
                  </View>
                ) : misFotos[elegida.id] ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image source={{ uri: misFotos[elegida.id] }} style={{ width: 64, height: 64, borderRadius: 12 }} />
                    <Text style={{ flex: 1, fontSize: 15, color: color.texto }}>Queda en tu lámina y en la postal.</Text>
                    <Pressable onPress={() => quitarMiFoto(elegida.id)} accessibilityRole="button" accessibilityLabel={tr('Quitar mi foto')}
                      style={{ minHeight: 48, paddingHorizontal: 14, justifyContent: 'center' }}>
                      <Text style={{ fontWeight: '700', color: color.bosque }}>Quitar</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {Platform.OS !== 'web' && <BotonChico icono="camera-outline" texto="Cámara" onPress={() => ponerMiFoto(elegida.id, 'camara')} />}
                    <BotonChico icono="images-outline" texto="Galería" onPress={() => ponerMiFoto(elegida.id, 'galeria')} />
                  </View>
                )}
              </View>

              {confirmar && (
                <View style={{ backgroundColor: color.aviso, borderRadius: 12, padding: 12 }} accessibilityLiveRegion="assertive">
                  <Text style={{ fontSize: 16, color: color.texto }}>¿Seguro? Es muy poco común aquí en {mesMin(fecha.getMonth())}. Si estás seguro, vuelve a apretar.</Text>
                </View>
              )}
              <Pressable onPress={guardar} accessibilityRole="button"
                style={{ minHeight: 56, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>{confirmar ? 'Sí, marcar avistamiento' : 'Marcar avistamiento'}</Text>
              </Pressable>
              <Text style={{ fontSize: 13, color: color.textoSuave, textAlign: 'center' }}>Queda solo en tu teléfono. Avista a distancia: si se va, se fue.</Text>
            </>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
