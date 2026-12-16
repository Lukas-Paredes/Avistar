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
escribir('especies.json', { version_formato: especies.version_formato, especies: especies.especies });

// Foto y descripción de cada lugar (si ya existe el archivo).
escribir('lugares_fichas.json', existe('lugares_fichas.json') ? leer('lugares_fichas.json') : []);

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
