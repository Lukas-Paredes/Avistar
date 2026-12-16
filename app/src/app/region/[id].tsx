// Una región: sus parques, reservas y monumentos, con foto y progreso de aves vistas.
import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { Progreso, TarjetaParque } from '../../componentes/Tarjetas';
import { avesDelLugar, especiesDeRegion, lugaresDeRegion, nombreCorto, regionPorSlug, fichaLugar } from '../../datos/explorar';
import { mesActual } from '../../datos';
import { color } from '../../tema';

export default function Region() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vistas } = useEstado();
  const region = regionPorSlug(id);
  if (!region) return <Text>No encontramos esta región.</Text>;
  const mes = mesActual();
  const parques = lugaresDeRegion(region)
    .map((l) => {
      const aves = avesDelLugar(l.properties.id, mes);
      return { l, total: aves.length, vistas: aves.filter((a) => vistas.has(a.especie.id)).length };
    })
    // Primero los que tienen foto, después los que tienen más aves.
    .sort((a, b) => Number(!!fichaLugar(b.l.properties.id)?.foto) - Number(!!fichaLugar(a.l.properties.id)?.foto) || b.total - a.total);
  const ids = especiesDeRegion(region);
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: nombreCorto(region) }} />
      <FlatList
        data={parques}
        keyExtractor={(x) => x.l.properties.id}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ gap: 6, marginBottom: 4 }}>
            <Text style={{ fontSize: 16, color: color.textoSuave }}>Aves de la región</Text>
            <Progreso vistas={[...ids].filter((x) => vistas.has(x)).length} total={ids.size} />
          </View>
        }
        renderItem={({ item }) => <TarjetaParque lugar={item.l} vistas={item.vistas} total={item.total} />}
      />
    </View>
  );
}
