// La Pajarera de verdad: fotos de fotógrafos aprobados, desde Supabase. La app solo mira y da ♥; subir y
// revisar se hace en la web (docs/PAJARERA.md). Vacío = todavía no hay servidor y la pestaña dice "Muy pronto".
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Los mismos dos datos públicos de web/datos/pajarera.json (una prueba revisa que sean iguales). */
export const SERVIDOR = { url: '', clave: '' };
export const HAY_PAJARERA = SERVIDOR.url !== '';

export type Foto = {
  id: string; ave: string; ave_nombre: string; lugar: string | null; lugar_id: string | null; region: string;
  /** AAAA-MM-DD. De un ave delicada llega solo el mes (día 1) y sin nota. */
  tomada: string; nota: string; delicada: boolean;
  ancho: number; alto: number; autor: string; instagram: string; aleteos: number;
};
export type Perfil = { nombre: string; instagram: string; comuna: string; sobre: string; fotos: number };

async function pedir<T>(ruta: string, cuerpo?: object): Promise<T> {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 15000);
  try {
    const r = await fetch(`${SERVIDOR.url}/rest/v1/${ruta}`, {
      method: cuerpo ? 'POST' : 'GET', signal: corte.signal, body: cuerpo && JSON.stringify(cuerpo),
      headers: { apikey: SERVIDOR.clave, ...(cuerpo && { 'Content-Type': 'application/json' }) },
    });
    if (!r.ok) throw new Error(`Pajarera ${r.status}`);
    return await r.json() as T;
  } finally { clearTimeout(reloj); }
}

export const urlFoto = (f: Foto, cual: 'chica' | 'grande') => `${SERVIDOR.url}/storage/v1/object/public/pajarera/${f.id}/${cual}.jpg`;
const de = (cuenta?: string) => (cuenta ? `&instagram=eq.${encodeURIComponent(cuenta)}` : '');
export const pedirFotos = (cuenta?: string) => pedir<Foto[]>(`galeria?order=publicada.desc,id&limit=60${de(cuenta)}`);
export const pedirPerfil = async (cuenta: string): Promise<Perfil | undefined> => (await pedir<Perfil[]>(`perfiles?limit=1${de(cuenta)}`))[0];

// ♥ sin cuenta: un número al azar por teléfono evita contar dos veces. No dice quién es.
const CLAVE = 'avistar.pajarera.v1';
type Guardado = { quien: string; mios: string[] };
const uuid = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
let guardado: Promise<Guardado> | null = null;
const leer = (): Promise<Guardado> => (guardado ??= AsyncStorage.getItem(CLAVE).then((v) => (v ? JSON.parse(v) : { quien: uuid(), mios: [] })).catch(() => ({ quien: uuid(), mios: [] })));

export const misAleteos = async () => new Set((await leer()).mios);
/** Da o quita el ♥ y devuelve cuántos lleva la foto. */
export async function aletear(id: string, si: boolean): Promise<number> {
  const g = await leer();
  // El número se guarda antes de usarlo: si no, al reabrir la app el mismo teléfono contaría dos veces.
  await AsyncStorage.setItem(CLAVE, JSON.stringify(g));
  const total = await pedir<number>('rpc/aletear', { cual: id, de: g.quien, si });
  g.mios = si ? [...new Set([...g.mios, id])] : g.mios.filter((x) => x !== id);
  await AsyncStorage.setItem(CLAVE, JSON.stringify(g));
  return total;
}
