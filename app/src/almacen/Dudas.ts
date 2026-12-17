// Dudas: "oí/vi un ave y no la pillé". Se guardan solo en el teléfono (parque, fecha, respuestas y candidatas),
// nunca coordenadas, para volver a mirarlas en casa con calma desde Mi álbum.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Respuestas } from '../datos/pistas';

export interface Duda extends Respuestas { id: string; fecha: string; lugar: string | null; candidatas: string[]; ampliar?: boolean }

const CLAVE = 'avistar.dudas.v1';
let dudas: Duda[] = [];
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { dudas = JSON.parse(t); avisar(); } }).catch(() => {});

function guardar(lista: Duda[]) {
  dudas = lista;
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify(lista)).catch(() => {});
}
export function guardarDuda(d: Omit<Duda, 'id' | 'fecha'>) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  guardar([{ ...d, id, fecha: new Date().toISOString() }, ...dudas].slice(0, 30));
  return id;
}
export const quitarDuda = (id: string) => guardar(dudas.filter((d) => d.id !== id));
export const dudaDe = (id: string) => dudas.find((d) => d.id === id);
export function useDudas() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => dudas, () => dudas);
}
