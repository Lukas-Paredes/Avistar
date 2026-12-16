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

const especies = leer('especies.json');
// Qué aves se ven en la zona piloto (herramientas/aves_zona_piloto.py).
const zonaArchivo = path.join(origen, 'zona_piloto.json');
const zona = fs.existsSync(zonaArchivo) ? JSON.parse(fs.readFileSync(zonaArchivo, 'utf8')).especies : {};
escribir('especies.json', {
  version_formato: especies.version_formato,
  especies: especies.especies.map((e) => ({ ...e, zona_piloto: zona[e.id] ? zona[e.id].clase : null })),
});

escribir('lugares.json', leer('lugares.geojson'));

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
