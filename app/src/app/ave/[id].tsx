// Ficha de un ave: primero la imagen y el canto; después dónde verla; el texto largo y los créditos plegados.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { ponerMiFoto, quitarMiFoto, useMisFotos } from '../../almacen/MisFotos';
import { alternarGuardada, useGuardadas } from '../../almacen/Guardadas';
import { Image } from 'expo-image';
import { BotonCercania, nombreSinTipo } from '../../componentes/Cercania';
import { textoDistancia } from '../../datos/geo';
import { Canto } from '../../componentes/Canto';
import { LineaCredito } from '../../componentes/Creditos';
import { FranjaPlumaje } from '../../componentes/Marca';
import { FotoAve } from '../../componentes/FotoAve';
import { especie, MESES, mesActual, TEXTO_NIVEL, textoDe } from '../../datos';
import { dondeVerAve, nombreCorto, PILOTO, regionDe, regionesDe } from '../../datos/explorar';
import { color, nivelColor } from '../../tema';

const CATEGORIA: Record<string, string> = {
  CR: 'En peligro crítico', EN: 'En peligro', VU: 'Vulnerable', NT: 'Casi amenazada', LC: 'Preocupación menor', DD: 'Datos insuficientes',
};

/** 12 cuadritos: en qué meses se ha visto en ese lugar. */
function Meses({ porMes }: { porMes: (string | null)[] }) {
  const mes = mesActual();
  // Si hay registros los 12 meses, la barra no dice nada: mejor una frase. La barra queda solo para las de temporada.
  if (porMes.every(Boolean))
    return <Text style={{ fontSize: 13, color: color.textoSuave }}>Se ve todo el año</Text>;
  return (
    <View style={{ flexDirection: 'row', gap: 3 }} accessible
      accessibilityLabel={`Meses con registros: ${porMes.map((n, i) => (n ? MESES[i] : null)).filter(Boolean).join(', ')}`}>
      {porMes.map((n, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <View style={{ height: 14, alignSelf: 'stretch', borderRadius: 3,
            backgroundColor: n ? nivelColor[n as keyof typeof nivelColor] : color.borde, opacity: n === 'rara' ? 0.6 : 1,
            borderWidth: i + 1 === mes ? 2 : 0, borderColor: color.texto }} />
          <Text style={{ fontSize: 10, color: color.textoSuave }}>{MESES[i][0].toUpperCase()}</Text>
        </View>
      ))}
    </View>
  );
}

const ESTATUS: Record<string, string> = {
  residente: 'Todo el año', visitante_estival: 'Llega en verano', visitante_invernal: 'Llega en invierno',
};

export default function FichaAve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const { distancias } = useUbicacion();
  const [pestana, setPestana] = useState<'conocer' | 'donde' | 'vive'>('conocer');
  const [masLugares, setMasLugares] = useState(false);
  const [verCreditos, setVerCreditos] = useState(false);
  const [elegirFoto, setElegirFoto] = useState(false);
  const misFotos = useMisFotos();
  const guardadas = useGuardadas();
  const e = especie(id);
  if (!e) return <Text>No encontramos esta ave.</Text>;
  const vista = vistas.has(e.id);
  const texto = textoDe(e.id);
  // Con tu ubicación: del más cercano al más lejano. Sin ella: primero el sur (La Araucanía, Los Ríos, Los Lagos).
  const dondeBase = dondeVerAve(e.id);
  const donde = distancias
    ? dondeBase.slice().sort((a, b) => (distancias.get(a.lugar.properties.id) ?? 1e9) - (distancias.get(b.lugar.properties.id) ?? 1e9))
    : dondeBase.slice().sort((a, b) => Number(regionesDe(b.lugar).some((r) => PILOTO.includes(r))) - Number(regionesDe(a.lugar).some((r) => PILOTO.includes(r))));
  const mes = mesActual();
  const esteMes = donde.filter((d) => d.porMes[mes - 1]);
  const muyProbable = esteMes.filter((d) => d.porMes[mes - 1] === 'muy_probable');
  // Con tu ubicación: los lugares donde es probable verla este mes (si no hay, cualquier mes), del más cercano al más lejano.
  const conKm = (lista: typeof donde) => (distancias ? lista.map((d) => ({ ...d, km: distancias.get(d.lugar.properties.id) ?? Infinity }))
    .filter((d) => d.km < Infinity).sort((a, b) => a.km - b.km) : []);
  const probablesMes = esteMes.filter((d) => d.porMes[mes - 1] !== 'rara');
  const cercanos = conKm(probablesMes.length ? probablesMes : esteMes.length ? esteMes : donde);
  const masCerca = cercanos[0];
  const chile = e.conservacion.chile?.categoria;
  const cat = chile ?? e.conservacion.uicn?.categoria;
  const chips = [e.endemica ? 'Solo existen en Chile' : null, texto?.tamano ?? null, e.estatus ? ESTATUS[e.estatus] : null].filter(Boolean) as string[];
  const amenazada = !!chile && ['CR', 'EN', 'VU'].includes(chile);
  const corto = nombreSinTipo;

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          {misFotos[e.id] ? <Image source={{ uri: misFotos[e.id] }} style={{ height: 280, width: '100%' }} contentFit="cover" accessibilityLabel={`Tu foto de ${e.nombre_comun}`} />
            : <FotoAve especie={e} vista={vista} alto={280} redondeo={0} atenuar={false} />}
          {/* Tu propia foto para la lámina del álbum: queda solo en tu teléfono. */}
          <Pressable onPress={() => setElegirFoto(!elegirFoto)} accessibilityRole="button"
            accessibilityLabel={misFotos[e.id] ? 'Cambiar tu foto de esta ave' : 'Poner tu foto en la lámina'}
            style={{ position: 'absolute', right: 12, bottom: 12, minHeight: 48, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', gap: 6,
              alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' }}>
            <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Tu foto</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/historia/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ver la historia de ${e.nombre_comun}`}
            style={{ position: 'absolute', left: 12, bottom: 12, minHeight: 48, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', gap: 6,
              alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' }}>
            <Ionicons name="play-circle" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Ver historia</Text>
          </Pressable>
        </View>
        {elegirFoto && (
          <View style={{ flexDirection: 'row', gap: 8, padding: 12, backgroundColor: color.tarjeta, borderBottomWidth: 1, borderColor: color.borde }}>
            <BotonFoto icono="camera" texto="Sacar foto" onPress={() => ponerMiFoto(e.id, 'camara').then(() => setElegirFoto(false))} />
            <BotonFoto icono="images" texto="De la galería" onPress={() => ponerMiFoto(e.id, 'galeria').then(() => setElegirFoto(false))} />
            {misFotos[e.id] && <BotonFoto icono="trash" texto="Quitar" onPress={() => { quitarMiFoto(e.id); setElegirFoto(false); }} />}
          </View>
        )}
        <FranjaPlumaje />
        <View style={{ padding: 16, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 34, fontWeight: '800', lineHeight: 36, color: color.texto }} accessibilityRole="header">{e.nombre_comun}</Text>
              <Text style={{ fontSize: 15, fontStyle: 'italic', color: color.textoSuave, marginTop: 2 }}>{e.nombre_cientifico}</Text>
            </View>
            <Pressable onPress={() => alternarGuardada(e.id)} accessibilityRole="button" accessibilityState={{ selected: guardadas.has(e.id) }}
              accessibilityLabel={guardadas.has(e.id) ? 'Quitar de guardadas' : 'Guardar esta ave'}
              style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: guardadas.has(e.id) ? color.acento : color.borde,
                backgroundColor: guardadas.has(e.id) ? color.acento : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={guardadas.has(e.id) ? 'star' : 'star-outline'} size={18} color={guardadas.has(e.id) ? color.acentoTexto : color.texto} />
              <Text style={{ fontWeight: '800', color: guardadas.has(e.id) ? color.acentoTexto : color.texto }}>{guardadas.has(e.id) ? 'Guardada' : 'Guardar'}</Text>
            </Pressable>
          </View>
          {chips.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {chips.map((c) => (
                <View key={c} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{c}</Text>
                </View>
              ))}
            </View>
          )}

          {e.sonido && (
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row' }}><Canto sonido={e.sonido} nombre={e.nombre_comun} /></View>
              <Text style={{ fontSize: 12, color: color.textoSuave }}>Canto: {e.sonido.autor} · {e.sonido.licencia}</Text>
            </View>
          )}
          {!e.sonido && <Text style={{ fontSize: 14, color: color.textoSuave }}>Aún sin canto: todavía no encontramos una grabación con licencia libre.</Text>}

          {/* ¿Dónde la encuentro? El lugar más cercano para verla, a la vista sin buscar */}
          <Pressable onPress={() => setPestana('donde')} accessibilityRole="button"
            accessibilityLabel={masCerca ? `Dónde la encuentro: ${masCerca.lugar.properties.nombre}, ${textoDistancia(masCerca.km)}` : 'Dónde la encuentro'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, borderRadius: 16, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
            <Ionicons name="navigate-outline" size={20} color={color.bosque} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>¿Dónde la encuentro?</Text>
              <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>
                {masCerca ? `Más cerca: ${corto(masCerca.lugar.properties.nombre)}, ${textoDistancia(masCerca.km)}` : `${esteMes.length} ${esteMes.length === 1 ? 'lugar' : 'lugares'} para verla este mes`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
          </Pressable>

          {/* Pestañas de la ficha */}
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: color.tarjeta, borderRadius: 999, padding: 4, borderWidth: 1, borderColor: color.borde }}>
            {([['conocer', 'Conocer'], ['donde', 'Dónde verla'], ['vive', 'Cómo vive']] as const).map(([k, n]) => (
              <Pressable key={k} onPress={() => setPestana(k)} accessibilityRole="tab" accessibilityState={{ selected: pestana === k }}
                style={{ flex: 1, minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: pestana === k ? color.osc : 'transparent' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: pestana === k ? '#FFFFFF' : color.texto }}>{n}</Text>
              </Pressable>
            ))}
          </View>

          {pestana === 'conocer' && (
            <View style={{ gap: 14 }}>
              <TiraMeses donde={dondeBase} />
              <Bloques titulo="Cómo reconocerla" secciones={texto?.bloques?.reconocer} resumen={texto?.resumen} />
              {texto?.bloques?.sabias?.[0] && (
                <View style={{ backgroundColor: color.acento, borderRadius: 16, padding: 14, gap: 4 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }}>¿Sabías?</Text>
                  <Text style={{ fontSize: 15, lineHeight: 21, color: color.acentoTexto }} numberOfLines={4}>{texto.bloques.sabias[0].texto}</Text>
                </View>
              )}
              {/* Solo se muestra el estado que tiene dato real (MMA en Chile, UICN en el mundo); sin dato, no se dice nada. */}
              {(chile || e.conservacion.uicn?.categoria || texto?.bloques?.estado?.[0]) && (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Cómo está</Text>
                {(chile || e.conservacion.uicn?.categoria) && (
                <Text style={{ fontSize: 16, fontWeight: '700', color: amenazada ? color.tierra : color.texto }}>
                  {[chile ? `En Chile: ${CATEGORIA[chile] ?? chile}` : null,
                    e.conservacion.uicn?.categoria ? `En el mundo: ${CATEGORIA[e.conservacion.uicn.categoria] ?? e.conservacion.uicn.categoria}` : null].filter(Boolean).join(' · ')}
                </Text>
                )}
                {texto?.bloques?.estado?.[0] && <Text style={{ fontSize: 15, lineHeight: 21, color: color.texto }} numberOfLines={5}>{texto.bloques.estado[0].texto}</Text>}
              </View>
              )}
            </View>
          )}

          {pestana === 'vive' && (
            <View style={{ gap: 14 }}>
              {texto?.bloques?.vive?.length ? texto.bloques.vive.map((s, i) => (
                <Bloques key={i} titulo={s.titulo} secciones={[s]} />
              )) : <Bloques titulo="Cómo vive" secciones={undefined} resumen={texto?.resumen} />}
              {e.sensible && <Text style={{ fontSize: 14, color: color.textoSuave }}>Ave sensible: no mostramos dónde anida. Mírala de lejos y sin molestarla.</Text>}
            </View>
          )}

          {pestana === 'donde' && (<>
          {texto?.bloques?.habitat?.[0] && (
            <Text style={{ fontSize: 15, lineHeight: 21, color: color.texto }} numberOfLines={3}>{texto.bloques.habitat[0].texto}</Text>
          )}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {masCerca ? (
              <Pressable onPress={() => router.push(`/lugar/${masCerca.lugar.properties.id}`)} accessibilityRole="button"
                accessibilityLabel={`Lugar más cercano para verla: ${masCerca.lugar.properties.nombre}, ${textoDistancia(masCerca.km)}`}
                style={{ flex: 1, minHeight: 64, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Ionicons name="navigate" size={16} color={color.bosque} />
                  <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }}>{textoDistancia(masCerca.km).replace(/^a /, '')}</Text>
                </View>
                <Text style={{ fontSize: 12, color: color.textoSuave }} numberOfLines={2}>
                  {esteMes.length ? 'el lugar más cercano para verla este mes' : 'el lugar más cercano (en otros meses)'}
                </Text>
              </Pressable>
            ) : (
              <View style={{ flex: 1, minHeight: 64, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }}>{esteMes.length} {esteMes.length === 1 ? 'lugar' : 'lugares'}</Text>
                <Text style={{ fontSize: 12, color: color.textoSuave }}>para verla este mes</Text>
              </View>
            )}
          </View>

          {cercanos.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }}>
                {esteMes.length ? `Más cerca de ti en ${MESES[mes - 1].toLowerCase()}` : 'Más cerca de ti (en otros meses)'}
              </Text>
              {cercanos.slice(0, 3).map((d) => {
                const n = d.porMes[mes - 1];
                return (
                  <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
                    accessibilityLabel={`${d.lugar.properties.nombre}, ${textoDistancia(d.km)}${n ? `, ${TEXTO_NIVEL[n]}` : ''}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 12, borderRadius: 14,
                      backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{corto(d.lugar.properties.nombre)}</Text>
                      {n && <Text style={{ fontSize: 12, fontWeight: '600', color: nivelColor[n] }}>● {TEXTO_NIVEL[n]}</Text>}
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: color.bosque }}>{textoDistancia(d.km)}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              {muyProbable.length > 0 && (
                <>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }}>Muy probable en {MESES[mes - 1].toLowerCase()} en</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {muyProbable.slice(0, 6).map((d) => (
                      <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
                        accessibilityLabel={d.lugar.properties.nombre}
                        style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 99, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: color.texto }}>{corto(d.lugar.properties.nombre)}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
              {donde.length > 0 && <BotonCercania texto="¿Dónde la veo más cerca de ti?" />}
            </>
          )}

          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Dónde encontrarla</Text>
          {e.sensible && <Text style={{ fontSize: 14, color: color.textoSuave }}>Ave sensible: mostramos solo el parque, nunca el punto exacto. Mírala de lejos.</Text>}
          {donde.length === 0 && <Text style={{ fontSize: 15, color: color.textoSuave }}>Todavía no hay registros abiertos de esta ave en los lugares del mapa.</Text>}
          {(masLugares ? donde : donde.slice(0, 3)).map((d) => (
            <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
              accessibilityLabel={`${d.lugar.properties.nombre}, ${TEXTO_NIVEL[d.mejorNivel]}`}
              style={{ backgroundColor: color.tarjeta, borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>{corto(d.lugar.properties.nombre)}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>
                    {distancias?.has(d.lugar.properties.id) ? `${textoDistancia(distancias.get(d.lugar.properties.id)!)} · ` : ''}{nombreCorto(regionDe(d.lugar))}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '700', color: nivelColor[d.mejorNivel] }}>{d.mejorNivel === 'muy_probable' ? '● ' : ''}{TEXTO_NIVEL[d.mejorNivel]}</Text>
                <Ionicons name="chevron-forward" size={20} color={color.bosque} />
              </View>
              <Meses porMes={d.porMes} />
            </Pressable>
          ))}
          {donde.length > 3 && (
            <Pressable onPress={() => setMasLugares(!masLugares)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={{ color: color.bosque, fontWeight: '700' }}>{masLugares ? 'Ver menos' : `Ver los ${donde.length} lugares`}</Text>
            </Pressable>
          )}

          </>)}

          <Pressable onPress={() => setVerCreditos(!verCreditos)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
            <Text style={{ fontSize: 12, color: color.textoSuave }}>
              {e.foto ? `Foto: ${e.foto.autor}, ${e.foto.licencia} · ` : ''}<Text style={{ fontSize: 12, color: color.textoSuave, textDecorationLine: 'underline' }}>{verCreditos ? 'Ocultar créditos' : 'Créditos'}</Text>
            </Text>
          </Pressable>
          {verCreditos && (
            <View style={{ gap: 6 }}>
              {e.foto && <LineaCredito texto={`Foto: ${e.foto.autor} · ${e.foto.licencia}${e.foto.fuente ? ` · ${e.foto.fuente}` : ''}${e.foto.cambios ? ` · ${e.foto.cambios}` : ''}`} />}
              {e.foto?.pagina && <Enlace texto="Ver la foto original" url={e.foto.pagina} />}
              {e.sonido && <LineaCredito texto={`Canto: ${e.sonido.autor} · ${e.sonido.licencia}`} />}
              {e.sonido?.pagina && <Enlace texto="Ver la grabación original" url={e.sonido.pagina} />}
              {texto && <LineaCredito texto={`Texto: Wikipedia, «${texto.titulo}»${texto.modificado ? ' (modificado)' : ''} · ${texto.licencia}`} />}
              {texto && <Enlace texto="Ver autores del texto" url={texto.historial} />}
              <LineaCredito texto={`Familia ${e.familia ?? 'sin dato'}. Dónde y cuándo: registros de GBIF (CC0 y CC BY 4.0). Datos: MMA y Wikidata.`} />
              <LineaCredito texto="Escucha el canto para aprender; no lo pongas en terreno para atraer aves." />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Anotar avistamiento, fijo abajo */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 6, backgroundColor: color.fondo, borderTopWidth: 1, borderColor: color.borde }}>
        <Pressable onPress={() => router.push(`/anotar?especie=${e.id}`)} accessibilityRole="button" accessibilityLabel={`Anotar avistamiento de ${e.nombre_comun}`}
          style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc,
            alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: pressed ? 0.85 : 1 })}>
          {vista && <Ionicons name="checkmark-circle" size={22} color={color.acentoTexto} />}
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>{vista ? 'Ya la viste · Marcar otra vez' : 'Marcar avistamiento'}</Text>
        </Pressable>
        <Text style={{ fontSize: 12, color: color.textoSuave, textAlign: 'center' }}>Avista a distancia. Si se va, se fue.</Text>
      </View>
    </View>
  );
}

function Enlace({ texto, url }: { texto: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={{ fontSize: 13, color: color.bosque, textDecorationLine: 'underline' }}>{texto}</Text>
    </Pressable>
  );
}

/** Texto de Wikipedia en bloques: muestra el primero corto y el resto con "Leer más". */
function Bloques({ titulo, secciones, resumen }: { titulo: string; secciones?: { titulo: string; texto: string }[]; resumen?: string }) {
  const [leerMas, setLeerMas] = useState(false);
  const cuerpo = secciones?.length ? secciones.map((s) => s.texto).join('\n\n') : resumen;
  if (!cuerpo) return null;
  const largo = cuerpo.length > 110;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">{titulo}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: color.texto }} numberOfLines={leerMas || !largo ? undefined : 2}>{cuerpo}</Text>
      {largo && (
        <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" accessibilityState={{ expanded: leerMas }}
          style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name={leerMas ? 'chevron-up' : 'chevron-down'} size={18} color={color.bosque} />
          <Text style={{ color: color.bosque, fontWeight: '800', fontSize: 15 }}>{leerMas ? 'Leer menos' : 'Leer más'}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Tira de 12 meses: qué tan fácil es verla cada mes (lo mejor entre todos sus lugares). */
function TiraMeses({ donde }: { donde: { porMes: (string | null)[] }[] }) {
  const mes = mesActual();
  const RANGO: Record<string, number> = { muy_probable: 3, a_veces: 2, rara: 1 };
  const nivel = Array.from({ length: 12 }, (_, i) => Math.max(0, ...donde.map((d) => RANGO[d.porMes[i] ?? ''] ?? 0)));
  if (nivel.every((n) => n === 0)) return null;
  // Si es igual los 12 meses, un resumen en vez de 12 barras iguales.
  if (nivel.every((n) => n === nivel[0])) {
    const txt = nivel[0] === 3 ? 'Se ve todo el año' : nivel[0] === 2 ? 'Se ve a veces, todo el año' : 'Es rara todo el año';
    const c = nivel[0] === 3 ? nivelColor.muy_probable : nivel[0] === 2 ? nivelColor.a_veces : nivelColor.rara;
    return (
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Cuándo verla</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: c }} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: c }}>{txt}</Text>
        </View>
      </View>
    );
  }
  const ALTO = [0.14, 0.35, 0.6, 1];
  const COLOR = [color.borde, nivelColor.rara, nivelColor.a_veces, nivelColor.muy_probable];
  const facil = nivel.map((n, i) => (n === 3 ? MESES[i].slice(0, 3).toLowerCase() : null)).filter(Boolean);
  // Resumen en palabras arriba de las barras.
  const menos = nivel.map((n, i) => (n < 3 ? MESES[i].toLowerCase() : null)).filter(Boolean) as string[];
  const resumen = facil.length >= 9 ? `Se ve casi todo el año (menos en ${menos.join(' y ')})`
    : facil.length ? `Más fácil de ver en: ${facil.join(', ')}` : 'Difícil de ver en todo el año';
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Cuándo verla</Text>
      <Text style={{ fontSize: 15, fontWeight: '700', color: facil.length ? nivelColor.muy_probable : color.textoSuave }}>{resumen}</Text>
      <View accessible accessibilityLabel={facil.length ? `Más fácil de ver en: ${facil.join(', ')}` : 'Difícil de ver todo el año'}
        style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end', height: 44 }}>
        {nivel.map((n, i) => (
          <View key={i} style={{ flex: 1, height: `${ALTO[n] * 100}%`, borderRadius: 3, backgroundColor: COLOR[n],
            borderWidth: i + 1 === mes ? 2 : 0, borderColor: color.acento }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {MESES.map((m, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: i + 1 === mes ? '800' : '400', color: color.textoSuave }}>{m[0]}</Text>)}
      </View>
      <Text style={{ fontSize: 13, color: color.textoSuave }}>Barra alta y verde: muy probable. Baja: rara. El mes actual va marcado.</Text>
    </View>
  );
}

function BotonFoto({ icono, texto, onPress }: { icono: 'camera' | 'images' | 'trash'; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={texto}
      style={{ flex: 1, minHeight: 56, borderRadius: 12, borderWidth: 1.5, borderColor: color.borde, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Ionicons name={icono} size={20} color={color.texto} />
      <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{texto}</Text>
    </Pressable>
  );
}
