// Punto único de acceso a los datos. Hoy carga datos de EJEMPLO (falsos);
// cuando estén listos los datos reales, solo se cambian estas tres líneas.
import especiesJson from './ejemplo/especies.json';
import lugaresJson from './ejemplo/lugares.json';
import presenciaJson from './ejemplo/presencia.json';
import type { ArchivoEspecies, ColeccionLugares, Nivel, Presencia } from './tipos';

export const DATOS_DE_EJEMPLO = true;

export const especies = (especiesJson as ArchivoEspecies).especies;
export const lugares = (lugaresJson as unknown as ColeccionLugares).features;
export const coleccionLugares = lugaresJson as unknown as ColeccionLugares;
const presencia = presenciaJson as Presencia[];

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
