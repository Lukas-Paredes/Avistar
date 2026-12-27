import type { Acceso, Lugar } from './tipos';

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

// ---------- Distancias (todo se calcula en el teléfono; la ubicación no sale de ahí) ----------
const R = 6371;
const rad = (g: number) => (g * Math.PI) / 180;

/** Km en línea recta entre dos puntos cercanos. */
export const kmEntre = (a: [number, number], b: [number, number]) =>
  Math.hypot((b[0] - a[0]) * Math.cos(rad(a[1])), b[1] - a[1]) * rad(1) * R;

/** El acceso por calle más cercano a un punto (en línea recta), o null si el lugar no tiene accesos guardados. */
export function accesoCercano(lon: number, lat: number, l: Lugar): (Acceso & { km: number }) | null {
  let mejor: (Acceso & { km: number }) | null = null;
  for (const a of l.properties.accesos ?? []) {
    const km = kmEntre([lon, lat], a.punto);
    if (!mejor || km < mejor.km) mejor = { ...a, km };
  }
  return mejor;
}

/** Km en línea recta hasta el lugar (0 si estás dentro): al acceso por calle más cercano, el mismo de "Cómo llegar"; si no hay, al borde. */
export function distanciaKm(lon: number, lat: number, l: Lugar): number {
  const g = l.geometry;
  const polis = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  if (polis.some((p) => dentroDePoligono(lon, lat, p))) return 0;
  const acceso = accesoCercano(lon, lat, l);
  if (acceso) return acceso.km;
  const kx = Math.cos(rad(lat)) * rad(1) * R;
  const ky = rad(1) * R;
  let min = Infinity;
  for (const p of polis) {
    const anillo = p[0];
    for (let i = 1; i < anillo.length; i++) {
      const ax = (anillo[i - 1][0] - lon) * kx, ay = (anillo[i - 1][1] - lat) * ky;
      const bx = (anillo[i][0] - lon) * kx, by = (anillo[i][1] - lat) * ky;
      const dx = bx - ax, dy = by - ay;
      const largo = dx * dx + dy * dy;
      const t = largo ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / largo)) : 0;
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < min) min = d;
    }
  }
  return min;
}

/** "Estás aquí", "a menos de 1 km", "a 12 km". Sin metros ni decimales: la app solo conoce tu ubicación aproximada. */
export function textoDistancia(km: number): string {
  if (km < 0.05) return 'Estás aquí';
  if (km < 1) return 'a menos de 1 km';
  return `a ${Math.round(km)} km`;
}
