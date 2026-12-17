// Fotos "Sin nombre": una foto rápida en terreno que todavía no sabes qué ave es.
// Queda SOLO en el teléfono (carpeta de la app), con el parque y la fecha (nunca coordenadas),
// para identificarla en casa con calma desde Mi álbum. Al elegir el ave, la foto pasa a su lámina.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export interface FotoSinNombre { id: string; uri: string; fecha: string; lugar: string | null }

const CLAVE = 'avistar.sinnombre.v1';
let lista: FotoSinNombre[] = [];
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { lista = JSON.parse(t); avisar(); } }).catch(() => {});

function guardar(nueva: FotoSinNombre[]) {
  lista = nueva;
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify(lista)).catch(() => {});
}

export function useSinNombre() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => lista, () => lista);
}
export const sinNombreDe = (id: string) => lista.find((x) => x.id === id);

/** Saca una foto (o la elige de la galería) sin decir todavía qué ave es. Devuelve su dirección o null. */
export async function sacarFotoRapida(desde: 'camara' | 'galeria'): Promise<string | null> {
  const permiso = desde === 'camara' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) return null;
  const op: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, exif: false };
  const r = desde === 'camara' ? await ImagePicker.launchCameraAsync(op) : await ImagePicker.launchImageLibraryAsync(op);
  return r.canceled || !r.assets?.[0] ? null : r.assets[0].uri;
}

/** Guarda la foto en "Sin nombre" (copiada a la carpeta de la app). */
export function guardarSinNombre(origen: string, lugar: string | null) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let uri = origen;
  if (Platform.OS !== 'web') {
    const dir = new Directory(Paths.document, 'sin-nombre');
    if (!dir.exists) dir.create({ intermediates: true });
    const destino = new File(dir, `${id}.jpg`);
    new File(origen).copy(destino);
    uri = destino.uri;
  }
  guardar([{ id, uri, fecha: new Date().toISOString(), lugar }, ...lista].slice(0, 60));
  return id;
}

/** Saca la foto de "Sin nombre". Si `borrarArchivo`, también borra el archivo (cuando la olvidas). */
export function quitarSinNombre(id: string, borrarArchivo = false) {
  const f = lista.find((x) => x.id === id);
  if (f && borrarArchivo && Platform.OS !== 'web') try { new File(f.uri).delete(); } catch { /* ya no estaba */ }
  guardar(lista.filter((x) => x.id !== id));
}
