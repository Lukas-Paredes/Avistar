// Tu ubicación, solo en memoria y solo si das permiso. No se guarda ni sale del teléfono (Ley 21.719).
// Sirve para ordenar lugares por cercanía y decir a cuántos km está el lugar más cercano para ver un ave.
import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { lugares } from '../datos';
import { distanciaKm } from '../datos/geo';

type EstadoUbicacion = 'sin_pedir' | 'buscando' | 'lista' | 'negada' | 'error';
interface Ctx {
  estado: EstadoUbicacion;
  /** km desde tu ubicación a cada lugar (por id), o null si no la sabemos. */
  distancias: Map<string, number> | null;
  /** [longitud, latitud] de tu ubicación, solo en memoria. */
  punto: [number, number] | null;
  pedir: () => void;
}
const Contexto = createContext<Ctx>({ estado: 'sin_pedir', distancias: null, punto: null, pedir: () => {} });

export function ProveedorUbicacion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoUbicacion>('sin_pedir');
  const [punto, setPunto] = useState<[number, number] | null>(null);

  const leer = useCallback(async () => {
    setEstado('buscando');
    try {
      // Solo ubicación aproximada (barrio o pueblo): app.json bloquea la precisa, que Google Play pide justificar.
      // Primero la última conocida (rápida, sirve sin señal); después una nueva con GPS.
      const ultima = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 });
      if (ultima) {
        setPunto([ultima.coords.longitude, ultima.coords.latitude]);
        setEstado('lista');
      }
      const ahora = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
      setPunto([ahora.coords.longitude, ahora.coords.latitude]);
      setEstado('lista');
    } catch {
      setEstado((e) => (e === 'lista' ? e : 'error'));
    }
  }, []);

  // Si ya diste permiso antes, la usamos sin volver a preguntar.
  useEffect(() => {
    Location.getForegroundPermissionsAsync().then((p) => { if (p.granted) leer(); }).catch(() => {});
  }, [leer]);

  const pedir = useCallback(async () => {
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (!p.granted) return setEstado('negada');
      leer();
    } catch {
      setEstado('error');
    }
  }, [leer]);

  const distancias = useMemo(() => {
    if (!punto) return null;
    return new Map(lugares.map((l) => [l.properties.id, distanciaKm(punto[0], punto[1], l)]));
  }, [punto]);

  return <Contexto.Provider value={{ estado, distancias, punto, pedir }}>{children}</Contexto.Provider>;
}

export const useUbicacion = () => useContext(Contexto);
