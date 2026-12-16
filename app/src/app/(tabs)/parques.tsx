// Parques por región: primero el sur (zona piloto), después el resto de Chile de norte a sur.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { Progreso } from '../../componentes/Tarjetas';
import { especiesDeRegion, lugaresDeRegion, nombreCorto, PILOTO, REGIONES, slug } from '../../datos/explorar';
import { color } from '../../tema';

function FilaRegion({ region }: { region: string }) {
  const { vistas } = useEstado();
  const ids = especiesDeRegion(region);
  const n = lugaresDeRegion(region).length;
  const v = [...ids].filter((id) => vistas.has(id)).length;
  return (
    <Pressable onPress={() => router.push(`/region/${slug(region)}`)} accessibilityRole="button"
      accessibilityLabel={`${nombreCorto(region)}, ${n} lugares, ${v} de ${ids.size} aves vistas`}
      style={{ backgroundColor: color.tarjeta, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }}>{nombreCorto(region)}</Text>
          <Text style={{ fontSize: 14, color: color.textoSuave }}>{n} {n === 1 ? 'lugar' : 'parques y reservas'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={color.bosque} />
      </View>
      {ids.size > 0 && <Progreso vistas={v} total={ids.size} />}
    </Pressable>
  );
}

export default function Parques() {
  const resto = REGIONES.filter((r) => !PILOTO.includes(r) && lugaresDeRegion(r).length > 0);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: color.tierra, letterSpacing: 1 }}>EL SUR</Text>
      {PILOTO.map((r) => <FilaRegion key={r} region={r} />)}
      <Text style={{ fontSize: 15, fontWeight: '700', color: color.tierra, letterSpacing: 1, marginTop: 16 }}>RESTO DE CHILE</Text>
      {resto.map((r) => <FilaRegion key={r} region={r} />)}
    </ScrollView>
  );
}
