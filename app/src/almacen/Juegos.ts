// Puntos, nivel, juego del día, misiones cumplidas y estampillas de regalo. Solo en el teléfono.
// Sin rachas: el juego del día vence a medianoche y no se acumula; se puede repetir otro día sin presión.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const CLAVE = 'avistar.juegos.v1';

export type EstadoJuegos = {
  puntos: number;
  /** día (yyyy-mm-dd) → juego jugado y si acertó */
  dias: Record<string, { juego: string; buenas: number; total: number }>;
  /** ids de especies regaladas como estampilla (no cuentan como avistadas) */
  estampillas: string[];
  /** misiones ya premiadas */
  misiones: string[];
};

let estado: EstadoJuegos = { puntos: 0, dias: {}, estampillas: [], misiones: [] };
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { estado = { ...estado, ...JSON.parse(t) }; avisar(); } }).catch(() => {});

function guardar(nuevo: EstadoJuegos) {
  estado = nuevo;
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify(estado)).catch(() => {});
}

export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Termina un juego. El del día da 30 puntos (+5 por acierto) y una estampilla; repetir da 5. */
export function terminarJuego(juego: string, buenas: number, total: number, delDia: boolean, regalo?: string) {
  const ya = !!estado.dias[hoy()];
  const delDiaReal = delDia && !ya;
  const puntos = delDiaReal ? 30 + buenas * 5 : 5;
  const estampillas = delDiaReal && regalo && !estado.estampillas.includes(regalo) ? [...estado.estampillas, regalo] : estado.estampillas;
  guardar({
    ...estado,
    puntos: estado.puntos + puntos,
    dias: delDiaReal ? { ...estado.dias, [hoy()]: { juego, buenas, total } } : estado.dias,
    estampillas,
  });
  return { puntos, estampilla: delDiaReal && regalo ? regalo : undefined };
}

export function premiarMision(id: string, puntos: number) {
  if (estado.misiones.includes(id)) return;
  guardar({ ...estado, puntos: estado.puntos + puntos, misiones: [...estado.misiones, id] });
}

export function useJuegos() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado, () => estado);
}

/** Niveles con nombre de terreno. 120 puntos por nivel, cada vez un poco más. */
const NOMBRES = ['Mirón de plaza', 'Caminante', 'Oído atento', 'Ojo de lince', 'Libreta llena', 'Conoce su bosque', 'Guardaparque de corazón'];
export function nivelDe(puntos: number) {
  let n = 1, base = 0, paso = 120;
  while (puntos >= base + paso) { base += paso; n += 1; paso += 40; }
  return { n, nombre: NOMBRES[Math.min(n - 1, NOMBRES.length - 1)], siguiente: NOMBRES[Math.min(n, NOMBRES.length - 1)], avance: (puntos - base) / paso, faltan: base + paso - puntos };
}
