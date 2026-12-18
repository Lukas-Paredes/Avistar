// Sonidos de pajarito de la interfaz. Se usan con mesura: solo en momentos que valen la pena
// (¡Pah! al pegar un ave, acierto/error en los juegos, cobrar una misión, subir de nivel).
// Los silbidos los sintetizamos nosotros (herramientas/sintetizar_sonidos.py), CC0.
// Se pueden apagar en Configuración → "Sonidos de pajarito". Nunca suenan encima de un canto real.
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const ARCHIVOS = {
  pah: require('../../assets/sonidos/pah.wav'),
  acierto: require('../../assets/sonidos/acierto.wav'),
  fallo: require('../../assets/sonidos/fallo.wav'),
  cobrar: require('../../assets/sonidos/cobrar.wav'),
  nivel: require('../../assets/sonidos/nivel.wav'),
  toque: require('../../assets/sonidos/toque.wav'),
  saludo: require('../../assets/sonidos/saludo.wav'),
  // Canto real del chucao para la entrada: XC884167, Alex Toledo, CC BY-SA 4.0 (recorte de 3,6 s; ver docs/LICENCIAS.md).
  chucao: require('../../assets/sonidos/chucao.mp3'),
} as const;
export type Sonido = keyof typeof ARCHIVOS;

let encendidos = true;
/** Lo llama ProveedorAjustes cada vez que cambia la configuración. */
export function sonidosEncendidos(v: boolean) { encendidos = v; }

// Volumen bajo a propósito: es un adorno, no una alarma.
const VOLUMEN: Record<Sonido, number> = { pah: 0.4, acierto: 0.4, fallo: 0.3, cobrar: 0.45, nivel: 0.55, toque: 0.3, saludo: 0.35, chucao: 0.6 };
const reproductores: Partial<Record<Sonido, AudioPlayer>> = {};
let cantoSonando = false;
/** Canto.tsx avisa cuando suena un canto real: ahí la interfaz se calla. */
export function marcarCantoSonando(v: boolean) { cantoSonando = v; }

/** Deja un sonido listo en memoria para que suene al tiro cuando se pida (la entrada lo usa con el canto del chucao). */
export function precargar(s: Sonido) {
  try {
    if (!reproductores[s]) {
      const p = createAudioPlayer(ARCHIVOS[s]);
      p.volume = VOLUMEN[s];
      reproductores[s] = p;
    }
  } catch { /* sin audio */ }
}

export function sonar(s: Sonido) {
  if (!encendidos || cantoSonando) return;
  try {
    let p = reproductores[s];
    if (!p) {
      p = createAudioPlayer(ARCHIVOS[s]);
      p.volume = VOLUMEN[s];
      reproductores[s] = p;
    }
    p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* sin audio: la app sigue igual */ }
}
