// expo-image en Android reusa las vistas de las listas: sin una clave por foto, una tarjeta podía mostrar
// por un momento (o quedarse con) la foto de otra (Lucas, 17 dic: Alerce Andino con las palmas de La Campana).
export function claveFoto(fuente: unknown): string | undefined {
  if (typeof fuente === 'number') return `r${fuente}`;
  if (fuente && typeof fuente === 'object' && 'uri' in fuente) return String((fuente as { uri: unknown }).uri);
  return undefined;
}
