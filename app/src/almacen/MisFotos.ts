// Fotos propias en las láminas del álbum. Se copian a la carpeta de la app y quedan SOLO en el teléfono.
// Funcionan sin internet. Nunca se suben ni se comparten solas.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const CLAVE = 'avistar.misfotos.v1';
let fotos: Record<string, string> = {};
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { fotos = JSON.parse(t); avisar(); } }).catch(() => {});

function guardar(nuevas: Record<string, string>) {
  fotos = nuevas;
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify(fotos)).catch(() => {});
}

export function useMisFotos() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => fotos, () => fotos);
}

/** Abre la cámara o la galería, copia la foto a la app y la deja como lámina del ave. Devuelve false si no eligió. */
export async function ponerMiFoto(especieId: string, desde: 'camara' | 'galeria'): Promise<boolean> {
  const permiso = desde === 'camara' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) return false;
  const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, exif: false };
  const r = desde === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
  if (r.canceled || !r.assets?.[0]) return false;
  ponerMiFotoDesdeUri(especieId, r.assets[0].uri);
  return true;
}

/** Elige una foto de la galería SIN ave todavía (para "Subir foto"): devuelve su dirección o null. */
export async function elegirFotoSuelta(): Promise<string | null> {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) return null;
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, exif: false });
  return r.canceled || !r.assets?.[0] ? null : r.assets[0].uri;
}

/** Copia una foto ya elegida a la carpeta de la app y la deja como lámina del ave. */
export function ponerMiFotoDesdeUri(especieId: string, origen: string) {
  let uri = origen;
  if (Platform.OS !== 'web') {
    const dir = new Directory(Paths.document, 'mis-fotos');
    if (!dir.exists) dir.create({ intermediates: true });
    const destino = new File(dir, `${especieId}-${Date.now()}.jpg`);
    new File(uri).copy(destino);
    uri = destino.uri;
    const vieja = fotos[especieId];
    if (vieja) try { new File(vieja).delete(); } catch { /* ya no estaba */ }
  }
  guardar({ ...fotos, [especieId]: uri });
}

export function quitarMiFoto(especieId: string) {
  const vieja = fotos[especieId];
  if (vieja && Platform.OS !== 'web') try { new File(vieja).delete(); } catch { /* ya no estaba */ }
  const { [especieId]: _, ...resto } = fotos;
  guardar(resto);
}
