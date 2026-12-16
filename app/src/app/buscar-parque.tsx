// Buscar un parque, reserva o monumento por su nombre.
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { Text } from '../componentes/Texto';
import { useEstado } from '../almacen/Estado';
import { TarjetaParque } from '../componentes/Tarjetas';
import { buscarLugares, mesActual } from '../datos';
import { avesDelLugar, PILOTO, regionDe } from '../datos/explorar';
import { color, letra } from '../tema';

export default function BuscarParque() {
  const { vistas } = useEstado();
  const [q, setQ] = useState('');
  const mes = mesActual();
  // Sin búsqueda: primero los del sur (zona piloto).
  const lista = buscarLugares(q).slice().sort((a, b) => Number(PILOTO.includes(regionDe(b))) - Number(PILOTO.includes(regionDe(a))));
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: 'Buscar un parque' }} />
      <FlatList
        data={lista}
        keyExtractor={(l) => l.properties.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.tarjeta, borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: color.borde }}>
            <Ionicons name="search" size={20} color={color.textoSuave} />
            <TextInput value={q} onChangeText={setQ} placeholder="Ej: Puyehue, Conguillío" accessibilityLabel="Buscar parque por nombre"
              style={{ flex: 1, fontSize: letra.normal, paddingVertical: 12 }} />
          </View>
        }
        ListEmptyComponent={<Text style={{ fontSize: 17, color: color.textoSuave }}>No encontramos ese lugar.</Text>}
        renderItem={({ item }) => {
          const aves = avesDelLugar(item.properties.id, mes);
          return <TarjetaParque lugar={item} total={aves.length} vistas={aves.filter((a) => vistas.has(a.especie.id)).length} />;
        }}
      />
    </View>
  );
}
