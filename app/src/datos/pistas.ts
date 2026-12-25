// "¿Qué ave es?": identificación guiada sin IA (docs/PISTAS.md).
// Las pistas por ave vienen de datos/procesados/pistas.json (herramientas/armar_pistas.py).
// El parque y el mes ordenan; las preguntas solo filtran. Lo que una ave no tiene como pista
// (vacío) la deja fuera cuando la persona filtra por eso, y la pantalla lo dice.
import pistasJson from './reales/pistas.json';
import { especie, lugar, lugaresVisibles, presenciaDe, SENSIBLE_MIN_HA } from './index';
import { PILOTO, regionesDe } from './explorar';
import type { Especie, Nivel } from './tipos';
import { enIngles, t as tr } from '../i18n';

export type Sonido = 'silbido' | 'trino' | 'grito' | 'golpes' | 'bubu';
export type Donde = 'suelo' | 'arbusto' | 'tronco' | 'arbol' | 'cielo' | 'agua';
export type Tamano = 'chincol' | 'zorzal' | 'paloma' | 'gallina' | 'grande';
export type Color = 'negro' | 'cafe' | 'gris' | 'blanco' | 'naranjo' | 'rojo' | 'amarillo' | 'verde' | 'azul' | 'rosado';
export interface Pista { sonido: Sonido[]; donde: Donde[]; colores: Color[]; tamano_cm: number | null; revisada: boolean }

const PISTAS = (pistasJson as { pistas: Record<string, Pista> }).pistas;
export const pistaDe = (id: string): Pista | undefined => PISTAS[id];
export const HAY_PISTAS = Object.keys(PISTAS).length > 0;

/** Tipos de sonido, con un ejemplo en palabras y un ave para oír de muestra (si está en el parque, se usa esa). */
export const SONIDOS: { id: Sonido; titulo: string; detalle: string; ejemplo: string }[] = [
  { id: 'silbido', titulo: 'Silbido', detalle: 'una nota larga o una melodía', ejemplo: 'elaenia-albiceps' },
  { id: 'trino', titulo: 'Trino', detalle: 'notas rápidas, chirridos', ejemplo: 'aphrastura-spinicauda' },
  { id: 'grito', titulo: 'Grito o serie fuerte', detalle: '"chu-cao", "hued-hued", risa, chillido', ejemplo: 'scelorchilus-rubecula' },
  { id: 'golpes', titulo: 'Golpes en madera', detalle: 'toc-toc, como un tambor', ejemplo: 'campephilus-magellanicus' },
  { id: 'bubu', titulo: '"Bu-bu", arrullo', detalle: 'ronco y grave, búhos y palomas', ejemplo: 'strix-rufipes' },
];
export const DONDES: { id: Donde; titulo: string; detalle: string }[] = [
  { id: 'suelo', titulo: 'Suelo o quila', detalle: 'entre helechos, abajo' },
  { id: 'arbusto', titulo: 'Arbusto', detalle: 'a tu altura' },
  { id: 'tronco', titulo: 'En un tronco', detalle: 'pegada a la madera' },
  { id: 'arbol', titulo: 'Arriba en un árbol', detalle: 'copa, ramas altas' },
  { id: 'cielo', titulo: 'Volando', detalle: 'cielo, planeando' },
  { id: 'agua', titulo: 'Agua u orilla', detalle: 'laguna, río, totora, mar' },
];
export const TAMANOS: { id: Tamano; titulo: string; detalle: string; min: number; max: number }[] = [
  { id: 'chincol', titulo: 'Como un chincol', detalle: 'hasta 15 cm', min: 0, max: 15 },
  { id: 'zorzal', titulo: 'Como un zorzal', detalle: '16 a 28 cm', min: 15, max: 28 },
  { id: 'paloma', titulo: 'Como una paloma', detalle: '29 a 42 cm', min: 28, max: 42 },
  { id: 'gallina', titulo: 'Como una gallina', detalle: '43 a 60 cm', min: 42, max: 60 },
  { id: 'grande', titulo: 'Más grande', detalle: 'cisne, cóndor, pelícano', min: 60, max: 999 },
];
export const COLORES: { id: Color; titulo: string; hex: string }[] = [
  { id: 'negro', titulo: 'Negro', hex: '#1B1B1F' }, { id: 'cafe', titulo: 'Café', hex: '#7D5A3C' }, { id: 'gris', titulo: 'Gris', hex: '#8A8F98' },
  { id: 'blanco', titulo: 'Blanco', hex: '#F4F1EA' }, { id: 'naranjo', titulo: 'Naranjo', hex: '#E08A55' }, { id: 'rojo', titulo: 'Rojo', hex: '#C8202F' },
  { id: 'amarillo', titulo: 'Amarillo', hex: '#F2D044' }, { id: 'verde', titulo: 'Verde', hex: '#4F7A3A' }, { id: 'azul', titulo: 'Azul', hex: '#2F5BA8' },
  { id: 'rosado', titulo: 'Rosado', hex: '#E9A3B5' },
];

/** El tamaño "como un…" de un ave, o null si no hay cm con fuente. */
/** Largo del ave en cm (fuente en pistas), o null. */
export const cmDe = (id: string): number | null => PISTAS[id]?.tamano_cm ?? null;

export function tamanoDe(id: string): Tamano | null {
  const cm = PISTAS[id]?.tamano_cm;
  if (cm == null) return null;
  // El tamaño es difícil de calcular a ojo: cada ave cae en su tramo y también en el vecino (Merlin aconseja "mover un paso").
  return TAMANOS.find((t) => cm > t.min && cm <= t.max)?.id ?? null;
}
const vecinos = (t: Tamano): Tamano[] => {
  const i = TAMANOS.findIndex((x) => x.id === t);
  return [TAMANOS[i - 1]?.id, t, TAMANOS[i + 1]?.id].filter(Boolean) as Tamano[];
};

export interface Respuestas {
  modo: 'oi' | 'vi';
  sonido?: Sonido | 'nose' | null;
  donde?: Donde | 'nose' | null;
  tamano?: Tamano | null;
  colores?: Color[];
}
export interface Candidata { especie: Especie; nivel: Nivel | null; pista: Pista | undefined }
const ORDEN: Record<Nivel, number> = { muy_probable: 0, a_veces: 1, rara: 2 };

/** Aves registradas en un lugar en un mes (o en toda su región si `ampliar`), sin sensibles. */
function pozo(lugarId: string | null, mes: number, ampliar: boolean): Map<string, Nivel | null> {
  const out = new Map<string, Nivel | null>();
  const l = lugarId ? lugar(lugarId) : undefined;
  const chico = !!l && (l.properties.superficie_ha ?? l.properties.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA;
  const sumar = (id: string, nivelMes: Nivel | null, cualquierMes: boolean) => {
    const e = especie(id);
    if (!e || e.sensible || (chico && e.conservacion.chile && ['CR', 'EN', 'VU'].includes(e.conservacion.chile.categoria))) return;
    if (!nivelMes && !cualquierMes) return;
    const ya = out.get(id);
    if (ya === undefined || (nivelMes && (!ya || ORDEN[nivelMes] < ORDEN[ya]))) out.set(id, nivelMes);
  };
  if (l && !ampliar) {
    for (const p of presenciaDe({ lugar: l.properties.id })) sumar(p.especie, p.porMes[mes - 1], false);
    return out;
  }
  // Toda la región del lugar (o el sur entero si no hay lugar): aves registradas ese mes en cualquier lugar de ahí.
  const regiones = l ? regionesDe(l) : PILOTO;
  for (const r of regiones) {
    // Recorre los lugares de la región.
    for (const [id] of lugaresRegion(r)) for (const p of presenciaDe({ lugar: id })) sumar(p.especie, p.porMes[mes - 1], false);
  }
  return out;
}
const cacheLugaresRegion = new Map<string, Map<string, true>>();
function lugaresRegion(r: string) {
  if (!cacheLugaresRegion.has(r)) cacheLugaresRegion.set(r, new Map(lugaresVisibles.filter((l) => regionesDe(l).includes(r)).map((l) => [l.properties.id, true])));
  return cacheLugaresRegion.get(r)!;
}

/** Candidatas según lo que escuchaste o viste, de más a menos probable en ese lugar y mes.
 *  `sinPista`: cuántas aves del pozo quedaron fuera solo por no tener esa pista todavía. */
export function candidatas(lugarId: string | null, mes: number, r: Respuestas, ampliar = false): { lista: Candidata[]; sinPista: number; total: number } {
  const base = pozo(lugarId, mes, ampliar);
  let sinPista = 0;
  const lista: Candidata[] = [];
  for (const [id, nivel] of base) {
    const e = especie(id)!;
    const p = PISTAS[id];
    let falta = false;
    const pasa = (() => {
      if (r.modo === 'oi') {
        if (r.sonido && r.sonido !== 'nose') { if (!p?.sonido.length) { falta = true; return false; } if (!p.sonido.includes(r.sonido)) return false; }
      } else {
        if (r.tamano) { const t = tamanoDe(id); if (!t) { falta = true; return false; } if (!vecinos(r.tamano).includes(t)) return false; }
        if (r.colores?.length) { if (!p?.colores.length) { falta = true; return false; } if (!r.colores.every((c) => p.colores.includes(c))) return false; }
      }
      if (r.donde && r.donde !== 'nose') { if (!p?.donde.length) { falta = true; return false; } if (!p.donde.includes(r.donde)) return false; }
      return true;
    })();
    if (pasa) lista.push({ especie: e, nivel, pista: p });
    else if (falta) sinPista++;
  }
  // Con tamaño exacto primero, vecinos después; luego lo probable este mes; luego con foto.
  const exacto = (c: Candidata) => (r.modo === 'vi' && r.tamano ? (tamanoDe(c.especie.id) === r.tamano ? 0 : 1) : 0);
  lista.sort((a, b) => (a.nivel ? ORDEN[a.nivel] : 3) - (b.nivel ? ORDEN[b.nivel] : 3) || exacto(a) - exacto(b)
    || Number(!!b.especie.foto) - Number(!!a.especie.foto) || a.especie.nombre_comun.localeCompare(b.especie.nombre_comun, 'es'));
  return { lista, sinPista, total: base.size };
}

/** Ave de muestra para oír un tipo de sonido: de preferencia una que esté en este lugar y tenga canto. */
export function ejemploDeSonido(s: Sonido, lugarId: string | null, mes: number): Especie | undefined {
  const base = lugarId ? pozo(lugarId, mes, false) : new Map<string, Nivel | null>();
  const fijo = especie(SONIDOS.find((x) => x.id === s)!.ejemplo);
  if (fijo?.sonido && (!lugarId || base.has(fijo.id))) return fijo;
  for (const [id, nivel] of base) {
    const e = especie(id);
    if (e?.sonido && nivel === 'muy_probable' && PISTAS[id]?.revisada && PISTAS[id].sonido[0] === s) return e;
  }
  return fijo?.sonido ? fijo : undefined;
}

/** Una o dos frases nuestras sobre cómo es el ave (tamaño, colores, dónde anda, cómo suena), solo si sus pistas se revisaron a mano. */
export function descripcionCorta(id: string): string | null {
  const p = PISTAS[id];
  if (!p?.revisada) return null;
  const en = enIngles();
  const y = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${en ? 'and' : 'y'} ${xs[xs.length - 1]}`);
  const PORTE: Record<Tamano, string> = en ? {
    chincol: 'Small, like a sparrow', zorzal: 'The size of a thrush', paloma: 'The size of a pigeon',
    gallina: 'Large, like a hen', grande: 'Very large',
  } : {
    chincol: 'Chica, como un chincol', zorzal: 'Del porte de un zorzal', paloma: 'Del porte de una paloma',
    gallina: 'Grande, como una gallina', grande: 'Muy grande',
  };
  const DONDE: Record<Donde, string> = en ? {
    suelo: 'on the ground', arbusto: 'in shrubs', tronco: 'clinging to trunks', arbol: 'high in the trees',
    cielo: 'flying', agua: 'in the water or on the shore',
  } : {
    suelo: 'en el suelo', arbusto: 'en arbustos', tronco: 'pegada a los troncos', arbol: 'arriba en los árboles',
    cielo: 'volando', agua: 'en el agua o la orilla',
  };
  const SUENA: Record<Sonido, string> = en ? {
    silbido: 'whistles', trino: 'trills', grito: 'calls loudly', golpes: 'knocks on wood', bubu: 'makes a low "hoo-hoo"',
  } : {
    silbido: 'silba', trino: 'trina', grito: 'grita fuerte', golpes: 'golpea la madera', bubu: 'hace un "bu-bu" grave',
  };
  const t = tamanoDe(id);
  const colores = y(p.colores.map((c) => { const ti = COLORES.find((x) => x.id === c)?.titulo; return ti ? tr(ti).toLowerCase() : c; }));
  const primera = [t ? PORTE[t] : '', colores].filter(Boolean).join(', ');
  const anda = p.donde.length ? `${en ? 'Found' : 'Anda'} ${y(p.donde.slice(0, 2).map((d) => DONDE[d]))}` : '';
  const suena = p.sonido.length ? y(p.sonido.slice(0, 2).map((s) => SUENA[s])) : '';
  const segunda = anda && suena ? `${anda} ${en ? 'and' : 'y'} ${suena}` : anda || (suena ? suena[0].toUpperCase() + suena.slice(1) : '');
  const frases = [primera, segunda].filter(Boolean).map((f) => f[0].toUpperCase() + f.slice(1) + '.');
  return frases.length ? frases.join(' ') : null;
}
