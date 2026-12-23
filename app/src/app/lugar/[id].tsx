// Ficha de un parque (o humedal), como una página de guía de terreno:
// foto a sangre con matasellos de km, pie de papel con nombre, "Casi seguro las ves" (9 estampillas del mes),
// "Con suerte", ¿Qué ave es?, cómo llegar / mapa / entradas, y tu sello de este parque. Todas las aves al final.
import { BarraAbajo } from '../../componentes/BarraAbajo';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { nombreSinTipo, tipoLugar } from '../../componentes/Cercania';
import { Boleto, casiSeguras, conSuerte, EstampillaAve, esHumedal, Matasellos, Olas, Papel, zonaDe } from '../../componentes/Papel';
import { Pista } from '../../componentes/Pista';
import { textoDistancia } from '../../datos/geo';
import { Creditos, EnlaceReportar, LineaCredito } from '../../componentes/Creditos';
import { cantosGuardados, guardarCantos } from '../../componentes/Canto';
import { Platform } from 'react-native';
import { FotoLugar, TarjetaAve } from '../../componentes/Tarjetas';
import { lugar, MESES, mesMin, mesActual, SENSIBLE_MIN_HA } from '../../datos';
import { enlaceEntradas } from '../../datos/entradas';
import { avesDelLugar, fichaLugar, mejoresMeses, turismoDe } from '../../datos/explorar';
import { comoLlegar } from '../../componentes/Cercania';
import { color } from '../../tema';
import { pasito } from '../../almacen/Preferencias';
import { t as tr } from '../../i18n';

export default function Parque() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas, avistamientos, elegirLugar } = useEstado();
  const { distancias } = useUbicacion();
  const [verTodas, setVerTodas] = useState(false);
  const [leerMas, setLeerMas] = useState(false);
  // Cantos del parque guardados en el teléfono (crítica de Camila: sin señal en el bosque, el canto no suena).
  const [cantos, setCantos] = useState<{ listos: number; bajando: boolean }>({ listos: 0, bajando: false });
  const ancho = useWindowDimensions().width;
  const l = lugar(id);
  useEffect(() => { pasito('parque'); }, []);
  if (!l) return <Text>No encontramos este lugar.</Text>;
  const p = l.properties;
  const mes = mesActual();
  // En lugares chicos no se muestran aves sensibles o amenazadas (igual que en el resto de la app).
  const chico = (p.superficie_ha ?? p.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA;
  const todas = avesDelLugar(p.id, mes).filter((a) => !(chico && a.especie.sensible));
  const ficha = fichaLugar(p.id);
  const entradas = enlaceEntradas(l);
  const km = distancias?.get(p.id);
  const tur = turismoDe(p.id);
  const mejores = mejoresMeses(p.id);
  const faltanAqui = todas.filter((a) => a.nivelMes === 'muy_probable' && !vistas.has(a.especie.id)).length;

  const casi = casiSeguras(l, mes).filter((e) => !(chico && e.sensible)).slice(0, 9);
  const suerte = conSuerte(l, mes).filter((e) => !casi.includes(e)).slice(0, 6);
  const hum = esHumedal(l);
  // Tu sello de este parque: la primera vez que marcaste un ave aquí.
  const aqui = avistamientos.filter((a) => a.lugar === p.id).map((a) => a.fecha).sort();
  const sello = aqui[0] ? new Date(aqui[0]) : null;
  const urlsCantos = [...casi, ...suerte].map((e) => e.sonido?.archivo).filter((u): u is string => !!u);
  useEffect(() => { if (Platform.OS !== 'web') setCantos({ listos: cantosGuardados(urlsCantos), bajando: false }); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const todosLosCantos = urlsCantos.length > 0 && cantos.listos >= urlsCantos.length;
  async function bajarCantos() {
    if (cantos.bajando || todosLosCantos) return;
    setCantos({ listos: cantos.listos, bajando: true });
    const n = await guardarCantos(urlsCantos, (listos) => setCantos({ listos, bajando: true }));
    setCantos({ listos: n, bajando: false });
  }
  // Todas las aves: primero las que te faltan aquí (crítica de Rodrigo), con el número.
  const faltan = todas.filter((a) => !vistas.has(a.especie.id));
  const todasOrdenadas = [...faltan, ...todas.filter((a) => vistas.has(a.especie.id))];
  const filas: (typeof casi)[] = [];
  for (let i = 0; i < casi.length; i += 3) filas.push(casi.slice(i, i + 3));

  const Linea = ({ icono, texto, detalle, onPress, etiqueta }: { icono: keyof typeof Ionicons.glyphMap; texto: string; detalle?: string; onPress: () => void; etiqueta?: string }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(etiqueta ?? texto)} style={{ marginTop: 10 }}>
      <Papel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 12 }}>
          <Ionicons name={icono} size={22} color={color.texto} />
          <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: color.texto }}>{texto}</Text>
          {detalle && <Text style={{ fontSize: 14, color: color.textoSuave }}>{detalle}</Text>}
        </View>
      </Papel>
    </Pressable>
  );

  const cabecera = (
    <View style={{ marginBottom: 12 }}>
      {/* Foto a sangre (o olas si es humedal sin foto) y el matasellos de km colgando del borde */}
      <View style={{ marginHorizontal: -16, marginTop: -16, height: 250, backgroundColor: hum ? `${color.osc}1F` : color.riel, alignItems: 'center', justifyContent: 'center' }}>
        {hum && !ficha?.foto ? <Olas ancho={150} /> : <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><FotoLugar lugar={l} alto={250} sinTexto /></View>}
        {km != null && <Matasellos km={km} tam={78} style={{ position: 'absolute', right: 16, bottom: -26, zIndex: 2 }} />}
      </View>
      {/* Pie de papel oscuro: qué es, nombre y dos líneas */}
      <View style={{ marginHorizontal: -16, backgroundColor: color.osc, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 }}>
        <Text style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', paddingRight: 80 }}>{hum ? 'Humedal' : tipoLugar(l)} · {zonaDe(l)}</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#FFFFFF', lineHeight: 29, marginTop: 4, paddingRight: 70 }} accessibilityRole="header">{p.nombre}</Text>
        {ficha?.descripcion && (
          <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" accessibilityLabel={tr(leerMas ? 'Leer menos' : 'Leer más')} style={{ marginTop: 6 }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.88)' }} numberOfLines={leerMas ? undefined : 2}>{ficha.descripcion.texto}</Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: color.acentoClaro, marginTop: 2 }}>{leerMas ? 'Leer menos' : 'Leer más'}</Text>
          </Pressable>
        )}
      </View>

      <Pista clave="parque" texto="Estas casi seguro las ves hoy. Toca una para ver cómo es y escucharla." />

      {/* Casi seguro las ves */}
      {casi.length > 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18, marginBottom: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} accessibilityRole="header"><Text style={{ color: '#2E8B57' }}>● </Text>Casi seguro las ves</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{MESES[mes - 1]}</Text>
          </View>
          <View style={{ gap: 16 }}>
            {filas.map((f, k) => (
              <View key={k} style={{ flexDirection: 'row', gap: 14 }}>
                {f.map((e, i) => <EstampillaAve key={e.id} especie={e} i={k * 3 + i} vista={vistas.has(e.id)} lugarId={p.id} />)}
                {f.length < 3 && Array.from({ length: 3 - f.length }).map((_, i) => <View key={`v${i}`} style={{ flex: 1 }} />)}
              </View>
            ))}
          </View>
        </>
      ) : todas.length === 0 ? (
        <Text style={{ fontSize: 16, color: color.textoSuave, marginTop: 16 }}>Aún no hay registros abiertos de aves en este lugar.</Text>
      ) : (
        <Text style={{ fontSize: 16, color: color.textoSuave, marginTop: 16 }}>En {MESES[mes - 1]} no hay aves seguras aquí. Mira "Todas las aves" abajo.</Text>
      )}

      {/* Con suerte */}
      {suerte.length > 0 && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 22, marginBottom: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Con suerte</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>a veces</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 14, paddingBottom: 4 }}>
            {suerte.map((e, i) => <EstampillaAve key={e.id} especie={e} i={i} ancho={84} vista={vistas.has(e.id)} lugarId={p.id} />)}
          </ScrollView>
        </>
      )}
      {chico && (
        <Text style={{ fontSize: 13, color: color.textoSuave, marginTop: 10 }}>Para cuidar a las aves amenazadas, en lugares chicos no mostramos cuáles se han visto.</Text>
      )}

      <View style={{ marginTop: 18 }}>
        <Boleto oscuro alto={76} onPress={() => router.push(`/escuchar?lugar=${p.id}`)} etiqueta="Escuchar: reconocer un ave por su canto">
          <Ionicons name="mic" size={28} color={color.acentoClaro} />
          <View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>¿Quién canta?</Text>
            <Text style={{ fontSize: 13, color: '#FFFFFF', opacity: 0.85 }}>La app escucha y te dice qué ave es</Text>
          </View>
        </Boleto>
        <View style={{ height: 10 }} />
        <Boleto onPress={() => router.push(`/identificar?lugar=${p.id}`)} etiqueta="¿Qué ave es? La escuché o la vi">
          <Ionicons name="ear-outline" size={22} color={color.acentoTexto} />
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>¿Qué ave es?</Text>
          <Text style={{ fontSize: 13, color: color.acentoTexto, opacity: 0.8 }}>la escuché · la vi</Text>
        </Boleto>
      </View>

      {/* Tu visita (grupo de críticas 17 dic: Paula "¿cuándo conviene ir?", Fernanda "¿dónde duermo?", Rodrigo "¿cuántas me faltan?").
          Solo hechos con fuente: mejores meses (presencia.json), zona, año y web (Wikidata CC0). Sin patrocinios. */}
      <View style={{ marginTop: 20, gap: 6 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} accessibilityRole="header">Tu visita</Text>
        <Papel>
          <View style={{ padding: 12, gap: 8 }}>
            {mejores.length > 0 && (
              <Text style={{ fontSize: 15, color: color.texto }}>
                <Text style={{ fontWeight: '800' }}>Mejor época: </Text>{mejores.map((m) => mesMin(m)).join(', ')}
                {mejores.includes(mes - 1) ? ' (¡es ahora!)' : ''}
              </Text>
            )}
            {faltanAqui > 0 && (
              <Text style={{ fontSize: 15, color: color.texto }}>
                <Text style={{ fontWeight: '800' }}>Este mes: </Text>{faltanAqui} {faltanAqui === 1 ? 'ave muy probable que te falta' : 'aves muy probables que te faltan'}
              </Text>
            )}
            {tur && tur.comunas.length > 0 && (
              <Text style={{ fontSize: 15, color: color.texto }}><Text style={{ fontWeight: '800' }}>Queda en: </Text>{tur.comunas.join(' y ')}</Text>
            )}
            {tur && (tur.creado || tur.altura_m != null) && (
              <Text style={{ fontSize: 14, color: color.textoSuave }}>
                {[tur.creado ? `Protegido desde ${tur.creado}` : null, tur.altura_m != null ? `${tur.altura_m.toLocaleString('es-CL')} m de altura` : null].filter(Boolean).join(' · ')}
              </Text>
            )}
            <Text style={{ fontSize: 14, color: color.textoSuave }}>Ve temprano: en las primeras horas de la mañana las aves cantan y se mueven más.</Text>
          </View>
        </Papel>
      </View>

      <Linea icono="car-outline" texto="Cómo llegar" detalle={km != null ? textoDistancia(km) : undefined} etiqueta="Cómo llegar. Se abre Google Maps" onPress={() => Linking.openURL(comoLlegar(l))} />
      <Linea icono="map-outline" texto="Ver en el mapa" detalle="beta" onPress={() => { elegirLugar(p.id); router.push(`/mapa?lugar=${p.id}`); }} />
      {/* Grupo focal (Tomás, guía en Puerto Varas): "antes de la salida le mando al grupo qué aves buscar". Texto simple, solo nombres y el parque. */}
      {casi.length > 0 && (
        <Linea icono="paper-plane-outline" texto="Mandar la lista al grupo" detalle={`${casi.length + suerte.length} aves`}
          etiqueta="Mandar por mensaje la lista de aves para buscar en este parque este mes"
          onPress={() => Share.share({ message: [`Aves para buscar en ${p.nombre} este mes:`, `Casi seguro: ${casi.map((e) => e.nombre_comun).join(', ')}.`,
            ...(suerte.length ? [`Con suerte: ${suerte.map((e) => e.nombre_comun).join(', ')}.`] : []), '(Avistar)'].map((x) => tr(x)).join('\n') }).catch(() => {})} />
      )}
      <Linea icono="bed-outline" texto="Dónde quedarse" detalle="alojamiento cerca" etiqueta="Dónde quedarse: buscar alojamiento cerca. Se abre Google Maps"
        onPress={() => Linking.openURL(`https://www.google.com/maps/search/alojamiento/@${p.centro[1]},${p.centro[0]},11z`)} />
      {tur?.web_oficial && <Linea icono="globe-outline" texto="Página del lugar" detalle="sitio oficial" etiqueta="Página oficial del lugar. Se abre el navegador" onPress={() => Linking.openURL(tur.web_oficial!)} />}
      {entradas && <Linea icono="ticket-outline" texto="Entradas y horarios" detalle={entradas.quien} etiqueta={`Entradas y horarios en ${entradas.quien}. Se abre el navegador`} onPress={() => Linking.openURL(entradas.url)} />}
      {Platform.OS !== 'web' && urlsCantos.length > 0 && (
        <Linea icono={todosLosCantos ? 'cloud-done-outline' : 'cloud-download-outline'} texto={todosLosCantos ? 'Cantos guardados: suenan sin señal' : 'Guardar los cantos para el bosque'}
          detalle={cantos.bajando ? `${cantos.listos} de ${urlsCantos.length}` : todosLosCantos ? undefined : `${urlsCantos.length} cantos`}
          etiqueta={todosLosCantos ? 'Los cantos de este parque ya están guardados en tu teléfono' : `Guardar ${urlsCantos.length} cantos en el teléfono para escucharlos sin señal`}
          onPress={bajarCantos} />
      )}
      <Linea icono={sello ? 'ribbon' : 'ribbon-outline'} texto="Tu sello de este parque"
        detalle={sello ? `conseguido el ${sello.getDate()} ${MESES[sello.getMonth()].slice(0, 3)}` : 'aún no'} onPress={() => router.navigate('/album')} />
    </View>
  );

  const pie = (
    <View style={{ marginTop: 16 }}>
      <Creditos>
        <LineaCredito texto={p.fuente === 'OpenStreetMap'
          ? 'Límites del lugar: © colaboradores de OpenStreetMap (licencia ODbL).'
          : 'Límites del lugar: Biblioteca del Congreso Nacional (uso libre citando la fuente).'} />
        <LineaCredito texto="Qué aves hay y cuándo: registros de GBIF con licencia CC0 o CC BY 4.0." />
        {ficha?.foto && <LineaCredito texto={`Foto: ${ficha.foto.autor} · ${ficha.foto.licencia} · ${ficha.foto.fuente ?? ""}${ficha.foto.cambios ? ` (${ficha.foto.cambios})` : ""}`} />}
        {tur && <LineaCredito texto="Zona, año y página del lugar: Wikidata (CC0)." />}
        {ficha?.descripcion && <LineaCredito texto={`Texto: Wikipedia${ficha.descripcion.titulo ? ` («${ficha.descripcion.titulo}»)` : ''} · ${ficha.descripcion.licencia}`} />}
      </Creditos>
      <EnlaceReportar lugar={p.id} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr(nombreSinTipo(p.nombre)) }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {cabecera}
        {todas.length > 0 && (
          <Pressable onPress={() => setVerTodas(!verTodas)} accessibilityRole="button" accessibilityState={{ expanded: verTodas }}
            style={{ marginTop: 16, minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: color.riel, backgroundColor: color.tarjeta,
              flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>Todas las aves de este lugar ({todas.length})</Text>
              {faltan.length > 0 && faltan.length < todas.length && <Text style={{ fontSize: 13, color: color.textoSuave }}>Te faltan {faltan.length}: van primero</Text>}
            </View>
            <Ionicons name={verTodas ? 'chevron-up' : 'chevron-down'} size={20} color={color.textoSuave} />
          </Pressable>
        )}
        {verTodas && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            {todasOrdenadas.map((a) => (
              <View key={a.especie.id} style={{ width: (ancho - 32 - 12) / 2 }}>
                <TarjetaAve especie={a.especie} vista={vistas.has(a.especie.id)} nivel={a.nivelMes} lugarId={p.id} />
              </View>
            ))}
          </View>
        )}
        <Pressable onPress={() => router.push(`/terreno/${p.id}`)} accessibilityRole="button" accessibilityLabel={tr('Modo terreno: pantalla simple para ir mirando en el parque')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, marginTop: 8 }}>
          <Ionicons name="binoculars-outline" size={16} color={color.bosque} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: color.bosque }}>Modo terreno (pantalla simple)</Text>
        </Pressable>
        {pie}
      </ScrollView>
      <BarraAbajo marcar={() => router.push(`/anotar?lugar=${p.id}`)} etiquetaMarcar="Marcar aquí" />
    </View>
  );
}
