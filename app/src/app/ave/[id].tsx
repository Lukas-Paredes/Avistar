// Ficha de un ave: foto, canto, historia, datos, dónde verla este mes y créditos.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { Canto } from '../../componentes/Canto';
import { FotoAve } from '../../componentes/FotoAve';
import { AvisoEjemplo, Boton, Etiqueta, s, Seccion } from '../../componentes/ui';
import { especie, HAY_PRESENCIA, lugaresDeAve, MESES, mesActual, textoDe } from '../../datos';
import { color } from '../../tema';

const siNo = (v: boolean | null) => (v === null ? 'sin dato' : v ? 'sí' : 'no');

function Enlace({ texto, url }: { texto: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={[s.textoSuave, { color: color.bosque, textDecorationLine: 'underline' }]}>{texto}</Text>
    </Pressable>
  );
}

export default function FichaAve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const e = especie(id);
  if (!e) return <Text style={s.texto}>No encontramos esta ave.</Text>;
  const mes = mesActual();
  const donde = lugaresDeAve(e.id, mes);
  const texto = textoDe(e.id);
  const chile = e.conservacion.chile;

  return (
    <ScrollView style={s.pantalla}>
      <Stack.Screen options={{ title: e.nombre_comun }} />
      <AvisoEjemplo />
      <View style={s.contenido}>
        <FotoAve especie={e} vista={vistas.has(e.id)} alto={200} />
        <Text style={s.titulo} accessibilityRole="header">{e.nombre_comun}</Text>
        <Text style={[s.texto, { fontStyle: 'italic' }]}>{e.nombre_cientifico}</Text>
        {!!e.otros_nombres?.length && <Text style={s.textoSuave}>También: {e.otros_nombres.join(', ')}</Text>}

        <Seccion titulo="Canto">
          {e.sonido ? (
            <Canto sonido={e.sonido} nombre={e.nombre_comun} />
          ) : (
            <Text style={s.texto}>Todavía no tenemos una grabación con licencia libre de esta ave.</Text>
          )}
          <Text style={s.textoSuave}>Escúchalo para reconocerla. No lo pongas en terreno para atraer aves: las estresa.</Text>
        </Seccion>

        <Seccion titulo="Su historia">
          {texto ? (
            <>
              <Text style={s.texto}>{texto.resumen}</Text>
              <Text style={s.textoSuave}>
                Texto de Wikipedia, artículo «{texto.titulo}»{texto.modificado ? ', modificado' : ''}. Licencia {texto.licencia}.
              </Text>
              <Enlace texto="Ver el artículo" url={texto.url} />
              <Enlace texto="Ver autores (historial)" url={texto.historial} />
            </>
          ) : (
            <Text style={s.texto}>Ficha en camino.</Text>
          )}
        </Seccion>

        <Seccion titulo="Datos">
          <Text style={s.texto}>Familia: {e.familia || 'sin dato'}</Text>
          <Text style={s.texto}>Endémica de Chile: {siNo(e.endemica)}</Text>
          <Text style={s.texto}>Estatus: {e.estatus?.replace('_', ' ') ?? 'sin dato'}</Text>
          {e.meses_presente && (
            <Text style={s.texto}>Está en Chile: {e.meses_presente.map((m) => MESES[m - 1].slice(0, 3)).join(', ')}</Text>
          )}
          <Text style={s.texto}>
            Conservación en Chile: {chile ? `${chile.categoria}${chile.decreto ? ` (${chile.decreto})` : ''}` : 'sin clasificar'}
          </Text>
          <Text style={s.texto}>Lista Roja UICN: {e.conservacion.uicn?.categoria ?? 'sin dato'}</Text>
        </Seccion>

        <Seccion titulo={`Dónde verla en ${MESES[mes - 1]}`}>
          {e.sensible && (
            <Text style={s.textoSuave}>Especie sensible: solo mostramos el parque o la región, nunca el punto exacto.</Text>
          )}
          {!HAY_PRESENCIA && <Text style={s.texto}>Pronto: estamos calculando en qué parques se ve cada mes.</Text>}
          {HAY_PRESENCIA && donde.length === 0 && <Text style={s.texto}>Sin registros este mes en los lugares del mapa.</Text>}
          {donde.map(({ lugar, nivel }) => (
            <View key={lugar.properties.id} style={s.fila}>
              <Text style={[s.texto, { flex: 1 }]}>{lugar.properties.nombre}</Text>
              <Etiqueta nivel={nivel} />
            </View>
          ))}
        </Seccion>

        <Boton texto="La vi" onPress={() => router.push(`/anotar?especie=${e.id}`)} etiqueta={`La vi: anotar ${e.nombre_comun}`} />

        <Seccion titulo="Créditos">
          <Text style={s.textoSuave}>Foto: {e.foto ? `${e.foto.autor} · ${e.foto.licencia}` : 'pendiente'}</Text>
          <Text style={s.textoSuave}>Canto: {e.sonido ? `${e.sonido.autor} · ${e.sonido.licencia}` : 'sin grabación'}</Text>
          <Text style={s.textoSuave}>Datos: GBIF, Ministerio del Medio Ambiente y Wikidata (ver Perfil).</Text>
        </Seccion>
      </View>
    </ScrollView>
  );
}
