// Álbum: no todas las aves de una vez. Tus aves, colecciones con progreso y un buscador.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { buscarEspecies, especie, especies, especiesDelSur } from '../../datos';
import { COLECCIONES } from '../../datos/explorar';
import { color, letra, temaActual } from '../../tema';
import { Pluma } from '../../componentes/Marca';

export default function Album() {
  const { vistas } = useEstado();
  const [q, setQ] = useState('');
  const buscando = q.trim().length >= 2;
  const mias = [...vistas].map((id) => especie(id)!).filter(Boolean);
  // Parte en el sur (La Araucanía, Los Ríos y Los Lagos); "Todo Chile" muestra las 450.
  const [soloSur, setSoloSur] = useState(true);
  const base = soloSur ? especiesDelSur() : especies;
  const vistasBase = base.filter((e) => vistas.has(e.id)).length;

  const cabecera = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <Pressable onPress={() => router.push('/colores')} accessibilityRole="button" accessibilityLabel={`Tu plumaje: ${temaActual.nombre}. Cambiar`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.osc, borderRadius: 20, padding: 14 }}>
        <Pluma alto={36} raquis={color.osc} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, color: color.acentoClaro, fontWeight: '700' }}>TU PLUMAJE</Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{temaActual.nombre}</Text>
        </View>
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>Cambiar</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[{ v: true, t: 'Del sur' }, { v: false, t: 'Todo Chile' }].map(({ v, t: txt }) => (
          <Pressable key={txt} onPress={() => setSoloSur(v)} accessibilityRole="button" accessibilityState={{ selected: soloSur === v }}
            accessibilityLabel={v ? 'Ver aves de La Araucanía, Los Ríos y Los Lagos' : 'Ver todas las aves de Chile'}
            style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: color.borde,
              backgroundColor: soloSur === v ? color.activo : color.tarjeta }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: soloSur === v ? color.activoTexto : color.texto }}>{txt}</Text>
          </Pressable>
        ))}
      </View>
      <Progreso vistas={vistasBase} total={base.length} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.tarjeta, borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: color.borde }}>
        <Ionicons name="search" size={20} color={color.textoSuave} />
        <TextInput value={q} onChangeText={setQ} placeholder="Busca un ave" accessibilityLabel="Buscar ave por nombre"
          style={{ flex: 1, fontSize: letra.normal, paddingVertical: 12 }} />
      </View>
      {!buscando && (
        <>
          {mias.length > 0 && (
            <>
              <Text style={{ fontSize: 22, fontWeight: '800', color: color.texto }}>Tus aves</Text>
              <FlatList horizontal data={mias} keyExtractor={(e) => e.id} showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }} renderItem={({ item }) => (
                  <Pressable onPress={() => router.push(`/ave/${item.id}`)} style={{ width: 110, gap: 4 }} accessibilityRole="button" accessibilityLabel={item.nombre_comun}>
                    <FotoAve especie={item} vista alto={90} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }} numberOfLines={1}>{item.nombre_comun}</Text>
                  </Pressable>
                )} />
            </>
          )}
          <Text style={{ fontSize: 22, fontWeight: '800', color: color.texto }}>Colecciones</Text>
          {[...COLECCIONES, { id: 'todas', titulo: 'Todas las aves de Chile', detalle: 'De la A a la Z', fuente: '', ids: () => new Set(especies.map((e) => e.id)) }].map((c) => {
            const ids = c.ids();
            const v = [...ids].filter((id) => vistas.has(id)).length;
            return (
              <Pressable key={c.id} onPress={() => router.push(`/coleccion/${c.id}`)} accessibilityRole="button"
                accessibilityLabel={`${c.titulo}. ${v} de ${ids.size} aves vistas`}
                style={{ backgroundColor: color.tarjeta, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }}>{c.titulo}</Text>
                    <Text style={{ fontSize: 14, color: color.textoSuave }} numberOfLines={1}>{c.detalle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={22} color={color.bosque} />
                </View>
                <Progreso vistas={v} total={ids.size} />
              </Pressable>
            );
          })}
        </>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <FlatList
        data={buscando ? buscarEspecies(q).filter((e) => !soloSur || e.zona_piloto) : []}
        keyExtractor={(e) => e.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={cabecera}
        ListEmptyComponent={buscando ? <Text style={{ fontSize: 17, color: color.textoSuave }}>No encontramos esa ave.</Text> : undefined}
        renderItem={({ item }) => <TarjetaAve especie={item} vista={vistas.has(item.id)} />}
      />
    </View>
  );
}
