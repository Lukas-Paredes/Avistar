// Idioma de la app: español (base) o inglés. Los textos de la app se escriben en español y se traducen
// al dibujarse (componente Text, títulos y etiquetas) con el diccionario en.json, escrito por nosotros.
// Con plantillas: "Foto de {x}" calza con "Foto de Chucao" y conserva lo variable.
import en from './en.json';

export type Idioma = 'es' | 'en';
export type PreferenciaIdioma = 'auto' | Idioma;

let actual: Idioma = 'es';
export const idioma = () => actual;
export const enIngles = () => actual === 'en';

/** Idioma del teléfono: inglés si el sistema está en inglés; cualquier otro, español. */
export function idiomaDelTelefono(): Idioma {
  try {
    const l = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    return l.toLowerCase().startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

const DICC = en as Record<string, string>;
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Plantilla = { re: RegExp; en: string };
let plantillas: Plantilla[] | null = null;
function armarPlantillas() {
  plantillas = Object.entries(DICC)
    .filter(([k]) => k.includes('{x}'))
    .sort((a, b) => b[0].length - a[0].length)
    .map(([k, v]) => ({ re: new RegExp('^' + k.split('{x}').map(escapar).join('([\\s\\S]+?)') + '$'), en: v }));
  return plantillas;
}

const cache = new Map<string, string>();
function traducir(s: string): string {
  const ex = DICC[s];
  if (ex !== undefined) return ex;
  for (const p of plantillas ?? armarPlantillas()) {
    const m = p.re.exec(s);
    if (!m) continue;
    let i = 1;
    return p.en.replace(/\{x\}/g, () => {
      const v = m[i++] ?? '';
      const ex = DICC[v] ?? DICC[v.toLowerCase()]?.toLowerCase() ?? DICC[v.charAt(0).toUpperCase() + v.slice(1)]?.toLowerCase();
      // Lo variable puede ser otra frase de la app ("35 aves"): se traduce igual, siempre es más corta.
      return ex ?? (v.length < s.length ? traducir(v) : v);
    });
  }
  return s;
}

/** Traduce un texto de la app al idioma elegido. En español lo devuelve igual. */
export function t(s: string): string;
export function t(s: string | undefined | null): string | undefined;
export function t(s: string | undefined | null) {
  if (s == null || actual === 'es' || !s) return s ?? undefined;
  const c = cache.get(s);
  if (c !== undefined) return c;
  const ini = s.match(/^\s*/)![0];
  const fin = s.match(/\s*$/)![0];
  const nucleo = s.trim();
  const r = nucleo ? ini + traducir(nucleo) + fin : s;
  cache.set(s, r);
  return r;
}

/** Traduce los hijos de un Text: si todos son texto o números, prueba la frase entera; si no, pieza por pieza. */
export function tHijos(hijos: unknown): unknown {
  if (actual === 'es') return hijos;
  if (typeof hijos === 'string') return t(hijos);
  if (!Array.isArray(hijos)) return hijos;
  if (hijos.every((h) => typeof h === 'string' || typeof h === 'number')) {
    const junto = hijos.join('');
    const tr = t(junto);
    if (tr !== junto) return tr;
  }
  return hijos.map((h) => (typeof h === 'string' ? t(h) : h));
}

const MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const mesesLargos = () => (actual === 'en' ? MESES_EN : MESES_ES);
export const mesesCortos = () =>
  actual === 'en' ? MESES_EN.map((m) => m.slice(0, 3)) : ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const localeFechas = () => (actual === 'en' ? 'en-GB' : 'es-CL');

const oyentes: ((i: Idioma) => void)[] = [];
/** Los datos (nombres de aves, meses) se cambian aquí, antes de volver a dibujar la app. */
export function alCambiarIdioma(f: (i: Idioma) => void) {
  oyentes.push(f);
}
export function fijarIdioma(i: Idioma) {
  if (i === actual) return;
  actual = i;
  cache.clear();
  for (const f of oyentes) f(i);
}
