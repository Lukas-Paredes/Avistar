// Dónde ver entradas, reservas y horarios de cada lugar.
// Las áreas del SNASPE (parques, reservas y monumentos nacionales) venden sus pases en
// pasesparques.cl, el sitio oficial de CONAF (revisado 15 dic 2026). No tiene API pública
// ni una dirección por parque documentada, así que por ahora se enlaza al sitio general.
// El traspaso de CONAF al SBAP está postergado a marzo 2027: revisar este enlace entonces.
// Para agregar el enlace verificado de un parque: ponerlo en ENLACE_POR_LUGAR con su id.
import type { Lugar } from './tipos';

export const PASES_PARQUES = 'https://www.pasesparques.cl/';

const ENLACE_POR_LUGAR: Record<string, string> = {};

const SNASPE = new Set(['Parque', 'Reserva', 'Monumento']);

export function enlaceEntradas(l: Lugar): { url: string; quien: string } | null {
  const propio = ENLACE_POR_LUGAR[l.properties.id];
  if (propio) return { url: propio, quien: 'sitio oficial del lugar' };
  if (SNASPE.has(l.properties.categoria_fuente ?? '')) return { url: PASES_PARQUES, quien: 'CONAF (pasesparques.cl)' };
  return null;
}
