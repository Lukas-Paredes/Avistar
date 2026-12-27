// "¿Qué ave es? Por foto" (beta): junta lo que ve el modelo con lo que se sabe del lugar y el mes.
// El modelo solo sugiere; siempre se muestran 3 para que la persona compare la foto y escuche el canto.
import { especie, especies, presenciaDe } from '.';
import type { Especie, Nivel } from './tipos';
import meta from './modeloFoto.json';

export const AVES_MODELO: string[] = meta.aves;
export const PRECISION = meta.precision as { top1: number; top3: number; fotos_prueba: number };

// Cuánto pesa lo que se sabe del lugar este mes. Nunca es cero: los registros del lugar pueden estar incompletos.
const PESO_NIVEL: Record<Nivel, number> = { muy_probable: 1, a_veces: 0.7, rara: 0.4 };
// 0,35 y no menos: hay aves comunes con pocos registros por cambios de nombre en GBIF (el tiuque, por ejemplo).
const SIN_REGISTRO_AQUI = 0.35;
const FUERA_DE_TEMPORADA = 0.5;

export type Sugerencia = { especie: Especie; puntaje: number; nivel: Nivel | null };
export type Confianza = 'alta' | 'media' | 'baja';

export function sugerir(prob: number[], lugarId: string | null, mes: number): { lista: Sugerencia[]; confianza: Confianza } {
  const aqui = new Map<string, Nivel | null>();
  if (lugarId) for (const p of presenciaDe({ lugar: lugarId })) aqui.set(p.especie, p.porMes[mes - 1]);
  const lista: Sugerencia[] = [];
  AVES_MODELO.forEach((id, k) => {
    const e = especie(id);
    if (!e) return;
    const nivel = aqui.get(id) ?? null;
    let peso = 1;
    if (lugarId) peso = nivel ? PESO_NIVEL[nivel] : SIN_REGISTRO_AQUI;
    else if (e.meses_presente?.length && !e.meses_presente.includes(mes)) peso = FUERA_DE_TEMPORADA;
    lista.push({ especie: e, puntaje: (prob[k] ?? 0) * peso, nivel });
  });
  const suma = lista.reduce((s, x) => s + x.puntaje, 0) || 1;
  lista.forEach((x) => { x.puntaje /= suma; });
  lista.sort((a, b) => b.puntaje - a.puntaje);
  const p1 = lista[0]?.puntaje ?? 0;
  return { lista: lista.slice(0, 3), confianza: p1 >= 0.6 ? 'alta' : p1 >= 0.3 ? 'media' : 'baja' };
}

export const cuantasConoce = () => AVES_MODELO.filter((id) => especies.some((e) => e.id === id)).length;
