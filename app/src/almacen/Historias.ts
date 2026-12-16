// Historias ya abiertas (para el anillo de la portada). Solo en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const CLAVE = 'avistar.historias.v1';
let abiertas = new Set<string>();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { abiertas = new Set(JSON.parse(t)); avisar(); } }).catch(() => {});

export function marcarHistoria(id: string) {
  if (abiertas.has(id)) return;
  abiertas = new Set(abiertas).add(id);
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify([...abiertas].slice(-300))).catch(() => {});
}

export function useHistoriasAbiertas() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => abiertas, () => abiertas);
}
