// Formatos de datos que usa la app. Los hilos de datos (Tareas 2, 3 y 4)
// deben producir archivos con esta forma. Ver docs/FORMATO_DATOS_APP.md.

/** Nivel de probabilidad de ver un ave en un lugar y mes. */
export type Nivel = 'muy_probable' | 'a_veces' | 'rara';

export interface Credito {
  archivo: string;
  autor: string;
  licencia: string; // solo licencias con uso comercial (sin NC ni ND)
  enlace: string;
}

export interface Especie {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  familia: string;
  endemica: boolean | null;
  migratoria: boolean | null;
  /** Meses (1 a 12) en que está en Chile, si es migratoria. */
  mesesPresente: number[] | null;
  conservacionChile: string | null;
  conservacionUICN: string | null;
  /** Si es true, nunca se muestra ubicación más fina que el lugar. */
  sensible: boolean;
  ficha: string | null;
  foto: Credito | null;
  canto: Credito | null;
  ejemplo?: boolean;
}

export interface PropiedadesLugar {
  id: string;
  nombre: string;
  tipo: 'parque' | 'reserva' | 'monumento' | 'otro';
  region: string;
  /** [longitud, latitud] */
  centro: [number, number];
  superficieHa: number | null;
  ejemplo?: boolean;
}

export interface Lugar {
  type: 'Feature';
  properties: PropiedadesLugar;
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

export interface ColeccionLugares {
  type: 'FeatureCollection';
  features: Lugar[];
}

/** Qué tan probable es ver una especie en un lugar, mes a mes (enero = índice 0). */
export interface Presencia {
  lugar: string;
  especie: string;
  porMes: (Nivel | null)[];
}

/** Lo que anota la persona. Se guarda solo en su teléfono. */
export interface Avistamiento {
  id: string;
  especie: string;
  /** id del lugar, o null si fue fuera de todo lugar ("otro sector"). */
  lugar: string | null;
  fecha: string; // ISO
  nota?: string;
}
