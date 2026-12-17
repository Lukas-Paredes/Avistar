// Estado de la persona: sus avistamientos y el lugar que eligió.
// Todo queda guardado SOLO en el teléfono (AsyncStorage). Nada se envía afuera.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { lugares } from '../datos';
import type { Avistamiento } from '../datos/tipos';

const CLAVE = 'avistar.avistamientos.v1';

interface Estado {
  avistamientos: Avistamiento[];
  vistas: Set<string>;
  anotar: (a: Omit<Avistamiento, 'id' | 'fecha'> & { fecha?: string }) => Promise<string>;
  borrarTodo: () => Promise<void>;
  /** Borra una sola anotación (la marcaste por error). */
  borrar: (id: string) => Promise<void>;
  lugarElegido: string;
  elegirLugar: (id: string) => void;
}

const Contexto = createContext<Estado | null>(null);

export function ProveedorEstado({ children }: { children: ReactNode }) {
  const [avistamientos, setAvistamientos] = useState<Avistamiento[]>([]);
  const [lugarElegido, elegirLugar] = useState(lugares.find((l) => l.properties.id === 'parque-nacional-la-campana')?.properties.id ?? lugares[0]?.properties.id ?? '');

  useEffect(() => {
    AsyncStorage.getItem(CLAVE).then((t) => t && setAvistamientos(JSON.parse(t)));
  }, []);

  const guardar = useCallback(async (lista: Avistamiento[]) => {
    setAvistamientos(lista);
    await AsyncStorage.setItem(CLAVE, JSON.stringify(lista));
  }, []);

  const anotar = useCallback<Estado['anotar']>(
    async (a) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await guardar([{ ...a, id, fecha: a.fecha ?? new Date().toISOString() }, ...avistamientos]);
      return id;
    },
    [avistamientos, guardar],
  );

  const borrarTodo = useCallback(() => guardar([]), [guardar]);
  const borrar = useCallback((id: string) => guardar(avistamientos.filter((a) => a.id !== id)), [avistamientos, guardar]);

  const valor = useMemo(
    () => ({
      avistamientos,
      vistas: new Set(avistamientos.map((a) => a.especie)),
      anotar,
      borrarTodo,
      borrar,
      lugarElegido,
      elegirLugar,
    }),
    [avistamientos, anotar, borrarTodo, borrar, lugarElegido],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useEstado() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useEstado fuera de ProveedorEstado');
  return c;
}
