// Muro de MUESTRA de La Pajarera (sin servidor todavía): lo usan la pestaña Pajarera y el final de Explorar.
// Nombres inventados, aves reales muy probables este mes en parques destacados del sur. Nunca aves sensibles.
import { mesActual } from './index';
import { avesDelLugar, esDestacado, lugaresDelSur } from './explorar';
import { semana } from './temporada';

export type Post = { id: string; ave: string; lugar: string; persona: string; aleteos: number; cuando: string };

// Personas de ejemplo (nombres inventados) y aves reales de la app. El muro se arma con aves que de verdad
// son muy probables este mes en parques destacados del sur, y cambia cada semana (8 de un pozo grande).
const PERSONAS = ['Camila', 'Tomás', 'Javiera', 'Diego', 'Antonia', 'Martín', 'Sofía', 'Benjamín', 'Isidora', 'Vicente', 'Florencia', 'Matías'];
const CUANDO = ['ayer', 'ayer', 'hace 2 días', 'hace 2 días', 'hace 3 días', 'hace 4 días', 'hace 5 días', 'hace 6 días'];
function armarMuro(): Post[] {
  const mes = mesActual();
  const sem = semana();
  const pozo: { ave: string; lugar: string }[] = [];
  for (const l of lugaresDelSur().filter((x) => x.properties.tipo === 'parque' || esDestacado(x))) {
    for (const a of avesDelLugar(l.properties.id, mes)) {
      if (a.nivelMes === 'muy_probable' && a.especie.foto && !a.especie.sensible) pozo.push({ ave: a.especie.id, lugar: l.properties.id });
    }
  }
  const usadas = new Set<string>();
  const muro: Post[] = [];
  for (let k = 0; muro.length < 8 && k < pozo.length; k++) {
    const x = pozo[(sem * 37 + k * 101) % pozo.length];
    if (usadas.has(x.ave)) continue;
    usadas.add(x.ave);
    const n = muro.length;
    muro.push({ id: `s${sem}-${x.ave}`, ave: x.ave, lugar: x.lugar, persona: `${PERSONAS[(sem + n * 5) % PERSONAS.length]} (ejemplo)`,
      aleteos: 12 + ((sem * 13 + n * 29) % 80), cuando: CUANDO[n] });
  }
  return muro.length ? muro : FEED_FIJO;
}
export const FEED_FIJO: Post[] = [
  { id: 'p1', ave: 'scelorchilus-rubecula', lugar: 'parque-nacional-puyehue', persona: 'Camila (ejemplo)', aleteos: 34, cuando: 'ayer' },
  { id: 'p2', ave: 'campephilus-magellanicus', lugar: 'parque-nacional-conguillio', persona: 'Tomás (ejemplo)', aleteos: 81, cuando: 'ayer' },
];
let cache: Post[] | null = null;
/** Se arma la primera vez que se pide (no al abrir la app: la entrada precarga lo pesado). */
export const muroDeMuestra = () => (cache ??= armarMuro());

/**
 * La muestra trae personas inventadas: sirve para maquetas, no para la tienda (Google puede verla como función sin terminar).
 * En false la pestaña dice "muy pronto" y Explorar no muestra sus fotos. Volver a true solo para mostrar la idea.
 */
export const VER_MUESTRA = false;
