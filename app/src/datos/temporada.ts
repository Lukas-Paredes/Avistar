// Aves que llegan y que se despiden, según los meses en que se registran en Chile (especies.json, meses_presente).
// Solo aves que van y vienen (visitantes de verano o de invierno), del sur, con foto y nunca sensibles.
import { especies } from './index';
import type { Especie } from './tipos';

const prev = (m: number) => (m === 1 ? 12 : m - 1);
const next = (m: number) => (m === 12 ? 1 : m + 1);
const deTemporada = (e: Especie) => (e.estatus === 'visitante_estival' || e.estatus === 'visitante_invernal')
  && (e.zona_piloto === 'habitual' || e.zona_piloto === 'ocasional') && !!e.foto && !e.sensible && !!e.meses_presente;

/** Llegaron este mes: están este mes y no el anterior. */
export const llegadas = (mes: number) => especies.filter((e) => deTemporada(e) && e.meses_presente!.includes(mes) && !e.meses_presente!.includes(prev(mes)));
/** Se van pronto: están este mes y no el siguiente. */
export const despedidas = (mes: number) => especies.filter((e) => deTemporada(e) && e.meses_presente!.includes(mes) && !e.meses_presente!.includes(next(mes)));
/** Todas las de temporada que están este mes. */
export const deTemporadaEn = (mes: number) => especies.filter((e) => deTemporada(e) && e.meses_presente!.includes(mes));

/** Número de semana del año (cambia cada lunes), para que la portada rote cada semana. */
export function semana(d = new Date()) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dia = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dia);
  const inicio = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x.getTime() - inicio.getTime()) / 864e5 + 1) / 7);
}

/** "Este mes": una sola hoja según la estación. Verano: las que llegaron (estivales, habituales del sur).
 *  Marzo-abril: las que se van. Resto del año: las de todo el año más fáciles de ver ahora. */
export function hojaDelMes(mes: number, deTodoElAno: () => Especie[]): { titulo: string; frase: string; aves: Especie[] } {
  const estivales = especies.filter((e) => e.estatus === 'visitante_estival' && e.zona_piloto === 'habitual' && e.foto && !e.sensible && e.meses_presente?.includes(mes));
  if (estivales.length >= 4 && [3, 4].includes(mes)) return { titulo: 'Se van en marzo', frase: 'Últimas semanas para verlas antes de que viajen al norte.', aves: estivales };
  if (estivales.length >= 4) return { titulo: 'Llegaron con el verano', frase: 'Están hasta marzo y después se van.', aves: estivales };
  return { titulo: 'Las de todo el año', frase: 'Viven aquí siempre: las más fáciles de ver este mes.', aves: deTodoElAno().slice(0, 12) };
}
