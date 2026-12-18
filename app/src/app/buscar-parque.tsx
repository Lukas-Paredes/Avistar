// Todos los parques, reservas y humedales en cuadrícula. Con tu ubicación, ordenados por cercanía; si no, primero los del sur.
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { useUbicacion } from '../almacen/Ubicacion';
import { BotonCercania, CuadroLugar, useOrdenCercania } from '../componentes/Cercania';
import { Text } from '../componentes/Texto';
import { buscarLugares } from '../datos';
import { PILOTO, regionDe } from '../datos/explorar';
import { color, letra } from '../tema';
import { t as tr } from '../i18n';

export default function BuscarParque() {
  const [q, setQ] = useState('');
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania();
  const porRegion = buscarLugares(q).slice().sort((a, b) => Number(PILOTO.includes(regionDe(b))) - Number(PILOTO.includes(regionDe(a))));
  const lista = ordenCercania(porRegion);
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr(distancias ? 'Lugares cerca de ti' : 'Buscar un lugar') }} />
      <FlatList
        data={lista}
        keyExtractor={(l) => l.properties.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 10 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.tarjeta, borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: color.riel }}>
              <Ionicons name="search" size={20} color={color.textoSuave} />
              <TextInput value={q} onChangeText={setQ} placeholder={tr('Ej: Puyehue, Conguillío, humedal')} placeholderTextColor={color.textoSuave}
                accessibilityLabel={tr('Buscar lugar por nombre')} style={{ flex: 1, fontSize: letra.normal, paddingVertical: 12, color: color.texto }} />
              {q.length > 0 && (
                <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel={tr('Borrar búsqueda')} style={{ padding: 6 }}>
                  <Ionicons name="close-circle" size={20} color={color.textoSuave} />
                </Pressable>
              )}
            </View>
            <BotonCercania />
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{lista.length} {lista.length === 1 ? 'sitio de avistamiento' : 'sitios de avistamiento'}</Text>
          </View>
        }
        ListEmptyComponent={<Text style={{ fontSize: 17, color: color.textoSuave }}>No encontramos ese lugar.</Text>}
        renderItem={({ item }) => <CuadroLugar lugar={item} km={distancias?.get(item.properties.id)} />}
      />
    </View>
  );
}
