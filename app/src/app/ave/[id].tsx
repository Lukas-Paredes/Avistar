// Ficha de un ave: primero la imagen y el canto; después dónde verla; el texto largo y los créditos plegados.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { Canto } from '../../componentes/Canto';
import { Creditos, LineaCredito } from '../../componentes/Creditos';
import { FotoAve } from '../../componentes/FotoAve';
import { especie, MESES, mesActual, TEXTO_NIVEL, textoDe } from '../../datos';
import { dondeVerAve, nombreCorto, regionDe } from '../../datos/explorar';
import { color, nivelColor } from '../../tema';

const CATEGORIA: Record<string, string> = {
  CR: 'En peligro crítico', EN: 'En peligro', VU: 'Vulnerable', NT: 'Casi amenazada', LC: 'Preocupación menor', DD: 'Datos insuficientes',
};

function Etiqueta({ texto, fuerte }: { texto: string; fuerte?: boolean }) {
  return (
    <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: fuerte ? color.tierra : color.bosqueClaro }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: fuerte ? '#fff' : color.bosque }}>{texto}</Text>
    </View>
  );
}

/** 12 cuadritos: en qué meses se ha visto en ese lugar. */
function Meses({ porMes }: { porMes: (string | null)[] }) {
  const mes = mesActual();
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

export default function FichaAve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const [leerMas, setLeerMas] = useState(false);
  const [masLugares, setMasLugares] = useState(false);
  const e = especie(id);
  if (!e) return <Text>No encontramos esta ave.</Text>;
  const vista = vistas.has(e.id);
  const texto = textoDe(e.id);
  const donde = dondeVerAve(e.id);
  const chile = e.conservacion.chile?.categoria;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Stack.Screen options={{ title: e.nombre_comun }} />
      <FotoAve especie={e} vista={vista} alto={300} redondeo={0} atenuar={false} />
      <View style={{ padding: 16, gap: 14 }}>
        <View>
          <Text style={{ fontSize: 32, fontWeight: '800', color: color.texto }} accessibilityRole="header">{e.nombre_comun}</Text>
          <Text style={{ fontSize: 17, fontStyle: 'italic', color: color.textoSuave }}>{e.nombre_cientifico}</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {e.endemica && <Etiqueta texto="Solo en Chile" />}
          {e.estatus === 'visitante_estival' && <Etiqueta texto="Llega en verano" />}
          {e.estatus === 'visitante_invernal' && <Etiqueta texto="Llega en invierno" />}
          {e.estatus === 'residente' && <Etiqueta texto="Todo el año" />}
          {chile && ['CR', 'EN', 'VU'].includes(chile) && <Etiqueta texto={CATEGORIA[chile]} fuerte />}
        </View>

        {e.sonido && <Canto sonido={e.sonido} nombre={e.nombre_comun} />}

        {vista ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="checkmark-circle" size={26} color={color.bosque} />
            <Text style={{ fontSize: 18, fontWeight: '700', color: color.bosque }}>Ya la viste</Text>
          </View>
        ) : (
          <Pressable onPress={() => router.push(`/anotar?especie=${e.id}`)} accessibilityRole="button" accessibilityLabel={`La vi: anotar ${e.nombre_comun}`}
            style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 54, borderRadius: 14, borderWidth: 2, borderColor: color.bosque, backgroundColor: color.tarjeta }}>
            <Ionicons name="checkmark-circle-outline" size={24} color={color.bosque} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: color.bosque }}>La vi</Text>
          </Pressable>
        )}

        {texto && (
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 17, lineHeight: 25, color: color.texto }} numberOfLines={leerMas ? undefined : 4}>{texto.resumen}</Text>
            <Pressable onPress={() => setLeerMas(!leerMas)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' }}>
              <Text style={{ color: color.bosque, fontWeight: '700' }}>{leerMas ? 'Leer menos' : 'Leer más'}</Text>
            </Pressable>
          </View>
        )}

        <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }} accessibilityRole="header">Dónde encontrarla</Text>
        {e.sensible && <Text style={{ fontSize: 15, color: color.textoSuave }}>Ave sensible: mostramos solo el parque, nunca el punto exacto. Mírala de lejos.</Text>}
        {donde.length === 0 && <Text style={{ fontSize: 17, color: color.textoSuave }}>Todavía no hay registros abiertos de esta ave en los parques del mapa.</Text>}
        {(masLugares ? donde : donde.slice(0, 5)).map((d) => (
          <Pressable key={d.lugar.properties.id} onPress={() => router.push(`/lugar/${d.lugar.properties.id}`)} accessibilityRole="button"
            accessibilityLabel={`${d.lugar.properties.nombre}, ${TEXTO_NIVEL[d.mejorNivel]}`}
            style={{ backgroundColor: color.tarjeta, borderRadius: 14, padding: 12, gap: 8, borderWidth: 1, borderColor: color.borde }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: color.texto }}>{d.lugar.properties.nombre}</Text>
                <Text style={{ fontSize: 14, color: color.textoSuave }}>{nombreCorto(regionDe(d.lugar))}</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '800', color: nivelColor[d.mejorNivel] }}>{TEXTO_NIVEL[d.mejorNivel]}</Text>
              <Ionicons name="chevron-forward" size={20} color={color.bosque} />
            </View>
            <Meses porMes={d.porMes} />
          </Pressable>
        ))}
        {donde.length > 5 && (
          <Pressable onPress={() => setMasLugares(!masLugares)} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ color: color.bosque, fontWeight: '700' }}>{masLugares ? 'Ver menos' : `Ver los ${donde.length} lugares`}</Text>
          </Pressable>
        )}

        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 15, color: color.textoSuave }}>Familia {e.familia ?? 'sin dato'}{chile ? ` · En Chile: ${CATEGORIA[chile] ?? chile}` : ''}{e.conservacion.uicn ? ` · Mundo: ${CATEGORIA[e.conservacion.uicn.categoria] ?? e.conservacion.uicn.categoria}` : ''}</Text>
        </View>

        <Creditos>
          {e.foto && <LineaCredito texto={`Foto: ${e.foto.autor} · ${e.foto.licencia}${e.foto.fuente ? ` · ${e.foto.fuente}` : ''}${e.foto.licencia?.includes('BY') ? ' · achicada para la app' : ''}`} />}
          {e.foto?.pagina && <Enlace texto="Ver la foto original" url={e.foto.pagina} />}
          {e.sonido && <LineaCredito texto={`Canto: ${e.sonido.autor} · ${e.sonido.licencia}`} />}
          {e.sonido?.pagina && <Enlace texto="Ver la grabación original" url={e.sonido.pagina} />}
          {texto && <LineaCredito texto={`Texto: Wikipedia, «${texto.titulo}»${texto.modificado ? ' (modificado)' : ''} · ${texto.licencia}`} />}
          {texto && <Enlace texto="Ver autores del texto" url={texto.historial} />}
          <LineaCredito texto="Dónde y cuándo: registros de GBIF (CC0 y CC BY 4.0). Datos: MMA y Wikidata." />
          <LineaCredito texto="Escucha el canto para aprender; no lo pongas en terreno para atraer aves." />
        </Creditos>
      </View>
    </ScrollView>
  );
}

function Enlace({ texto, url }: { texto: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={{ fontSize: 13, color: color.bosque, textDecorationLine: 'underline' }}>{texto}</Text>
    </Pressable>
  );
}
