// Reconocer aves por su canto, dentro del teléfono y sin internet (docs/ESCUCHAR.md).
// Junta el audio del micrófono en tramos de 3 segundos (uno cada segundo y medio, montados por la mitad), se los pasa al motor (módulo nativo
// modules/reconocer-canto) y se queda con el mejor puntaje de cada ave. El audio no se guarda.
import { requireOptionalNativeModule } from 'expo';
import motor from './reales/motor_canto.json';
import { especie } from './index';
import type { Especie } from './tipos';

interface Nativo { preparar(): Promise<boolean>; reconocer(audio: Uint8Array): Promise<number[]>; leerAudio(uri: string, maximoSegundos: number): Promise<Uint8Array>; nombreAudio(uri: string): Promise<string | null>; soltar(): Promise<void> }
const nativo = requireOptionalNativeModule<Nativo>('ReconocerCanto');

/** Por ahora solo Android. */
export const PUEDE_ESCUCHAR = !!nativo;
export const preparar = () => nativo?.preparar() ?? Promise.resolve(false);
export const soltar = () => nativo?.soltar().catch(() => {});

export const HZ = motor.hz;

export const nombreAudio = (uri: string) => nativo?.nombreAudio(uri).catch(() => null) ?? Promise.resolve(null);

/** Un audio guardado en el teléfono (descargado o de la grabadora) → muestras a 32 kHz. Vacío si no tiene sonido. */
export async function leerAudio(uri: string, maximoSegundos: number): Promise<Float32Array> {
  if (!nativo) return new Float32Array(0);
  const b = await nativo.leerAudio(uri, maximoSegundos);
  return new Float32Array(b.byteOffset % 4 ? b.slice().buffer : b.buffer, b.byteOffset % 4 ? 0 : b.byteOffset, b.byteLength >> 2);
}
const LARGO = motor.hz * motor.segundos;
const MITAD = LARGO / 2;
/** Si el teléfono es lento y se juntan más tramos que estos, se salta los intermedios para no quedar atrasado. */
const MAXIMO_EN_COLA = 2;
const CLASES = motor.clases as { tipo: string; id: string }[];

/** Desde aquí se dice qué ave es, si además se oyó en dos tramos (medido en docs/ESCUCHAR.md). */
const SEGURO = 0.7;
const REPETIDO = 0.3;
/** Entre este puntaje y el de arriba hay duda: no se nombra el ave, solo se ofrece ver las más parecidas. */
const MINIMO = 0.1;
/** Si ya hay aves claras, desde aquí se avisa que parece haber otra más. */
const OTRA_MAS = 0.3;
/** Bajo este volumen es silencio digital: no vale la pena preguntarle al motor. */
const SILENCIO = 0.001;

/** `tramo`: en qué momento la app se atrevió a nombrarla (0 si es una duda). */
export interface Oida { especie: Especie; puntaje: number; tramo: number }
export interface Resultado {
  /** Todas las que la app se atreve a nombrar, la más clara primero. */
  aves: Oida[];
  /** Las que se parecen a algo que suena, pero no tan claro como para nombrarlas. */
  dudas: Oida[];
  otro: 'rana' | 'persona' | 'ruido' | 'animal' | null;
}
export const NADA: Resultado = { aves: [], dudas: [], otro: null };

/**
 * `desde`: el tramo en que cada clase quedó clara (0 si todavía no).
 * `enElSur`: solo aves habituales u ocasionales de la zona piloto; las rarezas confunden más de lo que ayudan.
 */
function resumir(puntajes: number[], desde: number[], enElSur: boolean): Resultado {
  const aves: Oida[] = [];
  const dudas: Oida[] = [];
  let otro: { tipo: string; p: number } = { tipo: '', p: 0 };
  CLASES.forEach((c, i) => {
    const p = puntajes[i] ?? 0;
    if (c.tipo !== 'ave') { if (p > otro.p) otro = { tipo: c.tipo, p }; return; }
    if (p < MINIMO) return;
    const e = especie(c.id);
    if (!e || (enElSur && e.zona_piloto !== 'habitual' && e.zona_piloto !== 'ocasional')) return;
    (desde[i] ? aves : dudas).push({ especie: e, puntaje: p, tramo: desde[i] });
  });
  const porPuntaje = (a: Oida, b: Oida) => b.puntaje - a.puntaje;
  aves.sort(porPuntaje); dudas.sort(porPuntaje);
  const gana = otro.p >= 0.5 && otro.p > Math.max(aves[0]?.puntaje ?? 0, dudas[0]?.puntaje ?? 0);
  return {
    aves,
    dudas: dudas.filter((d) => !aves.length || d.puntaje >= OTRA_MAS).slice(0, 3),
    otro: !gana ? null : otro.tipo === 'rana' || otro.tipo === 'persona' || otro.tipo === 'ruido' ? otro.tipo : 'animal',
  };
}

/** Una escucha de principio a fin: se le van dando pedazos de audio y avisa cuando hay algo nuevo. */
export class Escucha {
  private tramo = new Float32Array(LARGO);
  private lleno = 0;
  private cerrados = 0;
  private enCola = 0;
  private pico = 0;
  private mejores: number[] = CLASES.map(() => 0);
  private veces: number[] = CLASES.map(() => 0);
  private desde: number[] = CLASES.map(() => 0);
  private oidos = 0;
  private cola: Promise<void> = Promise.resolve();
  private viva = true;
  /** Lo que se ha oído, solo en memoria: se pierde al salir de la pantalla. */
  readonly oido: Float32Array[] = [];

  /** `enVivo`: viene del micrófono y tiene que ir al día; un audio guardado se oye completo aunque demore. */
  constructor(private enElSur: boolean, private enVivo: boolean, private alCambiar: (r: Resultado) => void, private alFallar: (e: unknown) => void) {}

  agregar(pedazo: Float32Array, hz: number) {
    if (!this.viva) return;
    const x = hz === HZ ? pedazo : aHz(pedazo, hz);
    this.oido.push(x);
    for (let i = 0; i < x.length;) {
      const n = Math.min(x.length - i, LARGO - this.lleno);
      this.tramo.set(x.subarray(i, i + n), this.lleno);
      this.lleno += n; i += n;
      if (this.lleno === LARGO) this.cerrarTramo();
    }
  }

  /** Aprovecha lo último que quedó (si trae algo que no se había oído) y espera al motor. */
  async terminar() {
    if (this.lleno > MITAD) { this.tramo.fill(0, this.lleno); this.cerrarTramo(); }
    await this.cola;
  }

  cancelar() { this.viva = false; }

  private cerrarTramo() {
    const y = this.tramo;
    this.tramo = new Float32Array(LARGO);
    this.tramo.set(y.subarray(MITAD));
    this.lleno = MITAD;
    const intermedio = this.cerrados++ % 2 === 1;
    for (let i = 0; i < y.length; i++) { const a = Math.abs(y[i]); if (a > this.pico) this.pico = a; }
    if (this.pico < SILENCIO) return;
    if (this.enVivo && intermedio && this.enCola >= MAXIMO_EN_COLA) return;
    const k = 0.9 / this.pico;
    for (let i = 0; i < y.length; i++) y[i] *= k;
    this.enCola++;
    this.cola = this.cola.then(async () => {
      if (!this.viva || !nativo) return;
      const p = await nativo.reconocer(new Uint8Array(y.buffer));
      if (!this.viva) return;
      this.mejores = this.mejores.map((m, i) => Math.max(m, p[i] ?? 0));
      this.veces = this.veces.map((v, i) => v + ((p[i] ?? 0) >= REPETIDO ? 1 : 0));
      this.oidos++;
      // Un audio guardado muy corto trae un solo tramo: ahí no se puede pedir que se repita.
      const minimo = this.enVivo ? 2 : Math.min(2, this.oidos);
      this.desde = this.desde.map((d, i) => d || (this.mejores[i] >= SEGURO && this.veces[i] >= minimo ? this.oidos : 0));
      this.alCambiar(resumir(this.mejores, this.desde, this.enElSur));
    }).catch((e) => { if (this.viva) this.alFallar(e); }).finally(() => { this.enCola--; });
  }
}

/** Cambia la velocidad de muestreo (hay micrófonos que solo entregan 44,1 o 48 kHz). */
function aHz(x: Float32Array, hz: number) {
  const paso = hz / HZ;
  const y = new Float32Array(Math.floor(x.length / paso));
  for (let i = 0; i < y.length; i++) {
    const p = i * paso; const j = Math.floor(p); const f = p - j;
    y[i] = x[j] * (1 - f) + (x[j + 1] ?? x[j]) * f;
  }
  return y;
}

/** Muestras entre -1 y 1 a 32 kHz → WAV mono de 16 bits, para compartir lo que se escuchó. */
export function hacerWav(pedazos: Float32Array[]): Uint8Array {
  const n = pedazos.reduce((a, p) => a + p.length, 0);
  const b = new Uint8Array(44 + n * 2);
  const v = new DataView(b.buffer);
  const texto = (i: number, x: string) => { for (let k = 0; k < x.length; k++) v.setUint8(i + k, x.charCodeAt(k)); };
  texto(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); texto(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  texto(36, 'data'); v.setUint32(40, n * 2, true);
  let i = 44;
  for (const p of pedazos) for (let k = 0; k < p.length; k++, i += 2) v.setInt16(i, Math.max(-1, Math.min(1, p[k])) * 32767, true);
  return b;
}

/** WAV mono de 16 bits (el canto de ejemplo) → muestras entre -1 y 1. */
export function leerWav(b: Uint8Array): Float32Array {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = 12;
  while (i + 8 <= b.length && v.getUint32(i, false) !== 0x64617461 /* "data" */) i += 8 + v.getUint32(i + 4, true);
  const inicio = i + 8;
  const n = Math.max(0, Math.min(v.getUint32(i + 4, true), b.length - inicio)) >> 1;
  const y = new Float32Array(n);
  for (let k = 0; k < n; k++) y[k] = v.getInt16(inicio + k * 2, true) / 32768;
  return y;
}
