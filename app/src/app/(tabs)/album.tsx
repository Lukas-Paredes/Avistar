// Pestaña Álbum: todas las especies. Las vistas a color, las demás en silueta.
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { AvisoEjemplo, s } from '../../componentes/ui';
import { buscarEspecies, especies } from '../../datos';
import { color, letra } from '../../tema';

export default function Album() {
  const { vistas } = useEstado();
  const [q, setQ] = useState('');
  return (
    <View style={s.pantalla}>
      <AvisoEjemplo />
      <FlatList
        data={buscarEspecies(q)}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(e) => e.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={[s.contenido]}
        ListHeaderComponent={
          <View style={{ gap: 8 }}>
            <Text style={s.texto}>Llevas {vistas.size} de {especies.length} aves.</Text>
            <TextInput value={q} onChangeText={setQ} placeholder="Busca un ave" accessibilityLabel="Buscar ave por nombre"
              style={{ fontSize: letra.normal, borderWidth: 1, borderColor: color.borde, borderRadius: 10, padding: 12, backgroundColor: color.tarjeta }} />
          </View>
        }
        renderItem={({ item }) => {
          const vista = vistas.has(item.id);
          return (
            <Pressable
              onPress={() => router.push(`/ave/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${item.nombre_comun}${vista ? ', vista' : ', aún no la ves'}`}
              style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 14, padding: 10, gap: 6,
                borderWidth: 2, borderColor: vista ? color.bosque : color.borde }}
            >
              <FotoAve especie={item} vista={vista} alto={110} />
              <Text style={[s.texto, { fontWeight: '600', color: vista ? color.texto : color.textoSuave }]} numberOfLines={2}>
                {item.nombre_comun}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
