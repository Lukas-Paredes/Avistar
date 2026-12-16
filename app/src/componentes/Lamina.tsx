// Lámina del álbum: foto, número y nombre ("Por avistar" si aún no la ves).
// Al tocarla se abre directo la ficha del ave (con su canto). Si pusiste tu foto, se ve la tuya.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useMisFotos } from '../almacen/MisFotos';
import { especies } from '../datos';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';
import { FotoAve } from './FotoAve';
import { Text } from './Texto';

const numero = new Map(especies.map((e, i) => [e.id, i + 1]));

export function Lamina({ especie: e, alto: ALTO = 220 }: { especie: Especie; alto?: number }) {
  const { vistas, avistamientos } = useEstado();
  const miFoto = useMisFotos()[e.id];
  const vista = vistas.has(e.id);
  // Solo escuchada (nunca vista): la lámina lleva una oreja.
  const soloOida = vista && avistamientos.filter((a) => a.especie === e.id).every((a) => a.como === 'oi');
  const n = String(numero.get(e.id) ?? 0).padStart(3, '0');
  return (
    <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityHint="Abre la ficha del ave"
      accessibilityLabel={`N° ${n}. ${vista ? `${e.nombre_comun}${soloOida ? ', escuchada' : ''}` : `${e.nombre_comun}, por avistar`}`}
      style={({ pressed }) => ({ height: ALTO, borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta,
        borderWidth: 1, borderColor: color.borde, opacity: pressed ? 0.85 : 1 })}>
      {miFoto ? <Image source={{ uri: miFoto }} style={{ height: ALTO - 58, width: '100%' }} contentFit="cover" accessibilityLabel={`Tu foto de ${e.nombre_comun}`} />
        : <FotoAve especie={e} vista={vista} alto={ALTO - 58} redondeo={0} />}
      {miFoto && (
        <View style={{ position: 'absolute', top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: color.acento }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: color.acentoTexto }}>Tu foto</Text>
        </View>
      )}
      {soloOida && (
        <View style={{ position: 'absolute', top: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: color.tarjeta }}>
          <Ionicons name="ear-outline" size={14} color={color.texto} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: color.texto }}>Escuchada</Text>
        </View>
      )}
      {!vista && (
        <View style={{ position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.55)' }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>Por avistar</Text>
        </View>
      )}
      <View style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: color.textoSuave }}>N° {n}</Text>
        <Text style={{ fontSize: 15, fontWeight: '700', color: vista ? color.texto : color.textoSuave }} numberOfLines={1}>{e.nombre_comun}</Text>
      </View>
    </Pressable>
  );
}
