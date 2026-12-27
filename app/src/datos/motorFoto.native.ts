// Motor del reconocedor por foto en el teléfono (Android/iOS): TensorFlow Lite, sin internet y sin servidor.
// La foto nunca sale del teléfono: se achica a 224×224, se pasa por el modelo y se descarta.
import { Asset } from 'expo-asset';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { decode as decodificarJpeg } from 'jpeg-js';
import { loadTensorflowModel, type TensorflowModel } from 'react-native-fast-tflite';
import meta from './modeloFoto.json';

let cargando: Promise<TensorflowModel> | null = null;
// En la APK el modelo queda como recurso interno ("assets_modelo_aves"), no como dirección: fast-tflite solo sabe leer
// direcciones (file://, http://). Por eso primero expo-asset lo copia a un archivo y se le pasa esa dirección.
async function abrirModelo(): Promise<TensorflowModel> {
  const asset = Asset.fromModule(require('../../assets/modelo/aves.tflite'));
  await asset.downloadAsync();
  const url = asset.localUri ?? asset.uri;
  return loadTensorflowModel({ url }, []);
}
const modelo = () => {
  cargando ??= abrirModelo().catch((e) => { cargando = null; throw e; });  // si falla, se reintenta la próxima vez
  return cargando;
};

/** Precarga el modelo (tarda un poco la primera vez). */
export function prepararMotor() {
  modelo().catch(() => {});
}

function base64ABytes(b64: string): Uint8Array {
  const tabla = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const limpio = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((limpio.length * 3) / 4));
  let j = 0;
  for (let i = 0; i < limpio.length; i += 4) {
    const a = tabla.indexOf(limpio[i]), b = tabla.indexOf(limpio[i + 1]);
    const c = tabla.indexOf(limpio[i + 2] ?? 'A'), d = tabla.indexOf(limpio[i + 3] ?? 'A');
    const n = (a << 18) | (b << 12) | ((c & 63) << 6) | (d & 63);
    if (j < out.length) out[j++] = (n >> 16) & 255;
    if (j < out.length) out[j++] = (n >> 8) & 255;
    if (j < out.length) out[j++] = n & 255;
  }
  return out;
}

/** Devuelve la probabilidad de cada ave del modelo (mismo orden que modeloFoto.json → aves). */
export async function mirarFoto(uri: string): Promise<number[]> {
  const { ancho, alto } = meta.entrada;
  // Igual que al entrenar: la foto (ya recortada por la persona) aplastada a 224×224.
  const ref = await ImageManipulator.manipulate(uri).resize({ width: ancho, height: alto }).renderAsync();
  const chica = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.95, base64: true });
  const img = decodificarJpeg(base64ABytes(chica.base64 ?? ''), { useTArray: true, formatAsRGBA: true });
  const entrada = new Float32Array(ancho * alto * 3);
  // Por si el teléfono devolvió otro tamaño, se toma el pixel más cercano.
  for (let y = 0; y < alto; y++) {
    const sy = Math.min(img.height - 1, Math.floor((y * img.height) / alto));
    for (let x = 0; x < ancho; x++) {
      const sx = Math.min(img.width - 1, Math.floor((x * img.width) / ancho));
      const o = (sy * img.width + sx) * 4, k = (y * ancho + x) * 3;
      entrada[k] = img.data[o]; entrada[k + 1] = img.data[o + 1]; entrada[k + 2] = img.data[o + 2];
    }
  }
  const m = await modelo();
  const [salida] = await m.run([entrada.buffer as ArrayBuffer]);
  return Array.from(new Float32Array(salida));
}

export const MOTOR_DISPONIBLE = true;
