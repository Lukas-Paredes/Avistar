// Cómo escribirle a Avistar y dónde están las páginas públicas.
// La dirección, la cuenta y el correo se cambian en contacto.json, que también usa la web (docs/DOMINIO.md).
import contacto from './contacto.json';

/**
 * Correo público de contacto. Vacío, los reportes van por Instagram.
 * Al llenarlo, "Reportar un problema" pasa solo a abrir el correo.
 */
export const CORREO: string = contacto.correo;

export const INSTAGRAM = `@${contacto.instagram}`;
/** Abre el chat con la cuenta (en la app de Instagram o en el navegador). */
export const URL_CHAT_INSTAGRAM = `https://ig.me/m/${contacto.instagram}`;

export const SITIO: string = contacto.sitio;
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
