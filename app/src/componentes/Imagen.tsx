// La imagen de toda la app. Usar siempre esta y nunca la de expo-image directo.
// Android guarda en disco las fotos que vienen dentro de la app con un número que cambia en cada versión: al actualizar,
// el número de un parque podía apuntar a la foto guardada de otro (Alerce Andino salía con las palmas de La Campana).
// Las fotos de adentro no se guardan en disco (ya están en el teléfono); las de internet, sí.
import { Image, type ImageProps } from 'expo-image';
import { claveFoto } from './claveFoto';

export function Imagen({ source, cachePolicy, recyclingKey, ...resto }: ImageProps) {
  const deAdentro = typeof source === 'number';
  return <Image source={source} recyclingKey={recyclingKey ?? claveFoto(source)} cachePolicy={deAdentro ? 'memory' : cachePolicy} {...resto} />;
}
