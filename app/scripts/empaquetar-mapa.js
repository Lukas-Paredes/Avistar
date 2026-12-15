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

// Mapa base de Chile para cuando no hay internet (Natural Earth, dominio público).
// Se genera con herramientas/mapa_base_chile.py; aquí solo se copia dentro del código de la app.
const base = fs.readFileSync(path.join(__dirname, '..', '..', 'datos', 'procesados', 'mapa_base_chile.geojson'), 'utf8');
const salidaBase = path.join(__dirname, '..', 'src', 'componentes', 'mapaBase.generado.ts');
fs.writeFileSync(
  salidaBase,
  `// ARCHIVO GENERADO por scripts/empaquetar-mapa.js desde datos/procesados/mapa_base_chile.geojson. No editar.\n` +
    `export const MAPA_BASE_CHILE = ${base.trim()};\n`,
);
console.log(`Mapa base de Chile copiado en ${path.relative(process.cwd(), salidaBase)}`);

// Relieve de la zona piloto (Copernicus DEM, uso libre citando la fuente).
// Se genera con herramientas/relieve.py; aquí solo se copia dentro del código de la app.
const relieve = fs.readFileSync(path.join(__dirname, '..', '..', 'datos', 'procesados', 'relieve.json'), 'utf8');
const salidaRelieve = path.join(__dirname, '..', 'src', 'componentes', 'relieve.generado.ts');
fs.writeFileSync(
  salidaRelieve,
  `// ARCHIVO GENERADO por scripts/empaquetar-mapa.js desde datos/procesados/relieve.json. No editar.\n` +
    `export const RELIEVE = ${relieve.trim()};\n`,
);
console.log(`Relieve copiado en ${path.relative(process.cwd(), salidaRelieve)}`);
