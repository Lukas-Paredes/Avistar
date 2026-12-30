// Copia los datos reales de datos/procesados/ a la app (src/datos/reales/),
// dejando solo lo que la app usa para que pese menos. Corre en postinstall
// y con `npm run datos`. Los archivos generados no se suben al repositorio.
const fs = require('fs');
const path = require('path');

const origen = path.join(__dirname, '..', '..', 'datos', 'procesados');
const destino = path.join(__dirname, '..', 'src', 'datos', 'reales');
fs.mkdirSync(destino, { recursive: true });
const leer = (n) => JSON.parse(fs.readFileSync(path.join(origen, n), 'utf8'));
const escribir = (n, d) => fs.writeFileSync(path.join(destino, n), JSON.stringify(d));

const existe = (n) => fs.existsSync(path.join(origen, n));
const especies = leer('especies.json');
// Fotos de cada ave (datos/procesados/fotos.json + fotos/<id>.webp). Se copian a la app y se
// genera fotos.generado.ts con un require fijo por foto (React Native lo necesita así).
const fotosDir = path.join(destino, 'fotos');
fs.rmSync(fotosDir, { recursive: true, force: true });
const requires = [];
const proporciones = [];
/** Ancho y alto de un .webp leyendo su cabecera (sin librerías). */
function medidasWebp(archivo) {
  const b = fs.readFileSync(archivo);
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (tipo === 'VP8L') {
    const [b0, b1, b2, b3] = [b[21], b[22], b[23], b[24]];
    return [1 + (((b1 & 0x3f) << 8) | b0), 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))];
  }
  if (tipo === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  return null;
}
if (existe('fotos.json')) {
  const fotos = leer('fotos.json').fotos || {};
  fs.mkdirSync(fotosDir, { recursive: true });
  for (const e of especies.especies) {
    const f = fotos[e.id];
    if (!f) continue;
    const origenFoto = path.join(origen, f.archivo);
    if (!fs.existsSync(origenFoto)) continue;
    fs.copyFileSync(origenFoto, path.join(fotosDir, `${e.id}.webp`));
    e.foto = { archivo: `local:${e.id}`, pagina: f.pagina, autor: f.autor, licencia: f.licencia,
      licencia_url: f.licencia_url, fuente: f.fuente, fecha: f.fecha, cambios: f.cambios };
    requires.push(`  ${JSON.stringify(e.id)}: require('./fotos/${e.id}.webp'),`);
    const m = medidasWebp(origenFoto);
    if (m && m[1]) proporciones.push(`  ${JSON.stringify(e.id)}: ${(m[0] / m[1]).toFixed(3)},`);
  }
}
fs.writeFileSync(path.join(destino, 'fotos.generado.ts'),
  `// ARCHIVO GENERADO por scripts/preparar-datos.js. No editar.\n` +
  `export const FOTOS: Record<string, number> = {\n${requires.join('\n')}\n};\n` +
  `/** Ancho dividido por alto de cada foto (para no cortar el ave en las miniaturas). */\n` +
  `export const PROPORCION: Record<string, number> = {\n${proporciones.join('\n')}\n};\n`);
// Qué aves se ven en la zona piloto (herramientas/aves_zona_piloto.py).
const zona = existe('zona_piloto.json') ? leer('zona_piloto.json').especies : {};
escribir('especies.json', {
  version_formato: especies.version_formato,
  especies: especies.especies.map((e) => ({ ...e, zona_piloto: zona[e.id] ? zona[e.id].clase : null })),
});

// Foto y descripción de cada lugar (si ya existe el archivo).
// Fotos de lugares (datos/procesados/lugares_fotos/<id>.webp) → lugares_fotos.generado.ts con require fijo.
const fichas = existe('lugares_fichas.json') ? leer('lugares_fichas.json') : [];
const lugFotosDir = path.join(destino, 'lugares_fotos');
fs.rmSync(lugFotosDir, { recursive: true, force: true });
fs.mkdirSync(lugFotosDir, { recursive: true });
const reqLugares = [];
for (const f of fichas) {
  if (!f.foto || !f.foto.archivo || /^https?:/.test(f.foto.archivo)) continue;
  const o = path.join(origen, f.foto.archivo);
  if (!fs.existsSync(o)) { f.foto = null; continue; }
  fs.copyFileSync(o, path.join(lugFotosDir, `${f.lugar}.webp`));
  reqLugares.push(`  ${JSON.stringify(f.lugar)}: require('./lugares_fotos/${f.lugar}.webp'),`);
  f.foto.archivo = `local:${f.lugar}`;
}
fs.writeFileSync(path.join(destino, 'lugares_fotos.generado.ts'),
  `// ARCHIVO GENERADO por scripts/preparar-datos.js. No editar.\n` +
  `export const FOTOS_LUGARES: Record<string, number> = {\n${reqLugares.join('\n')}\n};\n`);
escribir('lugares_fichas.json', fichas);

escribir('lugares.json', leer('lugares.geojson'));

// Qué lugares se muestran (hilo "Depurar los lugares"): docs/LUGARES_SELECCION.md. Sin archivo, se muestran todos.
// Se le suman las "aves seguras" de cada lugar (lugares_evidencia.json: en 25 % o más de las listas completas),
// para separar "Casi seguro las ves" de "Con suerte" en la ficha del parque.
const seleccion = existe('lugares_seleccion.json') ? leer('lugares_seleccion.json') : { lugares: [] };
if (existe('lugares_evidencia.json')) {
  const seguras = new Map(leer('lugares_evidencia.json').lugares.map((l) => [l.lugar, l.aves_seguras_ids ?? []]));
  for (const l of seleccion.lugares) if (seguras.has(l.lugar)) l.aves_seguras_ids = seguras.get(l.lugar);
}
escribir('lugares_seleccion.json', seleccion);
// Datos de turismo de cada lugar (Wikidata, CC0; herramientas/turismo_lugares.py): zona, web oficial, altura, año.
escribir('lugares_turismo.json', existe('lugares_turismo.json') ? leer('lugares_turismo.json').lugares : []);
escribir('nombres_ingles.json', existe('nombres_ingles.json') ? leer('nombres_ingles.json') : {});

// Humedales y otras zonas de la zona piloto (OpenStreetMap, ODbL; herramientas/procesar_zonas_aves.py).
// Van en un archivo aparte (base de datos ODbL separada de la capa SNASPE de la BCN); la app las junta al mostrar.
const zonasArchivo = path.join(origen, 'zonas_aves.geojson');
const zonas = fs.existsSync(zonasArchivo) ? JSON.parse(fs.readFileSync(zonasArchivo, 'utf8'))
  : { type: 'FeatureCollection', features: [] };
// Accesos por calle de cada humedal (herramientas/accesos_zonas.py): de ahí salen los km y "Cómo llegar".
const accesos = existe('accesos_zonas.json') ? leer('accesos_zonas.json').zonas : {};
escribir('zonas.json', {
  type: 'FeatureCollection',
  fuente: zonas.fuente,
  features: zonas.features.map((f) => {
    const { osm, wikidata, etiquetas_osm, incluye, ...p } = f.properties;
    if (accesos[p.id]) {
      const { puntos, cerca_de, mejor } = accesos[p.id];
      p.accesos = puntos.map((punto, i) => ({ punto, cerca: cerca_de[i] }));
      if (mejor) p.mejorAcceso = { punto: mejor.punto, cerca: cerca_de[puntos.findIndex((x) => String(x) === String(mejor.punto))], aves: mejor.aves };
    }
    return { type: 'Feature', properties: p, geometry: f.geometry };
  }),
});

// Textos por ave (Wikipedia, CC BY-SA 4.0). Las secciones se reparten en los bloques de la ficha
// (docs/REDISENO_2.md §3.1). Sistemática, taxonomía y subespecies no se muestran.
const textos = leer('textos_wikipedia.json');
const sensibles = new Set(especies.especies.filter((e) => e.sensible).map((e) => e.id));
const BLOQUES = [
  ['estado', /conservaci|amenaza/i],
  ['sabias', /cultura|etimolog|nombre|relaci[oó]n con|referencias/i],
  ['reconocer', /descrip|caracter|plumaje|morfolog|aspecto|identific/i],
  ['habitat', /distribu|h[aá]bitat/i],
  ['vive', /comporta|aliment|dieta|reproduc|ecolog|costumbr|h[aá]bito|conducta|nid|anida|canto|historia natural|depredador/i],
];
const NIDOS = /nid|anida|reproduc|cr[ií]a/i;
const COMO_SE_VE = /plumaje|plumas|coloraci[oó]n|mide|\d\s?cm\b|pico|patas|cola |dorso|vientre|pecho|garganta|cabeza|alas|ceja|ojos|negr[oa]|blanc[oa]|grisáce|pardo|rojiz|amarill/i;
function bloquesDe(id, secciones) {
  const out = {};
  for (const s of secciones || []) {
    if (!s || !s.texto || /sistem[aá]tica|taxonom|subespecie|filogen/i.test(s.titulo)) continue;
    const b = BLOQUES.find(([, re]) => re.test(s.titulo));
    if (!b) continue;
    // Especies sensibles: nada sobre nidos o crianza (regla de ubicaciones sensibles).
    if (sensibles.has(id) && NIDOS.test(s.titulo)) continue;
    (out[b[0]] = out[b[0]] || []).push({ titulo: s.titulo, texto: s.texto });
  }
  return out;
}
// Tamaño en cm, solo si el texto dice "mide", "longitud", "largo" o "tamaño" en la misma frase.
function tamanoDe(textos) {
  for (const x of textos) {
    for (const entera of (x || '').split(/(?<=\.)\s+/)) {
      const frase = entera.split(/envergadura|alas? (?:abiertas|extendidas)/i)[0]; // la envergadura no es el largo
      if (!/mide|longitud|largo|tama[ñn]o|talla/i.test(frase)) continue;
      const m = frase.match(/(\d{1,3}(?:[,.]\d)?)(?:\s*(?:-|–|y|a)\s*(\d{1,3}(?:[,.]\d)?))?\s*cm\b/);
      if (m) return m[2] ? `${m[1]}–${m[2]} cm` : `${m[1]} cm`;
    }
  }
  return null;
}
escribir('textos.json', {
  fuente: textos.fuente,
  textos: textos.textos
    .filter((t) => t.wikipedia && t.wikipedia.resumen)
    .map(({ id, wikipedia: w }) => {
      const bloques = bloquesDe(id, w.secciones);
      // Sin sección de descripción: se juntan las frases del mismo artículo que hablan de cómo se ve
      // (plumaje, colores, tamaño, pico...). Es el mismo texto de Wikipedia, solo elegido; no se inventa nada.
      if (!bloques.reconocer) {
        const frases = [w.resumen, ...(w.secciones || []).filter((s) => s && s.texto && !/sistem[aá]tica|taxonom|subespecie|filogen/i.test(s.titulo)
          && !(sensibles.has(id) && NIDOS.test(s.titulo))).map((s) => s.texto)]
          .join(' ').split(/(?<=[a-záéíóúñ)]{2}[.])\s+/)
          .filter((f) => f.length > 30 && f.length < 400 && COMO_SE_VE.test(f) && !/incubaci|huevo|nid|pollue|cr[ií]a|anida|reproduc|aliment|come |es una especie|conocid[oa] como|denomina|familia |g[eé]nero /i.test(f));
        const unicas = [...new Set(frases)].slice(0, 4);
        if (unicas.length >= 2) bloques.reconocer = [{ titulo: 'Cómo se ve', texto: unicas.join(' ') }];
      }
      return {
        id, titulo: w.titulo, url: w.url, historial: w.historial,
        licencia: w.licencia, licencia_url: w.licencia_url, modificado: w.modificado, resumen: w.resumen,
        bloques, tamano: tamanoDe([...(bloques.reconocer || []).map((s) => s.texto), w.resumen]),
      };
    }),
});

// Mundos del álbum (herramientas/armar_mundos.py).
const mundos = path.join(origen, 'mundos.json');
escribir('mundos.json', fs.existsSync(mundos) ? JSON.parse(fs.readFileSync(mundos, 'utf8')) : { mundos: [], especies: {} });

// Pistas para identificar sin IA (herramientas/armar_pistas.py, docs/PISTAS.md). Sin archivo, vacío.
escribir('pistas.json', existe('pistas.json') ? leer('pistas.json') : { pistas: {} });

// Qué aves hay en cada lugar y mes: llega con la Tarea 4. Mientras, vacío.
const presencia = path.join(origen, 'presencia.json');
escribir('presencia.json', fs.existsSync(presencia) ? JSON.parse(fs.readFileSync(presencia, 'utf8')) : []);

console.log(`Datos reales copiados a ${path.relative(process.cwd(), destino)}: ${especies.especies.length} aves`);

// Reconocer por el canto (docs/ESCUCHAR.md): clases del motor y un canto grabado para probar sin aves cerca.
escribir('motor_canto.json', leer('motor_canto.json'));
fs.copyFileSync(path.join(origen, 'ejemplo_canto.wav'), path.join(destino, 'ejemplo_canto.wav'));
// Cantos de las aves más comunes que van dentro de la app (herramientas/cantos_comunes.py): suenan sin internet.
const cantosDir = path.join(destino, 'cantos');
fs.rmSync(cantosDir, { recursive: true, force: true });
fs.mkdirSync(cantosDir, { recursive: true });
const reqCantos = [];
for (const [id, c] of Object.entries(existe('cantos.json') ? leer('cantos.json').cantos : {})) {
  fs.copyFileSync(path.join(origen, c.archivo), path.join(cantosDir, `${id}.mp3`));
  reqCantos.push(`  ${JSON.stringify(c.original)}: require('./cantos/${id}.mp3'),`);
}
fs.writeFileSync(path.join(destino, 'cantos.generado.ts'),
  `// ARCHIVO GENERADO por scripts/preparar-datos.js. No editar.\n` +
  `/** Dirección original del canto → trozo guardado dentro de la app. */\n` +
  `export const CANTOS: Record<string, number> = {\n${reqCantos.join('\n')}\n};\n`);
