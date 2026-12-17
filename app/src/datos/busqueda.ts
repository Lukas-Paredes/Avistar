// Buscador de aves con palabras de la gente: "búho" encuentra al tucúquere, al nuco y a la lechuza;
// "loro" a la cachaña y al choroy. Sin acentos, sin mayúsculas y perdonando una letra mal escrita.
import type { Especie } from './tipos';

export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Palabras comunes → grupo de aves. `familias` sale de especies.json; `nombres` busca dentro del nombre. */
interface Grupo { nombre: string; palabras: string[]; familias?: string[]; nombres?: string[] }
export const GRUPOS: Grupo[] = [
  { nombre: 'Búhos y lechuzas', palabras: ['buho', 'buhos', 'lechuza', 'lechuzas', 'lechuzon', 'mochuelo', 'tecolote', 'chuncho', 'ave nocturna', 'aves nocturnas'], familias: ['Strigidae', 'Tytonidae'] },
  { nombre: 'Loros y cotorras', palabras: ['loro', 'loros', 'cotorra', 'cotorras', 'perico', 'periquito', 'papagayo', 'catita'], familias: ['Psittacidae'] },
  { nombre: 'Patos, cisnes y gansos', palabras: ['pato', 'patos', 'pata', 'cisne', 'cisnes', 'ganso', 'gansos', 'avutarda'], familias: ['Anatidae'] },
  { nombre: 'Gaviotas y gaviotines', palabras: ['gaviota', 'gaviotas', 'gaviotin', 'gaviotines', 'salteador', 'skua', 'rayador'], familias: ['Laridae', 'Stercorariidae'] },
  { nombre: 'Picaflores', palabras: ['picaflor', 'picaflores', 'colibri', 'colibries', 'chupaflor', 'zumbador'], familias: ['Trochilidae'] },
  { nombre: 'Carpinteros', palabras: ['carpintero', 'carpinteros', 'pajaro carpintero', 'pito', 'pitio'], familias: ['Picidae'] },
  { nombre: 'Águilas, halcones y aguiluchos', palabras: ['aguila', 'aguilas', 'aguilucho', 'gavilan', 'peuco', 'halcon', 'halcones', 'cernicalo', 'rapaz', 'rapaces', 'ave de presa', 'aves de presa', 'traro', 'tiuque', 'carancho', 'vari'], familias: ['Accipitridae', 'Falconidae', 'Pandionidae'] },
  { nombre: 'Cóndor y jotes', palabras: ['condor', 'jote', 'jotes', 'buitre', 'buitres', 'zopilote', 'carronero', 'carroneros'], familias: ['Cathartidae'] },
  { nombre: 'Palomas y tórtolas', palabras: ['paloma', 'palomas', 'tortola', 'tortolas', 'torcaza', 'tortolita'], familias: ['Columbidae'] },
  { nombre: 'Pingüinos', palabras: ['pinguino', 'pinguinos', 'pinguin'], familias: ['Spheniscidae'] },
  { nombre: 'Albatros', palabras: ['albatros', 'albatroz'], familias: ['Diomedeidae'] },
  { nombre: 'Fardelas, petreles y golondrinas de mar', palabras: ['fardela', 'fardelas', 'petrel', 'petreles', 'golondrina de mar', 'pardela', 'yunco', 'ave marina', 'aves marinas'], familias: ['Procellariidae', 'Hydrobatidae', 'Oceanitidae', 'Pelecanoididae'] },
  { nombre: 'Garzas', palabras: ['garza', 'garzas', 'huairavo', 'garcita'], familias: ['Ardeidae'] },
  { nombre: 'Flamencos', palabras: ['flamenco', 'flamencos', 'parina'], familias: ['Phoenicopteridae'] },
  { nombre: 'Cormoranes y yecos', palabras: ['cormoran', 'cormoranes', 'yeco', 'lile', 'guanay', 'pato yeco'], familias: ['Phalacrocoracidae'] },
  { nombre: 'Pelícanos y piqueros', palabras: ['pelicano', 'pelicanos', 'alcatraz', 'piquero', 'piqueros', 'booby'], familias: ['Pelecanidae', 'Sulidae'] },
  { nombre: 'Golondrinas', palabras: ['golondrina', 'golondrinas'], familias: ['Hirundinidae'] },
  { nombre: 'Vencejos', palabras: ['vencejo', 'vencejos'], familias: ['Apodidae'] },
  { nombre: 'Zorzales', palabras: ['zorzal', 'zorzales', 'mirlo'], familias: ['Turdidae'] },
  { nombre: 'Tapaculos del bosque', palabras: ['tapaculo', 'tapaculos', 'chucao', 'huet huet', 'hued hued', 'churrin', 'turca'], familias: ['Rhinocryptidae'] },
  { nombre: 'Perdices y codornices', palabras: ['perdiz', 'perdices', 'codorniz', 'codornices', 'tinamu', 'faisan'], familias: ['Tinamidae', 'Odontophoridae', 'Phasianidae'] },
  { nombre: 'Taguas y pidenes', palabras: ['tagua', 'taguas', 'piden', 'gallineta', 'polla de agua', 'pollona', 'pidencito'], familias: ['Rallidae'] },
  { nombre: 'Chorlos, playeros y queltehues', palabras: ['queltehue', 'tero', 'chorlo', 'chorlos', 'playero', 'playeros', 'pitotoy', 'zarapito', 'becacina', 'ave playera', 'aves playeras', 'pilpilen', 'pilpilén'], familias: ['Charadriidae', 'Scolopacidae', 'Haematopodidae', 'Recurvirostridae', 'Burhinidae', 'Pluvianellidae', 'Rostratulidae', 'Chionidae', 'Thinocoridae'] },
  { nombre: 'Zambullidores y blanquillos', palabras: ['zambullidor', 'huala', 'blanquillo', 'pimpollo', 'macá', 'maca'], familias: ['Podicipedidae'] },
  { nombre: 'Ñandú', palabras: ['nandu', 'ñandu', 'avestruz', 'suri', 'choique'], familias: ['Rheidae'] },
  { nombre: 'Martín pescador', palabras: ['martin pescador', 'pescador'], familias: ['Alcedinidae'] },
  { nombre: 'Bandurrias e ibis', palabras: ['bandurria', 'bandurrias', 'ibis', 'cuervo de pantano', 'espatula'], familias: ['Threskiornithidae'] },
  { nombre: 'Loicas, tordos y triles', palabras: ['loica', 'tordo', 'tordos', 'trile', 'mirlo negro'], familias: ['Icteridae'] },
  { nombre: 'Jilgueros y canarios', palabras: ['jilguero', 'jilgueros', 'canario', 'canarios', 'chirihue', 'cabecitanegra'], familias: ['Fringillidae'], nombres: ['chirihue'] },
  { nombre: 'Gorriones y chincoles', palabras: ['gorrion', 'gorriones', 'chincol', 'chincoles', 'pajarito', 'pajaritos'], familias: ['Passeridae', 'Passerellidae'] },
  { nombre: 'Diucones, fío-fíos y cazamoscas', palabras: ['diucon', 'cazamoscas', 'mosquero', 'fio fio', 'fiofio', 'run run', 'dormilona', 'colegial', 'cachudito', 'viudita'], familias: ['Tyrannidae'] },
  { nombre: 'Tencas', palabras: ['tenca', 'tencas', 'calandria', 'sinsonte'], familias: ['Mimidae'] },
  { nombre: 'Cuclillos', palabras: ['cuclillo', 'cucu', 'cuco'], familias: ['Cuculidae'] },
  { nombre: 'Rara', palabras: ['rara', 'cortarramas'], familias: ['Cotingidae'] },
];

type Indice = { e: Especie; nombre: string; otros: string[]; palabras: string[]; familia: string };
let indice: Indice[] | null = null;
/** Al cambiar de idioma cambian los nombres: se vuelve a armar el índice. */
export const reiniciarBusqueda = () => { indice = null; };
function armarIndice(especies: Especie[]) {
  indice = especies.map((e) => {
    const nombre = normalizar(e.nombre_comun);
    const otros = [normalizar(e.nombre_cientifico), ...(e.otros_nombres ?? []).map(normalizar)];
    return { e, nombre, otros, palabras: [nombre, ...otros].join(' ').split(' ').filter((p) => p.length > 2), familia: e.familia ?? '' };
  });
  return indice;
}

/** Distancia de edición con tope (para perdonar una o dos letras). */
function parecida(a: string, b: string, tope: number) {
  if (Math.abs(a.length - b.length) > tope) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      fila[j] = Math.min(prev[j] + 1, fila[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (fila[j] < min) min = fila[j];
    }
    if (min > tope) return false;
    prev = fila;
  }
  return prev[b.length] <= tope;
}
const tope = (s: string) => (s.length >= 8 ? 2 : s.length >= 4 ? 1 : 0);

/** Grupos que calzan con lo escrito ("buho" → Búhos y lechuzas). */
export function gruposDeBusqueda(q: string): Grupo[] {
  const n = normalizar(q);
  if (n.length < 3) return [];
  return GRUPOS.filter((g) => g.palabras.some((p) => {
    const pn = normalizar(p);
    return pn === n || (n.length >= 4 && pn.startsWith(n)) || (n.length >= 5 && parecida(n, pn, tope(pn)));
  }));
}

/** Aves ordenadas: nombre exacto, nombre que empieza así, otro nombre, grupo común, y al final las parecidas. */
export function buscarAves(especies: Especie[], q: string): Especie[] {
  const n = normalizar(q);
  if (!n) return especies;
  const idx = indice ?? armarIndice(especies);
  const grupos = gruposDeBusqueda(n);
  const familias = new Set(grupos.flatMap((g) => g.familias ?? []));
  const nombresGrupo = grupos.flatMap((g) => g.nombres ?? []);
  const tokens = n.split(' ');
  const puntos: [Especie, number][] = [];
  for (const x of idx) {
    let p = 99;
    if (x.nombre === n) p = 0;
    else if (x.nombre.startsWith(n)) p = 1;
    else if (x.nombre.split(' ').some((w) => w.startsWith(n))) p = 2;
    else if (x.nombre.includes(n) || x.otros.some((o) => o.includes(n))) p = 3;
    else {
      const pareceNombre = tokens.every((t) => t.length >= 4 && x.palabras.some((w) => parecida(t, w, tope(t)) || parecida(t, w.slice(0, t.length), tope(t))));
      const delGrupo = familias.has(x.familia) || nombresGrupo.some((g) => x.nombre.includes(g));
      if (pareceNombre && x.nombre.split(' ').some((w) => parecida(tokens[0], w, tope(tokens[0])))) p = 3.5;
      else if (delGrupo) p = 4;
      else if (pareceNombre) p = 5;
    }
    if (p < 99) puntos.push([x.e, p]);
  }
  return puntos.sort((a, b) => a[1] - b[1] || (a[0].zona_piloto ? 0 : 1) - (b[0].zona_piloto ? 0 : 1)).map(([e]) => e);
}
