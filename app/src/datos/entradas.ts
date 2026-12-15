// Dónde ver entradas, reservas y horarios de cada lugar.
// Las áreas del SNASPE (parques, reservas y monumentos nacionales) venden sus pases en
// pasesparques.cl, el sitio oficial de CONAF (revisado 15 dic 2026). No tiene API pública.
// Los enlaces por parque salen de páginas del mismo sitio encontradas el 15 dic 2026
// (detalle y estado en docs/ENTRADAS_PARQUES.md). Los demás lugares van al sitio general.
// El traspaso de CONAF al SBAP está postergado a marzo 2027: revisar este enlace entonces.
// Para agregar el enlace verificado de un parque: ponerlo en ENLACE_POR_LUGAR con su id.
import type { Lugar } from './tipos';

export const PASES_PARQUES = 'https://www.pasesparques.cl/';

const ENLACE_POR_LUGAR: Record<string, string> = {
  // Zona piloto: La Araucanía, Los Ríos y Los Lagos
  'parque-nacional-conguillio': 'https://www.pasesparques.cl/parks/conguillio',
  'parque-nacional-huerquehue': 'https://www.pasesparques.cl/parks/huerquehue',
  'parque-nacional-chiloe': 'https://www.pasesparques.cl/parks/chiloe',
  'monumento-natural-cerro-nielol': 'https://www.pasesparques.cl/parks/cerro-nielol',
  'parque-nacional-vicente-perez-rosales': 'https://tickets.pasesparques.cl/events/parque-nacional-vicente-perez-rosales',
  'parque-nacional-alerce-andino': 'https://tickets.pasesparques.cl/es/events/parque-nacional-alerce-andino',
  'parque-nacional-tolhuaca': 'https://tickets.pasesparques.cl/es/events/parque-nacional-tolhuaca',
  'parque-nacional-alerce-costero': 'https://www.pasesparques.cl/es/la-union-268/parque-nacional-alerce-costero-3425',
  'parque-nacional-villarrica': 'https://tickets.pasesparques.cl/es/events/parque-nacional-villarrica-la-araucania',
  'reserva-nacional-mocho-choshuenco': 'https://tickets.pasesparques.cl/es/events/reserva-nacional-mocho-choshuenco',
};

const SNASPE = new Set(['Parque', 'Reserva', 'Monumento']);

export function enlaceEntradas(l: Lugar): { url: string; quien: string } | null {
  const propio = ENLACE_POR_LUGAR[l.properties.id];
  if (propio) return { url: propio, quien: 'CONAF, página de este parque (pasesparques.cl)' };
  if (SNASPE.has(l.properties.categoria_fuente ?? '')) return { url: PASES_PARQUES, quien: 'CONAF (pasesparques.cl)' };
  return null;
}
