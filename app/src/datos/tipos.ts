// Formatos de datos que usa la app. Los hilos de datos (Tareas 2, 3 y 4)
// deben producir archivos con esta forma. Ver docs/FORMATO_DATOS_APP.md.

/** Nivel de probabilidad de ver un ave en un lugar y mes. */
export type Nivel = 'muy_probable' | 'a_veces' | 'rara';

/** Crédito de una foto o sonido (formato de docs/ESPECIES.md). */
export interface Credito {
  archivo: string;
  pagina?: string;
  autor: string;
  licencia: string; // solo licencias con uso comercial (sin NC ni ND)
  fecha?: string;
  licencia_url?: string | null;
  fuente?: string;
  cambios?: string;
}

/** Especie, igual que datos/procesados/especies.json (ver docs/ESPECIES.md). */
export interface Especie {
  id: string;
  nombre_comun: string;
  otros_nombres?: string[];
  nombre_cientifico: string;
  familia: string | null;
  endemica: boolean | null;
  estatus: string | null;
  migratoria: boolean | null;
  /** Meses (1 a 12) en que está en Chile. */
  meses_presente: number[] | null;
  conservacion: {
    chile: { categoria: string; decreto?: string } | null;
    uicn: { categoria: string } | null;
  };
  /** Si es true, nunca se muestra ubicación más fina que el lugar. */
  sensible: boolean;
  /** El canto o llamado propio de esta especie. */
  sonido: Credito | null;
  // Campos que llegan con las Tareas 5 y 6:
  foto?: Credito | null;
  ficha?: string | null;
  faltantes?: string[];
  /** Qué tan seguido se ve en la zona piloto (La Araucanía, Los Ríos, Los Lagos); null si no hay registros ahí.
   * Lo agrega scripts/preparar-datos.js desde datos/procesados/zona_piloto.json. */
  zona_piloto?: 'habitual' | 'ocasional' | 'rareza' | null;
}

export interface ArchivoEspecies {
  version_formato: number;
  ejemplo?: boolean;
  especies: Especie[];
}

export interface PropiedadesLugar {
  id: string;
  nombre: string;
  tipo: 'parque' | 'reserva' | 'monumento' | 'humedal' | 'otro';
  region: string;
  /** [longitud, latitud] */
  centro: [number, number];
  superficie_ha: number | null;
  superficie_calculada_ha?: number | null;
  /** Categoría según la fuente (Parque, Reserva, Monumento, Santuario). */
  categoria_fuente?: string;
  /** 'OpenStreetMap' para humedales y zonas de datos/procesados/zonas_aves.geojson (ODbL); vacío = SNASPE (BCN). */
  fuente?: string;
  /** Puntos [longitud, latitud] en calles junto al borde (solo humedales). Los km y "Cómo llegar" usan el más cercano a la persona. */
  accesos?: Acceso[];
  /** El acceso con más especies anotadas cerca (GBIF), si hay registros suficientes. */
  mejorAcceso?: Acceso & { aves: number };
}

/** Punto en una calle junto a un humedal. */
export interface Acceso {
  /** [longitud, latitud] */
  punto: [number, number];
  /** Pueblo o caserío más cercano, para decir dónde queda. */
  cerca: string | null;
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
  /** Nombre escrito a mano cuando fue en "Otro lugar" (nunca coordenadas). */
  lugarTexto?: string;
  fecha: string; // ISO
  nota?: string;
  /** 'oi' si solo la escuchó (cuenta igual en el álbum); sin dato = la vio. */
  como?: 'vi' | 'oi';
}

/** Resumen de Wikipedia en español de cada ave (CC BY-SA 4.0). Ver docs/TEXTOS.md. */
export interface TextoAve {
  id: string;
  titulo: string;
  url: string;
  historial: string;
  licencia: string;
  licencia_url: string;
  modificado: boolean;
  resumen: string;
  /** Secciones de Wikipedia repartidas por bloque de la ficha (preparar-datos.js). */
  bloques?: Partial<Record<'reconocer' | 'habitat' | 'vive' | 'estado' | 'sabias', { titulo: string; texto: string }[]>>;
  /** Largo en cm sacado del texto ("mide 18 cm"), o null. */
  tamano?: string | null;
}

/** Foto y descripción de cada lugar (datos/procesados/lugares_fichas.json). */
export interface FichaLugar {
  lugar: string;
  foto: Credito | null;
  descripcion: { texto: string; titulo?: string; url?: string; historial?: string; licencia: string } | null;
}

/** Selección de lugares (datos/procesados/lugares_seleccion.json, docs/LUGARES_SELECCION.md). */
export interface SeleccionLugar {
  lugar: string;
  mostrar: boolean;
  motivo: string;
  destacado: boolean;
  /** Solo en Los Lagos: "Chiloé", "Llanquihue y Osorno" o "Patagonia Verde". */
  subzona: string | null;
  puntaje: number;
  especies: number;
  /** Aves que algún mes son muy probables o a veces. */
  especies_frecuentes: number;
  /** Aves que aparecen en 25 % o más de las listas completas de este lugar (lugares_evidencia.json), de más a menos. */
  aves_seguras_ids?: string[];
  /** comprobado / dudoso / sin_evidencia (lugares_evidencia.json). */
  evidencia?: string;
  /** Visitas con aves anotadas (eventos distintos en GBIF): mide qué tan visitado es por pajareros. */
  visitas?: number;
}
