import type { Lugar } from './tipos';

// Punto dentro de polígono (rayo). Suficiente para saber en qué parque está la persona.
function dentroDeAnillo(lon: number, lat: number, anillo: number[][]) {
  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

function dentroDePoligono(lon: number, lat: number, poligono: number[][][]) {
  if (!dentroDeAnillo(lon, lat, poligono[0])) return false;
  return !poligono.slice(1).some((hoyo) => dentroDeAnillo(lon, lat, hoyo));
}

/** Devuelve el lugar que contiene el punto, o null ("otro sector"). */
export function lugarEnPunto(lon: number, lat: number, lugares: Lugar[]): Lugar | null {
  for (const l of lugares) {
    const g = l.geometry;
    const polis = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    if (polis.some((p) => dentroDePoligono(lon, lat, p))) return l;
  }
  return null;
}
