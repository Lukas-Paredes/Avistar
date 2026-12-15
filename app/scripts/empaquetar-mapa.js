// Copia el motor del mapa (MapLibre GL) dentro del código de la app,
// para que el mapa funcione sin internet (en los parques casi nunca hay señal).
// Corre solo después de `npm install` (postinstall). Licencia de MapLibre: BSD-3-Clause.
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, '..', 'node_modules', 'maplibre-gl', 'dist');
const js = fs.readFileSync(path.join(dist, 'maplibre-gl.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(dist, 'maplibre-gl.css'), 'utf8');
const version = require(path.join(dist, '..', 'package.json')).version;

const salida = path.join(__dirname, '..', 'src', 'componentes', 'maplibre.generado.ts');
fs.writeFileSync(
  salida,
  `// ARCHIVO GENERADO por scripts/empaquetar-mapa.js. No editar.\n` +
    `export const MAPLIBRE_VERSION = ${JSON.stringify(version)};\n` +
    `export const MAPLIBRE_JS = ${JSON.stringify(js)};\n` +
    `export const MAPLIBRE_CSS = ${JSON.stringify(css)};\n`,
);
console.log(`MapLibre ${version} empaquetado en ${path.relative(process.cwd(), salida)}`);
