// Misiones: cada una te lleva a una parte de la app. Se cobran en Tu perfil (puntos). Sin rachas.
// Nada premia acercarse, tocar ni atraer aves: solo mirar, escuchar, guardar y anotar.
import type { Ionicons } from '@expo/vector-icons';
import type { Paso } from '../almacen/Preferencias';
import { hoy } from '../almacen/Juegos';

export type Contexto = { vistas: number; guardadas: number; pasos: Paso[]; jugoHoy: boolean; estampillas: number; aveDelDia?: string };
export type Mision = {
  id: string;
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  ir: (c: Contexto) => string;
  puntos: number;
  hecha: (c: Contexto) => boolean;
};

const LISTA: Mision[] = [
  { id: 'escuchar', titulo: 'Escucha un canto', icono: 'musical-notes', puntos: 20, ir: (c) => (c.aveDelDia ? `/ave/${c.aveDelDia}` : '/buscar'), hecha: (c) => c.pasos.includes('canto') },
  { id: 'parque', titulo: 'Abre un parque cerca', icono: 'leaf', puntos: 20, ir: () => '/cerca', hecha: (c) => c.pasos.includes('parque') },
  { id: 'guardar', titulo: 'Guarda un ave que quieras ver', icono: 'star', puntos: 20, ir: () => '/buscar', hecha: (c) => c.guardadas >= 1 },
  { id: 'primera', titulo: 'Marca tu primer avistamiento', icono: 'eye', puntos: 40, ir: () => '/identificar', hecha: (c) => c.vistas >= 1 },
  { id: 'estampillas3', titulo: 'Junta 3 estampillas', icono: 'ribbon', puntos: 30, ir: () => '/juegos', hecha: (c) => c.estampillas >= 3 },
  { id: 'cinco', titulo: 'Marca 5 aves distintas', icono: 'albums', puntos: 60, ir: () => '/identificar', hecha: (c) => c.vistas >= 5 },
  { id: 'diez', titulo: 'Marca 10 aves distintas', icono: 'trophy', puntos: 80, ir: () => '/identificar', hecha: (c) => c.vistas >= 10 },
  { id: 'veinte', titulo: 'Marca 20 aves distintas', icono: 'trophy', puntos: 120, ir: () => '/identificar', hecha: (c) => c.vistas >= 20 },
];

/** La del día (jugar) y las 2 primeras que faltan por cobrar. */
export function misionesActivas(premiadas: string[]): Mision[] {
  const diaria: Mision = { id: `juego-${hoy()}`, titulo: 'Juega el juego del día', icono: 'game-controller', puntos: 10, ir: () => '/juegos', hecha: (c) => c.jugoHoy };
  return [diaria, ...LISTA.filter((m) => !premiadas.includes(m.id)).slice(0, 2)];
}
