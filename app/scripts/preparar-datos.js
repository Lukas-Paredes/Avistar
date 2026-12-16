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
  }
}
fs.writeFileSync(path.join(destino, 'fotos.generado.ts'),
  `// ARCHIVO GENERADO por scripts/preparar-datos.js. No editar.\n` +
  `export const FOTOS: Record<string, number> = {\n${requires.join('\n')}\n};\n`);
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
escribir('lugares_seleccion.json', existe('lugares_seleccion.json') ? leer('lugares_seleccion.json') : { lugares: [] });

// Humedales y otras zonas de la zona piloto (OpenStreetMap, ODbL; herramientas/procesar_zonas_aves.py).
// Van en un archivo aparte (base de datos ODbL separada de la capa SNASPE de la BCN); la app las junta al mostrar.
const zonasArchivo = path.join(origen, 'zonas_aves.geojson');
const zonas = fs.existsSync(zonasArchivo) ? JSON.parse(fs.readFileSync(zonasArchivo, 'utf8'))
  : { type: 'FeatureCollection', features: [] };
escribir('zonas.json', {
  type: 'FeatureCollection',
  fuente: zonas.fuente,
  features: zonas.features.map((f) => {
    const { osm, wikidata, etiquetas_osm, incluye, ...p } = f.properties;
    return { type: 'Feature', properties: p, geometry: f.geometry };
  }),
});

const textos = leer('textos_wikipedia.json');
escribir('textos.json', {
  fuente: textos.fuente,
  textos: textos.textos
    .filter((t) => t.wikipedia && t.wikipedia.resumen)
    .map(({ id, wikipedia: w }) => ({
      id, titulo: w.titulo, url: w.url, historial: w.historial,
      licencia: w.licencia, licencia_url: w.licencia_url, modificado: w.modificado, resumen: w.resumen,
    })),
});

// Qué aves hay en cada lugar y mes: llega con la Tarea 4. Mientras, vacío.
const presencia = path.join(origen, 'presencia.json');
escribir('presencia.json', fs.existsSync(presencia) ? JSON.parse(fs.readFileSync(presencia, 'utf8')) : []);

console.log(`Datos reales copiados a ${path.relative(process.cwd(), destino)}: ${especies.especies.length} aves`);
