// Mi álbum: un buscador arriba y tus aves agrupadas como quieras (colección, tipo de ave, región o vistas / por ver).
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { Pluma } from '../../componentes/Marca';
import { Progreso, TarjetaAve } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { buscarEspecies, especies, especiesDelSur } from '../../datos';
import { COLECCIONES, especiesDeRegion, lugaresDeRegion, nombreCorto, PILOTO, REGIONES, slug, TIPOS } from '../../datos/explorar';
import type { Especie } from '../../datos/tipos';
import { color, letra, temaActual } from '../../tema';

type Modo = 'colecciones' | 'tipo' | 'region' | 'vistas';
const MODOS: { id: Modo; texto: string }[] = [
  { id: 'colecciones', texto: 'Colecciones' }, { id: 'tipo', texto: 'Tipo de ave' }, { id: 'region', texto: 'Región' }, { id: 'vistas', texto: 'Vistas y por ver' },
];

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }}
      style={{ paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: activo ? color.activo : color.borde,
        backgroundColor: activo ? color.activo : color.tarjeta }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: activo ? color.activoTexto : color.texto }}>{texto}</Text>
    </Pressable>
  );
}

function Grupo({ titulo, detalle, vistas, total, onPress, sur }: { titulo: string; detalle: string; vistas: number; total: number; onPress: () => void; sur?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${titulo}. ${vistas} de ${total} aves vistas`}
      style={{ backgroundColor: color.tarjeta, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>{titulo}</Text>
          <Text style={{ fontSize: 14, color: color.textoSuave }} numberOfLines={1}>{detalle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={color.bosque} />
      </View>
      <Progreso vistas={vistas} total={total} deQue={sur ? 'aves del sur' : 'aves'} />
    </Pressable>
  );
}

export default function Album() {
  const { vistas } = useEstado();
  const { distancias } = useUbicacion();
  const [q, setQ] = useState('');
  const [modo, setModo] = useState<Modo>('colecciones');
  const [verVistas, setVerVistas] = useState(true);
  // Parte en el sur (La Araucanía, Los Ríos y Los Lagos); "Todo Chile" muestra las 450.
  const [soloSur, setSoloSur] = useState(true);
  const base = soloSur ? especiesDelSur() : especies;
  const enBase = new Set(base.map((e) => e.id));
  const vistasBase = base.filter((e) => vistas.has(e.id)).length;
  const buscando = q.trim().length >= 2;
  const resultados = buscando ? buscarEspecies(q) : [];
  const resultadosBase = resultados.filter((e) => enBase.has(e.id));
  const fuera = resultados.length - resultadosBase.length;

  const contar = (ids: Set<string>) => {
    let n = 0, v = 0;
    ids.forEach((id) => { if (enBase.has(id)) { n++; if (vistas.has(id)) v++; } });
    return { n, v };
  };
  const abrir = (id: string) => router.push(`/coleccion/${id}${soloSur ? '?sur=1' : ''}`);

  let datos: Especie[] = [];
  if (buscando) datos = resultadosBase;
  else if (modo === 'vistas') datos = base.filter((e) => vistas.has(e.id) === verVistas);

  const grupos = () => {
    if (modo === 'colecciones' || modo === 'tipo') {
      const lista = modo === 'colecciones' ? COLECCIONES.filter((c) => !(soloSur && c.id === 'sur')) : TIPOS;
      return lista.map((c) => {
        const { n, v } = contar(c.ids());
        return n ? <Grupo key={c.id} titulo={c.titulo} detalle={c.detalle} vistas={v} total={n} sur={soloSur} onPress={() => abrir(c.id)} /> : null;
      });
    }
    if (modo === 'region') {
      const kmR = (r: string) => (distancias ? Math.min(...lugaresDeRegion(r).map((l) => distancias.get(l.properties.id) ?? Infinity)) : 0);
      return (soloSur ? PILOTO : REGIONES).filter((r) => lugaresDeRegion(r).length > 0).sort((a, b) => kmR(a) - kmR(b)).map((r) => {
        const { n, v } = contar(especiesDeRegion(r));
        const l = lugaresDeRegion(r).length;
        return <Grupo key={r} titulo={nombreCorto(r)} detalle={`${l} ${l === 1 ? 'lugar' : 'lugares'}`} vistas={v} total={n} onPress={() => router.push(`/region/${slug(r)}`)} />;
      });
    }
    const nVistas = vistasBase;
    return (
      <View key="vistas" style={{ flexDirection: 'row', gap: 8 }}>
        <Chip texto={`Ya vistas (${nVistas})`} activo={verVistas} onPress={() => setVerVistas(true)} />
        <Chip texto={`Por ver (${base.length - nVistas})`} activo={!verVistas} onPress={() => setVerVistas(false)} />
      </View>
    );
  };

  const cabecera = (
    <View style={{ gap: 12, marginBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.tarjeta, borderRadius: 16, paddingHorizontal: 14,
        borderWidth: 1.5, borderColor: color.riel }}>
        <Ionicons name="search" size={22} color={color.bosque} />
        <TextInput value={q} onChangeText={setQ} placeholder="Busca un ave: chucao, cóndor, picaflor…" placeholderTextColor={color.textoSuave}
          accessibilityLabel="Buscar ave por nombre" returnKeyType="search" autoCorrect={false}
          style={{ flex: 1, fontSize: letra.normal, paddingVertical: 13, color: color.texto }} />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Borrar búsqueda" style={{ padding: 6 }}>
            <Ionicons name="close-circle" size={22} color={color.textoSuave} />
          </Pressable>
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip texto="Del sur" activo={soloSur} onPress={() => setSoloSur(true)} />
        <Chip texto="Todo Chile" activo={!soloSur} onPress={() => setSoloSur(false)} />
      </View>

      {buscando ? (
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 15, color: color.textoSuave }}>
            {resultadosBase.length} {resultadosBase.length === 1 ? 'ave' : 'aves'} {soloSur ? 'del sur ' : ''}con «{q.trim()}»
          </Text>
          {soloSur && fuera > 0 && (
            <Pressable onPress={() => setSoloSur(false)} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: color.bosque }}>Ver {fuera} más en Todo Chile</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <>
          {q.trim().length === 1 && <Text style={{ fontSize: 14, color: color.textoSuave }}>Escribe una letra más…</Text>}
          <Pressable onPress={() => router.push('/colores')} accessibilityRole="button" accessibilityLabel={`Tu plumaje: ${temaActual.nombre}. Cambiar`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.osc, borderRadius: 20, padding: 14 }}>
            <Pluma alto={36} raquis={color.osc} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, color: color.acentoClaro, fontWeight: '700' }}>TU PLUMAJE</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{temaActual.nombre}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>Cambiar</Text>
          </Pressable>
          <Progreso vistas={vistasBase} total={base.length} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto, marginTop: 4 }}>Ordenar por</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {MODOS.map((m) => <Chip key={m.id} texto={m.texto} activo={modo === m.id} onPress={() => setModo(m.id)} />)}
          </View>
          {grupos()}
          {modo === 'vistas' && datos.length === 0 && (
            <Text style={{ fontSize: 16, color: color.textoSuave }}>
              {verVistas ? 'Todavía no anotas aves aquí. Abre un ave y toca "Anotar avistamiento".' : '¡Ya las viste todas!'}
            </Text>
          )}
        </>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <FlatList
        data={datos}
        keyExtractor={(e) => e.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={cabecera}
        ListEmptyComponent={buscando ? <Text style={{ fontSize: 17, color: color.textoSuave }}>No encontramos esa ave. Prueba con otro nombre.</Text> : undefined}
        renderItem={({ item }) => <View style={{ flex: 1, maxWidth: '50%' }}><TarjetaAve especie={item} vista={vistas.has(item.id)} /></View>}
      />
    </View>
  );
}
