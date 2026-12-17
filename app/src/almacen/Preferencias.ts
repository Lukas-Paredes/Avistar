// Preferencias y avances chicos, solo en el teléfono (nada sale de ahí):
// región donde vives, si quieres avisos, y los pasitos de "Tu primera semana".
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Paso = 'canto' | 'guardar' | 'parque' | 'marcar' | 'postal' | 'minijuego' | 'oido';
export type Prefs = { region: string | null; avisos: boolean; planFinde?: boolean; inicio: string | null; pasos: Paso[]; bienvenida: boolean; cercano?: { id: string; km: number } | null;
  /** Avisos de la campanita que ya viste (el puntito rojo sale solo con algo nuevo). */
  avisosVistos?: string[];
  /** La entrada animada completa (con 'Toca para comenzar') ya se vio: las siguientes veces la app entra sola. */
  introVista?: boolean };

const CLAVE = 'avistar.prefs.v1';
let prefs: Prefs = { region: null, avisos: false, inicio: null, pasos: [], bienvenida: false };
let cargadas = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
export const prefsListas = AsyncStorage.getItem(CLAVE).then((t) => {
  if (t) prefs = { ...prefs, ...JSON.parse(t) };
  // Quien ya tenía la app antes de esta versión: la bienvenida vieja quedó anotada aparte.
  return AsyncStorage.getItem('avistar.bienvenida.v1');
}).then((v) => { if (v) prefs = { ...prefs, bienvenida: true }; cargadas = true; avisar(); }).catch(() => { cargadas = true; avisar(); });

export function cambiarPrefs(c: Partial<Prefs>) {
  prefs = { ...prefs, ...c };
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify(prefs)).catch(() => {});
}
export const leerPrefs = () => prefs;
export const prefsCargadas = () => cargadas;

/** Marca un pasito de "Tu primera semana" (si ya estaba, no hace nada). */
export function pasito(p: Paso) {
  if (prefs.pasos.includes(p)) return;
  cambiarPrefs({ pasos: [...prefs.pasos, p], inicio: prefs.inicio ?? new Date().toISOString() });
}

export function usePrefs() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => prefs, () => prefs);
}
