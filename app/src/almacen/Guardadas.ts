// Aves guardadas con la estrella (☆ Guardar). Solo en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { pasito } from './Preferencias';

const CLAVE = 'avistar.guardadas.v1';
let guardadas = new Set<string>();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
AsyncStorage.getItem(CLAVE).then((t) => { if (t) { guardadas = new Set(JSON.parse(t)); avisar(); } }).catch(() => {});

export function alternarGuardada(id: string) {
  const nuevo = new Set(guardadas);
  if (nuevo.has(id)) nuevo.delete(id); else { nuevo.add(id); pasito('guardar'); }
  guardadas = nuevo;
  avisar();
  AsyncStorage.setItem(CLAVE, JSON.stringify([...guardadas])).catch(() => {});
}

export function useGuardadas() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => guardadas, () => guardadas);
}
