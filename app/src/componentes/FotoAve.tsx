// Foto del ave. Siempre se ve la foto (para aprender cómo es); si aún no la has visto,
// la foto queda más clara y sin sello. Si todavía no hay foto con licencia, un espacio con su nombre.
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { FotoSinCorte } from './FotoSinCorte';
import { Text } from './Texto';
import { fuenteFoto, proporcionFoto } from '../datos';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';
import { t as tr } from '../i18n';

export function FotoAve({ especie, vista, alto = 96, redondeo = 12, atenuar = true }: { especie: Especie; vista: boolean; alto?: number; redondeo?: number; atenuar?: boolean }) {
  const foto = fuenteFoto(especie);
  return (
    <View
      accessible
      accessibilityLabel={tr(`${especie.nombre_comun}${foto ? '' : ', foto en camino'}${vista ? ', ya la viste' : ''}`)}
      style={{ height: alto, borderRadius: redondeo, overflow: 'hidden', backgroundColor: vista ? color.bosqueClaro : '#ECE8E0' }}
    >
      {foto ? (
        <FotoSinCorte source={foto} proporcion={proporcionFoto(especie.id)} opacidad={vista || !atenuar ? 1 : 0.7} style={{ flex: 1 }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <Ionicons name="leaf" size={Math.min(alto * 0.35, 64)} color={vista ? color.bosque : color.silueta} />
          {alto >= 80 && <Text style={{ fontSize: 12, color: color.textoSuave }}>foto en camino</Text>}
        </View>
      )}
      {vista && (
        <View style={{ position: 'absolute', top: 6, right: 6, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc, borderRadius: 999, padding: 3 }}>
          <Ionicons name="checkmark" size={Math.max(14, alto * 0.12)} color={color.acentoTexto} />
        </View>
      )}
    </View>
  );
}
