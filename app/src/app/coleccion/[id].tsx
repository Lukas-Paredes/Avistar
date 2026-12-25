// Una colección de aves (por ejemplo "Solo en Chile"): álbum con foto y nombre de cada ave.
import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { Creditos, LineaCredito } from '../../componentes/Creditos';
import { Progreso } from '../../componentes/Tarjetas';
import { Lamina } from '../../componentes/Lamina';
import { especie, especies } from '../../datos';
import { coleccion } from '../../datos/explorar';
import { color } from '../../tema';
import { t as tr } from '../../i18n';

export default function Coleccion() {
  const { id, sur } = useLocalSearchParams<{ id: string; sur?: string }>();
  const soloSur = sur === '1';
  const { vistas } = useEstado();
  const c = id === 'todas'
    ? { titulo: 'Todas las aves de Chile', detalle: `Las ${especies.length} aves de la lista, de la A a la Z.`, fuente: 'Lista de especies del proyecto', ids: () => new Set(especies.map((e) => e.id)) }
    : coleccion(id);
  if (!c) return <Text>No encontramos esta colección.</Text>;
  const aves = [...c.ids()].map((x) => especie(x)!).filter((e) => e && (!soloSur || e.zona_piloto))
    .sort((a, b) => Number(vistas.has(b.id)) - Number(vistas.has(a.id)) || a.nombre_comun.localeCompare(b.nombre_comun, 'es'));
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr(soloSur ? `${c.titulo} del sur` : c.titulo) }} />
      <FlatList
        data={aves}
        keyExtractor={(e) => e.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ gap: 8, marginBottom: 4 }}>
            <Text style={{ fontSize: 17, color: color.texto }}>{c.detalle}</Text>
            <Progreso vistas={aves.filter((e) => vistas.has(e.id)).length} total={aves.length} />
          </View>
        }
        ListFooterComponent={<View style={{ marginTop: 12 }}><Creditos><LineaCredito texto={`Cómo se arma esta colección: ${c.fuente}.`} /></Creditos></View>}
        // Grupo focal (Ignacia, profesora): "en el álbum son láminas y aquí son fichas con check; parece otra app".
        renderItem={({ item }) => <View style={{ flex: 1 }}><Lamina especie={item} /></View>}
      />
    </View>
  );
}
