// Identidad visual (docs/IDENTIDAD.md, aprobada por Lucas el 16 dic 2026).
// Plumajes sacados de aves de Chile: Siete colores (por defecto), Chucao, Carpintero negro y Noche de cóndor
// (modo oscuro). Todos disponibles desde el inicio. El elegido se guarda en el teléfono.
export type IdTema = 'siete' | 'carpintero' | 'cisne' | 'chucao' | 'noche';

export interface Tema {
  id: IdTema;
  nombre: string;
  lugar: string;
  /** Ave de la que sale la paleta (su foto va en "Elige tus colores"). */
  ave: string;
  /** Ave que hay que anotar para activarla (null = disponible siempre). */
  activaCon: string | null;
  osc: string;
  acento: string;
  acentoTexto: string;
  acentoClaro: string;
  fondo: string;
  tarjeta: string;
  texto: string;
  textoSuave: string;
  linea: string;
  riel: string;
  ok: string;
  plumaje: string[];
}

export const TEMAS: Record<IdTema, Tema> = {
  siete: {
    id: 'siete', nombre: 'Siete colores', lugar: 'Los totorales del sur', ave: 'tachuris-rubrigastra', activaCon: null,
    osc: '#1E2B57', acento: '#F2D044', acentoTexto: '#1E2B57', acentoClaro: '#F2D044',
    fondo: '#F8F7F2', tarjeta: '#FFFFFF', texto: '#151A2E', textoSuave: '#545A6B', linea: '#E3E2DA', riel: '#868F83', ok: '#1B6B4F',
    plumaje: ['#1E2B57', '#3B5BA5', '#6E7A22', '#7F8A22', '#D4A800', '#E98B2A', '#D2452D'],
  },
  carpintero: {
    id: 'carpintero', nombre: 'Carpintero negro', lugar: 'Cresta roja del bosque de lenga', ave: 'campephilus-magellanicus', activaCon: null,
    osc: '#17171A', acento: '#C8202F', acentoTexto: '#FFFFFF', acentoClaro: '#FF8A80',
    fondo: '#F7F6F4', tarjeta: '#FFFFFF', texto: '#141416', textoSuave: '#55565C', linea: '#E4E3E0', riel: '#86868C', ok: '#1B6B4F',
    plumaje: ['#17171A', '#3A3A40', '#6E6E76', '#9A9AA2', '#E85A4F', '#C8202F', '#8E1420'],
  },
  cisne: {
    id: 'cisne', nombre: 'Cisne de cuello negro', lugar: 'Los ríos y humedales de Valdivia y Llanquihue', ave: 'cygnus-melancoryphus', activaCon: null,
    osc: '#0E2233', acento: '#D7263D', acentoTexto: '#FFFFFF', acentoClaro: '#FF9AA2',
    fondo: '#F5F8FA', tarjeta: '#FFFFFF', texto: '#101C26', textoSuave: '#4E5B66', linea: '#DFE6EB', riel: '#84909A', ok: '#1B6B4F',
    plumaje: ['#101418', '#1D4466', '#2F6690', '#6F97B5', '#9AAFBF', '#D7263D', '#8C1C2B'],
  },
  chucao: {
    id: 'chucao', nombre: 'Chucao', lugar: 'El bosque húmedo de Chiloé', ave: 'scelorchilus-rubecula', activaCon: null,
    osc: '#3A2A20', acento: '#E08A55', acentoTexto: '#2A1C14', acentoClaro: '#F0B48A',
    fondo: '#F8F4EF', tarjeta: '#FFFFFF', texto: '#21170F', textoSuave: '#5F544B', linea: '#E8E0D7', riel: '#8A857A', ok: '#1B6B4F',
    plumaje: ['#3A2A20', '#6B4A33', '#8A5A3A', '#B8502A', '#E08A55', '#7C8590', '#6B7580'],
  },
  noche: {
    id: 'noche', nombre: 'Noche de cóndor', lugar: 'Modo oscuro, siempre disponible', ave: 'vultur-gryphus', activaCon: null,
    osc: '#26272C', acento: '#F4F1EA', acentoTexto: '#141416', acentoClaro: '#F2B4A0',
    fondo: '#111214', tarjeta: '#1C1D21', texto: '#F2F1EE', textoSuave: '#B3B3BA', linea: '#2C2D33', riel: '#6E7078', ok: '#6FD3A5',
    plumaje: ['#F4F1EA', '#C9C6BF', '#8E8C88', '#5E5D5A', '#B9524A', '#F2B4A0', '#E0DDD6'],
  },
};
/** Plumajes en el orden de "Elige tu plumaje" (decisión de Lucas, 16 dic: los 4 disponibles desde el inicio).
 * El cisne queda definido pero fuera de la app por ahora. */
export const ORDEN_TEMAS: IdTema[] = ['siete', 'chucao', 'carpintero', 'noche'];

/** Mezcla un color con blanco (p = cuánto del color queda). */
const aclarar = (hex: string, p: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * p + 255 * (1 - p)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Colores en uso. Se cambian con aplicarTema() y la app se vuelve a dibujar entera. */
export const color = {
  fondo: '', tarjeta: '', texto: '', textoSuave: '',
  /** Realce sobre el fondo: títulos de cabecera, íconos, texto de botones secundarios. */
  bosque: '',
  /** Superficie de marca con texto blanco (franja de portada, etiquetas sobre foto). */
  osc: '',
  /** Chip y pestaña activos (fondo) y su texto. */
  activo: '', activoTexto: '',
  /** osc muy claro, para fondos de íconos y chips suaves. */
  bosqueClaro: '',
  /** Texto de realce sobre fondo claro (legible, 4.5:1). */
  tierra: '',
  silueta: '#B9B4AA',
  /** Divisores. */
  borde: '',
  riel: '',
  aviso: '#FFF4D6',
  acento: '', acentoTexto: '', acentoClaro: '', ok: '',
  plumaje: [] as string[],
};
export let temaActual: Tema = TEMAS.siete;

export function aplicarTema(id: IdTema) {
  const t = TEMAS[id];
  temaActual = t;
  const noche = id === 'noche';
  Object.assign(color, {
    fondo: t.fondo, tarjeta: t.tarjeta, texto: t.texto, textoSuave: t.textoSuave,
    bosque: noche ? t.acento : t.osc, osc: t.osc,
    activo: noche ? t.acento : t.osc, activoTexto: noche ? t.acentoTexto : '#FFFFFF',
    bosqueClaro: noche ? '#2C2D33' : aclarar(t.osc, 0.12),
    tierra: ({ siete: '#3B5BA5', carpintero: '#C8202F', cisne: '#1D4466', chucao: '#8A4A26', noche: '#F2B4A0' } as const)[id],
    silueta: noche ? '#3A3B41' : '#B9B4AA',
    aviso: noche ? '#2C2D33' : '#FFF4D6',
    borde: t.linea, riel: t.riel, acento: t.acento, acentoTexto: t.acentoTexto, acentoClaro: t.acentoClaro, ok: t.ok,
    plumaje: t.plumaje,
  });
  nivelColor.muy_probable = t.ok;
  nivelColor.a_veces = noche ? '#C9C6BF' : '#5B6E2E';
  nivelColor.rara = noche ? '#F2B4A0' : '#8A4B12';
}
export const nivelColor = {
  muy_probable: '#1B6B4F',
  a_veces: '#5B6E2E',
  rara: '#8A4B12',
};
aplicarTema('siete');

/** Letras: Dosis (cartel de parque, ruteada en madera) para títulos y negritas, Figtree para el texto (SIL OFL). */
export const fuente: Record<string, string> = {
  // Letra de cartel de parque (Dosis): redonda, como ruteada en madera. Va en títulos, subtítulos y negritas.
  titulo: 'Dosis_800ExtraBold',
  subtitulo: 'Dosis_700Bold',
  normal: 'Figtree_400Regular',
  media: 'Figtree_500Medium',
  semi: 'Dosis_700Bold',
  negrita: 'Dosis_700Bold',
  cursiva: 'Figtree_400Regular_Italic',
};
/** "Letra más fácil de leer": Atkinson Hyperlegible para el texto (los títulos siguen igual). */
export const fuenteLegible = {
  normal: 'AtkinsonHyperlegible_400Regular', media: 'AtkinsonHyperlegible_400Regular',
  semi: 'AtkinsonHyperlegible_700Bold', negrita: 'AtkinsonHyperlegible_700Bold', cursiva: 'AtkinsonHyperlegible_400Regular_Italic',
};
/** Color de cada barra del plumaje sobre la franja osc: si es igual a osc, va acentoClaro. */
export const plumajeSobreOsc = () => temaActual.plumaje.map((c) => (c.toLowerCase() === temaActual.osc.toLowerCase() ? temaActual.acentoClaro : c));

export const letra = { chica: 16, normal: 18, grande: 22, titulo: 28 };
