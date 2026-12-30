// Botón para escuchar el canto propio de cada ave. Solo para aprender a reconocerla:
// nunca para atraer aves en terreno (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md).
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from './Texto';
import type { Credito } from '../datos/tipos';
import { color } from '../tema';
import { pasito } from '../almacen/Preferencias';
import { marcarCantoSonando } from '../almacen/Sonidos';
import { CANTOS } from '../datos/reales/cantos.generado';

// Solo suena un canto a la vez: al apretar otro, el anterior se detiene.
let sonandoAhora: AudioPlayer | null = null;

/** Lo que se espera a que baje un canto antes de avisar que no carga. */
const ESPERA_MS = 25_000;

/** Nombre corto y fijo para guardar el canto en el teléfono. */
function nombreArchivo(url: string) {
  let h = 0;
  for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) | 0;
  return `canto-${(h >>> 0).toString(36)}${/\.m4a/i.test(url) ? '.m4a' : /\.ogg/i.test(url) ? '.ogg' : '.mp3'}`;
}

/** Las aves más comunes traen su canto dentro de la app. El resto se baja la primera vez y queda guardado: después suena sin señal. */
async function fuenteCanto(url: string): Promise<string | number> {
  if (CANTOS[url]) return CANTOS[url];
  if (Platform.OS === 'web') return url;
  const dir = new Directory(Paths.document, 'cantos');
  if (!dir.exists) dir.create({ intermediates: true });
  const archivo = new File(dir, nombreArchivo(url));
  if (archivo.exists && (archivo.size ?? 0) > 1000) return archivo.uri;
  // Con mala señal no se queda cargando para siempre, y un canto a medias nunca se guarda como si estuviera completo.
  const parte = new File(dir, `${nombreArchivo(url)}.parte`);
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ESPERA_MS);
  try {
    await File.downloadFileAsync(url, parte, { idempotent: true, signal: corte.signal });
    if (archivo.exists) archivo.delete();
    await parte.move(archivo);
  } finally {
    clearTimeout(reloj);
  }
  return new File(dir, nombreArchivo(url)).uri;
}

/** Cuántos de estos cantos ya están guardados en el teléfono. */
export function cantosGuardados(urls: string[]): number {
  if (Platform.OS === 'web') return 0;
  const dentro = urls.filter((u) => CANTOS[u]).length;
  try {
    const dir = new Directory(Paths.document, 'cantos');
    if (!dir.exists) return dentro;
    return dentro + urls.filter((u) => {
      if (CANTOS[u]) return false;
      const f = new File(dir, nombreArchivo(u)); return f.exists && (f.size ?? 0) > 1000; }).length;
  } catch { return dentro; }
}

/** Baja de a uno los cantos que faltan (para el parque, con wifi en casa); después suenan sin señal en el bosque. */
export async function guardarCantos(urls: string[], alAvanzar?: (listos: number) => void): Promise<number> {
  let listos = 0;
  for (const u of urls) {
    try { await fuenteCanto(u); listos += 1; } catch { /* sin señal: se intenta la próxima vez */ }
    alAvanzar?.(listos);
  }
  return listos;
}

/** `sobreFoto`: versión clara para ir encima de una foto (aves del parque, historias). */
export function Canto({ sonido, nombre, sobreFoto }: { sonido: Credito; nombre: string; sobreFoto?: boolean }) {
  // El audio se baja solo cuando la persona aprieta el botón (cuida sus datos móviles).
  const player = useAudioPlayer(null);
  const cargado = useRef(false);
  const [bajando, setBajando] = useState(false);
  const [error, setError] = useState(false);
  const estado = useAudioPlayerStatus(player);
  const sonando = estado.playing;
  const cargando = bajando || (cargado.current && estado.isBuffering && !sonando);
  const avance = estado.duration ? Math.min(1, estado.currentTime / estado.duration) : 0;
  useEffect(() => () => { if (sonandoAhora === player) { sonandoAhora = null; marcarCantoSonando(false); } }, [player]);
  // Mientras suena un canto real, los silbidos de la interfaz se callan.
  useEffect(() => { if (sonando) marcarCantoSonando(true); else if (sonandoAhora === player) marcarCantoSonando(false); }, [sonando, player]);
  // Si el botón pasa a otra ave (juegos, pager de aves), se olvida el canto anterior y se detiene.
  useEffect(() => {
    if (!cargado.current) return;
    cargado.current = false;
    try { player.pause(); } catch { /* ya no existe */ }
    setError(false);
  }, [sonido.archivo, player]);

  const tocar = async () => {
    pasito('canto');
    if (sonando) return player.pause();
    if (sonandoAhora && sonandoAhora !== player) try { sonandoAhora.pause(); } catch { /* ya no existe */ }
    sonandoAhora = player;
    setError(false);
    if (!cargado.current) {
      setBajando(true);
      try {
        const fuente = await fuenteCanto(sonido.archivo);
        player.replace(typeof fuente === 'number' ? fuente : { uri: fuente });
        cargado.current = true;
      } catch {
        setError(true);
        return;
      } finally {
        setBajando(false);
      }
    }
    if (estado.didJustFinish || (estado.duration && estado.currentTime >= estado.duration)) player.seekTo(0);
    player.play();
  };
  const textoEstado = sonando ? 'Escuchando…' : cargando ? 'Cargando…' : error ? 'No cargó: necesita internet' : sobreFoto ? 'Canto' : 'Cómo suena';

  return (
    <Pressable
      onPress={tocar}
      accessibilityRole="button"
      accessibilityLabel={sonando ? `Detener el canto de ${nombre}` : `Escuchar el canto de ${nombre}`}
      style={sobreFoto
        ? { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1.5, borderColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12 }
        : { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 }}
    >
      {sobreFoto ? (
        <Ionicons name={sonando ? 'pause' : 'musical-notes'} size={20} color="#FFFFFF" />
      ) : (
        <View style={{ backgroundColor: color.activo, borderRadius: 999, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={sonando ? 'pause' : 'play'} size={20} color={color.activoTexto} />
        </View>
      )}
      <View style={{ flexShrink: 1, flexGrow: sobreFoto ? 0 : 1, gap: 5 }}>
        <Text style={{ color: sobreFoto ? '#FFFFFF' : error ? color.tierra : color.texto, fontSize: error ? 14 : 16, fontWeight: '700' }}>{textoEstado}</Text>
        {!sobreFoto && (cargado.current || sonando) && !error && (
          <View style={{ height: 4, borderRadius: 2, backgroundColor: color.borde, overflow: 'hidden' }}>
            <View style={{ height: 4, width: `${Math.round(avance * 100)}%`, backgroundColor: color.activo }} />
          </View>
        )}
      </View>
    </Pressable>
  );
}
