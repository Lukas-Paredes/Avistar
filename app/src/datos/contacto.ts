// Cómo escribirle a Avistar y dónde están las páginas públicas. Un solo lugar para cambiarlo.

/**
 * Correo público de contacto. Vacío hasta que Lucas elija uno: mientras tanto los reportes van por Instagram.
 * Al llenarlo, "Reportar un problema" pasa solo a abrir el correo.
 */
export const CORREO = '';

export const INSTAGRAM = '@avistar.app';
/** Abre el chat con la cuenta (en la app de Instagram o en el navegador). */
export const URL_CHAT_INSTAGRAM = 'https://ig.me/m/avistar.app';

export const SITIO = 'https://lukas-paredes.github.io/Avistar/';
export const URL_PRIVACIDAD = `${SITIO}privacidad.html`;
export const URL_TERMINOS = `${SITIO}terminos.html`;

const DATOS = 'https://github.com/Lukas-Paredes/Avistar/raw/main/datos/procesados/';
/** Copia descargable de los humedales y zonas de OpenStreetMap: la licencia ODbL (4.6) pide ofrecerla. */
export const URL_ZONAS_ODBL = `${DATOS}zonas_aves.geojson`;
export const URL_LICENCIA_ODBL = 'https://opendatacommons.org/licenses/odbl/1-0/';
/** Lista completa: fuente, autor, licencia, enlace y fecha de cada archivo. */
export const URL_LICENCIAS = 'https://github.com/Lukas-Paredes/Avistar/blob/main/docs/LICENCIAS.md';

/** Enlace para escribir un correo ya armado. */
export const enlaceCorreo = (asunto: string, cuerpo: string) =>
  `mailto:${CORREO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
