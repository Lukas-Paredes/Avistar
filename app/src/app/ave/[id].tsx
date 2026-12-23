// Ficha de un ave: primero la imagen y el canto; después dónde verla; el texto largo y los créditos plegados.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, ScrollView, View } from 'react-native';
import { numeroLamina, Sello } from '../../componentes/Lamina';
import { Baldosa, Papel } from '../../componentes/Papel';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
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
import { especie, lugar as lugarPorId, MESES, mesMin, mesActual, TEXTO_NIVEL, textoDe } from '../../datos';
import { nombreCortoLugar } from '../../componentes/Papel';
import type { Lugar } from '../../datos/tipos';
import { dondeVerAve, esIsla, nombreCorto, PILOTO, regionDe, regionesDe, soloCerca } from '../../datos/explorar';
import { usePrefs } from '../../almacen/Preferencias';
import { descripcionCorta } from '../../datos/pistas';
import { BarraAbajo } from '../../componentes/BarraAbajo';
import { color, nivelColor } from '../../tema';
import { t as tr } from '../../i18n';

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
      accessibilityLabel={tr(`Meses con registros: ${porMes.map((n, i) => (n ? MESES[i] : null)).filter(Boolean).join(', ')}`)}>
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
  const { id, lugar: lugarDesde } = useLocalSearchParams<{ id: string; lugar?: string }>();
  const { vistas } = useEstado();
  const { distancias } = useUbicacion();
  const prefs = usePrefs();
  const [masLugares, setMasLugares] = useState(false);
  const [verCreditos, setVerCreditos] = useState(false);
  const [elegirFoto, setElegirFoto] = useState(false);
  const misFotos = useMisFotos();
  const guardadas = useGuardadas();
  const e = especie(id);
  if (!e) return <Text>No encontramos esta ave.</Text>;
  const vista = vistas.has(e.id);
  const texto = textoDe(e.id);
  // Solo lo que de verdad está cerca (Lucas: "tienes cerca el siete colores acá y en Juan Fernández, ridículo"):
  // con ubicación, a menos de 300 km y por distancia; sin ella, tu región o el sur. Las islas lejanas van al final de "Ver todos".
  const regiones = prefs.region && PILOTO.includes(prefs.region) ? [prefs.region] : PILOTO;
  const zona = regiones.length === 1 ? nombreCorto(regiones[0]) : 'el sur';
  const dondeBase = dondeVerAve(e.id);
  const cercaYa = soloCerca(dondeBase, (d) => d.lugar, distancias, regiones);
  const idsCerca = new Set(cercaYa.map((d) => d.lugar.properties.id));
  const km = (d: (typeof dondeBase)[number]) => distancias?.get(d.lugar.properties.id) ?? 1e9;
  const resto = dondeBase.filter((d) => !idsCerca.has(d.lugar.properties.id))
    .sort((a, b) => Number(esIsla(a.lugar)) - Number(esIsla(b.lugar))
      || (distancias ? km(a) - km(b) : Number(regionesDe(b.lugar).some((r) => PILOTO.includes(r))) - Number(regionesDe(a.lugar).some((r) => PILOTO.includes(r)))));
  const donde = [...cercaYa, ...resto];
  const mes = mesActual();
  const esteMes = cercaYa.filter((d) => d.porMes[mes - 1]);
  const muyProbable = esteMes.filter((d) => d.porMes[mes - 1] === 'muy_probable');
  // Con tu ubicación: los lugares cercanos donde es probable verla este mes (si no hay, cualquier mes), del más cercano al más lejano.
  const conKm = (lista: typeof donde) => (distancias ? lista.map((d) => ({ ...d, km: distancias.get(d.lugar.properties.id) ?? Infinity }))
    .filter((d) => d.km < Infinity).sort((a, b) => a.km - b.km) : []);
  const probablesMes = esteMes.filter((d) => d.porMes[mes - 1] !== 'rara');
  // Lucas (18 dic): "salen humedales típicos, pero parques recomendados también". Entre los primeros que se muestran
  // va siempre al menos un parque nacional si lo hay en la lista (reemplaza al último).
  const conParque = <T extends { lugar: Lugar }>(lista: T[], n: number): T[] => {
    const primeros = lista.slice(0, n);
    if (primeros.some((d) => d.lugar.properties.tipo === 'parque')) return primeros;
    const parque = lista.slice(n).find((d) => d.lugar.properties.tipo === 'parque');
    return parque ? [...primeros.slice(0, Math.max(0, n - 1)), parque] : primeros;
  };
  const cercanos = conKm(probablesMes.length ? probablesMes : esteMes.length ? esteMes : cercaYa);
  const masCerca = cercanos[0];
  const chile = e.conservacion.chile?.categoria;
  const fichaCampo = [texto?.tamano ? { t: 'TAMAÑO', v: texto.tamano } : null, e.estatus ? { t: 'CUÁNDO', v: ESTATUS[e.estatus] } : null,
    e.endemica ? { t: 'ORIGEN', v: 'Solo en Chile' } : null].filter(Boolean) as { t: string; v: string }[];
  const amenazada = !!chile && ['CR', 'EN', 'VU'].includes(chile);
  const corto = nombreSinTipo;
  // Lo tuyo con esta ave (crítica de Matías: el ✓ no decía cuándo ni dónde).
  const { avistamientos } = useEstado();
  const mias = avistamientos.filter((a) => a.especie === e.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const primeraMia = mias[0];
  const lugarMio = primeraMia?.lugar ? lugarPorId(primeraMia.lugar) : undefined;
  const fechaMia = primeraMia ? new Date(primeraMia.fecha) : null;

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr('') }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          {misFotos[e.id] ? <Image source={{ uri: misFotos[e.id] }} style={{ height: 280, width: '100%' }} contentFit="cover" accessibilityLabel={tr(`Tu foto de ${e.nombre_comun}`)} />
            : <FotoAve especie={e} vista={false} alto={280} redondeo={0} atenuar={false} />}
          {/* Equipo visual (Rocío, dirección de arte): "el check amarillo es de app de tareas". Si la tienes, el sello del parque cae como timbrazo. */}
          {vista && <SelloTimbrado oido={mias.every((a) => a.como === 'oi')} linea1={mias.every((a) => a.como === 'oi') ? 'De oído' : lugarMio ? nombreCortoLugar(lugarMio) : primeraMia?.lugarTexto ?? 'Vista'}
            fecha={fechaMia ? `${fechaMia.getDate()} ${mesMin(fechaMia.getMonth()).slice(0, 3)}` : ''} />}
          {/* Tu propia foto para la lámina del álbum: queda solo en tu teléfono. */}
          <Pressable onPress={() => setElegirFoto(!elegirFoto)} accessibilityRole="button"
            accessibilityLabel={tr(misFotos[e.id] ? 'Cambiar tu foto de esta ave' : 'Poner tu foto en la lámina')}
            style={{ position: 'absolute', right: 12, bottom: 12, minHeight: 48, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', gap: 6,
              alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' }}>
            <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Tu foto</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/historia/${e.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Ver la historia de ${e.nombre_comun}`)}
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
              <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1, color: color.tierra, fontVariant: ['tabular-nums'] }}>LÁMINA N° {numeroLamina(e.id)}</Text>
              <Text style={{ fontSize: 34, fontWeight: '800', lineHeight: 36, color: color.texto }} accessibilityRole="header">{e.nombre_comun}</Text>
              <Text style={{ fontSize: 15, fontStyle: 'italic', color: color.textoSuave, marginTop: 2 }}>{e.nombre_cientifico}</Text>
              {fechaMia && (
                <Text style={{ fontSize: 13, fontWeight: '700', color: color.bosque, marginTop: 4 }}>
                  En tu álbum desde el {fechaMia.getDate()} {mesMin(fechaMia.getMonth()).slice(0, 3)}{lugarMio ? ` · ${nombreCortoLugar(lugarMio)}` : primeraMia?.lugarTexto ? ` · ${primeraMia.lugarTexto}` : ''}{mias.length > 1 ? ` · ${mias.length} veces` : ''}
                </Text>
              )}
            </View>
            <Pressable onPress={() => alternarGuardada(e.id)} accessibilityRole="button" accessibilityState={{ selected: guardadas.has(e.id) }}
              accessibilityLabel={tr(guardadas.has(e.id) ? 'Quitar de guardadas' : 'Guardar esta ave')}
              style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: guardadas.has(e.id) ? color.acento : color.borde,
                backgroundColor: guardadas.has(e.id) ? color.acento : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={guardadas.has(e.id) ? 'star' : 'star-outline'} size={18} color={guardadas.has(e.id) ? color.acentoTexto : color.texto} />
              <Text style={{ fontWeight: '800', color: guardadas.has(e.id) ? color.acentoTexto : color.texto }}>{guardadas.has(e.id) ? 'Guardada' : 'Guardar'}</Text>
            </Pressable>
          </View>
          {/* Equipo visual (Bruno, ilustrador): "tres cápsulas sueltas parecen filtros". Ahora es la etiqueta de un ejemplar de museo. */}
          {fichaCampo.length > 0 && (
            <Papel sombra={2}>
              <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: color.osc, borderStyle: 'dashed', margin: 4, borderRadius: 3 }}
                accessible accessibilityLabel={fichaCampo.map((c) => `${c.t}: ${c.v}`).join('. ')}>
                {fichaCampo.map((c, i) => (
                  <View key={c.t} style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 8, gap: 1, borderLeftWidth: i ? 1 : 0, borderColor: color.borde, borderStyle: 'dashed' }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 1, color: color.tierra }}>{c.t}</Text>
                    <Text style={{ fontSize: 15, fontWeight: '800', lineHeight: 18, color: color.texto }}>{c.v}</Text>
                  </View>
                ))}
              </View>
            </Papel>
          )}

          {e.sonido && (
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row' }}><Canto sonido={e.sonido} nombre={e.nombre_comun} /></View>
              <Text style={{ fontSize: 12, color: color.textoSuave }}>Canto: {e.sonido.autor} · {e.sonido.licencia}</Text>
            </View>
          )}
          {!e.sonido && <Text style={{ fontSize: 14, color: color.textoSuave }}>Aún sin canto: todavía no encontramos una grabación con licencia libre.</Text>}

          {/* Cómo es: una descripción corta, se dice y punto. El resto, en "Leer más". */}
          <Descripcion id={e.id} texto={texto} />
          {/* Solo el estado que tiene dato real (MMA en Chile, UICN en el mundo); sin dato, no se dice nada. */}
          {(chile || e.conservacion.uicn?.categoria) && (
            <Text style={{ fontSize: 15, fontWeight: '700', color: amenazada ? color.tierra : color.textoSuave }}>
              {[chile ? `En Chile: ${CATEGORIA[chile] ?? chile}` : null,
                e.conservacion.uicn?.categoria ? `En el mundo: ${CATEGORIA[e.conservacion.uicn.categoria] ?? e.conservacion.uicn.categoria}` : null].filter(Boolean).join(' · ')}
            </Text>
          )}
          <TiraMeses donde={dondeBase} />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {masCerca ? (
              <Pressable onPress={() => router.push(`/lugar/${masCerca.lugar.properties.id}`)} accessibilityRole="button"
                accessibilityLabel={tr(`Lugar más cercano para verla: ${masCerca.lugar.properties.nombre}, ${textoDistancia(masCerca.km)}`)}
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
              <View style={{ flex: 1, minHeight: 64, backgroundColor: color.tarjeta, borderWidth: 1.5, borderColor: color.osc, borderRadius: 4, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center',
                shadowColor: color.osc, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }}>{esteMes.length} {esteMes.length === 1 ? 'sitio' : 'sitios'}</Text>
                <Text style={{ fontSize: 12, color: color.textoSuave }}>{distancias ? 'de avistamiento cerca de ti este mes' : `de avistamiento en ${zona} este mes`}</Text>
              </View>
            )}
          </View>

          {cercanos.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }}>
                {esteMes.length ? `Más cerca de ti en ${mesMin(mes - 1)}` : 'Más cerca de ti (en otros meses)'}
              </Text>
              {conParque(cercanos, 3).map((d) => {
                const n = d.porMes[mes - 1];
                return (
                  <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
                    accessibilityLabel={tr(`${d.lugar.properties.nombre}, ${textoDistancia(d.km)}${n ? `, ${TEXTO_NIVEL[n]}` : ''}`)}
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
                  <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }}>Muy probable en {mesMin(mes - 1)} en {zona}</Text>
                  {/* Antes eran cápsulas con nombres; ahora baldosas de papel con la foto del parque. */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {conParque(muyProbable, 6).map((d) => (
                      <Baldosa key={d.lugar.properties.id} lugar={d.lugar} titulo={nombreCortoLugar(d.lugar)} detalle={nombreCorto(regionDe(d.lugar))}
                        onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} />
                    ))}
                    {conParque(muyProbable, 6).length % 3 !== 0 && Array.from({ length: 3 - (conParque(muyProbable, 6).length % 3) }, (_, k) => <View key={k} style={{ width: '30%', flexGrow: 1, maxWidth: '33%' }} />)}
                  </View>
                </>
              )}
              {donde.length > 0 && cercaYa.length === 0 && (
                <Text style={{ fontSize: 14, color: color.textoSuave }}>No hay registros de esta ave en {zona}. Mira abajo dónde se ha visto.</Text>
              )}
              {donde.length > 0 && <BotonCercania texto="¿Dónde la veo más cerca de ti?" />}
            </>
          )}

          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Dónde encontrarla</Text>
          {/* Leyenda chiquitita de los colorcitos de los meses (Lucas, 18 dic: "que te explique los colorcitos, arriba, sin mucho espacio"). */}
          {donde.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: -4 }}
              accessible accessibilityLabel={tr('Colores de los meses: muy probable, a veces, rara, sin registros')}>
              {([['muy_probable', 1], ['a_veces', 1], ['rara', 0.6]] as const).map(([n, op]) => (
                <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: nivelColor[n], opacity: op }} />
                  <Text style={{ fontSize: 11, color: color.textoSuave }}>{TEXTO_NIVEL[n]}</Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color.borde }} />
                <Text style={{ fontSize: 11, color: color.textoSuave }}>Sin registros</Text>
              </View>
            </View>
          )}
          {e.sensible && <Text style={{ fontSize: 14, color: color.textoSuave }}>Ave sensible: mostramos solo el parque, nunca el punto exacto. Mírala de lejos.</Text>}
          {donde.length === 0 && <Text style={{ fontSize: 15, color: color.textoSuave }}>Todavía no hay registros abiertos de esta ave en los lugares del mapa.</Text>}
          {(masLugares ? donde : conParque(donde, 3)).map((d) => (
            <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
              accessibilityLabel={tr(`${d.lugar.properties.nombre}, ${TEXTO_NIVEL[d.mejorNivel]}`)}
              style={{ marginBottom: 2 }}>
              <Papel sombra={2}><View style={{ padding: 12, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }}>{corto(d.lugar.properties.nombre)}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>
                    {distancias?.has(d.lugar.properties.id) ? `${textoDistancia(distancias.get(d.lugar.properties.id)!)} · ` : ''}{nombreCorto(regionDe(d.lugar))}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '700', color: nivelColor[d.mejorNivel] }}>{d.mejorNivel === 'muy_probable' ? '● ' : ''}{TEXTO_NIVEL[d.mejorNivel]}</Text>
              </View>
              <Meses porMes={d.porMes} />
              </View></Papel>
            </Pressable>
          ))}
          {donde.length > 3 && (
            <Pressable onPress={() => setMasLugares(!masLugares)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={{ color: color.bosque, fontWeight: '700' }}>{masLugares ? 'Ver menos' : `Ver los ${donde.length} sitios de avistamiento de Chile`}</Text>
            </Pressable>
          )}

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

      {/* Barra de abajo con el botón de marcar esta ave */}
      <BarraAbajo marcar={() => router.push(`/anotar?especie=${e.id}${lugarDesde ? `&lugar=${lugarDesde}` : ''}`)}
        etiquetaMarcar={vista ? 'Marcar otra vez' : 'Marcar'} nota="Avista a distancia. Si se va, se fue." />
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
/** Descripción corta con nuestras palabras o el resumen: dos frases. "Leer más" abre el resto del texto, sin títulos raros. */
function Descripcion({ id, texto }: { id: string; texto?: { resumen?: string; bloques?: Record<string, { titulo: string; texto: string }[] | undefined> } }) {
  const [leerMas, setLeerMas] = useState(false);
  // Primero cómo se ve (reconocer), después lo general; el párrafo taxonómico de Wikipedia queda para "Leer más".
  const b = texto?.bloques ?? {};
  const orden = ['reconocer', 'vive', 'habitat', 'sabias', 'estado'];
  const bloques = [...orden.map((k) => b[k]), ...Object.entries(b).filter(([k]) => !orden.includes(k)).map(([, v]) => v)];
  const todos = [...(bloques[0] ?? []).map((x) => x.texto), texto?.resumen, ...bloques.slice(1).flatMap((s) => (s ?? []).map((x) => x.texto))]
    .filter((x): x is string => !!x && x.trim().length > 0);
  const unicos = todos.filter((x, i) => todos.findIndex((y) => y.slice(0, 60) === x.slice(0, 60)) === i);
  const propia = descripcionCorta(id);
  if (!unicos.length && !propia) return null;
  let corto = propia ?? '';
  let resto = unicos;
  if (!propia) {
    const frases = unicos[0].match(/[^.!?]+[.!?]+(\s|$)/g) ?? [unicos[0]];
    for (const f of frases) { if ((corto + f).length > 240 && corto) break; corto += f; }
    corto = corto.trim();
    resto = [unicos[0].slice(corto.length).trim(), ...unicos.slice(1)].filter(Boolean);
  }
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 17, lineHeight: 25, color: color.texto }}>{corto}</Text>
      {leerMas && resto.map((r, i) => <Text key={i} style={{ fontSize: 15, lineHeight: 22, color: color.texto, marginTop: 8 }}>{r}</Text>)}
      {resto.length > 0 && (
        <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" accessibilityState={{ expanded: leerMas }}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
  const facil = nivel.map((n, i) => (n === 3 ? mesMin(i).slice(0, 3) : null)).filter(Boolean);
  // Resumen en palabras arriba de las barras.
  const menos = nivel.map((n, i) => (n < 3 ? mesMin(i) : null)).filter(Boolean) as string[];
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
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(texto)}
      style={{ flex: 1, minHeight: 56, borderRadius: 12, borderWidth: 1.5, borderColor: color.borde, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Ionicons name={icono} size={20} color={color.texto} />
      <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{texto}</Text>
    </Pressable>
  );
}

/** El sello del parque cae sobre la foto como un timbrazo (escala y giro), una vez al abrir. Con "menos movimiento", aparece quieto. */
function SelloTimbrado({ oido, linea1, fecha }: { oido: boolean; linea1: string; fecha: string }) {
  const menos = useMenosMovimiento();
  const v = useRef(new Animated.Value(menos ? 1 : 0)).current;
  useEffect(() => {
    if (menos) return;
    Animated.sequence([Animated.delay(250), Animated.spring(v, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true })]).start();
  }, [menos, v]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 14, right: 14, width: 104, height: 104, opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
      transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) }] }}>
      <Sello oido={oido} linea1={linea1} fecha={fecha} tam={96} />
    </Animated.View>
  );
}
