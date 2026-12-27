// Qué minijuegos hay y cuál toca hoy (rota cada día; vence a medianoche).
import type { Ionicons } from '@expo/vector-icons';

export type IdJuego = 'que-ave' | 'quien-canta' | 'sopa' | 'memorice' | 'mas-grande';
export const JUEGOS: { id: IdJuego; nombre: string; frase: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'que-ave', nombre: '¿Qué ave es?', frase: 'Mira la foto y elige su nombre', icono: 'image' },
  { id: 'quien-canta', nombre: 'Adivina el canto', frase: 'Escucha y elige la foto', icono: 'musical-notes' },
  { id: 'sopa', nombre: 'Sopa de aves', frase: 'Encuentra 2 nombres escondidos', icono: 'grid' },
  { id: 'memorice', nombre: 'Memorice de láminas', frase: 'Junta cada foto con su nombre', icono: 'albums' },
  { id: 'mas-grande', nombre: '¿Cuál es más grande?', frase: 'Dos aves: toca la más grande', icono: 'resize' },
];
export const numeroDia = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export const juegoDelDia = () => JUEGOS[numeroDia() % JUEGOS.length];

