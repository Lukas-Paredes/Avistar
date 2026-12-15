import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';

/** Espacio para la foto del ave. Si no la ha visto, se muestra en silueta. */
export function FotoAve({ especie, vista, alto = 96 }: { especie: Especie; vista: boolean; alto?: number }) {
  // Las fotos reales (Tarea 5) llegarán en especie.foto; por ahora, espacio reservado.
  return (
    <View
      accessible
      accessibilityLabel={vista ? `Foto de ${especie.nombre_comun} (pendiente)` : `${especie.nombre_comun}, aún no la ves: silueta`}
      style={{
        height: alto,
        borderRadius: 12,
        backgroundColor: vista ? color.bosqueClaro : '#ECE8E0',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name="leaf" size={alto * 0.45} color={vista ? color.bosque : color.silueta} />
      {vista && <Text style={{ fontSize: 12, color: color.textoSuave }}>foto pendiente</Text>}
    </View>
  );
}
