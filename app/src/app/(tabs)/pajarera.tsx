// Pajarera: el lugar para compartir avistamientos con amigos, con calma y solo con "me gusta".
// Necesita servidor y cuentas, así que por ahora solo cuenta lo que viene. Nada sale del teléfono.
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { color } from '../../tema';

const PUNTOS = [
  { icono: 'people-outline', texto: 'Sigue a tus amigos y mira qué aves anotan.' },
  { icono: 'heart-outline', texto: 'Solo "me gusta": sin comentarios ni peleas.' },
  { icono: 'images-outline', texto: 'Las mejores fotos de la gente pueden llegar a las portadas.' },
  { icono: 'lock-closed-outline', texto: 'Tú decides qué compartes. Nunca la ubicación exacta de nidos ni de aves amenazadas.' },
] as const;

export default function Pajarera() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <View style={{ backgroundColor: color.osc, borderRadius: 20, padding: 18, gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: color.acentoClaro }}>PRÓXIMAMENTE</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#FFFFFF' }} accessibilityRole="header">La Pajarera</Text>
        <Text style={{ fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.85)' }}>
          Un rincón tranquilo para compartir tus avistamientos con amigos.
        </Text>
      </View>
      {PUNTOS.map((p) => (
        <View key={p.texto} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={p.icono} size={22} color={color.texto} />
          </View>
          <Text style={{ flex: 1, fontSize: 16, lineHeight: 22, color: color.texto }}>{p.texto}</Text>
        </View>
      ))}
      <Text style={{ fontSize: 14, color: color.textoSuave }}>Mientras tanto, todo lo que marcas queda solo en tu teléfono.</Text>
    </ScrollView>
  );
}
