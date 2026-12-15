// Ficha de un ave: foto, canto, datos, dónde verla este mes y créditos.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { AvisoEjemplo, Boton, Etiqueta, s, Seccion } from '../../componentes/ui';
import { especie, lugaresDeAve, MESES, mesActual } from '../../datos';

const siNo = (v: boolean | null) => (v === null ? 'sin dato' : v ? 'sí' : 'no');

export default function FichaAve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const e = especie(id);
  if (!e) return <Text style={s.texto}>No encontramos esta ave.</Text>;
  const mes = mesActual();
  const donde = lugaresDeAve(e.id, mes);

  return (
    <ScrollView style={s.pantalla}>
      <Stack.Screen options={{ title: e.nombreComun }} />
      <AvisoEjemplo />
      <View style={s.contenido}>
        <FotoAve especie={e} vista={vistas.has(e.id)} alto={200} />
        <Text style={s.titulo} accessibilityRole="header">{e.nombreComun}</Text>
        <Text style={[s.texto, { fontStyle: 'italic' }]}>{e.nombreCientifico}</Text>

        <Seccion titulo="Canto">
          {/* Cada ave tendrá su propio canto (xeno-canto u otra fuente sin NC). Nunca para atraer aves. */}
          <Boton texto={e.canto ? 'Escuchar canto' : 'Canto: pronto'} desactivado={!e.canto}
            etiqueta={e.canto ? 'Escuchar canto' : 'Canto todavía no disponible'} />
          <Text style={s.textoSuave}>Escúchalo para reconocerla. No lo uses en terreno para atraer aves.</Text>
        </Seccion>

        <Seccion titulo="Cómo reconocerla">
          <Text style={s.texto}>{e.ficha ?? 'Ficha en camino.'}</Text>
        </Seccion>

        <Seccion titulo="Datos">
          <Text style={s.texto}>Familia: {e.familia || 'sin dato'}</Text>
          <Text style={s.texto}>Endémica de Chile: {siNo(e.endemica)}</Text>
          <Text style={s.texto}>
            Migratoria: {siNo(e.migratoria)}
            {e.mesesPresente ? ` (está de ${MESES[e.mesesPresente[0] - 1]} a ${MESES[e.mesesPresente[e.mesesPresente.length - 1] - 1]})` : ''}
          </Text>
          <Text style={s.texto}>Conservación en Chile: {e.conservacionChile ?? 'sin dato'}</Text>
          <Text style={s.texto}>UICN: {e.conservacionUICN ?? 'sin dato'}</Text>
        </Seccion>

        <Seccion titulo={`Dónde verla en ${MESES[mes - 1]}`}>
          {e.sensible && (
            <Text style={s.textoSuave}>Especie sensible: solo mostramos el parque o la región, nunca el punto exacto.</Text>
          )}
          {donde.length === 0 && <Text style={s.texto}>Sin registros este mes.</Text>}
          {donde.map(({ lugar, nivel }) => (
            <View key={lugar.properties.id} style={s.fila}>
              <Text style={[s.texto, { flex: 1 }]}>{lugar.properties.nombre}</Text>
              <Etiqueta nivel={nivel} />
            </View>
          ))}
        </Seccion>

        <Boton texto="La vi" onPress={() => router.push(`/anotar?especie=${e.id}`)} etiqueta={`La vi: anotar ${e.nombreComun}`} />

        <Seccion titulo="Créditos">
          <Text style={s.textoSuave}>Foto: {e.foto ? `${e.foto.autor} · ${e.foto.licencia}` : 'pendiente'}</Text>
          <Text style={s.textoSuave}>Canto: {e.canto ? `${e.canto.autor} · ${e.canto.licencia}` : 'pendiente'}</Text>
          <Text style={s.textoSuave}>Datos: {e.ejemplo ? 'ejemplo (no reales)' : 'ver créditos en Perfil'}</Text>
        </Seccion>
      </View>
    </ScrollView>
  );
}
