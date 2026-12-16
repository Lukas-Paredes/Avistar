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
  // Por ahora la app parte en el sur (La Araucanía, Los Ríos y Los Lagos): se muestran
  // primero las aves con registros ahí. "Todo Chile" muestra las 450.
  const [soloSur, setSoloSur] = useState(true);
  const lista = buscarEspecies(q).filter((e) => !soloSur || e.zona_piloto);
  const total = soloSur ? especies.filter((e) => e.zona_piloto).length : especies.length;
  const vistasEnLista = soloSur ? especies.filter((e) => e.zona_piloto && vistas.has(e.id)).length : vistas.size;
  return (
    <View style={s.pantalla}>
      <AvisoEjemplo />
      <FlatList
        data={lista}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(e) => e.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={[s.contenido]}
        ListHeaderComponent={
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[{ v: true, t: 'Del sur' }, { v: false, t: 'Todo Chile' }].map(({ v, t }) => (
                <Pressable key={t} onPress={() => setSoloSur(v)} accessibilityRole="button"
                  accessibilityState={{ selected: soloSur === v }}
                  accessibilityLabel={v ? 'Ver aves de La Araucanía, Los Ríos y Los Lagos' : 'Ver todas las aves de Chile'}
                  style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, minHeight: 44, justifyContent: 'center',
                    backgroundColor: soloSur === v ? color.bosque : color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                  <Text style={{ fontSize: letra.normal, fontWeight: '600', color: soloSur === v ? '#fff' : color.texto }}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={s.texto}>
              Llevas {vistasEnLista} de {total} aves{soloSur ? ' de La Araucanía, Los Ríos y Los Lagos' : ' de Chile'}.
            </Text>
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
