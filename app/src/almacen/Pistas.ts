// "Cuerda invisible": pistas del chucao que salen UNA sola vez por paso nuevo y no vuelven. Solo en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE = 'avistar.pistas.v1';
let vistas = new Set<string>();
export const pistasListas = AsyncStorage.getItem(CLAVE).then((t) => { if (t) vistas = new Set(JSON.parse(t)); }).catch(() => {});

export const pistaVista = (clave: string) => vistas.has(clave);
export function marcarPista(clave: string) {
  if (vistas.has(clave)) return;
  vistas.add(clave);
  AsyncStorage.setItem(CLAVE, JSON.stringify([...vistas])).catch(() => {});
}
/** Desde Configuración: volver a ver las pistas. */
export function reiniciarPistas() {
  vistas = new Set();
  AsyncStorage.removeItem(CLAVE).catch(() => {});
}
