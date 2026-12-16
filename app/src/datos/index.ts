// Punto único de acceso a los datos. Son los datos reales de datos/procesados/,
// copiados a src/datos/reales/ por scripts/preparar-datos.js (npm install o npm run datos).
import seleccionJson from './reales/lugares_seleccion.json';
import especiesJson from './reales/especies.json';
import lugaresJson from './reales/lugares.json';
import zonasJson from './reales/zonas.json';
import presenciaJson from './reales/presencia.json';
import textosJson from './reales/textos.json';
import { FOTOS, PROPORCION } from './reales/fotos.generado';
import type { ArchivoEspecies, ColeccionLugares, Lugar, Nivel, Presencia, SeleccionLugar, TextoAve } from './tipos';

export const DATOS_DE_EJEMPLO = false;
/** En lugares más chicos que esto no se muestran especies amenazadas (igual que
 * herramientas/calcular_presencia.py, SENSIBLE_MIN_HA). Ver docs/ZONAS_AVES.md. */
export const SENSIBLE_MIN_HA = 1000;
/** Aves con registros en la zona piloto (La Araucanía, Los Ríos y Los Lagos). */
export const especiesDelSur = () => especies.filter((e) => e.zona_piloto);

// 7 aves no tienen nombre común con fuente abierta: se muestra su nombre científico (no se inventa uno).
export const especies = (especiesJson as ArchivoEspecies).especies.map((e) => ({
  ...e,
  nombre_comun: e.nombre_comun || e.nombre_cientifico,
})).sort((a, b) =>
  a.nombre_comun.localeCompare(b.nombre_comun, 'es'),
);
// Áreas protegidas del Estado (SNASPE, BCN) + humedales y zonas de la zona piloto (OpenStreetMap).
const todos = [
  ...(lugaresJson as unknown as ColeccionLugares).features,
  ...(zonasJson as unknown as ColeccionLugares).features,
];
export const lugares = [...todos].sort((a, b) =>
  a.properties.nombre.localeCompare(b.properties.nombre, 'es'),
);
// Lugares que se muestran en listas y mapa: los chicos o con pocos datos quedan fuera (docs/LUGARES_SELECCION.md).
const seleccion = new Map((seleccionJson as { lugares: SeleccionLugar[] }).lugares.map((s) => [s.lugar, s]));
export const seleccionDe = (id: string) => seleccion.get(id);
export const esVisible = (l: Lugar) => seleccion.size === 0 || seleccion.get(l.properties.id)?.mostrar !== false;
export const lugaresVisibles = lugares.filter(esVisible);
export const coleccionLugares: ColeccionLugares = { type: 'FeatureCollection', features: todos.filter(esVisible) };
const presencia = presenciaJson as Presencia[];
/** false mientras no llegue la Tarea 4 (qué aves hay en cada lugar y mes). */
export const HAY_PRESENCIA = presencia.length > 0;
const presenciaPorLugar = new Map<string, Presencia[]>();
const presenciaPorEspecie = new Map<string, Presencia[]>();
for (const p of presencia) {
  if (!presenciaPorLugar.has(p.lugar)) presenciaPorLugar.set(p.lugar, []);
  presenciaPorLugar.get(p.lugar)!.push(p);
  if (!presenciaPorEspecie.has(p.especie)) presenciaPorEspecie.set(p.especie, []);
  presenciaPorEspecie.get(p.especie)!.push(p);
}
export const presenciaDe = (q: { lugar?: string; especie?: string }) =>
  (q.lugar ? presenciaPorLugar.get(q.lugar) : presenciaPorEspecie.get(q.especie ?? '')) ?? [];
export const fuenteTextos = (textosJson as { fuente: { licencia: string; licencia_url: string } }).fuente;
const textosPorId = new Map((textosJson as { textos: TextoAve[] }).textos.map((t) => [t.id, t]));
export const textoDe = (id: string) => textosPorId.get(id);

/** Quita tildes y mayúsculas para buscar. */
export const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function buscarEspecies(q: string) {
  const n = normalizar(q.trim());
  if (!n) return especies;
  return especies.filter((e) =>
    [e.nombre_comun, e.nombre_cientifico, ...(e.otros_nombres ?? [])].some((x) => normalizar(x).includes(n)));
}
export function buscarLugares(q: string) {
  const n = normalizar(q.trim());
  return n ? lugaresVisibles.filter((l) => normalizar(l.properties.nombre).includes(n)) : lugaresVisibles;
}

const especiesPorId = new Map(especies.map((e) => [e.id, e]));
const lugaresPorId = new Map(lugares.map((l) => [l.properties.id, l]));

export const especie = (id: string) => especiesPorId.get(id);
export const lugar = (id: string) => lugaresPorId.get(id);

const ORDEN: Record<Nivel, number> = { muy_probable: 0, a_veces: 1, rara: 2 };

export const TEXTO_NIVEL: Record<Nivel, string> = {
  muy_probable: 'Muy probable',
  a_veces: 'A veces',
  rara: 'Rara',
};

export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** Mes actual, 1 a 12. */
export const mesActual = () => new Date().getMonth() + 1;

/** Aves de un lugar en un mes, de más a menos probable. */
export function avesDelMes(lugarId: string, mes: number) {
  return presencia
    .filter((p) => p.lugar === lugarId && p.porMes[mes - 1])
    .map((p) => ({ especie: especiesPorId.get(p.especie)!, nivel: p.porMes[mes - 1] as Nivel }))
    .filter((x) => x.especie)
    .sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel] || a.especie.nombre_comun.localeCompare(b.especie.nombre_comun, 'es'));
}

/** Lugares donde se puede ver un ave en un mes (solo a nivel de lugar, nunca coordenadas). */
export function lugaresDeAve(especieId: string, mes: number) {
  return presencia
    .filter((p) => p.especie === especieId && p.porMes[mes - 1])
    .map((p) => ({ lugar: lugaresPorId.get(p.lugar)!, nivel: p.porMes[mes - 1] as Nivel }))
    .filter((x) => x.lugar)
    .sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel]);
}

export function nivelEn(lugarId: string | null, especieId: string, mes: number): Nivel | null {
  if (!lugarId) return null;
  const p = presencia.find((x) => x.lugar === lugarId && x.especie === especieId);
  return p?.porMes[mes - 1] ?? null;
}

/** Imagen del ave para <Image>: la foto incluida en la app, o una dirección web. */
/** Ancho / alto de la foto del ave (sin dato si no hay foto). */
export const proporcionFoto = (id: string): number | undefined => PROPORCION[id];

export function fuenteFoto(e: { id: string; foto?: { archivo: string } | null }) {
  if (FOTOS[e.id]) return FOTOS[e.id];
  const a = e.foto?.archivo;
  return a && /^https?:/.test(a) ? { uri: a } : undefined;
}
