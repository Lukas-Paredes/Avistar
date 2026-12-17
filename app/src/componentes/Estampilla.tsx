// Estampilla de regalo (minijuegos): papel con borde punteado, foto y nombre. No es una lámina avistada.
import { View } from 'react-native';
import { FotoAve } from './FotoAve';
import { Text } from './Texto';
import type { Especie } from '../datos/tipos';
import { t as tr } from '../i18n';

/** Estampilla de papel: borde dentado (puntitos), foto y nombre. */
export function Estampilla({ especie, ancho = 96 }: { especie: Especie; ancho?: number }) {
  return (
    <View accessibilityLabel={tr(`Estampilla de ${especie.nombre_comun}`)}
      style={{ width: ancho, padding: 5, backgroundColor: '#FFFDF6', borderWidth: 2, borderStyle: 'dashed', borderColor: '#B9A98A', borderRadius: 4 }}>
      <FotoAve especie={especie} vista={false} alto={ancho * 0.95} redondeo={2} atenuar={false} />
      <Text style={{ fontSize: ancho > 110 ? 14 : 11, fontWeight: '800', color: '#3A3326', textAlign: 'center', marginTop: 4 }} numberOfLines={1}>{especie.nombre_comun}</Text>
    </View>
  );
}

