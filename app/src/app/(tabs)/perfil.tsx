// Pestaña Perfil: tus números, tus avistamientos, créditos y licencias.
import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { AvisoEjemplo, Boton, s, Seccion } from '../../componentes/ui';
import { especie, especies, lugar } from '../../datos';
import { color } from '../../tema';

function Numero({ valor, texto }: { valor: number | string; texto: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: color.bosqueClaro, borderRadius: 12, padding: 12 }}
      accessible accessibilityLabel={`${valor} ${texto}`}>
      <Text style={{ fontSize: 30, fontWeight: '800', color: color.bosque }}>{valor}</Text>
      <Text style={s.textoSuave}>{texto}</Text>
    </View>
  );
}

export default function Perfil() {
  const { avistamientos, vistas, borrarTodo } = useEstado();
  const [confirmar, setConfirmar] = useState(false);
  const lugaresVisitados = new Set(avistamientos.map((a) => a.lugar).filter(Boolean)).size;

  return (
    <ScrollView style={s.pantalla}>
      <AvisoEjemplo />
      <View style={s.contenido}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Numero valor={`${vistas.size}/${especies.length}`} texto="aves" />
          <Numero valor={avistamientos.length} texto="anotaciones" />
          <Numero valor={lugaresVisitados} texto="lugares" />
        </View>

        <Seccion titulo="Tus anotaciones">
          {avistamientos.length === 0 && <Text style={s.texto}>Aún no anotas ninguna ave.</Text>}
          {avistamientos.slice(0, 20).map((a) => (
            <View key={a.id} style={s.fila}>
              <View style={{ flex: 1 }}>
                <Text style={s.texto}>{especie(a.especie)?.nombre_comun ?? a.especie}</Text>
                <Text style={s.textoSuave}>
                  {new Date(a.fecha).toLocaleDateString('es-CL')} · {a.lugar ? lugar(a.lugar)?.properties.nombre : 'Otro sector'}
                </Text>
              </View>
              <Pressable onPress={() => router.push(`/compartir/${a.id}`)} accessibilityRole="button"
                accessibilityLabel={`Compartir ${especie(a.especie)?.nombre_comun ?? 'avistamiento'}`}
                style={{ paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 16 }}>Compartir</Text>
              </Pressable>
            </View>
          ))}
        </Seccion>

        <Seccion titulo="Insignias y rachas">
          <Text style={s.textoSuave}>Llegan en una próxima versión (por lugar, por semana de salidas y por temporada).</Text>
        </Seccion>

        <Seccion titulo="Tu privacidad">
          <Text style={s.texto}>Tus anotaciones y tu ubicación quedan solo en este teléfono. No hay cuentas ni servidor.</Text>
          {!confirmar ? (
            <Boton texto="Borrar mis anotaciones" secundario onPress={() => setConfirmar(true)} />
          ) : (
            <View style={{ gap: 8 }}>
              <Text style={s.texto}>¿Seguro? Esto no se puede deshacer.</Text>
              <Boton texto="Sí, borrar todo" onPress={() => { borrarTodo(); setConfirmar(false); }} />
              <Boton texto="Cancelar" secundario onPress={() => setConfirmar(false)} />
            </View>
          )}
        </Seccion>

        <Seccion titulo="Créditos y licencias">
          <Text style={s.textoSuave}>Mapa: © OpenStreetMap (ODbL), servido por OpenFreeMap, con OpenMapTiles. Motor del mapa: MapLibre GL (BSD-3-Clause).</Text>
<Text style={s.textoSuave}>Parques y reservas: Biblioteca del Congreso Nacional de Chile (Mapoteca SIIT), dato oficial de uso libre.</Text>
          <Text style={s.textoSuave}>Lista de aves: GBIF (CC BY 4.0), Ministerio del Medio Ambiente (dato oficial), Wikidata (CC0), Catalogue of Life (CC BY 4.0) e ITIS (CC0).</Text>
          <Text style={s.textoSuave}>Textos de cada ave: Wikipedia en español, CC BY-SA 4.0 (autores en el historial de cada artículo).</Text>
          <Text style={s.textoSuave}>Cantos: Wikimedia Commons, xeno-canto e iNaturalist; autor y licencia en la ficha de cada ave.</Text>
          <Text style={s.textoSuave}>Lista completa: docs/LICENCIAS.md del proyecto.</Text>
        </Seccion>
      </View>
    </ScrollView>
  );
}
