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
escribir('especies.json', { version_formato: especies.version_formato, especies: especies.especies });

escribir('lugares.json', leer('lugares.geojson'));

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
