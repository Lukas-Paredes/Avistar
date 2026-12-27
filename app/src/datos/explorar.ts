// Formas de explorar: por región, por parque y por colecciones de aves.
// Todo sale de datos con fuente (lugares de la BCN, presencia de GBIF, lista de especies).
// No hay colecciones inventadas: por ejemplo "aves urbanas" no está porque no hay un dato confiable.
import fichasJson from './reales/lugares_fichas.json';
import { esVisible, especie, especies, lugar, lugares, lugaresVisibles, mesActual, presenciaDe, seleccionDe } from './index';
import type { Especie, FichaLugar, Lugar, Nivel } from './tipos';

import turismoJson from './reales/lugares_turismo.json';
export type TurismoLugar = { lugar: string; comunas: string[]; web_oficial: string | null; altura_m: number | null; creado: number | null };
const turismo = new Map((turismoJson as TurismoLugar[]).map((t) => [t.lugar, t]));
export const turismoDe = (id: string) => turismo.get(id);

/** Meses en que se ven más aves muy probables en este lugar (los mejores, en orden del año). Sale de presencia.json. */
export function mejoresMeses(id: string, cuantos = 3) {
  const n = Array.from({ length: 12 }, (_, i) => presenciaDe({ lugar: id }).filter((p) => p.porMes[i] === 'muy_probable').length);
  const max = Math.max(...n);
  if (!max) return [];
  return n.map((v, i) => ({ v, i })).filter((x) => x.v >= max * 0.85).sort((a, b) => b.v - a.v).slice(0, cuantos).map((x) => x.i).sort((a, b) => a - b);
}

const fichas = new Map((fichasJson as FichaLugar[]).map((f) => [f.lugar, f]));
export const fichaLugar = (id: string) => fichas.get(id);

// ---------- Regiones (de norte a sur) ----------
export const REGIONES = [
  'Región de Arica y Parinacota', 'Región de Tarapacá', 'Región de Antofagasta', 'Región de Atacama',
  'Región de Coquimbo', 'Región de Valparaíso', 'Región Metropolitana', "Región del Libertador Bernardo O'Higgins",
  'Región del Maule', 'Región de Ñuble', 'Región del Biobío', 'Región de La Araucanía', 'Región de Los Ríos',
  'Región de Los Lagos', 'Región de Aysén del General Carlos Ibáñez del Campo', 'Región de Magallanes y Antártica Chilena',
];
/** Zona piloto (La Araucanía, Los Ríos y Los Lagos): va primero. */
export const PILOTO = ['Región de La Araucanía', 'Región de Los Ríos', 'Región de Los Lagos'];

export const nombreCorto = (region: string) =>
  region.replace(/^Región (de |del )?/, '').replace(' del General Carlos Ibáñez del Campo', '').replace(' y Antártica Chilena', '')
    .replace('Libertador Bernardo ', '');
export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Región principal de un lugar (si la fuente da dos, la primera). */
/** Islas oceánicas (Juan Fernández, Rapa Nui, Desventuradas): a cientos de km del continente. Nunca se ofrecen
 *  como "cerca" ni en las listas de dónde ver un ave, salvo que estés ahí (Lucas: "acá y en Juan Fernández, ridículo"). */
export const esIsla = (l: Lugar) => (l.properties.centro?.[0] ?? -70) < -76;
/** Hasta dónde un lugar cuenta como "cerca de ti" (una salida de un día o un fin de semana). */
export const RADIO_CERCA_KM = 300;
/** Deja solo lo que de verdad está cerca: con ubicación, a menos de RADIO_CERCA_KM (si no hay nada, los 5 más cercanos
 *  del continente); sin ubicación, lo de tu región o, si no la diste, lo del sur. Nunca islas lejanas. Ordenado por cercanía. */
export function soloCerca<T>(lista: T[], lugarDe: (x: T) => Lugar, distancias: Map<string, number> | null | undefined, regiones: string[]): T[] {
  if (distancias) {
    const conKm = lista.map((x) => ({ x, km: distancias.get(lugarDe(x).properties.id) ?? Infinity })).filter((c) => c.km < Infinity).sort((a, b) => a.km - b.km);
    const cerca = conKm.filter((c) => c.km <= RADIO_CERCA_KM);
    return (cerca.length ? cerca : conKm.filter((c) => !esIsla(lugarDe(c.x)) || c.km <= RADIO_CERCA_KM).slice(0, 5)).map((c) => c.x);
  }
  return lista.filter((x) => !esIsla(lugarDe(x)) && regionesDe(lugarDe(x)).some((r) => regiones.includes(r)));
}

/**
 * Puntaje para sugerir dónde salir (docs/ORDEN_SUGERENCIAS.md). Como Merlin, se apoya en listas reales y no en clics:
 * todo se calcula en el teléfono, sin servidor ni rastreo.
 *  - 45 % cercanía (0 km = 1, 300 km = 0)
 *  - 30 % aves muy probables este mes que todavía no tienes (tope 12)
 *  - 15 % qué tan visitado es por pajareros (visitas con listas, escala log)
 *  - 10 % tiene foto (se entiende qué es antes de ir)
 * Islas lejanas fuera; lugares "dudosos" (pocas listas) pierden 0,2.
 */
export function puntajeSalida(l: Lugar, km: number | null, mes: number, vistas: Set<string>) {
  if (esIsla(l) && (km == null || km > RADIO_CERCA_KM)) return -1;
  const cerca = km == null ? 0.5 : Math.max(0, 1 - km / RADIO_CERCA_KM);
  const faltan = avesDelLugar(l.properties.id, mes).filter((a) => a.nivelMes === 'muy_probable' && !a.especie.sensible && !vistas.has(a.especie.id)).length;
  const sel = seleccionDe(l.properties.id);
  const visitado = Math.min(1, Math.log10(1 + (sel?.visitas ?? 0)) / 3); // 1000 visitas = 1
  const foto = fichas.get(l.properties.id)?.foto ? 1 : 0;
  return 0.45 * cerca + 0.3 * Math.min(1, faltan / 12) + 0.15 * visitado + 0.1 * foto - (sel?.evidencia === 'dudoso' ? 0.2 : 0);
}

/** "Cerca de ti" en Explorar: los 5 lugares más cercanos de cualquier tipo (parques, humedales y zonas) y los 3 parques con
 *  mejor puntaje, todo ordenado por km. Lucas, 27 dic: estaba en Calbuco, a pasos del humedal Caicaén, y solo salían parques a 40 km. */
export function paraSalirCerca(distancias: Map<string, number>, mes: number, vistas: Set<string>): Lugar[] {
  const km = (l: Lugar) => distancias.get(l.properties.id) ?? Infinity;
  const cand = soloCerca(lugaresVisibles, (l) => l, distancias, PILOTO);
  const cercanos = cand.slice(0, 5);
  const parques = cand.filter((l) => l.properties.tipo !== 'humedal' && !cercanos.includes(l))
    .map((l) => ({ l, p: puntajeSalida(l, km(l), mes, vistas) })).filter((x) => x.p >= 0)
    .sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.l);
  return [...cercanos, ...parques].sort((a, b) => km(a) - km(b));
}

export const regionDe = (l: Lugar) => l.properties.region.split(',')[0].trim();
export const regionPorSlug = (s: string) => REGIONES.find((r) => slug(r) === s);
export const regionesDe = (l: Lugar) => l.properties.region.split(',').map((r) => r.trim());
/** Lugares de una región. Un parque que cruza dos regiones aparece en las dos. */
export const lugaresDeRegion = (region: string) => lugaresVisibles.filter((l) => regionesDe(l).includes(region));
/** Para ordenar: destacados primero, después el puntaje de la selección (o cuántas aves tiene). */
export const puntaje = (l: Lugar) => {
  const s = seleccionDe(l.properties.id);
  return s ? (s.destacado ? 1e6 : 0) + s.puntaje : presenciaDe({ lugar: l.properties.id }).length;
};
export const esDestacado = (l: Lugar) => !!seleccionDe(l.properties.id)?.destacado;
/** Aves frecuentes (algún mes muy probables o a veces); si no hay selección, todas las registradas. */
export const avesFrecuentes = (l: Lugar) => seleccionDe(l.properties.id)?.especies_frecuentes ?? presenciaDe({ lugar: l.properties.id }).length;

// ---------- Aves de cada lugar ----------
const ORDEN: Record<Nivel, number> = { muy_probable: 0, a_veces: 1, rara: 2 };
const mejor = (niveles: (Nivel | null)[]) =>
  niveles.filter(Boolean).sort((a, b) => ORDEN[a as Nivel] - ORDEN[b as Nivel])[0] as Nivel | undefined;

export interface AveEnLugar { especie: Especie; nivelMes: Nivel | null; mejorNivel: Nivel; meses: number[] }

/** Todas las aves registradas en un lugar (cualquier mes), las más fáciles de ver primero. */
export function avesDelLugar(lugarId: string, mes: number): AveEnLugar[] {
  return presenciaDe({ lugar: lugarId })
    .map((p) => {
      const e = especie(p.especie);
      const m = mejor(p.porMes);
      if (!e || !m) return null;
      return {
        especie: e, nivelMes: p.porMes[mes - 1], mejorNivel: m,
        meses: p.porMes.map((n, i) => (n ? i + 1 : 0)).filter(Boolean),
      };
    })
    .filter((x): x is AveEnLugar => !!x)
    .sort((a, b) =>
      (a.nivelMes ? ORDEN[a.nivelMes] : 3) - (b.nivelMes ? ORDEN[b.nivelMes] : 3) ||
      ORDEN[a.mejorNivel] - ORDEN[b.mejorNivel] ||
      a.especie.nombre_comun.localeCompare(b.especie.nombre_comun, 'es'));
}

/** Dónde encontrar un ave: lugares donde se ha registrado, con sus meses. Solo a nivel de lugar. */
export function dondeVerAve(especieId: string) {
  return presenciaDe({ especie: especieId })
    .map((p) => {
      const l = lugar(p.lugar);
      const m = mejor(p.porMes);
      if (!l || !m || !esVisible(l)) return null;
      const meses = p.porMes.map((n, i) => (n ? i + 1 : 0)).filter(Boolean);
      const buenos = p.porMes.filter((n) => n === 'muy_probable').length;
      return { lugar: l, mejorNivel: m, meses, porMes: p.porMes, buenos };
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => ORDEN[a.mejorNivel] - ORDEN[b.mejorNivel] || b.buenos - a.buenos || b.meses.length - a.meses.length);
}

const idsDeLugares = (ls: Lugar[]) => {
  const set = new Set<string>();
  for (const l of ls) for (const p of presenciaDe({ lugar: l.properties.id })) if (p.porMes.some(Boolean)) set.add(p.especie);
  return set;
};
const cacheRegion = new Map<string, Set<string>>();
export function especiesDeRegion(region: string) {
  if (!cacheRegion.has(region)) cacheRegion.set(region, idsDeLugares(lugaresDeRegion(region)));
  return cacheRegion.get(region)!;
}

// ---------- Colecciones de aves ----------
export interface Coleccion { id: string; titulo: string; detalle: string; fuente: string; ids: () => Set<string> }

const MARINAS = new Set([
  'Spheniscidae', 'Diomedeidae', 'Procellariidae', 'Hydrobatidae', 'Oceanitidae', 'Pelecanoididae', 'Sulidae',
  'Phalacrocoracidae', 'Pelecanidae', 'Laridae', 'Stercorariidae', 'Fregatidae', 'Phaethontidae', 'Haematopodidae', 'Chionidae',
]);
/** Calcula una sola vez y guarda (las listas no cambian mientras la app está abierta). */
const unaVez = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const porFiltro = (f: (e: Especie) => boolean) => unaVez(() => new Set(especies.filter(f).map((e) => e.id)));
const union = (regiones: string[]) => unaVez(() => {
  const s = new Set<string>();
  regiones.forEach((r) => especiesDeRegion(r).forEach((id) => s.add(id)));
  return s;
});

export const COLECCIONES: Coleccion[] = [
  { id: 'sur', titulo: 'Aves del sur', detalle: 'Las que se ven en La Araucanía, Los Ríos y Los Lagos', fuente: 'Registros en esas tres regiones desde el año 2000 (GBIF, docs/ZONA_PILOTO.md)', ids: porFiltro((e) => !!e.zona_piloto) },
  { id: 'endemicas', titulo: 'Solo existen en Chile', detalle: 'Aves endémicas: no viven en ningún otro país del mundo', fuente: 'Lista de especies (MMA y Wikidata)', ids: porFiltro((e) => e.endemica === true) },
  { id: 'patagonia', titulo: 'Aves de la Patagonia', detalle: 'Aysén y Magallanes', fuente: 'Registros en los parques de esas regiones (GBIF)', ids: union(['Región de Aysén del General Carlos Ibáñez del Campo', 'Región de Magallanes y Antártica Chilena']) },
  { id: 'marinas', titulo: 'Aves de mar y costa', detalle: 'Pingüinos, albatros, gaviotas, piqueros, cormoranes y más', fuente: 'Según la familia de cada ave', ids: porFiltro((e) => MARINAS.has(e.familia ?? '')) },
  { id: 'verano', titulo: 'Llegan en verano', detalle: 'Migratorias que pasan el verano en Chile', fuente: 'Meses con registros en Chile (GBIF)', ids: porFiltro((e) => e.estatus === 'visitante_estival') },
  { id: 'amenazadas', titulo: 'Amenazadas', detalle: 'En peligro crítico, en peligro o vulnerables en Chile. Míralas siempre de lejos', fuente: 'Clasificación de especies (MMA)', ids: porFiltro((e) => ['CR', 'EN', 'VU'].includes(e.conservacion.chile?.categoria ?? '')) },
  { id: 'altiplano', titulo: 'Aves del norte grande', detalle: 'Arica y Parinacota, Tarapacá y Antofagasta', fuente: 'Registros en los parques de esas regiones (GBIF)', ids: union(['Región de Arica y Parinacota', 'Región de Tarapacá', 'Región de Antofagasta']) },
];
// ---------- Tipos de ave (según su familia, dato de GBIF) ----------
const familias = (...f: string[]) => { const s = new Set(f); return porFiltro((e) => s.has(e.familia ?? '')); };
const T = (id: string, titulo: string, detalle: string, ...f: string[]): Coleccion =>
  ({ id: `tipo-${id}`, titulo, detalle, fuente: `Según la familia de cada ave (GBIF): ${f.join(', ')}`, ids: familias(...f) });
export const TIPOS: Coleccion[] = [
  T('pajaros', 'Pájaros', 'Chucao, rayadito, zorzal, chincol, golondrinas y más',
    'Tyrannidae', 'Furnariidae', 'Thraupidae', 'Hirundinidae', 'Rhinocryptidae', 'Icteridae', 'Fringillidae', 'Mimidae', 'Motacillidae',
    'Turdidae', 'Cotingidae', 'Troglodytidae', 'Passerellidae', 'Passeridae'),
  T('rapaces', 'Rapaces y búhos', 'Águilas, halcones, cóndor, jotes, búhos y lechuzas',
    'Accipitridae', 'Falconidae', 'Cathartidae', 'Pandionidae', 'Strigidae', 'Tytonidae'),
  T('patos', 'Patos, cisnes y taguas', 'Patos, cisnes, caiquenes, taguas y blanquillos', 'Anatidae', 'Podicipedidae', 'Rallidae'),
  T('garzas', 'Garzas, bandurrias y flamencos', 'Aves de patas largas de humedales y lagunas', 'Ardeidae', 'Threskiornithidae', 'Phoenicopteridae'),
  T('playeras', 'Aves playeras', 'Chorlos, playeros, pilpilenes y perdicitas',
    'Scolopacidae', 'Charadriidae', 'Recurvirostridae', 'Thinocoridae', 'Burhinidae', 'Pluvianellidae', 'Rostratulidae', 'Haematopodidae', 'Chionidae'),
  T('marinas', 'Aves marinas', 'Pingüinos, albatros, petreles, gaviotas, piqueros y cormoranes',
    'Spheniscidae', 'Diomedeidae', 'Procellariidae', 'Hydrobatidae', 'Oceanitidae', 'Pelecanoididae', 'Sulidae', 'Phalacrocoracidae',
    'Pelecanidae', 'Laridae', 'Stercorariidae', 'Fregatidae', 'Phaethontidae'),
  T('picaflores', 'Picaflores y vencejos', 'Las más chicas y rápidas', 'Trochilidae', 'Apodidae'),
  T('loros', 'Loros y palomas', 'Cachañas, choroyes, tórtolas y torcazas', 'Psittacidae', 'Columbidae'),
  T('carpinteros', 'Carpinteros y martín pescador', 'Carpintero negro, pitío, carpinterito y martín pescador', 'Picidae', 'Alcedinidae'),
  T('perdices', 'Perdices, codornices y ñandú', 'Aves que caminan más de lo que vuelan', 'Tinamidae', 'Odontophoridae', 'Phasianidae', 'Rheidae'),
  T('otras', 'Otras aves', 'Cuclillos, gallinas ciegas y más', 'Cuculidae', 'Caprimulgidae'),
];
export const coleccion = (id: string) => COLECCIONES.find((c) => c.id === id) ?? TIPOS.find((c) => c.id === id);

// ---------- Para la portada ----------
const cacheLugaresMes = new Map<string, number>();
/** En cuántos lugares del sur es muy probable ver el ave este mes. */
export function lugaresDelSurEsteMes(especieId: string, mes: number) {
  const k = `${especieId}-${mes}`;
  if (!cacheLugaresMes.has(k)) {
    cacheLugaresMes.set(k, presenciaDe({ especie: especieId }).filter((p) => {
      const l = lugar(p.lugar);
      return l && regionesDe(l).some((r) => PILOTO.includes(r)) && p.porMes[mes - 1] === 'muy_probable';
    }).length);
  }
  return cacheLugaresMes.get(k)!;
}

/** Aves del sur fáciles de ver este mes, con foto (las más repartidas primero). */
export function avesParaVerAhora(mes: number, cuantas = 10) {
  return especies
    .filter((e) => e.zona_piloto && e.foto)
    .map((e) => ({ e, n: lugaresDelSurEsteMes(e.id, mes) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, cuantas)
    .map((x) => x.e);
}

/** Aves muy probables este mes en lugares a menos de `km` de ti (las que están en más lugares cercanos primero). */
export function avesCercaEsteMes(distancias: Map<string, number>, mes: number, km = 50, cuantas = 10) {
  const cuenta = new Map<string, number>();
  distancias.forEach((d, lugarId) => {
    const l = lugar(lugarId);
    if (d > km || !l || !esVisible(l)) return;
    for (const p of presenciaDe({ lugar: lugarId })) if (p.porMes[mes - 1] === 'muy_probable') cuenta.set(p.especie, (cuenta.get(p.especie) ?? 0) + 1);
  });
  return [...cuenta].map(([id, n]) => ({ e: especie(id), n })).filter((x): x is { e: Especie; n: number } => !!x.e?.foto)
    .sort((a, b) => b.n - a.n).slice(0, cuantas).map((x) => x.e);
}

/** Ave con foto que representa una colección (la registrada en más lugares). `usadas` evita repetir la misma foto en dos colecciones. */
export function aveDePortada(ids: Set<string>, usadas?: Set<string>) {
  const e = [...ids].map((id) => especie(id)).filter((x): x is Especie => !!x?.foto && !usadas?.has(x.id))
    .sort((a, b) => presenciaDe({ especie: b.id }).length - presenciaDe({ especie: a.id }).length)[0];
  if (e) usadas?.add(e.id);
  return e;
}

/** Lugar con foto que representa una región (parques primero, luego los con más aves). */
const cachePortada = new Map<string, Lugar | undefined>();
export function lugarDePortada(region: string) {
  if (!cachePortada.has(region)) cachePortada.set(region, lugarDePortadaSinCache(region));
  return cachePortada.get(region);
}
// Portadas elegidas a mano cuando la automática no representa la región (Lucas, 17 dic: La Araucanía salía con un salar).
const PORTADA_REGION: Record<string, string> = { 'Región de La Araucanía': 'parque-nacional-conguillio' };
function lugarDePortadaSinCache(region: string) {
  const elegido = PORTADA_REGION[region];
  if (elegido) { const l = lugaresDeRegion(region).find((x) => x.properties.id === elegido); if (l) return l; }
  return lugaresDeRegion(region).filter((l) => fichaLugar(l.properties.id)?.foto)
    .sort((a, b) => Number(b.properties.tipo === 'parque') - Number(a.properties.tipo === 'parque') ||
      presenciaDe({ lugar: b.properties.id }).length - presenciaDe({ lugar: a.properties.id }).length)[0];
}

/** Lugares de la zona piloto: primero los con foto, después los con más aves registradas. */
let cacheSur: Lugar[] | null = null;
export function lugaresDelSur() {
  if (!cacheSur) {
    cacheSur = lugaresVisibles.filter((l) => regionesDe(l).some((r) => PILOTO.includes(r)))
      .sort((a, b) => Number(!!fichaLugar(b.properties.id)?.foto) - Number(!!fichaLugar(a.properties.id)?.foto) || puntaje(b) - puntaje(a));
  }
  return cacheSur;
}


/** Provincia dentro de Los Lagos, a partir de la subzona de la selección de lugares. */
/** Provincia de Los Lagos (Osorno, Llanquihue, Chiloé, Palena). Chiloé y Patagonia Verde (= Palena) vienen de la selección; el resto se aproxima por latitud. */
export const subzonaDe = (l: Lugar) => {
  const z = seleccionDe(l.properties.id)?.subzona ?? null;
  if (z === 'Chiloé') return 'Chiloé';
  if (z === 'Patagonia Verde') return 'Palena';
  if (!/Los Lagos/.test(l.properties.region)) return z;
  // Resto de Los Lagos: provincia aproximada por la ubicación del centro del lugar.
  const [lon, lat] = l.properties.centro;
  if (lat < -41.78 && lon < -73.3) return 'Chiloé';
  if (lat < -41.85) return 'Palena';
  if (lat > -41.0) return 'Osorno';
  return 'Llanquihue';
};

/** Para cada ave probable este mes (muy probable o a veces): el lugar visible más cercano donde verla y a cuántos km.
 *  Ordenadas de la más cercana a la más lejana. Solo a nivel de lugar, nunca un punto exacto. */
export function avesMasCercanas(distancias: Map<string, number>, mes: number) {
  const mejor = new Map<string, { km: number; lugar: Lugar; nivel: Nivel }>();
  for (const l of lugaresVisibles) {
    const km = distancias.get(l.properties.id);
    if (km == null || km > RADIO_CERCA_KM) continue;
    for (const p of presenciaDe({ lugar: l.properties.id })) {
      const nivel = p.porMes[mes - 1];
      if (nivel !== 'muy_probable' && nivel !== 'a_veces') continue;
      const ya = mejor.get(p.especie);
      if (!ya || km < ya.km - 0.01 || (Math.abs(km - ya.km) <= 0.01 && nivel === 'muy_probable')) mejor.set(p.especie, { km, lugar: l, nivel });
    }
  }
  return [...mejor].map(([id, x]) => ({ e: especie(id), ...x }))
    .filter((x): x is typeof x & { e: Especie } => !!x.e)
    .sort((a, b) => a.km - b.km || Number(b.nivel === 'muy_probable') - Number(a.nivel === 'muy_probable'));
}

/** Foto de reemplazo para un lugar sin foto: un ave muy probable ahí este mes (nunca una sensible o amenazada). */
const portadas = new Map<string, Especie | null>();
const portadasUsadas = new Set<string>();
export function aveDePortadaDeLugar(lugarId: string): Especie | null {
  if (!portadas.has(lugarId)) {
    // Cada lugar con un ave distinta: así los humedales sin foto no muestran todos el mismo chincol.
    const todas = avesDelLugar(lugarId, mesActual()).filter((a) => a.especie.foto && !a.especie.sensible);
    const libres = todas.filter((a) => !portadasUsadas.has(a.especie.id));
    // Primero un ave segura de ese lugar (sale en 25 % o más de sus listas): Coihuín salía con un chercán y no con un ave de playa.
    const seguras = seleccionDe(lugarId)?.aves_seguras_ids ?? [];
    const segura = seguras.map((id) => libres.find((a) => a.especie.id === id && a.nivelMes === 'muy_probable')).find(Boolean);
    const e = (segura ?? libres.find((a) => a.nivelMes === 'muy_probable') ?? libres[0] ?? todas[0])?.especie ?? null;
    if (e) portadasUsadas.add(e.id);
    portadas.set(lugarId, e);
  }
  return portadas.get(lugarId)!;
}
