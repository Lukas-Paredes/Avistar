// Configuración de la persona: plumaje (paleta), modo oscuro automático, tamaño y tipo de letra.
// Se guarda solo en el teléfono. Al cambiar algo, la app se vuelve a dibujar con los nuevos colores.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { sonidosEncendidos } from './Sonidos';
import { fijarIdioma, idiomaDelTelefono, type PreferenciaIdioma } from '../i18n';
import { aplicarTema, fuente, fuenteLegible, TEMAS, type IdTema } from '../tema';

const CLAVE = 'avistar.ajustes.v1';

export type TamanoLetra = 'normal' | 'grande' | 'muy_grande';
export interface Ajustes {
  paleta: IdTema;
  /** Modo oscuro automático: usa Noche de cóndor cuando el teléfono está en modo oscuro. */
  oscuroAuto: boolean;
  letra: TamanoLetra;
  legible: boolean;
  /** Silbidos cortos de pajarito en momentos clave (¡Pah!, juegos, misiones). */
  sonidos: boolean;
  /** Idioma: 'auto' toma el del teléfono. */
  idioma: PreferenciaIdioma;
}
const INICIAL: Ajustes = { paleta: 'siete', oscuroAuto: true, letra: 'normal', legible: false, sonidos: true, idioma: 'auto' };
const ESCALA: Record<TamanoLetra, number> = { normal: 1, grande: 1.15, muy_grande: 1.3 };

let escala = 1;
/** Multiplicador del tamaño de letra elegido (lo usa el componente Text). */
export const escalaLetra = () => escala;

const FUENTE_BASE = { ...fuente };
const Contexto = createContext<{ ajustes: Ajustes; cambiar: (c: Partial<Ajustes>) => void; noche: boolean; diferir: (si: boolean) => void } | null>(null);

export function ProveedorAjustes({ children }: { children: (clave: string) => ReactNode }) {
  const [ajustes, setAjustes] = useState<Ajustes>(INICIAL);
  const [listo, setListo] = useState(false);
  const sistema = useColorScheme();
  // Colores, letra e idioma necesitan volver a armar las pantallas (key). Armarlas en cada toque dejaba la
  // pantalla pegada varios segundos en teléfonos (Lucas, 17 dic). Ahora, mientras estás en Configuración,
  // solo esa pantalla cambia al tiro; el resto se vuelve a armar una sola vez, al salir de ahí.
  const diferidos = useRef(0);
  const [aplicada, setAplicada] = useState<string | null>(null);
  const [, setPulso] = useState(0);
  const diferir = useCallback((si: boolean) => { diferidos.current = Math.max(0, diferidos.current + (si ? 1 : -1)); setPulso((n) => n + 1); }, []);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((t) => {
        if (!t) return;
        const a = { ...INICIAL, ...JSON.parse(t) } as Ajustes;
        if (!TEMAS[a.paleta]) a.paleta = 'siete';
        setAjustes(a);
      })
      .finally(() => setListo(true));
  }, []);
  const cambiar = useCallback((c: Partial<Ajustes>) => {
    setAjustes((a) => {
      const n = { ...a, ...c };
      AsyncStorage.setItem(CLAVE, JSON.stringify(n));
      return n;
    });
  }, []);

  const tema: IdTema = ajustes.oscuroAuto && sistema === 'dark' ? 'noche' : ajustes.paleta;
  const noche = tema === 'noche';
  // Se aplica antes de dibujar: todos los colores y letras salen de aquí.
  aplicarTema(tema);
  escala = ESCALA[ajustes.letra];
  sonidosEncendidos(ajustes.sonidos);
  const lengua = ajustes.idioma === 'auto' ? idiomaDelTelefono() : ajustes.idioma;
  fijarIdioma(lengua);
  Object.assign(fuente, FUENTE_BASE, ajustes.legible ? fuenteLegible : {});
  const clave = `${tema}-${ajustes.letra}-${ajustes.legible}-${lengua}`;
  useEffect(() => {
    if (!listo || aplicada === clave || diferidos.current > 0) return;
    if (aplicada === null) { setAplicada(clave); return; }
    // Después de la animación de volver, para que la salida de Configuración no se trabe.
    const tarea = setTimeout(() => { if (diferidos.current === 0) setAplicada(clave); }, 450);
    return () => clearTimeout(tarea);
  });
  if (!listo) return null;
  return (
    <Contexto.Provider value={{ ajustes, cambiar, noche, diferir }}>
      {children(aplicada ?? clave)}
    </Contexto.Provider>
  );
}

export function useAjustes() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useAjustes fuera de ProveedorAjustes');
  return c;
}

/** Para Configuración y Colores: mientras están a la vista, los cambios no rearman toda la app. */
export function useSinRearmar() {
  const { diferir } = useAjustes();
  useFocusEffect(useCallback(() => { diferir(true); return () => diferir(false); }, [diferir]));
}
