// Logros (docs/REDISENO_2.md §5). Salen de grupos reales de especies.json y de tus avistamientos.
// Son 7: cada uno pinta una franja de la pluma de "Tu plumaje".
import { especies, lugar } from './index';
import { PILOTO, regionesDe } from './explorar';
import type { Avistamiento, Especie } from './tipos';

export interface Logro {
  id: string;
  titulo: string;
  /** Frase que enseña algo. */
  frase: string;
  meta: number;
  /** Cuántas llevas (nunca más que la meta). */
  progreso: (a: Avistamiento[]) => number;
  /** Aves que cuentan, para mostrar una foto de ejemplo. */
  aves: () => Especie[];
  /** Lugar donde lo lograste (solo los de parque). */
  lugarDe?: (a: Avistamiento[]) => string | null;
}

const distintas = (a: Avistamiento[], f: (e: Especie) => boolean) => {
  const ids = new Set(a.map((x) => x.especie));
  return especies.filter((e) => ids.has(e.id) && f(e)).length;
};
const grupo = (f: (e: Especie) => boolean) => () => especies.filter(f);

const RAPACES = new Set(['Accipitridae', 'Falconidae', 'Cathartidae']);

/** Lugar con más aves distintas anotadas. */
function mejorLugar(a: Avistamiento[]): [string | null, number] {
  const por = new Map<string, Set<string>>();
  for (const x of a) if (x.lugar) (por.get(x.lugar) ?? por.set(x.lugar, new Set()).get(x.lugar)!).add(x.especie);
  let mejor: string | null = null; let n = 0;
  for (const [l, s] of por) if (s.size > n) { n = s.size; mejor = l; }
  return [mejor, n];
}
const delLugar = (meta: number): Pick<Logro, 'progreso' | 'aves' | 'lugarDe'> => ({
  progreso: (a) => Math.min(meta, mejorLugar(a)[1]),
  aves: grupo((e) => !!e.foto && !e.sensible),
  lugarDe: (a) => mejorLugar(a)[0],
});

export const LOGROS: Logro[] = [
  { id: 'endemica', titulo: 'Solo en Chile', meta: 1,
    frase: 'Hay aves que no viven en ningún otro país del mundo. Ver una es ver algo que solo tenemos aquí.',
    progreso: (a) => Math.min(1, distintas(a, (e) => !!e.endemica)), aves: grupo((e) => !!e.endemica) },
  { id: 'tapaculos', titulo: 'Los que caminan el bosque', meta: 3,
    frase: 'Los tapaculos (chucao, hued-hued, churrín) casi no vuelan: corren por el suelo del bosque y se oyen más de lo que se ven.',
    progreso: (a) => Math.min(3, distintas(a, (e) => e.familia === 'Rhinocryptidae')), aves: grupo((e) => e.familia === 'Rhinocryptidae') },
  { id: 'verano', titulo: 'Llegaron con el verano', meta: 3,
    frase: 'Algunas aves viajan miles de kilómetros para pasar el verano en Chile y se van cuando llega el frío.',
    progreso: (a) => Math.min(3, distintas(a, (e) => e.estatus === 'visitante_estival')), aves: grupo((e) => e.estatus === 'visitante_estival') },
  { id: 'rapaces', titulo: 'Cazadores y carroñeros', meta: 5,
    frase: 'Águilas, halcones, jotes y cóndores limpian y equilibran el campo. Se ven mejor planeando en días con sol.',
    progreso: (a) => Math.min(5, distintas(a, (e) => RAPACES.has(e.familia ?? ''))), aves: grupo((e) => RAPACES.has(e.familia ?? '')) },
  { id: 'parque-5', titulo: 'Conoces un lugar', meta: 5,
    frase: 'Volver al mismo lugar enseña mucho: cada salida aparecen aves que antes no habías notado.', ...delLugar(5) },
  { id: 'parque-15', titulo: 'Ojo de terreno', meta: 15,
    frase: '15 aves en un mismo lugar: ya distingues las que viven ahí de las que van de paso.', ...delLugar(15) },
  { id: 'parque-30', titulo: 'Guardián del lugar', meta: 30,
    frase: '30 aves en un solo lugar. Pocas personas conocen tan bien un rincón de Chile.', ...delLugar(30) },
];

export const logrado = (l: Logro, a: Avistamiento[]) => l.progreso(a) >= l.meta;

/** El logro que te falta más cerca de completar (para la portada). */
export function proximoLogro(a: Avistamiento[]) {
  const pend = LOGROS.filter((l) => !logrado(l, a));
  return pend.sort((x, y) => y.progreso(a) / y.meta - x.progreso(a) / x.meta)[0] ?? null;
}

/** Logros nuevos entre dos listas de avistamientos (para la celebración). */
export const logrosNuevos = (antes: Avistamiento[], despues: Avistamiento[]) =>
  LOGROS.filter((l) => !logrado(l, antes) && logrado(l, despues));

/** Foto de ejemplo: un ave del grupo con foto, de preferencia del sur. */
export function aveDeLogro(l: Logro, vistas?: Set<string>): Especie | undefined {
  const aves = l.aves().filter((e) => e.foto);
  const vista = aves.find((e) => vistas?.has(e.id));
  if (vista) return vista;
  // Los de lugar comparten grupo: cada uno muestra un ave distinta del sur.
  const k = l.lugarDe ? LOGROS.indexOf(l) * 7 : 0;
  const sur = aves.filter((e) => !e.sensible && e.zona_piloto === 'habitual');
  return sur[k % Math.max(1, sur.length)] ?? aves[0];
}

/** Nombres de ejemplo de un logro: primero las aves habituales del sur, que es donde más se ven. */
export function ejemplosDeLogro(l: Logro, n = 3): string[] {
  const peso = (e: Especie) => (e.zona_piloto === 'habitual' ? 0 : e.zona_piloto ? 1 : 2) + (e.foto ? 0 : 3);
  return l.aves().filter((e) => !e.sensible).sort((a, b) => peso(a) - peso(b)).slice(0, n).map((e) => e.nombre_comun ?? e.nombre_cientifico);
}

export const nombreLugarLogro = (id: string | null) => (id ? lugar(id)?.properties.nombre ?? null : null);
