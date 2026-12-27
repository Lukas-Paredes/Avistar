// Banderas de funciones: un solo lugar para prender, apagar o dejar en Premium lo que aún se decide.

/**
 * "¿Qué ave es? Por foto" (beta). Gratis o Premium lo decide Lucas más adelante.
 * - 'gratis': todos la ven.
 * - 'premium': se ve con candado (cuando exista Premium; hoy se comporta como apagada).
 * - 'apagado': no aparece.
 */
export const FOTO_ID: 'gratis' | 'premium' | 'apagado' = 'gratis';

export const fotoIdDisponible = () => FOTO_ID === 'gratis';
