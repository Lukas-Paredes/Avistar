// Ficha de un ave: primero la imagen y el canto; después dónde verla; el texto largo y los créditos plegados.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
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
  const [leerMas, setLeerMas] = useState(false);
  const [masLugares, setMasLugares] = useState(false);
  const [verCreditos, setVerCreditos] = useState(false);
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
  const linea = [e.estatus ? ESTATUS[e.estatus] : null, e.endemica ? 'Solo en Chile' : null, cat ? CATEGORIA[cat] ?? cat : null].filter(Boolean).join(' · ');
  const corto = nombreSinTipo;

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <FotoAve especie={e} vista={vista} alto={280} redondeo={0} atenuar={false} />
        <FranjaPlumaje />
        <View style={{ padding: 16, gap: 14 }}>
          <View>
            <Text style={{ fontSize: 34, fontWeight: '800', lineHeight: 36, color: color.texto }} accessibilityRole="header">{e.nombre_comun}</Text>
            <Text style={{ fontSize: 15, fontStyle: 'italic', color: color.textoSuave, marginTop: 2 }}>{e.nombre_cientifico}</Text>
          </View>
          {linea.length > 0 && (
            <Text style={{ fontSize: 15, fontWeight: '600', color: chile && ['CR', 'EN', 'VU'].includes(chile) ? color.tierra : color.texto }}>{linea}</Text>
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {e.sonido && <Canto sonido={e.sonido} nombre={e.nombre_comun} />}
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

          {texto && (
            <View style={{ backgroundColor: color.tarjeta, borderRadius: 16, borderWidth: 1, borderColor: color.borde, padding: 14, gap: 8 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} accessibilityRole="header">Sobre esta ave</Text>
              <Text style={{ fontSize: 16, lineHeight: 23, color: color.texto }} numberOfLines={leerMas ? undefined : 4}>{texto.resumen}</Text>
              <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" accessibilityState={{ expanded: leerMas }}
                style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12,
                  borderWidth: 1.5, borderColor: color.activo }}>
                <Ionicons name={leerMas ? 'chevron-up' : 'book-outline'} size={18} color={color.bosque} />
                <Text style={{ color: color.bosque, fontWeight: '800', fontSize: 15 }}>{leerMas ? 'Leer menos' : 'Leer la descripción completa'}</Text>
              </Pressable>
            </View>
          )}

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
                        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 99, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel }}>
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
            <Pressable onPress={() => setMasLugares(!masLugares)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: color.bosque, fontWeight: '700' }}>{masLugares ? 'Ver menos' : `Ver los ${donde.length} lugares`}</Text>
            </Pressable>
          )}

          <Pressable onPress={() => setVerCreditos(!verCreditos)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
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
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>{vista ? 'Ya la viste · Anotar otra vez' : 'Anotar avistamiento'}</Text>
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
